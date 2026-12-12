from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'; errs=[]
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,reduced_motion='reduce')
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'fonts' not in m.text else None)
    pg.add_init_script("document.addEventListener('securitypolicyviolation', e => console.error('CSP ' + e.violatedDirective))")
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT+'c0_empty_gap.png')
    pg.click('.who .ring, .switcher [data-act="view"]') if False else None
    pg.click('[data-act="addPerson"]'); pg.wait_for_timeout(200)
    pg.set_input_files('input[data-act-file="photo"]', '/tmp/face.jpg'); pg.wait_for_timeout(500)
    print('photo stored:', pg.evaluate('Object.keys(JSON.parse(localStorage.getItem("bw.photos.v1")||"{}")).length'), 'len', pg.evaluate('(Object.values(JSON.parse(localStorage.getItem("bw.photos.v1")||"{}"))[0]||"").length'))
    pg.locator('.sheet').last.screenshot(path=OUT+'c1_photo_sheet.png')
    pg.locator('.sheet [data-act="close"].done').last.click(); pg.wait_for_timeout(200)
    pg.screenshot(path=OUT+'c2_photo_main.png')
    print('textarea font:', pg.evaluate("(()=>{document.querySelector('[data-act=\"open\"][data-layer=\"paste\"]').click(); return getComputedStyle(document.querySelector('textarea.paste')).fontSize})()"))
    print('errors', errs); b.close()
