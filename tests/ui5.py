import re, json
from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'
pt=open('parse.test.js',encoding='utf8').read()
shots=re.findall(r'const shot\d = `(.*?)`;', pt, re.S)
ck=re.search(r"const a=`(.*?)`;", open('ck.test.js',encoding='utf8').read(), re.S).group(1)
wt=re.search(r"const t=`(.*?)`;", open('wish.test.js',encoding='utf8').read(), re.S).group(1)
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion='reduce')
    ctx.grant_permissions(['clipboard-read','clipboard-write'], origin='http://127.0.0.1:8765')
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.add_init_script("document.addEventListener('securitypolicyviolation', e => console.error('CSP ' + e.violatedDirective))")
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    close=lambda: pg.locator('.sheet [data-act="close"].done').last.click()
    for n in ['阿凱','小芸']:
        pg.click('[data-act="addPerson"]'); pg.fill('[data-pf="name"]', n); close()
    pg.click('[data-act="open"][data-layer="paste"]')
    for t in shots: pg.fill('[data-act-input="cart"]', t); pg.wait_for_timeout(300); pg.click('[data-act="addParsed"]')
    close()
    owners=['我','阿凱','阿凱','小芸','小芸','我','阿凱','阿凱','小芸']
    ids=pg.eval_on_selector_all('[data-row]','e=>e.map(x=>x.getAttribute("data-row"))'); pid={x['name']:x['id'] for x in pg.evaluate('BWStore.get().people')}
    for bid,o in zip(ids,owners): pg.click('.assign [data-act="move"][data-book="%s"][data-to="%s"]'%(bid,pid[o]))
    # 優惠
    pg.click('[data-act="open"][data-layer="discount"]')
    pg.click('[data-act="ruleType"][data-kind="coupon"][data-val="fixed"]'); pg.fill('[data-bind="coupon.threshold"]','499'); pg.fill('[data-bind="coupon.value"]','50')
    pg.fill('[data-bind="pointsUsed"]','33')
    pg.click('[data-act="ruleType"][data-kind="full"][data-val="pct"]'); pg.fill('[data-bind="full.threshold"]','1000'); pg.fill('[data-bind="full.rate"]','9')
    # 模板
    pg.click('[data-act="favAdd"][data-kind="coupon"]'); pg.click('[data-act="favAdd"][data-kind="full"]'); pg.wait_for_timeout(100)
    print('favs:', pg.evaluate('JSON.stringify([BWStore.pref().favCoupons, BWStore.pref().favFull])'))
    pg.locator('.page-in').screenshot(path=OUT+'49_quick.png')
    # 對帳
    pg.click('.page [data-act="open"][data-layer="recon"]'); pg.fill('[data-act-input="ckPage"]', ck); pg.wait_for_timeout(150)
    pg.screenshot(path=OUT+'50_recon_ok.png'); print('recon ok:', pg.inner_text('.sheet .found'))
    pg.click('[data-act="ckSave"]'); pg.wait_for_timeout(100)
    # 不一致的情況：BW 滿額 170
    pg.click('.page [data-act="open"][data-layer="recon"]'); pg.fill('[data-act-input="ckPage"]', ck.replace('-173元','-170元').replace('1553元','1556元')); pg.wait_for_timeout(150)
    pg.screenshot(path=OUT+'51_recon_bad.png')
    pg.click('[data-act="ckApply"]'); pg.wait_for_timeout(100)
    print('after apply total:', pg.evaluate('BWCalc.compute(BWStore.get()).total'), pg.evaluate('BWStore.get().full.mode'))
    close(); pg.wait_for_timeout(100)
    # 套用模板（還原自動）
    pg.locator('[data-act="quick"][data-kind="full"][data-src="fav"]').first.click(); pg.wait_for_timeout(100)
    print('after template total:', pg.evaluate('BWCalc.compute(BWStore.get()).total'))
    pg.locator('.page-in').screenshot(path=OUT+'52_discount_top.png')
    pg.click('.page [data-act="close"]')
    pg.screenshot(path=OUT+'53_main.png')
    # 分享
    pg.click('[data-act="open"][data-layer="split"]'); pg.click('[data-act="share"]'); pg.wait_for_timeout(500)
    url=pg.evaluate('navigator.clipboard.readText()'); print('share url length:', len(url))
    pg2=ctx.new_page(); pg2.on('pageerror', lambda e: errs.append('p2 '+str(e)))
    pg2.goto(url); pg2.wait_for_timeout(600); pg2.screenshot(path=OUT+'54_shareview.png', full_page=True)
    print('leaveShare btn:', pg2.locator('[data-act="leaveShare"]').count())
    print('share view:', pg2.inner_text('#app')[:120].replace('\n',' | '))
    # 湊單：只留 3 本 → 未達滿額
    close()
    pg.evaluate("""()=>{const s=BWStore.get(); s.books=s.books.slice(0,3); BWStore.save(); BWApp.render();}""")
    pg.click('[data-act="tab"][data-val="wish"]'); pg.click('[data-act="open"][data-layer="wishPaste"]'); pg.fill('[data-act-input="wishPage"]', wt); pg.wait_for_timeout(100); pg.click('[data-act="wishAddParsed"]'); close()
    pg.click('[data-act="tab"][data-val="cart"]'); pg.wait_for_timeout(100)
    pg.click('.gap-btn'); pg.wait_for_timeout(200); pg.screenshot(path=OUT+'55_fill.png')
    print('fill:', pg.eval_on_selector_all('.fill-row','e=>e.map(x=>x.innerText.replace(/\\n/g," "))')[:3])
    close(); pg.wait_for_timeout(150)
    # 說明
    pg.click('[data-act="open"][data-layer="paste"]'); pg.click('.help-btn'); pg.wait_for_timeout(150)
    pg.locator('.sheet').last.screenshot(path=OUT+'56_help_iphone.png')
    pg.click('[data-act="helpOs"][data-val="android"]'); pg.wait_for_timeout(100); pg.locator('.sheet').last.screenshot(path=OUT+'57_help_android.png')
    pg.click('[data-act="helpOs"][data-val="web"]'); pg.wait_for_timeout(100); pg.locator('.sheet').last.screenshot(path=OUT+'58_help_web.png')
    close(); print('back to paste:', pg.locator('[data-act-input="cart"]').count()); close()
    # 點數倍送常用
    pg.click('[data-act="open"][data-layer="discount"]'); pg.wait_for_timeout(100)
    print('discount acts:', sorted(set(pg.eval_on_selector_all('.page [data-act]','e=>e.map(x=>x.getAttribute("data-act"))'))))
    print('errors', errs); b.close()
