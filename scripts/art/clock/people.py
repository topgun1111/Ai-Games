"""Clock Town sakinleri ve günlük işleri. Her iş p=0..1 arası bir pozdur; oyun kareleri ileri geri oynatır (kurmalı oyuncak gibi)."""
from town import *
YB, YU = .35, 3.95       # alt ve üst kat zemini
S = lambda a, b, p: a + (b - a) * (p * p * (3 - 2 * p))
def V3(a, b, p): return tuple(S(x, y, p) for x, y in zip(a, b))

def key(x, y, z, rot, p, s=1):
    """Sırttaki kurma kolu."""
    with G(x, y, z, rot, s):
        b = brass(.2); cyl((0, .42, 0), .055, .34, b, (90, 0, 0), .01)
        with G(0, .6, 0, 0, 1, ry=p * 150 - 20):
            for k in (-1, 1): torus((k * .2, 0, 0), .15, .045, b, (90, 0, 0))
            ball((0, 0, 0), .09, b, seg=16)
def stand(x, y, z, r=.52, c='#B5563A'): cyl((x, y, z + .05), r, .1, wood(c), b=.03); torus((x, y, z + .06), r, .025, brass())

def elif_(**k): return person(**{**dict(h=.78, hair='pigtails', hc='brown', girl=True, shirt='#F06A7A', skirt='#7A4FC9', shoes='#FFFFFF'), **k})
def efe(**k): return person(**{**dict(h=.8, hair='spiky', hc='black', skin='b', shirt='#2FA36B', pants='#2B4C8C', shoes='#F2B53A'), **k})
def grandpa(**k): return person(**{**dict(h=1.08, hair='bald', hc='white', beard='moustache', glasses=True, old=True, shirt='#B9803F', pants='#4A4F6A', shoes='#5A3420', build=1.14, coat='#3E7F6B', collar='#FFFFFF'), **k})
def mum(**k): return person(**{**dict(h=1.05, hair='bun', hc='red', girl=True, dress='#2F8FB8', shoes='#8E2445', collar='#FFFFFF'), **k})
def _curls(): ball((0, .07, .09), .47, M('#1E1716', .8), (1.02, 1, .98))
def friend(**k): return person(**{**dict(hat=_curls, h=.78, hair='curly', hc='black', skin='d', shirt='#F2B53A', pants='#8E3B46'), **k})
def teacher(**k): return person(**{**dict(h=1.08, hair='bob', hc='black', girl=True, dress='#C0407A', shoes='#5A1D3A', skin='b', glasses=True), **k})
PJ = dict(shirt='#9ED3F2', pants='#9ED3F2', skirt=None, sleeve=1, collar='#FFFFFF', shoes='#FFFFFF')
def spoon(x, y, z, rx=0, rot=0):
    with G(x, y, z, rot, 1, rx=rx): line([(0, 0, 0), (0, -.1, .02), (0, -.26, .02)], .02, M('#DDE3E8', .2, .9)); ball((0, -.3, .02), .06, M('#DDE3E8', .2, .9), (.8, 1.2, .4), seg=14)
def bowl(x, y, z, c, food): lathe([(0, .02), (.12, 0), (.24, .1), (.28, .2), (.25, .2), (.18, .1), (0, .06)], M(c, .2, coat=.6), loc=(x, y, z)); cyl((x, y, z + .15), .23, .02, M(food, .4), b=.003)
def glass(x, y, z, c='#FFFFFF'): lathe([(0, 0), (.09, 0), (.115, .28), (.1, .28), (.08, .03)], M('#CFEAF5', .05, glass=.45), loc=(x, y, z)); cyl((x, y, z + .12), .088, .2, M(c, .35), b=.004)
def plate(x, y, z, c='#FFFFFF', r=.3): lathe([(0, 0), (r * .6, 0), (r, .06), (r * .97, .075), (r * .6, .025), (0, .025)], M(c, .15, coat=.6), loc=(x, y, z))
def stool(x, y, z): cyl((x, y, z + .5), .34, .1, wood('#E8745A'), b=.03); [line([(x + a * .14, y + b * .14, z + .48), (x + a * .19, y + b * .19, z + .24), (x + a * .24, y + b * .24, z)], .045, raw('#B97A42')) for a in (-1, 1) for b in (-1, 1)]

# ---- işler ------------------------------------------------------------
def wake(p):
    x = BED[0]; quilt(YU, .72, 2.35, .2, .3); f = 'sleep' if p < .3 else 'open' if p < .62 else 'laugh'
    elif_(x=x, y=2.62, z=YU + .12, sit=True, feet=((-.2, -.95, .1), (.2, -.95, .1)), face=f, L=V3((-.42, -.3, .15), (-.62, -.05, 1.15), p), Rr=V3((.42, -.3, .15), (.62, -.05, 1.15), p), nod=S(14, -8, p), tilt=S(9, -5, p), reach=.9, **PJ)
def bedtime(p):
    x = BED[0]; quilt(YU, .72, 2.42, .2, S(.24, .34, p))
    with G(x, 2.72, YU + 1.12, 0, .98, rx=-34): head('pigtails', 'brown', 'a', 'sleep', girl=True)
    with G(x + .62, 2.5, YU + 1.0, -10, .8, rx=-24, ry=S(-4, 6, p)):
        t = M('#B9743A', .9); ball((0, 0, 0), .24, t); ball((0, -.04, .33), .2, t); [ball((s * .14, 0, .5), .075, t, seg=14) for s in (-1, 1)]; ball((0, -.22, .29), .08, M('#F0D2A4', .9), seg=14); ball((0, -.29, .31), .03, '#2A1C18', seg=10); [ball((s * .08, -.225, .38), .022, '#2A1C18', seg=10) for s in (-1, 1)]
def brush(p):
    m = S(-.1, .1, p); x, y = -6.35, 1.75; hx, hy, hz = .2 + m, -.62, .86
    pj = {**PJ, 'shirt': '#8FD6A8', 'pants': '#8FD6A8'}; pj.pop('skirt')
    efe(x=x, y=y, z=YU, face='teeth', L=(-.44, -.15, .1), Rr=(hx + .16, hy + .06, hz - .06), reach=.95, tilt=S(5, -5, p), **pj)
    z0 = YU + .8 * .72 - .03; line([(x + hx + .2, y + hy - .02, z0 + hz - .1), (x + hx, y + hy - .06, z0 + hz + .02), (x + hx - .28, y + hy - .02, z0 + hz + .13)], .032, M('#F06A7A', .3, coat=.5)); box((x + hx - .24, y + hy + .03, z0 + hz + .14), (.16, .1, .06), '#FFFFFF', (0, 24, 0), .015)
    r = random.Random(3); [ball((x + r.uniform(-.13, .13), y - .5 - r.uniform(0, .05), z0 + .84 + r.uniform(-.05, .05)), r.uniform(.035, .065), M('#FFFFFF', .25), seg=12) for _ in range(9)]
    [ball((x + .55 + .2 * math.sin(i * 2), y - .3, YU + 1.7 + ((i * .37 + p * .35) % 1.1)), .05 + .025 * (i % 3), M('#E9FBFF', .05, glass=.4, coat=1), seg=16) for i in range(6)]
T = (-11.0, 1.15, YB + .9)
def breakfast(p):
    q = 1 - p; [stool(T[0] + s * 1.3, 1.75, YB) for s in (-1, 1)]
    elif_(x=T[0] - 1.3, y=1.75, z=YB, rot=38, sit=True, L=(-.5, -.42, .42), Rr=V3((.3, -.72, .42), (.12, -.5, .86), p), reach=.95, face='yum' if p > .6 else 'smile', nod=S(10, 0, p))
    efe(x=T[0] + 1.3, y=1.75, z=YB, rot=-38, sit=True, Rr=(.5, -.42, .42), L=V3((-.3, -.72, .42), (-.12, -.5, .86), q), reach=.95, face='laugh' if p > .5 else 'smile', tilt=S(-5, 5, p))
    x, y, z = T
    plate(x - .55, y + .05, z); plate(x + .55, y + .05, z); bowl(x, y + .35, z, '#E8745A', '#FFF7E0')
    for s in (-1, 1): ball((x + s * .55 - .07, y + .02, z + .07), .1, M('#FFFFFF', .4), (1.2, 1, .4)); ball((x + s * .55 - .07, y + .0, z + .1), .05, M('#FFB81E', .3), (1, 1, .7), seg=14); [ball((x + s * .55 + .12, y - .08 + k * .1, z + .06), .05, M('#E8433A', .3), seg=12) for k in (0, 1)]
    glass(x - .2, y - .45, z); glass(x + .28, y - .4, z, '#F79A2B')
    with G(x + .02, y - .05, z, 12): box((0, 0, .02), (.62, .34, .04), raw('#A66A38'), b=.015); [cyl((-.2 + i * .13, 0, .16), .14, .07, M('#D9954A', .8), (0, 80, 0), .02) for i in range(4)]
def dinner(p):
    q = 1 - p; [stool(T[0] + s * 1.35, 1.7, YB) for s in (-1, 1)]; x, y, z = T
    mum(x=T[0] + 1.35, y=1.7, z=YB, rot=-36, sit=True, Rr=(.52, -.42, .4), L=V3((-.3, -.76, .4), (-.1, -.5, .92), q), reach=.98, face='smile', tilt=S(4, -4, p))
    grandpa(x=T[0] - 1.35, y=1.7, z=YB, rot=36, sit=True, L=(-.52, -.42, .4), Rr=V3((.3, -.76, .4), (.1, -.5, .92), p), reach=.98, face='laugh' if p > .6 else 'smile', nod=S(6, -4, p))
    elif_(x=T[0], y=2.45, z=YB + .1, sit=True, L=(-.42, -.6, .5), Rr=V3((.4, -.62, .5), (.55, -.4, 1.1), p), reach=.95, face='laugh', shirt='#F2B53A')
    for dx, dy in ((-.6, .0), (.6, .0), (0, .55)): bowl(x + dx, y + dy, z, '#2F8FB8', '#E8672F')
    lathe([(0, 0), (.3, 0), (.36, .1), (.36, .3), (.38, .32), (.3, .32), (.28, .1), (0, .05)], M('#D5483E', .2, coat=.6), loc=(x, y - .25, z)); cyl((x, y - .25, z + .26), .29, .02, M('#E8672F', .4), b=.003); [torus((x + s * .4, y - .25, z + .24), .07, .02, M('#D5483E', .2), (90, 0, 0)) for s in (-1, 1)]
    plate(x + .62, y - .52, z, r=.22); [ball((x + .62 + a, y - .52 + b, z + .08), .08, M('#D9954A', .8), (1.2, .8, .7), seg=12) for a, b in ((-.06, 0), (.07, .03), (0, -.07))]
def march(x, y, rot, p, who, c, **k):
    a = p * 2 - 1; stand(x, y, 0, .5, c); f = ((-.19, -.24 * a, .15 + .05 * max(0, a)), (.19, .24 * a, .15 + .05 * max(0, -a)))
    if who in (elif_, mum): f = ((-.17, -.1 * a, .06), (.17, .1 * a, .06))
    who(x=x, y=y, z=.0, rot=rot, feet=f, L=(-.44, .42 * a, .12 + .1 * abs(a)), Rr=(.44, -.42 * a, .12 + .1 * abs(a)), tilt=4 * a, reach=.8, **k)
def pack(x, y, z, rot, c, d):
    with G(x, y, z, rot): box((0, .42, 0), (.62, .32, .72), M(c, .6, coat=.2), b=.11); box((0, .6, -.1), (.46, .1, .36), M(d, .6), b=.05); box((0, .59, .26), (.5, .08, .14), M(d, .6), b=.03); [line([(s * .2, .3, .35), (s * .27, 0, .42), (s * .24, -.3, .22), (s * .27, -.28, -.1)], .045, M(d, .6)) for s in (-1, 1)]
def school_go(p):
    for x, who, c, r, bc, bd, k in ((-1.35, elif_, '#1F8A8C', 34, '#F2B53A', '#D5483E', {}), (.95, efe, '#D5483E', 34, '#2F6FC4', '#F2B53A', {})):
        march(x, -2.1, r, p if x < 0 else 1 - p, who, c, face='laugh' if x < 0 else 'smile', **k); pack(x, -2.1, 1.0, r, bc, bd)
def lesson(p):
    teacher(x=4.85, y=2.35, z=YU, rot=22, Rr=V3((.62, -.22, .72), (.72, -.05, .98), p), L=(-.42, -.3, .18), reach=1.0, face='laugh' if p > .5 else 'smile', tilt=S(-3, 4, p))
    a, b = V3((5.42, 2.35, YU + 1.5), (5.5, 2.5, YU + 1.75), p), V3((6.1, 2.95, YU + 1.75), (6.3, 3.1, YU + 2.05), p); line([a, tuple((i + j) / 2 for i, j in zip(a, b)), b], .028, raw('#C98B4E')); ball(b, .045, M('#E8433A', .3), seg=12)
    for x, who, up, k in ((6.75, efe, p, {}), (8.15, elif_, 1 - p, {})):
        with G(x, 1.15, YU): box((0, .0, .72), (1.1, .62, .07), raw('#E0B47C'), b=.025); [box((s * .46, .0, .36), (.07, .5, .7), wood('#3F8FA8'), b=.015) for s in (-1, 1)]; box((-.2, -.02, .78), (.36, .26, .05), M('#F06A7A', .5), b=.01)
        who(x=x, y=.55, z=YU - .12, rot=180, sit=True, L=V3((-.45, -.5, .42), (-.42, -.1, 1.2), up), Rr=(.4, -.55, .42), reach=.95, tilt=S(-4, 4, p), **k)
def lunch(p):
    z = YB + .85; q = 1 - p
    for x, who, a, f, k in ((5.75, friend, p, 'laugh', {}), (6.95, efe, q, 'yum', {}), (8.15, elif_, p, 'smile', dict(hc='blond', shirt='#5AA9E6', skirt='#D5483E', hair='pony'))):
        stool(x, 2.0, YB); who(x=x, y=1.95, z=YB + .08, sit=True, feet=((-.18, -.5, .1), (.18, -.5, .1)), L=(-.4, -.6, .38), Rr=V3((.3, -.72, .4), (.1, -.55, .84), a), reach=.95, face=f if a > .5 else 'smile', nod=S(8, -2, a), tilt=S(-4, 4, q), **k)
        box((x, .98, z + .02), (.9, .6, .04), M('#3F6FC0' if x != 6.95 else '#E8433A', .35, coat=.4), b=.015); plate(x - .12, .98, z + .04, r=.24); r = random.Random(int(x * 10)); c = ('#E8542F', '#F6C445', '#6FB04A')
        [ball((x - .12 + r.uniform(-.13, .13), .98 + r.uniform(-.1, .1), z + .1), .06, M(c[i % 3], .5), seg=10) for i in range(9)]; glass(x + .3, 1.08, z + .04, '#FFFFFF')
def homework(p):
    x, y = -7.45, 2.72; a = math.sin(p * pi * 2) * .5
    box((x, y + .32, YB + 1.0), (.8, .08, 1.0), wood('#2F6FA8'), b=.05); elif_(x=x, y=y, z=YB + .16, sit=True, L=(-.42, -.62, .26), Rr=(.16 + .16 * p, -.72, .3 + .03 * a), reach=.98, nod=16, tilt=S(-5, 5, p), face='smile')
    z = YB + .91; box((x + .02, 1.9, z + .02), (.62, .46, .03), '#FFFFFF', b=.006); [box((x - .03, 2.02 - i * .09, z + .037), (.44, .012, .004), '#7FA6D9', b=0) for i in range(4)]
    hx, hy, hz = x + .16 + .16 * p, 2.0, z + .13; line([(hx - .05, hy - .13, z + .04), (hx, hy - .05, hz + .04), (hx + .09, hy + .07, hz + .26)], .024, M('#F2B53A', .4)); ball((hx - .05, hy - .13, z + .04), .024, '#2A1C18', seg=8)
def read(p):
    x, y = -5.0, 1.2; grandpa(x=x, y=y, z=YB + .06, rot=-14, sit=True, L=(-.3, -.72, .5), Rr=(.3, -.72, .5), reach=.98, nod=S(12, 18, p), tilt=S(-3, 3, p), face='smile')
    with G(x, y, YB, -14):
        with G(0, -.82, 1.2, 0, .95, rx=52): 
            for k in (-1, 1): box((k * .25, 0, 0), (.5, .66, .035), M('#D5483E', .5), (0, -k * 14, 0), .01); box((k * .24, 0, .045), (.46, .6, .05), '#FFFBEF', (0, -k * 14, 0), .015)
            box((.24 - .24 * p * 1.6, 0, .08 + .12 * math.sin(p * pi)), (.44, .58, .008), '#FFFFFF', (0, -14 - p * 140, 0), .001)
def water(p):
    x, y = .15, -1.2; stand(x, y, 0, .6, '#1F8A8C'); a = S(10, 34, p)
    grandpa(x=x, y=y, z=.02, rot=90, L=(-.2, -.62, .55), Rr=(.3, -.72, .62), reach=1.0, nod=S(4, 12, p), face='smile' if p < .5 else 'laugh', lean=S(0, 5, p), apron='#3F6FC0'); 
    with G(x, y, 1.24, 90):
        with G(.08, -.92, 0, 0, 1, rx=a):
            c = M('#E8A33A', .22, .4, coat=.5); lathe([(0, 0), (.27, 0), (.29, .1), (.25, .42), (.2, .46), (0, .46)], c, loc=(0, 0, -.2)); line([(0, -.22, -.08), (0, -.5, .1), (0, -.78, .34)], [.075, .055, .05], c); cyl((0, -.8, .36), .12, .05, c, (50, 0, 0), .01); line([(0, .12, .26), (0, 0, .62), (0, -.3, .5), (0, -.24, .22)], .035, c)
    # su ve büyüyen çiçekler (sağdaki saksı)
    r = random.Random(6); tip = Matrix.Translation((x, y, 1.24)) @ Matrix.Rotation(math.radians(90), 4, 'Z') @ Matrix.Translation((.08, -.92, 0)) @ Matrix.Rotation(math.radians(a), 4, 'X') @ Vector((0, -.86, .36)); ex, ey, ez = tip
    if p > .12:
        for i in range(26): t = (i / 26 + p * .5) % 1; ball((ex + t * .5 + r.uniform(-.1, .1) * t, ey + t * .3 + r.uniform(-.1, .1), ez - .8 * t * t - .12 * t), .034, M('#7CC8F5', .08, coat=1), (1, 1, 1.5), seg=10)
    for i, c in enumerate(('#F06A7A', '#FFD35A', '#FFFFFF', '#7A6BE0', '#FF8A5C')):
        fx, h = 1.85 + i * .3, .3 + S(.1, .42, p) * (1 if i % 2 else .78); fy = -.86; line([(fx, fy, .28), (fx + .03, fy, .28 + h / 2), (fx, fy, .28 + h)], .025, M('#4E9B47', .6)); k = S(.6, 1.15, p)
        with G(fx, fy - .02, .3 + h, 0, k): [ball((math.cos(j * 1.257) * .1, -.02, math.sin(j * 1.257) * .1), .075, M(c, .5), (1, .5, 1), seg=12) for j in range(5)]; ball((0, -.06, 0), .06, M('#F6A81E' if c != '#FFD35A' else '#C9571B', .5), seg=12)
        ball((fx + .06, fy - .03, .28 + h * .45), .05, M('#4E9B47', .6), (1.5, .5, .7), (0, 30, 0), seg=10)

# ad: (fonksiyon, bölge (x0,x1,z0,z1 dünya, y düzlemi), ışık saati)
def rm(n, pad=.0): x0, x1, z0, z1 = RM[n]; return (x0, x1, z0, z1)
EVENTS = dict(wake=(wake, 'bedroom', 6.9), breakfast=(breakfast, 'kitchen', 7.75), school=(school_go, (-3.3, 3.3, -.35, 2.75), 8.6), lesson=(lesson, 'classroom', 10.3), lunch=(lunch, 'lunch', 12.5),
              water=(water, (-1.0, 3.75, -.45, 3.0), 3.7 + 12), homework=(homework, 'living', 5.3 + 12), dinner=(dinner, 'kitchen', 6.9 + 12), brush=(brush, 'bathroom', 8.1 + 12), bed=(bedtime, 'bedroom', 9.1 + 12), read=(read, 'living', 10.1 + 12))

# ---- AG-035 tam sürüm: beş yeni iş -------------------------------------
def dogtoy(x, y, z, rot, p, c='#C98A4B', c2='#FFF3DA'):
    """Tornadan çıkmış ahşap köpek; kuyruk ve kulaklar p ile sallanır, ayaklar yürür."""
    m, w = wood(c, .4, .4), wood(c2, .4, .4); a = p * 2 - 1
    with G(x, y, z, rot):
        o = ball((0, .1, .5), .3, m, (.88, 1.45, .9)); ball((0, -.18, .46), .23, w, (.8, .9, .9))
        for sx in (-1, 1):
            for yy, k in ((-.18, 1), (.4, -1)): dy = .13 * a * k * sx; line([(sx * .15, yy, .42), (sx * .16, yy + dy * .5, .24), (sx * .16, yy + dy, .08)], [.095, .085, .08], m); ball((sx * .16, yy + dy - .04, .07), .1, w, (.9, 1.2, .7), seg=16)
        with G(0, -.42, .92, 0, 1, rx=S(-6, 6, p), ry=S(-7, 7, p)):
            ball((0, 0, 0), .29, m, (1, .95, .95)); ball((0, -.24, -.07), .165, w, (1.05, 1, .8)); ball((0, -.39, -.01), .06, '#2A1C18', (1.2, .8, .8), seg=14)
            for sx in (-1, 1): ball((sx * .11, -.26, .08), .038, '#2A1C18', seg=12); line([(sx * .22, .02, .17), (sx * .33, -.02, .05), (sx * .35, -.05, -.14)], [.09, .1, .07], wood('#8A5426', .4, .4))
            line([(-.08, -.36, -.13), (0, -.39, -.16), (.08, -.36, -.13)], .014, '#2A1C18'); ball((0, -.37, -.2), .05, '#F06A7A', (.8, .5, 1.1), seg=12)
        line([(0, .5, .58), (.1 * a, .68, .75), (.28 * a, .72, .98)], [.07, .06, .045], m); torus((0, -.3, .7), .19, .04, M('#E8433A', .35, coat=.5), (28, 0, 0))
def hair(p):
    x, y = -6.35, 1.75; hx, hy, hz = S(.70, .74, p), -.3, S(1.02, .66, p)
    elif_(x=x, y=y, z=YU, L=(-.42, -.2, .1), Rr=(hx, hy, hz), reach=.98, tilt=S(9, 4, p), face='happy', shirt='#F2B53A', skirt='#2F8FB8')
    z0 = YU + .78 * .72 - .03
    with G(x + hx - .02, y + hy - .08, z0 + hz, 0, 1.35, ry=S(-34, -26, p)):
        line([(0, 0, -.12), (0, 0, .06), (0, 0, .2)], [.05, .045, .05], wood('#E8433A', .25, .8)); ball((0, 0, .38), .17, wood('#E8433A', .25, .8), (.75, .4, 1.25)); [cyl((-.1, -.02 + j * .06, .28 + i * .07), .012, .1, '#3A2A20', (0, 90, 0), 0, seg=6) for i in range(4) for j in (-1, 0, 1)]
def cook(p):
    a = p * pi; x, y, z = T
    mum(x=x, y=2.35, z=YB, L=(-.42, -.62, .5), Rr=(.2 + .13 * math.cos(a), -.72, .86 + .03 * math.sin(a)), reach=1.0, face='happy', tilt=S(-4, 4, p), nod=S(10, 4, p), apron='#FFFFFF')
    lathe([(0, 0), (.36, 0), (.42, .08), (.42, .4), (.45, .43), (.38, .43), (.36, .1), (0, .06)], M('#D5483E', .2, coat=.6), loc=(x + .16, y + .12, z)); [torus((x + .16 + s * .47, y + .12, z + .3), .08, .024, M('#D5483E', .2), (90, 0, 0)) for s in (-1, 1)]; cyl((x + .16, y + .12, z + .34), .355, .02, M('#F0A63A', .4), b=.003); r = random.Random(2); [ball((x + .16 + r.uniform(-.24, .24), y + .12 + r.uniform(-.24, .24), z + .355), .05, M(r.choice(('#E8542F', '#6FB04A', '#FFE3A3')), .5), seg=10) for _ in range(10)]
    sx = x + .2 + .13 * math.cos(a); line([(sx - .02, y + .1 + .12 * math.sin(a), z + .3), (sx, y + .3, z + .62), (sx + .02, y + .42, z + .84)], .03, raw('#C98B4E', 'z'))
    with G(x - .62, y - .1, z, 14): box((0, 0, .03), (.62, .42, .05), raw('#A66A38'), b=.015); [cyl((-.18 + i * .1, 0, .09), .075, .035, M('#F07C2B', .45), (0, 72, 0), .008, seg=20) for i in range(4)]; line([(.2, -.02, .1), (.05, -.02, .1), (.0, -.02, .1)], .001, '#FFFFFF')
    ball((x + .78, y - .28, z + .12), .13, M('#E8433A', .25, coat=.6), (1, 1, .9)); ball((x + .6, y - .5, z + .11), .12, M('#E8433A', .25, coat=.6), (1, 1, .9)); [ball((x + a_, y + b_, z + .02 + c_), .035, M('#4E9B47', .6), (1.3, 1, .5), seg=10) for a_, b_, c_ in ((.78, -.28, .22), (.6, -.5, .2))]
def tv(p):
    f = S(0, 1, p)
    with G(-7.5, .95, YB, 52):
        box((0, 0, .26), (1.35, .62, .5), wood('#8A5426'), b=.05); [ball((s * .3, -.34, .28), .045, brass(), seg=12) for s in (-1, 1)]
        with G(0, 0, .98):
            box((0, 0, .02), (1.35, .5, .95), wood('#E8745A', .3, .7), b=.1); box((-.14, -.255, .03), (.9, .03, .68), M('#22303F', .2, coat=.6), b=.05)
            box((-.14, -.28, .03), (.82, .015, .6), glow('#7FCDEE', .95, 'house'), b=.03); g = glow('#FFC21E', 1.3, 'house'); ball((-.36 + .1 * f, -.295, .15 + .04 * f), .1, g, (1, .12, 1), seg=20); prism([(-.4, 0), (.4, 0), (.4, .08), (.15, .2), (-.1, .1), (-.4, .17)], .01, glow('#4FB43C', .9, 'house'), loc=(-.14, -.292, -.26), b=.002); ball((-.02 + .16 * f, -.3, -.1 + .1 * math.sin(p * pi)), .085, glow('#E84B5F', 1.2, 'house'), (1, .15, 1), seg=20)
            [cyl((.5, -.26, .24 - i * .2), .065, .05, brass(), (90, 0, 0), .01, seg=20) for i in (0, 1)]; [line([(s * .05, 0, .5), (s * .2, 0, .75), (s * .34, 0, .98)], .018, brass()) or ball((s * .34, 0, .98), .04, brass(), seg=12) for s in (-1, 1)]
    l = lamp((-6.95, .7, YB + 1.05), 9, 'house', .25, (.6, .85, 1))
    efe(x=-5.0, y=1.2, z=YB + .06, rot=-34, sit=True, L=V3((-.3, -.6, .45), (-.42, -.4, .95), p), Rr=(.42, -.45, .35), reach=.95, face='laugh' if p > .45 else 'smile', tilt=S(-4, 5, p))
    with G(-6.05, 1.25, YB, 0): lathe([(0, 0), (.46, 0), (.52, .12), (.46, .26), (0, .3)], M('#F2B53A', .85))
    elif_(x=-6.05, y=1.25, z=YB - .28, rot=-46, sit=True, feet=((-.2, -.92, .34), (.2, -.92, .34)), L=(-.4, -.45, .35), Rr=V3((.34, -.5, .45), (.2, -.45, .98), p), reach=.95, face='smile' if p < .5 else 'laugh', nod=S(4, -4, p))
    with G(-5.62, .72, YB): lathe([(0, 0), (.16, 0), (.23, .2), (.2, .2), (0, .12)], wood('#E8433A', .3, .6)); r = random.Random(4); [ball((r.uniform(-.13, .13), r.uniform(-.13, .13), .2 + r.uniform(0, .06)), .055, M('#FFF1C9', .7), seg=10) for _ in range(16)]
def football(p):
    a = p * 2 - 1; stand(-1.75, -1.7, 0, .52, '#1F8A8C'); stand(1.75, -1.7, 0, .52, '#D5483E'); k, q = max(0, 1 - p * 2.2), max(0, p * 2.2 - 1.2)
    efe(x=-1.75, y=-1.7, z=.02, rot=52, feet=((-.19, .05, .06), (.19, -.42 * k + .06, .08 + .2 * k)), L=(-.52, .2 - .3 * k, .4), Rr=(.5, -.2 + .4 * k, .36), reach=.85, lean=-6 * k, face='laugh', tilt=4 * a)
    friend(x=1.75, y=-1.7, z=.02, rot=-52, feet=((-.19, -.42 * q + .06, .08 + .2 * q), (.19, .05, .06)), L=(-.5, -.2 + .4 * q, .36), Rr=(.52, .2 - .3 * q, .4), reach=.85, lean=-6 * q, face='laugh' if q > .2 else 'smile', tilt=4 * a)
    bx = S(-1.12, 1.12, p); bz = .24 + .85 * math.sin(p * pi)
    with G(bx, -2.1, bz, 0, 1, ry=p * 200):
        ball((0, 0, 0), .23, M('#FFFFFF', .3, coat=.6)); ink = M('#1B2F52', .35, coat=.5); ph = 1.618
        for v in [Vector(v).normalized() for v in [(0, s, t * ph) for s in (-1, 1) for t in (-1, 1)] + [(s, t * ph, 0) for s in (-1, 1) for t in (-1, 1)] + [(t * ph, 0, s) for s in (-1, 1) for t in (-1, 1)]]: o = ball(v * .182, .072, ink, (1, 1, .75), seg=12); o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
def dogwalk(p):
    a = p * 2 - 1; march(-.95, -1.95, 40, p, mum, '#D5483E', face='happy', hat=None); f = _hand(-.95, -1.95, 0, 40, (.44, -.42 * a, .12 + .1 * abs(a)), 1.05)
    stand(1.05, -2.05, 0, .62, '#1F8A8C'); dogtoy(1.05, -2.0, .08, 44, p)
    c = (1.05 + math.sin(math.radians(44)) * .3, -2.0 - math.cos(math.radians(44)) * .3, .8); m = tuple((i + j) / 2 for i, j in zip(f, c)); line([f, (m[0], m[1], m[2] - .22), c], .022, M('#E8433A', .4))
def _hand(x, y, z, rot, t, h, reach=.8):
    """person() içindeki elin dünya yeri."""
    T_ = .74 * (.75 + .25 * h); sh = Vector((.29, 0, T_ - .13)); d = Vector(t) - sh; d = d.normalized() * min(reach, d.length); q = sh + d; r = math.radians(rot); return (x + q.x * math.cos(r) - q.y * math.sin(r), y + q.x * math.sin(r) + q.y * math.cos(r), z + .72 * h - .03 + q.z)
EVENTS.update(hair=(hair, 'bathroom', 7.65), dog=(dogwalk, (-3.3, 3.3, -.35, 2.95), 11.4), football=(football, (-3.3, 3.3, -.35, 2.75), 14.2), cook=(cook, 'kitchen', 17.8), tv=(tv, 'living', 19.8))
