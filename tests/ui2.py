import re, json
from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'
pt=open('/home/claude/tests/parse.test.js',encoding='utf8').read()
page_txt=re.search(r'const page = `(.*?)`;', pt, re.S).group(1)
page2=page_txt.replace('去家庭餐廳吧。下（2）','平屋慢生活（09）').replace('$98 $120','$81 $105').replace('東立出版社 ★去家庭䬸廳吧。★','尖端出版 ★平屋慢生活★')
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion='reduce')
    pg=ctx.new_page()
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.add_init_script("document.addEventListener('securitypolicyviolation', e => console.error('CSP ' + e.violatedDirective))")
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    close=lambda: pg.locator('.sheet [data-act="close"].done').last.click()
    # 1. 手動新增後貼書籍頁 → 自動填價格
    pg.click('[data-act="addBook"]'); pg.wait_for_timeout(200); pg.click('[data-act="origMode"][data-val="paste"]'); pg.wait_for_timeout(200)
    pg.fill('[data-act-input="bookPage"]', page2); pg.wait_for_timeout(150)
    bk=pg.evaluate('BWStore.get().books[0]'); print('1.', bk['price'], bk['orig'], bk['publisher'], bk['title'])
    assert bk['price']==81 and bk['orig']['value']==105
    pg.screenshot(path=OUT+'20_bookpaste.png'); close()
    # 2. 右滑刪除＋復原
    row=pg.query_selector('[data-row]'); bb=row.bounding_box(); y=bb['y']+bb['height']/2
    pg.mouse.move(bb['x']+80,y); pg.mouse.down()
    for dx in range(0,160,20): pg.mouse.move(bb['x']+80+dx,y)
    pg.mouse.up(); pg.wait_for_timeout(300); pg.screenshot(path=OUT+'21_swipe_right.png')
    pg.click('[data-act="delRow"]'); pg.wait_for_timeout(100)
    n1=pg.evaluate('BWStore.get().books.length'); pg.screenshot(path=OUT+'22_undo.png')
    pg.click('[data-act="undoDel"]'); n2=pg.evaluate('BWStore.get().books.length'); print('2. after delete', n1, 'after undo', n2); assert n1==0 and n2==1
    # 3. 點數結餘＋轉移買家
    pg.click('[data-act="addPerson"]'); close()
    pg.evaluate("""()=>{const s=BWStore.get(); s.books[0].price=1809; s.books[0].ownerId=s.people[0].id; BWStore.save(); BWApp.render();}""")
    pg.click('[data-act="open"][data-layer="discount"]')
    pg.click('[data-act="ruleType"][data-kind="coupon"][data-val="fixed"]'); pg.fill('[data-bind="coupon.threshold"]','499'); pg.fill('[data-bind="coupon.value"]','50')
    pg.fill('[data-bp="points"]','323'); pg.fill('[data-bind="pointsUsed"]','33')
    pg.click('[data-act="ruleType"][data-kind="full"][data-val="pct"]'); pg.fill('[data-bind="full.threshold"]','1000'); pg.fill('[data-bind="full.rate"]','9')
    pg.wait_for_timeout(150); bal=pg.inner_text('#balLive'); print('3.', bal.replace('\n',' | '))
    assert '305.5' in bal
    pg.locator('#balLive').scroll_into_view_if_needed(); pg.screenshot(path=OUT+'23_points.png')
    pg.click('.page [data-act="close"]')
    pid2=pg.evaluate('BWStore.get().people[1].id')
    pg.click('.switcher [data-act="view"][data-id="%s"]'%pid2); pg.click('[data-act="makeBuyer"]')
    print('   buyer now', pg.evaluate('BWStore.get().buyerId')==pid2)
    pg.click('.pill[data-id="all"]')
    # 4. 願望清單
    pg.click('[data-act="tab"][data-val="wish"]')
    pg.click('[data-act="open"][data-layer="wishPaste"]')
    for txt in [page_txt, page2]:
        pg.fill('[data-act-input="wishPage"]', txt); pg.wait_for_timeout(100); pg.click('[data-act="wishAddParsed"]')
    close(); pg.click('[data-act="wishNew"]'); pg.fill('[data-wi="title"]','測試高價書'); pg.fill('[data-wi="price"]','300'); close()
    pg.click('[data-act="wfOpen"]'); pg.fill('[data-wf="max"]','100'); pg.wait_for_timeout(100)
    shown=pg.eval_on_selector_all('.wish-row .ttl','e=>e.map(x=>x.textContent)'); print('4. ≤100:', shown); assert len(shown)==2
    pg.click('[data-act="wishAll"]'); pg.wait_for_timeout(100); pg.screenshot(path=OUT+'24_wish.png')
    pg.click('[data-act="wishToCart"]'); pg.wait_for_timeout(150)
    print('   cart', pg.evaluate('BWStore.get().books.map(b=>[b.title,b.price,b.orig&&b.orig.value,b.publisher])'))
    pg.screenshot(path=OUT+'25_after_wish.png')
    # 5. 設定：滑動
    pg.click('[data-act="open"][data-layer="more"]'); pg.wait_for_timeout(100); pg.screenshot(path=OUT+'26_more.png')
    print('errors', errs)
    b.close()
