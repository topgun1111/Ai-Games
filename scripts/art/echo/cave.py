"""Echo Cave: mağara odaları, çıkış manzarası, yarasa ve logo. Bütün modeller özgün ve koddandır.
python cave.py CIKTI is [genişlik örnek]   iş: room1 room2 room3 exit (sonuna -tall: telefon) | sprites"""
import sys, os, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'words'))
from wk import *
from mathutils import noise as mn
HOLE = [(-3.75, 3.1), (3.75, 3.1)]; RAD = 2.05
LOOK = {  # kaya koyu, kaya açık, zemin, kristal renkleri, tünel ışığı, genel ışık
 1: ('#4A3F7A', '#8474BE', '#6A5AA0', ['#4FE3F0', '#58B6FF', '#B78CFF'], '#FFC163', '#8FB4FF'),
 2: ('#1F5A66', '#4FA79B', '#3A8478', ['#FF8AD0', '#FFD25E', '#7CF5C0'], '#FFE08A', '#8FFFE0'),
 3: ('#7A3B47', '#D08463', '#A3604E', ['#FFB04A', '#FF6F7D', '#FFE37A'], '#8FE9FF', '#FFB9A0')}

def n3(x, y, z, s): return mn.noise(Vector((x * s, y * s, z * s)))
def cobble(x, y, z, s):
    """Yuvarlak taş dokusu: hücre ortası çıkık, aralar oyuk."""
    d = mn.voronoi(Vector((x * s, y * s, z * s * 1.25)))[0]; e = min(1, (d[1] - d[0]) * 2.1); return (1 - (1 - e) ** 2.4)
def rim(x, z, seed):
    """Tünel ağzına uzaklık (1: kenar) ve en yakın ağız."""
    q = []
    for hx, hz in HOLE:
        dx, dz = x - hx, z - hz; a = math.atan2(dz, dx); q.append((math.hypot(dx, dz) / (RAD * (1 + .05 * mn.noise(Vector((math.cos(a) * 1.6, math.sin(a) * 1.6, seed + hx))))), hx))
    return min(q)
def surface(x, z, seed):
    """Duvarın derinliği: duvar ve tavan tek yüzeydir."""
    wx, wz = x + .5 * n3(x, seed, z, .7), z + .5 * n3(x, seed + 5, z, .7)
    y = 1.1 * n3(x, seed, z, .3) - .62 * cobble(wx, seed, wz, .42) - .2 * cobble(wx, seed + 3, wz, 1.15) - .05 * n3(x, seed + 20, z, 3.2) + .5
    y -= .06 * max(0, abs(x) - 6.8) ** 2.3 + .3 * max(0, z - 9.3) ** 2
    r = rim(x, z, seed)[0]
    if r < 1.5: k = min(1, (1.5 - r) / .4); y = y * (1 - k * .8) + .25 * k
    return y
def tunnel(hx, hz, seed, cam, rock, glow):
    """Kameradan uzağa giden kıvrımsız tünel; dibinde ışık."""
    d = Vector((hx, .3, hz)) - Vector(cam); d.normalize(); U, V = 90, 46; A = np.zeros((U, V, 3)); L = 13
    for i in range(U):
        a = 2 * pi * i / U; R = RAD * (1 + .05 * mn.noise(Vector((math.cos(a) * 1.6, math.sin(a) * 1.6, seed + hx))))
        for j in range(V):
            t = j / (V - 1); q = R * 1.04 * (1 - .3 * t) - (.34 * cobble(math.cos(a) * 2, t * 9, math.sin(a) * 2, .8)) * min(1, t * 9)
            c = Vector((hx, .2, hz)) + d * L * t; A[i, j] = (c.x + math.cos(a) * q, c.y, c.z + math.sin(a) * q)
    kit.grid('t', A, rock, close_u=True)
    e = Vector((hx, .2, hz)) + d * (L - .3); cyl(tuple(e), RAD * .8, .05, M(glow, 1, 0, False, 5), (90, 0, 0), .001)
    for k, w in ((.86, 900), (.45, 210)):
        p = bpy.data.lights.new('t', 'POINT'); p.energy = w; p.color = lin(glow); p.shadow_soft_size = .7; o = bpy.data.objects.new('t', p); bpy.context.collection.objects.link(o); o.location = Vector((hx, .2, hz)) + d * L * k
def crystal(x, y, z, h, c, tilt=(0, 0), r=.2):
    m = M(c, .12, 0, False, 1.5, .6)
    with G(x, y, z, random.uniform(0, 60), 1, rx=tilt[0], ry=tilt[1]):
        n = 6; pr = [(r * .82, 0), (r, h * .3), (r * .92, h * .74), (0.0, h)]
        A = np.array([[(q * math.cos(a), q * math.sin(a), v) for q, v in pr] for a in np.linspace(0, 2 * pi, n, endpoint=False)]); kit.grid('k', A, m, close_u=True, smooth=False)
def cluster(x, y, z, cs, s=1., n=6):
    for i in range(n):
        a = random.uniform(0, 2 * pi); d = random.uniform(.0, .42) * s; crystal(x + math.cos(a) * d, y + math.sin(a) * d * .6, z - .1, s * random.uniform(.55, 1.35) * (1.25 if i == 0 else .8), random.choice(cs), (-math.sin(a) * 26 * d / s * 2, math.cos(a) * 26 * d / s * 2), s * random.uniform(.13, .22))
    p = bpy.data.lights.new('p', 'POINT'); p.energy = 42 * s * s; p.color = lin(cs[0]); p.shadow_soft_size = .5; o = bpy.data.objects.new('p', p); bpy.context.collection.objects.link(o); o.location = (x, y - .9 * s, z + .8 * s)
def spike(x, y, z, h, r, rock, down):
    s = -1 if down else 1; pr = [(r * (1 - t) ** 1.25 * (1 + .13 * math.sin(t * 17 + x)) + .03, s * h * t) for t in np.linspace(0, 1, 16)] + [(0, s * h * 1.01)]
    lathe(pr, rock, (x, y, z), 24)
def boulder(x, y, z, r, rock):
    U, V = 40, 24; A = np.zeros((U, V, 3)); q = random.random() * 50
    for i in range(U):
        for j in range(V):
            a, b = 2 * pi * i / U, pi * j / (V - 1) - pi / 2; d = Vector((math.cos(a) * math.cos(b), math.sin(a) * math.cos(b), math.sin(b) * .75)); A[i, j] = d * r * (1 + .28 * mn.noise(d * 1.6 + Vector((q, 0, 0))))
    kit.grid('b', A, rock, close_u=True).location = (x, y, z)
def shroom(x, y, z, s, c):
    m = M(c, .35, 0, False, .9, .3); lathe([(.10 * s, 0), (.075 * s, .3 * s), (.09 * s, .55 * s)], M('#FFF0D8', .6, 0, False, .25), (x, y, z), 20)
    lathe([(0, .92 * s), (.18 * s, .88 * s), (.36 * s, .72 * s), (.42 * s, .55 * s), (.36 * s, .5 * s), (0, .54 * s)], m, (x, y, z), 28)
    for a in (0, 1.4, 2.6, 4.1, 5.2): ball((x + math.cos(a) * .24 * s, y + math.sin(a) * .24 * s, z + .79 * s), .05 * s, M('#FFFFFF', .4, 0, False, .4), seg=12)

SIGN = {False: (3.75, 7.05, 3.5, 2.7), True: (3.45, 7.75, 4.3, 3.9)}  # x, z, en, boy; telefonda levha daha büyük
def sign(side, tall):
    """Halatla asılı ahşap levha; ortası oyunda resimle dolar."""
    x, z, w_, h_ = SIGN[tall]; x *= side
    w = noise_mix(M('#A8703C', .7), lin('#8A5528'), lin('#C58A4E'), 3, 4, .3, .7); y = -2.1
    box((x, y, z), (w_, .18, h_), w, b=.1); box((x, y - .1, z), (w_ - .38, .06, h_ - .38), M('#FFF6E2', .85, 0, False, .32), b=.06)
    for s in (-1, 1):
        e = w_ / 2 - .35; line([(x + s * e, y, z + h_ / 2), (x + s * e, y + .1, z + h_ / 2 + 2), (x + s * e, y + .2, 17)], .06, '#D9B77C'); torus((x + s * e, y, z + h_ / 2 + .03), .12, .04, M('#E8B84A', .25, .9), (90, 0, 0))
        [ball((x + s * (w_ / 2 - .11), y - .1, z + q * (h_ / 2 - .11)), .08, M('#F2C65A', .25, .9), seg=16) for q in (-1, 1)]

def scene(w, h, n): 
    s = start(64, n); s.render.film_transparent = False; s.render.resolution_x, s.render.resolution_y = w, h; s.cycles.max_bounces = 5; s.cycles.adaptive_threshold = .06
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    return s
def aim(s, tall):
    if tall: kit.camera((0, -27, 5.0), (0, 0, 3.4), lens=50); s.camera.data.sensor_fit = 'HORIZONTAL'; s.camera.data.lens = 36 * 25 / 12.3
    else: kit.camera((0, -18.5, 4.9), (0, 0, 4.15), lens=50); s.camera.data.lens = 36 * 18.5 / 20.6
def room(k, w, h, n, tall):
    s = scene(w, h, n); random.seed(k * 7); a, b, fl, cs, warm, amb = LOOK[k]
    sky(lin(amb), lin(a), .22)
    rock = noise_mix(mat('rock', lin(a), .82), lin(a), lin(b), .55, 5, .3, .72, .35, 5); edge = noise_mix(mat('edge', lin(b), .8), lin(b), tuple(min(1, v * 1.5 + .03) for v in lin(b)), .9, 4, .3, .7, .3, 6); ground = noise_mix(mat('gr', lin(fl), .7), lin(a), lin(fl), .8, 5, .25, .7, .3, 6)
    cam = (0, -27, 5.0) if tall else (0, -18.5, 4.9); sd = k * 3.1
    X = np.linspace(-15, 15, 640); Z = np.linspace(-1.2, 15.5, 356); wall = kit.grid('wall', np.array([[(x, surface(x, z, sd), z) for z in Z] for x in X]), rock)
    import bmesh; bm = bmesh.new(); bm.from_mesh(wall.data); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < 6 and rim(v.co.x, v.co.z, sd)[0] < .99], context='VERTS'); bm.to_mesh(wall.data); bm.free()
    def ground_z(x, y):
        pool = math.exp(-((x / 5.2) ** 4 + ((y + 11) / 5) ** 4)); return .35 * n3(x, y, k, .45) + .16 * cobble(x, y, k, .6) - .1 + .035 * max(0, abs(x) - 8) ** 2 - 1.1 * pool + (.35 if y > -1 else 0)
    kit.grid('floor', np.array([[(x, y, ground_z(x, y)) for y in np.linspace(-26, 2, 230)] for x in np.linspace(-15, 15, 230)]), ground)
    box((0, -11, -.42), (15, 13, .02), M(('#3FA9E8', '#35C9C0', '#4AA8D8')[k - 1], .05, 0, .72, .1), b=0)   # göl
    for (hx, hz) in HOLE:
        tunnel(hx, hz, sd, cam, rock, warm); sign(1 if hx > 0 else -1, tall)
        for i in range(17):   # ağzın çevresindeki açık renkli taşlar
            a_ = 2 * pi * i / 17 + .1; boulder(hx + math.cos(a_) * RAD * 1.13, -.12, hz + math.sin(a_) * RAD * 1.13, random.uniform(.34, .5), edge)
        p = bpy.data.lights.new('t', 'POINT'); p.energy = 90; p.color = lin(warm); p.shadow_soft_size = .8; o = bpy.data.objects.new('t', p); bpy.context.collection.objects.link(o); o.location = (hx, -1.6, hz - 1.4)
    for i in range(60):
        x, y = random.uniform(-7, 7), random.choice([random.uniform(-5.5, -3), random.uniform(-19, -16.2)]); boulder(x, y, ground_z(x, y) + .04, random.uniform(.07, .24), edge)
    for x, y, q in ((-3.6, -17.6, .9), (3.4, -18.2, 1.0)): cluster(x, y, ground_z(x, y), cs, q)
    i = 0
    while i < 30:
        x = random.uniform(-11, 11); y = random.uniform(-4.2, -1.0); i += 1
        if min(abs(x - hx) for hx, _ in HOLE) < 1.75: continue
        spike(x, y, 12.2 + math.sqrt(-y / .3), random.uniform(3.6, 6.4), random.uniform(.45, .85), edge if i % 3 == 0 else rock, True)
    for x, y, q in ((-7.6, -1.6, 2.4), (-8.6, -2.6, 1.5), (7.7, -1.7, 2.1), (8.9, -2.8, 2.9), (0, -.9, 1.9), (.65, -1.3, 1.05), (-.7, -1.2, 1.3)): spike(x, y, -.1, q, .34 + q * .15, edge, False)
    for x, y, r in ((-6.3, -2.2, .7), (6.6, -2.4, .62), (-1.7, -2.4, .42), (1.75, -2.3, .5), (-9.6, -4.6, 1.2), (9.8, -4.8, 1.1), (-5.6, -6.6, .6), (5.5, -7.1, .7), (-5.3, -10.5, .8), (5.4, -11.2, .7), (-4.1, -5.5, .35), (3.9, -5.4, .4)): boulder(x, y, .12 * r, r, edge if r < .55 else rock)
    for x, y, q in ((-6.9, -3.3, 1.35), (7.1, -3.4, 1.25), (.1, -2.3, 1.0), (-9.4, -3.3, 1.6), (9.4, -3.5, 1.45), (-5.5, -8.4, .9), (5.6, -9.1, .85), (-5.0, -12.8, 1.0), (4.9, -13.4, 1.0)): cluster(x, y, .0, cs if x < 1 else cs[::-1], q)
    if k == 2:
        for x, y, q in ((-1.9, -3.4, 1.15), (-2.45, -3.8, .8), (2.2, -3.3, 1.0), (2.8, -3.7, 1.3), (-5.6, -4.6, .95), (5.7, -4.8, .85), (-4.9, -9.6, .9), (4.7, -10.4, 1.1)): shroom(x, y, 0, q, random.choice(cs))
    if k == 3:
        for i in range(44): a_ = random.uniform(0, 2 * pi); q = random.uniform(0, 1.0); cyl((random.choice([-2.2, 2.5]) + math.cos(a_) * q, -3.6 + math.sin(a_) * q * .7, .1 + .26 * (1 - q)), .18, .05, M('#FFC93C', .22, .95), (random.uniform(-30, 30), random.uniform(-30, 30), 0), .01, seg=20)
    # yan duvarlarda kristaller
    for x, z, q in ((-8.4, 5.0, .7), (8.3, 5.6, .8), (0, 4.6, .55)):
        y = surface(x, z, k * 3.1)
        with G(x, y + .05, z, 0, 1, rx=80): cluster(0, 0, 0, cs, q, 5)
    area((-7, -12, 12), (0, 0, 3.5), 1500, 5, tuple(.5 + v / 2 for v in lin(amb))); area((8, -13, 7), (0, 0, 3), 700, 5, (1, .86, .74)); area((0, -9, 3), (0, 0, 7), 210, 5, (1, .95, .9))
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.visible_glossy = False
    aim(s, tall)
    return s
def meta(out):
    """Levhaların ve tünel ağızlarının resimdeki yeri (0..1): [sol, üst, sağ, alt] ve [x, y, yarıçap/en]."""
    import json; from bpy_extras.object_utils import world_to_camera_view as wcv; r = {}
    for t in (False, True):
        s = scene(1080 if t else 1920, 2340 if t else 1080, 1); aim(s, t); bpy.context.view_layer.update(); f = lambda *p: (lambda v: (round(v.x, 4), round(1 - v.y, 4)))(wcv(s, s.camera, Vector(p)))
        x, z, w_, h_ = SIGN[t]; a, b = f(x - w_ / 2 + .19, -2.2, z + h_ / 2 - .19), f(x + w_ / 2 - .19, -2.2, z - h_ / 2 + .19); m = f(HOLE[1][0], 0, HOLE[1][1]); e = f(HOLE[1][0] + RAD, 0, HOLE[1][1])
        r['tall' if t else 'wide'] = dict(sign=[*a, *b], hole=[*m, round(e[0] - m[0], 4)])
    json.dump(r, open(f'{out}/meta.json', 'w')); print(r)
def valley(w, h, n, tall):
    """Çıkış: ay ışığında vadi, mağara ağzından."""
    s = scene(w, h, n); random.seed(5); sky(lin('#1B2A6B'), lin('#5A6FC4'), .85); s.render.film_transparent = False
    kit.sun((math.radians(50), 0, math.radians(-28)), 2.1, .15, (.72, .82, 1))
    ball((9.0 if not tall else 2.0, 60, 18.5 if not tall else 33), 4.6, M('#FFF1C4', 1, 0, False, 1.5)); 
    for q in ((-1.2, 1.4, .8), (1.6, -.6, 1.1), (-.4, -2.1, .6)): ball(((9.0 if not tall else 2.0) * .984 + q[0], 55.9, (18.5 if not tall else 33) * .984 + q[1]), q[2], M('#EFD795', 1, 0, False, 1.2), (1, .3, 1))
    for i in range(150): ball((random.uniform(-48, 48), 70, random.uniform(8, 62)), random.uniform(.07, .22), M('#FFFBE6', 1, 0, False, 6), seg=8)
    for x, y, r, z, c in ((-20, 46, 17, -8, '#3C6FA8'), (18, 48, 19, -9, '#3A66A0'), (0, 40, 15, -9.5, '#3E8C8C'), (-14, 26, 11, -8, '#4FA36F'), (13, 25, 12, -8.8, '#57AD6B'), (0, 16, 13, -11.6, '#6CC07A')): ball((x, y, z), r, noise_mix(M(c, .9), lin(c), tuple(v * 1.35 for v in lin(c)), .25, 4, .35, .7), (1.25, .8, 1), seg=64)
    def pine(x, y, z, q):
        cyl((x, y, z + .3 * q), .13 * q, .8 * q, '#6B4526'); [lathe([(r_ * q, 0), (r_ * .86 * q, .08 * q), (0, h_ * q)], M('#2F8A5E', .8), (x, y, z + z_ * q), 24) for r_, h_, z_ in ((.95, 1.25, .5), (.76, 1.1, 1.15), (.52, .95, 1.8))]
    for i in range(46):
        x = random.uniform(-17, 17); y = random.uniform(9, 30); t = -1
        hit, loc, *_ = s.ray_cast(bpy.context.evaluated_depsgraph_get(), Vector((x, y, 30)), Vector((0, 0, -1)))
        if hit and abs(x) > 2.2: pine(x, y, loc.z - .1, random.uniform(.7, 1.35))
    a, b, *_ = LOOK[1]; edge = noise_mix(mat('edge', lin(b), .8), lin(a), lin(b), .7, 4, .3, .7, .3, 6); W, H = (3.6, 8.2) if tall else (7.4, 4.6); cz = 4.6
    for i in range(46):
        t = 2 * pi * i / 46; boulder(math.cos(t) * W * 1.1, random.uniform(-3, -2), cz + math.sin(t) * H * 1.1, random.uniform(.9, 1.5), edge)
    for i in range(46):
        t = 2 * pi * i / 46; boulder(math.cos(t) * W * 1.42, random.uniform(-3.5, -2), cz + math.sin(t) * H * 1.36, random.uniform(1.4, 2.1), edge)
    for x, q in ((-.72, 1.2), (.75, 1.1)): cluster(x * W, -4.2, cz - H * .93, LOOK[1][3], q)
    area((-5, -12, 8), (0, -2, 4), 500, 6, (.75, .82, 1))
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.visible_glossy = False
    kit.camera((0, -18.5, 4.9), (0, 0, 4.6), lens=50); s.camera.data.sensor_fit = 'HORIZONTAL'; s.camera.data.lens = 36 * 16 / (8.0 if tall else 17.2); return s

FUR, DARK, SKIN = '#8A62D8', '#5C3AA8', '#FF9EC2'
def fuzz(c, k=1.25): return noise_mix(mat('fur', lin(c), .85, sheen=.5), lin(c), tuple(min(1, v * k) for v in lin(c)), 6, 5, .3, .7, .4, 34)
def wing(sx, up, fold, back):
    """up: kolun açısı, fold: uçtaki parçanın kola göre açısı (derece)."""
    skin = M('#B88CF2', .6, 0, False, .06); bone = M(DARK, .6)
    def rot(p, a, o=(0, 0)): c, s_ = math.cos(math.radians(a)), math.sin(math.radians(a)); x, z = p[0] - o[0], p[1] - o[1]; return (o[0] + x * c - z * s_, o[1] + x * s_ + z * c)
    def scal(p, q, depth, n=10): return [(p[0] + (q[0] - p[0]) * t + depth[0] * math.sin(pi * t), p[1] + (q[1] - p[1]) * t + depth[1] * math.sin(pi * t)) for t in np.linspace(0, 1, n)]
    E = (1.0, .36); inner = [(0, .16), E, *scal((.98, -.62), (.06, -.42), (.0, .24))]
    outer = [E, (1.62, .62), (2.02, .34), *scal((2.02, .34), (1.62, -.36), (-.2, .05))[1:], *scal((1.62, -.36), (.98, -.62), (.0, .2))[1:]]
    inn = [rot(p, up) for p in inner]; e = rot(E, up); out = [rot(rot(p, up), fold, e) for p in outer]; y = .16 if not back else -.1
    f = lambda P: [(sx * (x + .52), z + .12) for x, z in P]
    for P in (inn, out): prism(f(P) if sx > 0 else f(P)[::-1], .05, skin, loc=(0, y, 0), b=.02)
    for A, B, r in ((inn[0], inn[1], .062), (out[0], out[1], .055), (out[1], out[2], .045), (out[0], out[-1], .036), (out[0], rot(rot((1.62, -.36), up), fold, e), .036)):
        q = f([A, B]); line([(q[0][0], y, q[0][1]), ((q[0][0] + q[1][0]) / 2, y - .01, (q[0][1] + q[1][1]) / 2), (q[1][0], y, q[1][1])], r, bone)
    q = f([e])[0]; ball((q[0], y, q[1]), .085, bone); ball((q[0] + sx * .03, y - .03, q[1] + .13), .05, M('#FFF3DC', .4), (.7, .7, 1.6))
def bat(face='smile', up=10, fold=-10, back=False):
    fur = fuzz(FUR); d = fuzz(DARK); belly = fuzz('#E9D8FF', 1.05); ys = 1 if back else -1
    ball((0, 0, 0), .74, fur, (1, .9, 1.02), seg=64)
    if not back: ball((0, -.13, -.33), .5, belly, (1, .97, .8), seg=48)
    for sx in (-1, 1):
        wing(sx, up, fold, back)
        with G(sx * .43, .03, .52, 0, 1, ry=sx * 20):   # kulak
            lathe([(.27, 0), (.31, .2), (.27, .48), (.15, .76), (0, .92)], fur, seg=32).scale = (1, .55, 1)
            if not back:
                o = lathe([(.19, .08), (.215, .24), (.18, .46), (.09, .66), (0, .76)], M(SKIN, .6)); o.scale = (1, .3, 1); o.location = (0, -.115, 0)
        ball((sx * .2, -.12 if not back else .1, -.76), .13, d, (1, 1.25, .75)); 
        if not back:
            if face == 'dizzy':
                ball((sx * .27, -.56, .17), .235, M('#FFFFFF', .2), (1, .5, 1.05)); q = [(sx * .27 + math.cos(t) * .017 * t, -.69 + .003 * t, .17 + math.sin(t) * .017 * t) for t in np.linspace(.5, 9.5, 34)]; line(q, .021, M('#2B1B4F', .4))
            elif face == 'happy': line([(sx * .27 + math.cos(t) * .16, -.665 + .05 * abs(math.cos(t)), .1 + math.sin(t) * .15) for t in np.linspace(.15, pi - .15, 9)], .034, M('#2B1B4F', .4))
            else:
                ball((sx * .27, -.55, .17), .245, M('#FFFFFF', .12, 0, False, .06, .8), (1, .5, 1.08), seg=48); ball((sx * .245, -.65, .165), .155, M('#2B1B4F', .1, 0, False, 0, 1), (1, .35, 1.08), seg=40)
                ball((sx * .245 - .055, -.71, .235), .052, M('#FFFFFF', .2, 0, False, 1), (1, .4, 1), seg=16); ball((sx * .245 + .05, -.708, .10), .025, M('#FFFFFF', .2, 0, False, 1), (1, .4, 1), seg=12)
            ball((sx * .5, -.5, -.06), .1, M('#FF8FB8', .8), (1, .35, .6))
    if back: ball((0, -.6, -.35), .16, d, (.8, 1, .8))
    else:
        ball((0, -.68, .02), .06, M('#5C2F6B', .3), (1.25, .7, .8)); dk = M('#4B1D45', .6)
        if face in ('talk', 'happy'):
            ball((0, -.64, -.17), .16, dk, (1, .35, .85 if face == 'talk' else 1.0)); ball((0, -.68, -.245), .09, M('#FF7F9F', .5), (1, .3, .55)); z = -.075
        elif face == 'dizzy': line([(x, -.67, -.17 + .03 * math.sin(x * 38)) for x in np.linspace(-.15, .15, 13)], .022, dk); z = None
        else: line([(math.sin(t) * .17, -.675 + .02 * abs(math.sin(t)), -.03 - math.cos(t) * .13) for t in np.linspace(-1.1, 1.1, 11)], .023, dk); z = -.125
        if z is not None: [prism([(-.035, 0), (.035, 0), (0, -.085)], .03, M('#FFFFFF', .2), loc=(sx * .085, -.695, z - .005), b=.006) for sx in (-1, 1)]
FLAP = [(38, 6), (12, -10), (-16, -30), (-34, -52)]
SPR = {**{f'fly{i}': dict(up=u, fold=f) for i, (u, f) in enumerate(FLAP)}, **{f'talk{i}': dict(face='talk', up=u, fold=f) for i, (u, f) in enumerate(FLAP)}, **{f'back{i}': dict(back=True, up=u, fold=f) for i, (u, f) in enumerate(FLAP)}, **{f'joy{i}': dict(face='happy', up=u, fold=f) for i, (u, f) in enumerate(FLAP)}, 'dizzy': dict(face='dizzy', up=-30, fold=-62)}
def sprites(out, w, n, only=None):
    for name, k in {**SPR, 'logo': None, 'gem': None}.items():
        if only and name not in only or os.path.exists(f'{out}/{name}.png'): continue
        s = start(64, n); s.render.film_transparent = True; random.seed(3)
        if name == 'logo':
            f = bpy.data.fonts.load(os.environ['FONT']); s.render.resolution_x, s.render.resolution_y = int(w * 2.2), int(w * 1.1)
            for t, x, z in (('Echo', -.2, .95), ('Cave', .35, -.95)):
                for y, off, m, ex in ((.22, .1, M('#2B1B5E', .4, 0, False, 0, .5), .16), (0, 0, M('#FFD35A' if t == 'Echo' else '#7FE9FF', .25, 0, False, .12, .8), .13)):
                    o = text(t, (x, y, z), 2.15, m, d=ex); o.data.font = f; o.data.offset = off; o.data.bevel_depth = .04; o.data.bevel_resolution = 3
            with G(-3.55, -.1, -.75, 0, .82, ry=-10): bat('happy', 38, 6)
            with G(3.5, 0, -1.7, 0, 1.1): [crystal(x, 0, 0, h, c, (0, t), .24) for x, h, c, t in ((0, 1.7, '#58B6FF', 0), (-.32, 1.1, '#B78CFF', -14), (.34, 1.25, '#FF8AD0', 14))]
            kit.camera((0, -40, 1), (0, 0, 0), 10.6)
        elif name == 'gem':
            s.render.resolution_x = s.render.resolution_y = w // 3
            with G(0, 0, 0, 10, 1, rx=12): kit.grid('g', np.array([[(q * math.cos(a), q * math.sin(a), v) for q, v in ((0, -.95), (.8, .15), (.55, .6), (0, .62))] for a in np.linspace(0, 2 * pi, 8, endpoint=False)]), M('#FFB81F', .1, .1, False, .08, 1), close_u=True, smooth=False)
            kit.camera((0, -10, 2.6), (0, 0, -.1), 2.1)
        else:
            s.render.resolution_x, s.render.resolution_y = w, int(w * .66); bat(**k); kit.camera((0, -30, 3 if not k.get('back') else 6), (0, 0, .1), 5.5)
            area((0, 9, 6), (0, 0, 0), 900, 4, (.6, .8, 1)); area((-3, -8, -3), (0, 0, 0), 120, 4, (1, .8, .6))
        shot(s, f'{out}/{name}.png')
def shot(s, path): s.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    import time; out, job = sys.argv[1:3]; w = int(sys.argv[3]) if len(sys.argv) > 3 else 1920; n = int(sys.argv[4]) if len(sys.argv) > 4 else 48; t = time.time(); tall = job.endswith('-tall'); name = job.replace('-tall', '')
    if name.startswith('room'): s = room(int(name[4]), w, round(w * (19.5 / 9 if tall else 9 / 16)), n, tall); shot(s, f'{out}/{job}.png')
    elif name == 'meta': meta(out)
    elif name == 'exit': shot(valley(w, round(w * (19.5 / 9 if tall else 9 / 16)), n, tall), f'{out}/{job}.png')
    elif name == 'sprites': sprites(out, w, n, sys.argv[5].split(',') if len(sys.argv) > 5 else None)
    print(job, round(time.time() - t), 's')
