"""Generate src/lucid-dark.css: a dark-glass counterpart for every colour rule in styles.css and lucid.css.
Rules already written for dark surfaces (landing, presentation, public board) are skipped."""
import re, sys, colorsys

SRC = ['src/styles.css', 'src/lucid.css']
OUT = 'src/lucid-dark.css'
SKIP = re.compile(r'presentation-mode|public-board|\.l-|lucid-landing|landing|tagline|backdrop|login-page|wheel|:root|html|body|#root|\.app-nav')
COLOR = re.compile(r'#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b')
PROPS = ('color', 'background', 'background-color', 'background-image', 'border', 'border-color',
         'border-top', 'border-bottom', 'border-left', 'border-right', 'border-bottom-color', 'border-top-color', 'outline', 'fill', 'stroke')

def parse(c):
    c = c.strip().lower()
    if c == 'white': return (255, 255, 255, 1)
    if c == 'black': return (0, 0, 0, 1)
    if c.startswith('#'):
        h = c[1:]
        if len(h) in (3, 4): h = ''.join(x * 2 for x in h)
        r, g, b = (int(h[i:i + 2], 16) for i in (0, 2, 4))
        a = int(h[6:8], 16) / 255 if len(h) == 8 else 1
        return (r, g, b, a)
    n = [float(x) for x in re.findall(r'[\d.]+', c)]
    return (n[0], n[1], n[2], n[3] if len(n) > 3 else 1)

def info(c):
    r, g, b, a = parse(c)
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
    return h * 360, l, s, a

def hue_name(h):
    if h < 20 or h >= 340: return 'red'
    if h < 55: return 'amber'
    if h < 170: return 'green'
    if h < 260: return 'blue'
    return 'violet'

LIGHT_ACCENT = {'red': '#FF9C96', 'amber': '#F5C26B', 'green': '#7DDBA8', 'blue': '#8EC5FF', 'violet': '#C9B4FF'}

def text(c, on_white):
    h, l, s, a = info(c)
    if on_white:                      # text on what became a white pill
        return '#161616' if l > .7 else c
    if a < .2: return c
    if c.lower().lstrip('#') in ('0047b8','0b3b75','15345b','18589a','155eaa'): return 'rgba(255,255,255,.94)'   # body text the light pass made blue
    if s < .18 or l < .12:            # neutral greys and ink
        if l < .3: return 'rgba(255,255,255,.94)'
        if l < .62: return 'rgba(255,255,255,.8)'
        return c if l > .9 else 'rgba(255,255,255,.88)'
    if l < .62: return LIGHT_ACCENT[hue_name(h)]   # deep accents get their light tone
    return c

def bg(c):
    h, l, s, a = info(c)
    if a < .08: return c
    if s < .18 and l > .8: return f'rgba(255,255,255,{.07 if a > .5 else .04})'   # light panels become glass
    if s < .18 and l < .3: return '#FFFFFF' if a > .7 else 'rgba(255,255,255,.12)' # ink becomes a white pill
    if s < .18: return 'rgba(255,255,255,.1)'
    if l > .82: return f'rgba({",".join(str(int(x)) for x in parse(c)[:3])},.16)'  # pale tints become translucent tints
    return c                                                                         # vivid colours stay

def border(c):
    h, l, s, a = info(c)
    if s < .18 and l > .6: return 'rgba(255,255,255,.14)'
    if s < .18: return 'rgba(255,255,255,.22)'
    if l > .75: return f'rgba({",".join(str(int(x)) for x in parse(c)[:3])},.35)'
    return c

def blocks(css):
    """Yield (media, selector, body) for flat rules, one @media level deep."""
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    i, n = 0, len(css)
    def rules(text, media):
        for m in re.finditer(r'([^{}]+)\{([^{}]*)\}', text):
            yield media, m.group(1).strip(), m.group(2)
    while i < n:
        at = css.find('@media', i)
        if at < 0:
            yield from rules(css[i:], None); break
        yield from rules(css[i:at], None)
        open_ = css.index('{', at); depth, j = 1, open_ + 1
        while depth:
            depth += {'{': 1, '}': -1}.get(css[j], 0); j += 1
        if 'prefers-reduced-motion' not in css[at:open_]:
            yield from rules(css[open_ + 1:j - 1], css[at:open_].strip())
        i = j

root = open('src/lucid.css', encoding='utf8').read()
VARS = dict(re.findall(r'(--l-[\w-]+):\s*(#[0-9a-fA-F]{3,8}|rgba?\([^)]*\))', root))
def resolve(v): return re.sub(r'var\((--l-[\w-]+)\)', lambda m: VARS.get(m.group(1), m.group(0)), v)
# small type on dark glass is hard to read: lift everything under 14px
BUMP = {9: 12, 10: 12, 11: 13, 12: 14, 12.5: 14, 13: 14.5, 13.5: 14.5}
out = {}
for path in SRC:
    for media, sel, body in blocks(open(path, encoding='utf8').read()):
        if sel.startswith('@') or 'keyframes' in sel or re.match(r'^(from|to|\d+%)', sel): continue
        sels = [s.strip() for s in re.split(r',(?![^()]*\))', sel) if s.strip() and not SKIP.search(s)]
        if not sels: continue
        decls = [d.split(':', 1) for d in body.split(';') if ':' in d]
        decls = [(p.strip().lower(), resolve(v.strip())) for p, v in decls]
        bgs = [v for p, v in decls if p.startswith('background')]
        new_bg_white = any(bg(c) == '#FFFFFF' for v in bgs for c in COLOR.findall(v))
        res = []
        for p, v in decls:
            if p == 'font-size':
                m = re.fullmatch(r'([\d.]+)px(\s*!important)?', v)
                if m and float(m.group(1)) < 14:
                    res.append(f'font-size:{BUMP.get(float(m.group(1)), float(m.group(1)) + 1.5)}px!important')
                continue
            if p not in PROPS or not COLOR.search(v): continue
            imp = v.replace('!important', '').strip()
            if p == 'color' or p in ('fill', 'stroke'):
                nv = COLOR.sub(lambda m: text(m.group(0), new_bg_white), imp)
            elif p.startswith('background'):
                if 'url(' in imp: continue
                nv = COLOR.sub(lambda m: bg(m.group(0)), imp)
            else:
                nv = COLOR.sub(lambda m: border(m.group(0)), imp)
            if nv != imp: res.append(f'{p}:{nv}!important')
        if res:
            out.setdefault(media, []).append(f'{",".join(sels)}{{{";".join(res)}}}')

with open(OUT, 'w', encoding='utf8') as f:
    f.write('/* Generated by darken.py: dark-glass counterparts of the colour rules in styles.css and lucid.css.\n'
            '   Hand-written dark rules live in lucid-night.css, loaded after this file. */\n')
    for media, rs in out.items():
        if media: f.write(media + '{\n' + '\n'.join(rs) + '\n}\n')
        else: f.write('\n'.join(rs) + '\n')
print(sum(len(v) for v in out.values()), 'rules')
