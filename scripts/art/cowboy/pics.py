"""Dünya havuzu için kelime resimleri (kovboy kelimeleri ve 0-100 sayıları) ve oyunun şerifi.
  python pics.py CIKTI words|numbers|host [only=a,b] [fast]     -> şeffaf PNG; havuza scripts/world/build.py ekler."""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../words']
_argv = sys.argv; sys.argv = sys.argv[:1]
from wk import *
import wk, west
sys.argv = _argv
OUT, WHAT = _argv[1], _argv[2]; FAST = 'fast' in _argv; ONLY = [x for a in _argv if a.startswith('only=') for x in a[5:].split(',')]; os.makedirs(OUT, exist_ok=True)
BR, GOLD, RED, STRAW = '#7A4A26', M, '#C8352B', '#D9AE62'
gold = lambda: M('#F2B632', .22, .9)
FONT = os.environ.get('NUMFONT', '/home/claude/r/f/grand.ttf')

def cowhat(c='#8A5A2E', band='#3A2317', star=False, z=.3, k=1., flat=False):
    """Kovboy şapkası: yanları kalkık siper, çukur tepe."""
    with G(0, .02, z, 0, k, rx=-7):
        n, m = 72, 14; P_ = np.zeros((n, m, 3))
        for i in range(n):
            a = 2 * pi * i / n; ca, sa = math.cos(a), math.sin(a)
            for j in range(m):
                t = j / (m - 1); r = .44 + .5 * t; up = .34 * t ** 1.7 * abs(ca) ** 2.2 - .05 * t * abs(sa) ** 2; P_[i, j] = (r * ca * (1 - .12 * t * abs(ca)), r * sa * 1.05, up)
        o = kit.grid('brim', P_, M(c, .75), close_u=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .045; b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments = .02, 3
        Q = np.zeros((n, 16, 3)); pr = [(.45, -.02), (.455, .06), (.445, .16), (.42, .28), (.385, .39), (.33, .46), (.24, .475), (.12, .45), (0.001, .43)]; pr = [(np.interp(q, np.linspace(0, 1, len(pr)), [p[0] for p in pr]), np.interp(q, np.linspace(0, 1, len(pr)), [p[1] for p in pr])) for q in np.linspace(0, 1, 16)]
        for i in range(n):
            a = 2 * pi * i / n; ca, sa = math.cos(a), math.sin(a)
            for j, (r, h) in enumerate(pr):
                x, y = r * ca, r * sa * 1.12; pinch = max(0, h - .16) / .3; x *= 1 - .22 * pinch * max(0, -sa); dent = .13 * math.exp(-(x / .1) ** 2) * pinch * (1 if h > .3 else 0); Q[i, j] = (x, y, h - dent)
        kit.grid('crown', Q, M(c, .75), close_u=True); torus((0, 0, .06), .455, .035, band).scale = (1, 1.12, 1.4)
        if star: starbadge(0, -.55, .12, .12)
def starbadge(x, y, z, r=.3, d=.05, rx=0):
    pts = [(math.cos(pi / 2 + i * pi / 5) * (r if i % 2 == 0 else r * .5), math.sin(pi / 2 + i * pi / 5) * (r if i % 2 == 0 else r * .5)) for i in range(10)]
    with G(x, y, z, rx=rx): prism(pts, d, gold(), b=r * .06); [ball((math.cos(pi / 2 + i * 2 * pi / 5) * r * 1.0, 0, math.sin(pi / 2 + i * 2 * pi / 5) * r * 1.0), r * .12, gold(), seg=16) for i in range(5)]; torus((0, -d * .5, 0), r * .33, r * .035, gold(), (90, 0, 0))
def bandana_(c=RED): lathe([(.2, .1), (.27, .04), (.25, -.06), (.17, -.08)], c, (0, 0, 0)); prism([(-.2, .02), (.2, .02), (0, -.27)], .06, c, loc=(0, -.235, .02), b=.02)
def cowb(kind=man, vest='#7A4A26', scarf=RED, hatc='#8A5A2E', star=False, **k):
    """Yelekli, fularlı kovboy. Yelek gövdeye oturan iki ön parça ve sırttır."""
    d = {**dict(shirt='#E9D6AE', pants='#3E5F94', shoes='#6B3A1E', belt='#4A2A16', face='happy', hair='short', hc='brown', sleeve=1), **k}; h = d.get('h', 1.25); kw = {q: d[q] for q in ('x', 'y', 'z', 'rot', 's') if q in d}
    d['hat'] = lambda: cowhat(hatc, star=False)
    if kind is woman or kind is girl: d.setdefault('skirt', '#3E5F94'); d['dress'] = None
    kind(**d); bw = {'man': 1.1}.get(kind.__name__, 1); T = .74 * (.75 + .25 * h)
    with G(kw.get('x', 0), kw.get('y', 0), kw.get('z', 0), kw.get('rot', 0), kw.get('s', 1)):
        with G(0, 0, .72 * h + .02 - .05, d.get('turn', 0), 1, rx=d.get('lean', 0)):
            n = 60; pr = [(.36 * bw, .05), (.36 * bw, .25), (.325 * bw, .55 * T / .74), (.225, T - .04), (.15, T + .03)]; A = []
            for i in range(n + 1): a = -pi / 2 + .42 + (2 * pi - .84) * i / n; A.append([(r * math.cos(a), r * math.sin(a), z) for r, z in pr])
            o = kit.grid('vest', np.array(A), mm(vest)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .035; b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments, b.limit_method = .012, 2, 'ANGLE'
            box((0, -.35 * bw, .1), (.13, .05, .1), gold(), b=.015)
            if star: starbadge(.17, -.335 * bw + .0, .37 * T / .74, .085, .03, -14)
            with G(0, 0, T + .03): bandana_(scarf)

PICS = {}
def pw(n, f, view=ITEM): PICS[n] = (f, view)
pw('cowboy', lambda: cowb(L=(-.36, -.22, .1), Rr=(.36, -.22, .1)), (1.2, -10, 2.4))
pw('cowgirl', lambda: cowb(woman, h=1.12, hair='long', hc='red', vest='#B2452F', scarf='#2F8C8C', hatc='#D8B98A', shirt='#FFFFFF', skirt='#3E5F94', L=(-.36, -.22, .1), Rr=(.5, -.2, 1.15)), (1.2, -10, 2.4))
pw('sheriff', lambda: cowb(star=True, hc='grey', beard='moustache', vest='#3A2F2A', scarf='#1F4F7A', hatc='#4A3426', shirt='#E8E2D4', L=(-.36, -.22, .1), Rr=(.36, -.22, .1)), (1.2, -10, 2.4))
pw('cowboy-hat', lambda: cowhat(z=0), (2.4, -10, 3.4))
def boot(x, y, rot, c='#8A4B22'):
    with G(x, y, 0, rot):
        n = 48; rows = []
        for t, r, dy, sq in [(0, .3, -.18, 2.0), (.06, .32, -.2, 2.05), (.2, .3, -.2, 2.0), (.36, .27, -.1, 1.65), (.5, .25, .02, 1.2), (.7, .27, .06, 1.05), (1.1, .31, .06, 1.05), (1.45, .335, .06, 1.08)]: rows.append([(r * math.cos(a) * 1.0, (r * math.sin(a) * sq) + dy - (.0), t + .12 + (.09 * abs(math.cos(a)) ** 2 - .11 * abs(math.sin(a)) if t > 1.2 else 0)) for a in np.linspace(0, 2 * pi, n, endpoint=False)])
        A = np.array(rows).transpose(1, 0, 2); o = kit.grid('boot', A, M(c, .35, coat=.4), close_u=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .05; u = o.modifiers.new('u', 'SUBSURF'); u.levels = u.render_levels = 2
        box((0, -.36, .1), (.56, .82, .09), '#4A2814', b=.04); box((0, .22, .06), (.4, .34, .16), '#4A2814', b=.03); starbadge(0, -.3, 1.0, .13, .03)
        for q in (-1, 1): line([(q * .15, -.3, .62), (q * .3, -.05, .86), (q * .2, -.24, 1.2)], .014, '#F2D9A0', 3)
pw('cowboy-boots', lambda: (boot(-.42, .1, -12), boot(.45, -.05, 14)), (4, -9, 4))
pw('cactus', lambda: (west.cactus(0, 0, 2.3, .26, 2, 1, 0), lathe([(1e-3, 0), (.75, 0), (.6, .08), (.3, .14), (1e-3, .15)], '#D9A860')), (1.5, -10, 2.6))
pw('barrel', lambda: west.barrel(0, 0)); pw('wagon-wheel', lambda: west.wheel(0, 0, .6, .6, 24, -8), (1.5, -10, 2.4)); pw('hay-bale', lambda: west.hay(0, 0, 0, (1.15, .62, .55), 24), (2.4, -10, 4.6)); pw('wooden-box', lambda: west.crate(0, 0, 0, .95, 24), (1, -10, 4.4)); pw('lantern', lambda: west.lantern(0, 0, 0, 2.5, 1), (2, -10, 2.4))
def target_():
    for r, c, y in ((1.0, RED, 0), (.8, '#FFF6E2', -.03), (.6, RED, -.06), (.4, '#FFF6E2', -.09), (.2, RED, -.12)): cyl((0, y, 1.5), r, .1, c, (90, 0, 0), .02)
    torus((0, .0, 1.5), 1.02, .06, WOOD_, (90, 0, 0)); [box((q * .35, .12, .5), (.12, .1, 1.2), WOOD_, (0, q * -14, 0)) for q in (-1, 1)]; line([(.17, -.2, 1.62), (.17, -.19, 1.62), (.17, -.1, 1.62)], .05, '#2B2523')
WOOD_ = '#9A6437'
pw('target', target_, (1.5, -10, 2.4))
def coin(x, y, z, rx=0, ry=0, k=1.):
    with G(x, y, z, 0, k, rx, ry): cyl((0, 0, 0), .5, .1, gold(), b=.03); torus((0, 0, .05), .41, .025, gold()); starp = [(math.cos(pi / 2 + i * pi / 5) * (.27 if i % 2 == 0 else .13), math.sin(pi / 2 + i * pi / 5) * (.27 if i % 2 == 0 else .13)) for i in range(10)]; prism(starp, .05, gold(), 'z', (0, 0, .06), .01)
pw('gold-coin', lambda: coin(0, 0, .5, 78, 12), (1.5, -10, 2.4)); pw('sheriff-badge', lambda: starbadge(0, 0, 0, .5, .12), (1.5, -10, 2.4))
def horseshoe(k=1.):
    a = np.linspace(-.72 * pi, .72 * pi, 26) + pi / 2; line([(math.cos(t) * .5 * (1 if abs(t - pi / 2) < 1.4 else .96), 0, math.sin(t) * .56) for t in a], [.12] * 26, M('#8E949C', .3, .85)); [ball((math.cos(t) * .5, -.11, math.sin(t) * .56), .035, '#2B2D33', (1, .6, 1)) for t in np.linspace(-.6 * pi, .6 * pi, 7) + pi / 2]
pw('horseshoe', horseshoe, (1.5, -10, 2.4))
def lasso(): [west.torus((.02 * i, .02 * (i % 2), .05 + i * .075), .62 - .02 * (i % 3), .045, M('#D2A965', .8)) for i in range(6)]; line([(.62, 0, .45), (.8, -.3, .3), (.65, -.75, .05), (.1, -1.0, .045), (-.5, -.95, .045), (-.9, -.6, .045)], .045, '#D2A965'); torus((-1.0, -.45, .05), .15, .045, '#D2A965')
pw('lasso', lasso, (2, -9, 7))
def saddle():
    n, m_ = 40, 24; A = np.zeros((n, m_, 3))
    for i in range(n):
        u = -1 + 2 * i / (n - 1)
        for j in range(m_): v = -1 + 2 * j / (m_ - 1); A[i, j] = (v * .62, u * .78, .95 - .62 * abs(v) ** 2.1 + .34 * abs(u) ** 3 * (1 - .5 * abs(v)) + (.12 if u > .6 else 0) * (1 - abs(v)))
    o = kit.grid('sad', A, M('#8A4B22', .35, coat=.4)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .09; b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments, b.limit_method = .03, 3, 'ANGLE'
    line([(0, -.72, 1.2), (0, -.8, 1.38), (0, -.86, 1.46)], [.09, .07, .06], '#5B3018'); ball((0, -.87, 1.48), .11, '#5B3018', (1, 1.2, .6))
    for q in (-1, 1): prism([(-.26, 0), (.26, 0), (.3, -.62), (0, -.74), (-.3, -.62)], .06, M('#7A3F1C', .4, coat=.3), 'x', (q * .66, -.05, .55), .03); line([(q * .7, -.05, 0), (q * .72, -.05, -.25)], .035, '#4A2814'); torus((q * .72, -.05, -.42), .17, .04, M('#8E949C', .3, .85), (90, 0, 25)); 
    with G(0, 0, 0, 90): [box((x, 0, .0), (.02, .02, .02), '#7A3F1C') for x in (0,)]
pw('saddle', saddle, (6, -8, 4.5))
def wagon_():
    p = west.Planks(west.wood('#5b3c22', '#b98a55'), .008)
    for i in range(3):
        for q in (-1, 1): p.add((0, q * .55, .78 + i * .17), (2.5, .05, .165))
        for q in (-1, 1): p.add((q * 1.25, 0, .78 + i * .17), (.05, 1.1, .165))
    p.add((0, 0, .72), (2.5, 1.1, .06)); p.add((-1.75, 0, .5), (1.0, .09, .09), (0, 6, 0)); p.done()
    for x in (-.8, .8):
        for q in (-1, 1): west.wheel(x, q * .7, .5 if x > 0 else .42, .48 if x > 0 else .4)
    n, m_ = 30, 22; A = np.array([[(-1.2 + 2.4 * i / (n - 1), math.cos(a) * .62, 1.2 + math.sin(a) * .95 + .05 * math.cos(i * 2 * pi / 7.25)) for a in np.linspace(0, pi, m_)] for i in range(n)]); o = kit.grid('cover', A, M('#F4E9D2', .85)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .02
pw('wagon', wagon_, (-6, -9, 4))
def bandana2():
    n = 40; A = np.array([[((u - .5) * 2.2 * (1 - v), (.12 * math.sin(u * 14 + v * 3) * (.3 + v) * .5), 1.3 - v * 1.25 - .1 * math.sin(u * pi) * (1 - v)) for v in np.linspace(0, .999, n)] for u in np.linspace(0, 1, n)]); o = kit.grid('b', A, M(RED, .8)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .03
    for i, (x, z) in enumerate([(-.6, 1.08), (-.2, 1.05), (.2, 1.05), (.6, 1.08), (-.35, .78), (0, .76), (.35, .78), (-.17, .48), (.17, .48), (0, .24)]): ball((x, -.13, z), .055, '#FFFFFF', (1, .5, 1))
    ball((0, .0, 1.34), .0001, RED); [line([(q * 1.05, 0, 1.3), (q * 1.25, -.05, 1.42), (q * 1.42, 0, 1.25)], [.07, .06, .02], RED) for q in (-1, 1)]
pw('bandana', bandana2, (1.2, -10, 2.4))
def rgate(): west.box((0, 0, -.05), (4.4, 2.4, .1), M('#CFA468', .9)); [cyl((q * 1.6, -.3, 1.2), .11, 2.5, WOOD_) for q in (-1, 1)]; box((0, -.3, 2.35), (4.0, .18, .2), WOOD_); box((0, -.33, 1.98), (1.5, .08, .42), '#7A2A20'); text('RANCH', (0, -.39, 1.98), .32, '#FFF0CC', d=.01); [line([(q * .6, -.3, 2.3), (q * .6, -.3, 2.15)], .015, '#33291F') for q in (-1, 1)]; [box((q * 2.3, -.3, z), (1.2, .06, .12), WOOD_) for q in (-1, 1) for z in (.4, .8)]; box((.1, .75, .55), (1.5, .9, 1.1), M('#B5382A', .6)); prism([(-.9, 0), (.9, 0), (.62, .42), (0, .7), (-.62, .42)], 1.0, '#6B4A3A', loc=(.1, .75, 1.08), b=.02); box((.1, .28, .4), (.5, .05, .8), '#FFF6E2'); box((.1, .25, .38), (.4, .05, .72), '#7A2A20')
pw('ranch', rgate, (2.5, -10, 3.6))
def train_():
    gr, rd, bk = M('#2F7A5E', .35, coat=.5), M(RED, .35, coat=.4), M('#2B2D33', .35, .5)
    cyl((-.5, 0, 1.0), .42, 1.9, gr, (0, 90, 0)); cyl((-1.5, 0, 1.0), .44, .14, bk, (0, 90, 0)); cyl((-1.58, 0, 1.0), .3, .06, gold(), (0, 90, 0)); [torus((x, 0, 1.0), .43, .025, gold(), (0, 90, 0)) for x in (-1.05, -.4, .25)]
    lathe([(.12, 0), (.12, .38), (.32, .7), (.3, .78), (.2, .74)], bk, (-1.1, 0, 1.35)); lathe([(.15, 0), (.15, .15), (0, .3)], gold(), (-.4, 0, 1.38)); box((.95, 0, 1.2), (.9, 1.05, 1.0), gr); box((.95, 0, 1.78), (1.15, 1.25, .1), rd); box((.95, -.54, 1.38), (.5, .04, .42), '#BFE3F7'); box((0, 0, .55), (2.9, .8, .14), rd)
    for x, r in ((-1.05, .26), (-.35, .26), (.4, .4), (1.15, .4)):
        for q in (-1, 1): cyl((x, q * .5, r + .02), r, .1, rd, (90, 0, 0)); cyl((x, q * .56, r + .02), r * .3, .06, gold(), (90, 0, 0))
    prism([(0, 0), (-.45, 0), (0, .45)], .8, rd, loc=(-1.45, 0, .1)); [box((x, 0, -.03), (.16, 1.5, .08), WOOD_) for x in np.arange(-1.9, 1.8, .4)]; [box((0, q * .5, .03), (4.0, .06, .06), '#8E949C') for q in (-1, 1)]; ball((-1.05, 0, 2.35), .24, '#FFFFFF'); ball((-.75, 0, 2.62), .32, '#FFFFFF'); ball((-.3, 0, 2.82), .38, '#FFFFFF')
pw('steam-train', train_, (-5, -10, 4))
def wtower(): [line([(a * .75, b * .75, 0), (a * .55, b * .55, 1.5)], .07, WOOD_) for a in (-1, 1) for b in (-1, 1)]; [line([(-.7 * q, -.68, .25), (.6 * q, -.6, 1.3)], .035, WOOD_) for q in (-1, 1)]; box((0, 0, 1.52), (1.5, 1.5, .1), WOOD_); west.barrel(0, 0, 1.57, .68, 1.15); lathe([(.78, 0), (.8, .04), (0, .55)], '#B5382A', (0, 0, 2.7)); line([(0, -.65, 1.75), (0, -.95, 1.8), (0, -1.0, 1.5)], .06, '#8E949C')
pw('water-tower', wtower, (2.5, -10, 3))
def coy():
    f, w_ = '#B98A58', '#F0E2C8'
    ball((0, 0, .85), .36, f, (1.0, 1.7, .95)); ball((0, -.45, .82), .27, w_, (.9, .9, 1.0)); [line([(q * .2, y, .75), (q * .21, y + .02, .4), (q * .2, y - .03, .06)], [.13, .09, .08], f) for q in (-1, 1) for y in (-.42, .42)]; [ball((q * .2, y - .09, .06), .1, w_, (1, 1.4, .7)) for q in (-1, 1) for y in (-.42, .42)]
    line([(0, .55, .95), (0, .95, .85), (0, 1.25, .5), (0, 1.35, .25)], [.1, .19, .17, .03], f); line([(0, -.45, 1.0), (0, -.6, 1.25)], [.22, .2], f)
    with G(0, -.72, 1.45): ball((0, 0, 0), .3, f, (1, 1, .92)); line([(0, -.2, -.06), (0, -.42, -.1), (0, -.58, -.1)], [.17, .12, .07], w_); ball((0, -.63, -.07), .06, '#2B1C18'); [prism([(-.11, 0), (.11, 0), (.02, .38)], .07, f, loc=(q * .17, .02, .2), b=.02) for q in (-1, 1)]; [ball((q * .13, -.25, .06), .045, '#2B1C18') for q in (-1, 1)]; [ball((q * .115, -.285, .08), .014, '#FFFFFF') for q in (-1, 1)]
pw('coyote', coy, (-8, -8, 3.2))
def tumble():
    random.seed(4); lathe([(1e-3, 0), (1.2, 0), (1e-3, .02)], '#D9A860', (0, 0, -.72))
    for i in range(120):
        a, b, c0 = random.uniform(0, 2 * pi), random.uniform(-1, 1), random.uniform(.5, 1); e = [Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized() for _ in (0, 1)]; u = e[0]; v = (e[1] - u * e[1].dot(u)).normalized(); r = random.uniform(.5, .72); s0 = random.uniform(0, 6); line([(u * math.cos(s0 + t) + v * math.sin(s0 + t)) * r * (1 + .12 * math.sin(t * 5 + a)) for t in np.linspace(0, 2.6, 8)], [.014] * 8, random.choice(['#A97C45', '#C29A5B', '#8C6236']), 2)
pw('tumbleweed', tumble, (1.5, -10, 2.6))
pw('railway-track', lambda: ([box((0, y, .06), (1.7, .22, .12), WOOD_) for y in np.arange(-1.6, 1.8, .44)], [box((q * .5, 0, .18), (.09, 3.8, .14), M('#9BA1A8', .3, .85)) for q in (-1, 1)], [stone_(random.uniform(-.9, .9), random.uniform(-1.8, 1.8)) for _ in range(60)]), (3, -8, 6))
def stone_(x, y): ball((x, y, .02), random.uniform(.04, .08), random.choice(['#9A8F82', '#7F766B', '#B3A898']), (1, 1, .7), seg=10)
def vult():
    bk, rd = '#3A3230', '#D9604A'; ball((0, 0, 1.1), .42, bk, (1, .85, 1.25)); [line([(q * .3, 0, 1.45), (q * .48, .05, 1.1), (q * .42, .1, .55)], [.16, .2, .05], bk) for q in (-1, 1)]; lathe([(.2, 0), (.3, .05), (.22, .14)], '#F0E8DA', (0, -.08, 1.55)); line([(0, -.05, 1.6), (0, -.18, 1.8), (0, -.25, 1.95)], [.1, .08, .09], rd); ball((0, -.28, 2.0), .17, rd); line([(0, -.4, 2.0), (0, -.58, 1.98), (0, -.64, 1.86)], [.07, .05, .012], '#F2C14A'); [ball((q * .1, -.4, 2.05), .035, '#1A1210') for q in (-1, 1)]
    [line([(q * .16, 0, .7), (q * .16, -.05, .48)], .045, '#F2C14A') for q in (-1, 1)]; line([(-1.1, 0, .4), (0, 0, .42), (1.1, 0, .36)], [.09, .1, .05], WOOD_); prism([(-.2, 0), (.2, 0), (.26, -.5), (-.26, -.5)], .08, bk, loc=(0, .3, .85))
pw('vulture', vult, (3.5, -9, 3))
def tmap(): n = 30; A = np.array([[(-1.1 + 2.2 * u, .0 - .04 * math.sin(u * 9), -.75 + 1.5 * v + .03 * math.sin(u * 17)) for v in np.linspace(0, 1, n)] for u in np.linspace(0, 1, n)]); o = kit.grid('m', A, M('#E8CE96', .85)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .03; [line([(-.8 + i * .16, -.08, -.4 + .3 * math.sin(i * .7)), (-.72 + i * .16, -.08, -.38 + .3 * math.sin(i * .7 + .35))], .022, '#7A2A20', 3) for i in range(8)]; [line([(.62 - .13 * q, -.09, .1), (.62 + .13 * q, -.09, .38)], .035, RED) for q in (-1, 1)]; [prism([(-.16, 0), (.16, 0), (0, .3)], .03, '#7C9A5A', loc=(x, -.07, z), b=0) for x, z in ((-.7, .2), (-.45, .28), (.1, -.5))]; [cyl((q * 1.13, 0, 0), .09, 1.62, '#D8B878') for q in (-1, 1)]
pw('treasure-map', tmap, (1.2, -10, 2.2))
def nugget():
    west._m.clear(); o = west.stone((0, 0, .4), .55, gold(), (1.1, .9, .75), 11, 5)
pw('gold-nugget', nugget)
def swing_():
    [box((q * 1.05, 0, 1.2), (.18, .22, 2.5), WOOD_) for q in (-1, 1)]; box((0, 0, 2.5), (2.4, .26, .22), WOOD_)
    for q in (-1, 1):
        with G(q * .95, 0, 1.15, q * 22): [box((-q * x, 0, 0), (.1, .08, 1.35), '#B0482C') for x in (.05, .82)]; [box((-q * .43, 0, z), (.8, .08, .12), '#B0482C') for z in (-.62, .62)]; [box((-q * .43, 0, -.5 + i * .125), (.7, .05, .1), '#C9603F', (35, 0, 0)) for i in range(9)]
pw('swinging-doors', swing_, (1.5, -10, 2.6))
def rattle():
    c, d = '#B98A4E', '#6B4526'; pts = [(math.cos(t) * (.75 - t * .035), math.sin(t) * (.75 - t * .035), .13 + t * .02) for t in np.linspace(0, 4.6 * pi / 1.6, 40)]; pts = [(math.cos(t) * .62, math.sin(t) * .62, .13 + .018 * t * 2.2) for t in np.linspace(-.5, 8.5, 46)] + [(.25, -.35, .62), (.1, -.5, .95), (.0, -.62, 1.15)]; line(pts, [.05] + [.13] * (len(pts) - 1), c); [torus(p, .128, .018, d, (90, 0, math.degrees(math.atan2(p[1], p[0])))) for p in pts[2:44:4]]
    ball((0, -.75, 1.2), .2, c, (.95, 1.25, .65)); [ball((q * .11, -.86, 1.28), .045, '#F2D23C') for q in (-1, 1)]; [ball((q * .115, -.9, 1.285), .02, '#1A1210', (.6, 1, 1.4)) for q in (-1, 1)]; line([(0, -.95, 1.17), (0, -1.15, 1.16)], .015, RED); [line([(0, -1.15, 1.16), (q * .06, -1.26, 1.18)], .012, RED) for q in (-1, 1)]; [ball((.62 * math.cos(-.5) + .07 + i * .06, .62 * math.sin(-.5) - .1 - i * .02, .16 + i * .06), .075 - i * .008, '#E8D9A8') for i in range(5)]
pw('rattlesnake', rattle, (3, -9, 5))

def number(n):
    c = ['#E5484D', '#F5862B', '#F2B01E', '#5BAA3C', '#1FA08A', '#2F86D6', '#5A5FD0', '#9A4FC9', '#D9468E', '#8A5A2E', '#2B3A55'][min(n // 10, 10)]
    cu = bpy.data.curves.new('n', 'FONT'); cu.font = bpy.data.fonts.load(FONT, check_existing=True); cu.body = str(n); cu.size = 1.6; cu.extrude = .16; cu.bevel_depth = .045; cu.bevel_resolution = 5; cu.resolution_u = 10; cu.align_x = 'CENTER'; cu.space_character = .96; cu.materials.append(M(c, .28, coat=.6)); o = bpy.data.objects.new('n', cu); bpy.context.collection.objects.link(o); o.rotation_euler = (pi / 2, 0, 0)

HOST = {  # oyundaki şerif: belden yukarısı görünür
    'idle': dict(face='smile', L=(-.36, -.24, .1), Rr=(.36, -.24, .1)), 'talk': dict(face='happy', L=(-.38, -.22, .12), Rr=(.52, -.42, .55), tilt=3), 'talk2': dict(face='open', L=(-.38, -.22, .12), Rr=(.55, -.42, .62), tilt=-2),
    'yeehaw': dict(face='happy', L=(-.92, -.16, 1.3), Rr=(.95, -.16, 1.42), tilt=-5), 'oops': dict(face='sad', L=(-.38, -.22, .1), Rr=(.22, -.32, .95), tilt=7, nod=6)}
def host(p):
    cowb(star=True, h=1.12, hc='#A9552A', beard='moustache', vest='#6B3A20', scarf=RED, hatc='#A5703A', shirt='#F1E4C6', pants='#33507E', reach=.92, **HOST[p])

def go(n, f, view, res, samples, shadow=True):
    p = f'{OUT}/{n}.png'
    if ONLY and n not in ONLY or not ONLY and os.path.exists(p): return
    random.seed(3); west._m.clear(); start(res // 2 if FAST else res, 14 if FAST else samples); f(); shoot(p, view, shadow); print(n, flush=True)
if WHAT == 'words':
    for n, (f, v) in PICS.items(): go(n, f, v, 512, 40)
elif WHAT == 'numbers':
    for i in range(101): go(f'n{i}', lambda: number(i), (1.6, -10, 1.6), 400, 10, False)
else:
    for p in HOST:
        def f(p=p): host(p)
        n = f'host_{p}'; q = f'{OUT}/{n}.png'
        if ONLY and p not in ONLY: continue
        west._m.clear(); s = start(560 if FAST else 1100, 16 if FAST else 64); f(); c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(c); c.location = (.9, -11, 2.2); kit.look(c, (0, 0, 1.92)); c.data.type = 'ORTHO'; c.data.ortho_scale = 2.35; s.camera = c; s.render.filepath = q; bpy.ops.render.render(write_still=True); print(n, flush=True)
