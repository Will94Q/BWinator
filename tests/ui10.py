import re
from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'; errs=[]
pt=open('parse.test.js',encoding='utf8').read(); shots=re.findall(r'const shot\d = `(.*?)`;', pt, re.S)
ck=re.search(r"const a=`(.*?)`;", open('ck.test.js',encoding='utf8').read(), re.S).group(1)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion='reduce')
    ctx.grant_permissions(['clipboard-read','clipboard-write'], origin='http://127.0.0.1:8765')
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'fonts' not in m.text else None)
    pg.on('response', lambda r: errs.append('404 '+r.url) if r.status==404 else None)
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    close=lambda: pg.locator('.sheet [data-act="close"].done').last.click()
    W=lambda: pg.wait_for_timeout(700)
    def theme(t): pg.evaluate("t=>{BWStore.pref().theme=t; BWStore.savePref(); BWApp.render();}", t); W()
    for t in ['bookshop-red','playful-blue','quiet-sage']:
        theme(t); pg.screenshot(path=OUT+'90_empty_%s.png'%t)
    theme('bookshop-red')
    pg.click('[data-act="tab"][data-val="wish"]'); W(); pg.screenshot(path=OUT+'91_wish_empty.png')
    pg.click('[data-act="tab"][data-val="cart"]')
    pg.click('[data-act="open"][data-layer="more"]'); pg.click('[data-act="open"][data-layer="saved"]'); W(); pg.locator('.sheet').last.screenshot(path=OUT+'92_saved_empty.png'); close(); close()
    pg.click('.empty [data-act="open"][data-layer="help"]'); W(); pg.locator('.sheet').last.screenshot(path=OUT+'93_help.png'); close()
    # data
    for n in ['阿凱','小芸']:
        pg.click('[data-act="addPerson"]'); pg.fill('[data-pf="name"]', n); close()
    pg.click('[data-act="open"][data-layer="paste"]')
    for t in shots: pg.fill('[data-act-input="cart"]', t); pg.wait_for_timeout(200); pg.click('[data-act="addParsed"]')
    close()
    owners=['我','阿凱','阿凱','小芸','小芸','我','阿凱','阿凱','小芸']
    ids=pg.eval_on_selector_all('[data-row]','e=>e.map(x=>x.getAttribute("data-row"))'); pid={x['name']:x['id'] for x in pg.evaluate('BWStore.get().people')}
    for bid,o in zip(ids,owners): pg.click('.assign [data-act="move"][data-book="%s"][data-to="%s"]'%(bid,pid[o]))
    pg.evaluate("()=>{const s=BWStore.get(); s.coupon={...s.coupon,enabled:true,type:'fixed',threshold:'499',value:'50'}; s.pointsUsed='33'; s.full={...s.full,enabled:true,type:'pct',threshold:'1000',rate:'9'}; BWStore.save(); BWApp.render();}")
    pg.click('[data-act="open"][data-layer="discount"]'); pg.click('.page [data-act="open"][data-layer="recon"]'); pg.fill('[data-act-input="ckPage"]', ck); W()
    pg.locator('.sheet').last.screenshot(path=OUT+'94_recon_ok.png')
    pg.fill('[data-act-input="ckPage"]', ck.replace('-173元','-170元').replace('1553元','1556元')); W()
    pg.locator('.sheet').last.screenshot(path=OUT+'95_recon_bad.png'); close(); pg.click('.page [data-act="close"]')
    pg.click('[data-act="open"][data-layer="split"]'); pg.click('[data-act="share"]'); pg.wait_for_timeout(500)
    url=pg.evaluate('navigator.clipboard.readText()'); pg2=ctx.new_page(); pg2.goto(url); pg2.wait_for_timeout(900); pg2.screenshot(path=OUT+'96_share.png')
    close()
    pg.click('[data-act="open"][data-layer="fill"]') if pg.locator('[data-layer="fill"]').count() else None
    print('errors', errs); b.close()
