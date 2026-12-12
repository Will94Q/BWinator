const assert=require('assert'); const P=require(process.argv[2]);
const t=`9:14
BOOK☆WALKER
今天想找什麼作品？
漫畫
在戀愛地獄中等待(全)
ダヨオ
原價：105元 特價： 81元
特價中
放入購物車
刪除
贈送給朋友
漫畫
能美學長的申辯
大麥こあら
原價：126元
特價：97元
特價中
放入購物車
刪除 贈送給朋友
漫畫
去家庭餐廳吧。下（2）
和山やま
原價：120元 特價：98元
放入購物車
漫畫
某本沒特價的書
某作者
價格：150元
放入購物車`;
const r=P.parseWishlist(t); console.log(r);
assert.strictEqual(r.length,4);
assert.deepStrictEqual([r[0].title,r[0].author,r[0].orig,r[0].sale],['在戀愛地獄中等待(全)','ダヨオ',105,81]);
assert.deepStrictEqual([r[1].title,r[1].orig,r[1].sale],['能美學長的申辯',126,97]);
assert.deepStrictEqual([r[3].orig,r[3].sale],[150,null]);
assert.strictEqual(P.guessSeries('去家庭餐廳吧。下（2）'),'去家庭餐廳吧。');
assert.strictEqual(P.guessSeries('冰之城牆（8）'),'冰之城牆');
assert.strictEqual(P.guessSeries('地獄遊行 1-5（完）'),'地獄遊行');
assert.strictEqual(P.guessSeries('在戀愛地獄中等待(全)'),'在戀愛地獄中等待');
const pt=require('fs').readFileSync(require('path').join(__dirname,'parse.test.js'),'utf8'); const page=pt.match(/const page = `([\s\S]*?)`;/)[1];
const bp=P.parseBookPage(page); console.log(bp); assert.strictEqual(bp.author,'和山やま'); assert.ok(bp.series.startsWith('去家庭'));
console.log('ALL PASS');
// 從網頁直接拷貝（欄位名稱下一行是值）
const web=`Happy Birthday 千歲同學（全）
已完結
作者
上野ポテト
類型標籤
校園
純愛
限制級
出版社
尖端出版
EPUB格式
固定版面
價格
$81 $105`;
const w2=P.parseBookPage(web); console.log(w2);
assert.strictEqual(w2.author,'上野ポテト'); assert.strictEqual(w2.publisher,'尖端出版'); assert.strictEqual(w2.series,''); assert.strictEqual(w2.orig,105);
const w3=P.parseBookPage(web.replace('EPUB格式','系列\nHappy Birthday 千歲同學\nEPUB格式')); assert.strictEqual(w3.series,'Happy Birthday 千歲同學');
// OCR 亂碼的系列要丟掉
const ocr=`Happy Birthday 千歲同學（全）
作者
類型標籤
出版社
系列
上野术亍卜你
校園
尖端出版 ★公★
$81 $105`;
const w4=P.parseBookPage(ocr); console.log(w4); assert.strictEqual(w4.series,'');
console.log('ALL PASS 2');
// 使用者實例：欄位名稱、值分兩欄，作者後面沒有 ★
const u=`Happy Birthday 千歲同學（全）
已完結
作者
類型標籤
出版社
1
上野术亍卜你
校園
純愛
限制級
EPUB格式
尖端出版
固定版面
價格
$81 $105`;
const r5=P.parseBookPage(u); console.log(r5);
assert.strictEqual(r5.author,'上野术亍卜你'); assert.strictEqual(r5.series,''); assert.strictEqual(r5.orig,105);
const r6=P.parseBookPage(u.replace('上野术亍卜你','上野ポテト★')); assert.strictEqual(r6.author,'上野ポテト');
console.log('ALL PASS 3');
