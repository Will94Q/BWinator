const P=require(process.argv[2]); const assert=require('assert');
// 沒有集數括號的單本書：書名在「作者」前面，跳過「紙電同步」標籤
let r=P.parseBookPage('雖然無法成為主角\n紙電同步\n作者\n桃子すいか\n譯者\n宇心\n出版社\n東立出版社\n價格\n$139 $180');
assert.strictEqual(r.title,'雖然無法成為主角'); assert.strictEqual(r.author,'桃子すいか'); assert.strictEqual(r.sale,139); assert.strictEqual(r.orig,180);
r=P.parseBookPage('6:55 4G\nBOOK☆WALKER\n全部\n今天想找什麼作品？\n作者 系列 推薦 詳情\n雖然無法成為主角\n紙電同步\n作者 桃子すいか★\n東立出版社 ★\n$139 $180');
assert.strictEqual(r.title,'雖然無法成為主角'); assert.strictEqual(r.author,'桃子すいか');
console.log('ALL PASS');
