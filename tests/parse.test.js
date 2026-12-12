const assert = require('assert');
const P = require(process.argv[2]);

// 使用者實測：IMG_3251 的原況文字（原樣）
const shot1 = `4:094
II BOOK A WALKER
今天想找什麼作品？
小
購買前的注意事項
本書城的商品為電子書及電子雜誌，並非紙本書。讀者可透過電腦裝置網頁瀏覽，或使用 iPhone、iPad、Android手
訂單明細
冰
感
漫畫
阿賀沢紅茶
冰之城牆（8）
購書：160元
一般・實用書
有貓的日常（全）
ふじひと
有歺苗面口常
おいてで
11.28-11.29 全館77折起，消費滿1,000元再9折！
購書：139元
漫畫
和山やま
去家庭餐廳吧。下（2）
11.28-11.29 全館77折起，消費滿1,000元再9折！
購書：98元
<
bookwalker.com.tw C
地平線終將閃耀（上）`;

let r = P.parseCart(shot1);
console.log(r.items);
assert.deepStrictEqual(r.items.map(i => i.price), [160, 139, 98]);
assert.strictEqual(r.items[0].title, '冰之城牆（8）');
assert.strictEqual(r.items[1].title, '有貓的日常（全）');
assert.strictEqual(r.items[2].title, '去家庭餐廳吧。下（2）');

// 模擬第 2、3 張（依截圖內容，含重疊與贈書）
const shot2 = `漫畫
文乃ゆき
地平線終將閃耀（上）
11.28-11.29 全館77折起，消費滿1,000元再9折！
購書：135元
文學・小說
楊双子
臺灣漫遊錄
11.28-11.29 全館77折起，消費滿1,000元再9折！
購書：205元
漫畫
布克
地獄遊行 1-5（完）
11.28-11.29 全館77折起，消費滿1,000元再9折！
購書：683元
漫畫
荒川弘
黃泉使者（1）`;
const shot3 = `漫畫
荒川弘
黃泉使者（1）
11.28-11.29 全館77折起，消費滿1,000元再9折！
贈書給朋友 數量：1
贈書：66元
漫畫
林史也
世襲制三角關係（上）
11.28-11.29 全館77折起，消費滿1,000元再9折！
贈書給朋友 數量：1
贈書：151元
漫畫
里つばめ
SWALLOW'S BOX 里つばめ作品集
（全）
11.28-11.29 全館77折起，消費滿1,000元再9折！
贈書給朋友
數量：1
贈書：172元
以上電子書（含未勾選商品）共計9項商品
小計金額：1809元`;
let all = [];
[shot1, shot2, shot3].forEach(t => {
  P.parseCart(t).items.forEach(it => { if (!P.findDuplicate(it, all)) all.push(it); });
});
const r3 = P.parseCart(shot3);
console.log(all.map(i => i.title + ' ' + i.price + ' ' + i.type));
assert.strictEqual(all.length, 9);
assert.strictEqual(all.reduce((a, b) => a + b.price, 0), 1809);
assert.strictEqual(r3.subtotal, 1809); assert.strictEqual(r3.count, 9);
assert.strictEqual(all.filter(i => i.type === 'gift').length, 3);
assert.strictEqual(all[3].title, '地平線終將閃耀（上）');
assert.strictEqual(all[4].title, '臺灣漫遊錄');
assert.strictEqual(all[8].title, "SWALLOW'S BOX 里つばめ作品集 （全）");

// 重疊：同一本在兩張截圖都有價格 → 去重
assert.ok(P.findDuplicate({ title: '黃泉使者 (1)', price: 66 }, [{ title: '黄泉使者（1）', price: 66 }]));
assert.ok(!P.findDuplicate({ title: '黃泉使者 (2)', price: 70 }, [{ title: '黃泉使者（1）', price: 66 }]));

// 使用者實測：書籍頁原況文字（原樣）
const page = `6:554
三小
10
45
|I BOOK& WALKER
全部
内內容
今天想找什麼作品？
作者
系列
推薦
詳情
去家庭餐廳吧。下（2）
已完結）
作者
顃型標籤
出版社
系列
EPUB格式
和山やま★
友情
東立出版社 ★去家庭䬸廳吧。★
固定版面③
價格
$98 $120
查看券後更優惠
立即結帳
優惠
前往購物車
限時折扣價
$98 $120
前往願望清單
立即結帳
bookwalker.com.tw`;
const bp = P.parseBookPage(page);
console.log(bp);
assert.strictEqual(bp.sale, 98); assert.strictEqual(bp.orig, 120);
assert.strictEqual(bp.publisher, '東立出版社');
assert.strictEqual(bp.title, '去家庭餐廳吧。下（2）');
console.log('ALL PASS');
