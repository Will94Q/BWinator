import re
from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'
wt=re.search(r"const t=`(.*?)`;", open('wish.test.js',encoding='utf8').read(), re.S).group(1)
errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion='reduce')
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.add_init_script("document.addEventListener('securitypolicyviolation', e => console.error('CSP ' + e.violatedDirective))")
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    close=lambda: pg.locator('.sheet [data-act="close"].done').last.click()
    pg.click('[data-act="tab"][data-val="wish"]')
    pg.click('[data-act="open"][data-layer="wishPaste"]'); pg.fill('[data-act-input="wishPage"]', wt); pg.wait_for_timeout(100); pg.click('[data-act="wishAddParsed"]'); close()
    print('series all blank:', pg.evaluate('BWStore.wish().map(w=>w.series)'))
    # 用書名猜 for 去家庭
    pg.click('.wish-row:has-text("去家庭") [data-act="wishEdit"]'); pg.click('[data-act="guessSeries"]'); close()
    pg.click('[data-act="wfOpen"]'); pg.click('[data-act="wfSeries"][data-val="__any"]'); pg.wait_for_timeout(100)
    print('系列作品:', pg.eval_on_selector_all('.wish-row .ttl','e=>e.map(x=>x.textContent)'))
    pg.click('[data-act="wfSeries"][data-val="__none"]'); pg.wait_for_timeout(100)
    print('非系列:', pg.eval_on_selector_all('.wish-row .ttl','e=>e.map(x=>x.textContent)'))
    pg.screenshot(path=OUT+'40_series_filter.png')
    pg.click('[data-act="wfClear"]')
    # 三組試算存檔
    titles=pg.eval_on_selector_all('.wish-row .ttl','e=>e.map(x=>x.textContent)')
    for picks in [[0,1],[0,1,2],[3]]:
        pg.evaluate('BWApp.ui.wsel={}')
        for i in picks: pg.click('.list > .row-wrap:nth-child(%d) [data-act="wishToggle"]'%(i+1))
        pg.click('[data-act="open"][data-layer="trial"]'); pg.click('[data-act="trialSave"]'); close()
    pg.click('[data-act="open"][data-layer="more"]'); pg.click('[data-act="open"][data-layer="saved"]'); pg.wait_for_timeout(150)
    pg.click('[data-act="savedSort"][data-val="real"]'); pg.wait_for_timeout(100)
    pg.screenshot(path=OUT+'41_saved.png')
    print(pg.eval_on_selector_all('.saved-card','e=>e.map(x=>x.innerText.replace(/\\n/g," | "))'))
    print('errors', errs); b.close()
