"""Moving Day: önü açık oyuncak evin oturma odası (bpy 5.x). Clock Town'ın takımını kullanır.
x sağa, y odanın içine (0 = ön kenar), z yukarı. Yerler: games/moving/spots.json"""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'clock'))
from town import *
import town
from people import efe, elif_, grandpa, mum
ROOT = os.path.join(HERE, '..', '..', '..', 'games', 'moving')
DATA = json.load(open(ROOT + '/spots.json')); SPOTS = {s['id']: s for s in DATA['spots']}
def items_for(s): return [i for i in DATA['items']['all'] if any(i == k or i in DATA['items'].get(k, ()) for k in s['for'].split('+'))]
X, DEEP, H_ = 7.15, 6.5, 5.15           # yarı genişlik, derinlik, yükseklik
EL, DIST, WIDE = 27, 62, 20.4           # kamera: açı, uzaklık, y=0 düzleminde görülen genişlik
CX, CZ = 0, 4.15                        # kameranın baktığı yer (y=0 düzleminde)
c_ = lambda c: wood(c, .4, .4)

def shell():
    # zemin: ahşap parke
    r = random.Random(4); n = 13; ms = [wood(c, .34, .45, .2) for c in ('#D9A066', '#CF935A', '#E2AC72', '#C98A50')]
    for i in range(n):
        y0 = DEEP * i / n; x = -X - r.uniform(0, 2.4)
        while x < X:
            L = r.uniform(2.6, 4.6); a, b = max(-X, x), min(X, x + L)
            if b - a > .05: box(((a + b) / 2, y0 + DEEP / n / 2, -.05), (b - a - .012, DEEP / n - .012, .1), r.choice(ms), b=.012)
            x += L
    # arka duvar: çizgili kâğıt, altı lambri; pencere ve kapı gerçek boşluk
    wall = M('#86C6C8', .85); st = M('#9BD5D3', .85); holes = [(1.9, 2.85, 2.0, 1.95)]
    wall_hole(-X, X, 0, H_, DEEP + .12, .24, wall, holes)
    nn = 34; w = 2 * X / nn
    for i in range(nn):
        x = -X + (i + .5) * w; cuts = [(1.3, H_)] if not (.9 - w / 2 < x < 2.9 + w / 2) else [(1.3, 1.87), (3.83, H_)]
        for a, b in cuts: box((x, DEEP - .004, (a + b) / 2), (w, .012, b - a), wall if i % 2 else st, b=.001)
    cr = c_(CREAM); box((0, DEEP - .03, .62), (2 * X, .06, 1.24), wood('#F4E6CB', .55, .2, .05), b=.001); box((0, DEEP - .08, 1.27), (2 * X, .16, .12), cr, b=.03); box((0, DEEP - .06, .15), (2 * X, .12, .3), cr, b=.03)
    for i in range(20): box((-X + (i + .5) * 2 * X / 20, DEEP - .065, .73), (.5, .05, .72), wood('#FBF0DA', .55, .2, .05), b=.02)
    # yan duvarlar: öne doğru eğik kesilmiş, kesit krem
    LOW = 1.5; prof = [(-.12, 0), (DEEP + .24, 0), (DEEP + .24, H_), (DEEP - .5, H_)] + [(DEEP - .5 - (DEEP - .1) * k, LOW + (H_ - LOW) * (.5 + .5 * math.cos(pi * k))) for k in np.linspace(.12, .9, 14)] + [(.0, LOW), (-.12, LOW)]
    for s in (-1, 1):
        prism(prof, .26, wall, 'x', (s * (X + .13), 0, 0), .03); top = prof[3:]
        line([(s * (X + .13), y, z + .04) for y, z in [(DEEP + .2, H_)] + top], .17, cr, 6)
        box((s * (X - .03), DEEP / 2, .62), (.06, DEEP, 1.24), wood('#F4E6CB', .55, .2, .05), b=.001); box((s * (X - .06), DEEP / 2, 1.27), (.14, DEEP, .12), cr, b=.03); box((s * (X - .05), DEEP / 2, .15), (.1, DEEP, .3), cr, b=.03)
        box((s * (X + .13), -.2, .72), (.42, .22, 1.8), cr, b=.05); ball((s * (X + .13), -.2, 1.78), .27, brass(), seg=28); cyl((s * (X + .13), -.33, .1), .11, .08, brass(), (90, 0, 0), .02)
    # ön eşik; arka duvarın üstünde korniş, çatı onun ardında yükselir
    box((0, -.19, -.18), (2 * X + .9, .4, .4), cr, b=.05); dentil(-X - .3, X + .3, -.3, -.42, CREAM, .4)
    box((0, DEEP + .02, H_ + .12), (2 * X + .9, .62, .34), cr, b=.06); dentil(-X - .1, X + .1, H_ - .12, DEEP - .26, CREAM, .36)
    shingles(-X - .7, X + .7, H_ + .3, H_ + 2.5, DEEP - .32, DEEP + 2.6, '#D9574A', 5, .5, 5); box((0, DEEP + 2.65, H_ + 2.62), (2 * X + 1.7, .5, .3), wood('#A93A34'), b=.07)
    for i in range(14): ball((-X - .5 + i * (2 * X + 1) / 13, DEEP + 2.6, H_ + 2.86), .12, brass(), seg=16)
    cx = 5.2; box((cx, DEEP + 2.2, H_ + 2.5), (.95, .95, 2.2), wood('#C4533C', .6, .1, .15), b=.04); box((cx, DEEP + 2.2, H_ + 3.65), (1.2, 1.2, .22), cr, b=.04); [cyl((cx + q * .22, DEEP + 2.2, H_ + 3.92), .16, .36, wood('#B0452F'), b=.03) for q in (-1, 1)]
    # pencere, perdeler, dışarısı
    winframe(1.9, 2.85, 2.0, 1.95, DEEP - .06, bars=(1, 1)); box((1.9, DEEP - .2, 1.84), (2.5, .42, .1), cr, b=.03)
    curtains(1.9, 2.85, 2.0, 1.95, DEEP - .14, '#F7C948')
    box((1.9, DEEP + .9, 3.0), (4.4, .05, 4.2), glow('#8FD3F5', .85, 'house'), b=0); [ball((1.9 + a, DEEP + .8, b), q, M('#FFFFFF', .9, emit=.5), (1.3, .1, .8), seg=24) for a, b, q in ((-.55, 3.55, .26), (-.25, 3.62, .34), (.08, 3.55, .24), (.7, 3.05, .2), (.92, 3.05, .15))]
    prism([(-2.1, -1.2), (2.1, -1.2)] + [(q, .12 + .16 * math.sin(q * 1.9 + .6)) for q in np.linspace(2.1, -2.1, 30)], .05, M('#6DBE5B', .8, emit=.25), loc=(1.9, DEEP + .75, 2.15), b=0)
    # kapı
    x = 4.92; dc = wood('#E8745A', .4, .4, .1, 1, 'z')
    box((x, DEEP - .06, 1.72), (1.72, .16, 3.44), cr, b=.05); box((x, DEEP - .13, 1.62), (1.38, .1, 3.2), dc, b=.03)
    for z, h in ((.85, 1.05), (2.25, 1.35)): box((x, DEEP - .19, z), (.98, .05, h), wood('#F08B73', .4, .4, .1, 1, 'z'), b=.04)
    ball((x - .54, DEEP - .28, 1.55), .09, brass(), seg=24); cyl((x - .54, DEEP - .2, 1.55), .05, .14, brass(), (90, 0, 0)); box((x, DEEP - .62, .02), (1.5, .8, .05), M('#3F5FA8', .95), b=.02)

def cushion(x, y, z, w, d, h, m, rot=(0, 0, 0)): return box((x, y, z), (w, d, h), m, rot, .16)
def leg(x, y, h=.52): lathe([(0, 0), (.07, 0), (.1, .12), (.12, h), (0, h)], raw('#8A4F2A'), loc=(x, y, 0), seg=24)
def seat(cx, cy, w, c, c2, n):
    """Koltuk takımı: altı açık (ayaklı), arkası yüksek."""
    m, m2 = M(c, .85), M(c2, .85)
    with G(cx, cy, 0):
        for sx in (-1, 1): [leg(sx * (w / 2 - .22), y) for y in (-.5, .5)]
        cushion(0, 0, .68, w - .1, 1.3, .3, m)
        cushion(0, .56, 1.18, w - .12, .34, 1.12, m, (-7, 0, 0))
        for i in range(n): xx = (i - (n - 1) / 2) * (w - .72) / n; cushion(xx, -.1, .92, (w - .76) / n, 1.12, .28, m2); cushion(xx, .4, 1.34, (w - .8) / n, .3, .72, m2, (-9, 0, 0))
        for sx in (-1, 1): cushion(sx * (w / 2 - .19), -.02, .95, .38, 1.36, .68, m); cyl((sx * (w / 2 - .19), -.7, 1.2), .13, .04, m2, (90, 0, 0), .015)
def furniture():
    # halı
    for i, c in enumerate(('#3F5FA8', '#FFF3DA', '#5E86D6')): box((-.35, 1.3, .012 + i * .006), (5.4 - i * .34, 2.1 - i * .3, .02), M(c, .97), b=.008)
    seat(-1.9, 2.95, 3.3, '#D5483E', '#E2635A', 2); seat(3.05, 2.5, 1.75, '#E0A52C', '#F0BC4B', 1)
    # masa
    with G(-5.65, 1.5, 0):
        box((0, 0, 1.33), (1.95, 1.35, .13), raw('#E0B47C'), b=.05); box((0, 0, 1.2), (1.66, 1.08, .16), c_('#1F8A8C'), b=.03)
        for sx in (-1, 1): [lathe([(0, 0), (.07, 0), (.075, .1), (.055, .16), (.1, .7), (.1, 1.2), (0, 1.2)], c_('#1F8A8C'), loc=(sx * .78, y, 0), seg=24) for y in (-.5, .5)]
    # duvar rafı
    box((-1.9, DEEP - .42, 3.24), (2.5, .8, .11), raw('#C98B4E'), b=.03)
    for s in (-1, 1): prism([(0, 0), (0, -.5), (-.12, -.5), (-.52, -.08), (-.52, 0)], .1, raw('#A66A38'), 'x', (-1.9 + s * .95, DEEP - .06, 3.2), .02)
    # dolap: kapakları açık
    with G(-5.75, DEEP - .55, 0):
        g, g2 = c_('#2C8C93'), c_('#37A3A9'); w, h = 1.75, 2.85
        for s in (-1, 1): box((s * (w / 2 - .05), 0, h / 2 + .1), (.1, .95, h), g, b=.02)
        box((0, .44, h / 2 + .1), (w, .06, h), wood('#7FD0CB', .6), b=.01); [box((0, 0, z), (w - .12, .92, .08), g2, b=.02) for z in (.24, 1.36, 2.42)]
        box((0, -.02, h + .1), (w + .2, 1.1, .16), g, b=.04); box((0, 0, .1), (w + .06, 1.0, .2), g, b=.04)
        for s in (-1, 1):
            with G(s * (w / 2 - .02), -.46, h / 2 + .1, s * 98): box((-s * .42, 0, 0), (.84, .07, h - .1), g2, b=.03); [box((-s * .42, -.045, z), (.58, .03, 1.0), g, b=.03) for z in (-.65, .65)]; ball((-s * .76, -.09, .05), .06, brass(), seg=16)
        for i, c in enumerate(('#FFFFFF', '#F06A7A', '#FFD35A')): cyl((-.45 + i * .02, -.02, .34 + i * .13), .3 - i * .02, .12, M(c, .9), b=.05)   # alt raf: havlular
        for x, c in ((.35, '#E8745A'), (.6, '#FFF3DA')): lathe([(0, 0), (.12, 0), (.15, .2), (.1, .36), (.11, .42), (0, .42)], M(c, .3, coat=.5), loc=(x, .05, .28))
    # hasır sepet
    with G(6.28, 1.55, 0):
        r = random.Random(2); cs = [M(c, .75) for c in ('#C98B4E', '#D9A066', '#B97A42')]
        for k in range(8):
            z = .08 + k * .105; R_ = .5 + k * .013
            for i in range(26): a = (i + (k % 2) * .5) / 26 * 2 * pi; box((math.cos(a) * R_, math.sin(a) * R_ * .86, z), (.05, .125, .1), cs[(i + k) % 3], (0, 0, math.degrees(math.atan2(math.sin(a) * .86, math.cos(a)))), .02)
        torus((0, 0, .9), .6, .055, raw('#A66A38')).scale = (1, .86, 1); cyl((0, 0, .05), .48, .06, cs[2]).scale = (1, .86, 1); cyl((0, 0, .5), .47, .84, M('#6B4322', .9), b=.0).scale = (.99, .85, .0001)
        for s in (-1, 1): line([(s * .58, -.18, .86), (s * .72, -.12, 1.08), (s * .72, .12, 1.08), (s * .58, .18, .86)], .04, raw('#A66A38'))

def outside():
    g = noise_mix(mat('grass', lin('#58A03F'), .95, sheen=.2), lin('#4A9237'), lin('#74B94B'), 1.1, 5, .3, .7, .6, 40); box((0, 20, -.62), (120, 94, .3), g, b=.001)
    r = random.Random(5); cs = [wood(c, .55, .2, .12) for c in ('#D9C3A0', '#CDB18A', '#E3D0B0', '#C2A67F')]
    for j in range(3):   # patika
        x = -22 + (.4 if j % 2 else 0)
        while x < 22: w = r.uniform(.7, 1.1); box((x + w / 2, -1.12 - j * .56, -.45), (w - .06, .5, .1), r.choice(cs), b=.045); x += w
    for s in (-1, 1): flowerbox(s * 5.1, -.55, -.32, 3.4, ('#F06A7A', '#FFD35A', '#FFFFFF') if s < 0 else ('#7A6BE0', '#FFD35A', '#FF8A5C'), 6 + s)
    for x, y, s, k, c in ((-10.4, 5.2, 1.45, 0, '#3E9E5A'), (10.5, 6.0, 1.5, 1, '#2E8A66'), (-9.4, 10.5, 1.5, 1, '#2E8A66'), (9.5, 11.0, 1.3, 2, '#E88B3A'), (-12.9, 8.6, 1.6, 2, '#E88B3A'), (12.9, 9, 1.7, 0, '#57AE4E'), (-7.3, -20.5, 1.25, 2, '#57AE4E'), (7.4, -21.5, 1.3, 0, '#3E9E5A')): toytree(x, y, -.47, s, c, k)
    # çalılar, çiçekler ve arka bahçe çiti
    for x, y in ((-7.0, -16.2), (-5.9, -17.0), (6.6, -17.2), (7.3, -16.0), (-6.9, -3.6), (7.1, -3.5)):
        for k in range(5): a = k * 1.256; ball((x + math.cos(a) * .42, y + math.sin(a) * .32, -.12 + (k % 2) * .16), .46, M(('#4FA357', '#3F9150')[k % 2], .9), (1, 1, .85), seg=18)
        for k in range(7): a = r.uniform(0, 6.28); ball((x + math.cos(a) * .62, y - .2 + math.sin(a) * .4, .16 + r.uniform(-.12, .16)), .1, M(r.choice(('#FFFFFF', '#F06A7A', '#FFD35A')), .6), seg=12)
    for i in range(70):
        x, y = r.uniform(-14, 14), r.uniform(-16, 26)
        if abs(x) < 8.2 and -3.2 < y < 10.2 or -3 < y < -.3: continue
        c = r.choice(('#FFFFFF', '#FFD35A', '#F06A7A', '#B79BF0'))
        for k in range(r.randint(2, 4)): a, d = r.uniform(0, 6.28), r.uniform(.1, .4); ball((x + math.cos(a) * d, y + math.sin(a) * d, -.38), .085, M(c, .6), (1, 1, .7), seg=12); ball((x + math.cos(a) * d, y + math.sin(a) * d, -.33), .035, M('#F2A900', .6), seg=8)
    fm = c_('#FFFDF4')
    for i in range(62): x = -17 + i * .56; prism([(-.17, 0), (.17, 0), (.17, .95), (0, 1.18), (-.17, .95)], .08, fm, loc=(x, 14.4, -.45), b=.02)
    for z in (.0, .42): box((0, 14.5, z), (35, .08, .14), fm, b=.02)
    for i in range(15): toytree(-19 + i * 2.8 + r.uniform(-.7, .7), 18 + r.uniform(-1, 1.6), -.47, r.uniform(1.2, 1.8), r.choice(('#3E9E5A', '#2E8A66', '#57AE4E', '#E88B3A')), r.choice((0, 1, 2)))
    for i in range(12): toytree(-20 + i * 3.6 + r.uniform(-.7, .7), 23 + r.uniform(-1, 1.6), -.47, r.uniform(1.4, 2), r.choice(('#3E9E5A', '#2E8A66', '#4B9C6B')), 1)

# ---- eşyalar: tabanı (0,0,0)'da, önü -y ----------------------------------
def lamp_():
    lathe([(0, 0), (.36, 0), (.36, .05), (.1, .12), (.05, .2), (.045, 1.25), (0, 1.25)], brass()); lathe([(.24, 1.82), (.47, 1.16), (.45, 1.16), (.22, 1.8)], M('#FFF0C8', .7, emit=.55)); [torus((0, 0, z), r_, .022, M('#E8745A', .6)) for z, r_ in ((1.165, .465), (1.815, .235))]
    ball((0, 0, 1.42), .12, M('#FFE9A8', .4, emit=3), seg=20); ball((0, 0, 1.9), .06, brass(), seg=16)
def plant_():
    lathe([(0, 0), (.27, 0), (.38, .5), (.42, .52), (.42, .62), (.35, .62), (.33, .5), (0, .5)], c_('#E8745A')); torus((0, 0, .33), .345, .022, M('#FFF3DA', .5)); cyl((0, 0, .53), .33, .04, M('#4A2E1C', .95)); r = random.Random(3)
    for i in range(17):
        a = i * 2.4; t = i / 16; L = 1.12 - .35 * t; lean = .2 + .62 * (1 - t); m = M(('#3E9E5A', '#57AE4E', '#2E8A66')[i % 3], .5, coat=.3); A = np.zeros((14, 5, 3))
        for u in range(14):
            k = u / 13; q = lean * k ** 1.5 * .85; z = .55 + L * (k - .32 * lean * k ** 3); wd = .15 * math.sin(pi * min(1, .06 + k * .94)) ** .8 + .004
            for v in range(5): s = (v / 4 - .5) * 2; A[u, v] = (math.cos(a) * q - math.sin(a) * s * wd, math.sin(a) * q + math.cos(a) * s * wd, z + abs(s) * .035)
        kit.grid('leaf', A, m).modifiers.new('s', 'SOLIDIFY').thickness = .018
def guitar_(lie=False):
    with G(0, .1 if not lie else 0, 0, 0, 1, rx=-10):
        b = raw('#D98A3D'); out = []
        for a in np.linspace(0, 2 * pi, 60, endpoint=False): z = -math.cos(a); w = (.44 - .1 * (z + 1) / 2 * 1.0) * abs(math.sin(a)) ** .75 * (1 - .24 * math.exp(-((z - .12) / .26) ** 2)); out.append((math.copysign(w, math.sin(a)), .52 + z * .48))
        prism(out, .24, wood('#C9702B', .3, .7), b=.04); prism([(x * .93, .52 + (z - .52) * .94) for x, z in out], .05, wood('#F0B45E', .25, .8), loc=(0, -.115, 0), b=.015)
        cyl((0, -.145, .68), .125, .02, M('#2A1710', .6), (90, 0, 0), .004); torus((0, -.147, .68), .15, .016, M('#8A3A1E', .4), (90, 0, 0)); box((0, -.16, .3), (.34, .05, .06), raw('#5B351C'), b=.015)
        box((0, -.12, 1.3), (.12, .07, .92), raw('#5B351C'), b=.015); [box((0, -.16, .95 + i * .11), (.115, .012, .012), brass(), b=.002) for i in range(7)]; box((0, -.09, 1.84), (.19, .06, .28), raw('#8A4F2A'), (-6, 0, 0), .03)
        for s in (-1, 1): [ball((s * .13, -.09, 1.76 + i * .09), .033, brass(), seg=12) for i in range(3)]
        for i in range(4): x = -.036 + i * .024; line([(x, -.19, .3), (x, -.172, 1.0), (x, -.165, 1.74)], .0045, M('#F4F4F4', .2, .8))
    if not lie: [line([(s * .1, .12, .5), (s * .26, .3, .05)], .025, M('#2B3140', .4)) for s in (-1, 1)]; line([(-.3, -.12, .1), (0, .02, .07), (.3, -.12, .1)], .028, M('#2B3140', .4))
def umbrella_(stand=True):
    z0 = .08
    if stand: lathe([(0, 0), (.24, 0), (.26, .05), (.25, .4), (.21, .4), (.2, .06), (0, .05)], c_('#3F5FA8')); torus((0, 0, .4), .235, .025, brass())
    with G(0, 0, z0, 0, 1, ry=4):
        cs = ('#E5484D', '#FFD35A'); n = 8; A = np.zeros((49, 12, 3)); C = np.zeros((49, 12, 3))
        for i in range(49):
            a = i / 48 * 2 * pi
            for j in range(12): t = j / 11; r = (.045 + .125 * math.sin(pi * (.08 + .8 * t)) ** .9) * (1 + .16 * math.cos(n * a + t * 3)); A[i, j] = (math.cos(a + t * .9) * r, math.sin(a + t * .9) * r, .16 + t * 1.08); C[i, j] = lin(cs[int(i / 48 * n + .5) % 2])
        o = kit.grid('u', A, kit.vcol(mat('umb', lin('#E5484D'), .55, coat=.2)), C); cyl((0, 0, .08), .018, .2, brass()); line([(0, 0, 1.2), (0, 0, 1.52), (0, 0, 1.62)], .028, raw('#8A4F2A')); line([(0, 0, 1.6), (.02, 0, 1.74), (.12, 0, 1.8), (.22, 0, 1.73), (.23, 0, 1.62)], .038, raw('#8A4F2A')); torus((0, 0, .86), .155, .018, M('#FFF3DA', .5))
def robot_():
    b, g, y = M('#4FA3E0', .25, coat=.8), M('#DDE3E8', .2, .8), M('#FFD35A', .3, coat=.6)
    for s in (-1, 1): box((s * .16, -.03, .06), (.22, .34, .12), y, b=.04); cyl((s * .16, 0, .18), .065, .16, g)
    box((0, 0, .46), (.62, .42, .46), b, b=.07); box((0, -.22, .47), (.4, .02, .27), M('#FFF3DA', .4), b=.02); [ball((-.11 + i * .11, -.24, .53), .035, M(c, .3, emit=.4), seg=14) for i, c in enumerate(('#E5484D', '#FFC21A', '#35C05A'))]; box((0, -.24, .41), (.26, .02, .05), M('#3F5FA8', .5), b=.006)
    for s in (-1, 1): ball((s * .36, 0, .58), .085, g, seg=18); line([(s * .38, 0, .56), (s * .47, -.05, .44), (s * .46, -.16, .34)], .05, g); torus((s * .46, -.2, .3), .06, .028, y, (60, 0, 0))
    cyl((0, 0, .72), .09, .1, g); box((0, 0, .92), (.52, .4, .34), b, b=.08); [cyl((s * .12, -.2, .95), .085, .05, M('#FFFFFF', .3), (90, 0, 0), .015) for s in (-1, 1)]; [ball((s * .12 + .012, -.225, .95), .043, M('#1D1D22', .2), seg=14) for s in (-1, 1)]; line([(-.1, -.205, .83), (0, -.215, .805), (.1, -.205, .83)], .014, M('#1D1D22', .4))
    line([(0, 0, 1.08), (0, 0, 1.2)], .016, g); ball((0, 0, 1.23), .05, M('#E5484D', .25, emit=.5), seg=16); [cyl((s * .28, 0, .93), .07, .06, y, (0, 90, 0)) for s in (-1, 1)]
def teddy_():
    f, l = M('#B9743A', .95), M('#EBCB9A', .95)
    ball((0, .02, .36), .3, f, (1, .9, 1.05)); ball((0, -.17, .35), .19, l, (1, .6, 1.05)); ball((0, -.03, .8), .265, f, (1.05, .95, .95))
    for s in (-1, 1): ball((s * .2, .0, 1.0), .095, f, (1, .6, 1), seg=24); ball((s * .2, -.045, 1.0), .055, l, (1, .5, 1), seg=18); ball((s * .2, -.24, .12), .125, f, (.95, 1.35, .9), seg=24); ball((s * .2, -.395, .13), .075, l, (1, .4, 1), seg=18); ball((s * .32, -.1, .5), .1, f, (.8, 1, 1.5), (30, s * -28, 0), seg=24); ball((s * .095, -.25, .85), .03, M('#1D1D22', .15, coat=1), seg=14)
    ball((0, -.25, .75), .115, l, (1.1, .75, .85), seg=24); ball((0, -.335, .785), .042, M('#3A2417', .3, coat=.6), (1.3, .8, .9), seg=16); line([(-.05, -.325, .7), (0, -.335, .685), (.05, -.325, .7)], .01, M('#3A2417', .5))
    for s in (-1, 1): ball((s * .1, -.235, .575), .085, M('#E5484D', .7), (1.2, .5, .8), (0, s * 20, 0), seg=18)
    ball((0, -.255, .575), .04, M('#B8302F', .7), seg=14)
def hat_():
    m = M('#8E4FB5', .9); lathe([(0, .02), (.52, .0), (.545, .03), (.53, .06), (.33, .08), (.3, .1), (.285, .36), (.24, .42), (.1, .415), (0, .39)], m, seg=64); lathe([(.312, .09), (.318, .1), (.306, .19), (.298, .19)], M('#FFD35A', .6), seg=64); prism([(0, 0), (.13, .08), (.13, -.08)], .03, M('#FFD35A', .6), loc=(.05, -.32, .14)); prism([(0, 0), (-.13, .08), (-.13, -.08)], .03, M('#FFD35A', .6), loc=(.05, -.32, .14))
def book_():
    with G(0, 0, 0, -14):
        for z in (.02, .2): box((0, 0, z), (.86, .62, .04), M('#2F8F5B', .5, coat=.3), b=.012)
        cyl((-.43, 0, .11), .108, .62, M('#2F8F5B', .5, coat=.3), (90, 0, 0), .01); box((.0, 0, .11), (.8, .56, .15), M('#FFF8E8', .9), b=.008); box((.04, 0, .223), (.62, .42, .006), M('#FFD35A', .5), b=.002); prism([(math.cos(a) * (.13 if k % 2 else .06), math.sin(a) * (.13 if k % 2 else .06)) for k, a in enumerate(np.linspace(.3, .3 + 2 * pi, 10, endpoint=False))], .012, M('#E5484D', .5), 'z', loc=(.04, 0, .232), b=.002)
        prism([(0, 0), (.07, 0), (.07, -.2), (.035, -.15), (0, -.2)], .006, M('#E5484D', .6), 'z', loc=(.2, -.27, .12), b=0)
def camera_():
    b = M('#2F3542', .45, coat=.4); s_ = M('#E3E7EB', .2, .8); box((0, 0, .235), (.72, .28, .42), b, b=.06); box((0, 0, .42), (.72, .285, .09), s_, b=.03); box((0, 0, .5), (.24, .24, .12), s_, b=.03)
    cyl((0, -.17, .23), .19, .14, s_, (90, 0, 0), .02); cyl((0, -.27, .23), .165, .14, b, (90, 0, 0), .02); cyl((0, -.335, .23), .13, .02, M('#1E4D86', .05, .3, coat=1), (90, 0, 0), .005); ball((-.05, -.345, .28), .03, M('#FFFFFF', .1, emit=.6), (1, .3, 1), seg=12)
    cyl((-.25, 0, .49), .06, .07, M('#E5484D', .3, coat=.5)); box((.23, -.13, .42), (.13, .04, .07), M('#FFF6C8', .1, emit=.5), b=.012); line([(-.36, 0, .4), (-.52, -.1, .25), (-.5, -.3, .03), (0, -.5, .02), (.5, -.3, .03), (.52, -.1, .25), (.36, 0, .4)], .022, M('#C9562B', .7), 10)
def clock_():
    c = c_('#E5484D'); cyl((0, 0, .48), .4, .2, c, (90, 0, 0), .05, seg=64); cyl((0, -.1, .48), .34, .03, M('#FFFDF5', .4), (90, 0, 0), .006, seg=64); torus((0, -.1, .48), .36, .028, brass(), (90, 0, 0))
    for i in range(12): a = i * pi / 6; box((math.sin(a) * .28, -.12, .48 + math.cos(a) * .28), (.02, .012, .055 if i % 3 else .08), M('#1F3557', .5), (0, math.degrees(a), 0), .003)
    box((-.055, -.13, .545), (.034, .014, .18), M('#1F3557', .4), (0, -42, 0), .005); box((.075, -.135, .555), (.024, .014, .24), M('#1F3557', .4), (0, 45, 0), .005); ball((0, -.135, .48), .028, brass(), seg=12)
    for s in (-1, 1): ball((s * .22, 0, .86), .13, brass(), (1, .8, .75), (0, s * 28, 0), seg=24); cyl((s * .24, 0, .08), .035, .2, brass(), (0, s * -22, 0))
    line([(-.09, 0, .9), (0, 0, 1.0), (.09, 0, .9)], .02, brass())
def picture_(wall=False):
    with G(0, 0, 0, 0, 1, rx=0 if wall else -9):
        fr = wood('#E3A83E', .35, .5); w, h = 1.16, .94
        for s in (-1, 1): box((s * w / 2, 0, h / 2 + .06), (.12, .1, h + .12), fr, b=.02); box((0, .005, h / 2 + .06 + s * h / 2), (w, .085, .12), fr, b=.012)
        box((0, .02, h / 2 + .06), (w, .04, h), M('#8FD3F0', .7), b=.002); ball((.3, -.0, .76), .11, M('#FFD12E', .6), (1, .12, 1)); prism([(-.54, .1), (.54, .1), (.54, .36), (.2, .5), (-.1, .38), (-.54, .46)], .02, M('#6DBE5B', .7), loc=(0, -.01, 0), b=.004)
        box((-.2, -.03, .45), (.26, .02, .2), M('#FFF3DA', .7), b=.004); prism([(-.18, 0), (.18, 0), (0, .16)], .02, M('#E5484D', .7), loc=(-.2, -.03, .55), b=.004); box((-.2, -.045, .41), (.06, .01, .12), M('#8A4F2A', .7), b=.002)
    if not wall: line([(0, .22, .85), (0, .42, .02)], .03, raw('#8A4F2A'))
ITEM_ = {'lamp': lamp_, 'plant': plant_, 'guitar': guitar_, 'umbrella': umbrella_, 'robot': robot_, 'teddy-bear': teddy_, 'hat': hat_, 'book': book_, 'camera': camera_, 'clock': clock_, 'picture': picture_}
def place(item, spot):
    """Eşyayı yerine uygun duruşla koyar."""
    x, y, z = SPOTS[spot]['at']; k = 1.0; rot = 0; tilt = {}
    soft = spot in ('os', 'oa')
    if spot in ('w1', 'w2'):
        with G(x, DEEP - .16, z - (.55 if item == 'picture' else .5), 0, 1.08): picture_(True) if item == 'picture' else clock_()
        return
    if spot == 'ib':
        with G(x, y + (.05 if item != 'umbrella' else 0), {'umbrella': .1, 'robot': .28, 'teddy-bear': .32, 'hat': .62, 'book': .62, 'camera': .56, 'clock': .4}[item], 0, .92, ry=10 if item in ('robot', 'umbrella') else 0, rx=-55 if item == 'book' else 0): umbrella_(False) if item == 'umbrella' else ITEM_[item]()
        return
    if soft and item in ('guitar', 'umbrella'):   # koltuğa yaslanır
        with G(x, y - .1, z + .02, 0, .95, rx=-20, ry=14 if item == 'guitar' else 20): guitar_(True) if item == 'guitar' else umbrella_(False)
        return
    if soft and item == 'picture':
        with G(x, y + .05, z, 0, 1, rx=-12): picture_(True)
        return
    if spot == 'ot' and item in ('guitar', 'umbrella'):  # masaya yatar
        with G(x - .85, y - (.0 if item == 'guitar' else .1), z + (.14 if item == 'guitar' else .14), 0, .92, ry=90, rx=0):
            with G(0, 0, 0, 90): guitar_(True) if item == 'guitar' else umbrella_(False)
        return
    if spot in ('ic',): k = .9
    if spot in ('oh', 'oc'): k = .95
    if soft: y += .1
    with G(x, y, z, rot, k): ITEM_[item]()

def camera_at(w, h, wide=WIDE, up=0, right=0):
    """Genişliği `wide` olan görüntü; up/right: bakılan noktayı kaydırır (perspektif değişmez)."""
    e = math.radians(EL); t = Vector((CX, 0, CZ)); c = t + Vector((0, -math.cos(e), math.sin(e))) * DIST
    cam = kit.camera(tuple(c), tuple(t), lens=36 * DIST / wide); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.clip_end = 400; cam.data.shift_x, cam.data.shift_y = right / wide, up / wide; bpy.context.scene.camera = cam; return cam
def daylight():
    sky((.16, .46, .96), (.80, .90, .98), 1.0)
    for g in GLOW.values(): [setattr(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value', p) for m, p in g]
    sun((math.radians(47), math.radians(-14), math.radians(-24)), 3.0, .06, (1, .93, .80))
    a = kit.area((1.1, -7, 9.5), (0, 3, 1.5), 420, 7, (1, .95, .88)) if hasattr(kit, 'area') else None
def setup(w, h, samples):
    s = scene(w, samples); s.render.resolution_x, s.render.resolution_y = w, h; s.render.film_transparent = False; random.seed(1); return s
