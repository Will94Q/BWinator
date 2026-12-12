/* BookWalker Planner（BW 合購計算）— 畫面與操作
 * 注意：為了讓 CSP 能擋掉 inline script，這裡不使用 onclick="..."，
 * 所有操作都用 data-act 屬性＋事件委派處理。 */
(function () {
  'use strict';
  var S = window.BWStore, Calc = window.BWCalc, Parse = window.BWParse, Av = window.BWAvatar;
  var ui = { view: 'all', tab: 'cart', layer: null, data: {}, openRow: null, justSwiped: false, wf: { q: '', sort: 'new' }, wsel: {} };
  var appEl = document.getElementById('app');
  var resultEl = document.getElementById('result');
  var layerEl = document.getElementById('layer');
  var toastEl = document.getElementById('toast');

  /* ---------- 小工具 ---------- */
  function st() { return S.get(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); }
  function num(v) { var n = Number(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; }
  function person(id) { return st().people.filter(function (p) { return p.id === id; })[0] || null; }
  function book(id) { return st().books.filter(function (b) { return b.id === id; })[0] || null; }
  function av(p, size) { return Av.svg(p ? p.avatar : 'none', p ? p.color : null, size, p && p.avStyle || undefined, p ? S.photo(p.id) : null); }
  function compute() { return Calc.compute(st()); }
  // 插圖：跟著目前主題的畫風（img/<畫風>/<名稱>.webp），純裝飾
  function ill(name, size, cls) {
    var st0 = document.documentElement.getAttribute('data-style') || 'bookshop';
    return '<img class="ill' + (cls ? ' ' + cls : '') + '" src="img/' + st0 + '/' + name + '.webp" width="' + size + '" height="' + size + '" alt="" aria-hidden="true" decoding="async" draggable="false">';
  }
  function commit() { S.save(); render(); }
  function toast(msg, actionLabel, act) {
    toastEl.innerHTML = esc(msg) + (actionLabel ? ' <button class="toast-act" data-act="' + act + '">' + esc(actionLabel) + '</button>' : '');
    toastEl.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(function () { toastEl.classList.remove('show'); }, actionLabel ? 5000 : 2200);
  }
  function deleteBook(id) {
    var s = st(), idx = -1;
    s.books.forEach(function (b, i) { if (b.id === id) idx = i; });
    if (idx < 0) return;
    ui.lastDeleted = { book: s.books[idx], index: idx };
    s.books.splice(idx, 1); S.save();
    toast('已刪除「' + (ui.lastDeleted.book.title || '這本書') + '」', '復原', 'undoDel');
  }
  function getPath(obj, path) { return path.split('.').reduce(function (o, k) { return o == null ? o : o[k]; }, obj); }
  function setPath(obj, path, val) {
    var ks = path.split('.'), o = obj;
    for (var i = 0; i < ks.length - 1; i++) o = o[ks[i]];
    o[ks[ks.length - 1]] = val;
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { cheer('已複製，可以貼到 LINE 了'); }, fallback);
    }
    fallback();
    function fallback() {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy'); cheer('已複製，可以貼到 LINE 了'); } catch (e) { toast('複製失敗，請手動選取'); }
      document.body.removeChild(ta);
    }
  }

  var I = {
    more: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg>',
    plus: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    clip: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="3" width="8" height="4" rx="1"/><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/></svg>',
    chev: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    back: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>',
    pen: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
    copy: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/></svg>',
    check: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12l5 5L20 7"/></svg>',
    save: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13l2 2 4-4"/></svg>',
    fresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 3-6.2"/><path d="M4 4v5h5"/></svg>',
    type: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 6h14M12 6v13M9 19h6"/></svg>',
    swipe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/></svg>',
    share: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 13v7h14v-7"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    grip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 8h14M5 12h14M5 16h14"/></svg>',
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/></svg>',
    tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.5"/></svg>',
    spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5L6 18"/></svg>',
    palette: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5c0-4-4-7.4-9-7.4z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10.5" cy="7.2" r="1.2"/><circle cx="15" cy="7.5" r="1.2"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>'
  };

  /* ---------- 主畫面 ---------- */
  function render() {
    applyFont();
    if (ui.view !== 'all' && !person(ui.view)) ui.view = 'all';
    renderMainOnly();
    renderLayer();
  }
  function renderMainOnly() {
    var R = compute();
    var ae = document.activeElement, keepWf = ae && appEl.contains(ae) && ae.getAttribute('data-wf');
    var pos = keepWf ? ae.selectionStart : null;
    appEl.innerHTML = renderMain(R);
    if (ui.tab === 'wish') {
      var bar = wishBar();
      resultEl.innerHTML = bar;
      resultEl.classList.toggle('hidden', !bar);
    } else {
      resultEl.innerHTML = renderResult(R);
      resultEl.classList.toggle('hidden', ui.view !== 'all' || !st().books.length);
    }
    if (keepWf) { var el = appEl.querySelector('[data-wf="' + keepWf + '"]'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (x) {} } }
    animateCounts(resultEl);
    if (!ui.layer && ui.flashPrice) ui.flashPrice = null;
    if (!ui.layer && ui.fresh) { if (ui.fresh.length > 1 && ui.freshMode !== 'back') freshChip(ui.fresh.length); ui.fresh = null; ui.freshMode = null; }
    var mc = metChanges(R);
    if (mc.length) {
      if (!ui.layer) pop(appEl.querySelector('.summary-btn .tag'));
      mc.forEach(function (k) { pop(layerEl.querySelector(k === 'c' ? '#cStatus .status' : '#fStatus .status')); });
      if (mc.byBooks) { var mk = mc[0]; fxLater(function () { speechFx(mk === 'c' ? '優惠券達標了！' : '滿額折扣達標了！', mk === 'c' ? '折 −' + fmt(compute().coupon.amount) : '再折 −' + fmt(compute().full.amount)); }); }
    }
    var ua = R.count ? R.unassignedCount : -1;
    if (ui.lastUA > 0 && ua === 0) fxLater(function () { cardFx({ kind: 'receipt', img: 'cat-calculator', title: '可以分帳囉', sub: R.count + ' 本都有主人了' }); });
    ui.lastUA = ua;
    if (st().books.length) maybeSwipeHint();
  }

  /* ---------- 標題：BookWalker Planner（ChatGPT 標題素材，跟著主題換字體與顏色） ---------- */
  var brandCache = {};
  function brandSvg(mark) {
    if (!window.BWTitle) return '';
    var th = themeInfo(S.pref().theme || 'bookshop-red'), key = th.item[0] + '|' + mark;
    if (!brandCache[key]) brandCache[key] = BWTitle.svg({ style: th.style, paletteId: th.item[0], mark: mark, layout: 'title' })
      .replace('<path d="M71 22 L71 57', '<path class="bw-ribbon" d="M71 22 L71 57');
    return brandCache[key];
  }
  function brandHtml() {
    var mark = S.pref().titleMark || 'book', anim = '';
    if (!ui.brandShown) { ui.brandShown = true; anim = ' brand-in'; }
    else if (ui.brandSwap) { ui.brandSwap = false; anim = ' brand-swap'; }
    if (!window.BWTitle) return '<div><h1>BookWalker Planner</h1><div class="sub">購書規劃・優惠試算・合購分帳（非官方）</div></div>';
    return '<div class="bw-brand app-brand' + anim + '"><h1 class="bw-brand-heading"><span class="bw-brand-sr">BookWalker Planner</span><span class="bw-brand-art" aria-hidden="true">' + brandSvg(mark) + '</span></h1>' +
      '<p class="bw-brand-tagline">購書規劃・優惠試算・合購分帳<span class="unofficial">（非官方）</span></p></div>';
  }

  /* ---------- 購書清單排序：加入順序／依成員／自訂 ---------- */
  function orderedBooks(list, forPerson) {
    var s = st(), mode = s.sort || 'added', arr = list.slice();
    if (mode === 'manual') {
      var pos = {}; (s.manual || []).forEach(function (id, i) { pos[id] = i; });
      arr.sort(function (a, b) { var x = pos[a.id], y = pos[b.id]; return (x == null ? 1e9 + list.indexOf(a) : x) - (y == null ? 1e9 + list.indexOf(b) : y); });
    } else if (mode === 'owner' && !forPerson) {
      var rank = {}; s.people.forEach(function (p, i) { rank[p.id] = i + 1; });
      arr.sort(function (a, b) { return ((rank[a.ownerId] || 0) - (rank[b.ownerId] || 0)) || (list.indexOf(a) - list.indexOf(b)); });
    }
    return arr;
  }
  function listHtml(books, forPerson) {
    var s = st(), arr = orderedBooks(books, forPerson);
    if (ui.reorder && !forPerson) return arr.map(rowHtml).join('');
    if ((s.sort || 'added') !== 'owner' || forPerson) return arr.map(rowHtml).join('');
    var h = '', cur = '#';
    arr.forEach(function (b) {
      var o = b.ownerId && person(b.ownerId) ? b.ownerId : '';
      if (o !== cur) {
        cur = o; var p = person(o), grp = arr.filter(function (x) { return (x.ownerId && person(x.ownerId) ? x.ownerId : '') === o; });
        h += '<div class="grp-h">' + (p ? av(p, 22) + '<b>' + esc(p.name) + '</b>' : '<b class="warn">還沒指派</b>') + '<span>' + grp.length + ' 本 · ' + fmt(grp.reduce(function (a, x) { return a + num(x.price); }, 0)) + '</span></div>';
      }
      h += rowHtml(b);
    });
    return h;
  }
  function sortBar() {
    var s = st(), m = s.sort || 'added';
    if (ui.reorder) return '<div class="sort-bar"><span class="note">按住右邊的 ≡ 上下拖曳</span><button class="chip on" data-act="reorderDone">完成</button></div>';
    return '<div class="sort-bar"><span class="note">排序</span>' + [['added', '加入順序'], ['owner', '依成員'], ['manual', '自訂']].map(function (x) {
      return '<button class="chip-sm' + (m === x[0] ? ' on' : '') + '" data-act="sortMode" data-val="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + (m === 'manual' ? '<button class="link" data-act="reorder">調整順序</button>' : '') + '</div>';
  }
  // 換排序時，書本從舊位置滑到新位置
  function flipCapture() { var o = {}; appEl.querySelectorAll('[data-row]').forEach(function (r) { o[r.getAttribute('data-row')] = r.getBoundingClientRect().top; }); return o; }
  function flipPlay(before) {
    if (!motionOn() || !before) return;
    appEl.querySelectorAll('[data-row]').forEach(function (r, i) {
      var t0 = before[r.getAttribute('data-row')]; if (t0 == null || !r.animate) return;
      var d = t0 - r.getBoundingClientRect().top; if (Math.abs(d) < 2) return;
      r.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 520, delay: Math.min(i, 12) * 18, easing: SPR, fill: 'backwards' });
    });
  }

  function renderMain(R) {
    var s = st(), h = '';
    h += '<div class="top">' + brandHtml() +
      '<button class="icon-btn" data-act="open" data-layer="more" aria-label="更多">' + I.more + '</button></div>';
    h += '<div class="tabs"><button class="' + (ui.tab === 'cart' ? 'on' : '') + '" data-act="tab" data-val="cart">這次購書</button>' +
      '<button class="' + (ui.tab === 'wish' ? 'on' : '') + '" data-act="tab" data-val="wish">願望清單' + (S.wish().length ? ' <span class="cnt">' + S.wish().length + '</span>' : '') + '</button></div>';
    if (ui.tab === 'wish') return h + wishView();
    h += '<div class="switcher" role="tablist">';
    h += '<button class="pill' + (ui.view === 'all' ? ' on' : '') + '" data-act="view" data-id="all">全部</button>';
    s.people.forEach(function (p) {
      var on = ui.view === p.id;
      h += '<button class="who' + (on ? ' on' : '') + '" data-act="view" data-id="' + p.id + '" aria-label="' + esc(p.name) + ' 的書"><span class="ring">' + av(p, 44) + '</span><span class="nm">' + esc(p.name) + (p.id === s.buyerId ? '・買家' : '') + '</span></button>';
    });
    if (s.people.length < 5) h += '<button class="add-who" data-act="addPerson" aria-label="新增成員">' + I.plus + '</button>';
    h += '</div>';

    if (ui.view === 'all') {
      h += summaryBtn(R);
      h += actions();
      var bad = '';
      var lp = ui.lastParse;
      if (s.books.length) {
        if (lp && lp.subtotal != null) {
          bad = lp.subtotal === R.subtotal ? '<span class="ok">✓ 小計 ' + fmt(R.subtotal) + ' 跟購物車一樣</span>' : '<span class="warn">購物車小計 ' + fmt(lp.subtotal) + '，這裡 ' + fmt(R.subtotal) + '</span>';
        } else bad = '<span>小計 ' + fmt(R.subtotal) + '</span>';
        h += '<div class="meta"><span>' + s.books.length + ' 本書' + (R.unassignedCount ? '・<span class="warn">' + R.unassignedCount + ' 本沒指派</span>' : '') + '</span>' + bad + '</div>';
        if (s.books.length > 1) h += sortBar();
      }
      h += '<div class="list' + (ui.reorder ? ' reordering' : '') + '">' + (s.books.length ? listHtml(s.books) :
        '<div class="empty">' + ill('cat-basket', 104) + '還沒有書<br>先在 BW 購物車截圖，<br>再按上面的「貼上購物車文字」<br><button class="link" data-act="open" data-layer="help" data-topic="cart">第一次用？看怎麼貼</button></div>') + '</div>';
    } else {
      h += personView(R, person(ui.view));
    }
    return h;
  }

  function summaryBtn(R) {
    var parts = [];
    if (R.coupon.enabled) parts.push(R.coupon.met ? '券 −' + fmt(R.coupon.amount) : '券差 ' + fmt(R.coupon.gap));
    if (R.pointsUsed) parts.push('點數 −' + fmt(R.pointsUsed));
    if (R.full.enabled) parts.push(R.full.met ? '滿額 −' + fmt(R.full.amount) : '滿額差 ' + fmt(R.full.gap));
    parts.push('+' + R.pointsEarned.toFixed(1) + ' 點');
    var g = gaps(R), rs = reconStatus(R);
    return '<button class="summary-btn" data-act="open" data-layer="discount"><span class="tag">優惠</span><span class="stxt">' +
      (parts.length > 1 || R.coupon.enabled ? esc(parts.join(' · ')) : '設定優惠券、點數、滿額折扣') + '</span>' + I.chev + '</button>' +
      (g.length && st().books.length ? '<button class="gap-btn" data-act="open" data-layer="fill">' + g.map(function (x) { return x.label + '還差 ' + fmt(x.gap) + ' 元'; }).join('・') + '<b>從願望清單湊 ›</b></button>' : '') +
      (rs ? '<div class="recon-tag' + (rs.ok ? '' : ' bad') + '">' + (rs.ok ? '✓ 和 BW 結帳頁一致' : '和 BW 結帳頁差 ' + fmt(Math.abs(rs.diff)) + ' 元') + '</div>' : '');
  }
  function actions() {
    return '<div class="actions"><button class="paste-btn" data-act="open" data-layer="paste">' + I.clip + '貼上購物車文字</button>' +
      '<button class="sq-btn" data-act="addBook" aria-label="手動新增一本">' + I.plus + '</button></div>';
  }

  function rowHtml(b) {
    var s = st(), owner = person(b.ownerId);
    var others = s.people.filter(function (p) { return p.id !== b.ownerId; });
    var tags = '';
    if (b.type === 'gift') tags += '<span class="chip-s gift">贈' + (b.qty > 1 ? ' ×' + b.qty : '') + '</span>';
    var mid = Calc.multOf(b, s.mults), m = s.mults.filter(function (x) { return x.id === mid; })[0];
    if (m) tags += '<span class="chip-s mult">' + esc(m.mult) + ' 倍</span>';
    if (s.coupon.enabled && s.coupon.scope === 'some') tags += '<span class="chip-s">' + (b.couponEligible ? '可用券' : '不適用券') + '</span>';
    if (b.orig && (b.orig.value || b.orig.rate)) {
      var o = b.orig.mode === 'rate' ? Calc.toRate(b.orig.rate) : (num(b.orig.value) ? num(b.price) / num(b.orig.value) : null);
      if (o) tags += '<span class="chip-s">' + Calc.rateLabel(o) + '</span>';
    }
    var title = b.title ? esc(b.title) : '<span style="color:var(--muted)">（沒有書名）</span>';
    var fi = !ui.layer && ui.fresh ? ui.fresh.indexOf(b.id) : -1;
    var h = '<div class="row-wrap' + (fi >= 0 ? (ui.freshMode === 'back' ? ' fresh-back' : ' fresh') : '') + '"' + (fi >= 0 ? ' style="animation-delay:' + (ui.freshMode === 'back' ? 0 : 160 + Math.min(fi, 10) * 110) + 'ms"' : '') + '>';
    var pref = S.pref();
    var backHtml = function (action, side) {
      if (action === 'delete') return '<div class="row-back ' + side + ' del"><button class="del-btn" data-act="delRow" data-book="' + b.id + '">刪除</button></div>';
      if (action === 'move') {
        var targets = owner ? others : s.people;
        if (!targets.length) return '';
        return '<div class="row-back ' + side + '"><span class="lbl">移給</span>' + targets.map(function (p) {
          return '<button class="av-btn" data-act="move" data-book="' + b.id + '" data-to="' + p.id + '" aria-label="移給' + esc(p.name) + '">' + av(p, 36) + '</button>';
        }).join('') + '</div>';
      }
      return '';
    };
    h += backHtml(pref.swipeLeft, 'right') + backHtml(pref.swipeRight, 'left');
    if (!owner) {
      h += '<div class="row unassigned' + (ui.reorder ? ' in-reorder' : '') + '" data-row="' + b.id + '">' + (ui.reorder ? '<span class="handle" data-handle="' + b.id + '" aria-label="拖曳排序">' + I.grip + '</span>' : '') +
        '<span class="own">' + av(null, 30) + '</span>' +
        '<button class="body" data-act="detail" data-book="' + b.id + '"><span class="ttl">' + title + '</span>' + (tags ? '<span class="tags">' + tags + '</span>' : '') + '</button>' +
        '<span class="price">' + fmt(b.price) + '</span>' +
        '<div class="assign"><span class="q">給誰？</span>' + s.people.map(function (p) {
          return '<button class="av-btn" data-act="move" data-book="' + b.id + '" data-to="' + p.id + '" aria-label="交給' + esc(p.name) + '">' + av(p, 34) + '</button>';
        }).join('') + '</div></div>';
    } else {
      h += '<div class="row" data-row="' + b.id + '">' +
        '<button class="own" data-act="owner" data-book="' + b.id + '" aria-label="換人">' + av(owner, 30) + '</button>' +
        '<button class="body" data-act="detail" data-book="' + b.id + '"><span class="ttl">' + title + '</span>' + (tags ? '<span class="tags">' + tags + '</span>' : '') + '</button>' +
        '<span class="price">' + fmt(b.price) + '</span>' + (ui.reorder ? '<span class="handle" data-handle="' + b.id + '" aria-label="拖曳排序">' + I.grip + '</span>' : '') + '</div>';
    }
    return h + '</div>';
  }

  function renderResult(R) {
    var s = st();
    var h = '<div class="r1"><div><div class="lab">結帳金額 · 回饋 +' + R.pointsEarned.toFixed(1) + ' 點' + (s.pointsMode === 'share' ? '（折現分攤）' : '（給買家）') + '</div>' +
      '<div class="big"><span data-count="total" data-val="' + R.total + '">' + fmt(R.total) + '</span><small>元</small></div></div>';
    if (R.unassignedCount) {
      h += '<button class="go" disabled>看分帳</button></div>';
      var done = R.count - R.unassignedCount;
      h += '<div class="lab">已指派 ' + done + ' / ' + R.count + ' 本</div><div class="progress"><i style="width:' + Math.round(done / Math.max(1, R.count) * 100) + '%"></i></div>';
    } else {
      h += '<button class="go ears" data-act="open" data-layer="split" data-peek="1">看分帳' + I.chev + '</button></div>';
      h += '<div class="shares">' + R.people.filter(function (x) { return x.count || x.isBuyer; }).map(function (x) {
        var p = person(x.id);
        return '<button class="share" data-act="view" data-id="' + x.id + '">' + av(p, 24) + '<span>' + (x.isBuyer ? fmt(x.netCost) : fmt(x.pay)) + '</span></button>';
      }).join('') + '</div>';
    }
    return h;
  }

  function personView(R, p) {
    var s = st(), x = R.people.filter(function (y) { return y.id === p.id; })[0];
    var buyer = person(R.buyerId);
    var mine = s.books.filter(function (b) { return b.ownerId === p.id; });
    var h = '<div class="person-card"><div style="position:relative;display:flex">' + av(p, 64) +
      '<button class="edit" data-act="open" data-layer="avatar" data-person="' + p.id + '" aria-label="換頭像">' + I.pen + '</button></div>' +
      '<div style="flex:1;display:flex;flex-direction:column;gap:2px"><span class="nm">' + esc(p.name) + '</span><span class="st">' +
      mine.length + ' 本 · 購物車 ' + fmt(x ? x.subtotal : 0) + ' 元' + (p.id === s.buyerId ? ' · 買家' : '') + '</span></div>' +
      (p.id !== s.buyerId ? '<button class="mini" data-act="makeBuyer" data-id="' + p.id + '">設為買家</button>' : '') + '</div>';
    h += actions();
    h += '<div class="list" style="margin-top:12px">' + (mine.length ? listHtml(mine, true) :
      '<div class="empty">' + ill('cat-books-vignette', 96) + esc(p.name) + ' 還沒有書<br>在這頁新增的書會直接歸 ' + esc(p.name) + '</div>') + '</div>';
    if (x && mine.length) {
      h += '<div class="card">';
      h += '<div class="kv"><span>購物車小計</span><span>' + fmt(x.subtotal) + '</span></div>';
      if (x.coupon) h += '<div class="kv m"><span>分攤優惠券</span><span>−' + fmt(x.coupon) + '</span></div>';
      if (x.full) h += '<div class="kv m"><span>分攤滿額折扣</span><span>−' + fmt(x.full) + '</span></div>';
      if (s.pointsMode === 'share' && !x.isBuyer && x.pointsValue) h += '<div class="kv m"><span>回饋點數折現</span><span>−' + x.pointsValue.toFixed(1) + '</span></div>';
      h += '<div class="dash"></div>';
      if (x.isBuyer) {
        var others = R.people.filter(function (y) { return !y.isBuyer; }).reduce(function (a, y) { return a + y.pay; }, 0);
        h += '<div class="due"><span>自己負擔</span><b>' + fmt(x.netCost) + '<small style="font-size:15px;font-weight:400;color:var(--ink);margin-left:4px">元</small></b></div>';
        h += '<div class="note">刷卡 ' + fmt(R.total) + ' − 跟大家收 ' + fmt(others) + (R.pointsUsed ? ' ＋ 用掉 ' + fmt(R.pointsUsed) + ' 點' : '') + '；回饋 +' + R.pointsEarned.toFixed(1) + ' 點進你的帳號</div>';
        if (p.points !== '' && p.points != null) h += '<div class="note">點數：' + num(p.points) + ' → 結帳後剩 <b style="color:var(--ink)">' + Calc.floor1(num(p.points) - R.pointsUsed + R.pointsEarned).toFixed(1) + '</b> 點</div>';
      } else {
        h += '<div class="due"><span>要給「' + esc(buyer ? buyer.name : '買家') + '」</span><b>' + fmt(x.pay) + '<small style="font-size:15px;font-weight:400;color:var(--ink);margin-left:4px">元</small></b></div>';
        h += '<div class="note">' + (s.pointsMode === 'share' ? '回饋點數已折現扣掉' : '這次的回饋點數歸買家') + '</div>';
      }
      if (x.realRate != null) h += '<div class="note">真實折數約 <b style="color:var(--ink)">' + Calc.rateLabel(x.realRate) + '</b>（' + x.origCount + ' 本有原價）</div>';
      h += '</div>';
      h += '<div style="display:flex;gap:8px"><button class="copy-btn" style="flex:1" data-act="copyPerson" data-person="' + p.id + '">' + I.copy + '複製文字</button>' +
        '<button class="copy-btn" style="flex:1;background:var(--dark)" data-act="sharePerson" data-person="' + p.id + '">' + I.share + '分享連結</button></div>' +
        '<div class="note" style="text-align:center">連結只有 ' + esc(p.name) + ' 自己的書和金額（唯讀）</div>';
    }
    return h;
  }

  /* ---------- 動態效果 ---------- */
  // 原則：功能先做完，動畫只是把結果演出來；不等動畫才存檔。手機開「減少動態」時一律關閉。
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function motionLevel() {
    if (reduceMQ && reduceMQ.matches) return 'off';
    var m = S.pref().motion; return m === 'off' || m === 'simple' ? m : 'full';
  }
  function motionOn() { return motionLevel() !== 'off'; }
  function applyMotion() {
    var de = document.documentElement, m = motionLevel();
    ['off', 'simple', 'full'].forEach(function (k) { de.classList.toggle('m-' + k, k === m); });
  }
  if (reduceMQ && reduceMQ.addEventListener) reduceMQ.addEventListener('change', function () { applyMotion(); renderLayer(); });
  // 阻尼彈簧 → CSS linear()（參考 motion-design-kit）；不支援時退回回彈曲線
  function springLin(k, c, total) {
    var p = [], x = 0, v = 0, dt = 1 / 600;
    for (var t = 0, i = 0; t <= total; t += dt, i++) { if (i % 12 === 0) p.push(+x.toFixed(4)); var a = -k * (x - 1) - c * v; v += a * dt; x += v * dt; }
    p.push(1); return 'linear(' + p.join(',') + ')';
  }
  var SPR = 'cubic-bezier(.34,1.4,.64,1)', BOUNCY = SPR, HAS_LIN = false;
  try { HAS_LIN = !!(window.CSS && CSS.supports('animation-timing-function', 'linear(0, 1)')); } catch (e) {}
  if (HAS_LIN) SPR = springLin(170, 17, .9);
  document.documentElement.style.setProperty('--spr', SPR);
  // 視窗彈跳幅度：小（幾乎不彈）／中（預設）／大（第一版）
  var BOUNCE = { low: [170, 26, .8, 'cubic-bezier(.2,.8,.3,1)'], mid: [220, 17, .9, 'cubic-bezier(.3,1.25,.6,1)'], high: [260, 11, 1.1, 'cubic-bezier(.34,1.56,.64,1)'] };
  function applyBounce() {
    var b = BOUNCE[S.pref().bounce] || BOUNCE.mid;
    BOUNCY = HAS_LIN ? springLin(b[0], b[1], b[2]) : b[3];
    document.documentElement.style.setProperty('--bouncy', BOUNCY);
  }
  applyBounce();
  // 被視窗擋住的演出：等視窗都關掉再播
  ui.fxQueue = [];
  function fxLater(fn) {
    if (!motionOn()) return;
    if (!ui.layer && !ui.leaving) setTimeout(fn, 80); else ui.fxQueue.push(fn);
  }
  function fxFlush() {
    if (!ui.fxQueue.length) return;
    var q = ui.fxQueue; ui.fxQueue = [];
    setTimeout(function () { if (!ui.layer) q.forEach(function (f) { try { f(); } catch (e) {} }); }, 240);
  }
  // 數字滾動：data-count="key" data-val="數值"
  ui.counts = {};
  function animateCounts(root) {
    Array.prototype.forEach.call(root.querySelectorAll('[data-count]'), function (el) {
      var key = el.getAttribute('data-count'), to = Number(el.getAttribute('data-val')), c = ui.counts[key];
      if (!c) { ui.counts[key] = { shown: to, to: to, raf: 0 }; return; }
      if (c.raf) cancelAnimationFrame(c.raf);
      var from = c.shown; c.to = to;
      if (from === to || !motionOn() || !isFinite(from)) { c.shown = to; return; }
      el.textContent = fmt(Math.round(from));
      if (to < from && el.parentNode && el.parentNode.animate) el.parentNode.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)', color: 'var(--green-l)', offset: .3 }, { transform: 'scale(1)' }], { duration: 900, easing: SPR });
      var t0 = performance.now(), dur = 600;
      var step = function (now) {
        var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3), v = from + (to - from) * e;
        c.shown = v; el.textContent = fmt(Math.round(v));
        if (k < 1) c.raf = requestAnimationFrame(step); else { c.raf = 0; c.shown = to; el.textContent = fmt(to); }
      };
      c.raf = requestAnimationFrame(step);
    });
  }
  // 剛達門檻時，標籤跳一下（第一次載入不跳）
  ui.met = null;
  function metChanges(R) {
    var now = { c: !!(R.coupon.enabled && R.coupon.met), f: !!(R.full.enabled && R.full.met), sub: R.subtotal }, prev = ui.met, out = [];
    if (prev) { if (now.c && !prev.c) out.push('c'); if (now.f && !prev.f) out.push('f'); out.byBooks = prev.sub !== now.sub; }
    ui.met = now; return out;
  }
  // 標籤拉長壓扁＋外圍綠圈＋亮光
  function pop(el) {
    if (!el || !motionOn() || !el.animate) return;
    el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25,.8)', offset: .25 }, { transform: 'scale(.9,1.12)', offset: .5 }, { transform: 'scale(1)' }], { duration: 620, easing: 'ease-out' });
    var r = el.getBoundingClientRect(); if (!r.width) return;
    fxRing(r.left + r.width / 2, r.top + r.height / 2, r.width + 20);
    fxSparks([[r.left - 14, r.top - 12], [r.right + 2, r.top + 2], [r.left + r.width / 2, r.bottom + 4]]);
  }
  function fxRing(x, y, size) {
    var g = document.createElement('span'); g.className = 'fx-ring';
    g.style.cssText = 'left:' + (x - size / 2) + 'px;top:' + (y - size / 2) + 'px;width:' + size + 'px;height:' + size + 'px';
    fxEl.appendChild(g);
    if (g.animate) g.animate([{ transform: 'scale(.6)', opacity: .9 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 720, easing: 'ease-out' }).onfinish = function () { g.remove(); };
    else g.remove();
  }
  function fxSparks(pts) {
    pts.forEach(function (pt, i) {
      var w = document.createElement('span'); w.className = 'fx-spark'; w.innerHTML = sparkSvg('');
      w.style.left = pt[0] + 'px'; w.style.top = pt[1] + 'px'; fxEl.appendChild(w);
      if (w.animate) w.animate([{ transform: 'scale(0) rotate(0)', opacity: 0 }, { transform: 'scale(1.4) rotate(40deg)', opacity: 1, offset: .4 }, { transform: 'scale(0) rotate(100deg)', opacity: 0 }], { duration: 900, delay: 120 * i, easing: 'ease-out', fill: 'both' }).onfinish = function () { w.remove(); };
      else w.remove();
    });
  }
  // 第一次有書時，示範一次「書可以滑」
  function maybeSwipeHint() {
    var pref = S.pref();
    if (pref.swipeHint || !motionOn() || ui.layer || ui.tab !== 'cart') return;
    var side = pref.swipeLeft !== 'none' ? 'left' : pref.swipeRight !== 'none' ? 'right' : null;
    var row = appEl.querySelector('.row:not(.unassigned)');
    if (!side || !row || !row.animate) return;
    var wrap = row.parentNode, back = wrap.querySelector(side === 'left' ? '.row-back.right' : '.row-back.left');
    if (!back || !backWidth(back)) return;
    pref.swipeHint = 1; S.savePref();
    var act = side === 'left' ? pref.swipeLeft : pref.swipeRight, label = act === 'move' ? '移給別人' : '刪除';
    setTimeout(function () {
      if (!row.isConnected || ui.layer) return;
      wrap.setAttribute('data-side', side === 'left' ? 'right' : 'left');
      var d = side === 'left' ? -64 : 64;
      row.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + d + 'px)', offset: .35 }, { transform: 'translateX(' + d + 'px)', offset: .7 }, { transform: 'translateX(0)' }], { duration: 1500, easing: 'ease-in-out' });
      toast('小提示：書本往' + (side === 'left' ? '左' : '右') + '滑，可以「' + label + '」');
    }, 700);
  }

  /* ---------- 角色動態（只有「完整」才有；都在功能完成後才播） ---------- */
  function charOn() { return motionLevel() === 'full'; }
  function styleNow() { var v = document.documentElement.getAttribute('data-style'); return ['bookshop', 'playful', 'quiet'].indexOf(v) >= 0 ? v : 'bookshop'; }
  var fxEl = document.createElement('div'); fxEl.id = 'fx'; fxEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(fxEl);
  var fxNow = {};
  // 同一種效果只留最新的一個；時間到自動清掉
  function fxAdd(key, el, ms) {
    fxClear(key); fxEl.appendChild(el);
    var timer = setTimeout(function () { fxClear(key); }, ms);
    fxNow[key] = { el: el, timer: timer };
  }
  function fxClear(key) {
    var keys = key ? [key] : Object.keys(fxNow);
    keys.forEach(function (k) { var f = fxNow[k]; if (!f) return; clearTimeout(f.timer); if (f.el.parentNode) f.el.parentNode.removeChild(f.el); delete fxNow[k]; });
  }
  function fxImg(name, w) { var im = document.createElement('img'); im.src = 'img/' + styleNow() + '/' + name + '.webp'; im.alt = ''; if (w) im.style.width = w + 'px'; im.draggable = false; return im; }
  function sparkSvg(cls) { return '<svg class="' + cls + '" viewBox="0 0 48 48"><path d="M24 5Q26 23 43 24Q26 26 24 43Q22 26 5 24Q22 22 24 5Z"/></svg>'; }
  // 看分帳：小貓從分帳視窗的上緣探頭，再縮回去
  function catPeek() {
    if (!charOn()) return;
    // 等分帳視窗差不多停好再探頭；之後每一格都貼著視窗上緣，視窗動也不會壓到前面
    setTimeout(function () {
      var sh = layerEl.querySelector('.layer:last-child .sheet'); if (!sh || ui.layer !== 'split') return;
      var r = sh.getBoundingClientRect(), hgt = Math.min(108, r.top);
      if (hgt < 50) return;
      var box = document.createElement('div'); box.className = 'fx-peek';
      var place = function () { var rr = sh.getBoundingClientRect(); box.style.cssText = 'left:' + (rr.right - 176) + 'px;top:' + (rr.top - hgt) + 'px;height:' + hgt + 'px;width:130px'; };
      place();
      var im = fxImg('cat-ledge-peek', 124); box.appendChild(im);
      fxAdd('peek', box, 2000);
      (function follow() { if (!box.isConnected) return; place(); requestAnimationFrame(follow); })();
      if (im.animate) {
        im.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(4%)', offset: .22 }, { transform: 'translateY(8%) rotate(-4deg)', offset: .4 }, { transform: 'translateY(4%) rotate(4deg)', offset: .55 }, { transform: 'translateY(6%) rotate(0)', offset: .75 }, { transform: 'translateY(105%)' }], { duration: 1900, easing: 'ease-in-out', fill: 'forwards' });
        setTimeout(function () { if (box.isConnected) { var b = box.getBoundingClientRect(); fxSparks([[b.left - 6, b.top + 10], [b.right - 4, b.top + 2]]); } }, 420);
      }
    }, 460);
  }
  // 願望清單 → 這次購書：書掉進「這次購書」分頁旁的小籃子
  function bookToBasket() {
    if (!charOn()) return;
    var tab = appEl.querySelector('[data-act="tab"][data-val="cart"]'); if (!tab) return;
    var r = tab.getBoundingClientRect();
    var box = document.createElement('div'); box.className = 'fx-basket';
    box.style.cssText = 'left:' + (r.left + r.width / 2 - 45) + 'px;top:' + (r.bottom - 20) + 'px';
    var back = fxImg('m-basket-back'), book = fxImg('m-book'), front = fxImg('m-basket-front'), chk = fxImg('m-check');
    back.className = 'b-back'; book.className = 'b-book'; front.className = 'b-front'; chk.className = 'b-check';
    [back, book, front, chk].forEach(function (x) { box.appendChild(x); });
    fxAdd('basket', box, 1500);
    if (!book.animate) return;
    box.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none', offset: .12 }, { opacity: 1, offset: .82 }, { opacity: 0 }], { duration: 1450, easing: 'ease' });
    book.animate([{ transform: 'translate(-50%,-70px) rotate(-12deg)', opacity: 0 }, { transform: 'translate(-50%,-60px) rotate(-8deg)', opacity: 1, offset: .15 }, { transform: 'translate(-50%,6px) rotate(0)', offset: .45 }, { transform: 'translate(-50%,10px)' }], { duration: 1450, easing: 'cubic-bezier(.5,0,.6,1)', fill: 'forwards' });
    back.animate([{ transform: 'none' }, { transform: 'none', offset: .44 }, { transform: 'scale(1.06,.94)', offset: .52 }, { transform: 'none', offset: .62 }], { duration: 1450 });
    front.animate([{ transform: 'none' }, { transform: 'none', offset: .44 }, { transform: 'scale(1.06,.94)', offset: .52 }, { transform: 'none', offset: .62 }], { duration: 1450 });
    chk.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(0)', opacity: 0, offset: .55 }, { transform: 'scale(1.25)', opacity: 1, offset: .66 }, { transform: 'scale(1)', opacity: 1, offset: .74 }, { opacity: 1 }], { duration: 1450, fill: 'forwards' });
  }
  // ---- 字卡（形狀照素材包的字卡；顏色跟著主題） ----
  var PLATE = {
    ribbon: ['0 30 400 150', 'M18 64L59 51V42H341V51L382 64L363 111L382 153L341 143V164H59V143L18 153L37 111Z', 'M59 51V143M341 51V143'],
    memo: ['0 0 400 220', 'M21 18Q18 17 18 23L20 194Q19 201 27 201L375 199Q383 200 382 191L380 27Q381 19 372 19Z', ''],
    ticket: ['0 0 400 220', 'M28 23H372V82C352 82 352 108 372 108V195H28V108C48 108 48 82 28 82Z', 'M73 36V181'],
    bookmark: ['0 0 400 220', 'M30 18H370V200L200 174L30 200Z', ''],
    speech: ['0 0 400 220', 'M35 21H366Q382 21 382 38V163Q382 181 366 181H111L72 204V181H35Q18 181 18 163V38Q18 21 35 21Z', ''],
    receipt: ['0 0 400 220', 'M42 18H358V202L340 192L322 202L304 192L286 202L268 192L250 202L232 192L214 202L196 192L178 202L160 192L142 202L124 192L106 202L88 192L70 202L52 192L42 202Z', 'M65 52H335M65 166H335']
  };
  function plateSvg(kind) {
    var d = PLATE[kind], pl = styleNow() === 'playful', line = pl ? 'var(--ink)' : 'var(--line-i)';
    var h = '<svg class="pl" viewBox="' + d[0] + '" preserveAspectRatio="none">';
    if (pl) h += '<path d="' + d[1] + '" transform="translate(3 4)" style="fill:var(--yellow-l)"/>';
    h += '<path d="' + d[1] + '" style="fill:var(--card);stroke:' + line + '" stroke-width="' + (pl ? 2.6 : 1.4) + '" stroke-linejoin="round"/>';
    if (d[2]) h += '<path d="' + d[2] + '" style="stroke:' + line + '" stroke-width="1.2"' + (kind === 'ribbon' ? '' : ' stroke-dasharray="4 6"') + '/>';
    if (kind === 'memo') h += '<path d="M164 18H232L230 32H166Z" style="fill:var(--soft)"/><circle class="pin" cx="200" cy="25" r="6" style="fill:var(--accent)"/>';
    if (kind === 'bookmark') h += '<circle cx="200" cy="37" r="5" style="fill:var(--accent)"/><path d="M200 18V2" style="stroke:var(--accent)" stroke-width="3" stroke-linecap="round"/>';
    return h + '</svg>';
  }
  // opts: kind, img, title, sub, stamp
  function cardFx(o) {
    if (!charOn()) { toast(o.title + (o.sub ? '，' + o.sub : '')); return; }
    var box = document.createElement('div'); box.className = 'fx-card k-' + o.kind;
    box.innerHTML = plateSvg(o.kind) + '<span class="ct"><b></b><span></span></span>';
    box.querySelector('.ct b').textContent = o.title; box.querySelector('.ct span').textContent = o.sub || '';
    if (o.img) { var im = fxImg(o.img); im.className = 'cc'; box.appendChild(im); }
    if (o.stamp) { var sp = document.createElement('span'); sp.className = 'stamp'; sp.textContent = o.stamp; box.appendChild(sp); }
    var D = o.kind === 'bookmark' ? 3000 : o.kind === 'receipt' ? 2800 : 2400;
    fxAdd('card', box, D + 60);
    toastEl.classList.remove('show');
    if (!box.animate) return;
    var X = 'translate(-50%,';
    if (o.kind === 'bookmark') {
      box.style.transformOrigin = '50% 0';
      box.animate([{ transform: X + '-160%) rotate(0)' }, { transform: X + '0) rotate(8deg)', offset: .16 }, { transform: X + '0) rotate(-5deg)', offset: .26 }, { transform: X + '0) rotate(3deg)', offset: .34 }, { transform: X + '0) rotate(-1deg)', offset: .4 }, { transform: X + '0) rotate(0)', offset: .46 }, { transform: X + '0)', offset: .88 }, { transform: X + '-160%)' }], { duration: D, easing: 'ease-in-out', fill: 'forwards' });
    } else if (o.kind === 'receipt') {
      box.animate([{ transform: X + '-10px)', clipPath: 'inset(0 0 100% 0)', opacity: 1 }, { transform: X + '0)', clipPath: 'inset(0 0 0% 0)', opacity: 1, offset: .2 }, { transform: X + '0)', clipPath: 'inset(0 0 0% 0)', opacity: 1, offset: .88 }, { transform: X + '-40px)', clipPath: 'inset(0 0 0% 0)', opacity: 0 }], { duration: D, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' });
    } else {
      box.animate([{ transform: X + '-160%)' }, { transform: X + '8px)', offset: .16 }, { transform: X + '0)', offset: .22 }, { transform: X + '0)', offset: .86 }, { transform: X + '-160%)' }], { duration: D, easing: 'ease-in-out', fill: 'forwards' });
    }
    var pin = box.querySelector('.pin');
    if (pin) pin.animate([{ transform: 'translateY(-30px)', opacity: 0 }, { transform: 'translateY(-30px)', opacity: 0, offset: .15 }, { transform: 'translateY(2px)', opacity: 1, offset: .24 }, { transform: 'none', opacity: 1 }], { duration: D, fill: 'forwards' });
    var stp = box.querySelector('.stamp');
    if (stp) stp.animate([{ transform: 'scale(2.6) rotate(-24deg)', opacity: 0 }, { transform: 'scale(2.6) rotate(-24deg)', opacity: 0, offset: .22 }, { transform: 'scale(.92) rotate(-12deg)', opacity: 1, offset: .3 }, { transform: 'scale(1) rotate(-12deg)', opacity: 1, offset: .34 }, { opacity: 1 }], { duration: D, fill: 'forwards' });
    var cc = box.querySelector('.cc');
    if (cc && o.kind === 'ribbon') cc.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(0)', offset: .2 }, { transform: 'rotate(-10deg)', offset: .3 }, { transform: 'rotate(8deg)', offset: .4 }, { transform: 'rotate(-6deg)', offset: .5 }, { transform: 'rotate(0)', offset: .6 }], { duration: D });
  }
  function cheer(text) { cardFx({ kind: 'ribbon', img: 'cat-wave', title: text }); }
  // 剛好達標：小貓從結帳列後面探頭，上面冒出對話框
  function speechFx(title, sub) {
    if (!charOn()) return;
    var bar = resultEl.classList.contains('hidden') ? null : resultEl.getBoundingClientRect();
    if (!bar || !bar.width) { cardFx({ kind: 'memo', img: 'cat-topup', title: title, sub: sub }); return; }
    var box = document.createElement('div'); box.className = 'fx-speech';
    var clip = document.createElement('div'); clip.className = 'sp-clip';
    clip.style.cssText = 'left:' + (bar.left + 16) + 'px;top:' + (bar.top - 84) + 'px';
    var cat = fxImg('cat-topup', 86); clip.appendChild(cat); box.appendChild(clip);
    var bw = Math.min(230, bar.width - 70), bub = document.createElement('div'); bub.className = 'sp-bub';
    bub.style.cssText = 'left:' + (bar.left + 34) + 'px;top:' + (bar.top - 84 - 78) + 'px;width:' + bw + 'px';
    bub.innerHTML = plateSvg('speech') + '<span class="ct"><b></b><span></span></span>';
    bub.querySelector('.ct b').textContent = title; bub.querySelector('.ct span').textContent = sub || '';
    box.appendChild(bub);
    fxAdd('speech', box, 2900);
    if (!cat.animate) return;
    cat.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(-6%)', offset: .12 }, { transform: 'translateY(4%)', offset: .18 }, { transform: 'translateY(4%)', offset: .86 }, { transform: 'translateY(100%)' }], { duration: 2800, easing: 'ease-out', fill: 'forwards' });
    bub.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(0)', opacity: 0, offset: .12 }, { transform: 'scale(1.12)', opacity: 1, offset: .22 }, { transform: 'scale(1)', opacity: 1, offset: .27 }, { opacity: 1, offset: .86 }, { transform: 'scale(0)', opacity: 0 }], { duration: 2800, easing: 'ease-out', fill: 'forwards' });
    setTimeout(function () { fxSparks([[bar.left + 30 + bw, bar.top - 160], [bar.left + 20, bar.top - 150], [bar.left + 40 + bw / 2, bar.top - 90]]); }, 620);
  }
  // 一次加很多本：清單右上跳出「+N 本」
  function freshChip(n) {
    if (!motionOn()) return;
    setTimeout(function () {
      var first = appEl.querySelector('.row-wrap.fresh'); if (!first) return;
      var r = first.getBoundingClientRect(), c = document.createElement('span'); c.className = 'fx-chip'; c.textContent = '+' + n + ' 本';
      c.style.cssText = 'left:' + (r.right - 70) + 'px;top:' + (r.top - 34) + 'px';
      fxAdd('chip', c, 1900);
      if (c.animate) c.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.3)', opacity: 1, offset: .25 }, { transform: 'scale(1)', opacity: 1, offset: .38 }, { opacity: 1, offset: .85 }, { opacity: 0 }], { duration: 1800, easing: 'ease-out', fill: 'both' });
    }, 260);
  }
  // 刪除：整列往滑開的方向飛出去，再收合（資料早就刪好了）
  function flyOut(wrap) {
    if (!wrap || !motionOn() || !wrap.animate) { render(); return; }
    var row = wrap.querySelector('.row,.wish-row'), dir = row && /-/.test(row.style.transform) ? -1 : 1;
    wrap.querySelectorAll('.row-back').forEach(function (b) { b.style.visibility = 'hidden'; });
    (row || wrap).animate([{ transform: row ? row.style.transform || 'none' : 'none', opacity: 1 }, { transform: 'translateX(' + (dir * 110) + '%)', opacity: .3 }], { duration: 280, easing: 'ease-in', fill: 'forwards' });
    setTimeout(function () {
      wrap.style.height = wrap.offsetHeight + 'px'; void wrap.offsetHeight; wrap.classList.add('gone'); wrap.style.height = '0px';
      setTimeout(render, 210);
    }, 260);
  }
  // 慶祝用的插圖組（對帳一致、湊單達標）：小貓升起＋勾＋亮光
  function celebrateIll(name, size) {
    return '<div class="ill-wrap m-celebrate">' + ill(name, size) + '<span class="cel-ring"></span><img class="cel-check" src="img/' + styleNow() + '/m-check.webp" alt="" aria-hidden="true">' +
      sparkSvg('sp sp1') + sparkSvg('sp sp2') + sparkSvg('sp sp3') + '</div>';
  }
  // 願望清單空白時的兔子（看書，進來時抬頭一下）
  var RABBIT = { bookshop: [[140, 210], [191, 248]], playful: [[163, 226], [183, 237]], quiet: [[148, 226], [194, 269]] };
  function rabbitBox(look) {
    var stN = styleNow(), d = RABBIT[stN], k = 0.5;
    var W = Math.round(Math.max(d[0][0], d[1][0]) * k), H = Math.round(Math.max(d[0][1], d[1][1]) * k);
    return '<div class="rabbit-box' + (look ? ' look' : '') + '" style="width:' + W + 'px;height:' + H + 'px" aria-hidden="true">' +
      '<img class="rb-read" src="img/' + stN + '/rabbit-reading.webp" style="width:' + Math.round(d[0][0] * k) + 'px" alt="">' +
      '<img class="rb-up" src="img/' + stN + '/rabbit-look-up.webp" style="width:' + Math.round(d[1][0] * k) + 'px" alt=""></div>';
  }

  /* ---------- 疊層（全頁／抽屜） ---------- */
  /* 疊層用堆疊：例如「優惠設定」上面再開「指定書」，關掉後回到優惠設定 */
  ui.stack = [];
  function open(layer, data) {
    if (ui.layer) ui.stack.push({ layer: ui.layer, data: ui.data });
    ui.layer = layer; ui.data = data || {}; ui.enterUntil = Date.now() + 60; renderLayer();
  }
  // 關閉時先讓最上層滑出（約 0.17 秒）再拿掉；資料早就存好了
  function leaveThen(fn) {
    var top = layerEl.lastElementChild;
    if (!top || !motionOn() || ui.leaving) { ui.leaving = false; fn(); return; }
    ui.leaving = true; top.classList.add('leave');
    setTimeout(function () { ui.leaving = false; fn(); }, 170);
  }
  function close() {
    if (ui.leaving) return;
    fxClear('peek');
    if (ui.layer === 'discount') rememberCoupon();
    leaveThen(function () {
      var prev = ui.stack.pop();
      ui.layer = prev ? prev.layer : null; ui.data = prev ? prev.data : {};
      render();
    });
  }
  function closeAll() {
    if (ui.layer === 'discount' || ui.stack.some(function (x) { return x.layer === 'discount'; })) rememberCoupon();
    fxClear('peek'); ui.stack = []; ui.layer = null; ui.data = {}; ui.leaving = false; render();
  }
  function renderLayer() {
    if (!ui.layer) { layerEl.innerHTML = ''; document.body.style.overflow = ''; fxFlush(); return; }
    var ae = document.activeElement;
    var keep = ae && layerEl.contains(ae) ? (ae.getAttribute('data-bind') || ae.getAttribute('data-bf') || ae.getAttribute('data-pf') || ae.getAttribute('data-mf') || ae.getAttribute('data-wi')) : null;
    var keepAttr = ae && ae.hasAttribute && ['data-bind', 'data-bf', 'data-pf', 'data-mf', 'data-wi'].filter(function (a) { return ae.hasAttribute(a); })[0];
    var keepPos = ae && typeof ae.selectionStart === 'number' ? ae.selectionStart : null;
    var scrolls = Array.prototype.map.call(layerEl.querySelectorAll('.page,.sheet'), function (n) { return n.scrollTop; });
    var hscrolls = Array.prototype.map.call(layerEl.querySelectorAll('.kind-strip'), function (n) { return n.scrollLeft; });
    var cur = { layer: ui.layer, data: ui.data }, html = '';
    ui.stack.concat([cur]).forEach(function (x) {
      ui.data = x.data;
      var fn = LAYERS[x.layer];
      if (fn) html += fn();
    });
    ui.data = cur.data;
    layerEl.innerHTML = html;
    // 剛打開的那一層才播進場動畫（同一瞬間重畫多次也只算一次）
    if (Date.now() < (ui.enterUntil || 0) && layerEl.lastElementChild) { layerEl.lastElementChild.classList.add('enter'); if (ui.calmEnter || ui.calmUntil > Date.now()) layerEl.lastElementChild.classList.add('calm'); }
    Array.prototype.forEach.call(layerEl.querySelectorAll('.page,.sheet'), function (n, i) { if (scrolls[i]) n.scrollTop = scrolls[i]; });
    Array.prototype.forEach.call(layerEl.querySelectorAll('.kind-strip'), function (n, i) { if (hscrolls[i]) n.scrollLeft = hscrolls[i]; });
    animateCounts(layerEl);
    document.body.style.overflow = 'hidden';
    if (keep && keepAttr) {
      var els = layerEl.querySelectorAll('[' + keepAttr + '="' + keep + '"]');
      var el = els[els.length - 1];
      if (el) { el.focus(); if (keepPos != null) try { el.setSelectionRange(keepPos, keepPos); } catch (x) {} }
    }
  }
  function sheet(title, body, doneLabel, help) {
    return '<div class="layer"><div class="dim" data-act="close"></div><div class="sheet" role="dialog" aria-label="' + esc(title) + '"><div class="grab"></div>' +
      '<div class="sheet-head"><h2>' + esc(title) + '</h2><span style="display:flex;gap:8px;align-items:center">' +
      (help ? '<button class="help-btn" data-act="open" data-layer="help" data-topic="' + help + '" aria-label="怎麼貼？">?</button>' : '') +
      '<button class="done" data-act="close">' + (doneLabel || '完成') + '</button></span></div>' + body + '</div></div>';
  }
  function seg(items, cur, act, extra) {
    return '<div class="seg">' + items.map(function (it) {
      return '<button class="' + (String(cur) === String(it[0]) ? 'on' : '') + '" data-act="' + act + '" data-val="' + it[0] + '"' + (extra || '') + '>' + it[1] + '</button>';
    }).join('') + '</div>';
  }
  function numIn(bind, val, label, cls, ph) {
    return '<input class="num' + (cls ? ' ' + cls : '') + '" inputmode="decimal" data-bind="' + bind + '" value="' + esc(val) + '" aria-label="' + esc(label) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>';
  }

  var LAYERS = {};

  /* 優惠設定 */
  LAYERS.discount = function () {
    var s = st(), R = compute(), c = s.coupon, f = s.full;
    var h = '<div class="page"><div class="page-in">';
    h += '<div class="page-head"><button class="icon-btn" data-act="close" aria-label="返回">' + I.back + '</button><h1>優惠設定</h1><span style="width:44px"></span></div>';
    h += '<div class="sum" id="liveSum">' + sumHtml(R) + '</div>';
    var rs = reconStatus(R);
    h += '<button class="summary-btn" style="margin:0" data-act="open" data-layer="recon"><span class="tag">對帳</span><span class="stxt">' +
      (rs ? (rs.ok ? '✓ 和 BW 結帳頁一致' : '和 BW 差 ' + fmt(Math.abs(rs.diff)) + ' 元，點進去看') : '貼上 BW 結帳頁，確認算得一樣') + '</span>' + I.chev + '</button>';
    // 誰結帳
    h += '<section class="sec"><h2>誰結帳？</h2><div style="display:flex;gap:14px;flex-wrap:wrap">' + s.people.map(function (p) {
      return '<button class="who' + (p.id === s.buyerId ? ' on' : '') + '" data-act="buyer" data-id="' + p.id + '"><span class="ring">' + av(p, 44) + '</span><span class="nm">' + esc(p.name) + '</span></button>';
    }).join('') + '</div></section>';
    // 優惠券
    var pref = S.pref();
    h += '<section class="sec"><div class="sec-head"><h2>優惠券 <small>一筆一張</small></h2><span id="cStatus">' + statusHtml(R.coupon, c, '券') + '</span></div>';
    h += '<div id="qcCoupon">' + quickChips('coupon') + '</div>';
    h += seg([['off', '不使用'], ['fixed', '折金額'], ['pct', '打折']], c.enabled ? c.type : 'off', 'ruleType', ' data-kind="coupon"');
    if (c.enabled) {
      if (c.mode === 'manual') h += manualBox('coupon', c, '適用的書');
      else {
        h += '<div class="box">';
        h += '<div class="line"><span>適用的書滿</span>' + numIn('coupon.threshold', c.threshold, '門檻', '', '0') + '<span>元，</span>';
        if (c.type === 'pct') h += '<span>打</span>' + numIn('coupon.rate', c.rate, '折數', 's', '9') + '<span>折</span></div><div class="line"><span>最多折</span>' + numIn('coupon.cap', c.cap, '上限', '', '不限') + '<span>元</span></div>';
        else h += '<span>折</span>' + numIn('coupon.value', c.value, '折抵金額', 's') + '<span>元</span></div>';
        var cnt = s.books.filter(function (b) { return b.couponEligible; }).length;
        h += '<div class="toggle-row"><span>適用範圍</span><div style="display:flex;gap:6px"><button class="chip dark' + (c.scope !== 'some' ? ' on' : '') + '" data-act="scope" data-val="all">全部書</button>' +
          '<button class="chip dark' + (c.scope === 'some' ? ' on' : '') + '" data-act="open" data-layer="couponBooks">指定書' + (c.scope === 'some' ? '・' + cnt + ' 本' : '') + '</button></div></div>';
        h += '</div>';
      }
      h += '<div class="fav-save" id="cFav">' + favSaveHtml('coupon') + '</div>';
      h += '<div class="result-row" id="cResult">' + resultRowHtml(R.coupon, c, 'coupon') + '</div>';
    }
    h += '</section>';
    // 點數
    var bpp = person(s.buyerId);
    h += '<section class="sec"><h2>點數 <small>' + esc(bpp ? bpp.name : '買家') + '的帳號</small></h2>' +
      '<div class="line"><span>目前有</span><input class="num" inputmode="decimal" data-bp="points" value="' + esc(bpp && bpp.points != null ? bpp.points : '') + '" placeholder="選填" aria-label="買家目前點數"><span>點</span></div>' +
      '<div class="line"><span>這次用掉</span>' + numIn('pointsUsed', s.pointsUsed, '用掉的點數', '', '0') + '<span>點</span></div>' +
      '<div class="note">點數是買家的，分帳時算成買家先付的錢</div><div id="balLive">' + balanceHtml(R) + '</div></section>';
    // 滿額
    h += '<section class="sec"><div class="sec-head"><h2>滿額折扣 <small>整筆訂單</small></h2><span id="fStatus">' + statusHtml(R.full, f, '滿額') + '</span></div>';
    h += '<div id="qcFull">' + quickChips('full') + '</div>';
    h += seg([['off', '沒有'], ['fixed', '折金額'], ['pct', '打折']], f.enabled ? f.type : 'off', 'ruleType', ' data-kind="full"');
    if (f.enabled) {
      if (f.mode === 'manual') h += manualBox('full', f, '所有書');
      else {
        h += '<div class="box"><div class="line"><span>滿</span>' + numIn('full.threshold', f.threshold, '門檻', '', '0') + '<span>元，</span>';
        if (f.type === 'pct') h += '<span>再打</span>' + numIn('full.rate', f.rate, '折數', 's', '9') + '<span>折</span></div><div class="line"><span>最多折</span>' + numIn('full.cap', f.cap, '上限', '', '不限') + '<span>元</span></div>';
        else h += '<span>折</span>' + numIn('full.value', f.value, '折抵金額', 's') + '<span>元</span></div>';
        h += '</div>';
      }
      h += '<div class="fav-save" id="fFav">' + favSaveHtml('full') + '</div>';
      h += '<div class="result-row" id="fResult">' + resultRowHtml(R.full, f, 'full') + '</div>';
    }
    h += '</section>';
    // 回饋
    h += '<section class="sec"><div class="sec-head"><h2>回饋點數</h2><b style="color:var(--accent)" id="ptsLive">+' + R.pointsEarned.toFixed(1) + ' 點</b></div>';
    h += '<div class="line"><span>會員回饋率</span>' + numIn('rewardRate', s.rewardRate, '會員回饋率', 's', '1') + '<span>%</span></div>';
    h += '<div style="display:flex;flex-direction:column;gap:8px"><span style="font-size:15px">點數倍送活動</span>';
    s.mults.forEach(function (m) {
      var n = s.books.filter(function (b) { return Calc.multOf(b, s.mults) === m.id; }).length;
      h += '<button class="mult-item" data-act="open" data-layer="mult" data-mult="' + m.id + '"><span class="x">' + esc(m.mult || '?') + ' 倍</span><span style="flex:1;text-align:left">' + esc(m.name || '未命名活動') + '</span><span class="note">' + n + ' 本</span>' + I.chev + '</button>';
    });
    h += multQuickChips();
    h += '<button class="chip dashed" style="justify-content:center;height:44px" data-act="addMult">＋ 加一組活動</button>';
    h += '<span class="note">活動書取「會員回饋」和「倍送」較高的那個</span></div>';
    h += '<div class="dash"></div><span style="font-size:15px">點數怎麼算？</span>';
    h += seg([['buyer', '歸買家'], ['share', '折現分給大家']], s.pointsMode, 'pointsMode');
    h += '<span class="note">' + (s.pointsMode === 'share' ? '點數仍進買家帳號，買家依每本書的回饋少收其他人的錢' : '其他人只分攤結帳金額，點數留在買家帳號') + '</span></section>';
    h += '</div></div>';
    return h;
  };
  // 深色總覽卡：結帳金額（大）、購物合計（右上）、各項折抵（小膠囊）
  function sumBlock(subtotal, total, coupon, points, full, earned, countKey) {
    var parts = [];
    if (coupon) parts.push('券 −' + fmt(coupon));
    if (points) parts.push('點數 −' + fmt(points));
    if (full) parts.push('滿額 −' + fmt(full));
    parts.push('回饋 +' + Number(earned).toFixed(1) + ' 點');
    return '<div class="sum-top"><span>結帳金額</span><span>購物合計 ' + fmt(subtotal) + '</span></div>' +
      '<div class="sum-big"><span' + (countKey ? ' data-count="' + countKey + '" data-val="' + total + '"' : '') + '>' + fmt(total) + '</span><small>元</small></div>' +
      '<div class="sum-parts">' + parts.map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>';
  }
  function sumHtml(R) { return sumBlock(R.subtotal, R.total, R.coupon.amount, R.pointsUsed, R.full.amount, R.pointsEarned, 'sum'); }
  function balanceHtml(R) {
    var bp = person(R.buyerId), owned = bp ? bp.points : '';
    if (owned === '' || owned == null) return '<span class="note">填了目前點數，就能算出結帳後剩多少</span>';
    var o = num(owned), left = Calc.floor1(o - R.pointsUsed + R.pointsEarned);
    var h = '';
    if (R.pointsUsed > o) h += '<div class="found no">點數不夠：只有 ' + o + ' 點，卻要用 ' + fmt(R.pointsUsed) + ' 點</div>';
    h += '<div class="kv"><span>結帳後剩</span><b style="color:var(--accent)">' + left.toFixed(1) + ' 點</b></div>' +
      '<div class="note">' + o + ' − 用掉 ' + fmt(R.pointsUsed) + ' ＋ 回饋 ' + R.pointsEarned.toFixed(1) + '（回饋入帳時間以 BW 為準）</div>';
    return h;
  }
  function statusHtml(r, rule, word) {
    if (!rule.enabled) return '';
    if (rule.mode === 'manual') return '<span class="status ok">照 BW 填</span>';
    if (r.met) return '<span class="status ok">✓ 已達門檻' + (r.capped ? '・到上限' : '') + '</span>';
    return '<button class="status no" data-act="open" data-layer="fill">還差 ' + fmt(r.gap) + ' 元・湊單</button>';
  }
  function resultRowHtml(r, rule, kind) {
    var note = rule.mode === 'manual' ? '照 BW 填' : (r.capped ? '自動算・到上限' : '自動算');
    return '<span>折抵 <b>−' + fmt(r.amount) + '</b> <span class="note">' + note + '</span></span>' +
      '<button class="link" data-act="ruleMode" data-kind="' + kind + '">' + (rule.mode === 'manual' ? '改回自動算' : '跟 BW 不一樣？改填') + '</button>';
  }
  function manualBox(kind, rule, who) {
    return '<div class="box yel"><div class="line"><span>BW 結帳頁寫的是 −</span>' + numIn(kind + '.manualAmount', rule.manualAmount, 'BW 顯示的折抵金額') + '<span>元</span></div>' +
      '<span class="note">不用 app 的規則算，直接拿這個數字分給' + who + '</span></div>';
  }
  function ruleKey(r) { return [r.type, num(r.threshold), num(r.value), num(r.rate), num(r.cap)].join('|'); }
  function ruleLabel(r, isFull) {
    var t = num(r.threshold) ? '滿 ' + num(r.threshold) + ' ' : '';
    if (r.type === 'pct') return t + (isFull ? '再' : '') + '打 ' + num(r.rate) + ' 折' + (num(r.cap) ? '（最多 ' + num(r.cap) + '）' : '');
    return t + '折 ' + num(r.value);
  }
  function rememberCoupon() {
    var s = st(), p = S.pref();
    [['coupon', 'recentCoupons'], ['full', 'recentFull']].forEach(function (k) {
      var r = s[k[0]];
      if (!r.enabled || r.mode === 'manual') return;
      if (r.type === 'fixed' && !num(r.value)) return;
      if (r.type === 'pct' && !num(r.rate)) return;
      var item = { type: r.type, threshold: r.threshold, value: r.value, rate: r.rate, cap: r.cap };
      var list = (p[k[1]] || []).filter(function (x) { return ruleKey(x) !== ruleKey(item); });
      list.unshift(item); p[k[1]] = list.slice(0, 4);
    });
    S.savePref();
  }
  function refreshLive() {
    var R = compute(), s = st();
    var set = function (id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; };
    set('liveSum', sumHtml(R)); var lsEl = document.getElementById('liveSum'); if (lsEl) animateCounts(lsEl);
    set('cStatus', statusHtml(R.coupon, s.coupon, '券'));
    set('fStatus', statusHtml(R.full, s.full, '滿額'));
    set('cResult', resultRowHtml(R.coupon, s.coupon, 'coupon'));
    set('fResult', resultRowHtml(R.full, s.full, 'full'));
    set('ptsLive', '+' + R.pointsEarned.toFixed(1) + ' 點');
    set('balLive', balanceHtml(R));
    set('cbStatus', couponBooksStatus());
    if (document.getElementById('cFav')) {
      set('cFav', favSaveHtml('coupon')); set('fFav', favSaveHtml('full'));
      set('qcCoupon', quickChips('coupon')); set('qcFull', quickChips('full'));
    }
    set('origNote', origNote());
    renderMainOnly();
  }

  /* 指定書清單 */
  function checklist(items, act) {
    var s = st();
    return '<div class="prev" style="max-height:none">' + items.map(function (b) {
      var p = person(b.ownerId);
      return '<button class="check" role="checkbox" aria-checked="' + (b._on ? 'true' : 'false') + '" data-act="' + act + '" data-book="' + b.id + '"><span class="bx">' + I.check + '</span>' + av(p, 26) +
        '<span class="t">' + esc(b.title || '（沒有書名）') + '</span><span>' + fmt(b.price) + '</span></button>';
    }).join('') + '</div>';
  }
  function publisherChips(act) {
    var pubs = [];
    st().books.forEach(function (b) { if (b.publisher && pubs.indexOf(b.publisher) < 0) pubs.push(b.publisher); });
    return pubs.map(function (p) { return '<button class="chip yel" data-act="' + act + '" data-pub="' + esc(p) + '">' + esc(p) + '</button>'; }).join('');
  }
  function couponBooksStatus() {
    var s = st(), c = s.coupon;
    var sel = s.books.filter(function (b) { return b.couponEligible; });
    var sum = sel.reduce(function (a, b) { return a + num(b.price); }, 0);
    var th = num(c.threshold), ok = sum >= th;
    return '<div class="found' + (ok ? '' : ' no') + '" style="display:flex;justify-content:space-between"><span>已選 ' + sel.length + ' 本 · 小計 <b>' + fmt(sum) + '</b></span><span>' +
      (th ? (ok ? '✓ 達到 ' + fmt(th) + ' 門檻' : '還差 ' + fmt(th - sum) + ' 元') : '') + '</span></div>';
  }
  LAYERS.couponBooks = function () {
    var s = st();
    var items = s.books.map(function (b) { return Object.assign({ _on: !!b.couponEligible }, b); });
    var body = '<div class="note">' + esc(s.coupon.enabled ? ruleLabel(s.coupon) : '') + '</div>' +
      '<div class="chips"><button class="chip" data-act="cbAll">全選</button><button class="chip" data-act="cbNone">清除</button>' + publisherChips('cbPub') + '</div>' +
      (s.books.length ? checklist(items, 'cbToggle') : '<div class="empty">書單是空的</div>') + '<div id="cbStatus">' + couponBooksStatus() + '</div>';
    return sheet('哪些書能用這張券？', body);
  };

  /* 倍送活動 */
  LAYERS.mult = function () {
    var s = st(), m = s.mults.filter(function (x) { return x.id === ui.data.mult; })[0];
    if (!m) return '';
    var items = s.books.map(function (b) { return Object.assign({ _on: Calc.multOf(b, s.mults) === m.id }, b); });
    var body = '<div style="display:flex;gap:10px"><label class="label" style="flex:1">活動名稱<input class="txt" data-mf="name" value="' + esc(m.name) + '" placeholder="例：東立活動"></label>' +
      '<label class="label" style="width:100px">倍數<input class="txt" inputmode="decimal" data-mf="mult" value="' + esc(m.mult) + '" placeholder="15"></label></div>' +
      '<label class="label">適用出版社（選填）<input class="txt" data-mf="publisher" value="' + esc(m.publisher || '') + '" placeholder="例：東立"></label>' +
      '<div class="note" style="margin-top:-8px">填了以後，出版社含這個字的書會自動套用；也可以在下面個別勾選</div>' +
      '<div class="note">勾選參加這個活動的書</div><div class="chips">' + publisherChips('multPub') + '</div>' +
      (s.books.length ? checklist(items, 'multToggle') : '<div class="empty">書單是空的</div>') +
      '<div style="display:flex;justify-content:space-between;align-items:center"><button class="danger" data-act="delMult">刪除這個活動</button>' +
      '<span id="mFav">' + multFavHtml(m) + '</span>' + '</div>';
    return sheet('點數倍送活動', body);
  };

  /* 書本詳細資料 */
  function origNote() {
    var b = book(ui.data.book);
    if (!b) return '';
    var o = b.orig || {};
    if (o.mode === 'rate' && num(o.rate)) return '原價約 <b>' + fmt(num(b.price) / Calc.toRate(o.rate)) + '</b> 元（推算的，可能差 1 元）';
    if (num(o.value) && num(b.price)) return '這本打了 <b>' + Calc.rateLabel(num(b.price) / num(o.value)) + '</b>';
    return '';
  }
  LAYERS.book = function () {
    var s = st(), b = book(ui.data.book);
    if (!b) return '';
    var o = b.orig || (b.orig = { mode: 'direct' });
    var h = '<div class="layer"><div class="dim" data-act="close"></div><div class="sheet" role="dialog" aria-label="書本詳細資料"><div class="grab"></div>';
    h += '<div class="sheet-head"><input class="txt" style="border:none;border-bottom:1.5px dashed var(--line2);border-radius:0;background:none;font-size:19px;font-weight:700;padding:0" data-bf="title" value="' + esc(b.title) + '" placeholder="書名" aria-label="書名"><button class="done" data-act="close">完成</button></div>';
    h += '<div class="toggle-row"><span>誰的書</span><div style="display:flex;gap:6px">' + s.people.map(function (p) {
      return '<button class="who' + (p.id === b.ownerId ? ' on' : '') + '" data-act="setOwner" data-id="' + p.id + '" aria-label="給' + esc(p.name) + '"><span class="ring">' + av(p, 40) + '</span></button>';
    }).join('') + '</div></div>';
    h += '<div style="display:flex;gap:10px"><label class="label" style="width:120px">購物車價格<input class="txt" inputmode="decimal" data-bf="price" value="' + esc(b.price) + '" style="font-size:20px"></label>' +
      '<label class="label" style="flex:1">出版社（選填）<input class="txt" data-bf="publisher" value="' + esc(b.publisher || '') + '" placeholder="例：東立出版社"></label></div>';
    h += '<div class="box"><div class="sec-head"><span style="font-size:15px">原價（選填）</span><span class="note ok" id="origNote">' + origNote() + '</span></div>';
    h += seg([['direct', '直接填'], ['rate', '用折數推'], ['paste', '貼書籍頁']], o.mode || 'direct', 'origMode');
    if (o.mode === 'rate') h += '<div class="line"><span>這本打</span><input class="num s" inputmode="decimal" data-bf="orig.rate" value="' + esc(o.rate || '') + '" placeholder="82" aria-label="折數"><span>折</span></div>';
    else if (o.mode === 'paste') {
      h += '<button class="link" style="align-self:flex-start" data-act="open" data-layer="help" data-topic="book">怎麼貼？</button>';
      h += '<textarea class="paste" style="min-height:90px" data-act-input="bookPage" placeholder="在照片長按書籍頁截圖的文字 → 全選 → 拷貝，貼到這裡">' + esc(ui.data.pageText || '') + '</textarea>';
      if (ui.data.pageMsg) h += '<div class="found' + (ui.data.pageOk ? '' : ' no') + '">' + ui.data.pageMsg + '</div>';
      if (num(o.value)) h += '<div class="line"><span>原價</span><input class="num" inputmode="decimal" data-bf="orig.value" value="' + esc(o.value) + '" aria-label="原價"><span>元</span></div>';
    } else h += '<div class="line"><span>原價</span><input class="num" inputmode="decimal" data-bf="orig.value" value="' + esc(o.value || '') + '" aria-label="原價"><span>元</span></div>';
    h += '</div>';
    h += '<div class="toggle-row"><span>類型</span><div style="width:180px">' + seg([['buy', '購書'], ['gift', '贈書']], b.type || 'buy', 'bookType') + '</div></div>';
    if (b.type === 'gift') h += '<div class="toggle-row"><span>贈書數量</span><input class="num s" inputmode="numeric" data-bf="qty" value="' + esc(b.qty || 1) + '" aria-label="數量"></div><div class="note" style="margin-top:-10px">價格請填購物車顯示的總價</div>';
    if (s.mults.length) {
      var hasAuto = s.mults.some(function (m) { return m.publisher; });
      var autoNote = hasAuto && (b.multId == null) ? (Calc.multOf(b, s.mults) ? '（依出版社）' : '') : '';
      h += '<div class="toggle-row"><span>點數倍送</span><div class="chips" style="justify-content:flex-end">' +
        (hasAuto ? '<button class="chip dark' + (b.multId == null ? ' on' : '') + '" data-act="bookMult" data-val="__auto">依出版社</button>' : '') +
        '<button class="chip dark' + (b.multId === '' || (!hasAuto && !b.multId) ? ' on' : '') + '" data-act="bookMult" data-val="">沒有</button>' +
        s.mults.map(function (m) { return '<button class="chip yel' + (b.multId === m.id ? ' on' : '') + '" data-act="bookMult" data-val="' + m.id + '">' + esc(m.name || '活動') + ' ' + esc(m.mult) + ' 倍</button>'; }).join('') + '</div></div>' +
        (autoNote ? '<div class="note" style="margin-top:-10px;text-align:right">目前套用：' + esc((s.mults.filter(function (m) { return m.id === Calc.multOf(b, s.mults); })[0] || {}).name || '') + autoNote + '</div>' : '');
    }
    if (s.coupon.enabled && s.coupon.scope === 'some') {
      h += '<div class="toggle-row"><span>適用優惠券「' + esc(ruleLabel(s.coupon)) + '」</span><button class="switch" role="switch" aria-checked="' + (b.couponEligible ? 'true' : 'false') + '" data-act="bookCoupon" aria-label="適用優惠券"><i></i></button></div>';
    }
    h += '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between"><button class="danger" data-act="delBook">刪除這本</button><button class="chip" data-act="addBookAgain">＋ 再加一本</button></div>';
    return h + '</div></div>';
  };

  /* 換人 */
  LAYERS.owner = function () {
    var s = st(), b = book(ui.data.book);
    if (!b) return '';
    return sheet('「' + (b.title || '這本書') + '」給誰？', '<div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center;padding:8px 0">' + s.people.map(function (p) {
      return '<button class="who' + (p.id === b.ownerId ? ' on' : '') + '" style="max-width:none" data-act="setOwnerClose" data-id="' + p.id + '"><span class="ring">' + av(p, 56) + '</span><span class="nm">' + esc(p.name) + '</span></button>';
    }).join('') + '<button class="who" data-act="setOwnerClose" data-id=""><span class="ring">' + av(null, 56) + '</span><span class="nm">先不指派</span></button></div>', '取消');
  };

  /* 頭像 */
  LAYERS.avatar = function () {
    var s = st(), p = person(ui.data.person);
    if (!p) return '';
    var body = '<div style="display:flex;align-items:center;gap:16px">' + av(p, 88) + '<label class="label" style="flex:1">名字<input class="txt" data-pf="name" value="' + esc(p.name) + '" maxlength="8" style="font-size:18px"></label></div>';
    // 角色：三種畫風 × 五種動物全部攤開，橫向滑動自由選（不受主題限制）
    var curSt = p.avStyle || document.documentElement.getAttribute('data-style') || 'bookshop';
    var ph = S.photo(p.id);
    body += '<div class="label">角色 <span class="note" style="display:inline;margin-left:6px">左右滑動看更多</span></div><div class="kind-strip">' +
      '<div class="kind-group"><label class="photo-pick' + (ph ? ' on' : '') + '" aria-label="用自己的照片">' +
      (ph ? '<img src="' + ph + '" alt="">' : I.camera + '<span>照片</span>') +
      '<input type="file" accept="image/*" data-act-file="photo" class="sr"></label></div>' + ['bookshop', 'playful', 'quiet'].map(function (sty) {
      return '<div class="kind-group">' + Av.kinds.map(function (k) {
        var on = !ph && p.avatar === k && curSt === sty;
        return '<button class="' + (on ? 'on' : '') + '" data-act="pickKind" data-val="' + k + '" data-style="' + sty + '" aria-pressed="' + on + '" aria-label="' + Av.names[k] + '">' + Av.svg(k, p.color, 50, sty) + '</button>';
      }).join('') + '</div>';
    }).join('') + '</div>';
    if (ph) body += '<div class="note" style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span>照片只存在這支手機；分享連結裡會顯示動物頭像</span><button class="link" data-act="delPhoto">移除照片</button></div>';
    body += '<div class="label">底色</div><div class="colors">' + Av.colors.map(function (c) {
      return '<button class="' + (p.color === c[0] ? 'on' : '') + '" style="background:' + c[0] + '" data-act="pickColor" data-val="' + c[0] + '" aria-label="' + c[1] + '"></button>';
    }).join('') + '</div>';
    body += p.id === s.buyerId ? '<div class="found">' + esc(p.name) + ' 是這次的買家（用他的帳號、優惠券和點數結帳）</div>' :
      '<button class="chip" style="justify-content:center;height:46px" data-act="makeBuyer" data-id="' + p.id + '">設為買家（改用 ' + esc(p.name) + ' 的帳號結帳）</button>';
    if (s.people.length > 1) body += '<button class="danger" data-act="delPerson">移除這位成員</button>';
    return sheet('換頭像', body);
  };

  /* 貼上購物車文字 */
  LAYERS.paste = function () {
    var d = ui.data, body = '';
    body += '<div class="note">在照片長按購物車截圖的文字 → 全選 → 拷貝，貼到下面。一次貼一張，可以連續貼。</div>';
    body += '<textarea class="paste" data-act-input="cart" placeholder="貼在這裡">' + esc(d.text || '') + '</textarea>';
    if (navigator.clipboard && navigator.clipboard.readText) body += '<button class="chip" style="align-self:flex-start" data-act="readClip">' + I.clip + '從剪貼簿貼上</button>';
    if (d.parsed) {
      var items = d.parsed.items, add = items.filter(function (x) { return !x.dup; });
      if (!items.length) body += '<div class="found no">沒有找到「購書：XX 元」或「贈書：XX 元」，確認一下貼的是購物車截圖的文字</div>';
      else {
        body += '<div class="found">抓到 ' + items.length + ' 本' + (items.length - add.length ? '（' + (items.length - add.length) + ' 本已經在書單裡）' : '') + '，新增 ' + add.length + ' 本 · ' + fmt(add.reduce(function (a, x) { return a + x.price; }, 0)) + ' 元</div>';
        body += '<div class="prev">' + items.map(function (x) {
          return '<div class="it' + (x.dup ? ' dup' : '') + '"><span class="t">' + esc(x.title || '（沒有書名）') + '</span>' + (x.type === 'gift' ? '<span class="chip-s gift">贈</span>' : '') + '<span>' + fmt(x.price) + '</span></div>';
        }).join('') + '</div>';
        if (d.parsed.subtotal != null) {
          var tot = st().books.reduce(function (a, b) { return a + num(b.price); }, 0) + add.reduce(function (a, x) { return a + x.price; }, 0);
          body += tot === d.parsed.subtotal ? '<div class="found">✓ 加進去後，合計 ' + fmt(tot) + ' 跟購物車小計一樣</div>' :
            '<div class="found no">購物車小計 ' + fmt(d.parsed.subtotal) + '，加進去後是 ' + fmt(tot) + '，差 ' + fmt(Math.abs(d.parsed.subtotal - tot)) + ' 元；可能還有截圖沒貼，或有重複</div>';
        }
        body += '<button class="copy-btn" style="margin-top:0" data-act="addParsed"' + (add.length ? '' : ' disabled') + '>加入 ' + add.length + ' 本' + (ui.view !== 'all' ? '給 ' + esc(person(ui.view).name) : '') + '</button>';
      }
    }
    return sheet('貼上購物車文字', body, '關閉', 'cart');
  };

  /* 分帳總覽 */
  LAYERS.split = function () {
    var R = compute(), s = st(), buyer = person(R.buyerId);
    var body = '<div class="note">結帳 ' + fmt(R.total) + ' 元由「' + esc(buyer ? buyer.name : '') + '」刷卡' + (R.pointsUsed ? '，另用掉 ' + fmt(R.pointsUsed) + ' 點' : '') + '</div>';
    R.people.forEach(function (x) {
      var p = person(x.id);
      if (!x.count && !x.isBuyer) return;
      var info = x.count + ' 本 · 購物車 ' + fmt(x.subtotal) + (x.coupon ? ' · 券 −' + fmt(x.coupon) : '') + (x.full ? ' · 滿額 −' + fmt(x.full) : '') + (x.realRate != null ? ' · 約 ' + Calc.rateLabel(x.realRate) : '');
      body += '<button class="split-p" data-act="view" data-id="' + x.id + '" style="width:100%;text-align:left">' + av(p, 44) + '<div class="i"><b>' + esc(p.name) + (x.isBuyer ? '・買家' : '') + '</b><div>' + info + '</div></div>' +
        '<div class="amt">' + fmt(x.isBuyer ? x.netCost : x.pay) + '<small>' + (x.isBuyer ? '自己負擔' : '要給買家') + '</small></div></button>';
    });
    if (buyer && buyer.points !== '' && buyer.points != null) body += '<div class="note">' + esc(buyer.name) + ' 的點數：' + num(buyer.points) + ' → 結帳後剩 ' + Calc.floor1(num(buyer.points) - R.pointsUsed + R.pointsEarned).toFixed(1) + ' 點</div>';
    if (R.realRate != null) body += '<div class="note">整筆真實折數約 ' + Calc.rateLabel(R.realRate) + (R.realRateComplete ? '' : '（只算有原價的 ' + R.origCount + ' 本）') + '</div>';
    body += '<div style="display:flex;gap:10px;margin-top:6px"><button class="copy-btn" style="flex:1;margin:0" data-act="copyAll">' + I.copy + '複製文字</button>' +
      '<button class="copy-btn" style="flex:1;margin:0;background:var(--dark);box-shadow:none" data-act="share">' + I.share + '分享連結</button></div>';
    body += '<div class="note">分享連結：明細（名字、書名、金額）存在網址裡，不會上傳到任何伺服器；只傳給合購的人</div>';
    body += '<button class="chip" style="justify-content:center;height:46px" data-act="open" data-layer="recon">和 BW 結帳頁對帳</button>';
    return sheet('分帳', body);
  };

  /* 更多 */
  LAYERS.more = function () {
    var list = S.savedList(), pref = S.pref();
    var body = '';
    if (ui.data.naming) {
      body += '<div style="display:flex;gap:8px"><input class="txt" data-act-input="saveName" id="saveName" value="' + esc(ui.data.name || '') + '" placeholder="例：方案 A 用 50 元券"><button class="done" data-act="doSave">存</button></div>';
    } else body += '<button class="menu-item" data-act="startSave">' + I.save + '暫存這筆</button>';
    body += '<button class="menu-item" data-act="open" data-layer="saved">' + I.list + '我的暫存<span class="r">' + list.length + ' 筆</span></button>';
    body += '<button class="menu-item" data-act="newCart">' + I.fresh + '開新的一筆<span class="r">保留成員</span></button>';
    body += '<button class="menu-item" data-act="excel">' + I.file + '匯出 Excel</button>';
    body += '<button class="menu-item" data-act="open" data-layer="backup">' + I.box + '備份與搬家<span class="r">換手機、重新安裝前用</span></button>';
    body += '<div class="menu-item" style="border:none">' + I.palette + '主題</div>' + themePicker();
    body += '<div class="line" style="font-size:14px;color:var(--muted)">標題圖示</div>' + seg([['book', '書本'], ['cat', '小貓'], ['none', '不要']], S.pref().titleMark || 'book', 'titleMark');
    body += '<div class="menu-item" style="border:none">' + I.type + '字體</div>';
    body += seg([['huninn', '粉圓'], ['wenkai', '霞鶩文楷'], ['noto', '思源黑體']], pref.font || 'huninn', 'font');
    body += '<div class="menu-item" style="border:none">' + I.spark + '動態效果</div>';
    body += seg([['full', '完整'], ['simple', '簡單'], ['off', '關閉']], S.pref().motion || 'full', 'motionPref');
    body += '<div class="line" style="font-size:14px;color:var(--muted)">視窗彈跳</div>' + seg([['low', '小'], ['mid', '中'], ['high', '大']], S.pref().bounce || 'mid', 'bouncePref');
    body += '<div class="note">' + (reduceMQ && reduceMQ.matches ? '手機已開啟「減少動態」，動畫會自動關閉' : '完整：介面動畫加上小貓；簡單：只有介面動畫') + '</div>';
    var sw = [['move', '移給別人'], ['delete', '刪除'], ['none', '不做事']];
    body += '<div class="menu-item" style="border:none">' + I.swipe + '滑動書本時</div>';
    body += '<div class="line" style="font-size:14px;color:var(--muted)">往左滑</div>' + seg(sw, pref.swipeLeft, 'swipePref', ' data-side="swipeLeft"');
    body += '<div class="line" style="font-size:14px;color:var(--muted)">往右滑</div>' + seg(sw, pref.swipeRight, 'swipePref', ' data-side="swipeRight"');
    body += '<div class="note" style="margin-top:6px">' + I.info.replace('<svg', '<svg width="14" height="14" style="vertical-align:-2px"') + ' 非官方工具，與 BOOK☆WALKER 無關。所有資料只存在這台裝置。計算結果僅供參考，請以 BW 結帳頁為準。</div>';
    return sheet('更多', body, '關閉');
  };
  LAYERS.saved = function () {
    var list = S.savedList();
    if (!list.length) return sheet('我的暫存', '<div class="empty">' + ill('cat-saved-plans', 104) + '還沒有暫存<br>在「更多 → 暫存這筆」或願望清單的「試算」存下組合</div>', '關閉');
    var rows = list.map(function (it) {
      var R = Calc.compute(it.data);
      var books = (it.data.books || []).filter(function (b) { return num(b.price) > 0; });
      var origAll = books.length && books.every(function (b) { var o = b.orig || {}; return o.mode === 'rate' ? num(o.rate) : num(o.value); });
      return { it: it, R: R, real: R.realRate, realOk: R.realRate != null && origAll, per: R.count ? (R.total + R.pointsUsed - R.pointsEarned) / R.count : null };
    });
    var sort = ui.data.sort || 'new';
    var sorters = {
      new: function (a, b) { return b.it.at - a.it.at; },
      real: function (a, b) { return (a.real == null ? 9 : a.real) - (b.real == null ? 9 : b.real); },
      total: function (a, b) { return a.R.total - b.R.total; }
    };
    rows.sort(sorters[sort]);
    var reals = rows.filter(function (r) { return r.real != null; }).map(function (r) { return r.real; });
    var best = reals.length ? Math.min.apply(null, reals) : null;
    var body = '<div class="chips"><span class="note" style="align-self:center">排序</span>' + [['new', '最新'], ['real', '真實折數'], ['total', '結帳金額']].map(function (o) {
      return '<button class="chip dark' + (sort === o[0] ? ' on' : '') + '" data-act="savedSort" data-val="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div>';
    body += rows.map(function (r) {
      var it = r.it, R = r.R, d = new Date(it.at);
      var isBest = best != null && r.real === best && reals.length > 1;
      var diff = '';
      if (r.real != null && best != null && !isBest && reals.length > 1) diff = '比最划算的貴 ' + Math.round((r.real / best - 1) * 1000) / 10 + '%';
      return '<div class="saved-card' + (isBest ? ' best' : '') + '">' +
        '<div class="sc-head"><div class="t"><b>' + esc(it.name) + '</b><span>' + (d.getMonth() + 1) + '/' + d.getDate() + ' · ' + R.count + ' 本</span></div>' + (isBest ? '<span class="badge">最划算</span>' : '') + '</div>' +
        '<div class="sc-grid">' +
        '<div><span>真實折數</span><b>' + (r.real != null ? Calc.rateLabel(r.real) : '—') + '</b>' + (r.real != null && !r.realOk ? '<em>部分書有原價</em>' : (r.real == null ? '<em>沒填原價</em>' : '')) + '</div>' +
        '<div><span>結帳</span><b>' + fmt(R.total) + '</b>' + (R.pointsUsed ? '<em>＋用 ' + fmt(R.pointsUsed) + ' 點</em>' : '') + '</div>' +
        '<div><span>回饋</span><b>+' + R.pointsEarned.toFixed(1) + '</b><em>點</em></div>' +
        '<div><span>平均每本</span><b>' + (r.per != null ? fmt(r.per) : '—') + '</b><em>扣掉回饋</em></div></div>' +
        (diff ? '<div class="note warn">' + diff + '</div>' : '') +
        '<div class="sc-act"><button class="mini" data-act="loadSaved" data-id="' + it.id + '">打開</button><button class="mini" data-act="dupSaved" data-id="' + it.id + '">複製</button><button class="mini" data-act="delSaved" data-id="' + it.id + '">刪除</button></div></div>';
    }).join('');
    body += '<div class="note">真實折數＝（結帳＋用掉的點數－回饋點數）÷ 原價；打開會取代目前的書單，想保留目前的先暫存一筆</div>';
    return sheet('我的暫存', body, '關閉');
  };

  /* ---------- 願望清單 ---------- */
  // 欄位：title、orig（原價，必填）、price（特價，選填）、author、series、publisher、ownerId、at、inCart
  function wPrice(w) { return num(w.price) || num(w.orig); }          // 實際要付的價格
  function wSale(w) { return num(w.price) && num(w.orig) && num(w.price) < num(w.orig); }
  function wSeries(w) { return (w.series || '').trim(); }
  function distinct(list, fn) { var o = []; list.forEach(function (w) { var v = fn(w); if (v && o.indexOf(v) < 0) o.push(v); }); return o.sort(); }
  function wishFiltered() {
    var f = ui.wf, q = (f.q || '').trim().toLowerCase();
    var list = S.wish().filter(function (w) {
      var p = wPrice(w);
      if (num(f.min) && p < num(f.min)) return false;
      if (num(f.max) && p > num(f.max)) return false;
      if (f.sale && !wSale(w)) return false;
      if (f.pub && w.publisher !== f.pub) return false;
      if (f.author && w.author !== f.author) return false;
      if (f.series === '__any' && !wSeries(w)) return false;
      else if (f.series === '__none' && wSeries(w)) return false;
      else if (f.series && f.series !== '__any' && f.series !== '__none' && wSeries(w) !== f.series) return false;
      if (f.who === 'none' && w.ownerId && person(w.ownerId)) return false;
      if (f.who && f.who !== 'none' && w.ownerId !== f.who) return false;
      if (q && [w.title, w.author, wSeries(w), w.publisher].join(' ').toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var sorters = {
      new: function (a, b) { return (b.at || 0) - (a.at || 0); },
      cheap: function (a, b) { return wPrice(a) - wPrice(b); },
      pricey: function (a, b) { return wPrice(b) - wPrice(a); },
      off: function (a, b) { var ra = num(a.orig) ? wPrice(a) / num(a.orig) : 1, rb = num(b.orig) ? wPrice(b) / num(b.orig) : 1; return ra - rb; },
      series: function (a, b) { var sa = wSeries(a) || '\uffff', sb = wSeries(b) || '\uffff'; return sa === sb ? String(a.title).localeCompare(String(b.title), 'zh-Hant', { numeric: true }) : sa.localeCompare(sb, 'zh-Hant'); }
    };
    return list.sort(sorters[f.sort] || sorters.new);
  }
  function chipRow(label, values, cur, act) {
    if (!values.length) return '';
    return '<div class="chips"><span class="note" style="align-self:center;min-width:44px">' + label + '</span>' + values.map(function (v) {
      return '<button class="chip' + (cur === v ? ' on' : '') + '" data-act="' + act + '" data-val="' + esc(v) + '">' + esc(v) + '</button>';
    }).join('') + '</div>';
  }
  function wishView() {
    var list = S.wish(), s = st(), f = ui.wf, h = '';
    h += '<div class="actions"><button class="paste-btn" data-act="open" data-layer="wishPaste">' + I.clip + '貼上書籍頁／願望清單頁</button>' +
      '<button class="sq-btn" data-act="wishNew" aria-label="手動新增">' + I.plus + '</button></div>';
    if (!list.length) return h + '<div class="list" style="margin-top:12px"><div class="empty">' + rabbitBox(false) + '還沒有想買的書<br>截下 BW 的書籍頁或願望清單頁<br>用原況文字拷貝後按上面的按鈕貼上</div></div>';
    var nFilter = ['min', 'max', 'pub', 'author', 'series', 'who', 'sale'].filter(function (k) { return f[k]; }).length;
    h += '<div class="card" style="gap:10px">';
    h += '<div style="display:flex;gap:8px"><input class="txt" data-wf="q" value="' + esc(f.q) + '" placeholder="搜尋書名、作者、系列" aria-label="搜尋" style="flex:1">' +
      '<button class="chip' + (ui.wfOpen || nFilter ? ' on' : '') + '" style="height:46px" data-act="wfOpen">篩選' + (nFilter ? ' ' + nFilter : '') + '</button></div>';
    h += '<div class="chips"><span class="note" style="align-self:center;min-width:44px">排序</span>' + [['new', '最新加入'], ['cheap', '便宜的先'], ['pricey', '貴的先'], ['off', '折扣多的先'], ['series', '依系列']].map(function (o) {
      return '<button class="chip dark' + ((f.sort || 'new') === o[0] ? ' on' : '') + '" data-act="wfSort" data-val="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div>';
    if (ui.wfOpen || nFilter) {
      h += '<div class="line"><span class="note" style="min-width:44px">價格</span><input class="num" inputmode="decimal" data-wf="min" value="' + esc(f.min) + '" placeholder="最低" aria-label="最低價格"><span>～</span>' +
        '<input class="num" inputmode="decimal" data-wf="max" value="' + esc(f.max) + '" placeholder="最高" aria-label="最高價格"><span>元</span></div>';
      h += '<div class="chips"><span class="note" style="align-self:center;min-width:44px"></span><button class="chip' + (f.sale ? ' on' : '') + '" data-act="wfSale">只看特價中</button></div>';
      h += chipRow('出版社', distinct(list, function (w) { return w.publisher; }), f.pub, 'wfPub');
      h += chipRow('作者', distinct(list, function (w) { return w.author; }), f.author, 'wfAuthor');
      var seriesList = distinct(list, wSeries);
      h += '<div class="chips"><span class="note" style="align-self:center;min-width:44px">系列</span>' +
        '<button class="chip dark' + (f.series === '__any' ? ' on' : '') + '" data-act="wfSeries" data-val="__any">系列作品</button>' +
        '<button class="chip dark' + (f.series === '__none' ? ' on' : '') + '" data-act="wfSeries" data-val="__none">非系列作品</button>' +
        seriesList.map(function (v) { return '<button class="chip' + (f.series === v ? ' on' : '') + '" data-act="wfSeries" data-val="' + esc(v) + '">' + esc(v) + '</button>'; }).join('') + '</div>';
      if (s.people.length > 1 || list.some(function (w) { return w.ownerId; })) {
        h += '<div class="chips"><span class="note" style="align-self:center;min-width:44px">想要的人</span>' + s.people.map(function (p) {
          return '<button class="chip' + (f.who === p.id ? ' on' : '') + '" data-act="wfWho" data-val="' + p.id + '">' + av(p, 22) + esc(p.name) + '</button>';
        }).join('') + '<button class="chip' + (f.who === 'none' ? ' on' : '') + '" data-act="wfWho" data-val="none">沒指定</button></div>';
      }
      if (nFilter) h += '<button class="link" style="align-self:flex-start" data-act="wfClear">清除篩選</button>';
    }
    h += '</div>';
    var shown = wishFiltered();
    var allOn = shown.length && shown.every(function (w) { return ui.wsel[w.id]; });
    h += '<div class="meta"><span>' + shown.length + ' / ' + list.length + ' 本</span><span style="display:flex;gap:12px">' +
      (list.some(function (w) { return w.inCart; }) ? '<button class="link" data-act="wishClearBought">清掉已加入購書的</button>' : '') +
      '<button class="link" data-act="wishAll">' + (allOn ? '取消全選' : '全選') + '</button></span></div>';
    var lastSeries = null, rows = '';
    shown.forEach(function (w) {
      if (f.sort === 'series') {
        var sr = wSeries(w) || '非系列作品';
        if (sr !== lastSeries) { rows += '<div class="group-head">' + esc(sr) + '</div>'; lastSeries = sr; }
      }
      var on = !!ui.wsel[w.id], p = person(w.ownerId);
      var sub = [];
      if (w.author) sub.push(esc(w.author));
      if (f.sort !== 'series' && wSeries(w) && wSeries(w) !== w.title) sub.push(esc(wSeries(w)));
      if (w.publisher) sub.push(esc(w.publisher));
      if (w.inCart) sub.push('已加入過購書');
      var fl = !ui.layer && ui.flashPrice ? ui.flashPrice.indexOf(w.id) : -1;
      var price = wSale(w) ? '<span class="price">' + fmt(w.price) + '<s>' + fmt(w.orig) + '</s><em>' + Calc.rateLabel(num(w.price) / num(w.orig)) + '</em></span>' :
        '<span class="price">' + (wPrice(w) ? fmt(wPrice(w)) : '<span class="warn" style="font-size:13px">沒填原價</span>') + '</span>';
      // 滑動刪除：方向跟著「滑動書本時」設成刪除的那一邊（都沒設就往左滑）
      var pf0 = S.pref(), delLeft = pf0.swipeLeft === 'delete' || pf0.swipeRight !== 'delete';
      rows += '<div class="row-wrap"><div class="row-back ' + (delLeft ? 'right' : 'left') + ' del"><button class="del-btn" data-act="wishDelRow" data-id="' + w.id + '">刪除</button></div>';
      if (fl >= 0) price = price.replace('<span class="price', '<span style="animation-delay:' + (200 + Math.min(fl, 10) * 90) + 'ms" class="flip price');
      rows += '<div class="wish-row" data-row="w-' + w.id + '"><button class="check" role="checkbox" aria-checked="' + on + '" data-act="wishToggle" data-id="' + w.id + '" aria-label="選取 ' + esc(w.title) + '"><span class="bx">' + I.check + '</span></button>' +
        (p ? av(p, 28) : '') +
        '<button class="body" data-act="wishEdit" data-id="' + w.id + '"><span class="ttl">' + esc(w.title || '（沒有書名）') + '</span>' + (sub.length ? '<span class="note">' + sub.join(' · ') + '</span>' : '') + '</button>' + price + '</div></div>';
    });
    h += '<div class="list">' + (rows || '<div class="empty">' + ill('cat-thinking', 80) + '沒有符合條件的書</div>') + '</div>';
    return h;
  }
  function wishSelected() { return S.wish().filter(function (w) { return ui.wsel[w.id]; }); }
  function wishBar() {
    var sel = wishSelected();
    if (!sel.length) return '';
    var sum = sel.reduce(function (a, w) { return a + wPrice(w); }, 0);
    return '<div class="r1"><div><div class="lab">已選 ' + sel.length + ' 本</div><div class="big">' + fmt(sum) + '<small>元</small></div></div>' +
      '<div style="display:flex;gap:6px"><button class="go" style="background:var(--dark2);color:var(--bg);padding:0 12px" data-act="open" data-layer="wishDisc" aria-label="套用折扣">' + I.tag + '</button><button class="go" style="background:var(--dark2);color:var(--bg)" data-act="open" data-layer="trial">試算</button>' +
      '<button class="go" data-act="wishToCart">加入購書' + I.chev + '</button></div></div>';
  }
  function wishItem(id) { return S.wish().filter(function (w) { return w.id === id; })[0] || null; }
  function wishAsBook(w, fallbackOwner) {
    return { id: S.uid(), title: w.title, ownerId: w.ownerId && person(w.ownerId) ? w.ownerId : (fallbackOwner || null), price: wPrice(w), type: 'buy', qty: 1,
      publisher: w.publisher || '', author: w.author || '', series: wSeries(w) || '',
      orig: num(w.orig) ? { mode: 'direct', value: w.orig } : { mode: 'direct' }, multId: null, couponEligible: true, fromWish: w.id };
  }
  function wishToCart(items) {
    var s = st(), ids = [];
    items.forEach(function (w) { var nb = wishAsBook(w); s.books.push(nb); ids.push(nb.id); w.inCart = true; });
    S.save(); S.saveWish();
    ui.fresh = ids;
    return ids;
  }
  function newWish(fields) {
    var w = Object.assign({ id: S.uid(), title: '', orig: '', price: '', author: '', series: '', publisher: '', ownerId: null, at: Date.now() }, fields);
    S.wish().unshift(w); return w;
  }

  /* 願望清單：勾選的書一次套用折扣（特價＝原價×折數，四捨五入） */
  LAYERS.wishDisc = function () {
    var sel = wishSelected(), d = ui.data, mode = d.mode || 'rate', rate = Calc.toRate(d.rate || '');
    var ok = mode === 'clear' || (num(d.rate) && rate < 1);
    var body = '<div class="note">已選 ' + sel.length + ' 本。例：75 ＝ 75 折、7 ＝ 7 折；特價＝原價 × 折數，四捨五入到整數</div>';
    body += seg([['rate', '打折'], ['clear', '清除特價（回到原價）']], mode, 'discMode');
    if (mode === 'rate') body += '<div class="line"><span>打</span><input class="num" inputmode="decimal" data-act-input="discRate" value="' + esc(d.rate || '') + '" placeholder="75" aria-label="折數"><span>折</span>' +
      [['79', '79'], ['75', '75'], ['7', '7'], ['5', '5']].map(function (x) { return '<button class="chip-sm" data-act="discQuick" data-val="' + x[0] + '">' + x[1] + ' 折</button>'; }).join('') + '</div>';
    body += '<div class="prev">' + sel.map(function (w) {
      var o = num(w.orig), np = mode === 'clear' ? o : (ok && o ? Math.round(o * rate) : null);
      return '<div class="it"><span class="t">' + esc(w.title || '（沒有書名）') + '</span>' + (!o ? '<span class="note">沒有原價，略過</span>' :
        '<span>' + (wSale(w) ? '<s class="note">' + fmt(w.price) + '</s> ' : '') + (np != null ? '→ <b>' + fmt(np) + '</b>' : fmt(wPrice(w))) + '</span>') + '</div>';
    }).join('') + '</div>';
    body += '<button class="copy-btn" data-act="discApply"' + (ok ? '' : ' disabled') + '>' + (mode === 'clear' ? '清除 ' + sel.length + ' 本的特價' : ok ? '套用 ' + Calc.rateLabel(rate) + ' 到 ' + sel.length + ' 本' : '先填折數') + '</button>';
    return sheet('一次套用折扣', body, '關閉');
  };

  /* 備份與搬家：匯出成檔案或一段文字，在新的地方匯入 */
  function bkCounts(o) {
    return { cart: o.cart && o.cart.books ? o.cart.books.length : 0, wish: o.wish ? o.wish.length : 0, saved: o.saved ? o.saved.length : 0, photos: o.photos ? Object.keys(o.photos).length : 0, pref: !!o.pref };
  }
  LAYERS.backup = function () {
    var d = ui.data, inc = d.inc || (d.inc = { cart: true, wish: true, saved: true, pref: true, photos: true });
    var c = bkCounts(S.exportData({ cart: 1, wish: 1, saved: 1, pref: 1, photos: 1 }));
    var item = function (k, label) { return '<button class="check" role="checkbox" aria-checked="' + !!inc[k] + '" data-act="bkInc" data-val="' + k + '"><span class="bx">' + I.check + '</span><span class="t">' + label + '</span></button>'; };
    var body = '<div class="ill-row">' + ill('cat-saved-plans', 60) + '<span>換手機、或重新加入主畫面之前，先在這裡備份；到新的地方再匯入</span></div>';
    body += '<div class="label">匯出</div><div class="prev" style="max-height:none">' + item('cart', '這次購書（' + c.cart + ' 本，含成員和優惠設定）') + item('wish', '願望清單（' + c.wish + ' 本）') +
      item('saved', '我的暫存（' + c.saved + ' 筆）') + item('pref', '設定與常用（主題、常用優惠、倍送）') + item('photos', '照片頭像（' + c.photos + ' 張）') + '</div>';
    body += '<div style="display:flex;gap:8px"><button class="copy-btn" style="margin:0;flex:1" data-act="bkFile">' + I.file + '存成檔案</button><button class="copy-btn" style="margin:0;flex:1;background:var(--dark2)" data-act="bkCopy">' + I.copy + '複製成文字</button></div>';
    body += '<div class="label" style="margin-top:6px">匯入</div>';
    body += '<label class="chip" style="justify-content:center;height:46px">' + I.box + '選擇備份檔<input type="file" accept=".json,application/json,text/plain" data-act-file="backup" class="sr"></label>';
    body += '<textarea class="paste" style="min-height:70px" data-act-input="bkText" placeholder="或把備份文字貼在這裡（BWBK1: 開頭）">' + esc(d.bkText || '') + '</textarea>';
    if (d.bkErr) body += '<div class="found no">' + esc(d.bkErr) + '</div>';
    if (d.imp) {
      var ic = bkCounts(d.imp), op = d.op || (d.op = { cart: ic.cart ? 'replace' : 'skip', wish: 'merge', saved: 'merge', pref: 'skip' });
      body += '<div class="found">讀到 ' + new Date(d.imp.at || Date.now()).toLocaleString('zh-TW') + ' 的備份</div>';
      if (d.imp.cart) body += '<div class="toggle-row"><span>這次購書 ' + ic.cart + ' 本</span>' + seg([['replace', '取代目前的'], ['skip', '不匯入']], op.cart, 'bkOp', ' data-k="cart"') + '</div>';
      if (d.imp.wish) body += '<div class="toggle-row"><span>願望清單 ' + ic.wish + ' 本</span>' + seg([['merge', '合併'], ['replace', '取代'], ['skip', '不匯入']], op.wish, 'bkOp', ' data-k="wish"') + '</div>';
      if (d.imp.saved) body += '<div class="toggle-row"><span>我的暫存 ' + ic.saved + ' 筆</span>' + seg([['merge', '合併'], ['skip', '不匯入']], op.saved, 'bkOp', ' data-k="saved"') + '</div>';
      if (d.imp.pref) body += '<div class="toggle-row"><span>設定與常用</span>' + seg([['apply', '套用'], ['skip', '不匯入']], op.pref, 'bkOp', ' data-k="pref"') + '</div>';
      body += '<div class="note">合併：跳過已經有的同一本書；照片頭像會一起匯入</div>';
      body += '<button class="copy-btn" style="margin-top:0" data-act="bkImport">匯入</button>';
    }
    return sheet('備份與搬家', body, '關閉');
  };
  function bkRead(text) {
    var tx = String(text || '').trim();
    var done = function (o) {
      if (!o || o.app !== 'bw-calc') throw new Error('bad');
      if (o.cart && !(o.cart.people && o.cart.people.length && Array.isArray(o.cart.books))) delete o.cart;
      if (o.wish && !Array.isArray(o.wish)) delete o.wish;
      if (o.saved && !Array.isArray(o.saved)) delete o.saved;
      if (o.pref && typeof o.pref !== 'object') delete o.pref;
      ui.data.imp = o; ui.data.op = null; ui.data.bkErr = ''; renderLayer();
    };
    var fail = function () { ui.data.imp = null; ui.data.bkErr = '看不懂這份備份，確認是「備份與搬家」匯出的檔案或文字'; renderLayer(); };
    try {
      var m = tx.match(/BWBK1:([A-Za-z0-9_\-]+)/);
      if (m) decodeShare(m[1]).then(done).catch(fail);
      else done(JSON.parse(tx));
    } catch (e) { fail(); }
  }
  function bkImport() {
    var o = ui.data.imp, op = ui.data.op || {}, s0 = st(), msg = [], added = 0;
    if (o.cart && op.cart === 'replace') { S.replace(S.fixCart(S.clone(o.cart))); msg.push('購書 ' + o.cart.books.length + ' 本'); ui.fresh = o.cart.books.map(function (b) { return b.id; }); }
    if (o.wish && op.wish !== 'skip') {
      var cur = op.wish === 'replace' ? [] : S.wish().slice();
      o.wish.forEach(function (w) {
        if (!w || typeof w !== 'object') return;
        if (cur.some(function (x) { return Parse.sameBook(x.title, w.title, 0.8) && num(x.orig) === num(w.orig); })) return;
        cur.push(Object.assign({}, w, { id: cur.some(function (x) { return x.id === w.id; }) || !w.id ? S.uid() : w.id })); added++;
      });
      S.replaceWish(cur); msg.push('願望清單 ' + (op.wish === 'replace' ? cur.length : '+' + added) + ' 本');
    }
    if (o.saved && op.saved === 'merge') {
      var sv = S.savedList(), ids = sv.map(function (x) { return x.id; }), n = 0;
      o.saved.forEach(function (x) { if (x && x.data && ids.indexOf(x.id) < 0) { sv.push(x); n++; } });
      S.replaceSaved(sv); msg.push('暫存 +' + n + ' 筆');
    }
    if (o.pref && op.pref === 'apply') { S.replacePref(o.pref); applyFont(); applyBounce(); msg.push('設定'); }
    if (o.photos) S.mergePhotos(o.photos);
    ui.view = 'all'; ui.tab = 'cart';
    closeAll();
    fxLater(function () { cardFx({ kind: 'receipt', img: 'cat-saved-plans', title: '搬家完成', sub: msg.join('、') || '沒有匯入任何東西' }); });
    if (!charOn()) toast('已匯入：' + (msg.join('、') || '沒有東西'));
  }
  function bkPayload() { return S.exportData(ui.data.inc || {}); }
  function bkFile() {
    var o = bkPayload(), name = 'BookWalker-Planner-備份-' + new Date().toISOString().slice(0, 10) + '.json';
    var blob = new Blob([JSON.stringify(o)], { type: 'application/json' });
    try {
      var f = new File([blob], name, { type: 'application/json' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f], title: name }).then(function () { cheer('備份好了，記得存到「檔案」'); }, function () {}); return; }
    } catch (e) {}
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    cheer('備份檔下載好了');
  }
  function bkCopy() {
    encodeShare(bkPayload()).then(function (code) { copyText('BWBK1:' + code); });
  }

  /* 試算：用目前的優惠設定，算勾選的書（可選擇加上這次購書） */
  function trialState() {
    var s = S.clone(st()), sel = wishSelected();
    if (!ui.data.withCart) s.books = [];
    sel.forEach(function (w) { s.books.push(wishAsBook(w, s.buyerId)); });
    s.books.forEach(function (b) { if (!b.ownerId) b.ownerId = s.buyerId; });
    return s;
  }
  LAYERS.trial = function () {
    var ts = trialState(), R = Calc.compute(ts), body = '';
    body += seg([['', '只算勾選的書'], ['1', '加上這次購書']], ui.data.withCart ? '1' : '', 'trialMode');
    body += '<div class="sum">' + sumHtml(R) + '</div>';
    body += '<div class="card" style="margin-top:0">';
    body += '<div class="kv"><span>' + R.count + ' 本 · 購物合計</span><span>' + fmt(R.subtotal) + '</span></div>';
    if (R.coupon.enabled) body += '<div class="kv m"><span>優惠券</span><span>' + (R.coupon.met ? '−' + fmt(R.coupon.amount) : '還差 ' + fmt(R.coupon.gap) + ' 元') + '</span></div>';
    if (R.pointsUsed) body += '<div class="kv m"><span>點數折抵</span><span>−' + fmt(R.pointsUsed) + '</span></div>';
    if (R.full.enabled) body += '<div class="kv m"><span>滿額折扣</span><span>' + (R.full.met ? '−' + fmt(R.full.amount) : '還差 ' + fmt(R.full.gap) + ' 元') + '</span></div>';
    body += '<div class="dash"></div><div class="due"><span>結帳</span><b>' + fmt(R.total) + '<small style="font-size:15px;font-weight:400;color:var(--ink);margin-left:4px">元</small></b></div>';
    body += '<div class="note">回饋 +' + R.pointsEarned.toFixed(1) + ' 點' + (R.realRate != null ? ' · 真實折數約 ' + Calc.rateLabel(R.realRate) + (R.realRateComplete ? '' : '（' + R.origCount + ' 本有原價）') : '') + '</div>';
    body += '</div>';
    body += '<div class="note">用的是「優惠設定」目前的券、點數、滿額條件；想換條件可以先去優惠設定改</div>';
    body += '<div style="display:flex;gap:10px"><button class="chip" style="flex:1;justify-content:center;height:48px" data-act="trialSave">存成暫存方案</button>' +
      '<button class="chip on" style="flex:1;justify-content:center;height:48px" data-act="wishToCart">加入這次購書</button></div>';
    return sheet('試算', body, '關閉');
  };

  LAYERS.wishPaste = function () {
    var d = ui.data, s = st(), body = '';
    body += '<div class="note">在照片長按 BW「書籍頁」或「願望清單頁」截圖的文字 → 全選 → 拷貝，貼到下面。可以連續貼。</div>';
    body += '<textarea class="paste" data-act-input="wishPage" placeholder="貼在這裡">' + esc(d.text || '') + '</textarea>';
    if (d.items) {
      if (!d.items.length) body += '<div class="found no">沒找到價格，確認貼的是書籍頁或願望清單頁的文字</div>';
      else {
        var add = d.items.filter(function (x) { return !x.dup; });
        body += '<div class="found">抓到 ' + d.items.length + ' 本' + (d.items.length - add.length ? '（' + (d.items.length - add.length) + ' 本已經在清單裡）' : '') + '</div>';
        body += '<div class="prev">' + d.items.map(function (x) {
          return '<div class="it' + (x.dup ? ' dup' : '') + '"><span class="t">' + esc(x.title || '（沒有書名）') + (x.author ? '<span class="note"> · ' + esc(x.author) + '</span>' : '') + '</span>' +
            '<span>' + (x.price ? fmt(x.price) + ' <s class="note">' + fmt(x.orig) + '</s>' : fmt(x.orig)) + '</span></div>';
        }).join('') + '</div>';
        if (s.people.length > 1) {
          body += '<div class="toggle-row"><span>誰想要？</span><div style="display:flex;gap:6px">' + s.people.map(function (p) {
            return '<button class="who' + (d.who === p.id ? ' on' : '') + '" data-act="wpWho" data-id="' + p.id + '" aria-label="' + esc(p.name) + '"><span class="ring">' + av(p, 38) + '</span></button>';
          }).join('') + '</div></div>';
        }
        var enr = d.items.filter(function (x) { return x.enrich; }).length;
        if (enr) body += '<div class="note">已在清單裡的 ' + enr + ' 本，會補上出版社、系列、作者或新的特價</div>';
        var lbl = [add.length ? '加入 ' + add.length + ' 本' : '', enr ? '更新 ' + enr + ' 本' : ''].filter(Boolean).join('、') || '都已經在清單裡';
        body += '<button class="copy-btn" style="margin-top:0" data-act="wishAddParsed"' + (add.length || enr ? '' : ' disabled') + '>' + lbl + '</button>';
      }
    }
    return sheet('貼上 BW 頁面', body, '關閉', 'wish');
  };
  function parseWishText(text) {
    var items = [];
    var wl = Parse.parseWishlist(text);
    if (wl.length) items = wl.map(function (x) { return { title: x.title, author: x.author, orig: x.orig, price: x.sale || '', series: '', publisher: '' }; });
    else {
      var bp = Parse.parseBookPage(text);
      if (bp.sale) {
        var series = bp.series || '';
        items = [{ title: bp.title, author: bp.author, orig: bp.orig || bp.sale, price: bp.orig && bp.sale !== bp.orig ? bp.sale : '', series: series, publisher: bp.publisher }];
      }
    }
    var existing = S.wish().slice();
    items.forEach(function (x) {
      var e = existing.filter(function (w) { return Parse.sameBook(w.title, x.title, 0.8) && num(w.orig) === num(x.orig); })[0];
      x.dup = !!e;
      if (e && e.id && ((x.publisher && !e.publisher) || (x.series && !e.series) || (x.author && !e.author) || (num(x.price) && num(x.price) !== num(e.price)))) x.enrich = e.id;
      if (!x.dup) existing.push(x);
    });
    return items;
  }
  LAYERS.wishItem = function () {
    var w = wishItem(ui.data.id), s = st();
    if (!w) return '';
    var body = '<label class="label">書名<input class="txt" data-wi="title" value="' + esc(w.title) + '"></label>' +
      '<div style="display:flex;gap:10px"><label class="label" style="flex:1"><span>原價 <b class="warn">*</b></span><input class="txt" inputmode="decimal" data-wi="orig" value="' + esc(w.orig || '') + '" placeholder="必填"></label>' +
      '<label class="label" style="flex:1">特價（選填）<input class="txt" inputmode="decimal" data-wi="price" value="' + esc(w.price || '') + '" placeholder="沒特價就空著"></label></div>' +
      '<div style="display:flex;gap:10px"><label class="label" style="flex:1">作者（選填）<input class="txt" data-wi="author" value="' + esc(w.author || '') + '"></label>' +
      '<label class="label" style="flex:1">出版社（選填）<input class="txt" data-wi="publisher" value="' + esc(w.publisher || '') + '"></label></div>' +
      '<label class="label">系列（選填）<input class="txt" data-wi="series" value="' + esc(w.series || '') + '" placeholder="不是系列作品就空著"></label>' +
      (!w.series && Parse.guessSeries(w.title) && Parse.guessSeries(w.title) !== w.title ? '<button class="link" style="align-self:flex-start;margin-top:-8px" data-act="guessSeries">用書名猜：' + esc(Parse.guessSeries(w.title)) + '</button>' : '');
    if (!num(w.orig)) body += '<div class="found no">原價是必填，沒填的書不能試算或加入購書</div>';
    body += '<div class="toggle-row"><span>誰想要？</span><div style="display:flex;gap:6px">' + s.people.map(function (p) {
      return '<button class="who' + (w.ownerId === p.id ? ' on' : '') + '" data-act="wiWho" data-id="' + p.id + '" aria-label="' + esc(p.name) + '"><span class="ring">' + av(p, 38) + '</span></button>';
    }).join('') + '</div></div>';
    body += '<div class="note">特價會變動，加入購書後記得用購物車的價格核對</div>';
    body += '<div style="display:flex;gap:10px;align-items:center;justify-content:space-between"><button class="danger" data-act="wishDel">從清單刪除</button><button class="chip" data-act="wishOneToCart"' + (num(w.orig) ? '' : ' disabled') + '>加入這次購書</button></div>';
    return sheet('願望清單的書', body);
  };

  /* ---------- 1.1：對帳 ---------- */
  function reconRows(R, bw) {
    var rows = [['購物合計', R.subtotal, bw.subtotal], ['優惠券', R.coupon.amount, bw.coupon], ['點數折抵', R.pointsUsed, bw.points],
      ['滿額折扣', R.full.amount, bw.full], ['結帳金額', R.total, bw.total], ['回饋點數', R.pointsEarned, bw.earned]];
    return rows.filter(function (r) { return r[2] != null; });
  }
  function reconStatus(R) {
    var rc = st().recon;
    if (!rc || !rc.bw || rc.bw.total == null) return null;
    var d = R.total - rc.bw.total;
    return { ok: d === 0, diff: d };
  }
  LAYERS.recon = function () {
    var d = ui.data, R = compute(), body = '';
    body += '<div class="note">在 BW 結帳頁（「支付金額」那一塊）截圖，用原況文字全選拷貝，貼到下面。也可以直接在網頁上選取那一塊文字拷貝。</div>';
    body += '<textarea class="paste" style="min-height:100px" data-act-input="ckPage" placeholder="貼在這裡">' + esc(d.text || '') + '</textarea>';
    var bw = d.ck || (st().recon && st().recon.bw);
    if (d.ck && !d.ck.found) body += '<div class="found no">沒找到「結帳金額」「折價券折抵」這些字，確認貼的是結帳頁的「支付金額」區塊</div>';
    if (bw && bw.found) {
      var rows = reconRows(R, bw), bad = rows.filter(function (r) { return Math.abs(r[1] - r[2]) > (r[0] === '回饋點數' ? 0.05 : 0.5); });
      body += '<div class="recon"><div class="rc-h"><span></span><span>app</span><span>BW</span><span></span></div>' + rows.map(function (r) {
        var pts = r[0] === '回饋點數', ok = Math.abs(r[1] - r[2]) <= (pts ? 0.05 : 0.5);
        var f = function (v) { return pts ? Number(v).toFixed(1) : fmt(v); };
        return '<div class="rc-r' + (ok ? '' : ' bad') + '"><span>' + r[0] + '</span><span>' + f(r[1]) + '</span><span>' + f(r[2]) + '</span><span>' + (ok ? '✓' : '差 ' + f(Math.abs(r[1] - r[2]))) + '</span></div>';
      }).join('') + '</div>';
      if (!bad.length) {
        var celR = d.ck && charOn() && ui.data.celebrated !== d.text; if (d.ck) ui.data.celebrated = d.text;
        body += '<div class="ill-msg">' + (celR ? celebrateIll('cat-reconcile', 96) : ill('cat-reconcile', 96)) + '<div class="found">✓ 全部一致，分帳可以放心用</div></div>';
      }
      else {
        var subBad = bad.some(function (r) { return r[0] === '購物合計'; });
        body += '<div class="ill-row">' + ill('cat-thinking', 56) + '<span>有 ' + bad.length + ' 項和 BW 不一樣</span></div>';
        if (subBad) body += '<div class="found no">購物合計不一樣：書單可能少了、多了，或價格和購物車不同，先檢查書單</div>';
        body += '<div class="note">按「套用 BW 的金額」：優惠券、點數、滿額會改成 BW 的數字（「照 BW 填」），分帳就會跟 BW 一致。差異的原因可以回報給我修正計算規則。</div>';
        body += '<button class="copy-btn" style="margin-top:0" data-act="ckApply">套用 BW 的金額</button>';
      }
      if (d.ck && !bad.length) body += '<button class="chip" style="justify-content:center;height:46px" data-act="ckSave">記下這次對帳結果</button>';
    }
    return sheet('和 BW 結帳頁對帳', body, '關閉', 'checkout');
  };

  /* ---------- 1.1：差額提示＋湊單 ---------- */
  function gaps(R) {
    var g = [];
    if (R.coupon.enabled && !R.coupon.met && R.coupon.gap > 0) g.push({ kind: 'coupon', label: '優惠券', gap: R.coupon.gap });
    if (R.full.enabled && !R.full.met && R.full.gap > 0) g.push({ kind: 'full', label: '滿額', gap: R.full.gap });
    return g;
  }
  function fillCandidates() {
    var s = st(), R = compute(), g = gaps(R);
    if (!g.length) return { g: g, list: [] };
    var inCart = {};
    s.books.forEach(function (b) { if (b.fromWish) inCart[b.fromWish] = true; });
    var pool = S.wish().filter(function (w) {
      return num(w.orig) && !inCart[w.id] && !s.books.some(function (b) { return Parse.similarity(b.title, w.title) >= 0.8; });
    });
    var test = function (ws) {
      var t = S.clone(s);
      ws.forEach(function (w) { t.books.push(wishAsBook(w)); });
      var R2 = Calc.compute(t);
      var closes = g.every(function (x) { return x.kind === 'coupon' ? R2.coupon.met : R2.full.met; });
      return { ws: ws, R2: R2, closes: closes, extra: R2.total - R.total };
    };
    var list = pool.map(function (w) { return test([w]); });
    var singles = list.filter(function (x) { return x.closes; });
    if (!singles.length && pool.length > 1) {
      var cheap = pool.slice().sort(function (a, b) { return wPrice(a) - wPrice(b); }).slice(0, 15);
      for (var i = 0; i < cheap.length; i++) for (var j = i + 1; j < cheap.length; j++) list.push(test([cheap[i], cheap[j]]));
    }
    list.sort(function (a, b) { return (b.closes - a.closes) || (a.extra - b.extra); });
    return { g: g, list: list.slice(0, 6), R: R };
  }
  LAYERS.fill = function () {
    var fc = fillCandidates(), body = '';
    if (!fc.g.length) {
      var cel = ui.data.celebrate && charOn(); ui.data.celebrate = false;
      return sheet('湊單建議', '<div class="ill-msg">' + (cel ? celebrateIll('cat-happy', 96) : ill('cat-happy', 96)) + '<div class="found">✓ 優惠券和滿額都達到門檻了</div></div>', '關閉');
    }
    body += '<div class="found no">' + fc.g.map(function (x) { return x.label + '還差 ' + fmt(x.gap) + ' 元'; }).join('・') + '</div>';
    if (!fc.list.length) return sheet('湊單建議', body + '<div class="empty">' + ill('cat-thinking', 80) + '願望清單裡沒有可以湊的書（要有原價才能算）</div>', '關閉');
    body += '<div class="note">從願望清單試算：加了以後實際要多付多少（已扣掉多拿到的折扣）</div>';
    body += fc.list.map(function (x) {
      var names = x.ws.map(function (w) { return esc(w.title || '（沒有書名）'); }).join(' ＋ ');
      var price = x.ws.reduce(function (a, w) { return a + wPrice(w); }, 0);
      return '<div class="fill-row' + (x.closes ? '' : ' no') + '"><div class="i"><b>' + names + '</b><div class="note">' + fmt(price) + ' 元 → 結帳 ' + fmt(x.R2.total) +
        (x.R2.realRate != null ? '・真實折數約 ' + Calc.rateLabel(x.R2.realRate) : '') + '<br>' + fc.g.map(function (gg) {
          var r2 = gg.kind === 'coupon' ? x.R2.coupon : x.R2.full;
          return r2.met ? '<span class="ok">' + gg.label + '達標</span>' : '<span class="warn">' + gg.label + '還差 ' + fmt(r2.gap) + '</span>';
        }).join('・') + '</div></div>' +
        '<div class="amt"><span class="note">實際多付</span><b>' + fmt(x.extra) + '</b></div>' +
        '<button class="mini" data-act="fillAdd" data-ids="' + x.ws.map(function (w) { return w.id; }).join(',') + '">加入</button></div>';
    }).join('');
    return sheet('湊單建議', body, '關閉');
  };

  /* ---------- 1.1：分享連結（資料放在網址 # 後面，不會傳到伺服器） ---------- */
  function b64u(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64u(str) { str = str.replace(/-/g, '+').replace(/_/g, '/'); while (str.length % 4) str += '='; var b = atob(str), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; }
  function streamBytes(bytes, stream) { return new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer().then(function (ab) { return new Uint8Array(ab); }); }
  function sharePayload(R) {
    var s = st();
    return {
      v: 1, d: Date.now(), t: R.total, s: R.subtotal, c: R.coupon.amount, p: R.pointsUsed, f: R.full.amount, e: R.pointsEarned, pm: s.pointsMode,
      m: R.people.filter(function (x) { return x.count || x.isBuyer; }).map(function (x) {
        var p = person(x.id);
        return { n: p.name, a: p.avatar, k: p.color, s: p.avStyle || undefined, b: x.isBuyer ? 1 : 0, pay: x.isBuyer ? x.netCost : x.pay, sub: x.subtotal, cp: x.coupon, fl: x.full, rr: x.realRate,
          bk: s.books.filter(function (b) { return b.ownerId === x.id; }).map(function (b) { return [b.title || '', num(b.price), b.type === 'gift' ? 1 : 0]; }) };
      })
    };
  }
  function encodeShare(obj) {
    var bytes = new TextEncoder().encode(JSON.stringify(obj));
    if (window.CompressionStream) return streamBytes(bytes, new CompressionStream('deflate-raw')).then(function (z) { return 'z' + b64u(z); }).catch(function () { return 'j' + b64u(bytes); });
    return Promise.resolve('j' + b64u(bytes));
  }
  function decodeShare(code) {
    var raw = unb64u(code.slice(1));
    var p = code[0] === 'z' ? streamBytes(raw, new DecompressionStream('deflate-raw')) : Promise.resolve(raw);
    return p.then(function (u) { return JSON.parse(new TextDecoder().decode(u)); });
  }
  function doShare(pid) {
    var R = compute(), pl = sharePayload(R), who = pid ? person(pid) : null;
    if (who) {
      var bp = person(R.buyerId); pl.bn = bp ? bp.name : '';
      pl.m = pl.m.filter(function (x) { return x.n === who.name; }).slice(0, 1); pl.only = who.name;
    }
    encodeShare(pl).then(function (code) {
      var url = location.origin + location.pathname + '#s=' + code;
      if (navigator.share) navigator.share({ title: who ? who.name + ' 的合購明細' : 'BW 合購分帳', text: who ? who.name + ' 這次合購的明細' : '這次合購的分帳明細', url: url }).then(function () { cheer(who ? '分享給 ' + who.name + ' 了' : '分享出去了'); }, function () {});
      else copyText(url);
    });
  }
  function renderShareView(d) {
    var buyer = d.m.filter(function (x) { return x.b; })[0];
    var h = '<div class="top"><div><h1>' + (d.only ? esc(d.only) + ' 的明細' : '合購分帳') + '</h1><div class="sub">別人分享給你的明細（唯讀）</div></div>' + ill('cat-wave', 72, 'ill-top') + '</div>';
    h += '<div class="sum" style="margin-top:14px">' + sumBlock(d.s, d.t, d.c, d.p, d.f, d.e) + '</div>';
    if (d.only) h += '<div class="note" style="margin:8px 4px 0">上面是整筆訂單的金額；下面是 ' + esc(d.only) + ' 的部分</div>';
    d.m.forEach(function (x) {
      h += '<div class="card"><div style="display:flex;align-items:center;gap:12px">' + Av.svg(x.a, x.k, 44, x.s || undefined) + '<div style="flex:1"><b style="font-size:17px">' + esc(x.n) + (x.b ? '・買家' : '') + '</b><div class="note">' + x.bk.length + ' 本 · 購物車 ' + fmt(x.sub) + '</div></div>' +
        '<div style="text-align:right"><b style="font-size:24px;color:var(--accent)">' + fmt(x.pay) + '</b><div class="note">' + (x.b ? '自己負擔' : '要給' + esc(buyer ? buyer.n : (d.bn || '買家'))) + '</div></div></div>';
      h += x.bk.map(function (b) { return '<div class="kv m"><span>' + esc(b[0] || '（沒有書名）') + (b[2] ? '［贈］' : '') + '</span><span>' + fmt(b[1]) + '</span></div>'; }).join('');
      var adj = [x.cp ? '分攤券 −' + fmt(x.cp) : '', x.fl ? '分攤滿額 −' + fmt(x.fl) : '', x.rr != null ? '真實折數約 ' + Calc.rateLabel(x.rr) : ''].filter(Boolean);
      if (adj.length) h += '<div class="note">' + adj.join(' · ') + '</div>';
      h += '</div>';
    });
    h += '<div class="share-sign"><span class="bw-brand-art" aria-hidden="true">' + brandSvg('book') + '</span><span class="note">' + new Date(d.d).toLocaleDateString('zh-TW') + ' 分享・用 BookWalker Planner 產生<br>非官方工具，金額以 BW 結帳頁為準</span></div>';
    appEl.innerHTML = h;
    resultEl.classList.add('hidden');
  }

  /* ---------- 1.1：活動模板 ---------- */

  /* ---------- 各項常用（優惠券、滿額、倍送） ---------- */
  function ruleValid(r) { return r.enabled && r.mode !== 'manual' && (r.type === 'pct' ? num(r.rate) : num(r.value)); }
  function ruleItem(r) { return { type: r.type, threshold: r.threshold, value: r.value, rate: r.rate, cap: r.cap }; }
  function quickChips(kind) {
    var p = S.pref(), favKey = kind === 'coupon' ? 'favCoupons' : 'favFull', recKey = kind === 'coupon' ? 'recentCoupons' : 'recentFull';
    var favs = p[favKey] || [], cur = st()[kind], isFull = kind === 'full', manage = ui.data.qManage === kind;
    var recs = (p[recKey] || []).map(function (r, i) { return { r: r, i: i }; })
      .filter(function (x) { return !favs.some(function (f) { return ruleKey(f) === ruleKey(x.r); }); }).slice(0, 3);
    var on = function (r) { return cur.enabled && cur.mode !== 'manual' && ruleKey(cur) === ruleKey(r); };
    var h = '';
    favs.forEach(function (r, i) {
      h += manage ? '<button class="chip" data-act="favDel" data-kind="' + kind + '" data-i="' + i + '">★ ' + esc(ruleLabel(r, isFull)) + ' ✕</button>'
        : '<button class="chip' + (on(r) ? ' on' : '') + '" data-act="quick" data-kind="' + kind + '" data-src="fav" data-i="' + i + '">★ ' + esc(ruleLabel(r, isFull)) + '</button>';
    });
    if (!manage) recs.forEach(function (x) {
      h += '<button class="chip' + (on(x.r) ? ' on' : '') + '" data-act="quick" data-kind="' + kind + '" data-src="rec" data-i="' + x.i + '">' + esc(ruleLabel(x.r, isFull)) + '</button>';
    });
    if (favs.length) h += '<button class="link" data-act="qManage" data-kind="' + kind + '">' + (manage ? '完成' : '管理') + '</button>';
    return h ? '<div class="chips">' + h + '</div>' : '';
  }
  // 存成常用：放在輸入框下面，打字時即時出現
  function favSaveHtml(kind) {
    var cur = st()[kind], favs = S.pref()[kind === 'coupon' ? 'favCoupons' : 'favFull'] || [];
    if (!cur.enabled || cur.mode === 'manual' || !ruleValid(cur)) return '';
    if (favs.some(function (f) { return ruleKey(f) === ruleKey(cur); })) return '<span class="note">★ 已在常用裡</span>';
    return '<button class="chip dashed" data-act="favAdd" data-kind="' + kind + '">☆ 把「' + esc(ruleLabel(cur, kind === 'full')) + '」存成常用</button>';
  }
  function multFavHtml(m) {
    if (!m || !num(m.mult)) return '';
    return (S.pref().favMults || []).some(function (f) { return multKey(f) === multKey(m); }) ? '<span class="note">★ 已在常用裡</span>' : '<button class="chip dashed" data-act="favMultAdd">☆ 存成常用</button>';
  }
  function multKey(m) { return [String(m.name || '').trim(), num(m.mult), String(m.publisher || '').trim()].join('|'); }
  function multQuickChips() {
    var favs = S.pref().favMults || [], manage = ui.data.qManage === 'mult', s = st();
    if (!favs.length) return '';
    var h = '<div class="chips"><span class="note" style="align-self:center">常用</span>' + favs.map(function (m, i) {
      var used = s.mults.some(function (x) { return multKey(x) === multKey(m); });
      var nm = m.name || m.publisher || '活動', label = /倍/.test(nm) ? nm : nm + ' ' + num(m.mult) + ' 倍';
      return manage ? '<button class="chip" data-act="favMultDel" data-i="' + i + '">★ ' + esc(label) + ' ✕</button>'
        : '<button class="chip yel' + (used ? ' on' : '') + '" data-act="favMultUse" data-i="' + i + '">★ ' + esc(label) + '</button>';
    }).join('') + '<button class="link" data-act="qManage" data-kind="mult">' + (manage ? '完成' : '管理') + '</button></div>';
    return h;
  }


  /* ---------- 說明：怎麼把 BW 的畫面貼進來 ---------- */
  var HELP = {
    cart: { title: '怎麼貼購物車？', shot: 'BW 網站的「購物車」', tip: '書很多就往下滑，多截幾張，一次貼一張', after: '貼完按「加入」，再貼下一張' },
    book: { title: '怎麼貼書籍頁？', shot: 'BW 的書籍頁（有價格和劃線原價的那一塊）', tip: '只要截到書名和價格就可以', after: '原價會自動填好' },
    wish: { title: '怎麼貼書籍頁／願望清單？', shot: 'BW 的書籍頁，或「願望清單」頁', tip: '願望清單書很多就往下滑，多截幾張，一次貼一張', after: '確認抓到的書，按「加入」' },
    checkout: { title: '怎麼貼結帳頁？', shot: 'BW 結帳頁往下捲到「支付金額」那一塊', tip: '要看得到「結帳金額」那一行', after: 'app 會自動比對每個數字' }
  };
  var HI = {
    shot: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M9 6h6M9 10h6M9 14h3"/></svg>',
    photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/></svg>',
    press: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11"/><path d="M12 10.5V9a1.5 1.5 0 0 1 3 0v2"/><path d="M15 10.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.5A5.5 5.5 0 0 1 6 16.5l-1.6-3a1.4 1.4 0 0 1 2.4-1.4L9 15"/></svg>',
    paste: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="3" width="8" height="4" rx="1"/><path d="M16 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/><path d="M9 13h6M12 10v6"/></svg>',
    live: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><path d="M8 10h8M8 14h5"/></svg>'
  };
  LAYERS.help = function () {
    var t = HELP[ui.data.topic] || HELP.cart, os = ui.data.os || (/android/i.test(navigator.userAgent) ? 'android' : 'iphone');
    var step = function (n, icon, html) { return '<div class="hstep"><span class="hn">' + n + '</span><span class="hi">' + HI[icon] + '</span><div>' + html + '</div></div>'; };
    var body = '<div class="ill-row">' + ill('cat-clipboard', 64) + '<span>照著下面做一次就會了，之後每次只要幾秒鐘</span></div>';
    body += seg([['iphone', 'iPhone'], ['android', 'Android'], ['web', '從網頁拷貝']], os, 'helpOs');
    if (os === 'iphone') {
      body += step(1, 'shot', '截圖 <b>' + t.shot + '</b><div class="note">' + t.tip + '</div>');
      body += step(2, 'photo', '打開手機的<b>「照片」</b>，點開剛剛的截圖');
      body += step(3, 'press', '<b>用手指按住</b>截圖上的字不放，跳出選單後點<b>「全選」</b>，再點<b>「拷貝」</b>' +
        '<div class="note">沒跳出選單？點截圖右下角這個圖示 <span class="hi-inline">' + HI.live + '</span>（原況文字）再試一次</div>');
      body += step(4, 'paste', '回到這裡，<b>按住框框</b> → 點<b>「貼上」</b><div class="note">' + t.after + '</div>');
    } else if (os === 'android') {
      body += step(1, 'shot', '截圖 <b>' + t.shot + '</b><div class="note">' + t.tip + '</div>');
      body += step(2, 'photo', '打開<b>「Google 相簿」</b>，點開截圖，點下方的<b>「智慧鏡頭」</b>');
      body += step(3, 'press', '點<b>「文字」</b>，選<b>「全選」</b>，再點<b>「複製」</b>');
      body += step(4, 'paste', '回到這裡，<b>按住框框</b> → 點<b>「貼上」</b><div class="note">' + t.after + '</div>');
    } else {
      body += '<div class="note">不用截圖，字也最準（日文、英文都不會錯）</div>';
      body += step(1, 'shot', '用瀏覽器打開 <b>' + t.shot + '</b>');
      body += step(2, 'press', '<b>按住</b>第一行字不放，拖曳藍色的把手，<b>選到最後一行</b>（書名到價格都要選到）');
      body += step(3, 'paste', '點<b>「拷貝」</b>，回到這裡按住框框 → <b>「貼上」</b>');
    }
    body += '<details class="faq"><summary>按住截圖沒有反應？</summary><div class="note">iPhone：到「設定 → 一般 → 語言與地區」，確認「原況文字」是打開的（需要 iOS 15 以上）。Android：需要有 Google 相簿和智慧鏡頭。也可以改用「從網頁拷貝」。</div></details>';
    body += '<details class="faq"><summary>抓到的書名或作者有錯字？</summary><div class="note">截圖上的字是手機「看圖認字」，日文假名、特殊字體偶爾會認錯。點那本書直接改就好；想要完全正確，改用「從網頁拷貝」。</div></details>';
    return sheet(t.title, body, '知道了');
  };

  /* ---------- 複製明細 ---------- */
  function personText(R, x) {
    var s = st(), p = person(x.id), buyer = person(R.buyerId);
    var lines = [p.name + (x.isBuyer ? '（買家）' : '') + '：'];
    s.books.filter(function (b) { return b.ownerId === x.id; }).forEach(function (b) {
      lines.push('・' + (b.title || '（沒有書名）') + (b.type === 'gift' ? '［贈］' : '') + ' ' + fmt(b.price));
    });
    var adj = [];
    if (x.coupon) adj.push('券 −' + fmt(x.coupon));
    if (x.full) adj.push('滿額 −' + fmt(x.full));
    if (s.pointsMode === 'share' && !x.isBuyer && x.pointsValue) adj.push('點數折現 −' + x.pointsValue.toFixed(1));
    lines.push('小計 ' + fmt(x.subtotal) + (adj.length ? '（' + adj.join('、') + '）' : ''));
    if (x.isBuyer) lines.push('→ 自己負擔 ' + fmt(x.netCost) + ' 元');
    else lines.push('→ 請給 ' + (buyer ? buyer.name : '買家') + ' ' + fmt(x.pay) + ' 元');
    return lines.join('\n');
  }
  function headerText(R) {
    var d = ['購物 ' + fmt(R.subtotal)];
    if (R.coupon.amount) d.push('券 −' + fmt(R.coupon.amount));
    if (R.pointsUsed) d.push('點數 −' + fmt(R.pointsUsed));
    if (R.full.amount) d.push('滿額 −' + fmt(R.full.amount));
    return '【BW 合購分帳】\n結帳 ' + fmt(R.total) + ' 元（' + d.join('、') + '）';
  }

  /* ---------- Excel ---------- */
  function exportExcel() {
    var go = function () {
      var R = compute(), s = st();
      var rows1 = [['書名', '歸屬', '類型', '購物車價格', '原價', '分攤優惠券', '分攤滿額', '實際成本']];
      R.books.forEach(function (x, i) {
        var b = s.books.filter(function (y) { return y.id === x.id; })[0];
        var p = person(x.ownerId);
        rows1.push([b.title, p ? p.name : '未指派', b.type === 'gift' ? '贈書' : '購書', x.price, x.orig || '', Math.round(x.couponShare * 100) / 100, Math.round(x.fullShare * 100) / 100, Math.round(x.cost * 100) / 100]);
      });
      var rows2 = [['成員', '本數', '購物車小計', '分攤優惠券', '分攤滿額', '應分攤', '要付給買家', '真實折數']];
      R.people.forEach(function (x) {
        var p = person(x.id);
        rows2.push([p.name + (x.isBuyer ? '（買家）' : ''), x.count, x.subtotal, x.coupon, x.full, x.due, x.isBuyer ? '' : x.pay, x.realRate != null ? Math.round(x.realRate * 1000) / 1000 : '']);
      });
      rows2.push([]);
      rows2.push(['購物合計', R.subtotal]); rows2.push(['優惠券', -R.coupon.amount]); rows2.push(['點數折抵', -R.pointsUsed]);
      rows2.push(['滿額折扣', -R.full.amount]); rows2.push(['結帳金額', R.total]); rows2.push(['回饋點數', R.pointsEarned]);
      var d = new Date();
      window.BWXlsx.download('BW合購_' + d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0') + '.xlsx',
        [{ name: '分帳', rows: rows2 }, { name: '書單', rows: rows1 }]);
      toast('Excel 已下載');
    };
    if (window.BWXlsx) return go();
    var sc = document.createElement('script');
    sc.src = 'vendor/xlsx-lite.js';
    sc.onload = go;
    sc.onerror = function () { toast('Excel 元件載入失敗，請連上網路再試'); };
    document.head.appendChild(sc);
  }

  /* ---------- 字體與主題 ---------- */
  // 三種畫風 × 各兩組配色（色碼在 css/themes.css）
  var THEMES = [
    { style: 'bookshop', label: '書店文具', items: [['bookshop-red', '奶油朱紅', '#F7F1E5', '#A84830', '#D4B36B'], ['bookshop-green', '墨綠書房', '#F0F1E8', '#355943', '#C47051']] },
    { style: 'playful', label: '俏皮粗線', items: [['playful-blue', '奶油鈷藍', '#FFFBF0', '#344FC4', '#F0CA64'], ['playful-coral', '杏桃珊瑚', '#FFF3E9', '#A84538', '#3D59C7']] },
    { style: 'quiet', label: '安靜閱讀', items: [['quiet-sage', '鼠尾草晨光', '#F0F5EF', '#496956', '#A9BCCE'], ['quiet-blue', '霧藍書頁', '#EEF3F6', '#4D687C', '#D5AD94']] }
  ];
  function themeInfo(id) {
    for (var i = 0; i < THEMES.length; i++) for (var j = 0; j < THEMES[i].items.length; j++) if (THEMES[i].items[j][0] === id) return { style: THEMES[i].style, item: THEMES[i].items[j] };
    return { style: 'bookshop', item: THEMES[0].items[0] };
  }
  function applyFont() {
    applyMotion();
    var f = S.pref().font || 'huninn', de = document.documentElement;
    de.classList.toggle('font-wenkai', f === 'wenkai');
    de.classList.toggle('font-noto', f === 'noto');
    var th = themeInfo(S.pref().theme || 'bookshop-red');
    if (de.getAttribute('data-theme') !== th.item[0]) {
      de.setAttribute('data-theme', th.item[0]); de.setAttribute('data-style', th.style);
      var mt = document.querySelector('meta[name="theme-color"]'); if (mt) mt.setAttribute('content', th.item[2]);
    }
  }
  function themePicker() {
    var cur = themeInfo(S.pref().theme || 'bookshop-red').item[0];
    return '<div class="theme-grid">' + THEMES.map(function (g) {
      return '<div class="theme-row"><span class="theme-lab">' + g.label + '</span>' + g.items.map(function (it) {
        return '<button class="theme-card' + (it[0] === cur ? ' on' : '') + '" data-act="theme" data-val="' + it[0] + '" aria-pressed="' + (it[0] === cur) + '" style="background:' + it[2] + '">' +
          Av.svg('cat', '#F4C14E', 34, g.style) + '<span class="tc-txt"><b>' + it[1] + '</b><span class="tc-sw"><i style="background:' + it[3] + '"></i><i style="background:' + it[4] + '"></i></span></span>' +
          (it[0] === cur ? '<span class="tc-on">' + I.check + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  }

  /* ---------- 新增 ---------- */
  function newBook(ownerId) {
    var b = { id: S.uid(), title: '', ownerId: ownerId || null, price: '', type: 'buy', qty: 1, publisher: '', orig: { mode: 'direct' }, multId: null, couponEligible: true };
    st().books.push(b); S.save();
    return b;
  }
  var NEXT = [['cat', '#C9513A'], ['bear', '#F4C14E'], ['rabbit', '#9CCFB4'], ['dog', '#9DB8E8'], ['frog', '#D7A6D9']];

  /* ---------- 點擊 ---------- */
  document.addEventListener('click', function (e) {
    if (ui.justSwiped) { e.preventDefault(); return; }
    var t = e.target.closest('[data-act]');
    if (!t) { closeOpenRow(); return; }
    var a = t.getAttribute('data-act'), s = st(), id = t.getAttribute('data-id'), bid = t.getAttribute('data-book');
    var R;
    switch (a) {
      case 'view': ui.view = id; ui.stack = []; ui.layer = null; ui.data = {}; render(); window.scrollTo(0, 0); break;
      case 'open':
        if (t.getAttribute('data-layer') === 'couponBooks') { s.coupon.scope = 'some'; S.save(); }
        ui.calmEnter = !!t.getAttribute('data-peek') && charOn();
        open(t.getAttribute('data-layer'), { person: t.getAttribute('data-person'), mult: t.getAttribute('data-mult'), topic: t.getAttribute('data-topic') });
        if (ui.calmEnter) ui.calmUntil = Date.now() + 60;
        ui.calmEnter = false;
        if (t.getAttribute('data-peek')) catPeek();
        break;
      case 'close': close(); break;
      case 'addPerson':
        if (s.people.length >= 5) break;
        var nx = NEXT[s.people.length % NEXT.length];
        var np = { id: S.uid(), name: '成員' + (s.people.length + 1), avatar: nx[0], color: nx[1] };
        s.people.push(np); S.save(); open('avatar', { person: np.id }); render(); break;
      case 'addBook':
        var nb = newBook(ui.view === 'all' ? null : ui.view); open('book', { book: nb.id }); render();
        setTimeout(function () { var el = layerEl.querySelector('[data-bf="price"]'); if (el) el.focus(); }, 60); break;
      case 'addBookAgain':
        var cur = book(ui.data.book); var nb2 = newBook(cur ? cur.ownerId : null); ui.data = { book: nb2.id }; render();
        setTimeout(function () { var el = layerEl.querySelector('[data-bf="price"]'); if (el) el.focus(); }, 60); break;
      case 'detail': open('book', { book: bid }); break;
      case 'owner': open('owner', { book: bid }); break;
      case 'move': var mb = book(bid); if (mb) { mb.ownerId = t.getAttribute('data-to'); ui.openRow = null; commit(); var mp = person(mb.ownerId); toast('已交給 ' + (mp ? mp.name : '')); } break;
      case 'setOwner': book(ui.data.book).ownerId = id; commit(); break;
      case 'setOwnerClose': book(ui.data.book).ownerId = id || null; S.save(); close(); break;
      case 'delBook': deleteBook(ui.data.book); close(); break;
      case 'delRow':
        deleteBook(bid); ui.openRow = null;
        flyOut(t.closest('.row-wrap'));
        break;
      case 'wishDelRow':
        var wdi = t.getAttribute('data-id'), wl = S.wish(), wix = -1;
        wl.forEach(function (w, i) { if (w.id === wdi) wix = i; });
        if (wix < 0) break;
        ui.lastWishDeleted = { item: wl[wix], index: wix }; wl.splice(wix, 1); delete ui.wsel[wdi]; S.saveWish(); ui.openRow = null;
        toast('已刪除「' + (ui.lastWishDeleted.item.title || '這本書') + '」', '復原', 'undoWishDel');
        flyOut(t.closest('.row-wrap'));
        break;
      case 'undoWishDel':
        if (ui.lastWishDeleted) { var wl2 = S.wish(); wl2.splice(Math.min(ui.lastWishDeleted.index, wl2.length), 0, ui.lastWishDeleted.item); ui.lastWishDeleted = null; toastEl.classList.remove('show'); S.saveWish(); render(); }
        break;
      case 'undoDel':
        if (ui.lastDeleted) { s.books.splice(Math.min(ui.lastDeleted.index, s.books.length), 0, ui.lastDeleted.book); ui.fresh = [ui.lastDeleted.book.id]; ui.freshMode = 'back'; ui.lastDeleted = null; toastEl.classList.remove('show'); commit(); }
        break;
      case 'bookType': book(ui.data.book).type = t.getAttribute('data-val'); commit(); break;
      case 'bookMult': var bmv = t.getAttribute('data-val'); book(ui.data.book).multId = bmv === '__auto' ? null : bmv; commit(); break;
      case 'bookCoupon': var bc = book(ui.data.book); bc.couponEligible = !bc.couponEligible; commit(); break;
      case 'origMode': var bo = book(ui.data.book); bo.orig = bo.orig || {}; bo.orig.mode = t.getAttribute('data-val'); ui.data.pageMsg = null; ui.data.pageText = ''; commit(); break;
      case 'buyer': s.buyerId = id; commit(); break;
      case 'makeBuyer': s.buyerId = id; var nbp = person(id); toast('買家改成 ' + (nbp ? nbp.name : '')); commit(); break;
      case 'ruleType':
        var k = t.getAttribute('data-kind'), v = t.getAttribute('data-val');
        if (v === 'off') s[k].enabled = false; else { s[k].enabled = true; s[k].type = v; }
        commit(); break;
      case 'ruleMode': var rk = t.getAttribute('data-kind'), rr = s[rk];
        if (rr.mode !== 'manual') { R = compute(); rr.manualAmount = rr.manualAmount || (rk === 'coupon' ? R.coupon.amount : R.full.amount) || ''; rr.mode = 'manual'; } else rr.mode = 'auto';
        commit(); break;
      case 'recent':
        var kk = t.getAttribute('data-kind'), list = S.pref()[kk === 'coupon' ? 'recentCoupons' : 'recentFull'], it = list[+t.getAttribute('data-i')];
        if (it) Object.assign(s[kk], it, { enabled: true, mode: 'auto' });
        commit(); break;
      case 'scope': s.coupon.scope = t.getAttribute('data-val'); commit(); break;
      case 'pointsMode': s.pointsMode = t.getAttribute('data-val'); commit(); break;
      case 'cbAll': s.books.forEach(function (b) { b.couponEligible = true; }); commit(); break;
      case 'cbNone': s.books.forEach(function (b) { b.couponEligible = false; }); commit(); break;
      case 'cbPub': var pub = t.getAttribute('data-pub'); s.books.forEach(function (b) { b.couponEligible = b.publisher === pub; }); commit(); break;
      case 'cbToggle': var cb = book(bid); cb.couponEligible = !cb.couponEligible; commit(); break;
      case 'addMult': var nm = { id: S.uid(), name: '', mult: '' }; s.mults.push(nm); S.save(); open('mult', { mult: nm.id }); render(); break;
      case 'multToggle': var mt = book(bid); mt.multId = Calc.multOf(mt, s.mults) === ui.data.mult ? '' : ui.data.mult; commit(); break;
      case 'multPub': var mpub = t.getAttribute('data-pub'); s.books.forEach(function (b) { if (b.publisher === mpub) b.multId = ui.data.mult; }); commit(); break;
      case 'delMult': var dm = ui.data.mult; s.mults = s.mults.filter(function (m) { return m.id !== dm; }); s.books.forEach(function (b) { if (b.multId === dm) b.multId = null; }); S.save(); close(); break;
      case 'pickKind': var pk = person(ui.data.person); pk.avatar = t.getAttribute('data-val'); pk.avStyle = t.getAttribute('data-style') || ''; S.delPhoto(pk.id); commit(); break;
      case 'delPhoto': S.delPhoto(ui.data.person); commit(); break;
      case 'pickColor': person(ui.data.person).color = t.getAttribute('data-val'); commit(); break;
      case 'delPerson':
        var dp = ui.data.person;
        if (!confirm('移除這位成員？他的書會變成「未指派」')) break;
        s.people = s.people.filter(function (p) { return p.id !== dp; }); S.delPhoto(dp);
        s.books.forEach(function (b) { if (b.ownerId === dp) b.ownerId = null; });
        if (s.buyerId === dp) s.buyerId = s.people[0].id;
        ui.view = 'all'; S.save(); close(); break;
      case 'readClip':
        navigator.clipboard.readText().then(function (txt) { ui.data.text = txt; doParse(txt); renderLayer(); }, function () { toast('沒辦法讀取剪貼簿，請直接貼到框框裡'); });
        break;
      case 'addParsed':
        var items = (ui.data.parsed && ui.data.parsed.items || []).filter(function (x) { return !x.dup; });
        items.forEach(function (x) {
          ui.fresh = (ui.fresh || []).concat([]); var nid = S.uid(); ui.fresh.push(nid);
          s.books.push({ id: nid, title: x.title, ownerId: ui.view === 'all' ? null : ui.view, price: x.price, type: x.type, qty: x.qty || 1, publisher: '', orig: { mode: 'direct' }, multId: null, couponEligible: true });
        });
        if (ui.data.parsed.subtotal != null) ui.lastParse = { subtotal: ui.data.parsed.subtotal };
        S.save(); ui.data = {}; render();
        if (charOn() && items.length) cardFx({ kind: 'memo', img: 'cat-clipboard', title: '抓到 ' + items.length + ' 本！', sub: '可以繼續貼下一張' }); else toast('已加入 ' + items.length + ' 本，可以繼續貼下一張');
        break;
      case 'copyPerson': R = compute(); var xp = R.people.filter(function (y) { return y.id === t.getAttribute('data-person'); })[0]; copyText(headerText(R) + '\n\n' + personText(R, xp)); break;
      case 'copyAll': R = compute(); copyText(headerText(R) + '\n\n' + R.people.filter(function (x) { return x.count || x.isBuyer; }).map(function (x) { return personText(R, x); }).join('\n\n')); break;
      case 'startSave': ui.data.naming = true; ui.data.name = '方案 ' + (S.savedList().length + 1); renderLayer(); var sn = document.getElementById('saveName'); if (sn) { sn.focus(); sn.select(); } break;
      case 'doSave': var saved = S.saveSnapshot((ui.data.name || '').trim()); if (saved) cardFx({ kind: 'bookmark', img: 'cat-saved-plans', title: '已暫存', sub: '「' + saved.name + '」' }); else toast('暫存失敗，可能空間不足'); ui.data = {}; renderLayer(); break;
      case 'loadSaved': if (confirm('打開這筆會取代目前的書單，確定嗎？')) { S.loadSnapshot(id); ui.view = 'all'; ui.lastParse = null; toast('已打開'); closeAll(); } break;
      case 'savedSort': ui.data.sort = t.getAttribute('data-val'); renderLayer(); break;
      case 'dupSaved': var dup = S.duplicateSnapshot(id); if (dup) toast('已複製成「' + dup.name + '」'); renderLayer(); break;
      case 'delSaved': if (confirm('刪除這筆暫存？')) { S.deleteSnapshot(id); renderLayer(); } break;
      case 'newCart': if (confirm('開新的一筆？目前的書單會清空（成員會保留）。想留著可以先暫存。')) { S.fresh(true); ui.view = 'all'; ui.lastParse = null; closeAll(); } break;
      case 'excel': exportExcel(); break;
      case 'sortMode':
        var fb = flipCapture(); s.sort = t.getAttribute('data-val');
        if (s.sort === 'manual' && !(s.manual && s.manual.length)) s.manual = orderedBooks(s.books).map(function (b) { return b.id; });
        S.save(); renderMainOnly(); flipPlay(fb); break;
      case 'reorder': s.manual = orderedBooks(s.books).map(function (b) { return b.id; }); ui.reorder = true; ui.openRow = null; renderMainOnly(); break;
      case 'reorderDone': ui.reorder = false; renderMainOnly(); break;
      case 'tab': ui.reorder = false; ui.tab = t.getAttribute('data-val'); ui.openRow = null; ui.rabbitLook = ui.tab === 'wish'; render(); ui.rabbitLook = false; window.scrollTo(0, 0); break;
      case 'wfOpen': ui.wfOpen = !ui.wfOpen; renderMainOnly(); break;
      case 'wfSort': ui.wf.sort = t.getAttribute('data-val'); renderMainOnly(); break;
      case 'wfSale': ui.wf.sale = !ui.wf.sale; renderMainOnly(); break;
      case 'wfPub': case 'wfAuthor': case 'wfSeries': case 'wfWho':
        var fk = { wfPub: 'pub', wfAuthor: 'author', wfSeries: 'series', wfWho: 'who' }[a], fv = t.getAttribute('data-val');
        ui.wf[fk] = ui.wf[fk] === fv ? null : fv; renderMainOnly(); break;
      case 'wfClear': ui.wf = { q: ui.wf.q, sort: ui.wf.sort }; renderMainOnly(); break;
      case 'wishToggle': ui.wsel[id] = !ui.wsel[id]; renderMainOnly(); break;
      case 'wishAll': var shown = wishFiltered(), allOn = shown.every(function (w) { return ui.wsel[w.id]; });
        shown.forEach(function (w) { ui.wsel[w.id] = !allOn; }); renderMainOnly(); break;
      case 'wishEdit': open('wishItem', { id: id }); break;
      case 'wishNew': var nw = newWish({}); S.saveWish(); open('wishItem', { id: nw.id }); render(); break;
      case 'guessSeries': var gs = wishItem(ui.data.id); gs.series = Parse.guessSeries(gs.title); S.saveWish(); render(); break;
      case 'wiWho': var wi = wishItem(ui.data.id); wi.ownerId = wi.ownerId === id ? null : id; S.saveWish(); render(); break;
      case 'wishDel': var wd = ui.data.id; S.wish().splice(S.wish().indexOf(wishItem(wd)), 1); delete ui.wsel[wd]; S.saveWish(); close(); break;
      case 'wishOneToCart': wishToCart([wishItem(ui.data.id)]); ui.tab = 'cart'; toast('已加入這次購書，記得用購物車價格核對'); closeAll(); bookToBasket(); break;
      case 'wishToCart':
        var picked = wishSelected().filter(function (w) { return num(w.orig); });
        if (!picked.length) { toast('勾選的書都沒填原價'); break; }
        wishToCart(picked); ui.wsel = {}; ui.tab = 'cart'; ui.view = 'all';
        toast('已加入 ' + picked.length + ' 本，記得用購物車價格核對'); closeAll(); window.scrollTo(0, 0); bookToBasket(); break;
      case 'trialMode': ui.data.withCart = !!t.getAttribute('data-val'); renderLayer(); break;
      case 'trialSave':
        var ts = trialState(), names = wishSelected().map(function (w) { return w.title; });
        var sv = S.saveSnapshotData('試算：' + (names[0] || '') + (names.length > 1 ? ' 等 ' + names.length + ' 本' : ''), ts);
        if (sv) cardFx({ kind: 'bookmark', img: 'cat-saved-plans', title: '已暫存', sub: '在「更多 → 我的暫存」比較' }); else toast('存檔失敗'); break;
      case 'wishClearBought':
        if (confirm('把「已加入過購書」的書從願望清單移除？')) { var keep = S.wish().filter(function (w) { return !w.inCart; }); S.wish().length = 0; Array.prototype.push.apply(S.wish(), keep); S.saveWish(); render(); }
        break;
      case 'wpWho': ui.data.who = ui.data.who === id ? null : id; renderLayer(); break;
      case 'wishAddParsed':
        var addItems = (ui.data.items || []).filter(function (x) { return !x.dup; });
        addItems.slice().reverse().forEach(function (x) { newWish({ title: x.title, author: x.author || '', orig: x.orig, price: x.price || '', series: x.series || '', publisher: x.publisher || '', ownerId: ui.data.who || null }); });
        var enrItems = (ui.data.items || []).filter(function (x) { return x.enrich; });
        enrItems.forEach(function (x) {
          var e = wishItem(x.enrich); if (!e) return;
          ['publisher', 'series', 'author'].forEach(function (k) { if (x[k] && !e[k]) e[k] = x[k]; });
          if (num(x.price)) e.price = x.price;
        });
        S.saveWish(); toast([addItems.length ? '已加入 ' + addItems.length + ' 本' : '', enrItems.length ? '已更新 ' + enrItems.length + ' 本' : ''].filter(Boolean).join('、') + '，可以繼續貼'); ui.data = { who: ui.data.who }; render(); break;
      case 'ckApply':
        var bw = ui.data.ck || (s.recon && s.recon.bw); R = compute();
        if (bw.coupon != null && bw.coupon !== R.coupon.amount) { s.coupon.enabled = true; s.coupon.mode = 'manual'; s.coupon.manualAmount = bw.coupon; }
        if (bw.full != null && bw.full !== R.full.amount) { s.full.enabled = true; s.full.mode = 'manual'; s.full.manualAmount = bw.full; }
        if (bw.points != null) s.pointsUsed = bw.points;
        s.recon = { at: Date.now(), bw: bw }; S.save(); toast('已套用 BW 的金額'); render(); break;
      case 'ckSave': s.recon = { at: Date.now(), bw: ui.data.ck }; S.save(); toast('已記下：和 BW 一致'); close(); break;
      case 'fillAdd':
        var fids = t.getAttribute('data-ids').split(','); wishToCart(S.wish().filter(function (w) { return fids.indexOf(w.id) >= 0; }));
        if (!gaps(compute()).length) ui.data.celebrate = true;
        toast('已加入購書，記得用購物車價格核對'); render(); break;
      case 'share': doShare(); break;
      case 'sharePerson': doShare(t.getAttribute('data-person')); break;
      case 'leaveShare': history.replaceState(null, '', location.pathname); render(); break;
      case 'quick':
        var qk = t.getAttribute('data-kind'), pq = S.pref(), qsrc = t.getAttribute('data-src');
        var qlist = pq[qsrc === 'fav' ? (qk === 'coupon' ? 'favCoupons' : 'favFull') : (qk === 'coupon' ? 'recentCoupons' : 'recentFull')] || [];
        var qit = qlist[+t.getAttribute('data-i')];
        if (qit) Object.assign(s[qk], qit, { enabled: true, mode: 'auto' });
        commit(); break;
      case 'favAdd':
        var fk = t.getAttribute('data-kind'), pf2 = S.pref(), fkey = fk === 'coupon' ? 'favCoupons' : 'favFull';
        pf2[fkey] = (pf2[fkey] || []).concat([ruleItem(s[fk])]); S.savePref(); cardFx({ kind: 'ticket', img: 'discount-ticket', title: ruleLabel(s[fk], fk === 'full'), sub: '已存成常用', stamp: '★ 常用' }); renderLayer(); break;
      case 'favDel': var dk = t.getAttribute('data-kind') === 'coupon' ? 'favCoupons' : 'favFull'; S.pref()[dk].splice(+t.getAttribute('data-i'), 1); S.savePref(); renderLayer(); break;
      case 'qManage': var qm = t.getAttribute('data-kind'); ui.data.qManage = ui.data.qManage === qm ? null : qm; renderLayer(); break;
      case 'favMultAdd':
        var fm = s.mults.filter(function (x) { return x.id === ui.data.mult; })[0], pm = S.pref();
        if (!fm || !num(fm.mult)) { toast('先填倍數再存'); break; }
        pm.favMults = (pm.favMults || []).concat([{ name: fm.name || '', mult: fm.mult, publisher: fm.publisher || '' }]); S.savePref(); cardFx({ kind: 'ticket', img: 'discount-ticket', title: (fm.name || fm.publisher || '倍送') + (/倍/.test(fm.name || '') ? '' : ' ' + num(fm.mult) + ' 倍'), sub: '已存成常用倍送', stamp: '★ 常用' }); renderLayer(); break;
      case 'favMultDel': S.pref().favMults.splice(+t.getAttribute('data-i'), 1); S.savePref(); renderLayer(); break;
      case 'favMultUse':
        var fmu = (S.pref().favMults || [])[+t.getAttribute('data-i')];
        var exist = s.mults.filter(function (x) { return multKey(x) === multKey(fmu); })[0];
        if (exist) { s.mults = s.mults.filter(function (x) { return x !== exist; }); s.books.forEach(function (b) { if (b.multId === exist.id) b.multId = null; }); toast('已移除「' + (fmu.name || fmu.publisher || '') + ' ' + fmu.mult + ' 倍」'); }
        else { s.mults.push({ id: S.uid(), name: fmu.name, mult: fmu.mult, publisher: fmu.publisher }); toast(fmu.publisher ? '已加入，' + fmu.publisher + '的書會自動套用' : '已加入，記得勾選適用的書'); }
        commit(); break;
      case 'helpOs': ui.data.os = t.getAttribute('data-val'); renderLayer(); break;
      case 'swipePref': S.pref()[t.getAttribute('data-side')] = t.getAttribute('data-val'); S.savePref(); render(); break;
      case 'bouncePref': S.pref().bounce = t.getAttribute('data-val'); S.savePref(); applyBounce(); ui.enterUntil = Date.now() + 60; renderLayer(); break;
      case 'discMode': ui.data.mode = t.getAttribute('data-val'); renderLayer(); break;
      case 'discQuick': ui.data.rate = t.getAttribute('data-val'); renderLayer(); break;
      case 'discApply':
        var dsel = wishSelected(), dm = ui.data.mode || 'rate', dr = Calc.toRate(ui.data.rate || ''), dn = 0;
        if (dm === 'rate' && !(num(ui.data.rate) && dr < 1)) break;
        ui.flashPrice = [];
        dsel.forEach(function (w) { var o = num(w.orig); if (!o) return; var np = dm === 'clear' ? '' : Math.round(o * dr); w.price = np && np < o ? np : ''; ui.flashPrice.push(w.id); dn++; });
        S.saveWish(); close();
        var dlabel = dm === 'clear' ? '已清除特價' : '已套用 ' + Calc.rateLabel(dr);
        fxLater(function () { cardFx({ kind: 'ticket', img: 'discount-ticket', title: dlabel, sub: dn + ' 本書的價格更新了', stamp: dm === 'clear' ? '原價' : Calc.rateLabel(dr) }); });
        if (!charOn()) toast(dlabel + '（' + dn + ' 本）');
        break;
      case 'bkInc': var bk = t.getAttribute('data-val'); ui.data.inc[bk] = !ui.data.inc[bk]; renderLayer(); break;
      case 'bkFile': bkFile(); break;
      case 'bkCopy': bkCopy(); break;
      case 'bkOp': ui.data.op[t.getAttribute('data-k')] = t.getAttribute('data-val'); renderLayer(); break;
      case 'bkImport': bkImport(); break;
      case 'motionPref': S.pref().motion = t.getAttribute('data-val'); S.savePref(); applyMotion(); renderLayer(); break;
      case 'theme': S.pref().theme = t.getAttribute('data-val'); S.savePref(); applyFont(); ui.brandSwap = true; renderMainOnly(); renderLayer(); break;
      case 'titleMark': S.pref().titleMark = t.getAttribute('data-val'); S.savePref(); ui.brandSwap = true; renderMainOnly(); renderLayer(); break;
      case 'font': S.pref().font = t.getAttribute('data-val'); S.savePref(); applyFont(); renderLayer(); break;
    }
  });

  /* ---------- 輸入 ---------- */
  function doParse(text) {
    var r = Parse.parseCart(text);
    var existing = st().books.slice();
    r.items.forEach(function (x) {
      x.dup = !!Parse.findDuplicate(x, existing);
      if (!x.dup) existing.push(x);
    });
    ui.data.parsed = r;
  }
  // 注音／倉頡等輸入法：選字中（字下面有底線）不處理，選定後才更新畫面，
  // 否則重畫會把還沒選字的注音清掉
  var imeOn = false;
  document.addEventListener('compositionstart', function () { imeOn = true; }, true);
  document.addEventListener('compositionend', function (e) {
    imeOn = false; var el = e.target;
    setTimeout(function () { if (el && document.contains(el)) onInput({ target: el }); }, 0);
  }, true);
  document.addEventListener('input', function (e) {
    if (imeOn || e.isComposing) return;
    onInput(e);
  });
  function onInput(e) {
    var el = e.target, s = st();
    var bind = el.getAttribute('data-bind'), bf = el.getAttribute('data-bf'), pf = el.getAttribute('data-pf'), mf = el.getAttribute('data-mf'), ai = el.getAttribute('data-act-input');
    if (bind) { setPath(s, bind, el.value); S.save(); refreshLive(); return; }
    if (bf) {
      var b = book(ui.data.book); if (!b) return;
      if (bf.indexOf('orig.') === 0) { b.orig = b.orig || {}; b.orig[bf.slice(5)] = el.value; }
      else b[bf] = el.value;
      S.save(); refreshLive(); return;
    }
    if (pf) { person(ui.data.person)[pf] = el.value; S.save(); renderMainOnly(); return; }
    var bpAttr = el.getAttribute('data-bp');
    if (bpAttr) { var bper = person(s.buyerId); if (bper) { bper[bpAttr] = el.value; S.save(); refreshLive(); } return; }
    if (mf) { var m = s.mults.filter(function (x) { return x.id === ui.data.mult; })[0]; if (m) { m[mf] = el.value; S.save(); renderMainOnly(); var mfe = document.getElementById('mFav'); if (mfe) mfe.innerHTML = multFavHtml(m); } return; }
    if (ai === 'saveName') { ui.data.name = el.value; return; }
    if (ai === 'ckPage') {
      ui.data.text = el.value; ui.data.ck = el.value.trim() ? Parse.parseCheckout(el.value) : null;
      var cpos = el.selectionStart; renderLayer();
      var cta = layerEl.querySelector('[data-act-input="ckPage"]'); if (cta) { cta.focus(); try { cta.setSelectionRange(cpos, cpos); } catch (x) {} }
      return;
    }
    var wf = el.getAttribute('data-wf');
    if (wf) { ui.wf[wf] = el.value; renderMainOnly(); return; }
    var wiAttr = el.getAttribute('data-wi');
    if (wiAttr) { var wit = wishItem(ui.data.id); if (wit) { wit[wiAttr] = el.value; S.saveWish(); renderMainOnly(); } return; }
    if (ai === 'bkText') { ui.data.bkText = el.value; if (el.value.trim().length > 20) bkRead(el.value); return; }
    if (ai === 'discRate') {
      ui.data.rate = el.value; var dpos = el.selectionStart; renderLayer();
      var dta = layerEl.querySelector('[data-act-input="discRate"]'); if (dta) { dta.focus(); try { dta.setSelectionRange(dpos, dpos); } catch (x) {} }
      return;
    }
    if (ai === 'wishPage') {
      ui.data.text = el.value; ui.data.items = el.value.trim() ? parseWishText(el.value) : null;
      var wpos = el.selectionStart; renderLayer();
      var wta = layerEl.querySelector('[data-act-input="wishPage"]'); if (wta) { wta.focus(); try { wta.setSelectionRange(wpos, wpos); } catch (x) {} }
      return;
    }
    if (ai === 'cart') {
      ui.data.text = el.value;
      clearTimeout(doParse.t);
      doParse.t = setTimeout(function () {
        doParse(el.value);
        var pos = el.selectionStart; renderLayer();
        var ta = layerEl.querySelector('[data-act-input="cart"]'); if (ta) { ta.focus(); try { ta.setSelectionRange(pos, pos); } catch (x) {} }
      }, 250);
      return;
    }
    if (ai === 'bookPage') {
      var bk = book(ui.data.book); if (!bk) return;
      var r = Parse.parseBookPage(el.value);
      ui.data.pageText = el.value;
      if (r.orig) {
        if (!num(bk.price) && r.sale) bk.price = r.sale;
        bk.orig = { mode: 'paste', value: r.orig };
        if (r.publisher) bk.publisher = r.publisher;
        if (!bk.title && r.title) bk.title = r.title;
        var warn = bk.price && r.sale && num(bk.price) !== r.sale ? '（特價 ' + r.sale + ' 跟購物車 ' + bk.price + ' 不一樣，確認是同一本）' : '';
        ui.data.pageMsg = '✓ 抓到：原價 ' + r.orig + (r.sale ? '、特價 ' + r.sale : '') + (r.publisher ? '、' + esc(r.publisher) : '') + warn;
        ui.data.pageOk = !warn;
      } else { ui.data.pageMsg = '沒找到價格（$XX），確認貼的是書籍頁的文字'; ui.data.pageOk = false; }
      S.save(); renderLayer(); renderMainOnly();
    }
  }
  // 照片頭像：裁成中間的正方形、縮到 256px，存成 JPEG
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.getAttribute('data-act-file') === 'backup' && el.files && el.files[0]) {
      var fr = new FileReader(); fr.onload = function () { bkRead(fr.result); }; fr.onerror = function () { toast('檔案讀不到'); }; fr.readAsText(el.files[0]); return;
    }
    if (el.getAttribute('data-act-file') !== 'photo' || !el.files || !el.files[0]) return;
    var pid = ui.data.person, f = el.files[0], url = URL.createObjectURL(f), img = new Image();
    img.onload = function () {
      var w = img.naturalWidth, h = img.naturalHeight, m = Math.min(w, h), N = 256;
      var cv = document.createElement('canvas'); cv.width = N; cv.height = N;
      cv.getContext('2d').drawImage(img, (w - m) / 2, (h - m) / 2, m, m, 0, 0, N, N);
      URL.revokeObjectURL(url);
      var data = cv.toDataURL('image/jpeg', 0.82);
      if (!S.setPhoto(pid, data)) { toast('照片存不進去，手機空間可能不夠'); return; }
      render();
    };
    img.onerror = function () { URL.revokeObjectURL(url); toast('這張照片打不開，換一張試試'); };
    img.src = url;
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.getAttribute && e.target.getAttribute('data-bf') === 'price') {
      e.preventDefault(); var cur = book(ui.data.book); var nb = newBook(cur ? cur.ownerId : null); ui.data = { book: nb.id }; render();
      setTimeout(function () { var el = layerEl.querySelector('[data-bf="price"]'); if (el) el.focus(); }, 30);
    }
    if (e.key === 'Enter' && e.target.id === 'saveName') { e.preventDefault(); var b2 = layerEl.querySelector('[data-act="doSave"]'); if (b2) b2.click(); }
    if (e.key === 'Escape' && ui.layer) close();
  });

  /* ---------- 左滑移書 ---------- */
  var drag = null;
  function closeOpenRow() {
    if (!ui.openRow) return;
    var r = appEl.querySelector('[data-row="' + ui.openRow + '"]');
    if (r) r.style.transform = '';
    ui.openRow = null;
  }
  function backWidth(back) {
    if (!back) return 0;
    var w = 16; Array.prototype.forEach.call(back.children, function (n) { w += n.offsetWidth + 4; });
    return w;
  }
  appEl.addEventListener('pointerdown', function (e) {
    var hd = e.target.closest('[data-handle]');
    if (hd && ui.reorder) { startReorder(e, hd); return; }
    if (ui.reorder) return;
    var row = e.target.closest('.row, .wish-row');
    if (!row || e.clientX < 24 || e.target.closest('.assign')) return;
    var wrap = row.parentNode;
    var maxL = backWidth(wrap.querySelector('.row-back.right')), maxR = backWidth(wrap.querySelector('.row-back.left'));
    if (!maxL && !maxR) return;
    var id = row.getAttribute('data-row');
    if (ui.openRow && ui.openRow !== id) closeOpenRow();
    var base = ui.openRow === id ? (ui.openSide === 'left' ? maxR : -maxL) : 0;
    drag = { row: row, wrap: wrap, x: e.clientX, y: e.clientY, base: base, maxL: maxL, maxR: maxR, on: false, dx: base, pid: e.pointerId };
  });
  appEl.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.pid) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      if (Math.abs(dx) > 10) { drag.on = true; drag.row.classList.add('dragging'); try { drag.row.setPointerCapture(e.pointerId); } catch (x) {} }
      else return;
    }
    drag.dx = Math.max(-drag.maxL, Math.min(drag.maxR, drag.base + dx));
    drag.wrap.setAttribute('data-side', drag.dx < 0 ? 'right' : 'left');
    drag.row.style.transform = 'translateX(' + drag.dx + 'px)';
  });
  function endDrag() {
    if (!drag) return;
    if (drag.on) {
      drag.row.classList.remove('dragging');
      var side = null;
      if (drag.dx < -drag.maxL / 2) side = 'right';
      else if (drag.dx > drag.maxR / 2) side = 'left';
      drag.row.style.transform = side === 'right' ? 'translateX(' + (-drag.maxL) + 'px)' : side === 'left' ? 'translateX(' + drag.maxR + 'px)' : '';
      ui.openRow = side ? drag.row.getAttribute('data-row') : null;
      ui.openSide = side === 'left' ? 'left' : 'right';
      ui.justSwiped = true; setTimeout(function () { ui.justSwiped = false; }, 60);
    }
    drag = null;
  }
  // 自訂排序：按住 ≡ 拖曳，經過別本書的一半就交換位置
  var rd = null;
  function startReorder(e, hd) {
    var wrap = hd.closest('.row-wrap'); if (!wrap) return;
    e.preventDefault();
    rd = { wrap: wrap, y: e.clientY, pid: e.pointerId, list: wrap.parentNode };
    wrap.classList.add('lifted');
    try { hd.setPointerCapture(e.pointerId); } catch (x) {}
  }
  appEl.addEventListener('pointermove', function (e) {
    if (!rd || e.pointerId !== rd.pid) return;
    e.preventDefault();
    var dy = e.clientY - rd.y; rd.wrap.style.transform = 'translateY(' + dy + 'px)';
    var r = rd.wrap.getBoundingClientRect(), mid = r.top + r.height / 2;
    var prev = rd.wrap.previousElementSibling, next = rd.wrap.nextElementSibling;
    var swap = function (other, before) {
      var o0 = other.getBoundingClientRect().top, h = rd.wrap.offsetHeight;
      if (before) rd.list.insertBefore(rd.wrap, other); else rd.list.insertBefore(rd.wrap, other.nextSibling);
      rd.y += before ? -other.offsetHeight : other.offsetHeight;
      rd.wrap.style.transform = 'translateY(' + (e.clientY - rd.y) + 'px)';
      var d = o0 - other.getBoundingClientRect().top;
      if (other.animate && motionOn()) other.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    };
    if (prev && prev.classList.contains('row-wrap') && mid < prev.getBoundingClientRect().top + prev.offsetHeight / 2) swap(prev, true);
    else if (next && next.classList.contains('row-wrap') && mid > next.getBoundingClientRect().top + next.offsetHeight / 2) swap(next, false);
  }, { passive: false });
  function endReorder() {
    if (!rd) return;
    var w = rd.wrap; w.classList.remove('lifted');
    if (w.animate && motionOn()) w.animate([{ transform: w.style.transform || 'none' }, { transform: 'none' }], { duration: 260, easing: SPR });
    w.style.transform = '';
    st().manual = Array.prototype.map.call(rd.list.querySelectorAll('[data-row]'), function (r) { return r.getAttribute('data-row'); });
    S.save(); rd = null;
  }
  appEl.addEventListener('pointerup', endReorder);
  appEl.addEventListener('pointercancel', endReorder);
  appEl.addEventListener('pointerup', endDrag);
  appEl.addEventListener('pointercancel', endDrag);

  /* ---------- 啟動 ---------- */
  if (location.hash.indexOf('#s=') === 0) {
    applyFont();
    decodeShare(location.hash.slice(3)).then(renderShareView, function () { toast('這個分享連結打不開'); history.replaceState(null, '', location.pathname); render(); });
  } else render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
  window.BWApp = { render: render, ui: ui };
})();
