"""從 ChatGPT 色票 palettes.json 產生 app 的 css/themes.css（含衍生色）"""
import json, sys
SRC = sys.argv[1]; OUT = sys.argv[2]
P = json.load(open(SRC, encoding='utf8'))['palettes']

def rgb(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))
def hx(c): return '#%02X%02X%02X' % tuple(max(0, min(255, round(v))) for v in c)
def mix(a, b, t):  # t = b 的比例
    a, b = rgb(a), rgb(b); return hx([a[i] * (1 - t) + b[i] * t for i in range(3)])

order = ['bookshop-red', 'bookshop-green', 'playful-blue', 'playful-coral', 'quiet-sage', 'quiet-blue']
P.sort(key=lambda p: order.index(p['id']))
out = ['/* 由 tests/gen_themes.py 從 palettes.json 產生；改色請改來源再重產 */']
meta = {}
for p in P:
    t = p['tokens']
    bg, sf, tx = t['background'], t['surface'], t['text']
    v = {
        'bg': bg, 'card': sf, 'field': mix(sf, bg, .45),
        'ink': tx, 'dark': tx, 'muted': t['textMuted'],
        'line': mix(t['border'], sf, .45), 'line2': t['border'], 'line-i': t['borderInteractive'],
        'soft': mix(bg, t['border'], .38), 'soft2': mix(bg, t['border'], .18),
        'accent': t['primary'], 'accent-d': t['primaryHover'], 'accent-l': t['primarySoft'],
        'accent-b': mix(t['primary'], sf, .5), 'on-accent': t['onPrimary'],
        'yellow': t['accent'], 'yellow-l': t['accentSoft'], 'yellow-b': mix(t['accent'], t['accentSoft'], .45),
        'yellow-d': mix(t['accent'], tx, .35), 'on-yellow': t['onAccent'],
        'green': t['success'], 'green-d': mix(t['success'], tx, .3), 'green-l': t['successSoft'], 'green-l2': mix(t['successSoft'], sf, .5),
        'warn-t': t['warning'], 'warn-l': t['warningSoft'],
        'danger': t['danger'], 'danger-l': t['dangerSoft'], 'danger-l2': mix(t['dangerSoft'], sf, .5),
        'focus': t['focus'],
        'dark2': mix(tx, bg, .16), 'dark3': mix(tx, bg, .1), 'on-dark-m': mix(bg, tx, .22),
        'ink-rgb': ','.join(str(x) for x in rgb(tx)), 'accent-rgb': ','.join(str(x) for x in rgb(t['primary'])),
    }
    sel = ':root,[data-theme="%s"]' % p['id'] if p['id'] == 'bookshop-red' else '[data-theme="%s"]' % p['id']
    out.append(sel + '{' + ';'.join('--%s:%s' % kv for kv in v.items()) + '}')
    meta[p['id']] = {'name': p['name'], 'style': p['style'], 'bg': bg, 'primary': t['primary'], 'accent': t['accent'], 'text': tx}
open(OUT, 'w', encoding='utf8').write('\n'.join(out) + '\n')
print(json.dumps(meta, ensure_ascii=False, indent=0))
