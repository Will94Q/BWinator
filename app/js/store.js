/* BW 合購計算 — 資料與暫存（全部存在使用者自己的裝置） */
(function (root) {
  'use strict';
  var KEY = 'bw.cart.v1', SAVED = 'bw.saved.v1', PREF = 'bw.pref.v1', WISH = 'bw.wish.v1', PHOTOS = 'bw.photos.v1';

  function uid() { return Math.random().toString(36).slice(2, 9); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function read(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  function blankRule(type) {
    return { enabled: false, type: type || 'fixed', threshold: '', value: '', rate: '', cap: '', scope: 'all', mode: 'auto', manualAmount: '' };
  }
  function freshCart(people) {
    var ps = people || [{ id: uid(), name: '我', avatar: 'cat', color: '#C9513A' }];
    return {
      people: ps, buyerId: ps[0].id, books: [],
      coupon: blankRule('fixed'), pointsUsed: '', full: blankRule('pct'),
      rewardRate: 1, mults: [], pointsMode: 'buyer'
    };
  }

  var state = read(KEY, null);
  if (!state || !state.people || !state.people.length) state = freshCart();
  ['coupon', 'full'].forEach(function (k) { state[k] = Object.assign(blankRule(k === 'full' ? 'pct' : 'fixed'), state[k] || {}); });
  var pref = Object.assign({ font: 'huninn', recentCoupons: [], recentFull: [], swipeLeft: 'move', swipeRight: 'delete' }, read(PREF, {}));
  var wish = read(WISH, []);
  // 成員照片頭像：另外存（依成員 id），不放進暫存與分享連結
  var photos = read(PHOTOS, {});
  // 舊資料：以前「特價」是必填，現在改成「原價」必填
  wish.forEach(function (w) { if (!Number(w.orig) && Number(w.price)) { w.orig = w.price; w.price = ''; } });
  // 清掉之前辨識錯的系列（和書名對不上的，例如「公」）
  var P = root.BWParse;
  if (P) wish.forEach(function (w) {
    var sr = (w.series || '').trim(), t = w.title || '';
    if (sr && !(sr.length >= 2 && (t.indexOf(sr) >= 0 || P.similarity(P.guessSeries(t), sr) >= 0.5))) w.series = '';
  });

  var api = {
    uid: uid, clone: clone,
    get: function () { return state; },
    pref: function () { return pref; },
    save: function () { write(KEY, state); },
    savePref: function () { write(PREF, pref); },
    photo: function (id) { var u = photos[id]; return typeof u === 'string' && u.indexOf('data:image/jpeg;base64,') === 0 ? u : null; },
    setPhoto: function (id, url) { var old = photos[id]; photos[id] = url; if (!write(PHOTOS, photos)) { if (old) photos[id] = old; else delete photos[id]; return false; } return true; },
    delPhoto: function (id) { delete photos[id]; write(PHOTOS, photos); },
    replace: function (s) { state = s; write(KEY, state); },
    fresh: function (keepPeople) {
      var old = state;
      state = freshCart(keepPeople ? clone(old.people) : null);
      if (keepPeople) { state.buyerId = old.buyerId; state.rewardRate = old.rewardRate; }
      write(KEY, state);
    },
    blankRule: blankRule,

    /* 願望清單（跟購書分開存，不會因為開新的一筆而消失） */
    wish: function () { return wish; },
    saveWish: function () { write(WISH, wish); },

    /* 暫存 */
    savedList: function () { return read(SAVED, []); },
    saveSnapshot: function (name) {
      var list = read(SAVED, []);
      var item = { id: uid(), name: name || ('暫存 ' + (list.length + 1)), at: Date.now(), data: clone(state) };
      list.unshift(item);
      return write(SAVED, list) ? item : null;
    },
    saveSnapshotData: function (name, data) {
      var list = read(SAVED, []);
      var item = { id: uid(), name: name, at: Date.now(), data: clone(data) };
      list.unshift(item);
      return write(SAVED, list) ? item : null;
    },
    loadSnapshot: function (id) {
      var it = read(SAVED, []).filter(function (x) { return x.id === id; })[0];
      if (it) { state = clone(it.data); write(KEY, state); }
      return !!it;
    },
    duplicateSnapshot: function (id) {
      var list = read(SAVED, []);
      var it = list.filter(function (x) { return x.id === id; })[0];
      if (!it) return null;
      var copy = { id: uid(), name: it.name + '（複製）', at: Date.now(), data: clone(it.data) };
      list.unshift(copy); write(SAVED, list);
      return copy;
    },
    renameSnapshot: function (id, name) {
      var list = read(SAVED, []);
      list.forEach(function (x) { if (x.id === id) x.name = name; });
      write(SAVED, list);
    },
    deleteSnapshot: function (id) {
      write(SAVED, read(SAVED, []).filter(function (x) { return x.id !== id; }));
    },

    /* 備份與搬家 */
    exportData: function (inc) {
      var o = { app: 'bw-calc', v: 1, at: Date.now() };
      if (inc.cart) o.cart = clone(state);
      if (inc.wish) o.wish = clone(wish);
      if (inc.saved) o.saved = read(SAVED, []);
      if (inc.pref) o.pref = clone(pref);
      if (inc.photos) o.photos = clone(photos);
      return o;
    },
    replaceWish: function (list) { wish.length = 0; Array.prototype.push.apply(wish, list); return write(WISH, wish); },
    replaceSaved: function (list) { return write(SAVED, list); },
    replacePref: function (o) { Object.keys(o).forEach(function (k) { pref[k] = o[k]; }); return write(PREF, pref); },
    mergePhotos: function (o) {
      Object.keys(o || {}).forEach(function (k) { var u = o[k]; if (typeof u === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(u) && u.length < 400000) photos[k] = u; });
      return write(PHOTOS, photos);
    },
    fixCart: function (c) {
      ['coupon', 'full'].forEach(function (k) { c[k] = Object.assign(blankRule(k === 'full' ? 'pct' : 'fixed'), c[k] || {}); });
      if (!c.buyerId || !c.people.some(function (p) { return p.id === c.buyerId; })) c.buyerId = c.people[0].id;
      c.mults = Array.isArray(c.mults) ? c.mults : []; c.books = Array.isArray(c.books) ? c.books : [];
      return c;
    }
  };
  root.BWStore = api;
})(window);
