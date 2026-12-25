"""Durakların manzaraları. Her biri 28.6 birim geniş bir şerittir; uçları oyunda komşusuna karışır (pack.py).
python land.py CIKTI [ppu örnek] [ad,ad]      ekran: X -14.3..14.3, Y -6..10.7; ray Y=0'da, peron arkasında"""
from rail import *
X0, X1, Y0, Y1 = -14.3, 14.3, -6.0, 10.7
WOODS = ('#3E9E5A', '#2E8A66', '#57AE4E')
def gx(X, y): return X + KY * y                      # ekrandaki X için dünyadaki x
def near(r, X, y0, y1): y = r.uniform(y0, y1); return gx(X, y), y
def ground(a, b, c, tuft=None, stones='#C9BDA6', seed=1, far=14.5, n=60):
    g = noise_mix(mat('zemin', lin(a), .95, sheen=.25), lin(b), lin(c), .55, 5, .32, .68, .35, 30); box((0, far / 2 - 20, -.15), (90, far + 40, .3), g, b=.001)
    r = random.Random(seed)
    for i in range(n):                                # çakıl ve ot: ray boyunca seyrek
        X, y = r.uniform(-16, 16), r.uniform(-17, 2.4); x = gx(X, y)
        if i % 3 == 0: ball((x, y, .02), r.uniform(.07, .15), M(stones, .9), (1, .8, .6), seg=12)
        elif tuft:
            for k in range(4): a_ = r.uniform(-.5, .5); line([(x + k * .07, y, 0), (x + k * .07 + a_ * .08, y, .14), (x + k * .07 + a_ * .2, y, .26)], [.035, .028, .006], M(tuft, .9), 2)
def hill(y, z0, amp, c, seed, rough=.6):
    r = random.Random(seed); ph = [r.uniform(0, 6.3) for _ in range(3)]
    def f(x):
        X = x - KY * y; w = max(0, min(1, (14.3 - abs(X)) / 4)); w = w * w * (3 - 2 * w)
        return z0 + w * amp * (math.sin(X * .33 + ph[0]) + .5 * math.sin(X * .71 + ph[1]) + .25 * math.sin(X * 1.3 + ph[2]))
    pts = [(-30, -6), (34, -6)] + [(x, f(x)) for x in np.linspace(34, -30, 120)]; prism(pts, .5, wood(c, rough, .15, .08, .5), loc=(0, y, 0), b=.08); return f
def hills(cs, trees=WOODS, seed=1, kinds=(1, 1, 0), n=11):
    f1 = hill(24, .6, .75, cs[0], seed); f2 = hill(19.5, .55, .6, cs[1], seed + 5); f3 = hill(15.5, .3, .42, cs[2], seed + 9); r = random.Random(seed)
    for f, y, s0, s1 in ((f2, 19.1, .6, .85), (f3, 15.0, .7, 1.0)):
        for i in range(n):
            X = -13.4 + i * 26.8 / (n - 1) + r.uniform(-.8, .8); x = gx(X, y); 
            if trees: toytree(x, y, f(x) - .2, r.uniform(s0, s1), r.choice(trees), r.choice(kinds))
    return f1, f2, f3
def bush(x, y, s=1, c='#4FA357', fl=('#FFFFFF', '#F06A7A', '#FFD35A'), seed=1):
    r = random.Random(seed)
    for k in range(5): a = k * 1.256; ball((x + math.cos(a) * .4 * s, y + math.sin(a) * .3 * s, (.3 + (k % 2) * .14) * s), .42 * s, M(c, .9), (1, 1, .85), seg=18)
    for k in range(8 if fl else 0): a = r.uniform(0, 6.28); ball((x + math.cos(a) * .55 * s, y - .2 * s + math.sin(a) * .34 * s, (.5 + r.uniform(-.15, .2)) * s), .09 * s, M(r.choice(fl), .6), seg=10)
def flowers(r, n, cols, y0=-16, y1=2.2, z=0):
    for i in range(n):
        x, y = near(r, r.uniform(-14, 14), y0, y1); c = r.choice(cols)
        for k in range(3): a, d = r.uniform(0, 6.28), r.uniform(.08, .3); ball((x + math.cos(a) * d, y + math.sin(a) * d, .07 + z), .075, M(c, .6), (1, 1, .7), seg=10); ball((x + math.cos(a) * d, y + math.sin(a) * d - .02, .115 + z), .03, M('#F2A900', .6), seg=8)
def fence(xa, xb, y, c='#FFFDF4', s=.8):
    m = c_(c); n = int((xb - xa) / .5)
    for i in range(n + 1): x = xa + i * (xb - xa) / n; prism([(-.13, 0), (.13, 0), (.13, .8 * s), (0, 1.0 * s), (-.13, .8 * s)], .08, m, loc=(x, y, 0), b=.02)
    for z in (.3, .62): box(((xa + xb) / 2, y + .08, z * s), (xb - xa + .3, .07, .1), m, b=.02)

# ---- bina parçaları --------------------------------------------------------
def pane(x, y, z, w, h, lit=None, c=CREAM, side=False):
    with G(x, y, z, -90 if side else 0):
        box((0, 0, 0), (w, .06, h), glow('#FFC765', lit, 'street') if lit else M('#8CC4DE', .12, coat=.5), b=.01); m = c_(c)
        for s in (-1, 1): box((s * w / 2, -.03, 0), (.08, .1, h + .08), m, b=.015); box((0, -.03, s * h / 2), (w + .08, .1, .08), m, b=.015)
        box((0, -.03, 0), (.045, .07, h), m, b=.008); box((0, -.03, 0), (w, .07, .045), m, b=.008); box((0, -.08, -h / 2 - .06), (w + .22, .2, .07), m, b=.015)
def door(x, y, z, w, h, c, trim=CREAM):
    box((x, y, z + h / 2), (w + .2, .1, h + .12), c_(trim), b=.03); box((x, y - .04, z + h / 2 - .02), (w, .09, h - .06), c_(c, 'z'), b=.03); [box((x, y - .1, z + h * k), (w * .66, .04, h * .3), c_(c, 'z'), b=.02) for k in (.28, .7)]; ball((x + w * .34, y - .13, z + h * .47), .05, brass(), seg=12)
def house(x, y, w, d, h, wall, roof, z=0, lit=None, rot=0, rh=None, chim=True, trim=CREAM, dr='#2F8FB8', snow=False, floors=1, seed=1):
    """Yanı üçgen alınlıklı değil, çatısı öne eğimli küçük ev."""
    with G(x, y, z, rot):
        rh = rh or d * .62; box((0, d / 2, h / 2), (w, d, h), c_(wall, 'z'), b=.05); box((0, d / 2, .1), (w + .14, d + .14, .22), c_('#B9A68A'), b=.03)
        # sol alınlık (soldan görünür) ve çatı
        for s in (-1, 1): prism([(0, h - .02), (d, h - .02), (d / 2, h + rh * .94)], .1, c_(wall, 'z'), 'x', (s * (w / 2 - .06), 0, 0), .02)
        shingles(-w / 2 - .22, w / 2 + .22, h - .12, h + rh, -.28, d / 2, roof, max(4, round(rh * 2.6)), .42, seed); sl = math.degrees(math.atan2(rh, d / 2)); box((0, d * .77, h + rh * .46), (w + .44, math.hypot(d / 2, rh) + .3, .12), c_(roof), (-sl, 0, 0), .02)
        box((0, d / 2, h + rh + .1), (w + .5, .24, .16), c_(roof), b=.04)
        [box((s * (w / 2 + .2), d * .23, h + rh * .42), (.08, math.hypot(d / 2, rh) + .34, .15), c_(trim), (sl, 0, 0), .02) for s in (-1, 1)]
        if snow: box((0, d * .23, h + rh * .5 + .1), (w + .36, math.hypot(d / 2, rh) * .86, .16), M('#F6FAFF', .8), (sl, 0, 0), .08)
        if chim: box((w * .28, d * .55, h + rh + .1), (.36, .36, 1.0), wood('#C4533C', .6, .1, .15), b=.03); box((w * .28, d * .55, h + rh + .62), (.48, .48, .1), c_(trim), b=.02)
        n = max(1, round(w / 1.25)); 
        for f in range(floors):
            zc = h / floors * (f + .55)
            for i in range(n):
                xx = -w / 2 + (i + .5) * w / n
                if f == 0 and i == n // 2 and dr: door(xx, -.02, .02, .62, min(1.35, h / floors * .82), dr, trim)
                else: pane(xx, -.02, zc, .56, .66 if h / floors > 1.2 else .5, lit, trim)
            pane(-w / 2 - .02, d / 2, zc, .56, .62, lit, trim, True)
def station(wall='#F6D9A0', roof='#C8483E', trim=CREAM, dr='#1F7F6A', lit=None, snow=False, seed=1):
    """Peron ve istasyon: sağ ortada küçük bina, saat kulesi, lambalar, bank."""
    y0, y1, h = 3.0, 6.2, .72; xa, xb = gx(-9.2, 3), gx(9.4, 3); L = xb - xa; xm = (xa + xb) / 2; r = random.Random(seed)
    box((xm, (y0 + y1) / 2, h / 2), (L, y1 - y0, h), wood('#B5604A', .7, .1, .2), b=.04)
    for i in range(int(L / .5)):
        for k in range(2): box((xa + .25 + i * .5 + (k * .25), y0 - .01, .18 + k * .26), (.46, .05, .22), wood(r.choice(('#B5604A', '#A9543F', '#C06E55')), .7, .1, .15), b=.02)
    box((xm, y0 + .02, h + .02), (L + .14, .34, .13), c_('#FFF3DA'), b=.03)
    n = int(L / .62); cs = [wood(c, .5, .2, .14) for c in ('#E2BE8E', '#D9B07C', '#EBCB9E')]
    for i in range(n): box((xa + (i + .5) * L / n, (y0 + y1) / 2 + .16, h + .02), (L / n - .03, y1 - y0 - .34, .07), r.choice(cs), b=.015)
    for s, x in ((-1, xa), (1, xb)): prism([(0, 0), (s * 1.3, 0), (0, h)], y1 - y0, wood('#B5604A', .7, .1, .2), loc=(x, (y0 + y1) / 2, 0), b=.03)
    if snow: box((xm, y1 - .5, h + .1), (L, 1.0, .1), M('#F6FAFF', .8), b=.05)
    # bina
    X = gx(4.6, 7); house(X, 6.6, 4.6, 2.6, 2.3 + h, wall, roof, lit=lit, trim=trim, dr=None, snow=snow, rh=1.5, seed=seed); 
    with G(X, 6.5, h): door(0, .02, 0, .8, 1.5, dr, trim)
    # saçak
    box((X, 5.7, h + 1.98), (4.9, 1.7, .1), c_(roof), (-7, 0, 0), .03); [(cyl((X + s * 2.2, 5.0, h + .95), .06, 1.9, c_(trim)), ball((X + s * 2.2, 5.0, h + 1.86), .1, brass(), seg=14)) for s in (-1, -.34, .34, 1)]
    for i in range(16): prism([(-.15, 0), (.15, 0), (0, -.2)], .05, c_(trim if i % 2 else roof), loc=(X - 2.35 + i * 4.7 / 15, 4.86, h + 1.88), b=.01)
    # saat kulesi
    with G(X - 1.45, 7.6, 2.3 + h): 
        box((0, 0, 1.5), (1.15, 1.15, 2.2), c_(wall, 'z'), b=.05); box((0, 0, 2.62), (1.4, 1.4, .16), c_(trim), b=.03); lathe([(0, 1.35), (.05, 1.3), (.35, .6), (1.02, 0), (0, 0)], c_(roof), (0, 0, 2.7), 4, False).rotation_euler = (0, 0, pi / 4); ball((0, 0, 4.1), .1, brass(), seg=16)
        cyl((0, -.6, 1.75), .46, .08, brass(), (90, 0, 0), .02); cyl((0, -.64, 1.75), .4, .06, glow('#FFF6DC', .9 if lit else .25, 'street'), (90, 0, 0), .01); line([(0, -.69, 1.75), (0, -.69, 1.9), (0, -.69, 2.06)], .025, '#1F3557'); line([(0, -.69, 1.75), (.08, -.69, 1.7), (.19, -.69, 1.63)], .028, '#1F3557'); [ball((math.sin(a) * .33, -.68, 1.75 + math.cos(a) * .33), .025, '#1F3557', seg=8) for a in np.linspace(0, 2 * pi, 12, endpoint=False)]
    # lambalar, bank, saksılar
    for X_ in (-7.6, -2.4, 8.4):
        x = gx(X_, 5.6)
        with G(x, 5.6, h): lathe([(0, 0), (.16, 0), (.16, .08), (.07, .2), (.05, 1.9), (.1, 1.95), (0, 1.97)], c_('#1F4A40')); ball((0, 0, 2.18), .2, glow('#FFE0A0', 5 if lit else .5, 'street'), seg=20); lathe([(.27, 0), (.22, .06), (.05, .2), (0, .24)], c_('#1F4A40'), loc=(0, 0, 2.3))
        if lit: lamp((x, 5.0, h + 2.1), 60, 'street', .3)
    with G(gx(-5.0, 5.4), 5.5, h): [box((0, k * .16 - .2, .44), (1.7, .13, .06), c_('#2F8FB8'), b=.02) for k in range(3)]; [box((0, .3, .66 + k * .2), (1.7, .06, .14), c_('#2F8FB8'), b=.02) for k in range(2)]; [box((s * .7, 0, .22), (.08, .5, .42), c_('#1F4A40'), b=.02) for s in (-1, 1)]
    for X_ in (-8.6, -3.4, 7.7):
        x = gx(X_, 5.6); lathe([(0, 0), (.2, 0), (.3, .4), (.34, .42), (.34, .5), (0, .46)], wood('#C4653F', .7, .1), loc=(x, 5.4, h))
        with G(0, 0, h + .3): bush(x, 5.4, .55, seed=int(X_ * 10))

# ---- özel parçalar ---------------------------------------------------------
def sheep(x, y, rot=0, s=1):
    with G(x, y, 0, rot, s):
        w = M('#FFFDF6', .9); [ball((math.cos(a) * .32, math.sin(a) * .18, .5 + .1 * math.sin(a * 3)), .24, w, seg=14) for a in np.linspace(0, 2 * pi, 8, endpoint=False)]; ball((0, 0, .6), .32, w, seg=18); ball((-.5, -.04, .72), .17, M('#4A3F3A', .7), (1, .85, 1.1), seg=16); ball((-.45, -.02, .88), .13, w, seg=12); [ball((-.6, -.15 + k * .0, .77), .03, '#FFFFFF', seg=8) for k in (0,)]; [cyl((a, b, .15), .05, .32, M('#4A3F3A', .7)) for a in (-.22, .22) for b in (-.12, .12)]
def windmill(x, y, z=0, s=1, c='#FFF3DA'):
    with G(x, y, z, 0, s):
        lathe([(0, 0), (1.0, 0), (.68, 3.0), (.8, 3.05), (.8, 3.2), (0, 3.2)], c_(c, 'z'), seg=10, sm=False); lathe([(.82, 0), (.6, .55), (.2, .85), (0, .9)], c_('#C8483E'), loc=(0, 0, 3.2)); door(0, -.98, 0, .5, 1.0, '#2F8FB8'); pane(0, -.8, 2.0, .4, .46); cyl((0, -.95, 3.3), .12, .5, brass(), (90, 0, 0))
        for k in range(4):
            with G(0, -1.2, 3.3, 0, 1, ry=k * 90 + 24): box((0, 0, 1.0), (.09, .06, 2.1), raw('#A66A38'), b=.01); box((.24, 0, 1.25), (.42, .03, 1.45), M('#FFFFFF', .8), b=.01); [box((.24, -.02, .62 + i * .32), (.44, .04, .04), raw('#A66A38'), b=.005) for i in range(5)]
def balloon(x, y, z, cs, s=1):
    with G(x, y, z, 0, s):
        for i in range(12):
            a0, a1 = i / 12 * 2 * pi, (i + 1) / 12 * 2 * pi; A = np.array([[(math.cos(a) * rr, math.sin(a) * rr, zz) for rr, zz in [(math.sin(t) * 1.25 * (1 if t < pi / 2 else 1 - .32 * ((t - pi / 2) / (pi / 2)) ** 2) + .14 * (t > 2.9), 1.3 + math.cos(t) * (1.3 if t < pi / 2 else 1.65)) for t in np.linspace(0, 2.95, 26)]] for a in np.linspace(a0, a1, 5)]); kit.grid('bal', A, c_(cs[i % len(cs)], 'z'))
        [line([(math.cos(a) * .28, math.sin(a) * .28, -.36), (math.cos(a) * .25, math.sin(a) * .25, -.62), (math.cos(a) * .22, math.sin(a) * .22, -.9)], .015, '#6B4A2A', 2) for a in (.4, 2, 3.6, 5.2)]; lathe([(0, 0), (.22, 0), (.29, .4), (.32, .42), (.3, .46), (0, .4)], raw('#B97A42'), loc=(0, 0, -1.3))
def sail(x, y, z=0, s=1, c='#E0433F', c2='#FFFFFF'):
    with G(x, y, z, 0, s):
        prism([(-.95, .45), (.85, .45), (.6, .02), (-.6, .02)], .55, c_(c), b=.12); box((-.05, 0, .47), (1.5, .4, .06), raw('#D9A066'), b=.02); cyl((.05, 0, 1.4), .04, 1.95, raw('#A66A38', 'z')); prism([(.12, .62), (.95, .66), (.12, 2.3)], .04, M(c2, .8), b=.01); prism([(-.02, .7), (-.75, .74), (-.02, 1.95)], .04, M('#FFE9B8', .8), b=.01); prism([(.05, 2.32), (-.36, 2.44), (.05, 2.56)], .03, M(c, .7), b=.005)
def palm(x, y, s=1, lean=.4):
    with G(x, y, 0, 0, s):
        P_ = [(lean * t * t, 0, 3.1 * t) for t in np.linspace(0, 1, 9)]; line(P_, [.19 - .008 * i for i in range(9)], raw('#A66A38')); [torus((lean * t * t, 0, 3.1 * t), .165, .03, raw('#8A5230')) for t in np.linspace(.08, .95, 9)]
        for k in range(8):
            a = k / 8 * 2 * pi + .2; A = np.array([[(lean + math.cos(a) * u * 1.5 - math.sin(a) * v * .3 * math.sin(pi * min(1, u * 1.02) ** .7), math.sin(a) * u * 1.5 + math.cos(a) * v * .3 * math.sin(pi * min(1, u * 1.02) ** .7), 3.12 + .5 * math.sin(u * 2.4) - u * u * .95 - abs(v) * .1) for v in np.linspace(-1, 1, 5)] for u in np.linspace(0, 1, 12)]); o = kit.grid('yap', A, M('#3FA557', .55)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .035
        [ball((lean + math.cos(a) * .18, math.sin(a) * .18, 2.98), .13, M('#8A5230', .6), seg=14) for a in (0, 2.1, 4.2)]
def peak(x, y, z, r, h, c='#7F93B2', snow=.42, seed=1):
    """Kar başlıklı oyuncak dağ."""
    rr = random.Random(seed); n = 9; prof = lambda t: r * (1 - t) ** .92
    o = lathe([(prof(t) * (1 + rr.uniform(-.04, .04)), h * t) for t in np.linspace(0, 1, 9)][:-1] + [(0, h)], wood(c, .7, .1, .14, .6, 'z'), (x, y, z), n, False); o.rotation_euler = (0, 0, seed)
    pts = []; m = 36; o = None; A = np.array([[(math.cos(a) * prof(1 - (snow * (.8 + .3 * math.sin(a * 5 + seed) + .16 * math.sin(a * 9))) * u) * 1.09, math.sin(a) * prof(1 - (snow * (.8 + .3 * math.sin(a * 5 + seed) + .16 * math.sin(a * 9))) * u) * 1.09, h * (1 - (snow * (.8 + .3 * math.sin(a * 5 + seed) + .16 * math.sin(a * 9))) * u) + .1) for u in np.linspace(0, 1, 10)] for a in np.linspace(0, 2 * pi, m, endpoint=False)]); k = kit.grid('kar', A, M('#F8FBFF', .7), close_u=True); k.location = (x, y, z); q = k.modifiers.new('s', 'SOLIDIFY'); q.thickness = .12
def snowtree(x, y, s=1, z=0):
    toytree(x, y, z, s, '#2E8A66', 1)
    with G(x, y, z, 0, s): [lathe([(r0 * .98, zz + .1), (r0 * .62, zz + .56), (.13, zz + .98), (0, zz + 1.0)], M('#F8FBFF', .8)) for r0, zz in ((.7, .92), (.56, 1.55), (.42, 2.15))]
def crate(x, y, z, s, c='#C98B4E'):
    with G(x, y, z, 0, s): box((0, 0, .3), (.6, .6, .6), raw(c), b=.03); [box((k * .26, -.31, .3), (.08, .04, .6), raw('#A66A38'), b=.01) for k in (-1, 1)]; [box((0, -.31, .06 + k * .48), (.6, .04, .08), raw('#A66A38'), b=.01) for k in (0, 1)]
def pumpkin(x, y, s=1, z=0):
    with G(x, y, z, 0, s): [ball((math.cos(a) * .16, math.sin(a) * .16, .24), .22, M('#F0822E', .5, coat=.3), (.9, .9, 1.05), seg=16) for a in np.linspace(0, 2 * pi, 8, endpoint=False)]; line([(0, 0, .42), (.02, 0, .52), (.08, 0, .58)], [.05, .04, .035], '#4C7A35')
def tower_block(x, y, w, d, h, c, lit, roof='flat', trim=CREAM, seed=1, z=0):
    r = random.Random(seed); box((x, y + d / 2, z + h / 2), (w, d, h), c_(c, 'z'), b=.05); box((x, y + d / 2, z + h + .06), (w + .2, d + .2, .18), c_(trim), b=.04); nx, nz = max(2, round(w / .72)), max(2, round(h / .9))
    for i in range(nx):
        for j in range(nz):
            X_, Z_ = x - w / 2 + (i + .5) * w / nx, z + (j + .55) * h / nz; on = r.random() < .62; box((X_, y - .02, Z_), (.36, .06, .5), glow(r.choice(('#FFC765', '#FFD98C', '#FFB054')), lit, 'street') if on else M('#3A4A78', .2, coat=.4), b=.01); box((X_, y - .05, Z_ - .3), (.46, .1, .06), c_(trim), b=.01)
    for j in range(nz):
        for k in range(max(1, round(d / .9))): Y_ = y + (k + .5) * d / max(1, round(d / .9)); box((x - w / 2 - .02, Y_, z + (j + .55) * h / nz), (.06, .36, .5), glow('#FFC765', lit, 'street') if r.random() < .55 else M('#3A4A78', .2, coat=.4), b=.01)
    if roof == 'dome': lathe([(w * .36, 0), (w * .36, .3), (w * .3, .62), (w * .16, .9), (.05, 1.02), (0, 1.5)], c_('#2F8FB8'), loc=(x, y + d / 2, z + h + .1)); ball((x, y + d / 2, z + h + 1.6), .08, brass())
    elif roof == 'spire': lathe([(w * .5, 0), (.08, 1.7), (0, 1.75)], c_('#C8483E'), (x, y + d / 2, z + h + .1), 4, False).rotation_euler = (0, 0, pi / 4); ball((x, y + d / 2, z + h + 1.9), .08, brass())
    elif roof == 'tank': cyl((x, y + d / 2, z + h + .75), .42, .8, raw('#A66A38', 'z')); lathe([(.5, 0), (0, .4)], c_('#1F7F6A'), loc=(x, y + d / 2, z + h + 1.15)); [cyl((x + a * .28, y + d / 2 + b * .28, z + h + .2), .04, .4, IRON()) for a in (-1, 1) for b in (-1, 1)]
def garland(p, q, sag, n, cols, lit=0, r=.1):
    P_ = [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, n + 1)]; line(P_, .018, '#5A3A26', 3)
    for i, v in enumerate(P_[1:-1]): c = cols[i % len(cols)]; ball((v[0], v[1], v[2] - r), r, glow(c, lit, 'street') if lit else M(c, .4, coat=.4), (1, 1, 1.15), seg=14)
def flags(p, q, sag, n, cols):
    P_ = [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, n * 2 + 1)]; line(P_, .02, '#FFF3DA', 3)
    for i in range(n): a, b_ = Vector(P_[2 * i]), Vector(P_[2 * i + 2]); prism([(-.2, 0), (.2, 0), (0, -.42)], .02, M(cols[i % len(cols)], .7), loc=(a + b_) / 2, b=.003).rotation_euler = (0, -math.atan2(b_[2] - a[2], b_[0] - a[0]), 0)

# ---- duraklar --------------------------------------------------------------
def village():
    ground('#72B955', '#62AC49', '#8BCB62', '#4E9A3C'); r = random.Random(7); hills(('#7FB6A6', '#79BE7C', '#69B253'), seed=3); station()
    for X, y, w, wall, roof, s in ((-10.6, 9.0, 2.9, '#F4C7B8', '#2F8FB8', 1), (-5.6, 10.6, 3.2, '#FFF0CF', '#C8483E', 2), (-.6, 11.4, 2.6, '#BFE0D2', '#E08A33', 3), (9.4, 10.0, 3.0, '#F6DE9A', '#7A5BB0', 4), (13.0, 9.2, 2.6, '#F4C7B8', '#1F8A6E', 5)): house(gx(X, y), y, w, 2.0, 1.9, wall, roof, seed=s, dr=('#2F8FB8', '#C8483E')[s % 2])
    for X, y, s, k in ((-13.0, 10.5, 1.1, 0), (-8.1, 8.4, 1.0, 2), (-3.2, 9.0, .95, 0), (7.4, 9.0, 1.05, 0), (11.4, 7.6, .9, 2), (1.6, 12.4, 1.1, 1), (-12.4, 5.4, .9, 0)): toytree(gx(X, y), y, 0, s, r.choice(WOODS + ('#E88B3A',)), k)
    fence(gx(-13.6, 7.2), gx(-9.6, 7.2), 7.2); fence(gx(10.0, 6.4), gx(14, 6.4), 6.4); [bush(gx(X, y), y, .8, seed=int(X * 7)) for X, y in ((-11.0, 4.0), (11.2, 3.8), (13.4, 4.4), (-13.6, 3.4))]; flowers(r, 34, ('#FFFFFF', '#FFD35A', '#F06A7A', '#B79BF0'))
def farm():
    ground('#93C152', '#80B345', '#A9CF62', '#5F9E3A'); r = random.Random(3); hills(('#9CC58A', '#A6CC66', '#8ABF50'), seed=11, kinds=(0, 2)); station('#F3E3C4', '#3F8F5A', dr='#C8483E', seed=3)
    for i in range(9):   # ekin sıraları
        y = 9.0 + i * .62; c = ('#E9BE45', '#D9A936', '#7FB347')[i % 3] if i < 6 else '#7FB347'; box((gx(-1.5, y), y, .12), (11, .36, .34), wood(c, .9, 0, .22, 3), b=.1)
    with G(gx(-9.4, 9), 9.0): # ahır
        rd = wood('#C8433A', .5, .3, .1, 1, 'z'); box((0, 1.4, 1.2), (3.8, 2.8, 2.4), rd, b=.05); pr = [(-1.95, 0), (1.95, 0), (1.6, 1.0), (0, 1.75), (-1.6, 1.0)]; prism(pr, 2.8, rd, loc=(0, 1.4, 2.4), b=.03)
        prism([(-2.15, -.1), (-1.98, -.16), (-1.62, .92), (0, 1.62), (1.62, .92), (1.98, -.16), (2.15, -.1), (1.76, 1.08), (0, 1.86), (-1.76, 1.08)], 3.1, c_('#7A8794'), loc=(0, 1.4, 2.4), b=.03); w = c_('#FFF9EC')
        box((0, -.03, .85), (1.7, .06, 1.65), w, b=.02); [box((s * .4, -.07, .85), (.74, .06, 1.5), rd, b=.02) for s in (-1, 1)]; [box((s * .4, -.11, .85), (.1, .03, 1.6), w, (0, s * 27, 0), .01) for s in (-1, 1)]; pane(0, -.03, 2.95, .7, .7, None, '#FFF9EC')
        [box((s * 1.86, -.02, 1.2), (.12, .06, 2.4), w, b=.01) for s in (-1, 1)]
    with G(gx(-6.3, 10.2), 10.6): cyl((0, 0, 1.9), .75, 3.8, wood('#D5DCE2', .4, .4, .05, 1, 'z')); [torus((0, 0, z), .76, .04, STEEL()) for z in (.8, 1.9, 3.0)]; ball((0, 0, 3.8), .76, c_('#C8483E'), (1, 1, .75))
    windmill(gx(10.6, 11.5), 11.5, 0, 1.15); 
    for X, y, s in ((-3.6, 7.9, 1), (-2.4, 8.3, .9), (11.2, 7.4, 1), (12.6, 8.2, .95), (-12.4, 4.6, 1.05)): sheep(gx(X, y), y, r.uniform(-25, 25), s)
    for X, y in ((-12.8, 7.0), (-11.9, 7.3), (9.6, 8.6)): cyl((gx(X, y), y, .48), .48, .8, wood('#E3B84E', .9, 0, .3, 3), (90, 0, 20), .06); torus((gx(X, y), y - .4, .48), .3, .02, '#B98A2E', (90, 0, 20))
    for i in range(11): # günebakanlar
        X = 8.2 + i * .56; y = 6.6 + (i % 2) * .5; x = gx(X, y); line([(x, y, 0), (x + .02, y, .6), (x, y, 1.25)], .04, '#4C8A35'); cyl((x, y - .05, 1.35), .3, .05, M('#FFC928', .6), (75, 0, 0), .02, seg=10); cyl((x, y - .09, 1.36), .16, .06, M('#7A4A22', .8), (75, 0, 0), .02); ball((x + .16, y, .7), .13, M('#5FA743', .8), (1.3, .4, .6), seg=12)
    toytree(gx(13.4, 9.6), 9.6, 0, 1.2, '#57AE4E', 0); toytree(gx(-13.4, 9.8), 9.8, 0, 1.2, '#3E9E5A', 0); fence(gx(-14, 3.6), gx(-10.6, 3.6), 3.6, '#C98B4E', .8); fence(gx(10.6, 4.4), gx(14.2, 4.4), 4.4, '#C98B4E', .8); flowers(r, 22, ('#FFFFFF', '#FFD35A'))
def forest():
    ground('#4E9A50', '#418B46', '#62AC58', '#357A3A', '#9C9A8C', 4); r = random.Random(12); gs = ('#2E7D55', '#2A6E58', '#3F9159', '#4B9C6B'); hills(('#5E9FA0', '#4A9379', '#3F8A5C'), gs, 21, (1,), 15); station('#E7C79A', '#2F6E55', dr='#7A5BB0', seed=5)
    for i in range(46):
        X, y = r.uniform(-14, 14), r.uniform(7.4, 14.2); 
        if 1.2 < X < 7.6 and y < 11.4 or -2.6 < X < 1.2 and y < 8.6: continue
        toytree(gx(X, y), y, 0, r.uniform(.95, 1.55), r.choice(gs), 1)
    for X, y, s in ((-12.6, 3.6, 1.1), (-10.9, 4.6, 1.3), (11.4, 4.2, 1.3), (13.3, 3.4, 1.1), (13.0, 6.2, 1.5)): toytree(gx(X, y), y, 0, s, r.choice(gs), 1)
    for X, y, s, c in ((-1.8, 7.6, 1.6, '#D8413A'), (-1.0, 7.9, 1.05, '#E88B3A'), (-11.8, 2.6, .8, '#D8413A'), (12.2, 2.6, .8, '#D8413A'), (-6.6, 7.4, 1.2, '#D8413A'), (9.4, 7.0, 1.3, '#D8413A'), (10.1, 6.8, .8, '#E88B3A')):
        with G(gx(X, y), y, 0, 0, s): lathe([(0, 0), (.16, 0), (.12, .3), (.13, .5), (0, .5)], M('#FFF3DA', .7)); lathe([(0, .45), (.42, .42), (.46, .5), (.36, .72), (.16, .86), (0, .88)], M(c, .4, coat=.4)); [ball((math.cos(a) * .3, math.sin(a) * .3, .72 - .0), .055, '#FFFFFF', seg=10) for a in np.linspace(3.4, 6.0, 4)]; ball((.02, -.1, .87), .06, '#FFFFFF', seg=10)
    with G(gx(-8.6, 8.4), 8.4): [cyl((k * .5 + (j % 2) * .25, 0, .25 + j * .42), .25, 1.7, raw('#A66A38', 'y'), (90, 0, 0), .03) for j in range(3) for k in range(4 - j)]; [cyl((k * .5 + (j % 2) * .25, -.86, .25 + j * .42), .19, .03, raw('#E9C08A'), (90, 0, 0), .005) for j in range(3) for k in range(4 - j)]
    flowers(r, 20, ('#FFFFFF', '#B79BF0', '#8FD0F0'))
def water(y0, y1, a='#3E9BD0', b='#7CCBE8', z=.02, wave=True, seed=2, x0=-40, x1=40):
    m = noise_mix(mat('su', lin(a), .12, coat=.6), lin(a), lin(b), .5, 3, .35, .75, .25, 3); box(((x0 + x1) / 2, (y0 + y1) / 2, z - .1), (x1 - x0, y1 - y0, .2), m, b=0); r = random.Random(seed)
    for i in range(int((y1 - y0) * 7) if wave else 0): x, y, L = gx(r.uniform(-14, 14), (y0 + y1) / 2), r.uniform(y0 + .3, y1 - .3), r.uniform(.3, .7); line([(x + k * L / 4, y, z + .02 + .03 * math.sin(k * pi / 2)) for k in range(5)], [.008, .03, .035, .03, .008], M('#E8F8FF', .5), 3)
def river():
    ground('#7CBE66', '#6CB158', '#96CE76', '#56A046', seed=6, far=7.6); hills(('#8FBFC9', '#8AC596', '#74B868'), seed=31, kinds=(0, 1, 2)); r = random.Random(9); water(7.4, 13.6); box((0, 14.6, 0), (90, 2.4, .5), wood('#74B868', .8, 0, .1), b=.2); box((0, 7.3, .02), (90, .5, .3), wood('#C9A877', .8, 0, .1), b=.12); station('#D9E6EE', '#2F6FA8', dr='#E08A33', seed=7)
    # taş köprü
    with G(gx(-7.6, 9.6), 10.2, 0):
        st = [wood(c, .75, .05, .12) for c in ('#D8C7A8', '#CDB994', '#E2D4B8')]; top = lambda x: 1.7 + .9 * math.cos(x / 6.2 * pi / 2); arch = [(-6.0, -.1)]
        for cx in (-3.4, 0, 3.4): arch += [(cx - 1.35, -.1)] + [(cx - math.cos(a) * 1.35, math.sin(a) * (1.55 + (.35 if cx == 0 else 0))) for a in np.linspace(.12, pi - .12, 14)] + [(cx + 1.35, -.1)]
        arch += [(6.0, -.1)] + [(x, top(x)) for x in np.linspace(6.0, -6.0, 30)]; prism(arch, 1.7, st[0], b=.04)
        for x in np.linspace(-5.8, 5.8, 30):
            for y in (-.85, .85): box((x, y, top(x) + .16), (.37, .18, .4), r.choice(st), (0, math.degrees(math.sin(x / 6.2 * pi / 2) * .22), 0), .04)
        for cx in (-3.4, 0, 3.4): [box((cx - math.cos(a) * 1.5, -.87, math.sin(a) * (1.72 + (.35 if cx == 0 else 0))), (.3, .08, .2), r.choice(st), (0, math.degrees(a) - 90, 0), .03) for a in np.linspace(.15, pi - .15, 11)]
    sail(gx(1.4, 9.4), 9.0, 0, .85, '#E0433F'); sail(gx(9.8, 9.6), 9.6, 0, 1.1, '#2F7FD6'); sail(gx(12.6, 11.5), 11.8, 0, .8, '#F0822E')
    for X, y in ((-13, 6.7), (-9.8, 6.8), (-2.6, 6.8), (8.6, 6.8), (13.4, 6.8)):
        for k in range(7): x = gx(X, y) + r.uniform(-.5, .5); h = r.uniform(.7, 1.2); line([(x, y, 0), (x + .03, y, h * .6), (x + r.uniform(-.1, .16), y, h)], [.035, .028, .012], '#5A9A45', 3); (cyl((x + .03, y, h * .82), .06, .26, M('#8A5230', .8)) if k % 3 == 0 else None)
    for X, y, s, k in ((-13.2, 4.6, 1.1, 0), (11.6, 4.6, 1.1, 0), (13.6, 5.2, 1.2, 2)): toytree(gx(X, y), y, 0, s, r.choice(WOODS), k)
    [bush(gx(X, y), y, .8, seed=int(X * 5)) for X, y in ((-11.4, 3.9), (12.6, 3.2))]; flowers(r, 26, ('#FFFFFF', '#FFD35A', '#8FD0F0'))
def mountains():
    ground('#EDF4FB', '#DFEAF6', '#F8FCFF', None, '#B9C6D6', 8, 13, 50); r = random.Random(5); hill(19.5, .1, .5, '#CBDCEE', 46); hill(15.5, .2, .42, '#E2EDF8', 50); station('#D9A877', '#2F6FA8', dr='#C8483E', snow=True, seed=9)
    for X, z, rr, h, s in ((-11.2, -1.4, 2.9, 3.9, 1), (-6.6, -1.4, 3.7, 4.9, 2), (-1.4, -1.4, 3.0, 4.0, 3), (4.6, -1.4, 3.4, 4.4, 5), (10.0, -1.4, 3.8, 4.8, 4)): peak(gx(X, 22), 22, z, rr, h, ('#8097B8', '#7489AD')[s % 2], seed=s)
    for i in range(26):
        X, y = r.uniform(-14, 14), r.uniform(8.6, 14.6)
        if 1 < X < 7.8 and y < 11.6: continue
        snowtree(gx(X, y), y, r.uniform(.8, 1.35))
    house(gx(-9.8, 9), 8.2, 3.4, 2.2, 1.9, '#B87A48', '#7A4A2C', snow=True, dr='#C8483E', seed=4); house(gx(10.6, 9), 8.6, 3.0, 2.0, 1.8, '#C98B54', '#7A4A2C', snow=True, dr='#1F7F6A', seed=6)
    with G(gx(-6.0, 7.2), 7.3): # kardan adam
        w = M('#FFFFFF', .85); ball((0, 0, .5), .55, w); ball((0, 0, 1.25), .4, w); ball((0, 0, 1.82), .29, w); line([(0, -.26, 1.82), (0, -.42, 1.8), (0, -.55, 1.78)], [.05, .035, .008], '#F0822E'); [ball((s * .1, -.25, 1.92), .035, '#2A1C18', seg=10) for s in (-1, 1)]; [ball((0, -.38, z), .04, '#2A1C18', seg=10) for z in (1.15, 1.35)]; torus((0, 0, 1.56), .27, .07, M('#D8413A', .85)); cyl((0, 0, 2.12), .3, .05, '#2B2F38'); cyl((0, 0, 2.3), .2, .34, '#2B2F38'); [line([(s * .36, 0, 1.3), (s * .62, -.05, 1.5), (s * .85, -.05, 1.75)], .03, '#7A4A2C') for s in (-1, 1)]
    for X, y, s in ((-12.8, 4.4, 1.1), (11.8, 4.2, 1.1), (13.6, 5.0, 1.3)): snowtree(gx(X, y), y, s)
    for i in range(16): x, y = near(r, r.uniform(-14, 14), -15, 2); ball((x, y, -.12), r.uniform(.35, .7), M('#F4F9FF', .9), (1.6, 1, .5), seg=20)
def autumn():
    ground('#C9A951', '#B99843', '#D8BC68', '#A8842E', seed=12); r = random.Random(4); cs = ('#E07B2C', '#D9542F', '#EFB02F', '#C8463A', '#B9882F'); hills(('#A9A98C', '#D09A55', '#D8A94E'), cs, 51, (0, 2, 0), 13); station('#F7E4BE', '#8A4A7A', dr='#D9542F', seed=11)
    for X, y, s, k in ((-13.2, 9.6, 1.3, 0), (-11.2, 11.4, 1.5, 2), (-9.2, 9.0, 1.15, 0), (-7.0, 11.6, 1.4, 0), (-4.2, 9.4, 1.2, 2), (-1.8, 11.8, 1.4, 0), (8.6, 9.2, 1.2, 0), (10.6, 11.4, 1.5, 2), (12.8, 9.4, 1.3, 0), (-13.0, 4.4, 1.0, 0), (11.9, 4.2, 1.05, 0)): toytree(gx(X, y), y, 0, s, r.choice(cs), k)
    house(gx(-6.2, 8.2), 8.0, 2.6, 1.9, 1.7, '#E8D3A6', '#A8432F', seed=8)
    for X, y, s in ((-10.6, 6.6, 1.3), (-9.9, 6.3, 1.0), (-11.3, 6.2, .9), (8.7, 6.4, 1.3), (9.6, 6.6, 1.0), (-12.0, 2.8, 1.1), (12.8, 2.6, 1.2), (13.5, 2.9, .9), (-.9, 7.2, 1.2), (-1.7, 7.0, .9)): pumpkin(gx(X, y), y, s)
    for i in range(90): x, y = near(r, r.uniform(-14, 14), -16, 2.4); ball((x, y, .02), .1, M(r.choice(cs), .8), (1.4, .8, .22), (0, 0, r.uniform(0, 180)), seg=8)
def seaside():
    ground('#EBCF96', '#E0C086', '#F4DDAB', None, '#FFF6E6', 14, 8.2, 70); r = random.Random(6); water(8.0, 23.0, '#2F9FC8', '#6FD0DC', .03, True, 3); box((0, 8.0, .03), (90, .5, .1), M('#FFFFFF', .8), b=.04); station('#FFFFFF', '#2F8FB8', dr='#F0822E', seed=13)
    # ufukta adalar
    for X, y, s in ((-3.5, 21, 1), (12, 20, .8)): ball((gx(X, y), y, -.2), 1.9 * s, wood('#69B253', .8, 0, .1), (1.5, .8, .8)); [palm(gx(X, y) + a, y - .5, .55 * s, b) for a, b in ((-.6, -.4), (.6, .5))]
    with G(gx(-10.6, 11), 11, 0):  # deniz feneri
        ball((0, 0, -.1), 2.0, wood('#A99C8E', .85, 0, .15), (1.3, 1, .5)); z = .7
        for i in range(5): lathe([(.78 - i * .07, i * .86), (.78 - (i + 1) * .07, (i + 1) * .86)], c_('#E0433F' if i % 2 == 0 else '#FFFFFF', 'z'), loc=(0, 0, z))
        cyl((0, 0, z + 4.36), .62, .14, c_('#FFF3DA')); cyl((0, 0, z + 4.75), .3, .7, glow('#FFE9A8', 1.6, 'street')); [cyl((math.cos(a) * .36, math.sin(a) * .36, z + 4.75), .03, .7, IRON()) for a in np.linspace(0, 2 * pi, 6, endpoint=False)]; lathe([(.5, 0), (.12, .5), (0, .55)], c_('#E0433F'), loc=(0, 0, z + 5.1)); ball((0, 0, z + 5.7), .08, brass())
    for i, c in enumerate(('#F06A7A', '#FFD35A', '#5BB8E8', '#7CC96B')):   # plaj kulübeleri
        with G(gx(8.8 + i * 1.5, 7.0), 7.0): box((0, .5, .85), (1.15, 1.0, 1.5), c_(c, 'z'), b=.03); [box((-.38 + k * .25, -.02, .85), (.1, .03, 1.45), c_('#FFFFFF', 'z'), b=.005) for k in range(4)]; prism([(-.75, 0), (.75, 0), (0, .6)], 1.2, c_('#FFFFFF'), loc=(0, .5, 1.6), b=.03); door(0, -.03, .1, .42, 1.0, '#FFFFFF', c)
    sail(gx(-6.0, 13), 13, 0, 1.2, '#E0433F'); sail(gx(-1.0, 16), 16, 0, 1.0, '#F0822E', '#FFE9B8'); sail(gx(10.0, 13.5), 13.5, 0, 1.2, '#7A5BB0')
    palm(gx(-13.0, 6), 6, 1.15, .7); palm(gx(-8.6, 7.2), 7.2, 1.0, -.5); palm(gx(-.8, 7.2), 7.2, 1.1, -.6); palm(gx(12.6, 3.9), 3.9, 1.1, .6)
    for X, y, a, b in ((-11.4, 4.4, '#E0433F', '#FFFFFF'), (10.9, 3.4, '#2F7FD6', '#FFFFFF')):
        with G(gx(X, y), y, 0, 0, 1, ry=9): cyl((0, 0, .9), .04, 1.8, c_('#FFFFFF')); [kit.grid('sem', np.array([[(math.cos(t) * q * 1.05, math.sin(t) * q * 1.05, 1.95 - q * q * .5) for q in np.linspace(0, 1, 8)] for t in np.linspace(k * pi / 4, (k + 1) * pi / 4, 5)]), M((a, b)[k % 2], .7)).modifiers.new('s', 'SOLIDIFY') for k in range(8)]
        box((gx(X, y) + .9, y - .3, .04), (1.5, .7, .05), M(a, .9), (0, 0, 8), .02)
    ball((gx(-9.6, 3.4), 3.2, .3), .3, M('#FFFFFF', .4, coat=.4)); [ball((gx(-9.6, 3.4) + a, 3.2 - .16, .3 + b), .17, M(c, .4), (1, .8, 1), seg=16) for a, b, c in ((-.1, .1, '#E0433F'), (.12, -.05, '#2F7FD6'))]
    with G(gx(12.0, 2.0), 1.9): s_ = M('#E3BE7E', .95); [cyl((a, b, .28), .2, .56, s_, seg=20) for a in (-.45, .45) for b in (-.2, .3)]; [cyl((a, b, .66), .22, .22, s_, r2=.02, seg=20) for a in (-.45, .45) for b in (-.2, .3)]; box((0, 0, .2), (.9, .5, .4), s_, b=.03)
    for i in range(14): x, y = near(r, r.uniform(-14, 14), -15, 2); [ball((x + math.cos(a) * .09, y + math.sin(a) * .09, .04), .06, M('#F08A6A', .7), (1, 1, .5), seg=8) for a in np.linspace(0, 2 * pi, 5, endpoint=False)]
def paving(cs, n0=-17, n1=2.6, seed=3):
    r = random.Random(seed); ms = [wood(c, .6, .2, .1) for c in cs]; y = n0; k = 0
    while y < n1:
        x = gx(-16, y) + (.5 if k % 2 else 0)
        while x < gx(16, y): box((x + .5, y + .5, .0), (.95, .95, .06), r.choice(ms), b=.03); x += 1.0
        y += 1.0; k += 1
def city(final=False):
    ground('#5F6E9A', '#566590', '#6E7CA8', None, '#8E9AC0', 16, 14.5, 0); paving(('#7986B0', '#7280AA', '#828FB8')); r = random.Random(8); L = 3.2
    hill(24, .4, .7, '#4A4E8C', 71); hill(19.5, .5, .6, '#5A5596', 75); hill(15.6, .5, .4, '#66609F', 79)
    for X, y, w, h, c, k in ((-13.0, 15, 2.6, 5.2, '#6C62A8', 'flat'), (-10.2, 16, 2.4, 7.0, '#4E6FA8', 'spire'), (-7.4, 15, 2.8, 5.6, '#A85A7E', 'dome'), (-4.6, 16.5, 2.2, 7.6, '#5B5FA8', 'tank'), (-1.9, 15, 2.6, 5.0, '#C07A5A', 'flat'), (.9, 16.5, 2.4, 7.4, '#4E7F9E', 'spire'), (3.8, 15.5, 2.8, 6.2, '#8A5BA0', 'dome'), (6.8, 16, 2.4, 7.2, '#A8605A', 'tank'), (9.6, 15, 2.6, 5.4, '#5674B0', 'flat'), (12.4, 16, 2.6, 6.8, '#7A5BA8', 'spire')): tower_block(gx(X, y), 13.2 + (y - 15) * .7, w, 1.4, h * .58 + .35, c, L, k, seed=int(X * 10))
    for X, y, w, h, c, k in ((-12.2, 9.6, 2.8, 3.6, '#D98A5A', 'flat'), (-9.0, 9.2, 2.6, 3.0, '#5FA08E', 'dome'), (-6.0, 9.8, 2.6, 4.0, '#C8607A', 'flat'), (-3.0, 10.2, 2.4, 3.2, '#E0B45A', 'tank'), (9.4, 9.6, 2.8, 3.4, '#5F8FC0', 'flat'), (12.6, 9.4, 2.8, 4.0, '#C8705A', 'dome')): tower_block(gx(X, y), y, w, 2.0, h, c, L, k, seed=int(X * 10) + 3)
    station('#E8C99A', '#7A3F8A', dr='#1F7F6A', lit=3.0, seed=15)
    for X in (-13.2, -11, 11.4, 13.6):
        x = gx(X, 3.8)
        with G(x, 3.8): lathe([(0, 0), (.16, 0), (.16, .1), (.06, .22), (.05, 2.4), (0, 2.42)], IRON()); ball((0, 0, 2.6), .22, glow('#FFDf9A', 5, 'street'), seg=20); lathe([(.28, 0), (.05, .22), (0, .26)], IRON(), loc=(0, 0, 2.74))
        lamp((x, 3.2, 2.5), 50, 'street', .3)
    toytree(gx(-12.1, 5.6), 5.6, 0, 1.0, '#3A7F78', 0); toytree(gx(12.6, 5.6), 5.6, 0, 1.0, '#3A7F78', 0)
def finale():
    """Son istasyon: büyük gar, dönme dolap, çadırlar ve fenerler; gece."""
    ground('#4F6E8A', '#46647F', '#5E7E9A', None, '#8E9AC0', 18, 14.5, 0); paving(('#6E86A6', '#66809F', '#7890B0'), seed=6); r = random.Random(10); hills(('#3F5F94', '#39698A', '#357064'), ('#2A6E68', '#35805F'), 61, (1, 0), 9)
    with G(gx(-9.6, 11.5), 11.5, 0, 0, .8): # dönme dolap
        z = 4.1; R_ = 3.2
        for y in (-.35, .35): torus((0, y, z), R_, .08, c_('#F6BE2C'), (90, 0, 0)); torus((0, y, z), R_ * .62, .05, c_('#EE7FA6'), (90, 0, 0)); [line([(0, y, z), (math.cos(a) * R_ / 2, y, z + math.sin(a) * R_ / 2), (math.cos(a) * R_, y, z + math.sin(a) * R_)], .04, c_('#FFF3DA'), 2) for a in np.linspace(0, 2 * pi, 10, endpoint=False)]; [line([(s * 1.9, y * 1.8, 0), (s * .95, y * 1.4, z / 2), (0, y, z)], .1, c_('#D8413A')) for s in (-1, 1)]
        cyl((0, 0, z), .3, 1.1, brass(), (90, 0, 0))
        for i, a in enumerate(np.linspace(0, 2 * pi, 10, endpoint=False)): x, zz = math.cos(a) * R_, z + math.sin(a) * R_; c = ('#E0433F', '#2F7FD6', '#3FA557', '#F0822E', '#8A5BC4')[i % 5]; lathe([(0, 0), (.3, .0), (.4, .16), (.4, .4), (.36, .4), (0, .3)], c_(c), loc=(x, 0, zz - .78)); lathe([(.46, 0), (.1, .26), (0, .28)], c_(c), loc=(x, 0, zz - .16)); line([(x, 0, zz - .4), (x, 0, zz - .2), (x, 0, zz)], .03, brass())
        [ball((math.cos(a) * (R_ + .02), -.46, z + math.sin(a) * (R_ + .02)), .085, glow(('#FFE08A', '#FF9A8A', '#9ADCFF')[i % 3], 2.2, 'street'), seg=10) for i, a in enumerate(np.linspace(0, 2 * pi, 40, endpoint=False))]
    for X, y, c in ((10.6, 9.6, '#E0433F'), (13.2, 10.4, '#2F7FD6')): # çadırlar
        with G(gx(X, y), y): [kit.grid('cad', np.array([[(math.cos(t) * q, math.sin(t) * q, zz) for q, zz in ((1.25, 0), (1.25, 1.5), (1.4, 1.55), (.75, 2.2), (.08, 3.1))] for t in np.linspace(k * pi / 8, (k + 1) * pi / 8, 4)]), M((c, '#FFF6E2')[k % 2], .7)) for k in range(16)]; ball((0, 0, 3.15), .12, brass()); prism([(0, 0), (.55, .16), (0, .32)], .03, M('#FFD35A', .7), loc=(.02, 0, 3.3), b=.004); cyl((0, 0, 3.35), .025, .5, brass())
    station('#F2D3A0', '#B5344A', dr='#1F7F6A', lit=3.4, seed=17)
    X = gx(4.6, 7); [ball((X - 2.4 + i * .4, 6.2, 4.7 - .0), .09, glow(('#FFE08A', '#FF9A8A', '#9ADCFF', '#B9F0A0')[i % 4], 2.0, 'street'), seg=10) for i in range(13)]
    cs = ('#FFD35A', '#FF7A6A', '#7CC8FF', '#9BE07A', '#FF9FD0')
    P_ = [(gx(-9.0, 3.4), 3.4), (gx(-4.4, 3.4), 3.4), (gx(.2, 3.4), 3.4), (gx(9.2, 3.4), 3.4)]
    for x, y in P_: cyl((x, y, 2.6), .07, 3.8, c_('#FFF3DA')); ball((x, y, 4.55), .16, brass()); lamp((x, y - .6, 3.6), 55, 'street', .5)
    for a, b in zip(P_, P_[1:]): garland((*a, 4.45), (*b, 4.45), .55, 11 if b[0] - a[0] < 6 else 20, cs, 1.7, .15)
    flags((gx(-9, 5.9), 5.9, 5.6), (gx(.2, 5.9), 5.9, 5.6), .5, 14, cs); flags((gx(7.4, 5.9), 5.9, 5.8), (gx(13.4, 8), 8, 5.0), .4, 10, cs)
    for X, y in ((-12.8, 4.6), (11.9, 4.4), (13.7, 4.0)): toytree(gx(X, y), y, 0, 1.0, '#2F8068', 0); [ball((gx(X, y) + math.cos(a) * .8, y - .35 + math.sin(a) * .5, 1.6 + math.sin(a * 2.7) * .6), .07, glow(cs[i % 5], 1.9, 'street'), seg=8) for i, a in enumerate(np.linspace(3.3, 6.1, 9))]
ALL = dict(village=village, farm=farm, forest=forest, river=river, mountains=mountains, autumn=autumn, seaside=seaside, city=city, finale=finale)
def light(name):
    """Akşam ve gece yalnız son iki duraktadır; ötekilerde günün saatini oyun kendi renk perdesiyle verir."""
    if name == 'city': daylight((.30, .26, .62), (.62, .42, .58), .75, .9, (1, .62, .5))
    elif name == 'finale': daylight((.13, .17, .46), (.30, .30, .55), .8, .55, (.62, .72, 1))
    elif name == 'mountains': daylight((.25, .50, .95), (.80, .88, 1), .85, 2.5, (1, .95, .88))
    elif name == 'seaside': daylight((.20, .48, .96), (.88, .88, .92), .95, 2.8, (1, .93, .82))
    elif name == 'autumn': daylight((.26, .46, .86), (.92, .86, .84), .95, 3.0, (1, .86, .66))
    else: daylight()
if __name__ == '__main__':
    out = sys.argv[1]; ppu = float(sys.argv[2]) if len(sys.argv) > 2 else 84; n = int(sys.argv[3]) if len(sys.argv) > 3 else 24; only = sys.argv[4].split(',') if len(sys.argv) > 4 else ALL; os.makedirs(out, exist_ok=True)
    for k in only:
        p = f'{out}/{k}.png'
        if os.path.exists(p): continue
        t = time.time(); begin(n); ALL[k](); light(k); snap(p, X0, X1, Y0, Y1, ppu, 1.05); print('OK', k, round(time.time() - t), flush=True)
