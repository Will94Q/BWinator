from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'; errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    ctx.grant_permissions(['clipboard-read','clipboard-write'], origin='http://127.0.0.1:8765')
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'fonts' not in m.text else None)
    pg.on('response', lambda r: errs.append('404 '+r.url) if r.status==404 else None)
    pg.add_init_script("document.addEventListener('securitypolicyviolation', e => console.error('CSP ' + e.violatedDirective))")
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(250)
    print('anim class:', pg.evaluate('document.querySelector(".app-brand").className'), '| title:', pg.title())
    pg.wait_for_timeout(500); pg.screenshot(path=OUT+'h0_mid.png', clip={'x':0,'y':0,'width':390,'height':200})
    pg.wait_for_timeout(1500)
    for i,(th,mk) in enumerate([('bookshop-red','book'),('playful-blue','cat'),('quiet-blue','none')]):
        pg.evaluate("([t,m])=>{BWStore.pref().theme=t; BWStore.pref().titleMark=m; BWStore.savePref(); BWApp.render();}", [th,mk]); pg.wait_for_timeout(700)
        pg.screenshot(path=OUT+'h%d.png'%(i+1), clip={'x':0,'y':0,'width':390,'height':230})
    pg.evaluate("()=>{BWStore.pref().theme='bookshop-red'; BWStore.pref().titleMark='book'; BWStore.savePref(); BWApp.render();}")
    pg.click('[data-act="open"][data-layer="more"]'); pg.wait_for_timeout(500)
    pg.click('[data-act="titleMark"][data-val="cat"]'); pg.wait_for_timeout(300); print('mark pref', pg.evaluate('BWStore.pref().titleMark'))
    pg.locator('.sheet [data-act="close"].done').last.click(); pg.wait_for_timeout(300)
    pg.evaluate("()=>{const s=BWStore.get(); s.books=[{id:'a',title:'書A',price:300,ownerId:s.people[0].id,type:'buy'}]; BWStore.save(); BWApp.render();}")
    pg.click('[data-act="open"][data-layer="split"]'); pg.click('[data-act="share"]'); pg.wait_for_timeout(500)
    url=pg.evaluate('navigator.clipboard.readText()'); pg2=ctx.new_page(); pg2.goto(url); pg2.wait_for_timeout(600)
    pg2.locator('.share-sign').scroll_into_view_if_needed(); pg2.locator('.share-sign').screenshot(path=OUT+'h4_sign.png')
    print('errors', errs); b.close()
