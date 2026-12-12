/* 離線快取：自己的檔案先存起來，字體用到才存 */
var VERSION = 'bw-v1-19';
var CORE = ['./', 'index.html', 'css/themes.css', 'css/style.css', 'title/title.css', 'title/title-data.js', 'title/title.js',  'js/calc.js', 'js/parse.js', 'js/avatars.js', 'js/store.js', 'js/app.js',
  'manifest.webmanifest', 'icons/b1-192.png', 'icons/b1-180.png',
  'img/bookshop/avatar-cat.webp', 'img/bookshop/avatar-bear.webp', 'img/bookshop/avatar-rabbit.webp', 'img/bookshop/avatar-dog.webp', 'img/bookshop/avatar-frog.webp', 'img/playful/avatar-cat.webp', 'img/playful/avatar-bear.webp', 'img/playful/avatar-rabbit.webp', 'img/playful/avatar-dog.webp', 'img/playful/avatar-frog.webp', 'img/quiet/avatar-cat.webp', 'img/quiet/avatar-bear.webp', 'img/quiet/avatar-rabbit.webp', 'img/quiet/avatar-dog.webp', 'img/quiet/avatar-frog.webp',
  'img/bookshop/cat-basket.webp', 'img/bookshop/cat-books-vignette.webp', 'img/bookshop/cat-saved-plans.webp', 'img/bookshop/rabbit-reading.webp', 'img/bookshop/cat-thinking.webp', 'img/bookshop/cat-happy.webp', 'img/bookshop/cat-reconcile.webp', 'img/bookshop/cat-clipboard.webp', 'img/bookshop/cat-wave.webp', 'img/playful/cat-basket.webp', 'img/playful/cat-books-vignette.webp', 'img/playful/cat-saved-plans.webp', 'img/playful/rabbit-reading.webp', 'img/playful/cat-thinking.webp', 'img/playful/cat-happy.webp', 'img/playful/cat-reconcile.webp', 'img/playful/cat-clipboard.webp', 'img/playful/cat-wave.webp', 'img/quiet/cat-basket.webp', 'img/quiet/cat-books-vignette.webp', 'img/quiet/cat-saved-plans.webp', 'img/quiet/rabbit-reading.webp', 'img/quiet/cat-thinking.webp', 'img/quiet/cat-happy.webp', 'img/quiet/cat-reconcile.webp', 'img/quiet/cat-clipboard.webp', 'img/quiet/cat-wave.webp',
  'img/bookshop/m-book.webp', 'img/bookshop/m-check.webp', 'img/bookshop/m-basket-back.webp', 'img/bookshop/m-basket-front.webp', 'img/bookshop/rabbit-look-up.webp', 'img/bookshop/cat-ledge-peek.webp', 'img/playful/m-book.webp', 'img/playful/m-check.webp', 'img/playful/m-basket-back.webp', 'img/playful/m-basket-front.webp', 'img/playful/rabbit-look-up.webp', 'img/playful/cat-ledge-peek.webp', 'img/quiet/m-book.webp', 'img/quiet/m-check.webp', 'img/quiet/m-basket-back.webp', 'img/quiet/m-basket-front.webp', 'img/quiet/rabbit-look-up.webp', 'img/quiet/cat-ledge-peek.webp',
  'img/bookshop/discount-ticket.webp', 'img/bookshop/cat-topup.webp', 'img/bookshop/cat-calculator.webp', 'img/playful/discount-ticket.webp', 'img/playful/cat-topup.webp', 'img/playful/cat-calculator.webp', 'img/quiet/discount-ticket.webp', 'img/quiet/cat-topup.webp', 'img/quiet/cat-calculator.webp'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var isFont = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !isFont) return;
  if (url.origin === location.origin) {
    // 自己的檔案：先拿網路上的新版，沒網路再用快取
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); });
      return res;
    }).catch(function () { return caches.match(req).then(function (r) { return r || caches.match('index.html'); }); }));
  } else {
    // 字體：有快取就用快取
    e.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); });
        return res;
      });
    }));
  }
});
