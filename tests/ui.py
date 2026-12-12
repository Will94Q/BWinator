import sys, json, re
from playwright.sync_api import sync_playwright
OUT = '/tmp/bw-shots/'
import os; os.makedirs(OUT, exist_ok=True)
pt = open('/home/claude/tests/parse.test.js', encoding='utf8').read()
shots = re.findall(r'const shot\d = `(.*?)`;', pt, re.S)
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True, reduced_motion='reduce',
                        user_agent='Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1')
    pg = ctx.new_page()
    pg.on('console', lambda m: errors.append('console.' + m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
    pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
    pg.add_init_script("document.addEventListener('securitypolicyviolation', e => console.error('CSP violation: ' + e.violatedDirective + ' ' + e.blockedURI));")
    pg.goto('http://127.0.0.1:8765/', wait_until='domcontentloaded')
    pg.wait_for_timeout(800)
    pg.screenshot(path=OUT + '01_empty.png')
    # 新增兩位成員
    for name in ['阿凱', '小芸']:
        pg.click('[data-act="addPerson"]')
        pg.fill('[data-pf="name"]', name)
        if name == '小芸':
            pg.click('[data-act="pickKind"][data-val="rabbit"]')
            pg.click('[data-act="pickColor"][data-val="#9CCFB4"]')
        pg.locator('.sheet [data-act="close"].done').last.click()
    # 貼上三張
    pg.click('[data-act="open"][data-layer="paste"]')
    for i, t in enumerate(shots):
        pg.fill('[data-act-input="cart"]', t)
        pg.wait_for_timeout(400)
        if i == 2: pg.screenshot(path=OUT + '02_paste.png')
        pg.click('[data-act="addParsed"]')
        pg.wait_for_timeout(200)
    pg.locator('.sheet [data-act="close"].done').last.click()
    pg.screenshot(path=OUT + '03_unassigned.png')
    # 指派：照設計稿的分法
    owners = ['我', '阿凱', '阿凱', '小芸', '小芸', '我', '阿凱', '阿凱', '小芸']
    ids = pg.eval_on_selector_all('[data-row]', 'els => els.map(e => e.getAttribute("data-row"))')
    people = pg.evaluate('BWStore.get().people')
    pid = {x['name']: x['id'] for x in people}
    for bid, o in zip(ids, owners):
        pg.click('.assign [data-act="move"][data-book="%s"][data-to="%s"]' % (bid, pid[o]))
        pg.wait_for_timeout(60)
    pg.screenshot(path=OUT + '04_assigned.png', full_page=True)
    # 優惠設定
    pg.click('[data-act="open"][data-layer="discount"]')
    pg.click('[data-act="ruleType"][data-kind="coupon"][data-val="fixed"]')
    pg.fill('[data-bind="coupon.threshold"]', '499'); pg.fill('[data-bind="coupon.value"]', '50')
    pg.fill('[data-bind="pointsUsed"]', '33')
    pg.click('[data-act="ruleType"][data-kind="full"][data-val="pct"]')
    pg.fill('[data-bind="full.threshold"]', '1000'); pg.fill('[data-bind="full.rate"]', '9')
    pg.wait_for_timeout(200)
    pg.screenshot(path=OUT + '05_discount.png', full_page=False)
    total = pg.evaluate('BWCalc.compute(BWStore.get()).total')
    pts = pg.evaluate('BWCalc.compute(BWStore.get()).pointsEarned')
    pg.click('.page [data-act="close"]')
    pg.wait_for_timeout(200)
    pg.screenshot(path=OUT + '06_main_done.png')
    # 分帳
    pg.click('[data-act="open"][data-layer="split"]')
    pg.wait_for_timeout(200)
    pg.screenshot(path=OUT + '07_split.png')
    split = pg.evaluate('BWCalc.compute(BWStore.get()).people.map(x => [x.due, x.pay, x.netCost])')
    pg.locator('.sheet [data-act="close"].done').last.click()
    # 個人頁
    pg.click('.switcher [data-act="view"][data-id="%s"]' % pid['阿凱'])
    pg.wait_for_timeout(200)
    pg.screenshot(path=OUT + '08_person.png', full_page=True)
    # 書本詳細＋貼書籍頁
    pg.click('[data-act="detail"][data-book="%s"]' % ids[2])
    pg.click('[data-act="origMode"][data-val="paste"]')
    page_txt = re.search(r'const page = `(.*?)`;', pt, re.S).group(1)
    pg.fill('[data-act-input="bookPage"]', page_txt)
    pg.wait_for_timeout(200)
    pg.screenshot(path=OUT + '09_book.png')
    pg.locator('.sheet [data-act="close"].done').last.click()
    # 左滑
    pg.click('.pill[data-id="all"]')
    row = pg.query_selector('[data-row="%s"]' % ids[1])
    bb = row.bounding_box()
    pg.mouse.move(bb['x'] + 250, bb['y'] + bb['height'] / 2); pg.mouse.down()
    for dx in range(0, 160, 20): pg.mouse.move(bb['x'] + 250 - dx, bb['y'] + bb['height'] / 2)
    pg.mouse.up(); pg.wait_for_timeout(300)
    pg.screenshot(path=OUT + '10_swipe.png')
    # 暫存
    pg.click('[data-act="open"][data-layer="more"]')
    pg.click('[data-act="startSave"]'); pg.click('[data-act="doSave"]')
    pg.click('[data-act="open"][data-layer="saved"]'); pg.wait_for_timeout(200)
    pg.screenshot(path=OUT + '11_saved.png')
    pg.locator('.sheet [data-act="close"].done').last.click(); pg.locator('.sheet [data-act="close"].done').last.click()
    # 桌機寬度
    pg.set_viewport_size({'width': 1280, 'height': 900}); pg.wait_for_timeout(200)
    pg.screenshot(path=OUT + '12_desktop.png')
    print(json.dumps({'total': total, 'pts': pts, 'split': split, 'errors': errors}, ensure_ascii=False, indent=1))
    b.close()
