/* BW 合購計算 — 計算核心（不碰畫面，方便測試） */
(function (root) {
  'use strict';

  var r0 = function (x) { return Math.round(x); };          // 四捨五入到整數
  var floor1 = function (x) { return Math.floor(x * 10 + 1e-9) / 10; }; // 無條件捨去到小數一位
  var num = function (x, d) { x = Number(x); return isFinite(x) ? x : (d || 0); };

  /* 折數輸入：82 → 0.82、9 → 0.9、0.82 → 0.82 */
  function toRate(v) {
    v = num(v, 1);
    if (v <= 0) return 1;
    if (v < 1) return v;
    if (v < 10) return v / 10;
    if (v <= 100) return v / 100;
    return 1;
  }

  /* 把 total 依 weights 比例分配，回傳小數陣列（總和 = total） */
  function prorate(total, weights) {
    var sum = weights.reduce(function (a, b) { return a + b; }, 0);
    if (!sum) return weights.map(function () { return 0; });
    return weights.map(function (w) { return total * w / sum; });
  }

  /* 最大餘數法：把小數陣列變整數，總和剛好等於 target */
  function roundToTotal(values, target) {
    var floors = values.map(function (v) { return Math.floor(v + 1e-9); });
    var diff = target - floors.reduce(function (a, b) { return a + b; }, 0);
    var order = values.map(function (v, i) { return { i: i, f: v - Math.floor(v + 1e-9) }; })
      .sort(function (a, b) { return b.f - a.f; });
    var out = floors.slice();
    for (var k = 0; k < order.length && diff > 0; k++, diff--) out[order[k].i] += 1;
    for (k = order.length - 1; k >= 0 && diff < 0; k--, diff++) out[order[k].i] -= 1;
    return out;
  }

  /* 一張折扣規則（優惠券或滿額）算出折抵金額 */
  function ruleDiscount(rule, checkAmount, baseAmount) {
    var res = { amount: 0, met: false, gap: 0, capped: false };
    if (!rule || !rule.enabled) return res;
    if (rule.mode === 'manual') {
      res.met = true;
      res.amount = Math.max(0, Math.min(r0(num(rule.manualAmount)), baseAmount));
      return res;
    }
    var threshold = num(rule.threshold);
    res.met = Math.round(checkAmount) >= threshold;
    if (!res.met) { res.gap = threshold - Math.round(checkAmount); return res; }
    var amt;
    if (rule.type === 'pct') {
      amt = r0(baseAmount * (1 - toRate(rule.rate)));
      var cap = num(rule.cap);
      if (cap > 0 && amt > cap) { amt = cap; res.capped = true; }
    } else {
      amt = r0(num(rule.value));
    }
    res.amount = Math.max(0, Math.min(amt, baseAmount));
    return res;
  }

  /* 這本書套用哪個倍送活動：有指定用指定的（'' 代表明確選「沒有」），沒指定就看出版社 */
  function multOf(b, mults) {
    if (b.multId) return (mults || []).some(function (m) { return m.id === b.multId; }) ? b.multId : null;
    if (b.multId === '') return null;
    var pub = String(b.publisher || '');
    if (!pub) return null;
    var hit = (mults || []).filter(function (m) { return m.publisher && pub.indexOf(String(m.publisher).trim()) >= 0; })[0];
    return hit ? hit.id : null;
  }

  /* 原價：依每本書選的方式取得 */
  function origOf(book) {
    var o = book.orig || {};
    if (o.mode === 'rate' && num(o.rate) > 0) {
      return { value: r0(num(book.price) / toRate(o.rate)), approx: true };
    }
    if ((o.mode === 'direct' || o.mode === 'paste') && num(o.value) > 0) {
      return { value: num(o.value), approx: false };
    }
    return null;
  }

  /*
   * state 形狀：
   * { people:[{id,name}], buyerId, books:[{id,title,ownerId,price,type,qty,multId,couponEligible,orig}],
   *   coupon:{enabled,type:'fixed'|'pct',threshold,value,rate,cap,scope:'all'|'some',mode:'auto'|'manual',manualAmount},
   *   pointsUsed, full:{enabled,type,threshold,value,rate,cap,mode,manualAmount},
   *   rewardRate (%), mults:[{id,name,mult}], pointsMode:'buyer'|'share' }
   */
  function compute(state) {
    var books = (state.books || []).filter(function (b) { return num(b.price) > 0; });
    var prices = books.map(function (b) { return num(b.price); });
    var S = prices.reduce(function (a, b) { return a + b; }, 0);
    var R = { subtotal: S, count: books.length };

    // 1. 優惠券（只算適用的書）
    var c = state.coupon || {};
    var eligible = books.map(function (b) { return c.scope !== 'some' || !!b.couponEligible; });
    var ES = books.reduce(function (a, b, i) { return a + (eligible[i] ? num(b.price) : 0); }, 0);
    var cr = ruleDiscount(c, ES, ES);
    var C = cr.amount;
    R.coupon = { amount: C, met: cr.met, gap: cr.gap, capped: cr.capped, eligibleSubtotal: ES, enabled: !!c.enabled };

    // 2. 點數折抵
    var P = Math.max(0, Math.min(r0(num(state.pointsUsed)), S - C));
    R.pointsUsed = P;

    // 3. 滿額：門檻看「券後」整數，折扣基礎是「券後再扣點數」
    var f = state.full || {};
    var fr = ruleDiscount(f, S - C, S - C - P);
    var F = fr.amount;
    R.full = { amount: F, met: fr.met, gap: fr.gap, capped: fr.capped, enabled: !!f.enabled };

    var T = S - C - P - F;
    R.total = T;

    // 4. 每本書的成本（點數算買家的錢，所以不從成本扣）
    var couponShares = prorate(C, books.map(function (b, i) { return eligible[i] ? num(b.price) : 0; }));
    var afterCoupon = books.map(function (b, i) { return num(b.price) - couponShares[i]; });
    var fullShares = prorate(F, afterCoupon);
    var cost = afterCoupon.map(function (v, i) { return v - fullShares[i]; }); // 總和 = T + P

    // 5. 回饋點數：現金部分按成本分到每本，回饋率取「會員」與「倍送」較高者
    var base = num(state.rewardRate, 1) / 100;
    var multMap = {};
    (state.mults || []).forEach(function (m) { multMap[m.id] = num(m.mult, 1); });
    var cash = prorate(T, cost);
    var bookPts = books.map(function (b, i) {
      var rate = base, mid = multOf(b, state.mults);
      if (mid && multMap[mid]) rate = Math.max(base, 0.01 * multMap[mid]);
      return cash[i] * rate;
    });
    var ptsRaw = bookPts.reduce(function (a, b) { return a + b; }, 0);
    R.pointsEarned = floor1(ptsRaw);

    // 6. 每本書的明細
    R.books = books.map(function (b, i) {
      var o = origOf(b);
      return {
        id: b.id, ownerId: b.ownerId || null, price: num(b.price),
        couponShare: couponShares[i], fullShare: fullShares[i], cost: cost[i], points: bookPts[i],
        orig: o ? o.value : null, origApprox: o ? o.approx : false,
        rateText: o && o.value ? (num(b.price) / o.value) : null
      };
    });

    // 7. 分帳（按人）
    var people = state.people || [];
    var buyerId = state.buyerId || (people[0] && people[0].id);
    var unassigned = R.books.filter(function (x) { return !x.ownerId || !people.some(function (p) { return p.id === x.ownerId; }); });
    R.unassignedCount = unassigned.length;

    var raw = people.map(function (p) {
      var mine = R.books.filter(function (x) { return x.ownerId === p.id; });
      return {
        id: p.id,
        count: mine.length,
        subtotal: mine.reduce(function (a, x) { return a + x.price; }, 0),
        coupon: mine.reduce(function (a, x) { return a + x.couponShare; }, 0),
        full: mine.reduce(function (a, x) { return a + x.fullShare; }, 0),
        cost: mine.reduce(function (a, x) { return a + x.cost; }, 0),
        points: mine.reduce(function (a, x) { return a + x.points; }, 0),
        orig: mine.reduce(function (a, x) { return a + (x.orig || 0); }, 0),
        origCount: mine.filter(function (x) { return x.orig; }).length,
        origCost: mine.reduce(function (a, x) { return a + (x.orig ? x.cost : 0); }, 0),
        origPts: mine.reduce(function (a, x) { return a + (x.orig ? x.points : 0); }, 0)
      };
    });
    // 尚未指派的書暫時算在買家身上，讓總額對得起來
    var buyerRaw = raw.filter(function (x) { return x.id === buyerId; })[0];
    if (buyerRaw && unassigned.length) {
      unassigned.forEach(function (x) { buyerRaw.cost += x.cost; buyerRaw.points += x.points; });
    }
    var dueInt = roundToTotal(raw.map(function (x) { return x.cost; }), T + P);
    var shareMode = state.pointsMode === 'share';
    R.people = raw.map(function (x, i) {
      var due = dueInt[i];
      var isBuyer = x.id === buyerId;
      var pay = isBuyer ? 0 : (shareMode ? r0(due - x.points) : due);
      return {
        id: x.id, isBuyer: isBuyer, count: x.count, subtotal: x.subtotal,
        coupon: r0(x.coupon), full: r0(x.full), due: due,
        pointsValue: shareMode ? x.points : 0, pay: pay,
        orig: x.orig, origCount: x.origCount, origCost: x.origCost,
        cost: x.cost, ptsAll: x.points
      };
    });
    var othersPay = R.people.reduce(function (a, x) { return a + x.pay; }, 0);
    R.people.forEach(function (x) {
      if (x.isBuyer) {
        x.netCost = T + P - othersPay;     // 買家實際負擔（含用掉的點數）
        x.cashNet = T - othersPay;
      }
      // 真實折數：只算有原價的書。點數歸買家時，買家拿到全部回饋點數、其他人沒有
      if (x.orig > 0 && x.cost > 0) {
        var gotPts = shareMode ? x.ptsAll : (x.isBuyer ? ptsRaw : 0);
        var ptsForOrigBooks = gotPts * (x.origCost / x.cost);
        x.realRate = (x.origCost - ptsForOrigBooks) / x.orig;
      } else {
        x.realRate = null;
      }
      delete x.cost; delete x.ptsAll;
    });
    R.buyerId = buyerId;

    // 8. 整筆真實折數
    var withOrig = R.books.filter(function (x) { return x.orig; });
    if (withOrig.length) {
      var oSum = withOrig.reduce(function (a, x) { return a + x.orig; }, 0);
      var cSum = withOrig.reduce(function (a, x) { return a + x.cost - x.points; }, 0);
      R.realRate = cSum / oSum;
      R.realRateComplete = withOrig.length === R.books.length;
      R.origCount = withOrig.length;
    } else {
      R.realRate = null;
    }
    return R;
  }

  /* 折數顯示：0.817 → "82 折"、0.9 → "9 折" */
  function rateLabel(x) {
    if (x == null || !isFinite(x)) return '';
    var v = Math.round(x * 100);
    if (v % 10 === 0) return (v / 10) + ' 折';
    return v + ' 折';
  }

  var api = { multOf: multOf, compute: compute, toRate: toRate, roundToTotal: roundToTotal, prorate: prorate, rateLabel: rateLabel, floor1: floor1 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BWCalc = api;
})(typeof window !== 'undefined' ? window : globalThis);
