const P=require(process.argv[2]); const assert=require('assert');
[['地平線終將閃耀（上）','地平線終將閃耀（下）',false],['冰之城牆（8）','冰之城牆（9）',false],['某書 上集','某書 下集',false],['某書 第三集','某書 第四集',false],['去家庭餐廳吧。下（2）','去家庭餐廳吧。上（2）',false],
 ['地平線終將閃耀(上)','地平線終將閃耀（上）',true],['平屋慢生活（09）','平屋慢生活(9)',true],['天下無雙','天下無雙',true],['冰之城牆（8）','冰之城墻（8）',true]]
.forEach(([a,b,e])=>assert.strictEqual(P.sameBook(a,b,0.6),e,a+' | '+b));
console.log('ALL PASS');
