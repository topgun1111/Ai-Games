"""Food Truck: oyunda gerçek zamanlı çizilen modeller (ekmekler, malzemeler, kaplar, içecekler, zil, kavanoz).
  python food.py CIKTI [ad,ad] [view]   -> CIKTI/<ad>.npz (pack.py birleştirir); view: aynı modellerin deneme resmi
Köşe başına: konum, normal, renk (sRGB) ve gölgelik (AO). Malzeme türü (KIND) oyundaki parlaklığı seçer. Bütün modeller özgün ve koddandır."""
import sys, os, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'words')); sys.path.insert(0, os.path.join(HERE, '..', 'clock'))
import fast
from wk import *
import wk, kit
KIND = dict(soft=(.78, 0, 0), wet=(.3, 0, .55), wax=(.42, 0, .25), honey=(.12, 0, 1), enamel=(.2, 0, .8), brass=(.24, .95, 0), silver=(.26, .95, 0), glass=(.05, 0, 1), drink=(.18, 0, .5))   # pürüz, metal, vernik
_k = {}
def K(kind, c=None):
    """Oyundaki malzeme türü + renk. c=None: renk köşelerden gelir."""
    k = (kind, c)
    if k not in _k:
        r, m, co = KIND[kind]; _k[k] = mat(f'{kind}|{c or ""}', lin(c or '#FFFFFF'), r, m, co)
        if kind == 'glass': _k[k].node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .3
        if c is None: kit.vcol(_k[k])
    return _k[k]
def mixc(a, b, t): t = np.clip(t, 0, 1)[..., None]; return np.asarray(a) * (1 - t) + np.asarray(b) * t
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
C = lambda h: np.array(lin(h))
def noise2(x, y, seed=0, f=6):
    r = np.random.default_rng(seed); s = 0
    for i in range(7): a = r.uniform(0, 6.283); k = f * r.uniform(.6, 1.7); s = s + np.sin((x * math.cos(a) + y * math.sin(a)) * k + r.uniform(0, 6.283))
    return s / 7 * 1.6
def slab(kind, R, h, col, top=None, edge=.4, n=72, rings=16, loc=(0, 0, 0), under=None, tilt=(0, 0, 0)):
    """Yuvarlak kenarlı dilim. R(açı): dış çizgi; h: kalınlık; col(x, y, s, yan): renk (s 0 orta, 1 kenar); top(x, y, s): üst yüzün yüksekliğine ek; under: alt yüz eki."""
    th = np.linspace(0, 2 * pi, n, endpoint=False); r = R(th) if callable(R) else np.full(n, R); e = min(edge * h, r.min() * .3); P = []; Q = []
    def ring(k, z, side, s): x, y = np.cos(th) * k, np.sin(th) * k; P.append(np.stack([x, y, z + np.zeros(n)], 1)); Q.append(col(x, y, np.full(n, s), side) * np.ones((n, 1)))
    for s in np.linspace(0, 1, rings):
        k = (r - e) * s; x, y = np.cos(th) * k, np.sin(th) * k; ring(k, h + (top(x, y, np.full(n, s)) if top else 0), 0, s)
    x, y = np.cos(th) * (r - e), np.sin(th) * (r - e); z1 = h + (top(x, y, np.ones(n)) if top else 0); z0 = under(x, y, np.ones(n)) if under else np.zeros(n)
    for a in np.linspace(0, pi / 2, 5)[1:]: ring(r - e + e * math.sin(a), z1 - e + e * math.cos(a), math.sin(a), 1)
    for a in np.linspace(0, pi / 2, 5): ring(r - e + e * math.cos(a), z0 + e - e * math.sin(a), math.cos(a) if a < 1.2 else -1, 1)
    for s in (.7, .35, 0): k = (r - e) * s; x, y = np.cos(th) * k, np.sin(th) * k; ring(k, under(x, y, np.full(n, s)) if under else 0, -1, s)
    A, B = np.stack(P, 1), np.stack(Q, 1); o = kit.grid('d', A, K(kind), B, close_u=True); o.location = loc; o.rotation_euler = R_(tilt); _out(o); return o
R_ = lambda d: tuple(math.radians(v) for v in d)
def seed(loc, r, c, s=(1, 1, 1)):
    import bmesh; b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=1, radius=r); me = bpy.data.meshes.new('t'); b.to_mesh(me); b.free(); me.materials.append(c); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = bpy.data.objects.new('t', me); bpy.context.collection.objects.link(o); o.location, o.scale = loc, s
def _out(o):
    import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); (bmesh.ops.reverse_faces(b, faces=b.faces) if b.calc_volume(signed=True) < 0 else None); b.to_mesh(o.data); b.free(); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
def rev(kind, prof, col, n=56, wob=None, loc=(0, 0, 0), rot=(0, 0, 0), s=(1, 1, 1)):
    """(r, z) profilini döndürür; col(x, y, z, açı) renk, wob(açı, z) yarıçap çarpanı."""
    th = np.linspace(0, 2 * pi, n, endpoint=False); A = np.array([[(r * math.cos(t) * (w := wob(t, z) if wob else 1), r * math.sin(t) * w, z) for r, z in prof] for t in th]); B = col(A[..., 0], A[..., 1], A[..., 2], th[:, None] * np.ones(len(prof))) * np.ones(A.shape)
    o = kit.grid('r', A, K(kind), B, close_u=True); o.location, o.rotation_euler, o.scale = loc, R_(rot), s; _out(o); return o
def spline(p, k=6):
    p = [np.array(q, float) for q in p]; out = []
    for i in range(len(p) - 1):
        a, b, c, d = p[max(0, i - 1)], p[i], p[i + 1], p[min(len(p) - 1, i + 2)]
        for t in np.linspace(0, 1, k, endpoint=False): out.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return out + [tuple(p[-1])]
lump = lambda a, k, seed: (lambda t: a * (1 + k * (np.sin(3 * t + seed) * .5 + np.sin(5 * t + seed * 2.3) * .35 + np.sin(8 * t + seed * 4.1) * .2)))
flat = lambda c: (lambda *a: C(c))

# ---- ekmekler ----------------------------------------------------------
BUN, BUN2, CRUMB = '#D98A34', '#B9641B', '#FBE3AE'
def bun_bottom():
    prof = spline([(0, .19), (.4, .19), (.545, .175), (.58, .11), (.54, .03), (.42, 0), (0, 0)], 6)
    rev('wax', prof, lambda x, y, z, t: mixc(mixc(C(BUN2), C('#E5A048'), ss(.0, .13, z)), C(CRUMB), ss(.165, .186, z)))
    x = noise2
def patty(): slab('wet', lump(.6, .035, 1), .17, lambda x, y, s, e: mixc(C('#6B3517'), C('#8E4B22'), .5 + .5 * noise2(x, y, 3, 22)) * (1 if e != -1 else .7), top=lambda x, y, s: .012 * noise2(x, y, 5, 26) + .012 * noise2(x, y, 6, 45), edge=.45, n=90, rings=22)
def bun_top():
    prof = spline([(0, .43), (.2, .415), (.4, .335), (.54, .2), (.585, .09), (.55, .015), (.44, 0), (0, 0)], 6); f = lambda x, y, z, t: mixc(mixc(C(CRUMB), C('#EBAB55'), ss(.005, .05, z)), C(BUN2) * .6 + C(BUN) * .5, ss(.07, .36, z))
    rev('wax', prof, f, 64); r = random.Random(4); pts = []
    for i in range(400):
        a, q = r.uniform(0, 6.283), math.sqrt(r.uniform(0, 1)) * .44
        x, y = math.cos(a) * q, math.sin(a) * q
        if len(pts) < 44 and all(math.hypot(x - u, y - v) > .082 for u, v in pts): pts.append((x, y))
    zs = np.array([p for p in prof if p[1] > .1]);
    for x, y in pts:
        q = math.hypot(x, y); z = np.interp(q, zs[:, 0], zs[:, 1]); o = ball((x, y, z + .004), .03, K('wax', '#FFF1CC'), (.62, 1, .42), (0, 0, 0), 10); s = -math.atan(np.gradient(np.interp(np.linspace(0, .5, 51), zs[:, 0], zs[:, 1]), .01)[min(50, int(q * 100))]); o.rotation_euler = (0, s, math.atan2(y, x)); o.rotation_mode = 'XYZ'; o.rotation_euler = (Matrix.Rotation(math.atan2(y, x), 3, 'Z') @ Matrix.Rotation(s, 3, 'Y') @ Matrix.Rotation(r.uniform(0, 6), 3, 'Z')).to_euler()
def loaf(t):
    """Ekmek dilimi çizgisi: iki yanağı olan tost ekmeği."""
    q = np.abs(np.cos(t)) ** 5 + np.abs(np.sin(t)) ** 5; r = .55 * q ** (-1 / 5); return r + .035 * np.exp(-((t - .72) / .35) ** 2) + .035 * np.exp(-((t - 2.42) / .35) ** 2) - .03 * np.exp(-((t - 1.571) / .3) ** 2)
def bread(h=.13):
    slab('soft', loaf, h, lambda x, y, s, e: mixc(mixc(C('#FFEFC9'), C('#F3CE8B'), ss(-.2, 1.2, noise2(x, y, 2, 13)) * .8 + .25 * ss(.8, .95, s)), mixc(C('#C98437'), C('#A8601F'), .5 + .5 * noise2(x, y, 4, 9)), ss(.3, .7, np.full_like(s, abs(e))) if e != 0 else ss(.94, 1., s)), top=lambda x, y, s: .006 * noise2(x, y, 7, 40) * (s < .93), edge=.45, n=96, rings=20)
def pancakes():
    for i, (dx, dy, sd) in enumerate(((.02, .01, 1), (-.025, .0, 2), (0, 0, 3))):
        slab('soft', lump(.655 - .012 * i, .022, sd), .15, lambda x, y, s, e: mixc(mixc(C('#C9762A'), C('#E09A45'), .5 + .5 * noise2(x, y, 9, 8)), C('#FFDE97'), ss(.82, 1., s) if e == 0 else ss(.0, .5, np.full_like(s, abs(e)))), top=lambda x, y, s: .012 * (1 - s ** 4), edge=.5, n=80, rings=18, loc=(dx, dy, i * .142))
PANZ = .142 * 2 + .15 + .012
def pick():
    """Pankekin üstüne konan küçük bayrak."""
    cyl((0, 0, .32), .014, .64, K('wax', '#E9C58B'), b=.002, seg=10); ball((0, 0, .65), .028, K('enamel', '#E8433A'), seg=14)
    A = np.array([[(.012 + u * .34, .02 * math.sin(u * 5), .60 - v * .2 - .1 * u * (v - .5) * -2 * 0 - u * .1 * (1 - 2 * v) * -1 * 0 - (.1 * u if v < .5 else -.1 * u)) for v in (0, 1)] for u in np.linspace(0, 1, 14)]); o = kit.grid('f', A, K('wax', '#E8433A')); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .012
    ball((.12, -.012, .5), .035, K('wax', '#FFF6E0'), (1, .3, 1), seg=14)
# ---- tuzlu malzemeler --------------------------------------------------
def tomato():
    slab('wet', lump(.5, .012, 2), .1, lambda x, y, s, e: mixc(C('#F0563C'), C('#D42A1E'), ss(.86, .95, s) if e == 0 else np.ones_like(s)), edge=.45, n=72, rings=14)
    for i in range(6):
        a = i * pi / 3 + .2; c = np.array((math.cos(a), math.sin(a))) * .275; t = np.linspace(0, 2 * pi, 24, endpoint=False)
        with G(c[0], c[1], .094, math.degrees(a)): slab('wet', lambda t: 1 / np.sqrt((np.cos(t) / .125) ** 2 + (np.sin(t) / (.088 + .03 * np.cos(t))) ** 2), .014, flat('#FF8A3C'), edge=.8, n=24, rings=5); [ball((math.cos(q) * .055, math.sin(q) * .045, .014), .02, K('wet', '#FFE08A'), (1.3, .8, .6), (0, 0, 0), 10) for q in (.6, 2.5, 4.4)]
    ball((0, 0, .098), .07, K('wet', '#F4735A'), (1, 1, .16), seg=20)
def cheese():
    H = [(-.2, .18, .085), (.17, .24, .055), (.08, -.05, .1), (-.24, -.2, .06), (.28, -.24, .075), (-.02, -.33, .045), (.36, .06, .04)]
    def dent(x, y): return sum(np.clip(1 - ((x - a) ** 2 + (y - b) ** 2) / r ** 2, 0, 1) for a, b, r in H)
    sq = lambda t: .56 * (np.abs(np.cos(t)) ** 9 + np.abs(np.sin(t)) ** 9) ** (-1 / 9); drop = lambda x, y, *_: -.16 * np.clip((np.hypot(x, y) - .5) / .28, 0, 1) ** 1.5
    A = 120; th = np.linspace(0, 2 * pi, A, endpoint=False); slab('wax', sq, .06, lambda x, y, s, e: mixc(C('#FFC22E'), C('#E08E10'), np.clip(dent(x, y) * 1.6, 0, 1) if e == 0 else np.zeros_like(s)), top=lambda x, y, s: drop(x, y) - .035 * np.sqrt(np.clip(dent(x, y), 0, 1)), under=drop, edge=.45, n=A, rings=34)
def lettuce(seed=0):
    f = lambda x, y, s: ss(.35, 1, s) * (.07 * np.sin(np.arctan2(y, x) * 9 + seed) + .035 * np.sin(np.arctan2(y, x) * 17 + 1 + seed)) - .05 * ss(.75, 1, s)
    slab('wax', lambda t: .64 + .03 * np.sin(5 * t + seed) + .022 * np.sin(13 * t), .035, lambda x, y, s, e: mixc(mixc(C('#CDEB8B'), C('#7CC63B'), ss(.1, .75, s)), C('#4FA52A'), ss(.75, 1.1, s) + .35 * np.clip(np.sin(np.arctan2(y, x) * 9 + seed), 0, 1) * ss(.3, .9, s)), top=f, under=f, edge=.5, n=144, rings=16)
    for i in range(7): a = i * 2 * pi / 7 + .3; line([(0, 0, .036), (math.cos(a) * .2, math.sin(a) * .2, .036), (math.cos(a) * .42, math.sin(a) * .42, .036 + f(np.array(math.cos(a) * .42), np.array(math.sin(a) * .42), np.array(.66)))], [.018, .013, .004], K('wax', '#E2F3B4'), 3)
def onion():
    for i, r in enumerate((.5, .385, .275, .165)):
        w = .046; prof = [(r + w * math.cos(a) * .95, .05 + .05 * math.sin(a) * (1 if abs(math.sin(a)) < 1 else 1)) for a in np.linspace(0, 2 * pi, 15)]
        rev('wet', prof, lambda x, y, z, t, r=r: mixc(C('#FFF7FA'), C('#A8327F'), ss(r + .012, r + .04, np.hypot(x, y)) * (1 if i < 3 else .6)), 60, wob=lambda t, z, i=i: 1 + .02 * math.sin(3 * t + i * 2), loc=(.01 * math.sin(i * 3), .012 * math.cos(i * 2), .008 * i))
    ball((0, 0, .05), .062, K('wet', '#F6DCEB'), (1, 1, .8), seg=20)
def egg():
    slab('wet', lump(.53, .085, 4), .06, lambda x, y, s, e: mixc(C('#FFFFFF'), C('#F2D9A6'), ss(.93, 1.0, s) * .8 if e == 0 else np.full_like(s, .85 if e > 0 else .3)), top=lambda x, y, s: .035 * (1 - s ** 2) + .006 * noise2(x, y, 8, 14) - .03 * ss(.8, 1, s), edge=.5, n=90, rings=18)
    ball((.03, .02, .1), .205, K('honey', '#FFB010'), (1, 1, .46), seg=40)
def cucumber():
    slab('wet', lambda t: .43 + .008 * np.cos(18 * t), .11, lambda x, y, s, e: mixc(mixc(C('#E4F6B4'), C('#B5E07A'), ss(.35, .8, s)), C('#2F8A34'), ss(.9, .97, s) if e == 0 else np.ones_like(s)), edge=.35, n=108, rings=16)
    for k, (r, n) in enumerate(((.13, 5), (.235, 10))):
        for i in range(n): a = 2 * pi * (i + .5 * k) / n; o = ball((math.cos(a) * r, math.sin(a) * r, .11), .034, K('wet', '#F6FBD8'), (1.35, .6, .3), (0, 0, math.degrees(a)), 10)
def _mush(t):
    p = _mush.p; a = np.arctan2(p[:, 1], p[:, 0]) % (2 * pi); i = np.argsort(a); return np.interp(np.asarray(t) % (2 * pi), np.r_[a[i][-1] - 2 * pi, a[i], a[i][0] + 2 * pi], np.r_[np.hypot(*p[i][-1]), np.hypot(p[i][:, 0], p[i][:, 1]), np.hypot(*p[i][0])])
_mush.p = np.array(spline([(0, .42), (.24, .38), (.42, .22), (.49, .02), (.44, -.08), (.3, -.08), (.16, -.06), (.13, -.14), (.14, -.28), (.17, -.38), (.12, -.44), (0, -.45), (-.12, -.44), (-.17, -.38), (-.14, -.28), (-.13, -.14), (-.16, -.06), (-.3, -.08), (-.44, -.08), (-.49, .02), (-.42, .22), (-.24, .38), (0, .42)], 8)[:-1])
def mushroom():
    def col(x, y, s, e):
        cap = ss(-.12, -.06, y) ; c = mixc(C('#FFF4E1'), C('#EBD3B0'), ss(.4, 1, noise2(x, y, 3, 9)) * .4); g = np.exp(-(((np.hypot(x * .85, (y + .32)) - .37) / .035) ** 2)) * (np.abs(x) > .1) * (np.abs(x) < .4) * (y > -.05); c = mixc(c, C('#9A6B45'), g * .95)
        return mixc(c, mixc(C('#E8D2B0'), C('#A9683A'), cap), ss(.86, .93, s) if e == 0 else np.ones_like(s))
    slab('wax', _mush, .11, col, edge=.4, n=140, rings=26)
# ---- tatlı malzemeler --------------------------------------------------
def strawberry(x=0, y=0, z=0, rot=0, tilt=78, s=1):
    with G(x, y, z, rot, s, rx=tilt):
        prof = spline([(0, -.2), (.055, -.185), (.115, -.09), (.158, .03), (.145, .115), (.08, .15), (0, .15)], 5); rev('wet', prof, lambda x, y, z, t: mixc(C('#E3202A'), C('#F4543F'), ss(.09, .15, z)), 28)
        q = np.array(prof)
        for k, zz in enumerate((-.13, -.075, -.02, .035, .085)):
            r = np.interp(zz, q[:26, 1], q[:26, 0]); n = max(4, int(r * 46))
            for i in range(n): a = 2 * pi * (i + .5 * (k % 2)) / n; seed((math.cos(a) * r, math.sin(a) * r, zz), .0145, K('wax', '#FFDF7A'), (.8, .8, 1.4))
        for i in range(6):
            a = 2 * pi * i / 6; d = np.array((math.cos(a), math.sin(a), 0)); line([tuple(d * .01 + (0, 0, .155)), tuple(d * .09 + (0, 0, .172)), tuple(d * .165 + (0, 0, .13))], [.03, .036, .004], K('wax', '#4FA83A'), 3)
        line([(0, 0, .15), (.01, 0, .21), (.03, 0, .24)], [.018, .014, .012], K('wax', '#6FBF4A'), 3)
def banana(x=0, y=0, z=0, rot=0, s=1, tilt=0, L=.4, R=.33):
    """Eğri, köşeli muz; uçları kahverengi."""
    with G(x, y, z, rot, s, rx=tilt):
        n, k = 26, 15; A = np.zeros((k, n, 3)); B = np.zeros((k, n, 3))
        for j, u in enumerate(np.linspace(0, 1, n)):
            a = pi * (1.2 + .62 * u) if False else -pi / 2 + (u - .5) * 1.9; cx, cy = math.cos(a) * R, math.sin(a) * R + R * .82; w = .088 * min(1, (math.sin(pi * min(1, max(0, u * 1.02 + .0))) * 1.9 + .02)) ** .6 if .04 < u < .97 else (.03 if u > .5 else .022)
            for i in range(k): t = 2 * pi * i / k; q = w * (1 + .055 * math.cos(5 * t)); A[i, j] = (cx + math.cos(a) * math.cos(t) * q, cy + math.sin(a) * math.cos(t) * q, .088 + math.sin(t) * q); B[i, j] = mixc(mixc(C('#FFD42B'), C('#F0B313'), np.array(.5 + .5 * math.cos(5 * t))), C('#7A4A1E'), np.array(max(ss(.06, .0, u) if False else 1 - ss(.02, .07, u), ss(.93, .97, u))))
        A[:, 0] = A[:, 0].mean(0); A[:, -1] = A[:, -1].mean(0); o = kit.grid('b', A, K('wax'), B, close_u=True); _out(o)
def cherry(x=0, y=0, z=0, s=1, rot=0, stem=True):
    with G(x, y, z, rot, s):
        prof = spline([(0, 0), (.08, .012), (.142, .085), (.14, .175), (.085, .23), (.03, .222), (0, .205)], 6); rev('honey', prof, flat('#C4122B'), 28)
        if stem: line([(0, 0, .2), (.02, 0, .32), (.09, 0, .45)], [.012, .009, .013], K('wax', '#7AA53A'), 4)
def honey():
    """Pankekin üstüne yayılan ve kenarından akan bal (yükseklik pankek üstüne göre)."""
    n, m = 140, 46; th = np.linspace(0, 2 * pi, n, endpoint=False); L = .56 + .05 * np.sin(3 * th + 1) + .3 * sum(np.exp(-((np.angle(np.exp(1j * (th - a)))) / w) ** 2) * k for a, w, k in ((-1.45, .2, 1.15), (-.75, .16, .62), (-2.2, .17, .9), (.35, .2, .7), (1.7, .2, .8), (3.0, .22, .75))); E = .625; A = np.zeros((n, m, 3))
    for j, u in enumerate(np.linspace(0, 1, m)):
        t = L * u; over = np.clip(t - E, 0, 9); r = np.minimum(t, E) + .035 * ss(0, .06, over); lip = np.sqrt(np.clip(1 - u ** 10, 0, 1)); z = .034 * lip * (over < .001) - over; bulge = .045 * lip * ss(0, .08, over) + .02 * np.exp(-((u - .93) / .05) ** 2) * (over > .05); r = r + bulge; A[:, j] = np.stack([np.cos(th) * r, np.sin(th) * r, z + .0], 1)
    col = np.array([[mixc(C('#F7A81B'), C('#FFC94A'), np.array(ss(.8, 1, u))) for u in np.linspace(0, 1, m)]] * n); o = kit.grid('h', A, K('honey'), col, close_u=True); _out(o)
def chocolate(x=0, y=0, z=0, rot=0, s=1, nx=2, ny=2, tilt=0):
    with G(x, y, z, rot, s, rx=tilt):
        w = .17; box((0, 0, .03), (nx * w + .02, ny * w + .02, .06), K('wet', '#5A2C14'), b=.012); [box(((i - (nx - 1) / 2) * w, (j - (ny - 1) / 2) * w, .07), (w - .025, w - .025, .06), K('wet', '#7A3F1D'), b=.022) for i in range(nx) for j in range(ny)]
# ---- kaplar ------------------------------------------------------------
TW, TD, TH = .74, .66, .24
def rrect(w, d, r, z, n=6): return [(sx * (w / 2 - r) + r * math.cos(a), sy * (d / 2 - r) + r * math.sin(a), z) for sx, sy, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for a in np.linspace(a0, a0 + pi / 2, n)]
def tub_shell(c='#FFF8EA', rim='#2B6CB0', w=TW, d=TD, h=TH):
    """Kenarı renkli emaye küvet."""
    rings = [(.0, .10, .0), (-.02, .11, .02), (.0, .12, h * .5), (.035, .13, h - .03), (.075, .14, h - .012), (.088, .145, h + .006), (.07, .14, h + .02), (.03, .12, h + .012), (.0, .11, h - .03), (-.04, .1, .06), (-.09, .08, .045)]
    A = np.array([rrect(w - .09 + a, d - .09 + a, r, z) for a, r, z in rings]).transpose(1, 0, 2); col = np.array([[C(rim) if 4 <= i <= 6 else C(c) for i in range(len(rings))]] * A.shape[0]); o = kit.grid('t', A, K('enamel'), col, close_u=True); _out(o); box((0, 0, .04), (w - .22, d - .22, .02), K('enamel', c), b=.004)
def lay(f, x, y, z, rot=0, tilt=0, s=1, ry=0):
    with G(x, y, z, rot, s, rx=tilt, ry=ry): f()
def whole_tomato():
    rev('wet', spline([(0, 0), (.12, .01), (.21, .09), (.225, .19), (.17, .29), (.07, .305), (0, .285)], 6), lambda x, y, z, t: mixc(C('#E0301F'), C('#F0573A'), ss(.2, .32, z)), 40, wob=lambda t, z: 1 + .035 * math.cos(5 * t)); [line([(0, 0, .295), (math.cos(a) * .07, math.sin(a) * .07, .325), (math.cos(a) * .15, math.sin(a) * .15, .295)], [.022, .02, .003], K('wax', '#3F9A3A'), 3) for a in np.arange(5) * 1.257]; line([(0, 0, .29), (.01, 0, .36)] , .018, K('wax', '#4E8A35'), 3) if False else cyl((0, 0, .325), .016, .07, K('wax', '#4E8A35'), b=.004, seg=10)
def heap_tomato(): lay(whole_tomato, -.17, .13, .06, 0, 6); lay(whole_tomato, .17, .12, .06, 40, 8, .96); lay(whole_tomato, -.0, .17, .2, 20, 0, .85); lay(tomato, -.14, -.12, .23, 20, 48, .36); lay(tomato, .14, -.13, .23, 60, 46, .36)
def heap_cheese():
    with G(-.02, .13, .06, 24, .92):
        o = prism([(-.36, -.17), (.3, -.23), (.34, .2)], .3, K('wax', '#FFC22E'), 'z', loc=(0, 0, .17), b=.02); [ball(p, r, K('wax', '#E59A15'), (1, 1, 1), seg=18) for p, r in (((-.02, -.2, .2), .055), ((.17, -.22, .1), .04), ((.12, -.08, .32), .06), ((-.12, -.11, .32), .035), ((.24, .05, .325), .045))]
    lay(cheese, -.1, -.05, .25, 8, 34, .34); lay(cheese, .13, -.08, .25, -8, 30, .34)
def head_lettuce():
    ball((0, 0, .17), .17, K('wax', '#CDEB8B'), (1, 1, .9), seg=20)
    for i, (n, t, z, s) in enumerate(((5, 58, .1, .46), (4, 74, .15, .42))):
        for k in range(n):
            a = 360 / n * k + 30 * i
            with G(math.cos(math.radians(a)) * .1, math.sin(math.radians(a)) * .1, z + .07, a + 90, s, rx=-t + 180 if False else t): lettuce(k)
def heap_lettuce(): lay(head_lettuce, 0, .06, .05, 10, 0, 1.0); lay(lettuce, -.13, -.17, .26, 0, 22, .27); lay(lettuce, .14, -.17, .27, 60, 18, .27)
def whole_onion():
    rev('wax', spline([(0, 0), (.03, .012), (.16, .06), (.215, .16), (.16, .26), (.05, .32), (.022, .4), (.0, .41)], 6), lambda x, y, z, t: mixc(mixc(C('#8F2A6B'), C('#C55A9E'), .5 + .5 * np.sin(t * 14)), C('#D9A877'), ss(.28, .38, z)), 48, wob=lambda t, z: 1 + .012 * math.cos(14 * t))
def heap_onion(): lay(whole_onion, -.16, .13, .05, 0, 10, 1); lay(whole_onion, .18, .14, .05, 0, -6, .95); lay(onion, -.15, -.11, .23, 0, 46, .36); lay(onion, .14, -.12, .23, 40, 44, .36)
def shell_egg(c): rev('wax', spline([(0, 0), (.08, .012), (.142, .09), (.135, .18), (.08, .27), (0, .3)], 6), flat(c), 30)
def heap_egg():
    for x, y, z, c, r, t in ((-.2, .15, .07, '#FFF3E0', 0, 12), (.03, .17, .07, '#EDBE8D', 0, -8), (.24, .14, .07, '#FFF3E0', 30, 10), (-.09, .12, .22, '#EDBE8D', 80, 60), (.14, .13, .22, '#FFF3E0', -70, 66)): lay(lambda: shell_egg(c), x, y, z, r, t)
    lay(egg, 0, -.09, .25, 0, 30, .44)
def whole_cucumber():
    p = spline([(0, -.32), (.05, -.315), (.095, -.24), (.105, -.05), (.105, .12), (.085, .25), (.035, .315), (0, .32)], 5); rev('wet', p, lambda x, y, z, t: mixc(mixc(C('#2E8B36'), C('#5DB04A'), ss(.3, 1, np.sin(t * 8))), C('#8CC95A'), ss(.2, .33, np.abs(z)) * .5), 48, wob=lambda t, z: 1 + .02 * math.cos(16 * t), rot=(0, 90, 0))
def heap_cucumber(): lay(whole_cucumber, 0, .2, .16, 4); lay(whole_cucumber, .0, .02, .15, -5); lay(whole_cucumber, .01, .12, .29, 8, 0, .95); lay(cucumber, -.2, -.13, .22, 0, 50, .3); lay(cucumber, .0, -.14, .22, 0, 48, .3); lay(cucumber, .2, -.13, .22, 0, 50, .3)
def whole_mushroom():
    rev('wax', spline([(0, 0), (.07, .01), (.075, .06), (.058, .13), (.06, .16)], 5), flat('#FFF1DA'), 26); rev('wax', spline([(.05, .15), (.12, .135), (.185, .15), (.19, .2), (.14, .29), (.06, .33), (0, .335)], 6), lambda x, y, z, t: mixc(C('#F0DEC0'), C('#B4703D'), ss(.14, .2, z)), 36)
def heap_mushroom(): lay(whole_mushroom, -.2, .16, .06, 0, -10); lay(whole_mushroom, .02, .19, .1, 0, -4, 1.05); lay(whole_mushroom, .23, .15, .06, 0, -12, .95); lay(whole_mushroom, .2, -.06, .08, 30, 20, .8); lay(mushroom, -.15, -.11, .24, 6, 46, .42); lay(mushroom, .1, -.13, .24, -10, 44, .38)
def heap_strawberry():
    r = random.Random(3)
    for x, y, z in ((-.19, .13, .19), (.0, .15, .2), (.19, .13, .19), (-.1, .02, .25), (.11, .02, .25), (-.19, -.12, .2), (.01, -.13, .22), (.2, -.12, .2), (.0, .07, .37)): strawberry(x, y, z, r.uniform(-60, 60), r.uniform(50, 110), .96)
def heap_banana():
    for i, (x, z, r) in enumerate(((-.17, .1, 82), (-.05, .12, 88), (.07, .12, 94), (.19, .1, 100))): banana(x + .05, .02, z, r, .93, 0)
    line([(-.1, .24, .22), (-.08, .27, .26), (-.08, .28, .33)], [.06, .05, .035], K('wax', '#8A6A2A'), 4)
def heap_cherry():
    r = random.Random(8)
    for i, (x, y, z) in enumerate(((-.2, .15, .06), (.0, .16, .06), (.2, .15, .06), (-.13, .05, .09), (.13, .05, .09), (-.2, -.12, .08), (.01, -.13, .1), (.2, -.12, .08), (-.08, .11, .25), (.12, .12, .25), (.02, -.02, .25))): cherry(x, y, z, .95, r.uniform(0, 360), i % 3 != 1)
def heap_honey():
    """Bal küpü ve bal kaşığı."""
    with G(-.02, .05, .05, 0, 1):
        rev('enamel', spline([(0, 0), (.17, .005), (.25, .08), (.265, .19), (.22, .3), (.175, .33), (.19, .36), (.205, .375), (.18, .39), (.15, .37), (.14, .33)], 5), lambda x, y, z, t: mixc(C('#E9A13B'), C('#C9761E'), ss(.12, .0, z) if False else 1 - ss(0, .14, z)), 44)
        cyl((0, 0, .345), .15, .03, K('honey', '#F7A81B'), b=.008, seg=36)
        o = rev('honey', spline([(.0, -.02), (.05, -.015), (.075, .02), (.05, .03), (.06, .012)], 3), flat('#F7A81B'), 20, loc=(.13, -.17, .37)) if False else None
        line([(.1, -.12, .375), (.16, -.2, .36), (.18, -.245, .28), (.175, -.262, .2)], [.05, .05, .038, .045], K('honey', '#F9B02A'), 6)
        prism([(math.cos(a) * .09, math.sin(a) * .09) for a in np.arange(6) * pi / 3], .02, K('enamel', '#FFE7A6'), loc=(0, -.262, .17), b=.004)
        with G(.02, .03, .35, 0, 1, ry=18, rx=-8):
            cyl((0, 0, .2), .018, .34, K('wax', '#C98B4E'), b=.004, seg=12); [cyl((0, 0, .02 + i * .032), .05 - .006 * abs(i - 1.5), .02, K('honey', '#D98E22'), b=.006, seg=20) for i in range(4)]
def heap_chocolate():
    chocolate(-.04, .12, .06, 4, 1, 3, 2); chocolate(.02, .13, .18, -8, 1, 3, 2); chocolate(-.03, .12, .3, 6, .95, 3, 2); lay(lambda: chocolate(0, 0, 0, 0, 1, 2, 2), -.15, -.12, .22, 10, 36, .72); lay(lambda: chocolate(0, 0, 0, 0, 1, 2, 2), .15, -.12, .22, -12, 34, .72)
    with G(-.04, .12, .06, 4): box((.27, 0, .055), (.12, .38, .13), K('enamel', '#E8433A'), b=.012)
# ---- tabak, içecekler, zil, para ---------------------------------------
def plate(): rev('enamel', spline([(0, .0), (.45, 0), (.56, .012), (.72, .07), (.79, .085), (.8, .105), (.72, .098), (.58, .045), (.45, .03), (0, .03)], 5), lambda x, y, z, t: mixc(C('#FFFFFF'), C('#2B6CB0'), ss(.735, .755, np.hypot(x, y))), 64)
def tray(): rev('enamel', spline([(0, .0), (.5, 0), (.66, .01), (.74, .05), (.78, .06), (.78, .085), (.7, .075), (.62, .04), (0, .035)], 5), lambda x, y, z, t: mixc(C('#FFF8EA'), C('#E8574B'), ss(.7, .72, np.hypot(x, y))), 64)
def tumbler(h=.62, r0=.17, r1=.225): rev('glass', [(0, .0), (r0, 0), (r0 + .012, .01), (r1, h), (r1 - .008, h + .008), (r1 - .018, h), (r0 - .006, .045), (0, .04)], flat('#E8F7FF'), 40)
def liquid(c, top, h=.46, r0=.155, r1=.2): rev('drink', [(0, .045), (r0, .045), (r1, h), (0, h)], lambda x, y, z, t: mixc(C(c), C(top), ss(h - .05, h, z)), 40)
def straw(c, x=.06, h=.62, tilt=10):
    with G(x, .02, .06, 0, 1, ry=tilt): cyl((0, 0, h / 2), .026, h, K('wax', c), b=.003, seg=14); [cyl((0, 0, z), .0275, .05, K('wax', '#FFFFFF'), b=.001, seg=14) for z in np.arange(.36, h - .03, .1)]
def fruit_slice(x, y, z, skin, flesh, rot=0, r=.15):
    with G(x, y, z, rot, 1, rx=90): slab('wet', r, .05, lambda x, y, s, e: mixc(mixc(C(flesh), C('#FFF3C8'), np.clip(1 - np.abs(np.sin(np.arctan2(y, x) * 4)) * 5 * s, 0, 1) * .8), C(skin), ss(.82, .92, s) if e == 0 else np.ones_like(s)), n=64, rings=12, edge=.3)
def d_lemonade(): tumbler(); liquid('#FFE25A', '#FFF0A0'); straw('#3FA54A'); fruit_slice(-.17, -.04, .62, '#FFC61A', '#FFE77A', 8); [box((x, y, .43), (.12, .12, .1), K('glass', '#FFFFFF'), (10, 20, r), .015) for x, y, r in ((-.05, -.05, 20), (.07, -.06, 50))]
def d_juice(): tumbler(.56, .18, .22); liquid('#FF8A1E', '#FFAE4A', .43, .165, .2); straw('#E8433A', .05, .58, 12); fruit_slice(-.17, -.04, .56, '#FF8A14', '#FFB347', 8, .16); cherry(.14, -.08, .42, .6, 0, False)
def d_milk():
    """Cam süt şişesi."""
    p = spline([(0, .0), (.17, .004), (.19, .04), (.19, .36), (.12, .5), (.1, .56), (.1, .62), (.115, .63), (.115, .67), (.09, .68)], 4); rev('glass', [(r + .008, z) for r, z in p], flat('#EAF6FF'), 40); rev('drink', spline([(0, .02), (.16, .02), (.178, .05), (.178, .36), (.11, .49), (.088, .55), (0, .56)], 4), flat('#FFFFFF'), 36); cyl((0, 0, .69), .115, .05, K('enamel', '#4A90D9'), b=.015, seg=30); prism([(-.1, -.07), (.1, -.07), (.1, .07), (-.1, .07)], .012, K('enamel', '#4A90D9'), loc=(0, -.193, .22), b=.004)
    ball((0, -.202, .215), .04, K('enamel', '#FFFFFF'), (1, .2, 1.2), seg=16)
def d_water(): tumbler(.58, .175, .215); liquid('#9FDCF7', '#D5F2FF', .44, .16, .197); [box((x, y, .42), (.13, .13, .12), K('drink', '#EAFBFF'), (15, 25, r), .02) for x, y, r in ((-.06, .0, 20), (.08, -.05, 60))]
def d_tea():
    rev('enamel', spline([(0, 0), (.16, 0), (.3, .045), (.31, .06), (.28, .055), (.14, .02), (0, .02)], 4), lambda x, y, z, t: mixc(C('#FFFFFF'), C('#E8574B'), ss(.27, .285, np.hypot(x, y))), 48); rev('enamel', spline([(0, .03), (.1, .03), (.17, .08), (.215, .2), (.23, .3), (.222, .312), (.21, .3), (.19, .2), (.12, .09), (0, .07)], 4), lambda x, y, z, t: mixc(C('#FFFFFF'), C('#E8574B'), ss(.2, .205, z) * (1 - ss(.235, .24, z))), 48)
    cyl((0, 0, .245), .2, .02, K('drink', '#B5541A'), b=.003, seg=40); line([(.2, 0, .25), (.31, 0, .26), (.32, 0, .16), (.18, 0, .11)], [.026, .026, .026, .024], K('enamel', '#FFFFFF'), 5); line([(-.1, -.19, .3), (-.15, -.235, .28), (-.16, -.24, .17)], .006, K('wax', '#FFFFFF'), 3); box((-.16, -.243, .14), (.09, .012, .1), K('wax', '#F2B53A'), b=.004)
def d_milkshake():
    rev('glass', spline([(0, 0), (.15, .0), (.155, .025), (.05, .05), (.045, .1), (.12, .17), (.19, .36), (.215, .56), (.205, .565)], 4), flat('#FFEAF2'), 40); rev('drink', spline([(0, .12), (.1, .165), (.175, .36), (.198, .54), (0, .55)], 4), lambda x, y, z, t: mixc(C('#F58FB2'), C('#FFB9CF'), ss(.2, .5, z)), 40)
    [rev('wax', [(r * math.cos(a) + q, z + r * .55 * math.sin(a)) for a in np.linspace(-pi / 2, pi / 2, 9)] if False else spline([(0, z - .05), (r, z - .03), (r * 1.08, z + .02), (r * .8, z + .07), (0, z + .08)], 4), flat('#FFFDF6'), 40, wob=lambda t, z, k=k: 1 + .07 * math.cos(7 * t + z * 30 + k)) for k, (r, z) in enumerate(((.185, .59), (.135, .67), (.08, .74)))]; cherry(0, 0, .77, .75, 30); straw('#7A4FC9', .1, .86, 14)
def bell():
    rev('wax', spline([(0, 0), (.3, 0), (.32, .02), (.31, .07), (.27, .085), (0, .09)], 4), flat('#8A3A2A'), 48); rev('brass', spline([(.265, .1), (.285, .105), (.275, .14), (.25, .22), (.18, .3), (.07, .335), (0, .338)], 6), flat('#E3A83E'), 56); cyl((0, 0, .36), .03, .08, K('brass', '#E3A83E'), b=.008, seg=20); ball((0, 0, .41), .062, K('enamel', '#E8433A'), (1, 1, .8), seg=26)
def jar():
    rev('glass', spline([(0, .0), (.22, .0), (.27, .03), (.285, .1), (.285, .42), (.25, .5), (.22, .53), (.22, .56), (.245, .575), (.24, .6), (.215, .6)], 5), flat('#E4F5FF'), 48); rev('enamel', [(.292, .13), (.294, .13), (.294, .3), (.292, .3)], flat('#FFF8EA'), 48) if False else None
def coin(c='#F6BE2C', kind='brass'):
    rev(kind, spline([(0, .018), (.095, .018), (.1, .032), (.118, .034), (.125, .02), (.125, -.02), (.118, -.034), (.1, -.032), (.095, -.018), (0, -.018)], 3), flat(c), 36)
    for s in (-1, 1): prism([(math.cos(a) * r, math.sin(a) * r) for i in range(10) for a, r in ((pi / 2 + i * pi / 5, .076 if i % 2 == 0 else .034),)], .03, K(kind, c), 'z', loc=(0, 0, s * .02), b=.005)
def coin_silver(): coin('#D5DDE6', 'silver')
NAMES = dict(bun_bottom=bun_bottom, patty=patty, bun_top=bun_top, bread=bread, pancakes=pancakes, pick=pick, tomato=tomato, cheese=cheese, lettuce=lettuce, onion=onion, egg=egg, cucumber=cucumber, mushroom=mushroom, strawberry=lambda: strawberry(0, 0, .13, 0, 78), banana=lambda: banana(0, 0, 0), cherry=cherry, honey=honey, chocolate=chocolate,
             plate=plate, tray=tray, tub=tub_shell, bell=bell, jar=jar, coin=coin, coin_silver=coin_silver, **{'d_' + k: v for k, v in dict(lemonade=d_lemonade, milk=d_milk, water=d_water, juice=d_juice, tea=d_tea, milkshake=d_milkshake).items()}, **{'heap_' + k: globals()['heap_' + k] for k in 'tomato cheese lettuce onion egg cucumber mushroom strawberry banana cherry honey chocolate'.split()})

def build(name, at=(0, 0, 0), s=1):
    old = set(bpy.data.objects); random.seed(3)
    with G(*at, 0, s): NAMES[name]()
    bpy.context.view_layer.update(); return [o for o in bpy.data.objects if o not in old and o.type in ('MESH', 'CURVE', 'FONT')]
def export(name, out):
    wk._m.clear(); _k.clear(); s = reset(32, 32, 24); s.cycles.use_denoising = False; objs = build(name); extra = []
    if name.startswith('heap_'): extra = build('tub')
    if name not in ('coin', 'coin_silver', 'bun_top', 'pick', 'honey'): extra.append(kit.box((0, 0, -.051), (4, 4, .1), M('#888888')))
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); made = []
    for o in objs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world); q = bpy.data.objects.new('x', me); bpy.context.collection.objects.link(q); q['mat'] = o.data.materials[0].name; made.append(q); o.hide_render = True
    # üçgen bütçesi: parçalar 3200, dolu küvetler 9000 (eski akıllı tahta); küçük parçalara dokunulmaz
    size = lambda q: sum(len(p.vertices) - 2 for p in q.data.polygons); big = [q for q in made if size(q) > 160]; total = sum(map(size, made)); most = 9000 if name.startswith('heap_') else 4200 if name.startswith('d_') else 3200; free = total - sum(map(size, big))
    if total > most:
        k = max(.05, (most - min(free, most * .5)) / max(1, total - free))
        for q in big: m = q.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, max(k, 90 / size(q)))
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); new = [(q, bpy.data.meshes.new_from_object(q.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)) for q in big]
        for q, me in new:
            if len(me.polygons): q.modifiers.clear(); q.data = me
    bpy.context.view_layer.update()
    for q in made:
        c = q.data.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); q.data.color_attributes.active_color = c
    s.cycles.samples = 40; s.world = s.world or bpy.data.worlds.new('w'); s.world.light_settings.distance = .3; bpy.ops.object.select_all(action='DESELECT')
    for q in made: q.select_set(True); bpy.context.view_layer.objects.active = q
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS'); res = {}; tri = 0
    for q in made:
        me = q.data; me.calc_loop_triangles(); L = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('loops', L); vi = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vi); co = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); nr = np.empty(len(me.loops) * 3, 'f4'); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3)
        ao = np.empty(len(me.loops) * 4, 'f4'); me.color_attributes['ao'].data.foreach_get('color', ao); ao = ao.reshape(-1, 4)[:, 0]; kind, c = q['mat'].split('|')[0], q['mat'].split('|')[1].split('.')[0]
        # köşede ortalama gölgelik: üçgen üçgen lekelenmesin
        n = len(me.vertices); sm = np.bincount(vi, ao, n) / np.maximum(1, np.bincount(vi, minlength=n)); ao = sm[vi]
        if c: col = np.tile(np.array([int(c[1 + i:3 + i], 16) / 255 for i in (0, 2, 4)]), (len(L), 1))
        else: a = np.empty(n * 4, 'f4'); me.color_attributes['Col'].data.foreach_get('color', a); a = np.clip(a.reshape(-1, 4)[:, :3], 0, 1); a = np.where(a <= .0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - .055); col = a[vi[L]]
        res.setdefault(kind, []).append(np.concatenate([co[vi[L]], nr[L], col, ao[L][:, None]], 1).astype('f4')); tri += len(L) // 3
    np.savez(f'{out}/{name}.npz', **{k: np.concatenate(v) for k, v in res.items()}); print(name, tri, {k: sum(len(x) for x in v) // 3 for k, v in res.items()}, flush=True)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); names = [a for a in sys.argv[2:] if a not in ('view',)]; names = names[0].split(',') if names else list(NAMES)
    if 'view' in sys.argv:
        wk._m.clear(); s = reset(1500, 1100, 24, False); sky((.85, .93, 1), (.75, .72, .7), .8); sun(R_((36, 16, 18)), 2.9, .35, (1, .95, .87)); n = 8
        box((0, 0, -.05), (40, 40, .1), M('#F1DEB8', .4), b=0)
        for i, k in enumerate(names):
            x, y = (i % n - (n - 1) / 2) * 1.45, -(i // n) * 1.5
            if k.startswith('heap_'): build('tub', (x, y, 0))
            build(k, (x, y, PANZ if k == 'honey' else 0))
            if k == 'honey': build('pancakes', (x, y, 0))
        rows = (len(names) - 1) // n; t = Vector((0, -rows * .75 + .1, .2)); d = Vector((0, -9, 7.5)) * (.75 + rows * .22); cam = kit.camera(tuple(t + d), tuple(t), lens=36 * 14 / 12.2 * .62 * d.length / 9) if hasattr(kit, 'camera') else None
        if not cam:
            cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); cam.location = t + d; cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 36 * d.length / 12.4
        s.camera = cam; s.render.filepath = os.path.abspath(f'{out}/view.png'); bpy.ops.render.render(write_still=True); sys.exit()
    for k in names: export(k, out)
