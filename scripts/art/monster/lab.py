"""Monster Lab: canavar atölyesi (bpy 5.x). Clock Town'ın takımını kullanır (../clock/town.py, ../words/wk.py).
x sağa, y odanın içine, z yukarı; zemin z=0. Aynı makine iki kompozisyonda durur: geniş ekran (wide) ve telefon (tall)."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..', 'clock'))
from town import *
import town
from bpy_extras.object_utils import world_to_camera_view as wcv
c_ = lambda c, **k: wood(c, .38, .45, **k)
PLUM, PLUM2, CORAL, TEAL, MINT = '#5E4585', '#6A5094', '#E8604C', '#1F9A94', '#BFE6DC'
WALL = 3.7                       # arka duvar
TOP = 1.2                        # platformun üstü (canavarın bastığı yer)
EL, DIST = 11, 46
# Kompozisyon: görülen genişlik ve yükseklik (birim), bakılan nokta, makine / kol / çocuk yerleri
VIEW = {'wide': dict(w=15.2, h=11.4, cx=0, cz=3.72, mx=-1.0, lever=2.42, board=(3.05, 7.35, .62, 6.05)),
        'tall': dict(w=7.7, h=17.2, cx=0, cz=2.1, mx=0.0, lever=3.0, board=None),
        'party': dict(w=15.2, h=11.4, cx=0, cz=3.72, mx=0), 'party_tall': dict(w=7.7, h=17.2, cx=0, cz=2.1, mx=0)}
P_ = {}                          # oyunun bilmesi gereken noktalar (dünya)
def pt(name, *p): P_.setdefault(name, []).append(p)

def flask(x, y, z, kind, c, s=1, level=.55, name=True):
    """Kaynayan renkli şişe: yuvarlak, konik ya da tüp."""
    g = M('#DDF6FF', .03, glass=.26, coat=1); liq = glow(c, .55, 'house'); ring = M('#FFFFFF', .1, coat=1)
    with G(x, y, z, 0, s):
        if kind == 'round':
            lathe([(0, .0), (.22, .02), (.4, .16), (.48, .4), (.4, .64), (.2, .78), (.12, .86), (.12, 1.16), (.17, 1.2)], g); lathe([(0, .03), (.2, .05), (.37, .18), (.44, .4), (.42, level * .95), (0, level * .95)], liq); torus((0, 0, 1.2), .15, .03, ring); torus((0, 0, .02), .25, .05, raw('#A66A38')); top = 1.25
        elif kind == 'cone':
            lathe([(0, 0), (.42, 0), (.47, .06), (.14, .8), (.12, .88), (.12, 1.1), (.17, 1.14)], g); r = .45 - .32 * (level * .72 / .74); lathe([(0, .03), (.4, .03), (.43, .07), (r, level * .72), (0, level * .72)], liq); torus((0, 0, 1.14), .15, .03, ring); top = 1.18
        else:
            lathe([(0, 0), (.1, .02), (.16, .12), (.16, .95), (.2, 1.0)], g); lathe([(0, .03), (.09, .04), (.13, .13), (.13, level), (0, level)], liq); torus((0, 0, 1.0), .18, .025, ring); top = 1.05
        for i in range(3): ball((-.12 + .12 * i, -.3 + .05 * i, .16 + .13 * i), .035 + .01 * (i % 2), M('#FFFFFF', .1, glass=.6, coat=1), seg=12)
    if name: pt('flasks', x, y, z + top * s)
def pipe(pts, r=.13, m=None, joints=True):
    m = m or brass(.22); poly_(pts, r, m)
    if joints:
        for p, q in zip(pts, pts[1:]):
            d = Vector(q) - Vector(p); rot = d.to_track_quat('Z', 'Y').to_euler()
            for k in (.16, .84):
                if d.length > .9: o = cyl(tuple(Vector(p) + d * k), r * 1.35, .12, m, b=.02, seg=28); o.rotation_euler = rot
def poly_(pts, r, m):
    """Köşeleri yuvarlatılmış boru."""
    out = [Vector(pts[0])]; R_ = r * 2.4
    for a, b, c in zip(pts, pts[1:], pts[2:]):
        a, b, c = Vector(a), Vector(b), Vector(c); u, v = (a - b).normalized(), (c - b).normalized(); p, q = b + u * R_, b + v * R_; out += [p] + [p * (1 - t) ** 2 + b * 2 * t * (1 - t) + q * t * t for t in (.25, .5, .75)] + [q]
    out.append(Vector(pts[-1])); cu = bpy.data.curves.new('pipe', 'CURVE'); cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.use_fill_caps = '3D', r, 8, True; s = cu.splines.new('POLY'); s.points.add(len(out) - 1)
    for p, q in zip(s.points, out): p.co = (*q, 1)
    s.use_smooth = True; cu.materials.append(m); o = bpy.data.objects.new('pipe', cu); bpy.context.collection.objects.link(o); return o
def gauge(x, y, z, r, a=30, c=CORAL):
    cyl((x, y, z), r, .16, brass(), (90, 0, 0), .04, seg=56); cyl((x, y - .08, z), r * .84, .03, M('#FFF8E6', .35, coat=.6), (90, 0, 0), .005, seg=56)
    for i in range(9): t = math.radians(-120 + i * 30); box((x + math.sin(t) * r * .68, y - .1, z + math.cos(t) * r * .68), (.025, .012, r * .14), '#33264A' if i < 6 else '#E3331F', (0, math.degrees(t), 0), .001)
    t = math.radians(a); line([(x, y - .12, z), (x + math.sin(t) * r * .3, y - .12, z + math.cos(t) * r * .3), (x + math.sin(t) * r * .6, y - .12, z + math.cos(t) * r * .6)], [.03, .024, .012], '#E3331F'); ball((x, y - .12, z), .05, brass(), seg=16)
def wheel(x, y, z, r, c):
    torus((x, y, z), r, .05, c_(c), (90, 0, 0)); [line([(x - math.cos(a) * r, y, z - math.sin(a) * r), (x, y, z), (x + math.cos(a) * r, y, z + math.sin(a) * r)], .035, c_(c)) for a in (0, pi / 3, 2 * pi / 3)]; ball((x, y - .03, z), .09, brass(), seg=20)

def room_(x0, x1, zt=9.5, y0=-9):
    """Döşeme, duvar, lambri."""
    r = random.Random(3); n = 1.02
    for i in range(int((x1 - x0) / n) + 2):
        for j in range(int((WALL - y0) / n) + 1):
            c = ('#F3DDB4', '#D98E5F')[(i + j) % 2]; m = wood(c, .34, .5, .08); box((x0 + (i + .5) * n - .3, WALL - (j + .5) * n, -.05), (n - .03, n - .03, .1), m, b=.018)
    box(((x0 + x1) / 2, (y0 + WALL) / 2, -.12), (x1 - x0 + 2, WALL - y0, .08), M('#7A4A35', .9), b=0)
    box(((x0 + x1) / 2, WALL + .12, zt / 2), (x1 - x0 + 2, .24, zt), M(PLUM, .85), b=0); w = .62
    for i in range(int((x1 - x0) / w) + 2):
        if i % 2: box((x0 + (i + .5) * w, WALL - .006, zt / 2 + .6), (w, .014, zt), M(PLUM2, .85), b=.001)
    cr = c_(CREAM); box(((x0 + x1) / 2, WALL - .04, .8), (x1 - x0 + 2, .08, 1.6), wood('#F4E6CB', .5, .25, .05), b=.001); box(((x0 + x1) / 2, WALL - .1, 1.64), (x1 - x0 + 2, .2, .14), cr, b=.03); box(((x0 + x1) / 2, WALL - .08, .16), (x1 - x0 + 2, .16, .32), cr, b=.03)
    k = 1.15
    for i in range(int((x1 - x0) / k) + 2): box((x0 + (i + .3) * k, WALL - .09, .92), (.86, .06, .98), wood('#FBF0DA', .5, .25, .05), b=.03)

def bulb(x, y, z, a=0):
    with G(x, y, z): cyl((0, .0, 0), .13, .16, brass(), (90, 0, 0), .02, seg=24); ball((0, -.13, 0), .125, glow('#FFD98A', 2.2, 'house'), (1, .9, 1), seg=24)
    pt('bulbs', x, y - .15, z)
def machine(x):
    """Platform, ampullü yuvarlak arkalık, iki kule ve borular."""
    with_y = 1.75; R0 = 3.05; cz = 4.05
    # platform
    lathe([(0, 0), (2.62, 0), (2.66, .08), (2.66, .3), (2.5, .36), (2.44, .42), (2.44, .86), (2.52, .92), (2.6, 1.0), (2.6, 1.12), (2.5, TOP - .02), (2.32, TOP - .02), (0, TOP - .02)], c_(CORAL), loc=(x, 0, 0), seg=120)
    torus((x, 0, 1.06), 2.6, .085, brass()); torus((x, 0, .3), 2.62, .07, brass()); lathe([(0, TOP - .02), (2.28, TOP - .02), (2.28, TOP + .0), (2.2, TOP + .015), (0, TOP + .015)], M('#FFF3DA', .5, coat=.3), loc=(x, 0, 0), seg=96); [lathe([(q - .06, TOP + .012), (q - .05, TOP + .02), (q + .05, TOP + .02), (q + .06, TOP + .012)], M(TEAL, .5, coat=.4), loc=(x, 0, 0), seg=96) for q in (1.95, 1.2)]
    for i in range(9):
        a = math.radians(-90 + (i - 4) * 20); px, py = x + math.cos(a) * 2.47, math.sin(a) * 2.47; o = ball((px, py, .64), .13, glow(('#FFE08A', '#8FF0D8')[i % 2], 1.7, 'house'), seg=24); t = torus((px, py, .64), .15, .035, brass(), (90, 0, math.degrees(a) + 90)); pt('lights', px, py, .64)
    # arkalık
    cyl((x, with_y + .3, cz), R0 + .34, .5, c_(TEAL), (90, 0, 0), .08, seg=128); torus((x, with_y + .03, cz), R0 + .2, .11, brass(), (90, 0, 0)); cyl((x, with_y + .06, cz), R0, .2, M('#F6EBD2', .7, coat=.15), (90, 0, 0), .02, seg=128)
    for k, c in ((2.55, '#CFEBE0'), (1.75, '#E6F3E4')): cyl((x, with_y - .045 - (3 - k) * .004, cz), k, .02, M(c, .75), (90, 0, 0), .002, seg=128)
    for i in range(20): a = i / 20 * 2 * pi + pi / 20; bulb(x + math.cos(a) * (R0 + .18), with_y - .1, cz + math.sin(a) * (R0 + .18)) if cz + math.sin(a) * (R0 + .18) > 1.9 else None
    # tepe: çan kapağı, zincir borusu
    lathe([(0, 0), (.95, 0), (1.0, .08), (.95, .2), (.6, .34), (.42, .6), (.42, .9), (0, .9)], c_(CORAL), loc=(x, 2.05, 7.36), seg=64); torus((x, 2.05, 7.42), .98, .06, brass())
    # iki yan kule: bobinler ve pirinç toplar
    for s in (-1, 1):
        X = x + s * 3.28; box((X, 1.5, .5), (.95, .95, 1.0), c_(CORAL), b=.07); box((X, 1.5, 1.04), (1.08, 1.08, .12), c_(CREAM), b=.04); cyl((X, 1.5, 2.2), .24, 2.3, raw('#A66A38', 'z'), b=.02)
        [torus((X, 1.5, 1.3 + i * .16), .3, .062, M(('#D9803A', '#E89A4C')[i % 2], .25, .9)) for i in range(12)]; cyl((X, 1.5, 3.26), .38, .1, c_(CREAM), b=.03); ball((X, 1.5, 3.66), .36, brass(.14), seg=48); pt('coils', X, 1.3, 3.72)
        gauge(X, .98, .52, .32, 40 * s)
def tubes(x, wide):
    """Makineye giden borular ve renkli sıvı yolları."""
    b = brass(.22); X0 = x - 3.7; X1 = x + 3.7
    pipe([(X0 - 5, WALL - .3, 6.75), (x - 2.6, WALL - .3, 6.75), (x - 2.6, WALL - .3, 7.6), (x - .5, WALL - .5, 7.6)], .13, b); pipe([(X1 + 5, WALL - .3, 7.15), (x + 2.6, WALL - .3, 7.15), (x + 2.6, WALL - .3, 7.6), (x + .5, WALL - .5, 7.6)], .13, b)
    pipe([(x - 3.28, WALL - .25, -.1), (x - 3.28, WALL - .25, 2.4), (x - 3.7, WALL - .25, 2.4), (x - 3.7, WALL - .25, 6.75)], .1, M('#6FC9B8', .25, .2, coat=.7)); pipe([(x + 3.28, WALL - .25, -.1), (x + 3.28, WALL - .25, 3.0), (x + 3.62, WALL - .25, 3.0), (x + 3.62, WALL - .25, 7.15)], .1, M('#F08A6A', .25, .2, coat=.7))
def shelf(x, z, w, y=None):
    y = y or WALL - .42; box((x, y, z), (w, .8, .12), raw('#C98B4E'), b=.03); [prism([(0, 0), (0, -.45), (-.12, -.45), (-.5, -.08), (-.5, 0)], .1, raw('#A66A38'), 'x', (x + s * (w / 2 - .25), WALL - .06, z - .04), .02) for s in (-1, 1)]
def books(x, y, z, n, seed=1):
    r = random.Random(seed); u = x
    for i in range(n): t, h = r.uniform(.12, .2), r.uniform(.55, .78); box((u + t / 2, y, z + h / 2), (t - .01, .5, h), M(r.choice(('#E8604C', '#F2B53A', '#1F9A94', '#5AA9E6', '#F06A9A', '#FFF3DA')), .55, coat=.2), b=.015); box((u + t / 2, y - .252, z + h * .72), (t - .05, .006, .05), brass(), b=0); u += t
def chalkboard(x, z, w, h):
    """Tahtada tebeşirle çizilmiş canavar taslağı."""
    y = WALL - .1; box((x, y, z), (w, .1, h), raw('#A66A38'), b=.03); box((x, y - .04, z), (w - .22, .06, h - .22), M('#2F5A54', .85), b=.01); k = M('#F4F1E4', .9); q = lambda pts, r=.018: line([(x + a * h * .5, y - .08, z + b * h * .5) for a, b in pts], r, k, 3); ring = lambda a, b, ra, rb: q([(a + math.cos(t) * ra, b + math.sin(t) * rb) for t in np.linspace(0, 2 * pi, 26)])
    ring(-.1, -.1, .42, .5); [ring(-.1 + d, .06, .1, .1) for d in (-.17, .0, .17)]; q([(-.3, -.22), (-.1, -.34), (.1, -.22)]); q([(-.5, 0), (-.7, .2), (-.78, .12)]); q([(.3, 0), (.5, .2), (.58, .12)]); q([(-.28, -.58), (-.28, -.72), (-.4, -.72)]); q([(.08, -.58), (.08, -.72), (.2, -.72)]); q([(-.25, .36), (-.32, .6), (-.12, .4)]); q([(.05, .4), (.14, .6), (.2, .32)])
    q([(.62, .55), (.9, .55)]); q([(.62, .4), (.82, .4)]); q([(.68, -.3), (.8, -.42), (1.0, -.12)], .024)
def lamp_(x, y, z1, drop, c, power=70): line([(x, y, z1), (x, y, z1 - drop / 2), (x, y, z1 - drop)], .025, '#2E2140'); lathe([(.07, .02), (.16, 0), (.5, -.34), (.52, -.4), (.46, -.37), (.08, -.06)], c_(c), loc=(x, y, z1 - drop)); ball((x, y, z1 - drop - .32), .16, glow('#FFDFA0', 5, 'house'), seg=24); lamp((x, y, z1 - drop - .6), power, 'house', .3)
def window_(x, z, r):
    """Yuvarlak pencere: akşam göğü, ay ve yıldızlar."""
    y = WALL - .02; cyl((x, y, z), r, .06, glow('#3E63C9', .8, 'house'), (90, 0, 0), .001, seg=72); torus((x, y - .04, z), r, .12, c_(CREAM), (90, 0, 0)); torus((x, y - .1, z), r + .02, .035, brass(), (90, 0, 0)); [box((x, y - .06, z), s, c_(CREAM), b=.01) for s in ((.07, .07, 2 * r), (2 * r, .07, .07))]
    ball((x + r * .42, y - .02, z + r * .42), r * .22, glow('#FFEFB8', 1.6, 'house'), (1, .1, 1), seg=32); rr = random.Random(int(x * 10)); [ball((x + math.cos(a) * d, y - .035, z + math.sin(a) * d), .028, glow('#FFF8DA', 2.4, 'house'), (1, .4, 1), seg=8) for a, d in [(rr.uniform(0, 6.28), rr.uniform(.2, .85) * r) for _ in range(11)]]
    prism([(-r * .85, -r * .5), (-r * .5, -r * .32), (-r * .1, -r * .52), (r * .3, -r * .3), (r * .85, -r * .52), (r * .5, -r * .86), (0, -r), (-r * .5, -r * .86)], .02, glow('#2E8A66', .5, 'house'), loc=(x, y - .035, z), b=0)
def plant(x, y, s=1):
    with G(x, y, 0, 0, s):
        lathe([(0, 0), (.3, 0), (.42, .55), (.46, .57), (.46, .7), (.38, .7), (.36, .55), (0, .55)], c_('#F2B53A')); g = M('#4FB06A', .5, coat=.3); r = random.Random(2)
        for i in range(7): a = i * .9; q = .5 + .18 * (i % 3); X, Y, Z = math.cos(a) * q, math.sin(a) * q * .7, 1.25 + .28 * (i % 3) + (.3 if i == 3 else 0); line([(0, 0, .5), (X * .3, Y * .3, Z * .7), (X, Y, Z)], [.05, .045, .04], g); ball((X, Y, Z), .17 + .03 * (i % 2), M(('#F06A9A', '#8FE0C8', '#FFD35A')[i % 3], .4, coat=.5), seg=24); [ball((X + math.cos(t) * .14, Y - .1, Z + math.sin(t) * .14), .035, '#FFFFFF', seg=10) for t in (.4, 2, 4)]
def leverbase(x, y=-1.0):
    box((x, y, .5), (.95, .95, 1.0), c_(TEAL), b=.08); box((x, y, 1.04), (1.08, 1.08, .12), c_(CREAM), b=.04); box((x, y - .49, .52), (.62, .05, .62), brass(), b=.03); box((x, y - .53, .52), (.12, .04, .46), M('#2E2140', .5), b=.01); cyl((x, y, 1.22), .3, .3, brass(), (0, 90, 0), .04, seg=40); [cyl((x + s * .24, y, 1.2), .3, .12, c_(CORAL), (0, 90, 0), .03, seg=40) for s in (-1, 1)]; pt('lever', x, y - .1, 1.24)
def board(x0, x1, z0, z1):
    """Parça tepsilerinin duvarı: çerçeveli, sakin ahşap pano; önünde tezgâh."""
    y = 1.2; w, h = x1 - x0, z1 - z0; cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; box((cx, y, cz), (w, .3, h), wood('#8C5A3C', .5, .3, .14, 1, 'z'), b=.05); fr = c_(CORAL)
    for s in (-1, 1): box((cx + s * w / 2, y - .1, cz), (.28, .5, h + .28), fr, b=.06); box((cx, y - .1, cz + s * h / 2), (w + .28, .5, .28), fr, b=.06); [ball((cx + s * w / 2, y - .38, cz + q * h / 2), .1, brass(), seg=20) for q in (-1, 1)]
    for s in (-1, 1): box((cx + s * (w / 2 - .3), y + .1, z0 / 2), (.3, .4, z0), raw('#A66A38', 'z'), b=.04)
    [pt('board', a, y - .16, b) for a, b in ((x0 + .14, z1 - .14), (x1 - .14, z0 + .14))]
def bench(x0=-4.6, x1=4.6):
    """Telefonda parmağın altındaki tezgâh: tepsiler ön yüzünde durur."""
    y = -5.2; T = 1.05; box(((x0 + x1) / 2, y + .5, T), (x1 - x0, 1.2, .2), raw('#D9A066'), b=.05); box(((x0 + x1) / 2, y, T - 4.1), (x1 - x0, .3, 8), wood('#B97A4C', .5, .3, .14, 1, 'x'), b=.02); box(((x0 + x1) / 2, y - .08, T - .24), (x1 - x0, .3, .22), c_(CORAL), b=.05); [ball((x0 + i * .62, y - .25, T - .24), .05, brass(), seg=14) for i in range(16)]; pt('bench', 0, y - .16, T - .36)

def lab(v):
    q = VIEW[v]; x = q['mx']; wide = v == 'wide'; pt('feet', x, 0, TOP + .02); pt('unit', x + 1, 0, TOP + .02)
    room_(-9.5 if wide else -6, 9.5 if wide else 6, 11.5, -7); tubes(x, wide); machine(x); leverbase(q['lever'], -.9 if wide else -1.6)
    if wide:
        shelf(-6.35, 3.2, 3.1); shelf(-6.35, 5.2, 3.1); flask(-7.3, WALL - .45, 3.26, 'round', '#3FD0A0'); flask(-6.3, WALL - .45, 3.26, 'cone', '#F0609A', 1.05, .7); flask(-5.45, WALL - .45, 3.26, 'tube', '#FFC63A'); books(-7.8, WALL - .4, 5.26, 6); flask(-6.3, WALL - .45, 5.26, 'round', '#8F6BE8', .95, .6); flask(-5.35, WALL - .45, 5.26, 'cone', '#4FB4F0', .95)
        chalkboard(-6.2, 8.1, 2.9, 2.2); plant(-7.15, 2.35, 1.0); window_(5.2, 8.6, 1.15); board(*q['board']); lamp_(-4.6, 1.0, 11.3, 2.2, CORAL, 60); lamp_(2.9, 1.0, 11.3, 2.2, '#F2B53A', 60)
        cyl((-5.9, -1.4, .012), 1.65, .02, M(TEAL, .97), b=.004); cyl((-5.9, -1.4, .02), 1.4, .02, M('#FFE9BE', .97), b=.004); cyl((-5.9, -1.4, .028), 1.0, .02, M('#F2B53A', .97), b=.004); pt('host', -5.75, -1.7, .03)
    else:
        window_(-2.7, 9.9, .95); chalkboard(2.35, 10.0, 2.5, 1.9); shelf(-3.2, 8.0, 2.0); flask(-3.3, WALL - .45, 8.06, 'round', '#3FD0A0', .8); flask(-2.55, WALL - .45, 8.06, 'cone', '#F0609A', .8); bench(); lamp_(0, 1.0, 13.5, 1.6, '#F2B53A', 60); pt('host', -2.85, -2.2, .02)
def party(v):
    """Şenlik salonu: aynı atölye, ortası boş; sahne basamakları, flamalar, balonlar."""
    wide = v == 'party'; X = 9.5 if wide else 6; W = VIEW[v]['w'] / 2; room_(-X, X, 13, -8 if wide else -19); cs = ['#F2B53A', '#E8604C', '#1F9A94', '#F06A9A', '#5AA9E6', '#FFF3DA']
    for k, (y, h, c) in enumerate(((2.55, 1.5, CORAL), (1.15, .78, TEAL))):   # iki basamaklı sahne
        L = 2 * W + 3; box((0, y + .25, h / 2), (L, 1.9, h), c_(c), b=.05); box((0, y + .2, h + .03), (L, 2.0, .1), raw('#E0B47C'), b=.03); n = int(L / .8)
        for i in range(n): px = -L / 2 + (i + .5) * L / n; ball((px, y - .73, h * .52), .1, glow('#FFD98A', 2, 'house'), seg=16); pt('lights', px, y - .76, h * .52)
    def bunting(p, q_, sag, n, off=0):
        P = [(p[0] + (q_[0] - p[0]) * t, p[1], p[2] + (q_[2] - p[2]) * t - sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, n * 2 + 1)]; line(P, .025, '#FFF3DA', 3)
        for i in range(n): a, b_ = Vector(P[2 * i]), Vector(P[2 * i + 2]); pr = prism([(-.24, 0), (.24, 0), (0, -.52)], .02, M(cs[(i + off) % 6], .7), loc=(a + b_) / 2, b=.003); pr.rotation_euler = (0, -math.atan2(b_[2] - a[2], b_[0] - a[0]), 0)
    hi = 8.3 if wide else 9.6
    for k in ((-1, 1) if wide else (0,)): bunting((k * W - W * (1.05 if k else 1.1), 2.9, hi), (k * W + W * (1.05 if k else 1.1), 2.9, hi), .9, 13 if wide else 10, k + 1)
    bunting((-W * 1.1, 2.4, hi + 1.0), (W * 1.1, 2.4, hi + 1.0), .7, 22 if wide else 11, 2)
    window_(0, 6.4 if wide else 7.4, 1.35); r = random.Random(4)
    for s in (-1, 1):
        for i in range(5): bx, bz = s * (W - .7 - .55 * (i % 2)), (4.6 if wide else 5.6) + i * .62; ball((bx, 2.6 - .2 * (i % 2), bz), .46, M(cs[(i + (s > 0) * 2) % 5], .18, coat=1), (1, 1, 1.14), seg=40); line([(bx, 2.6, bz - .5), (bx * .985, 2.6, bz - 1.4), (s * (W - .95), 2.6, 2.0)], .012, '#FFF3DA', 3)
        flask(s * (W - (2.6 if wide else 1.9)), 3.1, 1.6, 'round', ('#3FD0A0', '#F0609A')[s > 0], 1.0, .6); lamp_(s * W * .55, .5, 13 if wide else 13.5, 3.3 if wide else 2.5, CORAL if s < 0 else '#F2B53A', 60)
    pt('feet', 0, -1.4, 0); pt('unit', 1, -1.4, 0); pt('step1', 0, .9, .83); pt('step2', 0, 2.3, 1.55)

def light(v):
    sky((.55, .52, .85), (.50, .40, .48), .62) if v != 's' else sky((.86, .84, 1), (.95, .82, .74), .8)
    for m, p in GLOW['house']: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = p
    sun((math.radians(44), math.radians(-16), math.radians(-22)), 2.4, .16, (1, .92, .80)); x = VIEW[v]['mx']
    kit.area((x - 1, -9, 9), (x, 0, 3), 450, 6, (1, .95, .88)); (v == 'tall') and kit.area((0, -13, 2.5), (0, -5, -3), 260, 5, (1, .92, .85)); kit.area((x + 7, -6, 6), (x + 2, 2, 3), 160, 5, (1, .8, .85))
def cam(v):
    q = VIEW[v]; e = math.radians(EL); t = Vector((q['cx'], 0, q['cz'])); c = kit.camera(tuple(t + Vector((0, -math.cos(e), math.sin(e))) * DIST), tuple(t), lens=36 * DIST / max(q['w'], q['h'])); c.data.sensor_fit = 'AUTO'; c.data.clip_end = 300; return c
def setup(w, h, n):
    s = scene(w, n); s.render.resolution_x, s.render.resolution_y = w, h; s.render.film_transparent = False; s.view_settings.view_transform = 'Khronos PBR Neutral'; random.seed(1); return s
def points(s, v):
    bpy.context.view_layer.update(); W, H = s.render.resolution_x, s.render.resolution_y; o = {k: [[round(q.x * W, 1), round((1 - q.y) * H, 1)] for q in (wcv(s, s.camera, Vector(p)) for p in l)] for k, l in P_.items()}; o['w'], o['h'] = W, H; return o

# ---- sprite'lar ----------------------------------------------------------
def goggles(up=True):
    """Alındaki gözlük."""
    z, y, rx = (.3, -.43, 38) if up else (.03, -.5, 0)
    with G(0, 0, 0): torus((0, .0, z + .02), .5, .05, M('#4A3326', .6), (22 if up else 0, 0, 0)); [(torus((s * .175, y, z), .135, .045, brass(), (90 - rx, 0, 0)), ball((s * .175, y + .02, z), .125, M('#7FD8F0', .04, coat=1), (1, .45, 1), (-rx, 0, 0), 32)) for s in (-1, 1)]
def wild():
    """Kabarık, dağınık kızıl saç ve gözlük."""
    r = random.Random(8); h = [M(c, .7) for c in ('#E0742C', '#CF6322', '#EB8637')]
    for i in range(46):
        a, t = r.uniform(0, 2 * pi), r.uniform(-.12, 1.0); z = t; q = math.sqrt(max(0, 1 - z * z)); x, y = math.cos(a) * q, math.sin(a) * q
        if y < -.42 and z < .62 or y < 0 and z < .12 and abs(x) < .8: continue
        d = Vector((x, y * .95, z)); p = d * .44; L = r.uniform(.2, .34); up = Vector((x * .5, y * .2, .5)); q1 = p + (d + up * .3).normalized() * L * .6; q2 = p + (d + up).normalized() * L * 1.25; line([p, q1, q2], [.15, .12, .015], h[i % 3], 6)
    goggles()
def host(pose):
    """Genç mucit: beyaz önlük, turkuaz eldiven, alında gözlük."""
    k = dict(h=.98, hair='short', hc='#E0742C', skin='a', shirt='#FFD35A', coat='#FBFAF4', sleeve=1, collar='#FBFAF4', pants='#4B5FA8', shoes='#8A3F2E', hands='#25AFA6', hat=wild, tie=None)
    p = dict(idle=dict(face='smile', tilt=3, L=(-.5, -.3, .3), Rr=(.42, -.35, .42)), talk=dict(face='open', L=(-.42, -.35, .3), Rr=(.85, -.35, .85), tilt=-4, turn=8), happy=dict(face='laugh', L=(-.72, -.1, 1.32), Rr=(.72, -.1, 1.32), reach=.98), oops=dict(face='open', L=(-.4, -.42, 1.02), Rr=(.4, -.42, 1.02), reach=.92, tilt=7))[pose]
    person(**{**k, **p}); z = .72 * .98 - .03; w = M('#FBFAF4', .75)
    with G(0, 0, z, dict(talk=8).get(pose, 0)):
        lathe([(.345, .06), (.4, -.12), (.44, -.36), (.42, -.37), (.36, -.1)], w); [ball((0, -.36 + .03 * i, .14 + .16 * i), .032, M('#25AFA6', .4), seg=12) for i in range(3)]; box((.19, -.32, .44), (.15, .04, .14), w, (-6, 0, 0), .02); line([(.17, -.35, .5), (.17, -.36, .58), (.17, -.35, .62)], .016, M(CORAL, .4)); line([(.22, -.34, .5), (.22, -.35, .57), (.22, -.34, .6)], .016, M('#3E70C4', .4))
        if pose in ('idle',):   # sipariş tahtası
            with G(.42, -.52, .5, -14, 1, rx=-18): box((0, 0, .16), (.52, .05, .66), raw('#A66A38'), b=.02); box((0, -.035, .13), (.43, .012, .52), M('#FFFDF4', .8), b=.003); box((0, -.05, .45), (.2, .05, .07), brass(), b=.015); [box((-.03, -.045, .28 - i * .1), (.28 - .05 * (i % 2), .006, .025), M('#8FA0C0', .7), b=0) for i in range(4)]
def dome():
    """Camdan çan; alt kenarı z=0."""
    g = M('#E6FAFF', .04, glass=.085, coat=1); R0, H0 = 2.36, 3.0; prof = [(R0, 0), (R0, H0 * .5), (R0, H0)] + [(math.cos(a) * R0, H0 + math.sin(a) * R0 * .92) for a in np.linspace(.05, pi / 2 - .16, 26)]; lathe(prof, g, seg=128)
    torus((0, 0, .07), R0, .1, brass()); torus((0, 0, H0), R0 + .01, .03, brass()); lathe([(0, 0), (.62, 0), (.66, .06), (.6, .16), (.3, .3), (.2, .5), (0, .5)], brass(), loc=(0, 0, H0 + R0 * .9)); torus((0, 0, H0 + R0 * .9 + .62), .17, .06, c_(CORAL), (90, 0, 0))
    hi = M('#FFFFFF', .4, glass=.4, emit=.9)   # camın üstündeki iki parlama
    for a0, r_, z0, z1 in ((-128, R0 * 1.004, .7, H0 + .5), (-119.5, R0 * 1.004, 1.5, H0 + .1)):
        A = np.zeros((7, 40, 3)); wd = 5.4 if z0 < 1 else 1.7
        for i in range(7):
            for j in range(40): t = j / 39; z = z0 + (z1 - z0) * t; e = math.sin(pi * min(1, max(0, t))) ** .35; a = math.radians(a0 + (i / 6 - .5) * wd * e); q = r_ if z < H0 else math.sqrt(max(0, 1 - ((z - H0) / (R0 * .92)) ** 2)) * r_; A[i, j] = (math.cos(a) * q, math.sin(a) * q, z)
        kit.grid('hi', A, hi)
def lever_():
    """Kol: ekseni (0,0); topuz yukarıda."""
    cyl((0, 0, .85), .085, 1.75, brass(.18), b=.02, seg=32); [torus((0, 0, z), .09, .03, brass(.18)) for z in (.35, 1.5)]; ball((0, 0, 1.92), .36, wood(CORAL, .16, 1, .04), seg=64); cyl((0, 0, 0), .2, .5, brass(), (90, 0, 0), .04, seg=40)
def tray(w, h):
    """Parça tepsisi: çıtalı, keçe tabanlı; bölmenin içi açık renk ki her renk seçilsin."""
    d = .34; box((0, .1, 0), (w - .1, .08, h - .1), M('#FFF1D2', .95), b=.02); fr = raw('#D9A066'); fz = raw('#D9A066', 'z')
    for s in (-1, 1): box((0, -d / 2 + .1, s * (h / 2 - .09)), (w, d, .18), fr, b=.05); box((s * (w / 2 - .09), -d / 2 + .1, 0), (.18, d, h), fz, b=.05)
    for s in (-1, 1): [ball((s * (w / 2 - .09), -d + .1, q * (h / 2 - .09)), .055, brass(), seg=18) for q in (-1, 1)]
def logo():
    f = bpy.data.fonts.load(os.environ['TITAN']); K = ('#FFC93C', '#F2788A', '#7FD35E', '#5CB8F2', '#FF9A3C', '#B68BF0', '#FFC93C')
    def t(s, x, z, sz, y, off, ex, cs):
        L = []
        for i, ch in enumerate(s):
            o = text(ch, (0, 0, 0), sz, cs[i % len(cs)], d=ex); o.data.font = f; o.data.offset = 0; o.data.bevel_depth = .05; o.data.bevel_resolution = 4; bpy.context.view_layer.update(); L.append((o, o.dimensions.x)); o.data.offset = off
        cx = x - (sum(w for _, w in L) + .1 * (len(L) - 1)) / 2   # satır ortalanır
        for i, (o, w) in enumerate(L): o.location = (cx + w / 2, y, z + .1 * math.sin(i * 1.7 + 1)); o.rotation_euler = (pi / 2, math.radians((-5, 4, -3, 5, -4, 3, -5)[i]), 0); cx += w + .1
    dark = c_('#2A1B47'); 
    for y, off, ex, cs in ((.22, .1, .16, [dark]), (0, 0, .13, [wood(c, .22, .9, .03) for c in K])): t('Monster', 0, .95, 2.05, y, off, ex, cs); t('Lab', .1, -.95, 2.05, y, off, ex, cs if y else [cs[3], cs[0], cs[1]])
    with G(-3.0, -.1, -1.75, 0, 1.0): flask(0, 0, 0, 'round', '#3FD0A0', 1.35, .6, False)
    with G(3.2, -.1, -1.75, 0, 1.0): flask(0, 0, 0, 'cone', '#F0609A', 1.3, .75, False)
def gearkey(c):
    """Ödül: altın ya da gümüş dişli madalya."""
    m = M(c, .2, .95); gear(.6, .2, 10, m, (0, 0, 0), spokes=0); cyl((0, 0, 0), .47, .24, m, (90, 0, 0), .04); prism([(math.cos(a) * (.33 if k % 2 == 0 else .15), math.sin(a) * (.33 if k % 2 == 0 else .15)) for k, a in enumerate(np.linspace(pi / 2, pi / 2 + 2 * pi, 10, endpoint=False))], .1, M('#FFF6D8' if c == '#F2B233' else '#FFFFFF', .25, .5), loc=(0, -.14, 0), b=.02)
# ad -> (çizen, piksel genişlik, görülen genişlik, yükseklik, bakılan z, gölge, cam)
SPR = {**{'host_' + p: (lambda p=p: host(p), 560, 3.0, 3.2, 1.45, False) for p in ('idle', 'talk', 'happy', 'oops')}, 'dome': (dome, 900, 5.2, 6.6, 2.95, False), 'lever': (lever_, 260, 1.2, 2.8, 1.0, False), 'rod': (lambda: cyl((0, 0, 0), .11, 3, brass(.18), b=0), 60, .3, .5, 0, False),
       'tray_sq': (lambda: tray(2.4, 2.4), 420, 2.5, 2.6, 0, False), 'tray_w': (lambda: tray(3.4, 2.1), 560, 3.5, 2.3, 0, False), 'logo': (logo, 1400, 10.2, 5.2, 0, False), 'gold': (lambda: gearkey('#F2B233'), 160, 1.4, 1.4, 0, False), 'silver': (lambda: gearkey('#C9D3DC'), 160, 1.4, 1.4, 0, False)}
