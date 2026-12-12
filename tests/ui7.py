from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'; errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion='reduce')
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    pg.click('[data-act="open"][data-layer="discount"]')
    pg.click('[data-act="ruleType"][data-kind="coupon"][data-val="fixed"]')
    print('before typing:', pg.locator('#cFav [data-act="favAdd"]').count())
    pg.locator('[data-bind="coupon.threshold"]').press_sequentially('499'); pg.locator('[data-bind="coupon.value"]').press_sequentially('50')
    print('after typing:', pg.locator('#cFav').inner_text(), '| focus kept:', pg.evaluate('document.activeElement.getAttribute("data-bind")'))
    pg.locator('#cFav').scroll_into_view_if_needed(); pg.screenshot(path=OUT+'60_favsave.png')
    pg.click('#cFav [data-act="favAdd"]'); pg.wait_for_timeout(100)
    print('after save:', pg.locator('#cFav').inner_text(), '| chips:', pg.locator('#qcCoupon').inner_text())
    pg.locator('[data-bind="coupon.value"]').fill('500')
    print('changed to 500:', pg.locator('#cFav').inner_text(), '| fav chip on:', pg.locator('#qcCoupon .chip.on').count())
    # 滿額
    pg.click('[data-act="ruleType"][data-kind="full"][data-val="pct"]')
    pg.locator('[data-bind="full.threshold"]').press_sequentially('1000'); pg.locator('[data-bind="full.rate"]').press_sequentially('9')
    print('full:', pg.locator('#fFav').inner_text())
    # 倍送
    pg.click('[data-act="addMult"]'); pg.wait_for_timeout(100)
    print('mult before:', repr(pg.locator('#mFav').inner_text()))
    pg.locator('.sheet input[data-mf="mult"]').press_sequentially('3')
    print('mult after:', pg.locator('#mFav').inner_text())
    pg.click('#mFav [data-act="favMultAdd"]'); pg.wait_for_timeout(100); print('mult saved:', pg.locator('#mFav').inner_text())
    print('errors', errs); b.close()
