import re
from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'; errs=[]
pt=open('parse.test.js',encoding='utf8').read(); shots=re.findall(r'const shot\d = `(.*?)`;', pt, re.S)
wt=re.search(r"const t=`(.*?)`;", open('wish.test.js',encoding='utf8').read(), re.S).group(1)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'fonts' not in m.text else None)
    pg.on('response', lambda r: errs.append('404 '+r.url) if r.status==404 else None)
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    pg.evaluate("()=>{BWStore.pref().swipeHint=1; BWStore.savePref();}")
    def close(): pg.locator('.sheet [data-act="close"].done').last.click(); pg.wait_for_timeout(300)
    fx=lambda: pg.evaluate('[...document.querySelectorAll("#fx > *")].map(e=>e.className)')
    pg.click('[data-act="addPerson"]'); pg.wait_for_timeout(500); pg.fill('[data-pf="name"]','阿凱'); close()
    pg.click('[data-act="open"][data-layer="paste"]'); pg.wait_for_timeout(500)
    pg.fill('[data-act-input="cart"]', shots[0]); pg.wait_for_timeout(200); pg.click('[data-act="addParsed"]'); pg.wait_for_timeout(500)
    print('memo:', fx()); pg.screenshot(path=OUT+'e1_memo.png')
    for t in shots[1:]: pg.fill('[data-act-input="cart"]', t); pg.wait_for_timeout(150); pg.click('[data-act="addParsed"]'); pg.wait_for_timeout(100)
    close(); pg.wait_for_timeout(350); print('fresh:', pg.evaluate('document.querySelectorAll(".row-wrap.fresh").length'), fx()); pg.screenshot(path=OUT+'e2_drop.png')
    pg.wait_for_timeout(2500)
    ids=pg.eval_on_selector_all('[data-row]','e=>e.map(x=>x.getAttribute("data-row"))'); pid={x['name']:x['id'] for x in pg.evaluate('BWStore.get().people')}
    for i,bid in enumerate(ids[:-1]): pg.click('.assign [data-act="move"][data-book="%s"][data-to="%s"]'%(bid,pid['我' if i%2 else '阿凱']))
    pg.wait_for_timeout(300); pg.click('.assign [data-act="move"][data-book="%s"][data-to="%s"]'%(ids[-1],pid['我'])); pg.wait_for_timeout(700)
    print('receipt:', fx()); pg.screenshot(path=OUT+'e3_receipt.png'); pg.wait_for_timeout(2600)
    # favAdd ticket
    pg.click('[data-act="open"][data-layer="discount"]'); pg.wait_for_timeout(500)
    pg.click('[data-act="ruleType"][data-kind="coupon"][data-val="fixed"]'); pg.fill('[data-bind="coupon.threshold"]','9999'); pg.fill('[data-bind="coupon.value"]','50'); pg.wait_for_timeout(100)
    pg.click('#cFav [data-act="favAdd"]'); pg.wait_for_timeout(900); print('ticket:', fx()); pg.screenshot(path=OUT+'e4_ticket.png')
    pg.click('.page [data-act="close"]'); pg.wait_for_timeout(2500)
    # speech: lower total threshold such that adding a wish book meets it
    sub=pg.evaluate('BWCalc.compute(BWStore.get()).subtotal')
    pg.evaluate("t=>{const s=BWStore.get(); s.coupon.threshold=String(t); BWStore.save(); BWApp.render();}", sub+50)
    pg.click('[data-act="tab"][data-val="wish"]'); pg.click('[data-act="open"][data-layer="wishPaste"]'); pg.wait_for_timeout(400); pg.fill('[data-act-input="wishPage"]', wt); pg.wait_for_timeout(150); pg.click('[data-act="wishAddParsed"]'); close()
    pg.click('[data-act="tab"][data-val="cart"]'); pg.wait_for_timeout(400)
    pg.click('.gap-btn'); pg.wait_for_timeout(500)
    pg.locator('[data-act="fillAdd"]').first.click(); pg.wait_for_timeout(400)
    print('queued:', pg.evaluate('BWApp.ui.fxQueue.length'))
    close(); pg.wait_for_timeout(700); print('speech:', fx()); pg.screenshot(path=OUT+'e5_speech.png'); pg.wait_for_timeout(2600)
    # bookmark
    pg.click('[data-act="open"][data-layer="more"]'); pg.wait_for_timeout(400); pg.click('[data-act="startSave"]'); pg.click('[data-act="doSave"]'); pg.wait_for_timeout(700)
    print('bookmark:', fx()); pg.screenshot(path=OUT+'e6_bookmark.png'); close(); pg.wait_for_timeout(2600)
    # delete flyout + undo
    row=pg.query_selector('.row:not(.unassigned)'); bb=row.bounding_box(); y=bb['y']+bb['height']/2
    pg.mouse.move(bb['x']+60,y); pg.mouse.down(); pg.mouse.move(bb['x']+260,y,steps=8); pg.mouse.up(); pg.wait_for_timeout(300)
    n0=pg.evaluate('BWStore.get().books.length'); pg.click('.row-back.left [data-act="delRow"]'); pg.wait_for_timeout(150); pg.screenshot(path=OUT+'e7_fly.png')
    pg.wait_for_timeout(500); n1=pg.evaluate('BWStore.get().books.length'); pg.click('#toast [data-act="undoDel"]'); pg.wait_for_timeout(50)
    print('del', n0, n1, pg.evaluate('BWStore.get().books.length'), 'back:', pg.evaluate('document.querySelectorAll(".fresh-back").length'))
    print('errors', errs); b.close()
