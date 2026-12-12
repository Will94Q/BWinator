from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'; errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion='reduce')
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    close=lambda: pg.locator('.sheet [data-act="close"].done').last.click()
    pg.click('[data-act="open"][data-layer="discount"]'); pg.click('[data-act="addMult"]'); pg.wait_for_timeout(150)
    for i in pg.locator('.sheet input').all()[:3]: pass
    print([ (x.get_attribute('data-mf') or x.get_attribute('data-bind')) for x in pg.locator('.sheet input').all()])
    pg.locator('.sheet input[data-mf="name"]').fill('角川 3 倍'); pg.locator('.sheet input[data-mf="publisher"]').fill('角川')
    pg.locator('.sheet input[data-mf="mult"]').fill('3')
    pg.click('[data-act="favMultAdd"]'); pg.wait_for_timeout(100); print('fav mults', pg.evaluate('JSON.stringify(BWStore.pref().favMults)'))
    close(); pg.wait_for_timeout(100); pg.click('.page [data-act="close"]'); pg.wait_for_timeout(100)
    # 刪掉這組活動，再用常用加回
    pg.evaluate("()=>{const s=BWStore.get(); s.mults=[]; BWStore.save(); BWApp.render();}"); pg.wait_for_timeout(100)
    pg.click('[data-act="open"][data-layer="discount"]'); pg.wait_for_timeout(100)
    pg.click('[data-act="favMultUse"]'); pg.wait_for_timeout(100); print('mults after use', pg.evaluate('BWStore.get().mults.length'))
    pg.locator('[data-act="favMultUse"]').first.scroll_into_view_if_needed(); pg.screenshot(path=OUT+'59_multfav.png')
    print('errors', errs); b.close()
