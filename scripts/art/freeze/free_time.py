"""Freeze!: 4. sınıf Free Time ünitesinin etkinlikleri. Duruş, araç ve hareket (folk.py kullanır). Bütün modeller özgün ve koddandır.
Her salonda sekiz etkinlik vardır; sıra rules.ts içindeki HALLS ile aynı olmalıdır."""
from wk import *
HALLS = {2: ('drawing', 'colouring', 'comics', 'cartoons', 'english', 'chess', 'marbles', 'puzzles'), 3: ('football', 'tabletennis', 'volleyball', 'swimming', 'cycling', 'skateboarding', 'karate', 'skipping'), 4: ('kite', 'fishing', 'camping', 'origami', 'hiding', 'music', 'piano', 'guitar')}
W_ = '#FFFFFF'; K = '#2B2038'; RED, YEL, BLU, GRN, ORG, PNK = '#E5484D', '#F7C933', '#3D8BFF', '#4FA845', '#FF9A3D', '#FF8FC0'
def rod(a, b, r, c): a, b = Vector(a), Vector(b); return line([tuple(a), tuple(a.lerp(b, .5)), tuple(b)], r, mm(c))
def leg4(x, y, w, d, h, c): [rod((x + p * w, y + q * d, 0), (x + p * w, y + q * d, h), .035, c) for p in (-1, 1) for q in (-1, 1)]
def star(r, c, loc, d=.02): prism([(math.cos(a) * (r if i % 2 == 0 else r * .5), math.sin(a) * (r if i % 2 == 0 else r * .5)) for i, a in enumerate(np.linspace(pi / 2, 2.5 * pi, 18, endpoint=False))], d, c, loc=loc, b=.003)
def tone(x, z, c, s=1):
    m = M(c, .3, 0, False, .35); ball((x, -.3, z), .075 * s, m, (1.25, .7, .9), seg=18); rod((x + .075 * s, -.3, z), (x + .075 * s, -.3, z + .3 * s), .02, m); rod((x + .075 * s, -.3, z + .3 * s), (x + .19 * s, -.3, z + .19 * s), .024, m)
def pencil(p, c, d=(.16, -.04, .34), r=.05):
    a = Vector(p); d = Vector(d); rod(a + d * .18, a + d, r, c); rod(a, a + d * .2, r * .62, '#F3D2A0'); ball(tuple(a), r * .5, c, seg=12); ball(tuple(a + d), r * 1.02, PNK, seg=14)
def drawing(q, t):
    with G(-.12, -.76, 1.04, 0, 1, rx=-14):
        box((0, .03, 0), (1.0, .05, .8), '#A5673A', b=.03); box((0, -.01, .0), (.9, .03, .7), W_, b=.008); box((0, -.02, .37), (.34, .06, .09), '#8E9DB8', b=.02)
        ink = M(K, .7); y = -.035; poly([(-.3, y, -.24), (-.3, y, .02), (-.12, y, .2), (.06, y, .02), (.06, y, -.24), (-.3, y, -.24)], .016, ink); poly([(-.17, y, -.24), (-.17, y, -.08), (-.07, y, -.08), (-.07, y, -.24)], .013, ink)
        torus((.27, y, .17), .08, .014, ink, (90, 0, 0)); [rod((.27 + math.cos(a) * .11, y, .17 + math.sin(a) * .11), (.27 + math.cos(a) * .15, y, .17 + math.sin(a) * .15), .011, ink) for a in np.linspace(0, 2 * pi, 8, endpoint=False)]
    pencil((q[0] - .1, q[1] - .1, q[2] - .06), YEL)
def colouring(q, t):
    with G(0, -.74, 1.02, 0, 1, rx=-18):
        for s in (-1, 1):
            with G(0, 0, 0, 0, 1, ry=s * 8): box((s * .3, .03, 0), (.6, .05, .74), PNK, b=.03); box((s * .29, -.01, 0), (.54, .05, .66), '#FFFDF4', b=.015)
        y = -.06
        for i, a in enumerate(np.linspace(0, 2 * pi, 6, endpoint=False)): cyl((-.29 + math.cos(a) * .15, y, .05 + math.sin(a) * .15), .085, .02, (RED, ORG, YEL, GRN, BLU, '#8E5BD0')[i], (90, 0, 0), b=.003)
        cyl((-.29, y - .012, .05), .08, .02, YEL, (90, 0, 0), b=.003); rod((-.29, y, -.12), (-.29, y, -.28), .022, GRN)
        prism([(.1, -.22), (.32, .2), (.52, -.22)], .015, W_, loc=(0, y, .02), b=0); poly([(.1, y - .01, -.2), (.31, y - .01, .22), (.52, y - .01, -.2), (.1, y - .01, -.2)], .016, K); prism([(.14, -.17), (.27, .08), (.36, .08), (.36 + .1 * math.sin(2 * pi * t), -.17)], .015, RED, loc=(0, y - .008, 0), b=0)
    [rod((-.95 + i * .17, -.7, .5 + .03 * (i % 2)), (-.95 + i * .17, -.7, .82 + .03 * (i % 2)), .055, c) for i, c in enumerate((BLU, GRN, ORG))]; box((-.78, -.72, .52), (.6, .2, .28), YEL, b=.03)
    a = Vector((q[0] - .08, q[1] - .1, q[2] - .06)); d = Vector((.12, -.03, .26)); rod(a + d * .3, a + d, .062, RED); rod(a, a + d * .35, .038, RED)
def comics(t):
    with G(0, -.74, 1.08, 0, 1, rx=-10):
        for s, c in ((-1, BLU), (1, YEL)):
            with G(0, 0, 0, 0, 1, ry=s * 6): box((s * .37, .0, 0), (.72, .05, .86), c, b=.015); box((s * .36, .05, 0), (.66, .05, .8), '#FFF8E8', b=.01)
        y = -.05; star(.31, RED, (.38, y, .08)); star(.22, W_, (.38, y - .015, .08)); text('POW!', (.38, y - .04, .08), .17, K); box((.38, y, -.32), (.5, .02, .1), BLU, b=.01)
        box((-.38, y, .23), (.58, .02, .28), W_, b=.02); text('HA HA', (-.38, y - .02, .23), .16, K); ball((-.52, y, -.16), .13, ORG, (1, .3, 1), seg=24); [ball((-.56 + .08 * i, y - .045, -.13), .02, K, seg=10) for i in (0, 1)]; ball((-.24, y, -.2), .15, GRN, (1, .3, 1), seg=24); [ball((-.28 + .08 * i, y - .05, -.17), .022, K, seg=10) for i in (0, 1)]
def cartoons(t):
    with G(.84, -.35, 0, -14, 1):
        leg4(0, 0, .3, .16, .62, '#7A4A2A'); box((0, 0, .66), (.84, .5, .08), '#A5673A', b=.02); box((0, 0, 1.1), (.92, .5, .78), ORG, b=.09); box((-.08, -.25, 1.12), (.64, .04, .56), M('#8FE0FF', .3, 0, False, .55), b=.05); [cyl((.35, -.26, 1.28 - i * .17), .05, .05, W_, (90, 0, 0)) for i in (0, 1)]
        rod((0, 0, 1.48), (-.24, 0, 1.86), .02, '#5D6C8C'); rod((0, 0, 1.48), (.24, 0, 1.86), .02, '#5D6C8C'); [ball((q * .24, 0, 1.87), .045, RED, seg=14) for q in (-1, 1)]
        b = .05 * math.sin(2 * pi * t); e = M(YEL, .6, 0, False, .3); ball((-.08, -.27, 1.08 + b), .17, e, (1.05, .2, .95), seg=28); [prism([(-.06, 0), (.06, 0), (s * .03, .13)], .03, e, loc=(-.08 + s * .1, -.285, 1.2 + b), b=.004) for s in (-1, 1)]; [ball((-.08 + s * .065, -.31, 1.12 + b), .03, K, (1, .4, 1.3), seg=12) for s in (-1, 1)]; ball((-.08, -.31, 1.03 + b), .05, RED, (1.2, .3, .7), seg=14)
    with G(-.5, -.72, 1.14, 0, 1, rx=-20): box((0, 0, 0), (.15, .08, .36), K, b=.03); [ball((0, -.05, .1 - i * .08), .028, c, seg=10) for i, c in enumerate((RED, W_, W_))]
def english(t):
    with G(0, -.72, 1.06, 0, 1, rx=-8, ry=4 * math.sin(2 * pi * t)): box((0, .02, 0), (1.3, .07, .74), '#A5673A', b=.03); box((0, -.02, 0), (1.18, .05, .62), '#2E7D57', b=.01); text('ABC', (0, -.055, .0), .5, '#FFFFFF')
    b = .04 * math.sin(2 * pi * t); ball((1.0, -.2, 2.62 + b), .36, W_, (1.15, .3, .85), seg=36); prism([(-.1, 0), (.12, .06), (-.24, -.3)], .08, W_, loc=(.86, -.2, 2.42 + b), b=.01); text('Hello!', (1.0, -.34, 2.62 + b), .25, K)
def chessman(x, z, c, k, y=-.72):
    c = M(c, .35); lathe([(0, 0), (.1, 0), (.1, .04), (.055, .08), (.04, .22), (.075, .25), (0, .27)], c, (x, y, z), 20)
    if k == 'pawn': ball((x, y, z + .3), .07, c, seg=18)
    elif k == 'king': lathe([(.045, 0), (.085, .16), (0, .18)], c, (x, y, z + .25), 20); rod((x, y, z + .42), (x, y, z + .56), .022, c); rod((x - .06, y, z + .5), (x + .06, y, z + .5), .022, c)
    else: prism([(-.07, 0), (.08, 0), (.05, .14), (.09, .25), (.02, .3), (-.03, .28), (-.14, .19), (-.12, .12), (-.03, .13)], .07, c, loc=(x, y, z + .25), b=.015)
def chess(q, t):
    leg4(0, -.72, .5, .2, .78, '#7A4A2A')
    with G(0, -.74, .84, 0, 1, rx=28):
        box((0, 0, 0), (1.36, .8, .09), '#7A4A2A', b=.03)
        for i in range(8):
            for j in range(4): box((-.56 + i * .16, -.24 + j * .16, .05), (.158, .158, .03), '#FFF3D6' if (i + j) % 2 else '#5B3A26', b=0)
    chessman(-.5, .82, W_, 'king', -.66); chessman(-.24, .72, W_, 'pawn', -.84); chessman(.52, .82, K, 'king', -.66); chessman(.18, .72, K, 'pawn', -.84); chessman(q[0] - .02, q[2] - .42, W_, 'knight', q[1] - .12)
def marbles(q, t):
    g = lambda p, r, c, d: (ball(p, r, M(c, .08, 0, False, .12, 1), seg=30), torus(p, r * .98, r * .13, d, (62, 24, 0)))
    for x, y, c, d in ((-.74, -.6, BLU, W_), (-.4, -.78, RED, YEL), (-.04, -.84, GRN, W_), (-1.0, -.4, ORG, W_)): g((x, y, .17), .15, c, d)
    k = (t * 1.0) % 1; g((q[0] - .02 - .3 * k, q[1] - .1 - .1 * k, max(.15, q[2] - .06 - 1.2 * k * k)), .15, '#8E5BD0', YEL)
def piece(c, tabs):
    """Yapboz parçası: tabs = sağ, üst, sol, alt (1 çıkıntı, -1 girinti, 0 düz)"""
    s, P_ = .21, []
    for i, k in enumerate(tabs):
        a = pi / 2 * i; ca, sa = math.cos(a), math.sin(a); e = [(s, -s)] + ([] if not k else [(s + k * (.045 + .062 * math.cos(u)) if 1 else 0, .07 * math.sin(u)) for u in np.linspace(-2.5, 2.5, 11)]); P_ += [(x * ca - y * sa, x * sa + y * ca) for x, y in e]
    return prism(P_, .09, M(c, .45), b=.012)
def puzzles(q, t):
    with G(-.1, -.72, 1.04, 0, 1, rx=-12):
        box((0, .07, 0), (1.08, .05, 1.0), '#A5673A', b=.03)
        for x, z, c, k in ((-.21, .21, RED, (1, 0, 0, -1)), (-.21, -.21, YEL, (-1, 1, 0, 0)), (.21, -.21, GRN, (0, 1, 1, 0))): piece(c, k).location = (x, -.01, z)
    o = piece(BLU, (0, 0, -1, -1)); o.location = (q[0] - .12, q[1] - .12, q[2] + .04); o.rotation_euler = (math.radians(-12), math.radians(12 * math.sin(2 * pi * t)), 0)
def soccer(p, r, spin=0):
    with G(*p, 0, 1, ry=spin):
        ball((0, 0, 0), r, M(W_, .35), seg=40); f = (1 + 5 ** .5) / 2
        for v in [Vector(x).normalized() for a in (-1, 1) for b in (-f, f) for x in ((0, a, b), (a, b, 0), (b, 0, a))]:
            o = cyl(tuple(v * r * .985), r * .33, r * .06, K, b=0, seg=5); o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
def football(p, t): soccer(p, .24, 300 * t)
def bat(p, c): cyl((p[0], p[1] - .05, p[2] + .28), .23, .05, c, (90, 0, 0), b=.02); cyl((p[0], p[1] - .02, p[2] + .28), .235, .03, '#D9A566', (90, 0, 0), b=.01); rod((p[0], p[1] - .03, p[2] - .1), (p[0], p[1] - .03, p[2] + .1), .045, '#D9A566')
def tabletennis(q, t):
    [rod((-.05 + s * .98, -.7, .1), (-.05 + s * .98, -.7, .62), .045, '#42506B') for s in (-1, 1)]
    with G(-.05, -.84, .66, 0, 1, rx=24): box((0, 0, 0), (2.3, .72, .07), '#2C7A5B', b=.015); box((0, 0, .04), (2.3, .035, .02), W_, b=0); [box((0, y, .04), (2.3, .04, .02), W_, b=0) for y in (-.33, .33)]
    rod((-.45, -1.18, .56), (-.45, -1.18, .92), .025, K); box((-.45, -.92, .84), (.03, .6, .26), '#DCE4F0', b=0); box((-.45, -.92, .97), (.045, .62, .04), W_, b=0); bat(q, RED); k = abs(math.cos(pi * t)); ball((.48 - 1.35 * abs(2 * t - 1) * .9 + .1, -1.05, .84 + .75 * (1 - (2 * k - 1) ** 2)), .075, W_, seg=20)
def volleyball(p, t, z):
    with G(0, 0, -z): net()
    with G(*p, 0, 1, ry=200 * t):
        ball((0, 0, 0), .31, M(YEL, .45), seg=40); [torus((0, 0, 0), .307, .02, W_, r) for r in ((90, 0, 0), (0, 90, 0), (0, 0, 0))]
        for v, c in (((1, -1, 1), BLU), ((-1, -1, -1), BLU), ((1, 1, -1), BLU), ((-1, 1, 1), BLU)): d = Vector(v).normalized(); ball(tuple(d * .075), .25, M(c, .45), seg=32)
def net():
    [rod((s * 1.3, .5, -.05), (s * 1.3, .5, 2.75), .045, '#5D6C8C') for s in (-1, 1)]; [rod((-1.3, .5, z), (1.3, .5, z), .022 if 1.8 < z < 2.6 else .035, W_) for z in np.linspace(1.75, 2.65, 6)]; [rod((x, .5, 1.75), (x, .5, 2.65), .016, W_) for x in np.linspace(-1.2, 1.2, 14)]
def swimming(t):
    for i, (y, z, c) in enumerate(((.1, 1.02, '#2B8FD6'), (-.42, .9, '#46B4EE'), (-.72, .74, '#7FD3F7'))):
        x = np.linspace(-1.3, 1.3, 49); w = [z + .07 * math.sin(a * 5.2 + i * 2 + 2 * pi * t * (1 if i % 2 else -1)) for a in x]; prism([(-1.3, .06)] + list(zip(x, w)) + [(1.3, .06)], .12, M(c, .18, 0, False, .06, .6), loc=(0, y, 0), b=.02)
    [ball((s * (.62 + .1 * k), -.55, 1.06 + .16 * k + .06 * math.sin(6.28 * (t + .2 * k))), .05 - .008 * k, '#E6F8FF', seg=12) for s in (-1, 1) for k in range(3)]; torus((0, -.02, 1.08), .52, .12, RED); [torus((math.cos(a) * .52, -.02 + math.sin(a) * .52, 1.08), .118, .022, W_, (90, 0, math.degrees(a))) for a in np.linspace(0, 2 * pi, 8, endpoint=False)]
def goggles(z, y, dx): [(torus((s * dx, y - .06, z), .165, .035, M(BLU, .3), (90, 0, 0)), cyl((s * dx, y - .05, z), .15, .02, M('#BFEFFF', .05, 0, .28), (90, 0, 0))) for s in (-1, 1)]; line([(-.02, y - .09, z + .02), (0, y - .1, z + .03), (.02, y - .09, z + .02)], .03, BLU); [line([(s * (dx + .15), y - .05, z), (s * .44, y + .16, z + .02), (s * .53, y + .45, z + .03)], .03, BLU) for s in (-1, 1)]
def bike(t):
    c = M(RED, .35)
    for y in (-.78, .62):
        torus((0, y, .44), .4, .055, K, (0, 90, 0)); torus((0, y, .44), .35, .018, '#C9CEDA', (0, 90, 0)); [rod((0, y - math.cos(a + 6.28 * t) * .34, .44 - math.sin(a + 6.28 * t) * .34), (0, y + math.cos(a + 6.28 * t) * .34, .44 + math.sin(a + 6.28 * t) * .34), .01, '#C9CEDA') for a in np.linspace(0, pi, 5, endpoint=False)]
    [rod(a, b, .045, c) for a, b in (((0, -.62, .98), (0, -.05, .42)), ((0, -.62, .98), (0, .2, .95)), ((0, .2, .95), (0, -.05, .42)), ((0, .2, .95), (0, .62, .44)), ((0, -.05, .42), (0, .62, .44)), ((0, -.6, 1.2), (0, -.78, .44)))]; rod((-.36, -.6, 1.26), (.36, -.6, 1.26), .04, K); ball((0, .2, 1.02), .15, K, (.9, 1.4, .4), seg=20); a = 2 * pi * t; [rod((s * .12, -.05, .42), (s * .12, -.05 + s * .18 * math.cos(a), .42 + s * .18 * math.sin(a)), .03, '#5D6C8C') for s in (-1, 1)]
    ball((0, -.72, 1.3), .1, M('#FFF1A8', .2, 0, False, 1.5), seg=18)
def board():
    o = prism([(-.86, .1), (-.66, 0), (.66, 0), (.86, .1), (.86, .16), (.66, .06), (-.66, .06), (-.86, .16)], .42, M('#8E5BD0', .5), loc=(0, -.06, .16), b=.02); [(cyl((x, y - .06, .08), .1, .09, YEL, (90, 0, 0), b=.02)) for x in (-.52, .52) for y in (-.18, .18)]; box((0, -.28, .19), (1.0, .02, .03), YEL, b=0)
def karate(k):
    torus((0, 0, .98), .45, .05, K); ball((0, -.47, .97), .075, K, seg=16); [rod((0, -.48, .95), (s * .12, -.52, .68), .035, K) for s in (-1, 1)]
    with G(1.22, -.3, 1.02, 0, 1): 
        w = M('#D9A566', .7); [prism([(-.06, 0), (.06, .03), (.06, .46), (-.06, .46)], .44, w, loc=(.0 + .1 * k * s, 0, (.02 + .1 * k) * 1), b=.01).__setattr__('rotation_euler', (0, math.radians(26 * k * s + (0 if s > 0 else 180)), 0)) for s in (1, -1)]
        if k > .6: [star(.05, YEL, (-.22 - .1 * math.cos(a), -.2, .02 + .42 * math.sin(a)), .03) for a in (-1.2, -.6, .6, 1.2)]
def rope(l, r, t):
    a = 2 * pi * t; P_ = []
    for u in np.linspace(0, pi, 23): h = math.sin(u) ** .8; k = 1.98 if math.sin(a) > 0 else 1.12; P_.append((l[0] + (r[0] - l[0]) * u / pi + math.cos(u) * -.12 * h, l[1] - math.cos(a) * 1.0 * h, l[2] + math.sin(a) * k * h))
    line(P_, .032, M(PNK, .5)); [rod((q[0] - s * .02, q[1] - .02, q[2] - .02), (q[0] + s * .15, q[1] - .02, q[2] + .02), .05, BLU) for q, s in ((l, -1), (r, 1))]
def kite(h, t):
    s = math.sin(2 * pi * t); x, z = .86 + .05 * s, 2.86 + .06 * s; D = [(0, .5), (.38, .08), (0, -.52), (-.38, .08)]
    with G(x, -.25, z, 0, 1, ry=16 + 9 * s):
        for i, c in enumerate((RED, YEL, BLU, GRN)): prism([(0, .08), D[(i + 1) % 4] if 0 else D[i], D[(i + 1) % 4]], .04, M(c, .6), b=.004)
        poly([(p, -.03, q) for p, q in D + D[:1]], .02, W_); line([(.1 * math.sin(k * 1.3 + 6.28 * t), 0, -.52 - k * .11) for k in range(7)], .018, W_); [prism([(-.09, -.05), (.09, .05), (.09, -.05), (-.09, .05)], .02, (YEL, RED, BLU)[k], loc=(.1 * math.sin((1.5 + 2 * k) * 1.3 + 6.28 * t), -.02, -.68 - k * .22), b=0) for k in range(3)]
    line([tuple(h), ((h[0] + x) / 2 + .06, -.36, (h[2] + z) / 2 - .06), (x, -.28, z)], .014, W_)
def fish(p, c, t):
    with G(*p, 0, 1, ry=8 * math.sin(6.28 * t)): m = M(c, .35); ball((0, 0, -.2), .17, m, (.72, .5, 1.35), seg=30); prism([(0, 0), (.17, -.2), (0, -.14), (-.17, -.2)], .06, m, loc=(0, 0, -.38), b=.015); [ball((s * .065, -.075, -.1), .04, W_, seg=14) for s in (-1, 1)]; [ball((s * .065, -.11, -.1), .02, K, seg=10) for s in (-1, 1)]; [line([(-.09, -.07, z), (0, -.1, z - .03), (.09, -.07, z)], .012, W_) for z in (-.22, -.3)]
def fishing(l, r, t):
    b = .1 * math.sin(2 * pi * t); d = Vector(r) - Vector(l); tip = Vector((1.12, -.6, 2.72 + b * .4)); rod((l[0] - .1, l[1], l[2] - .12), r, .045, '#7A4A2A'); line([tuple(r), tuple(Vector(r).lerp(tip, .5) + Vector((0, 0, .12))), tuple(tip)], [.035, .026, .014], '#C98B4A'); cyl((r[0] - .1, r[1] - .1, r[2] - .14), .09, .08, '#8E9DB8', (90, 0, 0)); rod(tip, (1.12, -.6, 1.55 + b), .011, W_); fish((1.12, -.6, 1.6 + b), ORG, t)
    lathe([(0, 0), (.24, 0), (.3, .44), (.27, .44), (.22, .06), (0, .06)], M(BLU, .4), (-.98, -.4, 0), 32); cyl((-.98, -.4, .37), .26, .03, '#7FD3F7', b=0); prism([(-.13, -.1), (.13, -.1), (0, .16)], .05, ORG, loc=(-.98, -.42, .5), b=.015)
def camping(h, t):
    c = M(ORG, .75); prism([(-.68, 0), (.68, 0), (0, 1.32)], 1.0, c, loc=(.78, .55, 0), b=.02); prism([(-.3, 0), (.3, 0), (0, .95)], .03, '#5B3A26', loc=(.78, .035, 0), b=0); prism([(-.34, 0), (-.05, 0), (0, .98)], .05, YEL, loc=(.78, .02, 0), b=.01); prism([(.34, 0), (.05, 0), (0, .98)], .05, YEL, loc=(.78, .02, 0), b=.01)
    [rod((-.98 + math.cos(a) * .3, -.45 + math.sin(a) * .2, .07), (-.98 - math.cos(a) * .3, -.45 - math.sin(a) * .2, .14), .065, '#7A4A2A') for a in (.5, 1.6, 2.7)]; f = 1 + .12 * math.sin(6.28 * t); g = .05 * math.sin(12.56 * t)
    for r, z, c, e in ((.24, .72 * f, '#FF7A2B', 1.4), (.15, .48 / f, '#FFD35A', 2.2)): lathe([(0, 0), (r * .8, .05), (r, z * .3), (r * .55, z * .65), (0, z)], M(c, .5, 0, False, e), (-.98 + g, -.5 - (.12 if r < .2 else 0), .12), 24)
    p = (-.93, -.66, 1.06 + .03 * math.sin(6.28 * t)); rod(h, p, .02, '#7A4A2A'); cyl(p, .085, .15, '#FFF6EE', (0, 60, 0), b=.04)
def origami(t):
    f = math.sin(2 * pi * t); a, b, d = M('#FF9CC0', .7), M('#FF6F9F', .7), M('#FFC7DB', .7)
    with G(.04, -.82, 1.06 + .03 * f, 0, 1.15):   # turna, yandan
        prism([(.12, .0), (.5, .42), (.2, .14)], .05, b, loc=(0, .06, 0), b=.003); prism([(-.12, .0), (-.42, .4), (-.24, .02)], .05, b, loc=(0, .02, 0), b=.003); prism([(-.42, .4), (-.62, .27), (-.37, .3)], .05, '#FFFFFF', loc=(0, .0, 0), b=.003)
        prism([(-.3, .06), (0, .16), (.3, .06), (.0, -.2)], .12, a, b=.004); prism([(-.2, .05), (.2, .05), (.12, .46 + .1 * f)], .04, b, loc=(.0, .09, 0), b=.003); prism([(-.22, .04), (.16, .04), (-.06, -.36 - .1 * f)], .04, d, loc=(0, -.09, 0), b=.003)
    for x, c in ((-1.05, '#7FD3F7'), (1.05, YEL)): prism([(-.3, .24), (0, .06), (.3, .24), (.18, 0), (-.18, 0)], .16, M(c, .7), loc=(x, -.4, 0), b=.004); prism([(-.13, .1), (.13, .1), (0, .44)], .06, W_, loc=(x, -.4, 0), b=.004)
def hiding(t):
    n = int(t * 6 + .01) // 2; [text(str(i + 1), ((-1.08, 0, 1.08)[i], -.35, (2.5, 3.06, 2.5)[i] + (.06 if i == n else 0)), .62 if i == n else .4, M((RED, YEL, BLU)[i], .4, 0, False, .5), d=.04) for i in range(3)]
    for x, y, r in ((.72, -.3, .3), (1.02, -.4, .34), (1.26, -.25, .22), (.95, -.1, .36)): ball((x, y, r * .8), r, M(GRN, .85), seg=24)
    b = .74 + .06 * math.sin(6.28 * t); ball((.98, -.12, b), .2, '#D99A6C', seg=26); ball((.98, -.08, b + .07), .205, '#7A3E22', (1, 1, .85), seg=26); [(ball((.98 + s * .07, -.31, b + .02), .036, W_, seg=12), ball((.98 + s * .07, -.34, b + .02), .02, K, seg=10)) for s in (-1, 1)]
def phones(c=.0):
    m = M(RED, .3); [(cyl((s * .57, -.02, .4), .2, .16, m, (0, 90, 0), b=.05), cyl((s * .66, -.02, .4), .12, .05, W_, (0, 90, 0), b=.015)) for s in (-1, 1)]; line([(math.cos(a) * .62, -.04 + c, .42 + math.sin(a) * .66) for a in np.linspace(0, pi, 17)], .055, m)
def music(l, t):
    with G(l[0], l[1] - .1, l[2] + .12, 0, 1, rx=-14): box((0, 0, 0), (.24, .06, .42), K, b=.03); box((0, -.03, .02), (.2, .02, .32), M('#7FD3F7', .3, 0, False, .5), b=.01)
    s, c = math.sin(6.28 * t), math.cos(6.28 * t); tone(-1.12 + .05 * c, 2.3 + .1 * s, YEL, 1.5); tone(1.0 - .05 * c, 2.55 - .1 * s, BLU, 1.4); tone(1.12 + .04 * s, 1.75 + .08 * c, PNK, 1.3)
def piano(t):
    [rod((s * .62, -.6, 0), (-s * .5, -.6, .82), .045, K) for s in (-1, 1)]
    with G(0, -.68, .98, 0, 1, rx=42):
        box((0, 0, 0), (2.1, .62, .16), K, b=.04); d = int(t * 6 + .01)
        for i in range(14): box((-.91 + i * .14, -.07, .08 - (.03 if i in ((d * 2 + 1) % 7, 7 + (d * 3) % 7) else 0)), (.13, .4, .07), W_, b=.008)
        for i in range(13):
            if i % 7 not in (2, 6): box((-.84 + i * .14, .03, .13), (.075, .22, .06), K, b=.008)
        [ball((-.8 + i * .15, .23, .08), .03, c, seg=10) for i, c in enumerate((RED, YEL, GRN))]
    s = math.sin(6.28 * t); tone(-1.14, 2.3 + .08 * s, PNK, 1.4); tone(1.0, 2.45 - .08 * s, YEL, 1.4)
def guitar(q, t):
    with G(-.08, -.6, .98, 0, 1, ry=-24):
        w = M('#E2933F', .3, 0, False, 0, .5); [cyl((x, 0, 0), r, .16, w, (90, 0, 0), b=.03, seg=48) for x, r in ((-.32, .33), (.08, .25), (-.12, .22))]; [cyl((x, .0, 0), r, .13, '#7A4A2A', (90, 0, 0), b=.01, seg=48) for x, r in ((-.32, .345), (.08, .265))]; cyl((-.1, -.085, 0), .1, .01, K, (90, 0, 0), b=0); box((-.44, -.09, 0), (.07, .04, .24), '#5B3A26', b=.01)
        box((.66, -.05, 0), (.92, .08, .1), '#5B3A26', b=.01); [box((.4 + i * .13, -.095, 0), (.014, .01, .1), '#E9D9A8', b=0) for i in range(6)]; box((1.2, -.05, 0), (.24, .08, .17), '#7A4A2A', b=.02); [ball((1.13 + i * .09, -.05, s * .11), .03, W_, seg=10) for i in range(2) for s in (-1, 1)]; [rod((-.44, -.115, z), (1.2, -.115, z), .006, W_) for z in (-.03, -.01, .01, .03)]
    s = math.sin(6.28 * t); tone(-1.1, 2.1 + .08 * s, YEL, 1.4)
def pose(act, t):
    """folk.pose'un varsayılanları üstüne yazılacak alanlar."""
    a = 2 * pi * t; s, c = math.sin(a), math.cos(a)
    if act == 'drawing': q = (.34 + .14 * c, -.86, 1.08 + .1 * s); return dict(hl=(-.62, -.66, .92), hr=q, eye='down', head=5 + 3 * c, extra=lambda: drawing(q, t))
    if act == 'colouring': q = (.34 + .13 * s, -.88, 1.02 + .04 * c); return dict(hl=(-.6, -.66, .98), hr=q, eye='down', head=-5 + 3 * s, extra=lambda: colouring(q, t))
    if act == 'comics': k = max(0, s); return dict(hl=(-.72, -.5, 1.0), hr=(.72, -.5, 1.0), eye='down', mouth='big' if s > -.2 else 'open', head=6 * s, z=.03 * k, extra=lambda: comics(t))
    if act == 'cartoons': return dict(hl=(-.5, -.62, 1.02), hr=(.44, -.42, .86), turn=14, eye='open', mouth='big' if s > -.3 else 'smile', head=7 * s, z=.03 * abs(s), extra=lambda: G_(-14, lambda: cartoons(t)))
    if act == 'english': return dict(hl=(-.7, -.5, 1.02 - .05 * s), hr=(.7, -.5, 1.02 + .05 * s), mouth='big' if s > 0 else 'open', head=5 * s, extra=lambda: english(t))
    if act == 'chess': k = .5 + .5 * s; q = (.0 + .26 * c, -.72, 1.36 + .14 * k); return dict(hl=(-.62, -.4, 1.0), hr=q, eye='down', mouth='flat', head=-6 + 3 * c, extra=lambda: chess(q, t))
    if act == 'marbles': q = (.46, -.7, .86); return dict(z=-.3, hl=(-.62, -.35, .52), hr=q, fl=(-.44, -.1, .1), fr=(.44, -.1, .1), eye='down', head=-8 + 2 * s, tilt=3, extra=lambda: G_(0, lambda: marbles((q[0], q[1], q[2]), t), .3))
    if act == 'puzzles': k = .5 + .5 * c; q = (.36 + .18 * k, -.84, 1.22 + .1 * k); return dict(hl=(-.64, -.6, .9), hr=q, eye='down', head=-4, mouth='smile' if k > .4 else 'open', extra=lambda: puzzles(q, t))
    if act == 'football': h = abs(s); return dict(fr=(.42, -.5, .2 + .24 * (1 - h)), hl=(-.86, -.1, 1.2 + .1 * c), hr=(.86, -.1, 1.0 - .1 * c), tilt=-6, head=5, eye='down' if h < .5 else 'open', mouth='big', extra=lambda: football((.66, -.75, .62 + .72 * h), t))
    if act == 'tabletennis': q = (.72 - .16 * c, -.6, 1.12 + .14 * abs(c)); return dict(hr=q, hl=(-.74, -.3, 1.08), head=-6 * c, mouth='open', extra=lambda: tabletennis(q, t))
    if act == 'volleyball': h = abs(s); return dict(hl=(-.6, -.3, 2.12), hr=(.6, -.3, 2.12), z=.12 * (1 - h), fl=(-.27, -.02, .1 + .12 * (1 - h)), fr=(.27, -.02, .1 + .12 * (1 - h)), mouth='big', extra=lambda: volleyball((0, -.62, 2.62 + .3 * h - .12 * (1 - h)), t, .12 * (1 - h)))
    if act == 'swimming': return dict(hl=(-.86 - .0 * s, -.35, 1.35 + .62 * s), hr=(.86, -.35, 1.35 - .62 * s), z=.05 * c, head=-8 * s, mouth='o' if s > 0 else 'big', gog=1, extra=lambda: G_(0, lambda: swimming(t), -.05 * c))
    if act == 'cycling': y, z = .18 * c, .18 * s; return dict(turn=52, z=.36, hl=(-.34, -.6, 1.3), hr=(.34, -.6, 1.3), fl=(-.2, -.05 - y, .34 - z), fr=(.2, -.05 + y, .34 + z), mouth='big', head=4 * s, extra=lambda: G_(0, lambda: bike(t), -.36))
    if act == 'skateboarding': h = max(0, s) * .16; return dict(z=.2 + h, hl=(-.9, -.1, 1.3 + .3 * s), hr=(.9, -.1, 1.3 - .3 * s), fl=(-.42, -.06, .3 + h), fr=(.42, -.06, .3 + h), tilt=10 * c, head=-8 * c, mouth='big', extra=lambda: G_(0, board, -.2))
    if act == 'karate': k = abs(s); return dict(hl=(-.5, -.6, 1.3), hr=(.3 + .1 * k, -.62, 1.2), fr=(.3 + .72 * k, -.3, .1 + .84 * k), tilt=-9 * k, head=7 * k, mouth='big' if k > .4 else 'flat', extra=lambda: karate(k))
    if act == 'skipping': h = max(0, -s); l, r = (-.84, -.2, .98), (.84, -.2, .98); return dict(hl=l, hr=r, z=.26 * h, fl=(-.2, 0, .1 + .28 * h), fr=(.2, 0, .1 + .28 * h), mouth='big' if h > .2 else 'smile', extra=lambda: G_(0, lambda: rope((l[0], l[1], l[2] - .04), (r[0], r[1], r[2] - .04), t), -.0))
    if act == 'kite': h = (.8, -.34, 1.72 + .08 * s); return dict(hr=h, hl=(-.6, -.55, 1.0), head=-9, tilt=-4 + 2 * s, mouth='big', extra=lambda: kite(h, t))
    if act == 'fishing': l, r = (.02, -.68, .92), (.5, -.68, 1.28 + .05 * s); return dict(hl=l, hr=r, head=-6 + 2 * s, tilt=-3, mouth='smile' if s < .3 else 'big', extra=lambda: fishing(l, r, t))
    if act == 'camping': h = (-.6, -.55, 1.12); return dict(hl=h, hr=(.5, -.35, .78), head=5 + 2 * s, mouth='smile', extra=lambda: camping(h, t))
    if act == 'origami': return dict(hl=(-.34, -.7, 1.0), hr=(.34, -.7, 1.0), eye='down', head=4 * s, mouth='smile', extra=lambda: origami(t))
    if act == 'hiding': return dict(hl=(-.19, -.68, 1.98), hr=(.19, -.68, 1.98), eye='shut', head=3 * s, mouth='open' if c > 0 else 'smile', extra=lambda: hiding(t))
    if act == 'music': return dict(hl=(-.56, -.55, 1.08), hr=(.78, -.25, 1.5 + .2 * abs(s)), eye='shut', head=13 * s, tilt=-5 * s, z=.04 * abs(c), mouth='smile', phones=1, extra=lambda: music((-.56, -.55, 1.08), t))
    if act == 'piano': return dict(hl=(-.45 + .1 * c, -.64, 1.16 + .1 * s), hr=(.45 + .1 * c, -.64, 1.16 - .1 * s), head=7 * s, mouth='smile', eye='down' if c > 0 else 'open', extra=lambda: piano(t))
    if act == 'guitar': return dict(hl=(-.24, -.74, 1.0 + .1 * s), hr=(.58, -.64, 1.3), head=8 * s, tilt=3 * s, mouth='big' if s > 0 else 'open', extra=lambda: guitar(None, t))
class G_:
    """Araçları gövdeden ayrı döndürür ya da yükseltir."""
    def __init__(s, rot, f, z=0):
        with G(0, 0, z, rot, 1): f()
