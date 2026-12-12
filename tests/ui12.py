import re
from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'; errs=[]
pt=open('parse.test.js',encoding='utf8').read(); shots=re.findall(r'const shot\d = `(.*?)`;', pt, re.S)
ck=re.search(r"const a=`(.*?)`;", open('ck.test.js',encoding='utf8').read(), re.S).group(1)
wt=re.search(r"const t=`(.*?)`;", open('wish.test.js',encoding='utf8').read(), re.S).group(1)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    ctx.grant_permissions(['clipboard-read','clipboard-write'], origin='http://127.0.0.1:8765')
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'fonts' not in m.text else None)
    pg.on('response', lambda r: errs.append('404 '+r.url) if r.status==404 else None)
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    pg.evaluate("()=>{BWStore.pref().swipeHint=1; BWStore.savePref();}")
    close=lambda: (pg.locator('.sheet [data-act="close"].done').last.click(), pg.wait_for_timeout(260))
    # rabbit look
    pg.click('[data-act="tab"][data-val="wish"]'); pg.wait_for_timeout(1200); pg.locator('.rabbit-box').screenshot(path=OUT+'b0_rabbit_up.png')
    print('rabbit look class:', pg.evaluate('document.querySelector(".rabbit-box").className'))
    pg.click('[data-act="tab"][data-val="cart"]'); pg.wait_for_timeout(300)
    pg.click('[data-act="addPerson"]'); pg.wait_for_timeout(400); pg.fill('[data-pf="name"]','阿凱')
    pg.locator('.kind-strip').evaluate('e=>e.scrollLeft=300'); pg.wait_for_timeout(100)
    pg.click('.kind-group:nth-child(2) [data-act="pickKind"][data-val="dog"]'); pg.wait_for_timeout(200)
    print('strip scrollLeft after pick:', pg.evaluate('document.querySelector(".kind-strip").scrollLeft'))
    close()
    pg.click('[data-act="open"][data-layer="paste"]'); pg.wait_for_timeout(400)
    for t in shots: pg.fill('[data-act-input="cart"]', t); pg.wait_for_timeout(150); pg.click('[data-act="addParsed"]'); pg.wait_for_timeout(80)
    close()
    ids=pg.eval_on_selector_all('[data-row]','e=>e.map(x=>x.getAttribute("data-row"))'); pid={x['name']:x['id'] for x in pg.evaluate('BWStore.get().people')}
    for i,bid in enumerate(ids): pg.click('.assign [data-act="move"][data-book="%s"][data-to="%s"]'%(bid,pid['我' if i%2 else '阿凱']))
    pg.evaluate("()=>{const s=BWStore.get(); s.coupon={...s.coupon,enabled:true,type:'fixed',threshold:'499',value:'50'}; s.pointsUsed='33'; s.full={...s.full,enabled:true,type:'pct',threshold:'1000',rate:'9'}; BWStore.save(); BWApp.render();}")
    pg.wait_for_timeout(600); pg.locator('#result').screenshot(path=OUT+'b1_ears.png')
    # peek
    pg.click('#result .go'); pg.wait_for_timeout(800); pg.screenshot(path=OUT+'b2_peek.png')
    print('peek fx:', pg.evaluate('document.querySelectorAll("#fx .fx-peek").length'))
    pg.click('.sheet [data-act="copyAll"]') if pg.locator('.sheet [data-act="copyAll"]').count() else print('no copyAll')
    pg.wait_for_timeout(500); pg.screenshot(path=OUT+'b3_cheer.png'); print('cheer:', pg.evaluate('document.querySelectorAll("#fx .fx-cheer").length'))
    close(); pg.wait_for_timeout(300)
    # recon celebrate
    pg.click('[data-act="open"][data-layer="discount"]'); pg.wait_for_timeout(400)
    pg.screenshot(path=OUT+'b4_discount_top.png')
    pg.click('.page [data-act="open"][data-layer="recon"]'); pg.wait_for_timeout(400); pg.fill('[data-act-input="ckPage"]', ck); pg.wait_for_timeout(500)
    pg.locator('.sheet').last.screenshot(path=OUT+'b5_recon_cel.png'); print('celebrate:', pg.evaluate('document.querySelectorAll(".m-celebrate").length'))
    close(); pg.click('.page [data-act="close"]'); pg.wait_for_timeout(300)
    # wish → cart basket
    pg.evaluate("()=>{const s=BWStore.get(); s.books=s.books.slice(0,3); BWStore.save(); BWApp.render();}")
    pg.click('[data-act="tab"][data-val="wish"]'); pg.wait_for_timeout(200)
    pg.click('[data-act="open"][data-layer="wishPaste"]'); pg.wait_for_timeout(400); pg.fill('[data-act-input="wishPage"]', wt); pg.wait_for_timeout(150); pg.click('[data-act="wishAddParsed"]'); close()
    first=pg.eval_on_selector_all('[data-act="wishToggle"]','e=>e.map(x=>x.getAttribute("data-id"))')[:2]
    for f in first: pg.click('[data-act="wishToggle"][data-id="%s"]'%f)
    pg.wait_for_timeout(200)
    pg.click('#result [data-act="wishToCart"]'); pg.wait_for_timeout(700); pg.screenshot(path=OUT+'b6_basket.png')
    print('basket fx:', pg.evaluate('document.querySelectorAll("#fx .fx-basket").length'), 'fresh:', pg.evaluate('document.querySelectorAll(".row-wrap.fresh").length'))
    print('errors', errs); b.close()
