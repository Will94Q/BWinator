import re
from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'
pt=open('parse.test.js',encoding='utf8').read()
shots=re.findall(r'const shot\d = `(.*?)`;', pt, re.S)
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion='reduce')
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.on('requestfailed', lambda r: errs.append('FAIL '+r.url))
    pg.add_init_script("document.addEventListener('securitypolicyviolation', e => console.error('CSP ' + e.violatedDirective))")
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    close=lambda: pg.locator('.sheet [data-act="close"].done').last.click()
    for n in ['阿凱','小芸']:
        pg.click('[data-act="addPerson"]'); pg.fill('[data-pf="name"]', n); close()
    pg.click('[data-act="open"][data-layer="paste"]')
    for t in shots: pg.fill('[data-act-input="cart"]', t); pg.wait_for_timeout(200); pg.click('[data-act="addParsed"]')
    close()
    owners=['我','阿凱','阿凱','小芸','小芸','我','阿凱','阿凱','小芸']
    ids=pg.eval_on_selector_all('[data-row]','e=>e.map(x=>x.getAttribute("data-row"))'); pid={x['name']:x['id'] for x in pg.evaluate('BWStore.get().people')}
    for bid,o in zip(ids[:7],owners): pg.click('.assign [data-act="move"][data-book="%s"][data-to="%s"]'%(bid,pid[o]))
    pg.evaluate("()=>{const s=BWStore.get(); s.coupon={...s.coupon,enabled:true,type:'fixed',threshold:'499',value:'50'}; BWStore.save(); BWApp.render();}")
    print('avatars:', pg.evaluate('BWStore.get().people.map(p=>p.avatar+"/"+p.color)'))
    for th in ['bookshop-red','bookshop-green','playful-blue','playful-coral','quiet-sage','quiet-blue']:
        pg.evaluate("t=>{BWStore.pref().theme=t; BWStore.savePref(); BWApp.render();}", th); pg.evaluate('window.scrollTo(0,0)'); pg.wait_for_timeout(2600)
        pg.screenshot(path=OUT+'70_main_%s.png'%th)
    pg.evaluate("t=>{BWStore.pref().theme=t; BWStore.savePref(); BWApp.render();}", 'bookshop-red'); pg.wait_for_timeout(200)
    pg.click('[data-act="open"][data-layer="more"]'); pg.wait_for_timeout(200)
    pg.locator('.theme-grid').scroll_into_view_if_needed(); pg.screenshot(path=OUT+'71_more.png')
    pg.click('[data-act="theme"][data-val="playful-blue"]'); pg.wait_for_timeout(300)
    print('theme now', pg.evaluate('document.documentElement.dataset.theme'), pg.evaluate('BWStore.pref().theme'))
    pg.screenshot(path=OUT+'72_more_playful.png'); close()
    pg.click('[data-act="open"][data-layer="discount"]'); pg.wait_for_timeout(200); pg.screenshot(path=OUT+'73_discount_playful.png')
    print('errors', errs); b.close()
