const assert=require('assert'); const P=require(process.argv[2]); const C=require(process.argv[3]);
const a=`支付金額
購物合計金額：
1809元
折價券折抵：
-50元
點數折抵：
-33元
滿額禮折抵：
-173元
手續費：
0元
結帳金額：
1553元
可獲得點數 ⓘ：
15.5點
一般點數：
15.53點
2026/11/30 前結帳金額再增加 330 元並付款完成，`;
let r=P.parseCheckout(a); console.log(r);
assert.deepStrictEqual([r.subtotal,r.coupon,r.points,r.full,r.fee,r.total,r.earned],[1809,50,33,173,0,1553,15.5]);
r=P.parseCheckout('購物合計金額：1809元\n折價券折抵：-50元\n點數折抵：-33元\n滿額禮折抵：-173元\n手續費：0元\n結帳金額：1553元\n可獲得點數 ?：15.5點\n一般點數：15.53點');
assert.deepStrictEqual([r.subtotal,r.coupon,r.full,r.total,r.earned],[1809,50,173,1553,15.5]);
// 欄位和數字分兩欄
r=P.parseCheckout('購物合計金額：\n折價券折抵：\n點數折抵：\n滿額禮折抵：\n手續費：\n結帳金額：\n1809元\n-50元\n-33元\n-173元\n0元\n1553元');
console.log(r); assert.deepStrictEqual([r.subtotal,r.coupon,r.points,r.full,r.total],[1809,50,33,173,1553]);
// multOf
const m=[{id:'m1',mult:15,publisher:'東立'}];
assert.strictEqual(C.multOf({publisher:'東立出版社'},m),'m1');
assert.strictEqual(C.multOf({publisher:'東立出版社',multId:''},m),null);
assert.strictEqual(C.multOf({publisher:'尖端'},m),null);
console.log('ALL PASS');
