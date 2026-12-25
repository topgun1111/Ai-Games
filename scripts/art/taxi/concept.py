"""Taksi oyununun görünüş denemesi: taksinin arkasından bir kavşak. python concept.py CIKTI.png [genişlik örnek dikey]
Clock Town'ın takımını kullanır ki iki oyun aynı dünyadan görünsün."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'clock'))
from town import *
from people import friend, grandpa, mum, efe, teacher
from town import _w
CREAMW = lambda: wood(CREAM, .4, .4)
ROAD = 3.7        # yarı yol genişliği
SIDE = 1.9        # kaldırım
JY = 9.5          # kavşağın ortası

def rrect(w, h, r, n=6):
    return [(sx * (w / 2 - r) + math.cos(a) * r, sy * (h / 2 - r) + math.sin(a) * r) for sx, sy, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for a in np.linspace(a0, a0 + pi / 2, n)]

# ---- taksi: üstü açık oyuncak taksi; yolcu görünsün ----------------------
def taxi(x, y, rot=0, steer=0, crew=True, wheels=True):
    Y = M('#FFC21A', .22, coat=1); D_ = M('#F2A900', .3, coat=.8); ch = M('#E9EEF2', .12, .95); bk = M('#23252B', .6); red = M('#A93A34', .55, coat=.2)
    with G(x, y, 0, rot):
        # gövde: yandan görünüş, arkası bize bakar (+y ileri)
        side = [(-1.95, .42), (-2.02, .8), (-1.9, 1.18), (-1.2, 1.3), (-1.05, 1.28), (.75, 1.3), (.95, 1.26), (1.85, 1.1), (2.05, .82), (2.02, .42)]
        prism([(a, b) for a, b in side], 1.98, Y, 'x', b=.16)
        box((0, .02, .5), (2.1, 3.7, .26), D_, b=.1)
        # iç: oyuk görüntüsü ve koltuklar
        box((0, -.15, 1.24), (1.62, 1.75, .2), bk, b=.05)
        box((0, -.82, 1.34), (1.6, .3, .62), red, (9, 0, 0), .13); [box((s * .42, -.62, 1.22), (.74, .55, .24), red, b=.1) for s in (-1, 1)]
        for s in (-1, 1): box((s * .42, .28, 1.45), (.66, .22, .72), red, (7, 0, 0), .11)
        # ön cam ve direksiyon
        with G(0, .86, 1.28, 0, 1, rx=-24):
            for s in (-1, 1): cyl((s * .82, 0, .34), .045, .72, ch)
            for z in (.02, .7): cyl((0, 0, z), .045, 1.64, ch, (0, 90, 0))
            if wheels: box((0, 0, .36), (1.58, .02, .64), M('#CDEBFA', .03, glass=.22), b=.001)
        with G(-.42, .62, 1.5, 0, 1, rx=62): torus((0, 0, 0), .2, .03, bk)
        # TAXI tabelası: ön camın üstünde
        box((0, 1.18, 2.22), (1.3, .34, .46), glow('#FFF1B8', .9, 'street'), b=.12); text('TAXI', (0, .995, 2.215), .4, M('#1D1D22', .5), d=.012)
        with G(0, 1.18, 0, 180): text('TAXI', (0, -.185, 2.215), .4, M('#1D1D22', .5), d=.012)
        # damalı şerit
        for s in (-1, 1):
            for i in range(14):
                for j in range(2):
                    if (i + j) % 2: box((s * 1.0, -1.45 + i * .21, .78 + j * .13), (.02, .2, .12), bk, b=.004)
        for i in range(8):
            for j in range(2):
                if (i + j) % 2: box((-.7 + i * .2, -2.0 + j * .012, 1.0 + j * .1 - .02), (.19, .02, .1), bk, (-8, 0, 0), .003)
        # arka: tampon, plaka, stoplar, krom
        cyl((0, -2.06, .52), .1, 1.9, ch, (0, 90, 0), .05); [ball((s * .95, -2.05, .52), .11, ch, seg=20) for s in (-1, 1)]
        box((0, -2.09, .74), (.62, .05, .24), M('#FFFFFF', .4), b=.04); text('ESL 123', (0, -2.12, .735), .14, M('#1F3557', .5), d=.004)
        for s in (-1, 1): cyl((s * .76, -2.0, .84), .15, .12, ch, (90, 0, 0), .03); cyl((s * .76, -2.07, .84), .115, .08, mat('stop', lin('#FF2B1E'), .25, coat=.6, emit=lin('#FF2B1E'), emit_strength=.7), (90, 0, 0), .03)
        box((0, 2.05, .75), (1.2, .08, .3), ch, b=.04); [ball((s * .72, 2.0, .86), .17, M('#FFF8DC', .1), (1, .5, 1), seg=20) for s in (-1, 1)]
        # tekerlekler
        for yy, st in ((-1.25, 0), (1.28, steer)):
            for s in (-1, 1):
                if wheels:
                  with G(s * .98, yy, .42, st):
                    cyl((0, 0, 0), .43, .3, bk, (0, 90, 0), .08); cyl((s * .13, 0, 0), .31, .08, M('#FFF6E4', .5), (0, 90, 0), .02); cyl((s * .16, 0, 0), .2, .1, ch, (0, 90, 0), .04)
                if wheels: torus((s * .96, yy, .44), .5, .05, D_, (0, 90, 0))
                else: line([(s * .97, yy + math.cos(a) * .5, .44 + math.sin(a) * .5) for a in np.linspace(.1, pi - .1, 14)], .055, D_)
        # anten ve bayrak
        line([(.86, -1.6, 1.25), (.9, -1.7, 1.9), (.93, -1.82, 2.45)], .015, ch); prism([(0, 0), (.42, .1), (0, .24)], .015, M('#E8433A', .6), loc=(.93, -1.82, 2.2), b=.003)
        if not crew: return
        cabby = dict(rot=180, sit=True, s=.62)
        friend(x=.42, y=-.5, z=.98, L=(-.75, -.2, 1.15), Rr=(.4, -.5, .4), reach=.95, face='laugh', turn=118, **cabby)
        grandpa(x=-.42, y=.2, z=.92, L=(-.2, -.62, .55), Rr=(.2, -.62, .55), reach=.95, hat=lambda: (cyl((0, 0, .3), .5, .22, M('#2B4C8C', .6), b=.08), cyl((0, -.3, .24), .42, .05, M('#1D2F5C', .3), b=.02)), **cabby)

# ---- şehir -------------------------------------------------------------
def tree_(x, y, s=1, k=0, c='#3E9E5A'): toytree(x, y, .12, s, c, k)
def slab(x0, x1, y0, y1):
    """Kaldırım adası: taş kenar ve kare karolar."""
    r = random.Random(int(x0 * 7 + y0)); box(((x0 + x1) / 2, (y0 + y1) / 2, .0), (x1 - x0, y1 - y0, .3), wood('#E9DFC9', .6, .15, .05), b=.09)
    return r
def tiles(x0, x1, y0, y1, st=.62):
    r = random.Random(3); cs = [wood(c, .6, .1, .08) for c in ('#E4D3B2', '#D8C49E', '#EDDfC4', '#DCCBA9')]; proto = [box((0, 0, -50), (st - .045, st - .045, .06), c, b=.02) for c in cs]
    for i in range(int((x1 - x0) / st)):
        for j in range(int((y1 - y0) / st)):
            o = r.choice(proto).copy(); bpy.context.collection.objects.link(o); o.location = (x0 + (i + .5) * st, y0 + (j + .5) * st, .152)
def windows(x, y, z, w, n, h=1.15, ww=.8, c=CREAM, lit=.3, seed=1, shut=None):
    r = random.Random(seed)
    for i in range(n):
        xx = x - w / 2 + (i + .5) * w / n
        box((xx, y + .06, z), (ww, .1, h), glow('#FFD58A', .8, 'house') if r.random() < lit else M('#7FB9D6', .08, .2, coat=1), b=.01); winframe(xx, z, ww, h, y, c)
        if shut: [box((xx + s * (ww / 2 + .24), y - .02, z), (.32, .08, h + .1), wood(shut), b=.02) for s in (-1, 1)]
def body(x, y, w, d, h, c, trim=CREAM, z=.15):
    """Ön yüzü y'de duran gövde."""
    box((x, y + d / 2, z + h / 2), (w, d, h), wood(c, .5, .25, .08, 1, 'z'), b=.07); t = wood(trim, .4, .4)
    for s in (-1, 1): box((x + s * (w / 2 - .12), y - .04, z + h / 2), (.34, .16, h), t, b=.04)
    box((x, y - .04, z + .16), (w + .2, .3, .34), wood('#B9A98C', .6), b=.04); box((x, y + d / 2, z + h + .05), (w + .5, d + .5, .3), t, b=.07); dentil(x - w / 2, x + w / 2, z + h - .2, y - .1, trim, .36)
def sign(s, x, y, z, w, c=NAVY, tc='#FFD35A', size=.62, h=.86):
    box((x, y, z), (w, .2, h), wood(c, .4, .4), b=.07); text(s, (x, y - .12, z - .02), size, wood(tc, .4, .4), d=.03).data.space_character = 1.12; [ball((x + e * (w / 2 - .18), y - .12, z), .07, brass(), seg=14) for e in (-1, 1)]
def gable(x, y, w, d, z, c, tc=CREAM, h=1.9):
    prism([(-w / 2 - .3, 0), (w / 2 + .3, 0), (0, h)], d + .4, wood(c, .4, .4, .1), loc=(x, y + d / 2, z), b=.05); prism([(-w / 2 - .42, -.05), (0, h + .08), (w / 2 + .42, -.05), (w / 2 + .42, .2), (0, h + .36), (-w / 2 - .42, .2)], .3, wood(tc, .4, .4), loc=(x, y - .12, z), b=.05)
def door_(x, y, w=1.2, h=2.1, c='#1F8A8C', z=.15):
    box((x, y - .03, z + h / 2 + .05), (w + .3, .2, h + .2), CREAMW(), b=.05); [box((x + s * w / 4, y - .13, z + h / 2), (w / 2 - .04, .1, h), wood(c, .4, .4, .1, 1, 'z'), b=.03) for s in (-1, 1)]; [ball((x + s * .1, y - .22, z + h / 2), .06, brass(), seg=12) for s in (-1, 1)]

def bank(x, y):
    w, d, h = 9.2, 5, 5.6; body(x, y + .9, w, d, h, '#EADFC6', '#FFFFFF'); t = wood('#FFFFFF', .4, .4)
    for i, s in enumerate((3.4, 3.0, 2.6)): box((x, y - .1 + i * .3, .24 + i * .18), (w * .94 - i * .3, s, .2), wood('#DCD2BE', .6), b=.04)
    for i in range(6):
        if i in (2, 3): pass
        xx = x + (i - 2.5) * 1.55; lathe([(0, 0), (.36, 0), (.36, .16), (.27, .26), (.25, 3.55), (.36, 3.68), (.36, 3.84), (0, 3.84)], t, loc=(xx, y - .5, .66), seg=32)
    box((x, y - .2, 4.78), (w + .3, 1.6, .62), t, b=.05); sign('BANK', x, y - 1.08, 4.78, 5.0, size=.74, h=.8)
    prism([(-w / 2 - .3, 0), (w / 2 + .3, 0), (0, 2.0)], 1.7, t, loc=(x, y - .2, 5.12), b=.06); prism([(-w / 2 + .5, .22), (w / 2 - .5, .22), (0, 1.62)], .1, wood('#D9614C'), loc=(x, y - 1.08, 5.14), b=.03)
    cyl((x, y - 1.2, 5.82), .5, .14, brass(.18), (90, 0, 0), .04); text('$', (x, y - 1.3, 5.8), .68, M('#A8741A', .3, .8), d=.02)
    door_(x, y + .9, 1.5, 2.6, '#8A4A2C', .66); windows(x - 2.95, y + .9, 2.5, 2.2, 1, 1.7, 1.1); windows(x + 2.95, y + .9, 2.5, 2.2, 1, 1.7, 1.1)
def bakery(x, y):
    w, d, h = 7.6, 5, 5.2; body(x, y, w, d, h, '#F39A7B'); shingles(x - w / 2 - .3, x + w / 2 + .3, h + .25, h + 2.4, y - .4, y + 2.1, '#8E4F2C', 6, .5, 2)
    for s in (-1, 1):  # vitrinler
        xx = x + s * 2.25; box((xx, y + .02, 1.5), (2.3, .16, 1.7), glow('#FFE0A3', .55, 'house'), b=.02); winframe(xx, 1.5, 2.3, 1.7, y - .06, bars=(1, 0)); box((xx, y - .2, .9), (2.2, .34, .1), raw('#C98B4E'), b=.02)
        r = random.Random(s + 4)
        for i in range(5): ball((xx - .85 + i * .42, y - .24, 1.08), .19, M(r.choice(('#D9954A', '#C47A33', '#E8B66A')), .6), (1.15, .8, .75), seg=20)
    door_(x, y, 1.1, 2.15, '#2F8FB8')
    n = 14  # çizgili tente
    for i in range(n): a = box((x - w / 2 + (i + .5) * w / n, y - .62, 2.95), (w / n - .01, 1.3, .1), M('#FFFFFF' if i % 2 else '#E8433A', .7), (-27, 0, 0), .02); cyl((x - w / 2 + (i + .5) * w / n, y - 1.2, 2.6), w / n / 2 - .01, .05, M('#FFFFFF' if i % 2 else '#E8433A', .7), (90, 0, 0), .01)
    sign('BAKERY', x, y - .16, 3.95, 5.2, '#7A3B22', '#FFE9C4', .66); 
    # çatıda dev kruvasan
    with G(x, y - .1, h + 1.2, 0, 1.25):
        for i in range(9): a = (i - 4) / 4 * 1.25; r_ = .5 - .3 * abs((i - 4) / 4) ** 1.3; ball((math.sin(a) * 1.15, 0, math.cos(a) * .9 - .35), r_, M('#D98A35' if i % 2 else '#E7A24B', .4, coat=.5), (.72, 1, 1.05), (0, -math.degrees(a) * -1, 0), seg=24)
def cinema(x, y):
    w, d, h = 9, 5, 7; body(x, y, w, d, h, '#6C4AB6', '#FFD35A'); prism([(-w / 2, 0), (w / 2, 0), (w / 2 - 1.2, 1.1), (1.6, 1.1), (1.6, 1.8), (-1.6, 1.8), (-1.6, 1.1), (-w / 2 + 1.2, 1.1)], .6, wood('#7F5CCB'), loc=(x, y + .2, h + .3), b=.07)
    box((x, y - .75, 3.35), (w - .6, 1.6, 1.15), wood('#E8433A'), b=.08); box((x, y - 1.58, 3.35), (w - 1.1, .06, .84), glow('#FFF6DF', .7, 'house'), b=.02); text('CINEMA', (x, y - 1.63, 3.33), .74, M('#C2261C', .5), d=.02).data.space_character = 1.1
    for i in range(20): [ball((x - w / 2 + .5 + i * (w - 1) / 19, y - 1.6, z), .075, glow('#FFE9A0', 5, 'street'), seg=12) for z in (2.84, 3.86)]
    for s in (-1, 1): box((x + s * 3.1, y - .08, 1.5), (1.4, .1, 1.9), wood('#FFD35A'), b=.03); box((x + s * 3.1, y - .15, 1.5), (1.15, .05, 1.65), M('#2C9CC9' if s < 0 else '#F06A7A', .5), b=.01); prism([(math.cos(a) * (.42 if k % 2 else .2), math.sin(a) * (.42 if k % 2 else .2)) for k, a in enumerate(np.linspace(pi / 2, 2.5 * pi, 10, endpoint=False) + pi / 5)], .05, M('#FFF3DA', .5), loc=(x + s * 3.1, y - .19, 1.5), b=.005)
    door_(x, y, 1.9, 2.3, '#8E2445'); windows(x, y, 5.6, w - 1.4, 4, 1.2, .9, '#FFD35A', .8)
def shop_house(x, y, c, rc, seed, w=5.4, h=5.2, d=5): body(x, y, w, d, h, c); gable(x, y, w, d, h + .3, rc); windows(x, y, 4.0, w - .8, 3 if w > 5 else 2, lit=.35, seed=seed, shut=rc); door_(x, y, c=rc); windows(x - w / 3.1, y, 1.65, 1.3, 1, seed=seed); windows(x + w / 3.1, y, 1.65, 1.3, 1, seed=seed + 1); flowerbox(x - w / 3.1, y - .22, .95, 1.2, ('#F06A7A', '#FFD35A', '#FFFFFF'), seed)
def side_house(x, y, s, c, rc, seed, w=5.6, h=5.6, d=5):
    """Yola yandan bakan ev (cephesi x yönünde)."""
    with G(x, y, 0, 90 * s): shop_house(0, 0, c, rc, seed, w, h, d)
def fountain(x, y):
    st = wood('#E9E3D5', .5, .3); wt = M('#6FD0EE', .04, coat=1)
    lathe([(0, .1), (1.9, .1), (2.0, .5), (1.85, .62), (1.7, .5), (0, .42)], st, loc=(x, y, .1), seg=64); cyl((x, y, .57), 1.72, .05, wt, b=.004)
    lathe([(.3, .4), (.18, .9), (.2, 1.4), (.95, 1.62), (1.0, 1.74), (.85, 1.7), (.2, 1.6), (.12, 2.1), (.45, 2.28), (.4, 2.34), (0, 2.26)], st, loc=(x, y, .1))
    for i in range(14): a = i / 14 * 2 * pi; line([(x + math.cos(a) * r, y + math.sin(a) * r, z) for r, z in ((.38, 2.42), (.7, 2.6), (1.0, 2.3), (1.25, 1.5), (1.38, .64))], [.03, .035, .035, .03, .045], M('#C9F1FF', .05, glass=.6, coat=1))
def bench(x, y, rot):
    with G(x, y, .15, rot): [box((0, k * .16 - .16, .5), (1.7, .13, .07), raw('#B97A42'), b=.02) for k in range(3)]; [box((0, .26, .72 + k * .2), (1.7, .06, .14), raw('#B97A42'), b=.02) for k in range(2)]; [box((s * .7, 0, .25), (.09, .5, .5), wood(NAVY), b=.02) for s in (-1, 1)]
def light_(x, y, rot, on=0):
    """Trafik ışığı."""
    with G(x, y, .15, rot):
        cyl((0, 0, 1.7), .08, 3.4, wood(NAVY)); cyl((0, 0, .15), .2, .3, wood(NAVY), b=.05); box((0, -.08, 3.7), (.5, .36, 1.35), wood('#20242C', .4, .3), b=.09)
        for i, c in enumerate(('#FF3B30', '#FFC21A', '#35D05A')): cyl((0, -.28, 4.1 - i * .4), .155, .06, mat('tl', lin(c) if i == on else tuple(v * .12 for v in lin(c)), .3, emit=lin(c), emit_strength=2.2 if i == on else 0), (90, 0, 0), .02)
def zebra(x, y, along, n=8):
    for i in range(n):
        o = (i - (n - 1) / 2) * .86; box((x + o, y, .022) if along == 'x' else (x, y + o, .022), (.5, 1.7, .012) if along == 'x' else (1.7, .5, .012), M('#FBF7EC', .75), b=.002)
def car(x, y, rot, c):
    m = M(c, .25, coat=1); bk = M('#23252B', .6)
    with G(x, y, 0, rot, .95):
        prism([(-1.7, .38), (-1.76, .95), (-1.0, 1.1), (1.1, 1.08), (1.75, .9), (1.72, .38)], 1.8, m, 'x', b=.15); prism([(-1.15, 1.0), (-.85, 1.72), (.35, 1.72), (.95, 1.0)], 1.6, M('#BFE3F5', .06, coat=1), 'x', b=.12); box((0, -.25, 1.76), (1.56, 1.3, .1), m, b=.05)
        [cyl((s * .88, yy, .38), .38, .26, bk, (0, 90, 0), .07) for s in (-1, 1) for yy in (-1.05, 1.08)]; [cyl((s * 1.0, yy, .38), .2, .06, M('#E9EEF2', .15, .9), (0, 90, 0), .02) for s in (-1, 1) for yy in (-1.05, 1.08)]
        [ball((s * .62, 1.72, .78), .15, M('#FFF8DC', .1), (1, .4, 1), seg=16) for s in (-1, 1)]
def cloud_(x, y, z, s):
    for dx, dz, r in ((-1.5, 0, .9), (-.5, .45, 1.2), (.7, .35, 1.05), (1.6, 0, .8), (0, -.15, 1.0)): ball((x + dx * s, y, z + dz * s), r * s, M('#FFFFFF', .9), (1, .6, .8), seg=32)

def build():
    asp = noise_mix(mat('asfalt', lin('#5B6270'), .85), lin('#545B69'), lin('#687080'), 2.2, 6, .35, .65, .35, 60)
    box((0, 30, -.1), (120, 130, .2), M('#76B955', .95), b=.001)
    box((0, 25, -.04), (ROAD * 2, 110, .1), asp, b=.001); box((0, JY, -.039), (110, ROAD * 2, .1), asp, b=.001)
    # yol çizgileri
    wl = M('#FFF6DC', .75)
    for i in range(30):
        y = -24 + i * 2.4
        if abs(y - JY) > 6.4: box((0, y, .02), (.17, 1.25, .012), wl, b=.002)
        x = -36 + i * 2.4
        if abs(x) > 6.4: box((x, JY, .02), (1.25, .17, .012), wl, b=.002)
    zebra(0, JY - 4.75, 'x'); zebra(0, JY + 4.75, 'x'); zebra(-4.75, JY, 'y'); zebra(4.75, JY, 'y')
    e = ROAD
    for sx in (-1, 1):
        for sy in (-1, 1):
            x0, x1 = (e, 40) if sx > 0 else (-40, -e); y0, y1 = (JY + e, JY + 46) if sy > 0 else (JY - 46, JY - e); pts = rrect(x1 - x0, y1 - y0, 1.5)
            prism(pts, .3, wood('#F1E8D6', .6, .15, .05), 'z', loc=((x0 + x1) / 2, (y0 + y1) / 2, .0), b=.06); prism(rrect(x1 - x0 - 4.4, y1 - y0 - 4.4, .8), .05, noise_mix(mat('cim', lin('#6FB54D'), .95), lin('#64AB47'), lin('#8CCB5C'), 1.3, 5, .3, .7, .4, 40), 'z', loc=((x0 + x1) / 2, (y0 + y1) / 2, .15), b=.01)
            tx = (e + .22, e + 2.2) if sx > 0 else (-e - 2.2, -e - .22); tiles(*tx, *((JY + e + 1.6, JY + 30) if sy > 0 else (JY - 26, JY - e - 1.4))); ty = (JY + e + .22, JY + e + 2.2) if sy > 0 else (JY - e - 2.2, JY - e - .22); tiles(*((e + 2.26, 26) if sx > 0 else (-26, -e - 2.26)), *ty)
    far = JY + e + 2.6
    bank(-e - 7.0, far + .9); bakery(e + 6.4, far)
    for i, (c, rc) in enumerate((('#8FC9D9', '#C4583F'), ('#F2B53A', '#1F8A8C'), ('#E9A0A8', '#3F5FA8'))): side_house(-e - 2.7, far + 12.2 + i * 6.6, 1, c, rc, i + 3)
    for i, (c, rc) in enumerate((('#A9D08E', '#8E4F2C'), ('#F6E1B8', '#C4583F'), ('#9FA8DA', '#1F8A8C'))): side_house(e + 2.7, far + 10.4 + i * 6.6, -1, c, rc, i + 9)
    cinema(0, 52)
    shop_house(-19.5, far + .2, '#F6D9B0', '#3F5FA8', 21); shop_house(17.8, far + .2, '#B9DDE6', '#C4583F', 22); shop_house(24, far + .2, '#F2C14E', '#1F8A8C', 25)
    # park: yakın sol köşe, alçak ki kavşak görünsün
    px, py = -e - 5.4, -.4; fountain(px - .2, py + .3); bench(px + 1.6, py - 2.6, 200); bench(px - 2.6, py + 2.4, 60)
    for a, b, s, k, c in ((-12.6, 2.6, 1.15, 0, '#3E9E5A'), (-13.6, -1.2, 1.3, 2, '#E88B3A'), (-7.2, -4.4, .9, 1, '#2E8A66'), (-11.6, -5.4, 1.2, 0, '#57AE4E')): tree_(a, b, s, k, c)
    with G(-e - 3.3, JY - e - 2.7, .15, 0): [cyl((s * 1.0, 0, .7), .08, 1.4, wood(NAVY)) for s in (-1, 1)]; box((0, -.02, 1.45), (2.7, .16, .86), wood('#2E8A4E'), b=.08); text('PARK', (0, -.12, 1.43), .62, wood('#FFF3DA'), d=.02).data.space_character = 1.12
    # yakın sağ: çiçekçi evi ve ağaçlar
    side_house(e + 4.0, -1.4, -1, '#F2A65A', '#3F5FA8', 31, 5.2, 4.6); tree_(e + 3.3, 2.9, .8, 0, '#57AE4E')
    for x, y in ((-e - .7, JY + e + 9), (e + .7, JY + e + 9)): lamppost(x, y)
    light_(e + .65, JY - e - .75, 0, 2); light_(-e - .65, JY + e + .75, 180, 2)
    car(-10.5, JY - 1.75, -90, '#3FA7D6'); car(-1.8, 27, 180, '#E8433A')
    mum(x=e + 1.3, y=JY + e + 1.3, z=.15, rot=-30, Rr=(.7, -.3, 1.1), face='smile', s=.86); efe(x=-e - 1.6, y=JY + e + 1.5, z=.15, rot=25, s=.86); teacher(x=-e - 1.3, y=JY + e + 9.5, z=.15, rot=40, s=.86)
    taxi(1.85, .3, 0, 14)
    for s, c in ((1, '#4C8FA0'), (2, '#62AE80')):
        r = random.Random(s); ph = [r.uniform(0, 6) for _ in range(3)]; f = lambda x: 13 - s * 3 + (3.2 - s * .5) * (math.sin(x * .06 + ph[0]) + .4 * math.sin(x * .15 + ph[1])); prism([(-140, -4), (140, -4)] + [(x, f(x)) for x in np.linspace(140, -140, 80)], .6, wood(c, .7, .1, .08, .4), loc=(0, 116 - s * 16, 0), b=.05)
    for x, y, z, s in ((-26, 88, 27, 3.0), (20, 88, 29, 2.4), (52, 88, 25, 3.4), (-60, 88, 31, 3)): cloud_(x, y, z, s)

if __name__ == '__main__':
    out = sys.argv[1]; w, n = (int(v) for v in (sys.argv[2:4] or (800, 16))); tall = len(sys.argv) > 4
    s = scene(w, n); s.render.film_transparent = False
    if tall: s.render.resolution_x, s.render.resolution_y = w, round(w * 2.0)
    build(); sky((.10, .38, .92), (.42, .68, 1.0), 1.0)
    sun((math.radians(48), math.radians(-18), math.radians(-32)), 4.1, .02, (1, .9, .72))
    for g in GLOW.values(): [setattr(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value', p) for m, p in g]
    for l in LAMPS.values(): [setattr(o, 'hide_render', True) for o, _ in l]
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(c); s.camera = c; c.data.clip_end = 400
    if tall: c.location = (.9, -10.5, 8.6); kit.look(c, (.0, 9.5, 3.4)); c.data.sensor_fit = 'VERTICAL'; c.data.angle = math.radians(76)
    else: c.location = (1.1, -10.6, 6.0); kit.look(c, (.0, 6, 1.75)); c.data.angle = math.radians(68)
    s.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
