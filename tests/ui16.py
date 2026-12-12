import re
from playwright.sync_api import sync_playwright
OUT='/tmp/bw-shots/'; errs=[]
pt=open('parse.test.js',encoding='utf8').read(); shots=re.findall(r'const shot\d = `(.*?)`;', pt, re.S)
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True)
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type=='error' and 'fonts' not in m.text else None)
    pg.goto('http://127.0.0.1:8765/'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    pg.evaluate("()=>{BWStore.pref().swipeHint=1; BWStore.savePref(); const s=BWStore.get(); s.people.push({id:'k',name:'阿凱',avatar:'bear',color:'#F4C14E'}); s.books=[{id:'a',title:'書A',price:300,ownerId:s.people[0].id,type:'buy'},{id:'b',title:'書B',price:200,ownerId:'k',type:'buy'}]; BWStore.save(); BWApp.render();}")
    pg.wait_for_timeout(400)
    pg.click('#result .go'); 
    print('calm:', pg.evaluate('document.querySelector("#layer").lastElementChild.className'))
    for t in [700, 1000, 1500]:
        pg.wait_for_timeout(t-(0 if t==700 else [700,1000][[1000,1500].index(t)]))
        info=pg.evaluate('(()=>{const b=document.querySelector(".fx-peek"), s=document.querySelector(".layer:last-child .sheet"); if(!b) return null; const r=b.getBoundingClientRect(), q=s.getBoundingClientRect(); return [Math.round(r.bottom), Math.round(q.top)]})()')
        print(t, 'peek bottom vs sheet top', info); pg.screenshot(path=OUT+'f_peek_%d.png'%t)
    print('errors', errs); b.close()
