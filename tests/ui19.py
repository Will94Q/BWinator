# 注音輸入（選字中）不可被畫面重畫打斷
from playwright.sync_api import sync_playwright
import sys
URL=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8765/'
errs=[]
def ime(pg,cdp,sel,steps,final):
    pg.click(sel); pg.wait_for_timeout(150)
    for t in steps:
        cdp.send('Input.imeSetComposition',{'text':t,'selectionStart':len(t),'selectionEnd':len(t)}); pg.wait_for_timeout(120)
    mid=pg.evaluate("s=>{const e=document.querySelector(s); return [e?e.value:null, document.activeElement===e]}", sel)
    cdp.send('Input.insertText',{'text':final}); pg.wait_for_timeout(300)
    end=pg.evaluate("s=>{const e=document.querySelector(s); return [e?e.value:null, !!(e&&document.activeElement===e)]}", sel)
    return mid,end
with sync_playwright() as p:
    b=p.chromium.launch(); ctx=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    pg=ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(URL); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    pg.evaluate("""()=>{const w=BWStore.wish(); [['書店少女',300],['魔女之旅',250],['Spy Family',120],['書蟲日記',200],['葬送的芙莉蓮',140],['藥師少女',220]].forEach((x,i)=>w.push({id:'w'+i,title:x[0],orig:x[1],added:Date.now()})); BWStore.saveWish(); BWApp.render();}""")
    pg.click('[data-act="tab"][data-val="wish"]'); pg.wait_for_timeout(500)
    cdp=ctx.new_cdp_session(pg)
    mid,end=ime(pg,cdp,'[data-wf="q"]',['ㄕ','ㄕㄨ'],'書')
    rows=pg.evaluate("document.querySelectorAll('.list > .row-wrap').length")
    print('search mid',mid,'end',end,'rows',rows)
    ok1 = mid==['ㄕㄨ',True] and end[0]=='書' and rows==2
    # 再打第二個字
    mid2,end2=ime(pg,cdp,'[data-wf="q"]',['ㄉ','ㄉㄧ'],'店')
    rows2=pg.evaluate("document.querySelectorAll('.list > .row-wrap').length")
    print('search2 mid',mid2,'end',end2,'rows',rows2); ok1 = ok1 and end2[0]=='書店' and rows2==1
    # 英文仍即時
    pg.fill('[data-wf="q"]',''); pg.wait_for_timeout(200); pg.type('[data-wf="q"]','spy',delay=40); pg.wait_for_timeout(200)
    rows3=pg.evaluate("document.querySelectorAll('.list > .row-wrap').length"); print('english rows',rows3); ok1=ok1 and rows3==1
    # 成員名字（視窗內）
    pg.click('[data-act="tab"][data-val="cart"]'); pg.wait_for_timeout(400)
    pg.evaluate("()=>{const s=BWStore.get(); BWApp.render();}")
    pid=pg.evaluate('BWStore.get().people[0].id'); pg.click('[data-act="view"][data-id="%s"]'%pid); pg.wait_for_timeout(400)
    opened=pg.evaluate("()=>{const b=document.querySelector('[data-layer=\"avatar\"]'); if(b){b.click(); return true} return false}")
    pg.wait_for_timeout(500)
    ok2=True
    if opened and pg.query_selector('[data-pf="name"]'):
        pg.fill('[data-pf="name"]',''); pg.wait_for_timeout(100)
        m3,e3=ime(pg,cdp,'[data-pf="name"]',['ㄒ','ㄒㄧㄠ'],'小')
        print('name mid',m3,'end',e3, 'saved', pg.evaluate('BWStore.get().people[0].name')); ok2 = m3[0]=='ㄒㄧㄠ' and e3[0]=='小'
    else: print('person layer not found (skip)')
    print('RESULT', 'PASS' if ok1 and ok2 else 'FAIL', 'errors', errs); b.close()
