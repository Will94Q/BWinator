from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,accept_downloads=True)
    pg=ctx.new_page(); errs=[]
    pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
    pg.add_init_script("document.addEventListener('securitypolicyviolation', e => console.error('CSP ' + e.violatedDirective))")
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    # 手動新增：輸入價格按 Enter 連續新增
    pg.click('[data-act="addBook"]'); pg.wait_for_timeout(150)
    pg.keyboard.type('120'); pg.keyboard.press('Enter'); pg.wait_for_timeout(100)
    pg.keyboard.type('80'); pg.wait_for_timeout(100)
    pg.locator('.sheet [data-act="close"].done').last.click()
    print('books', pg.evaluate('BWStore.get().books.map(b=>b.price)'))
    # 用折數推原價
    pg.click('[data-act="detail"]')
    pg.click('[data-act="origMode"][data-val="rate"]'); pg.fill('[data-bf="orig.rate"]','82'); pg.wait_for_timeout(100)
    print('note', pg.inner_text('#origNote'))
    pg.locator('.sheet [data-act="close"].done').last.click()
    # Excel
    pg.click('[data-act="open"][data-layer="more"]')
    with pg.expect_download() as d: pg.click('[data-act="excel"]')
    path=d.value.path(); print('download', d.value.suggested_filename)
    import openpyxl,shutil; shutil.copy(path,'/tmp/dl.xlsx'); wb=openpyxl.load_workbook('/tmp/dl.xlsx'); print([ws.title for ws in wb], [[c.value for c in r] for r in wb['分帳'].iter_rows()][:3])
    print('errors', errs)
    b.close()
