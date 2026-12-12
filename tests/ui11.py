import re
from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'; errs=[]
pt=open('parse.test.js',encoding='utf8').read(); shots=re.findall(r'const shot\d = `(.*?)`;', pt, re.S)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'fonts' not in m.text else None)
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    print('html class:', pg.evaluate('document.documentElement.className'))
    close=lambda: (pg.locator('.sheet [data-act="close"].done').last.click(), pg.wait_for_timeout(260))
    pg.click('[data-act="addPerson"]'); print('enter class:', pg.evaluate('document.querySelector("#layer").lastElementChild.className'))
    pg.wait_for_timeout(120); pg.screenshot(path=OUT+'a0_sheet_mid.png'); pg.wait_for_timeout(400)
    pg.fill('[data-pf="name"]','阿凱'); pg.wait_for_timeout(500)
    pg.locator('.sheet').last.screenshot(path=OUT+'a1_avatar_strip.png')
    pg.locator('.kind-strip').evaluate('e=>e.scrollLeft=400'); pg.wait_for_timeout(200); pg.locator('.sheet').last.screenshot(path=OUT+'a2_avatar_strip_scrolled.png')
    pg.locator('.sheet [data-act="close"].done').last.click(); pg.wait_for_timeout(60)
    print('leaving class:', pg.evaluate('(document.querySelector("#layer").lastElementChild||{}).className'))
    pg.wait_for_timeout(250); print('after close layers:', pg.evaluate('document.querySelector("#layer").children.length'))
    pg.click('[data-act="open"][data-layer="paste"]'); pg.wait_for_timeout(400)
    for t in shots: pg.fill('[data-act-input="cart"]', t); pg.wait_for_timeout(200); pg.click('[data-act="addParsed"]'); pg.wait_for_timeout(100)
    close(); pg.wait_for_timeout(50)
    print('fresh rows:', pg.evaluate('document.querySelectorAll(".row-wrap.fresh").length'))
    pg.wait_for_timeout(150); pg.screenshot(path=OUT+'a3_drop.png')
    # assign first → swipe hint should trigger
    ids=pg.eval_on_selector_all('[data-row]','e=>e.map(x=>x.getAttribute("data-row"))'); pid={x['name']:x['id'] for x in pg.evaluate('BWStore.get().people')}
    pg.click('.assign [data-act="move"][data-book="%s"][data-to="%s"]'%(ids[0],pid['我'])); pg.wait_for_timeout(1250)
    pg.screenshot(path=OUT+'a4_swipehint.png'); print('hint saved:', pg.evaluate('BWStore.pref().swipeHint'), '| toast:', pg.inner_text('#toast'))
    # count animation
    pg.wait_for_timeout(1500)
    for i,o in enumerate(['阿凱','阿凱','我','我','阿凱','阿凱','我','我']): pg.click('.assign [data-act="move"][data-book="%s"][data-to="%s"]'%(ids[i+1],pid[o]))
    pg.wait_for_timeout(500)
    before=pg.inner_text('[data-count="total"]')
    pg.evaluate("()=>{const s=BWStore.get(); s.coupon={...s.coupon,enabled:true,type:'fixed',threshold:'499',value:'300'}; BWStore.save(); BWApp.render();}")
    pg.wait_for_timeout(150); mid=pg.inner_text('[data-count="total"]'); pg.wait_for_timeout(500); after=pg.inner_text('[data-count="total"]')
    print('count:', before, '->', mid, '->', after)
    # threshold pop: discount page, coupon threshold from 9999 to 499
    pg.evaluate("()=>{const s=BWStore.get(); s.coupon.threshold='9999'; BWStore.save(); BWApp.render();}")
    pg.click('[data-act="open"][data-layer="discount"]'); pg.wait_for_timeout(400)
    pg.fill('[data-bind="coupon.threshold"]','499'); pg.wait_for_timeout(80)
    print('pop:', pg.evaluate('document.querySelectorAll(".m-pop").length'))
    pg.click('.page [data-act="close"]'); pg.wait_for_timeout(300)
    # delete collapse
    row=pg.query_selector('.row:not(.unassigned)'); bb=row.bounding_box(); y=bb['y']+bb['height']/2
    pg.mouse.move(bb['x']+bb['width']-30,y); pg.mouse.down(); pg.mouse.move(bb['x']+40,y,steps=8); pg.mouse.up(); pg.wait_for_timeout(300)
    n0=pg.evaluate('BWStore.get().books.length')
    d=pg.locator('[data-act="delRow"]')
    print('del btn visible?', d.count())
    pg.evaluate("()=>{const b=document.querySelector('[data-act=delRow]'); b.click();}"); pg.wait_for_timeout(80)
    print('gone class:', pg.evaluate('document.querySelectorAll(".row-wrap.gone").length'), 'books now', pg.evaluate('BWStore.get().books.length'), 'was', n0)
    pg.wait_for_timeout(300); print('rows after:', pg.evaluate('document.querySelectorAll(".row-wrap").length'))
    pg.click('#toast [data-act="undoDel"]'); pg.wait_for_timeout(30); print('undo fresh:', pg.evaluate('document.querySelectorAll(".row-wrap.fresh").length'), pg.evaluate('BWStore.get().books.length'))
    print('errors', errs); b.close()
