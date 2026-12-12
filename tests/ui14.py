import re
from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'; errs=[]
wt=re.search(r"const t=`(.*?)`;", open('wish.test.js',encoding='utf8').read(), re.S).group(1)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion='reduce')
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'fonts' not in m.text else None)
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    close=lambda: pg.locator('.sheet [data-act="close"].done').last.click()
    pg.click('[data-act="tab"][data-val="wish"]'); pg.click('[data-act="open"][data-layer="wishPaste"]'); pg.fill('[data-act-input="wishPage"]', wt); pg.wait_for_timeout(150); pg.click('[data-act="wishAddParsed"]'); close(); pg.wait_for_timeout(200)
    n0=pg.evaluate('BWStore.wish().length')
    row=pg.query_selector('.wish-row'); bb=row.bounding_box(); y=bb['y']+bb['height']/2
    pg.mouse.move(bb['x']+60,y); pg.mouse.down(); pg.mouse.move(bb['x']+260,y,steps=10); pg.mouse.up(); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT+'d0_wish_swipe.png')
    pg.click('.row-wrap .row-back.left [data-act="wishDelRow"]'); pg.wait_for_timeout(200)
    n1=pg.evaluate('BWStore.wish().length')
    pg.click('#toast [data-act="undoWishDel"]'); pg.wait_for_timeout(200)
    n2=pg.evaluate('BWStore.wish().length')
    print('wish counts', n0, n1, n2)
    print('errors', errs); b.close()
