from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    pg=ctx.new_page(); logs=[]
    pg.on('console', lambda m: logs.append(m.text))
    pg.goto('http://127.0.0.1:8765/')
    pg.evaluate("""()=>{const s=BWStore.get(); s.people.push({id:'k',name:'阿凱',avatar:'bear',color:'#F4C14E'}); s.books=[{id:'b1',title:'測試書',ownerId:s.people[0].id,price:100,type:'buy',qty:1,orig:{mode:'direct'},couponEligible:true}]; BWStore.save(); BWApp.render();}""")
    pg.evaluate("""()=>{['pointerdown','pointermove','pointerup','click'].forEach(t=>document.addEventListener(t,e=>console.log(t, e.clientX|0, e.target.className),true))}""")
    bb=pg.query_selector('[data-row="b1"]').bounding_box(); y=bb['y']+bb['height']/2
    pg.mouse.move(bb['x']+250,y); pg.mouse.down()
    for dx in range(0,180,20): pg.mouse.move(bb['x']+250-dx,y)
    pg.mouse.up(); pg.wait_for_timeout(300)
    print(pg.eval_on_selector('[data-row="b1"]','e=>e.style.transform'))
    print(logs[:6], logs[-4:])
    b.close()
