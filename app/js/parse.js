/* BW 合購計算 — 解析「原況文字」拷貝出來的文字 */
(function (root) {
  'use strict';

  var CATEGORIES = ['漫畫', '一般・實用書', '一般·實用書', '一般實用書', '文學・小說', '文學·小說', '文學小說', '輕小說', '雜誌', '寫真', '寫真集', '有聲書', '同人誌', 'BL', '商業・理財', '電子書'];
  // 書名旁邊的小標籤，不是書名
  var BADGE = /^(紙電同步|獨家|獨家首發|首發|限時免費|限時|免費|試閱|預購|新刊|新上架|連載中|已完結|完結|全彩|電子限定|特典|有聲|會員限定|已完結）|已完結\))$/;
  var NOISE = /^(今天想找什麼作品|購買前的注意事項|訂單明細|本書城的商品|過電腦裝置|BOOK|bookwalker|全部|內容|内容|作者|系列|推薦|詳情|贈書給朋友|全選|整批|小計|以上電子書|立即結帳|前往|查看券後|優惠|價格|限時折扣價)/i;
  var PUBLISHERS = ['東立', '尖端', '青文', '台灣角川', '臺灣角川', '角川', '長鴻', '玉皇朝', '未來數位', '新經典', '獨步', '春天', '城邦', '麥田', '時報', '遠流', '皇冠', '悅知', '平心', '台灣東販', '臺灣東販', '東販', '尖端出版', '原動力', '威向', '銘顯', '大然', '蓋亞', '曖昧', '翔鷹', '狗屋', '瑞昇', '天下', '采實', '野人', '方舟', '如何', '圓神'];

  function normLines(text) {
    return String(text || '').replace(/\r/g, '').split('\n')
      .map(function (s) { return s.replace(/\s+/g, ' ').trim(); })
      .filter(function (s) { return s.length; });
  }
  function toInt(s) { return parseInt(String(s).replace(/[,，\s]/g, ''), 10); }

  /* 書名正規化：比對重複用 */
  function normTitle(t) {
    return String(t || '').replace(/[（(]/g, '(').replace(/[）)]/g, ')')
      .replace(/[\s　。．・·、，,:：!！?？'’"“”★☆]/g, '').toLowerCase();
  }
  /* 相似度（0–1），容忍原況文字的錯字 */
  function similarity(a, b) {
    a = normTitle(a); b = normTitle(b);
    if (!a || !b) return 0;
    if (a === b) return 1;
    var m = a.length, n = b.length, d = [], i, j;
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 0; j <= n; j++) { d[0][j] = j; }
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    return 1 - d[m][n] / Math.max(m, n);
  }

  /* 集數記號：上／中／下、前／後篇、第 N 集、括號或結尾的數字。集數不同就不是同一本 */
  function volumeKey(t) {
    var x = String(t || '').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[（(]/g, '(').replace(/[）)]/g, ')'), k = [];
    x.replace(/\(([上中下前後后])\)/g, function (m, v) { k.push(v === '后' ? '後' : v); return m; });
    x.replace(/[。．・·\s　,，]([上中下前後后])(?=\(|$|[\s　])/g, function (m, v) { k.push(v === '后' ? '後' : v); return m; });
    x.replace(/([上中下前後后])(集|卷|巻|冊|册|篇|編|编|部)/g, function (m, v) { k.push(v === '后' ? '後' : v); return m; });
    x.replace(/第([一二三四五六七八九十百零〇\d]+)[集卷巻冊册話话部季]/g, function (m, v) { k.push('#' + v); return m; });
    x.replace(/\d+/g, function (m) { k.push(String(Number(m))); return m; });
    return k.join(',');
  }
  function sameBook(a, b, min) { return similarity(a, b) >= (min || 0.6) && volumeKey(a) === volumeKey(b); }

  function isCategory(s) { return CATEGORIES.indexOf(s.replace(/\s/g, '')) >= 0; }
  function isBanner(s) { return /消費滿|折起|\d{1,2}\.\d{1,2}\s*[-－~～]\s*\d{1,2}\.\d{1,2}|再\d折|滿\d/.test(s); }
  function isPriceLine(s) { return /(購書|贈書)\s*[:：]?\s*[\d,]+\s*元?/.test(s); }

  /* 從候選行裡猜書名 */
  function guessTitle(cands) {
    var best = null, bestScore = -99, bestIdx = -1;
    var usable = function (s) { return s && !isCategory(s) && !isBanner(s) && !NOISE.test(s) && !isPriceLine(s) && !/^數量/.test(s); };
    cands.forEach(function (s, idx) {
      if (isCategory(s) || isBanner(s) || NOISE.test(s) || isPriceLine(s) || /^數量/.test(s)) return;
      if (/^[\d\s:：%]+$/.test(s)) return;
      var score = 0;
      if (/[（(].+[）)]/.test(s)) score += 4;
      if (/[(（]?(全|上|下|完|\d+)[)）]?\s*$/.test(s)) score += 1;
      var han = (s.match(/[一-鿿]/g) || []).length;
      var kana = (s.match(/[぀-ヿ]/g) || []).length;
      var latin = (s.match(/[A-Za-z]/g) || []).length;
      if (s.length >= 4) score += 1;
      if (s.length <= 2) score -= 3;
      if (kana > 0 && han === 0 && latin === 0) score -= 2;           // 純假名多半是作者
      if (kana > 0 && kana >= s.length / 2 && s.length <= 6) score -= 1;
      if (han + latin >= 4) score += 1;
      if (/[歺]|[^\u0000-￿]/.test(s)) score -= 1;
      score += idx * 0.01; // 同分取後面的
      if (score > bestScore) { bestScore = score; best = s; bestIdx = idx; }
    });
    // 書名太長被拆成兩行（例：「…作品集」＋「（全）」）→ 接回去
    if (best && /^[（(][^）)]{1,6}[）)]$/.test(best) && bestIdx > 0 && usable(cands[bestIdx - 1])) {
      best = cands[bestIdx - 1] + ' ' + best;
    }
    return best ? best.replace(/\s*★\s*/g, ' ').trim() : '';
  }

  /*
   * 解析購物車截圖文字
   * 回傳 { items:[{title, price, type:'buy'|'gift', qty}], subtotal, count, skipped }
   */
  function parseCart(text) {
    var lines = normLines(text);
    var items = [];
    var lastEnd = 0;
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var m = line.match(/(購書|贈書)\s*[:：]?\s*([\d,]+)\s*元?/);
      var priceLineIdx = i;
      // 「購書：」和金額被拆成兩行的情況
      if (!m && /^(購書|贈書)\s*[:：]?$/.test(line) && lines[i + 1] && /^[\d,]+\s*元?$/.test(lines[i + 1])) {
        m = [null, line.replace(/[:：\s]/g, ''), lines[i + 1].replace(/元/, '')];
        i++;
      }
      if (!m) continue;
      var type = m[1] === '贈書' ? 'gift' : 'buy';
      var qty = 1;
      for (var k = Math.max(lastEnd, priceLineIdx - 3); k <= Math.min(lines.length - 1, priceLineIdx + 1); k++) {
        var q = lines[k].match(/數量\s*[:：]?\s*(\d+)/);
        if (q) qty = toInt(q[1]);
      }
      var cands = lines.slice(lastEnd, priceLineIdx);
      items.push({ title: guessTitle(cands), price: toInt(m[2]), type: type, qty: qty });
      lastEnd = i + 1;
    }
    var all = lines.join('\n');
    var st = all.match(/小計金額\s*[:：]?\s*([\d,]+)/);
    var ct = all.match(/共計\s*(\d+)\s*項/);
    return { items: items, subtotal: st ? toInt(st[1]) : null, count: ct ? toInt(ct[1]) : null };
  }

  /* 和現有書單比對，找出可能重複的（同價格＋書名相似） */
  function findDuplicate(item, existing) {
    for (var i = 0; i < existing.length; i++) {
      var e = existing[i];
      if (Number(e.price) !== Number(item.price)) continue;
      if (sameBook(e.title, item.title, 0.6) || (!item.title && !e.title)) return e;
    }
    return null;
  }

  /*
   * 解析單本書籍頁文字：取得特價、原價、出版社
   * 回傳 { sale, orig, publisher, title }
   */
  function parseBookPage(text) {
    var lines = normLines(text);
    var all = lines.join('\n');
    var nums = [];
    var re = /[$＄]\s*([\d,]+)/g, mm;
    while ((mm = re.exec(all))) nums.push(toInt(mm[1]));
    var uniq = nums.filter(function (v, i) { return nums.indexOf(v) === i && v > 0; });
    var sale = null, orig = null;
    if (uniq.length >= 2) { sale = Math.min.apply(null, uniq.slice(0, 2)); orig = Math.max.apply(null, uniq.slice(0, 2)); }
    else if (uniq.length === 1) { sale = uniq[0]; orig = uniq[0]; }

    var publisher = '';
    var pm = all.match(/([^\s★☆]{1,12}出版社)/);
    if (pm) publisher = pm[1];
    else {
      for (var i = 0; i < PUBLISHERS.length && !publisher; i++) {
        var idx = all.indexOf(PUBLISHERS[i]);
        if (idx >= 0) {
          var seg = all.slice(idx).split(/[\s★☆\n]/)[0];
          publisher = seg || PUBLISHERS[i];
        }
      }
    }
    var title = '';
    for (var j = 0; j < lines.length; j++) {
      if (/[（(].+[）)]/.test(lines[j]) && !NOISE.test(lines[j]) && !/[$＄]/.test(lines[j]) && !BADGE.test(lines[j])) { title = lines[j]; break; }
    }
    // 沒有集數括號的書（單本、只有一集）：書名通常就在第一個「作者」前面，跳過「紙電同步」這類標籤
    if (!title) {
      var fa = -1;
      lines.forEach(function (l, i) { if (fa < 0 && /^作者[:：]?(\s|$)/.test(l) && !/推薦|詳情/.test(l)) fa = i; });
      for (var b = fa - 1; b >= 0; b--) {
        var tl = lines[b];
        if (BADGE.test(tl) || NOISE.test(tl) || isCategory(tl) || /[$＄]/.test(tl) || /^[\d\s:：.,|]+$/.test(tl) || /^\d{1,2}:\d{2}/.test(tl) || tl.length < 2) continue;
        title = tl; break;
      }
    }
    // 作者、系列：書籍頁的值通常後面帶著 ★（追蹤按鈕）
    var author = '', series = '', pubIdx = -1;
    lines.forEach(function (l, i) { if (pubIdx < 0 && publisher && l.indexOf(publisher) >= 0) pubIdx = i; });
    if (pubIdx >= 0) {
      var rest = lines[pubIdx].slice(lines[pubIdx].indexOf(publisher) + publisher.length);
      var segs = rest.split(/[★☆]/).map(function (x) { return x.trim(); }).filter(function (x) { return x; });
      if (segs.length) series = segs[0];
      else if (lines[pubIdx + 1] && /[★☆]/.test(lines[pubIdx + 1])) series = lines[pubIdx + 1].replace(/[★☆]/g, '').trim();
      for (var k = pubIdx - 1; k >= 0; k--) {
        if (/[★☆]\s*$/.test(lines[k])) { author = lines[k].replace(/[★☆]/g, '').trim(); break; }
      }
    }
    // 從網頁直接拷貝的文字：欄位名稱的下一行就是值（「作者」→「上野ポテト」）
    var LABELS = /^(作者|類型標籤|出版社|系列|EPUB格式|譯者|繪者|插畫|原作|出版日期|頁數|檔案大小|價格)[:：]?$/;
    var labelVal = function (name) {
      for (var i = 0; i < lines.length - 1; i++) {
        var nx = lines[i + 1];
        var nextIsLabel = LABELS.test(nx) || (nx.length <= 6 && /標籤|格式|出版|系列|作者|日期/.test(nx));
        if (lines[i].replace(/[:：\s]/g, '') === name && !nextIsLabel) return lines[i + 1].replace(/[★☆]/g, '').trim();
        var m = lines[i].match(new RegExp('^' + name + '\\s*[:：]\\s*(.+)$'));
        if (m) return m[1].replace(/[★☆]/g, '').trim();
      }
      return '';
    };
    author = labelVal('作者') || author;
    // 截圖辨識常把「欄位名稱」和「值」分成兩欄：作者／類型標籤／出版社… 之後才是 和山やま／友情／…
    // → 找最後一個「作者」，往下跳過欄位名稱、數字，第一個像值的行就是作者
    if (!author) {
      var ai = -1;
      lines.forEach(function (l, i) { if (l.replace(/[:：\s]/g, '') === '作者') ai = i; });
      if (ai >= 0) {
        for (var q = ai + 1; q < Math.min(lines.length, ai + 10); q++) {
          var v = lines[q];
          var isLab = LABELS.test(v) || (v.length <= 6 && /標籤|格式|出版|系列|作者|日期/.test(v));
          if (isLab || /^[\d\s.,]+$/.test(v) || /^(已完結|連載中|完結)/.test(v) || NOISE.test(v) || /[$＄]/.test(v)) continue;
          if (publisher && v.indexOf(publisher) >= 0) break;
          author = v.replace(/[★☆]/g, '').trim();
          break;
        }
      }
    }
    var lp = labelVal('出版社'); if (lp) publisher = lp;
    // 系列：網頁拷貝的欄位值、書籍頁截圖 ★ 旁的字，都要和書名對得上才採用（避免抓到辨識錯的字）
    var g = guessSeries(title);
    var valid = function (x) { return x && x.length >= 2 && (title.indexOf(x) >= 0 || (g && similarity(g, x) >= 0.5)); };
    var cands = [labelVal('系列'), series].filter(valid);
    series = cands[0] || '';
    if (series && g && title.indexOf(series) < 0 && similarity(g, series) >= 0.6) series = g; // 用書名裡比較乾淨的寫法
    author = author.replace(/^作者[:：\s]*/, '');
    if (author && author.length > 30) author = '';
    return { sale: sale, orig: orig, publisher: publisher, title: title, author: author, series: series };
  }


  /* 從書名猜系列：拿掉最後的（8）(全) 上/下、1-5 等集數 */
  function guessSeries(title) {
    var t = String(title || '').trim();
    for (var i = 0; i < 3; i++) {
      t = t.replace(/\s*[（(][^（）()]{0,8}[）)]\s*$/, '')
        .replace(/\s*(第?\s*[\d０-９]+\s*[-－~～]\s*[\d０-９]+|第?\s*[\d０-９]+\s*(集|卷|冊|話)?)\s*$/, '')
        .replace(/\s*[上中下前後完]\s*$/, '').trim();
    }
    return t;
  }

  /*
   * 解析 BW「願望清單」頁：每本有 分類、書名、作者、原價／特價
   * 回傳 [{ title, author, orig, sale }]
   */
  var WISH_NOISE = /^(放入購物車|刪除|贈送給朋友|特價中|優惠|全選|整批|今天想找什麼作品|願望清單|bookwalker|BOOK)/i;
  function parseWishlist(text) {
    var lines = normLines(text), items = [], start = 0;
    var priceOf = function (l) {
      var o = l.match(/原\s*價\s*[:：]?\s*([\d,]+)/), sp = l.match(/特\s*價\s*[:：]\s*([\d,]+)/), pl = l.match(/(價格|售價|定價)\s*[:：]\s*([\d,]+)/);
      if (!o && !sp && !pl) return null;
      return { orig: o ? toInt(o[1]) : (pl ? toInt(pl[2]) : null), sale: sp ? toInt(sp[1]) : null };
    };
    for (var i = 0; i < lines.length; i++) {
      var pr = priceOf(lines[i]);
      if (!pr) continue;
      // 原價和特價被拆成兩行
      if (pr.orig && !pr.sale && lines[i + 1]) { var nx = priceOf(lines[i + 1]); if (nx && nx.sale && !nx.orig) { pr.sale = nx.sale; i++; } }
      if (!pr.orig && pr.sale && items.length === 0 && i > 0) { var pv = priceOf(lines[i - 1]); if (pv && pv.orig) pr.orig = pv.orig; }
      var cands = lines.slice(start, i).filter(function (l) { return !WISH_NOISE.test(l) && !priceOf(l) && l.length > 1; });
      var ci = -1;
      cands.forEach(function (l, k) { if (isCategory(l)) ci = k; });
      var title = '', author = '';
      if (ci >= 0 && cands[ci + 1]) { title = cands[ci + 1]; author = cands[ci + 2] || ''; }
      else { title = guessTitle(cands); var ti = cands.indexOf(title); author = ti >= 0 && cands[ti + 1] ? cands[ti + 1] : ''; }
      if (author && (isCategory(author) || author.length > 24)) author = '';
      items.push({ title: title, author: author, orig: pr.orig || pr.sale, sale: pr.sale && pr.orig && pr.sale !== pr.orig ? pr.sale : null });
      start = i + 1;
    }
    return items;
  }

  /*
   * 解析 BW 結帳頁「支付金額」區塊
   * 回傳 { subtotal, coupon, points, full, fee, total, earned }（找不到的是 null）
   */
  var CK = [
    ['subtotal', /購物合計金額|購物合計/],
    ['coupon', /折價券折抵|優惠券折抵|折價券/],
    ['points', /點數折抵/],
    ['full', /滿額禮折抵|滿額折抵|滿額禮/],
    ['fee', /手續費/],
    ['total', /結帳金額/],
    ['earned', /可獲得點數/]
  ];
  function parseCheckout(text) {
    var lines = normLines(text), out = {}, labelsOnly = [], numsOnly = [];
    CK.forEach(function (c) { out[c[0]] = null; });
    var numRe = /(-?\s*[\d,]+(?:\.\d+)?)\s*(元|點)?/;
    var labelOf = function (l) { for (var k = 0; k < CK.length; k++) if (CK[k][1].test(l) && !/一般點數|再增加|升至|前結帳/.test(l)) return CK[k][0]; return null; };
    // 先檢查是不是「欄位名稱連續好幾行、數字在後面」的兩欄版面
    var run = [], best = [];
    lines.forEach(function (l, i) {
      var lb = labelOf(l);
      if (lb && !/\d/.test(l)) { run.push(i); if (run.length > best.length) best = run.slice(); }
      else run = [];
    });
    if (best.length >= 3) {
      var nums = [];
      for (var j = best[best.length - 1] + 1; j < lines.length && nums.length < best.length; j++) {
        if (/^-?\s*[\d,]+(\.\d+)?\s*(元|點)?$/.test(lines[j])) nums.push(lines[j]);
      }
      if (nums.length === best.length) {
        best.forEach(function (li, j) { out[labelOf(lines[li])] = Math.abs(parseFloat(nums[j].replace(/[^\d.\-]/g, ''))); });
        // 其他沒在這一欄的（例如可獲得點數）照一般方式找
      }
    }
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i], hit = null;
      for (var k = 0; k < CK.length; k++) if (CK[k][1].test(l)) { hit = CK[k][0]; break; }
      if (!hit) {
        if (/^-?\s*[\d,]+(\.\d+)?\s*(元|點)$/.test(l)) numsOnly.push(l);
        continue;
      }
      if (/一般點數|再增加|升至|前結帳/.test(l) || out[hit] != null) continue;
      var after = l.replace(CK.filter(function (c) { return c[0] === hit; })[0][1], '').replace(/[?？ⓘ①:：\s]/g, ' ');
      var m = after.match(numRe);
      if (!m && lines[i + 1] && !CK.some(function (c) { return c[1].test(lines[i + 1]); })) { m = lines[i + 1].match(numRe); if (m) i++; }
      if (m) out[hit] = Math.abs(parseFloat(m[1].replace(/[\s,]/g, '')));
      else labelsOnly.push(hit);
    }
    // 欄位名稱和數字被分成兩欄 → 依順序對應
    if (labelsOnly.length && labelsOnly.length === numsOnly.length) {
      labelsOnly.forEach(function (k, j) { out[k] = Math.abs(parseFloat(numsOnly[j].replace(/[^\d.\-]/g, ''))); });
    }
    out.found = CK.filter(function (c) { return out[c[0]] != null; }).length;
    return out;
  }

  var api = { parseCheckout: parseCheckout, parseCart: parseCart, parseWishlist: parseWishlist, guessSeries: guessSeries, parseBookPage: parseBookPage, findDuplicate: findDuplicate, similarity: similarity, sameBook: sameBook, volumeKey: volumeKey, normTitle: normTitle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.BWParse = api;
})(typeof window !== 'undefined' ? window : globalThis);
