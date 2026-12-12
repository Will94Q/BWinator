const assert = require('assert');
const C = require(process.argv[2]);

const people = [{ id: 'me', name: '我' }, { id: 'kai', name: '阿凱' }, { id: 'yun', name: '小芸' }];
const B = [['me', 160], ['kai', 139], ['kai', 98], ['yun', 135], ['yun', 205], ['me', 683], ['kai', 66], ['kai', 151], ['yun', 172]];
const books = B.map((b, i) => ({ id: 'b' + i, ownerId: b[0], price: b[1], couponEligible: true }));
const base = {
  people, buyerId: 'me', books,
  coupon: { enabled: true, type: 'fixed', threshold: 499, value: 50, scope: 'all', mode: 'auto' },
  pointsUsed: 33,
  full: { enabled: true, type: 'pct', threshold: 1000, rate: 9, mode: 'auto' },
  rewardRate: 1, mults: [], pointsMode: 'buyer'
};

// 1. 真實訂單：1809 − 50 − 33 − 173 = 1553，回饋 15.5 點
let R = C.compute(base);
assert.strictEqual(R.subtotal, 1809);
assert.strictEqual(R.coupon.amount, 50);
assert.strictEqual(R.full.amount, 173);
assert.strictEqual(R.total, 1553);
assert.strictEqual(R.pointsEarned, 15.5);
const by = id => R.people.find(p => p.id === id);
assert.deepStrictEqual([by('me').due, by('kai').due, by('yun').due], [739, 398, 449]);
assert.strictEqual(by('kai').pay, 398);
assert.strictEqual(by('yun').pay, 449);
assert.strictEqual(by('me').netCost, 739);
assert.strictEqual(by('me').cashNet, 706);
assert.strictEqual(by('kai').coupon, 13);
assert.strictEqual(by('kai').full, 43);
console.log('✓ 真實訂單 1553 / 15.5 點 / 739-398-449');

// 2. 打折券＋上限
R = C.compute({ ...base, coupon: { enabled: true, type: 'pct', threshold: 499, rate: 9, cap: 100, scope: 'all', mode: 'auto' } });
assert.strictEqual(R.coupon.amount, 100); assert.strictEqual(R.coupon.capped, true);
assert.strictEqual(R.full.amount, 168); // (1809-100-33)*0.1=167.6
console.log('✓ 打折券上限');

// 3. 指定書券：只適用阿凱的書（454），門檻看適用書小計
const someBooks = books.map(b => ({ ...b, couponEligible: b.ownerId === 'kai' }));
R = C.compute({ ...base, books: someBooks, coupon: { enabled: true, type: 'fixed', threshold: 499, value: 50, scope: 'some', mode: 'auto' } });
assert.strictEqual(R.coupon.met, false); assert.strictEqual(R.coupon.gap, 45); assert.strictEqual(R.coupon.amount, 0);
R = C.compute({ ...base, books: someBooks, coupon: { enabled: true, type: 'fixed', threshold: 400, value: 50, scope: 'some', mode: 'auto' } });
assert.strictEqual(R.coupon.amount, 50);
const kai = R.people.find(p => p.id === 'kai');
assert.strictEqual(kai.coupon, 50); // 全部分給阿凱
assert.strictEqual(R.people.reduce((a, p) => a + p.due, 0), R.total + R.pointsUsed);
console.log('✓ 指定書券只分給適用的書');

// 4. 照 BW 填
R = C.compute({ ...base, full: { enabled: true, mode: 'manual', manualAmount: 170 } });
assert.strictEqual(R.full.amount, 170); assert.strictEqual(R.total, 1556);
console.log('✓ 照 BW 填');

// 5. 倍送：我的兩本 15 倍 → 取高者
R = C.compute({ ...base, mults: [{ id: 'm1', name: '東立', mult: 15 }], books: books.map(b => ({ ...b, multId: b.ownerId === 'me' ? 'm1' : null })) });
assert.strictEqual(R.pointsEarned, 116.8);
R = C.compute({ ...base, rewardRate: 20, mults: [{ id: 'm1', name: '東立', mult: 15 }], books: books.map(b => ({ ...b, multId: 'm1' })) });
assert.strictEqual(R.pointsEarned, 310.6); // 1553*0.2
console.log('✓ 倍送取較高者');

// 6. 點數折現分給大家
R = C.compute({ ...base, pointsMode: 'share' });
assert.strictEqual(R.people.find(p => p.id === 'kai').pay, 398 - 4); // 398 - 3.9
console.log('✓ 點數折現');

// 7. 未達滿額門檻
R = C.compute({ ...base, books: books.slice(0, 3) });
assert.strictEqual(R.full.met, false); assert.strictEqual(R.full.amount, 0);
assert.strictEqual(R.coupon.met, false); assert.strictEqual(R.coupon.gap, 102);
console.log('✓ 未達門檻');

// 8. 真實折數
R = C.compute({ ...base, books: books.map((b, i) => i === 2 ? { ...b, orig: { mode: 'direct', value: 120 } } : b) });
assert.ok(R.realRate > 0.7 && R.realRate < 0.8, R.realRate);
assert.strictEqual(C.rateLabel(98 / 120), '82 折');
assert.strictEqual(C.rateLabel(0.9), '9 折');
assert.strictEqual(C.toRate(82), 0.82); assert.strictEqual(C.toRate(9), 0.9); assert.strictEqual(C.toRate(0.85), 0.85);
console.log('✓ 真實折數', R.realRate.toFixed(3));

// 9. 尾差：加總一定對
for (let t = 0; t < 300; t++) {
  const bs = Array.from({ length: 1 + (t % 9) }, (_, i) => ({ id: 'x' + i, ownerId: people[(i * 7 + t) % 3].id, price: 30 + ((i * 37 + t * 13) % 400) }));
  const r = C.compute({ ...base, books: bs, pointsUsed: t % 50 });
  assert.strictEqual(r.people.reduce((a, p) => a + p.due, 0), r.total + r.pointsUsed);
}
console.log('✓ 300 組隨機尾差測試');
console.log('ALL PASS');
