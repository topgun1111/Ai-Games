"""Little Detective: tek tek eşyalar (saydam zemin, gölgeli). python props.py CIKTI px/birim_çarpanı ÖRNEK [ad,ad]
Yarısı yenmiş altı pasta, sondaki yeni pasta, büyüteç, rozetler, ipucu kâğıdı, her olayın kendi ayrıntısı, başlık (GALINDO=yazı tipi ttf)."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'clock')); sys.path.insert(0, HERE)
from town import *
import time, town, wk
from party import CS, balloons, garland, pole
from guests import checks
ACC = '#5B2A6E'
c_ = lambda c: wood(c, .4, .4)
# ---- pasta -------------------------------------------------------------
def outline(R0, whole, bites=5, seed=1, grow=0):
    """Üstten görünüş. Yarısı yenmiş pastada öne bakan kenar ısırık ısırıktır."""
    r = random.Random(seed); R = R0 + grow
    if whole: return [(math.cos(a) * R, math.sin(a) * R) for a in np.linspace(0, 2 * pi, 72, endpoint=False)]
    a0, a1 = math.radians(-24), math.radians(196); pts = [(math.cos(a) * R, math.sin(a) * R) for a in np.linspace(a0, a1, 50)]; p, q = Vector(pts[-1]), Vector(pts[0]); m = [p]
    for k in range(1, bites): t = k / bites; m.append(p.lerp(q, t) + Vector((0, .20 * math.sin(pi * t) + r.uniform(-.07, .09) - grow)))
    m.append(q)
    for a, b in zip(m, m[1:]):   # iki uç arasında içeri oyulan yay
        c = (a + b) / 2; d = (b - a).length; n = Vector((-(b - a).y, (b - a).x)).normalized()
        pts += [tuple(a.lerp(b, t) + n * math.sin(pi * t) * d * .42) for t in np.linspace(.06, .94, 8)]
    return pts
def slab(z0, z1, m, R=1, whole=False, grow=0, b=.03, seed=1): return prism(outline(R, whole, seed=seed, grow=grow), z1 - z0, m, 'z', (0, 0, (z0 + z1) / 2), b)
def sponge(c): return noise_mix(mat('sp', lin(c), .95), lin(c), tuple(v * .72 for v in lin(c)), 9, 6, .35, .7, .9, 26)
def strawberry(x, y, z, s=1, rot=0):
    with G(x, y, z, rot, s, rx=16):
        m = M('#E8302F', .28, coat=.6); lathe([(0, .0), (.10, .03), (.16, .13), (.14, .23), (.07, .28), (0, .29)][::1], m); [ball((math.cos(k * 2.4) * (.06 + .1 * math.sin(pi * (k % 5 + 1) / 6)), math.sin(k * 2.4) * (.06 + .1 * math.sin(pi * (k % 5 + 1) / 6)), .05 + .035 * (k % 5 + 1)), .011, '#FFD98A', seg=6) for k in range(15)]
        [ball((math.cos(k * 1.256) * .07, math.sin(k * 1.256) * .07, .02), .055, M('#4FA845', .6), (1.4, .6, .35), (0, 0, k * 72), 10) for k in range(5)]
TASTE = [  # (kek, ara krema, dış krema, süs)
    ('#F3CB7C', '#FFF7EA', '#FFF7EA', 'strawberry'), ('#7A4526', '#C98A5A', '#5A2D18', 'cherry'), ('#F5D36B', '#FFF1B0', '#FFE680', 'lemon'),
    ('#E9C6E8', '#FFF7F2', '#B9A0EC', 'blueberry'), ('#C9803F', '#FFF3DA', '#FFF3DA', 'carrot'), ('#F3CB7C', '#FFD1DC', '#F58FB0', 'candle')]
def swirl(x, y, z, r, m):
    for k in range(3): torus((x, y, z + k * r * .52), r * (.62 - k * .22), r * .36, m)
    ball((x, y, z + r * 1.7), r * .2, m, (1, 1, 1.4), seg=12)
def cake(i, whole=False, R=1, z=0, h=1.0):
    sp, cr, ic, deco = TASTE[i]; S_ = sponge(sp); C = M(cr, .45, coat=.2); I = M(ic, .35, coat=.45); sd = i + 2
    slab(z, z + .34 * h, S_, R * .95, whole, seed=sd); slab(z + .33 * h, z + .42 * h, C, R * .97, whole, .0, .02, sd); slab(z + .41 * h, z + .74 * h, S_, R * .95, whole, seed=sd)
    slab(z + .73 * h, z + .86 * h, I, R, whole, .0, .05, sd); a0, a1 = (0, 360) if whole else (-26, 198)
    A = np.array([[(math.cos(a) * R * q, math.sin(a) * R * q, zz) for q, zz in ((.955, z), (1.0, z + .02), (1.0, z + .8 * h), (.96, z + .86 * h))] for a in np.radians(np.linspace(a0, a1, 90))]); o = kit.grid('ic', A, I); o.modifiers.new('s', 'SOLIDIFY').thickness = .045
    for k in range(int((a1 - a0) / 17)):     # kremanın damlaları
        a = math.radians(a0 + 8 + k * 17); L = (.16, .3, .22, .36)[k % 4] * h; D = M({1: '#F7E3C8', 3: '#FFFFFF'}.get(i, {0: '#F58FA0', 2: '#FFC93A', 4: '#F2962A', 5: '#FFFFFF'}.get(i, cr)), .3, coat=.6); line([(math.cos(a) * R * 1.0, math.sin(a) * R * 1.0, z + .84 * h), (math.cos(a) * R * 1.035, math.sin(a) * R * 1.035, z + .8 * h - L * .5), (math.cos(a) * R * 1.03, math.sin(a) * R * 1.03, z + .8 * h - L)], [.06, .062, .055], D, 6)
    T_ = z + .86 * h; n = 12 if whole else 8
    for k in range(n):
        a = math.radians(a0 + 12 + k * ((a1 - a0 - (0 if whole else 24)) / (n if whole else n - 1))); x, y = math.cos(a) * R * .78, math.sin(a) * R * .78
        swirl(x, y, T_, .105, M('#FFF9EE' if i != 1 else '#C98A5A', .4, coat=.3)); t = T_ + .15
        if deco == 'strawberry' and k % 2 == 0: strawberry(x, y, t - .02, 1.05, k * 40)
        if deco == 'cherry': ball((x, y, t + .06), .1, M('#C4142B', .15, coat=1), seg=20); line([(x, y, t + .14), (x + .03, y, t + .26), (x + .1, y, t + .33)], .012, '#6B8E3A')
        if deco == 'lemon' and k % 2 == 0:
            with G(x, y, t + .1, k * 45, 1, rx=70): cyl((0, 0, 0), .16, .035, M('#F7C21F', .4), b=.01); cyl((0, 0, 0), .135, .045, M('#FFF3B8', .35, coat=.5), b=.006); [prism([(0, .02), (.045, .11), (-.045, .11)], .052, M('#FFD84A', .25, coat=.7), 'z', (0, 0, 0), .008).__setattr__('rotation_euler', (0, 0, m * pi / 3)) for m in range(6)]
        if deco == 'blueberry': [ball((x + math.cos(q * 2.1) * .065, y + math.sin(q * 2.1) * .065, t + .04), .066, M('#3C4FA8', .4, coat=.3), seg=14) for q in range(3)]
        if deco == 'carrot' and k % 2 == 0:
            with G(x, y, t + .06, k * 50, 1, ry=80): lathe([(0, -.16), (.03, -.13), (.075, .1), (.06, .15), (0, .16)], M('#F27F1B', .4)); [line([(0, 0, .15), (q * .03, 0, .22), (q * .06, 0, .28)], [.02, .018, .006], '#4FA845', 3) for q in (-1, 0, 1)]
        if deco == 'candle': cyl((x, y, t + .14), .035, .3, M(CS[k % 6], .4), b=.008, seg=16); ball((x, y, t + .36), .045, glow('#FFC23A', 3, 'street'), (1, 1, 1.7), seg=12)
def crumbs(n, r0, r1, col, seed=1, z=0, size=(.02, .055), front=False):
    r = random.Random(seed); S_ = M(col, .9)
    for k in range(n):
        a = r.uniform(pi * 1.05, pi * 1.95) if front else r.uniform(0, 2 * pi); q = r0 + (r1 - r0) * r.random() ** 1.4; s = r.uniform(*size); o = ball((math.cos(a) * q, math.sin(a) * q, z + s * .6), s, S_, (r.uniform(.8, 1.3), r.uniform(.8, 1.2), .8), (r.uniform(0, 60), 0, r.uniform(0, 90)), 7)
def stand(w=1.25, h=.42):
    m = M('#FFFFFF', .15, coat=.8); lathe([(0, 0), (.46, 0), (.44, .05), (.12, .12), (.09, h * .6), (.16, h - .06), (w - .06, h), (w, h + .07), (w - .05, h + .07), (w - .1, h + .04), (0, h + .04)], m, seg=80)
    for k in range(26): a = k * 2 * pi / 26; ball((math.cos(a) * (w + .005), math.sin(a) * (w + .005), h + .045), .035, M('#F7C23C', .3, .6), seg=10)
def table(i):
    """Yuvarlak masa ve üstünde yarısı yenmiş pasta, kırıntılar, çatal."""
    cl = M('#FFFDF6', .85); R = 1.75; H = 1.15; n = 160; ring = M('#E8584F', .8)
    def cloth(r0, r1, z0, z1, m, wave): A = np.array([[((r0 + (r1 - r0) * t + wave * t * math.sin(a * 14)) * math.cos(a), (r0 + (r1 - r0) * t + wave * t * math.sin(a * 14)) * math.sin(a), z0 + (z1 - z0) * t - .10 * t * abs(math.sin(a * 2 + .4))) for t in np.linspace(0, 1, 12)] for a in np.linspace(0, 2 * pi, n, endpoint=False)]); o = kit.grid('cl', A, m, close_u=True); o.modifiers.new('s', 'SOLIDIFY').thickness = .02
    cyl((0, 0, H - .02), R, .05, cl, b=.02, seg=96); cloth(R, R + .06, H, H - .74, M(('#E8584F', '#3E8FD8', '#54AE5E', '#9A6BD0', '#F2962A', '#E8588F')[i], .85), .045); cloth(R + .005, R + .045, H + .005, H - .30, cl, .03)
    cyl((0, 0, .5), .12, 1, raw('#A9683A', 'z')); [line([(0, 0, .3), (math.cos(a) * .5, math.sin(a) * .5, .12), (math.cos(a) * .85, math.sin(a) * .85, .04)], [.08, .08, .07], raw('#A9683A')) for a in (.5, 1.57, 2.64, 3.9, 5.5)]
    with G(-.05, .22, H): stand(); 
    with G(-.05, .22, H + .46): cake(i, False, 1.0, 0, 1.12); crumbs(34, .1, 1.05, TASTE[i][0], 5, 0, (.02, .05), True)
    with G(0, 0, H + .005): crumbs(60, 1.0, 1.68, TASTE[i][0], 8, 0, (.018, .05), True)
    with G(1.12, -.85, H + .02, -30): cyl((0, 0, 0), .34, .03, M('#FFFFFF', .2, coat=.6), b=.01); s = M('#D5DBE2', .2, .95); line([(-.05, -.32, .05), (0, 0, .045), (.02, .18, .05)], .022, s); [line([(.02 + k * .035, .16, .05), (.02 + k * .04, .26, .055), (.02 + k * .038, .36, .06)], .011, s, 3) for k in (-1, 0, 1)]
def bigcake():
    """Sondaki yeni pasta: üç kat, mumlar, meyveler."""
    stand(1.75, .3)
    with G(0, 0, .36): cake(0, True, 1.55, 0, 1.0)
    with G(0, 0, 1.24): cake(3, True, 1.08, 0, .9)
    with G(0, 0, 2.03): cake(5, True, .64, 0, .8)
    ball((0, 0, 2.95), .1, brass())
    with G(0, 0, 2.95): prism([(math.sin(k * pi / 5) * (.3 if k % 2 == 0 else .13), math.cos(k * pi / 5) * (.3 if k % 2 == 0 else .13)) for k in range(10)], .09, M('#FFC93A', .25, .5), loc=(0, 0, .3), b=.02)
# ---- büyüteç, rozet, ipucu -------------------------------------------------
def lens(handle=True):
    m = brass(.2); torus((0, 0, 0), 1.0, .085, m, (90, 0, 0)); torus((0, -.03, 0), .94, .04, M('#8E5A1E', .4, .6), (90, 0, 0))
    if handle: 
        with G(0, 0, 0, 0, 1, ry=-45): cyl((0, 0, -1.2), .1, .3, m); lathe([(0, -2.55), (.1, -2.55), (.17, -2.46), (.15, -2.1), (.12, -1.7), (.15, -1.4), (.12, -1.32), (0, -1.32)], wood(ACC, .25, .8)); [torus((0, 0, z), .125, .035, m) for z in (-1.34, -2.42)]
def shine():   # camın parıltısı
    m = M('#FFFFFF', .3, emit=1); 
    for a0, a1, r in ((108, 158, .80), (166, 174, .80)): line([(math.cos(math.radians(a)) * r, 0, math.sin(math.radians(a)) * r) for a in np.linspace(a0, a1, 14)], [.05 * math.sin(pi * (k + .6) / 14.2) + .012 for k in range(14)], m, 6)
def badge(c, c2):
    m = M(c, .25, .9); n = 14; prism([(math.cos(k * pi / n) * (1.0 if k % 2 == 0 else .86), math.sin(k * pi / n) * (1.0 if k % 2 == 0 else .86)) for k in range(2 * n)], .16, m, b=.05)
    for s in (-1, 1): o = prism([(-.24, 0), (.24, 0), (.26, -1.0), (0, -.8), (-.26, -1.0)], .06, M(ACC, .6), loc=(s * .36, .14, -.55), b=.015); o.rotation_euler = (0, math.radians(-s * 16), 0)
    cyl((0, -.1, 0), .72, .1, M(c2, .35, .4, coat=.6), (90, 0, 0), .04, 64); torus((0, -.13, 0), .72, .05, m, (90, 0, 0))
    with G(-.1, -.2, .1, 0, .33): torus((0, 0, 0), 1.0, .2, M(ACC, .3, coat=.6), (90, 0, 0)); cyl((0, .02, 0), .95, .06, M('#DDF4FF', .15, coat=.8), (90, 0, 0)); line([(.8, 0, -.8), (1.2, 0, -1.2), (1.75, 0, -1.75)], [.22, .24, .24], M(ACC, .3, coat=.6))
def note():
    """İpucu kâğıdı: kıvrık köşeli, ayak izi değil, soru işaretli."""
    U, V = 20, 20; A = np.array([[((u - .5) * 1.5, -.05 - .25 * max(0, u + w - 1.62) ** 1.3 * 2 - .03 * math.sin(w * 5), (w - .5) * 1.8) for w in np.linspace(0, 1, V)] for u in np.linspace(0, 1, U)]); o = kit.grid('n', A, M('#FFF3D0', .85)); o.modifiers.new('s', 'SOLIDIFY').thickness = .03
    for k in range(3): line([(-.5, -.1, -.35 - k * .17), (0, -.1, -.35 - k * .17), (.45 - k * .13, -.1, -.35 - k * .17)], .022, '#C9A777', 3)
    f = bpy.data.fonts.load(os.environ['GALINDO']); o = text('?', (0, -.12, .28), 1.05, M(ACC, .4, coat=.4), d=.03); o.data.font = f; o.data.bevel_depth = .015; ball((0, -.12, .82), .09, M('#E8584F', .25, coat=.7), seg=20)
# ---- her olayın kendi ayrıntısı -------------------------------------------
def cat():
    m = noise_mix(mat('cat', lin('#F08A3C'), .9, sheen=.6), lin('#F08A3C'), lin('#E0762A'), 3, 4, .4, .6); w = M('#FFF3DA', .9)
    lathe([(0, 0), (.42, 0), (.5, .14), (.42, .5), (.26, .82), (0, .9)], m); ball((0, -.28, .3), .27, w, (.85, .6, 1.1)); ball((0, -.1, 1.12), .4, m, (1.1, .92, .92)); ball((0, -.42, 1.0), .14, w, (1.3, .7, .8))
    for s in (-1, 1): prism([(-.15, 0), (.15, 0), (s * .05, .3)], .1, m, loc=(s * .24, -.06, 1.38), b=.03); prism([(-.08, 0), (.08, 0), (s * .03, .17)], .1, M('#F5A6A0', .8), loc=(s * .24, -.085, 1.41), b=.02); line([(s * .07 , -.475, 1.14), (s * .14, -.48, 1.19), (s * .22, -.445, 1.14)], .018, '#2A1C18'); [line([(s * .12, -.5, .98 + k * .04), (s * .34, -.45, .99 + k * .06), (s * .52, -.36, 1.0 + k * .09)], .007, '#FFFDF6', 2) for k in (-1, 0, 1)]; ball((s * .17, -.42, .07), .12, w, (1, 1.3, .7), seg=20)
    ball((0, -.545, 1.04), .035, '#E86A7A', seg=12); line([(-.07, -.53, .95), (0, -.545, .985), (.07, -.53, .95)], .011, '#8E3A2A', 4); line([(.35, .1, .1), (.75, .0, .07), (.92, -.2, .25), (.8, -.24, .55), (.9, -.2, .7)], [.11, .1, .09, .08, .05], m)
    [ball((x, -.52, z), .028, M('#FFF9EE', .4), seg=10) for x, z in ((-.12, .97), (.1, .95), (.02, .9))]; torus((0, -.06, .82), .27, .045, M('#3E8FD8', .5)); ball((0, -.36, .78), .07, brass(), seg=16)
def dog():
    m = M('#F6E8D2', .95); b = M('#9A5E34', .95); ball((0, .15, .48), .46, m, (.9, 1.15, .95)); ball((.18, .25, .66), .32, b, (1, 1.1, .8)); ball((0, -.25, 1.12), .42, m, (1.05, .95, .95)); ball((0, -.62, 1.0), .2, m, (1.15, .9, .8)); ball((0, -.8, 1.06), .075, M('#2A1C18', .3, coat=.6), (1.2, .8, .9), seg=16)
    for s in (-1, 1): ball((s * .42, -.18, 1.08), .2, b, (.55, .8, 1.5), (0, s * -12, 0)); ball((s * .155, -.6, 1.22), .055, M('#2A1C18', .2, coat=1), (1, .6, 1.2), seg=16); ball((s * .155 + .02, -.635, 1.245), .016, M('#FFFFFF', .3, emit=1), seg=8); line([(s * .2, -.2, .5), (s * .22, -.3, .25), (s * .22, -.36, .08)], [.14, .12, .1], m); ball((s * .22, -.42, .07), .12, m, (1, 1.3, .7), seg=16); ball((s * .34, .1, .12), .17, m, (1, 1.4, .8), seg=16)
    line([(-.09, -.76, .92), (0, -.79, .89), (.09, -.76, .92)], .014, '#5A2A1E', 4); ball((.02, -.76, .84), .07, M('#EE6B6E', .4), (.9, .5, 1.3), seg=14); line([(.1, .62, .6), (.2, .8, .85), (.36, .82, 1.05)], [.09, .08, .05], b); torus((0, -.12, .8), .29, .05, M('#E8584F', .5), (14, 0, 0)); ball((0, -.44, .74), .07, brass(), seg=14)
def drum():
    with G(0, 0, 0, 0, 1.0):
        cyl((0, 0, .45), .62, .8, M('#E8433A', .3, coat=.6), b=.02, seg=64); [torus((0, 0, z), .63, .055, brass(.25)) for z in (.08, .82)]; cyl((0, 0, .84), .6, .04, M('#FFF9EE', .6), b=.01, seg=64)
        for k in range(12): a = k * pi / 6; line([(math.cos(a) * .645, math.sin(a) * .645, .1), (math.cos(a + .26) * .645, math.sin(a + .26) * .645, .8)] * 1 + [(math.cos(a + .52) * .645, math.sin(a + .52) * .645, .1)], .014, '#FFFDF6', 3)
        for s in (-1, 1): line([(s * .1 - .2, -.25, .9), (s * .25 - .1, -.05, .93), (s * .4, .2, .96)], .028, raw('#E0B47C')); ball((s * .4, .2, .96), .055, raw('#E0B47C'), seg=14)
    with G(1.02, .25, 0, -12, .95, ry=10):   # gitar
        prism([(math.cos(a) * (.42 - .05 * math.cos(2 * a) + .06 * math.sin(a) * -1), .5 + math.sin(a) * .5) for a in np.linspace(0, 2 * pi, 48, endpoint=False)], .2, wood('#D98A3A', .25, .8, .2), b=.04); cyl((0, -.11, .6), .13, .02, M('#3A2417'), (90, 0, 0)); box((0, -.1, 1.35), (.12, .06, 1.0), wood('#5A3420'), b=.01); box((0, -.09, 1.95), (.2, .07, .3), wood('#8A4F2A'), b=.03); box((0, -.13, .3), (.26, .03, .05), wood('#5A3420'), b=.01); [line([(k * .02, -.14, .3), (k * .02, -.14, 1.1), (k * .02, -.14, 1.9)], .004, '#F4F0E0', 2) for k in (-2, -1, 1, 2)]
def airballoon():
    n = 12
    for k in range(n):
        A = np.array([[((1.35 * math.sin(pi * (.02 + .84 * t)) ** .8 * (1 + .02 * math.sin(pi * u))) * math.sin((k + u) * 2 * pi / n), -(1.35 * math.sin(pi * (.02 + .84 * t)) ** .8 * (1 + .02 * math.sin(pi * u))) * math.cos((k + u) * 2 * pi / n), 4.4 - 3.0 * t) for t in np.linspace(0, 1, 24)] for u in np.linspace(0, 1, 8)]); kit.grid('b', A, M(CS[(0, 1, 3)[k % 3]], .55))
    lathe([(0, .0), (.32, 0), (.4, .5), (.36, .52), (.3, .1), (0, .06)], raw('#B97A42')); torus((0, 0, .52), .39, .045, raw('#8A4F2A')); [line([(sx * .28, sy * .28, .52), (sx * .4, sy * .4, 1.0), (sx * .5, sy * .5, 1.55)], .014, '#6B4A30', 3) for sx in (-1, 1) for sy in (-1, 1)]
def bunch(): balloons(0, 0, 0, ('#E8584F', '#F7C23C', '#3E8FD8', '#54AE5E', '#9A6BD0'), 1.15, 1.9); box((0, 0, .12), (.36, .36, .24), M('#9A6BD0', .5), b=.04)
def lantern():
    pole(0, 0, 2.6, '#54AE5E')
    for s, c in ((-1, '#F7C23C'), (1, '#F58FB0')):
        line([(0, 0, 2.5), (s * .3, 0, 2.62), (s * .62, 0, 2.45)], .03, wood('#8A5A35')); line([(s * .62, 0, 2.45), (s * .62, 0, 2.3), (s * .62, 0, 2.2)], .01, '#6B4A30', 2); m = mat('ln', lin(c), .7, emit=lin(c), emit_strength=.7)
        A = np.array([[((.36 * math.sin(pi * (.12 + .76 * t)) + .012 * math.cos(t * 2 * pi * 9)) * math.cos(a), (.36 * math.sin(pi * (.12 + .76 * t)) + .012 * math.cos(t * 2 * pi * 9)) * math.sin(a), 2.18 - .66 * t) for t in np.linspace(0, 1, 60)] for a in np.linspace(0, 2 * pi, 40, endpoint=False)]); 
        for o in (kit.grid('ln', A, m, close_u=True),): o.location = (s * .62, 0, 0)
        [cyl((s * .62, 0, z), .14, .05, wood('#8A5A35'), b=.01) for z in (2.18, 1.52)]
def logo():
    f = bpy.data.fonts.load(os.environ['GALINDO'])
    def t(s, x, z, sz, c, y, off, ex, rot=0):
        o = text(s, (x, y, z), sz, c, d=ex); o.data.font = f; o.data.offset = off; o.data.bevel_depth = .035; o.data.bevel_resolution = 3; o.data.space_character = 1.04; o.rotation_euler = R(90, rot, 0); return o
    for y, off, c1, c2, ex in ((.26, .11, wood('#FFF6E4', .35, .6, .02), wood('#FFF6E4', .35, .6, .02), .10), (.12, .055, wood('#3B1A4A', .35, .6), wood('#3B1A4A', .35, .6), .12), (-.05, 0, wood('#FFC93A', .28, .8, .05), wood('#F0605A', .28, .8, .05), .13)): t('Little', -1.15, 1.08, 1.75, c1, y, off, ex, -3); t('Detective', .1, -.62, 1.75, c2, y, off, ex)
    with G(2.35, -.25, 1.22, 0, .72, ry=8): lens(); cyl((0, .02, 0), .96, .03, M('#CFF0FF', .1, emit=.35, coat=1), (90, 0, 0)); shine()
E_ = 11
P_ = {**{f'table{i}': (lambda i=i: table(i), 200, 4.4, 3.4, 1.3, E_, 1) for i in range(6)}, 'bigcake': (bigcake, 220, 4.6, 4.3, 1.75, E_, 1),
      'lens': (lens, 170, 5.0, 5.0, 0, 0, 0), 'ring': (lambda: lens(False), 300, 2.4, 2.4, 0, 0, 0), 'shine': (shine, 200, 2.4, 2.4, 0, 0, 0), 'badge_gold': (lambda: badge('#F2B233', '#FFE9A8'), 90, 2.4, 2.9, -.27, 0, 0), 'badge_silver': (lambda: badge('#C3CDD8', '#F2F6FA'), 90, 2.4, 2.9, -.27, 0, 0), 'note': (note, 120, 2.1, 2.3, 0, 0, 0),
      'cat': (cat, 150, 2.4, 2.2, .8, E_, 1), 'dog': (dog, 150, 2.4, 2.2, .75, E_, 1), 'drum': (drum, 140, 3.2, 2.7, 1.0, E_, 1), 'airballoon': (airballoon, 90, 3.2, 4.9, 2.2, 2, 0), 'bunch': (bunch, 120, 2.3, 3.4, 1.4, E_, 1), 'lantern': (lantern, 130, 2.6, 3.2, 1.35, E_, 1), 'logo': (logo, 150, 9.6, 4.6, .2, 5, 0)}
"""ad: (çizen, piksel/birim, genişlik, yükseklik, ortanın yüksekliği, kamera açısı, gölge)"""
if __name__ == '__main__':
    import json
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); json.dump({n: p[2:6] for n, p in P_.items()}, open(out + '/props.json', 'w')); k = float(sys.argv[2]); n = int(sys.argv[3]); only = sys.argv[4].split(',') if len(sys.argv) > 4 else None; os.makedirs(out, exist_ok=True); lim = float(os.environ.get('LIMIT', 1e9)); t0 = time.time()
    import guests
    for name, (f, px, w, h, cz, el, sh) in P_.items():
        if only and name not in only or os.path.exists(f'{out}/{name}.png'): continue
        if time.time() - t0 > lim: print('ara verildi'); sys.exit(3)
        a = time.time(); wk._m.clear(); town._w.clear(); [g.clear() for g in GLOW.values()]; random.seed(2); s = kit.reset(round(px * k * w), round(px * k * h), n); s.cycles.max_bounces = 5; s.cycles.adaptive_threshold = .04; s.render.use_persistent_data = False; f()
        if sh: c = box((0, 0, -.052), (40, 40, .1), '#FFFFFF', b=0); c.is_shadow_catcher = True
        guests.lights()
        for g in GLOW.values(): [setattr(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value', p) for m, p in g]
        e = math.radians(el); t = Vector((0, 0, cz)); cam = kit.camera(tuple(t + Vector((0, -math.cos(e), math.sin(e))) * 40), tuple(t), ortho=1); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.type = 'ORTHO'; cam.data.ortho_scale = w; cam.data.clip_end = 200; s.camera = cam
        s.render.filepath = os.path.abspath(f'{out}/{name}.png'); bpy.ops.render.render(write_still=True); print(name, round(time.time() - a, 1), flush=True)
    print('bitti', round(time.time() - t0))
