"""Little Detective: köy şenliği (bpy 5.x). Clock Town'ın takımını kullanır.
python party.py CIKTI wide|tall GENISLIK ORNEK [parça/kaç]   ör. wide 2400 40 0/3: resmi üç şeritte çeker, biten şeridi atlar.
Eşyalar ekran noktasına göre konur: at(u, v) o noktanın çimendeki yerini verir (u,v 0..1, sol üstten)."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'clock'))
from town import *
import town, time
LOOK = dict(wide=dict(asp=16 / 9, h=4.4, hor=.20, fov=26), tall=dict(asp=1170 / 2300, h=6.2, hor=.165, fov=46))
class View:
    """hor: ufkun yüksekliği (resmin üstünden oran), h: kameranın yüksekliği, fov: dikey açı"""
    def __init__(s, asp, h, hor, fov): s.asp, s.h, s.t = asp, h, math.tan(math.radians(fov / 2)); s.e = math.atan((.5 - hor) * 2 * s.t); s.fov = fov
    def ray(s, u, v): x, y = (u - .5) * 2 * s.t * s.asp, (.5 - v) * 2 * s.t; c, k = math.cos(s.e), math.sin(s.e); return Vector((x, c + y * k, -k + y * c))
    def at(s, u, v): r = s.ray(u, v); q = s.h / -r.z; return r.x * q, r.y * q
    def far(s, u, v, y): r = s.ray(u, v); q = y / r.y; return r.x * q, y, s.h + r.z * q     # y uzaklığındaki nokta
    def camera(s, W):
        cam = kit.camera((0, 0, s.h), (0, math.cos(s.e), s.h - math.sin(s.e))); cam.data.sensor_fit = 'VERTICAL'; cam.data.angle = math.radians(s.fov); cam.data.clip_end = 900; r = bpy.context.scene.render; r.resolution_x, r.resolution_y = W, round(W / s.asp); bpy.context.scene.camera = cam

def cottage(x, y, z, s, wall, roof, rot=0, chimney=True, seed=0):
    with G(x, y, z, rot, s):
        w, d, h = 2.6, 2.0, 1.7; t = wood(CREAM); box((0, 0, h / 2), (w, d, h), wood(wall, .6, .1, .05), b=.06); box((0, 0, .12), (w + .1, d + .1, .3), wood('#B9A58A', .8), b=.05)
        L = 1.75; an = 42
        for k in (-1, 1):
            for j in range(5):
                q = .12 + j * .36; c = '#%02X%02X%02X' % tuple(int(int(roof[i:i + 2], 16) * (.9 + .05 * ((j * 2 + (k > 0)) % 4))) for i in (1, 3, 5))
                box((0, k * (d / 2 + .3 - q * math.cos(math.radians(an))), h - .22 + q * math.sin(math.radians(an)) + .06), (w + .5, .44, .1), wood(c, .5, .3), (k * -an, 0, 0) if k > 0 else (an, 0, 0), .04)
        for k in (-1, 1): prism([(-d / 2, 0), (d / 2, 0), (0, d / 2 * math.tan(math.radians(an)))], .1, wood(wall, .6, .1, .05), 'x', (k * (w / 2 - .05), 0, h - .02), .02)
        prism([(-.32, 0), (.32, 0), (.32, .75)] + [(math.cos(a) * .32, .75 + math.sin(a) * .3) for a in np.linspace(.2, pi - .2, 8)] + [(-.32, .75)], .1, wood(roof), loc=(-.55, -d / 2 - .03, .1), b=.03); ball((-.38, -d / 2 - .12, .55), .045, brass(), seg=10)
        box((.55, -d / 2 - .02, 1.0), (.66, .06, .62), M('#BFE6F4', .15, emit=.25), b=.01); winframe(.55, 1.0, .66, .62, -d / 2 - .04); flowerbox(.55, -d / 2 - .16, .5, .8, ('#F06A7A', '#FFD35A', '#FFFFFF'), seed)
        if chimney: box((.7, .25, h + 1.0), (.36, .36, 1.0), wood('#C98A6A', .7), b=.03); box((.7, .25, h + 1.5), (.46, .46, .12), t, b=.03)
def windmill(x, y, z, s):
    with G(x, y, z, 0, s):
        lathe([(0, 0), (1.05, 0), (1.0, .3), (.66, 3.0), (0, 3.0)], wood('#F8EBD2', .6, .1, .04)); lathe([(.76, 2.95), (.72, 3.15), (.4, 3.75), (0, 3.95)], wood('#C4533C', .4, .4)); [box((0, -.86 + .1 * i, .9 + i * .95), (.34, .1, .42), M('#6FB6D8', .2, emit=.1), b=.02) for i in (0, 1)]
        for k in range(4):
            with G(0, -.85, 3.05, 0, 1, ry=k * 90 + 24): box((0, 0, 1.15), (.09, .07, 2.2), wood('#8A5A35'), b=.02); [box((.24, 0, .55 + i * .28), (.44, .05, .22), wood('#FFF6E4', .7), b=.02) for i in range(6)]
        ball((0, -.95, 3.05), .16, brass(), seg=20)
CS = ('#E8584F', '#F7C23C', '#3E8FD8', '#FFF3DA', '#54AE5E', '#9A6BD0')
def garland(p, q, sag, n, size=.3, off=0, bulbs=False):
    P_ = [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, n * 2 + 1)]; line(P_, size * .055, '#FFF3DA', 3)
    for i in range(n):
        a, b_ = Vector(P_[2 * i]), Vector(P_[2 * i + 2]); c = (a + b_) / 2
        if bulbs: ball(c - Vector((0, 0, size * .3)), size * .26, glow('#FFD98A', 2.2, 'street'), (1, 1, 1.2), seg=14); cyl(c, size * .12, size * .3, brass(), seg=12, bevel=.004) if False else None
        else: o = prism([(-.62 * size, 0), (.62 * size, 0), (0, -1.35 * size)], size * .07, M(CS[(i + off) % 6], .75), loc=c, b=.006); o.rotation_euler = (math.radians(5 - (i * 37 % 12)), -math.atan2(b_[2] - a[2], b_[0] - a[0]), 0)
def pole(x, y, h, c='#E8584F'):
    cyl((x, y, h / 2), .07, h, wood(CREAM, .5, .3), b=.01)
    for k in range(int(h / .5)): cyl((x, y, .3 + k * .5), .075, .16, wood(c, .5, .3), b=.01)
    ball((x, y, h + .08), .14, brass(), seg=18)
def floor_(x, y, r):
    """Dans pisti: kareli ahşap daire, basamak ve ışık telleri."""
    cyl((x, y, .06), r + .16, .16, wood('#A9683A', .5, .3), b=.04, seg=96); cyl((x, y, .1), r, .14, wood('#F2DDB4', .4, .4), b=.02, seg=96); n = 7; s = 2 * r / n * .98
    for i in range(n):
        for j in range(n):
            cx, cy = (i - (n - 1) / 2) * s, (j - (n - 1) / 2) * s
            if (i + j) % 2 and math.hypot(abs(cx) + s * .3, abs(cy) + s * .3) < r * .98: box((x + cx, y + cy, .172), (s * .97, s * .97, .02), wood(('#D9774F', '#E39A52')[(i * 3 + j) % 2], .4, .4), b=.012)
    ps = [(x + math.sin(a) * (r + .25), y + math.cos(a) * (r + .25), 2.75) for a in (-1.75, -.62, .62, 1.75)]
    for p in ps: pole(p[0], p[1], 2.7, '#3E8FD8')
    for a, b in zip(ps, ps[1:]): garland(a, b, .42, 7, .34, bulbs=True)
    garland(ps[0], ps[3], .2, 13, .3, 3)
def gift(x, y, z, s, c, r_, rot=0):
    with G(x, y, z, rot, s): box((0, 0, .4), (.9, .9, .8), M(c, .5), b=.05); box((0, 0, .84), (1.0, 1.0, .16), M(c, .5), b=.04); [box((0, 0, .46), a, M(r_, .4), b=.01) for a in ((.18, 1.02, .96), (1.02, .18, .96))]; [ball((k * .2, 0, 1.02), .2, M(r_, .4), (1.2, .5, .7), (0, k * -25, 0), 16) for k in (-1, 1)]; ball((0, 0, 1.0), .09, M(r_, .4), seg=12)
def balloons(x, y, z, cs, s=1, h=2.2):
    with G(x, y, z, 0, s):
        for i, c in enumerate(cs):
            a = i * 2.4; bx, by, bz = math.cos(a) * .34 * (i > 0), math.sin(a) * .2, h + .3 * math.sin(i * 1.9); ball((bx, by, bz), .33, M(c, .16, coat=.8), (1, 1, 1.18)); ball((bx, by, bz - .4), .05, M(c, .3), seg=10); line([(bx, by, bz - .4), (bx * .5, by * .5, h * .5), (0, 0, 0)], .008, '#FFFFFF', 3)
def buffet(x, y, w=3.0, rot=0):
    """Uzun masa: örtü, limonata, kurabiye, meyve, hediyeler."""
    with G(x, y, 0, rot):
        cl = M('#FFFDF6', .85); box((0, 0, 1.0), (w, 1.1, .06), cl, b=.03); n = 90
        A = np.array([[(sx, sy - (.04 + .03 * math.sin(i * .9)) * t, 1.0 - .56 * t - .03 * math.cos(i * .9) * t) for t in np.linspace(0, 1, 8)] for i, (sx, sy) in enumerate([(-w / 2 + w * k / (n - 1), -.55) for k in range(n)])]); o = kit.grid('c', A, cl); o.modifiers.new('s', 'SOLIDIFY').thickness = .02
        for i in range(12): box((-w / 2 + (i + .5) * w / 12, -.612, .98), (w / 24, .02, .09), M('#E8584F', .8), b=.005)
        [box((sx * (w / 2 - .12), sy * .42, .5), (.1, .1, 1.0), raw('#A9683A', 'z'), b=.02) for sx in (-1, 1) for sy in (-1, 1)]
        for i in range(2): lathe([(0, 0), (.2, 0), (.24, .5), (.2, .56), (.21, .62), (0, .5)], M('#FFE27A', .1, coat=.8), loc=(-w * .36 + i * .5, .1, 1.03)); [ball((-w * .36 + i * .5 + .06, -.08, 1.2 + .14 * k), .06, M('#F7C23C'), (1, .4, 1), seg=12) for k in range(2)]
        lathe([(0, .0), (.16, 0), (.04, .05), (.04, .16), (.5, .2), (.52, .24), (0, .24)], M('#FFFFFF', .2, coat=.5), loc=(.1, 0, 1.03)); r = random.Random(4)
        for k in range(16): a = r.uniform(0, 6.28); q = r.uniform(0, .36); cyl((.1 + math.cos(a) * q, math.sin(a) * q, 1.31 + (.05 if k > 9 else 0)), .11, .05, M(r.choice(('#D9984A', '#8A5230', '#F2C879')), .8), b=.015, seg=18)
        lathe([(0, 0), (.2, 0), (.42, .22), (.4, .25), (0, .2)], wood('#3E8FD8'), loc=(w * .33, 0, 1.03)); [ball((w * .33 + math.cos(k * 1.1) * .2 * (k < 6), math.sin(k * 1.1) * .2 * (k < 6), 1.28 + .13 * (k >= 6)), .14, M(('#E8433A', '#7BC24A', '#F2962A')[k % 3], .3, coat=.4), seg=18) for k in range(8)]
def bush(x, y, s, r, fl=('#FFFFFF', '#F06A7A', '#FFD35A')):
    for k in range(6): a = k * 1.047; ball((x + math.cos(a) * .42 * s, y + math.sin(a) * .3 * s, .25 * s + (k % 2) * .16 * s), .44 * s, M(('#5FAE58', '#4C9C50')[k % 2], .9), (1, 1, .88), seg=20)
    for k in range(9): a = r.uniform(3.2, 6.2); ball((x + math.cos(a) * .72 * s, y - .12 * s + math.sin(a) * .5 * s, .42 * s + r.uniform(-.2, .28) * s), .075 * s, M(r.choice(fl), .6), (1, 1, .8), seg=12)
def flowers(x, y, r, s=1):
    c = r.choice(('#FFFFFF', '#FFD35A', '#F58A9A', '#B79BF0'))
    for k in range(r.randint(2, 4)): a, d = r.uniform(0, 6.28), r.uniform(.1, .34) * s; ball((x + math.cos(a) * d, y + math.sin(a) * d, .07 * s), .065 * s, M(c, .6), (1, 1, .7), seg=12); ball((x + math.cos(a) * d, y + math.sin(a) * d - .02, .11 * s), .028 * s, M('#F2A900', .6), seg=8)

def world(kind):
    v = View(**LOOK[kind]); W = kind == 'wide'; r = random.Random(7); random.seed(1)
    g = noise_mix(mat('grass', lin('#8CC25A'), .95, sheen=.2), lin('#7FB84E'), lin('#A4D06C'), .55, 5, .3, .7, .5, 24); box((0, 120, -.15), (420, 260, .3), g, b=.001)
    def hill(y, top, amp, c, seed):   # top: resimdeki yüksekliği (v)
        q = random.Random(seed); ph = [q.uniform(0, 6.3) for _ in range(3)]; z0 = v.far(.5, top, y)[2]; a = amp * y / 40; k = 40 / y; f = lambda x: z0 + a * (math.sin(x * .11 * k + ph[0]) + .5 * math.sin(x * .23 * k + ph[1]) + .2 * math.sin(x * .5 * k + ph[2])); X = y * 1.1
        prism([(-X, -6)] + [(X, -6)] + [(x, f(x)) for x in np.linspace(X, -X, 90)], 3, M(c, .95), loc=(0, y, 0), b=.1); return f
    hill(230, v_(.06, .065, W), 1.5, '#A9CDD8', 3); hill(170, v_(.10, .095, W), 1.3, '#A3CFB4', 9); f3 = hill(118, v_(.155, .128, W), .9, '#A5D088', 21)
    # köy: tepelerin önünde evler, ağaçlar, yel değirmeni
    ht = [('#FBE6C2', '#D9674B'), ('#F8D9C4', '#3F8FA8'), ('#FFF3DA', '#E0A03A'), ('#DDEBF2', '#C4583F'), ('#FBE3B4', '#5E9E6A'), ('#F6CFC0', '#6A6FB8')]
    spots = [(.07, 62, 1.9), (.175, 84, 2.0), (.30, 72, 1.9), (.43, 88, 2.1), (.545, 70, 1.8), (.70, 90, 2.0), (.95, 74, 1.9)] if W else [(.03, 74, 2.1), (.25, 90, 2.2), (.46, 82, 2.0), (.70, 92, 2.2), (.99, 76, 2.1)]; X = lambda u, y: v.far(u, .3, y)[0]
    for i, (u, y, s) in enumerate(spots): cottage(X(u, y), y, 0, s, *ht[i % 6], rot=(-14, 8, -6, 12, -10, 16, -12)[i], seed=i)
    u, y = (.245, 100) if W else (.86, 112); windmill(X(u, y), y, .5, 2.6 if W else 3.0)
    for i in range(26):
        u = -.04 + i / 25 * 1.08 + r.uniform(-.015, .015); y = r.uniform(92, 110) * (1 if W else 1.2) if i % 2 else r.uniform(56, 80) * (1 if W else 1.35)
        if min(abs(u - a[0]) for a in spots) < (.045 if W else .09) and i % 2 == 0: continue
        toytree(X(u, y), y, 0, r.uniform(1.5, 2.2), r.choice(('#6FB35F', '#4F9F63', '#3E9270', '#E8A24A')), r.choice((0, 1, 2)))
    # köyden gelen patika
    pts = ((.50, .318), (.47, .36), (.44, .42), (.47, .52), (.55, .66), (.52, .84), (.40, 1.08)) if W else ((.62, .245), (.55, .275), (.62, .36), (.45, .45), (.52, .62), (.38, .8), (.5, 1.06)); c = [Vector((*v.at(u, q), 0)) for u, q in pts]; n = 260; path = []
    for k in range(n):
        t = k / (n - 1) * (len(c) - 1); i = min(int(t), len(c) - 2); f = t - i; a, b, d, e = (c[max(0, min(len(c) - 1, i + o))] for o in (-1, 0, 1, 2)); path.append(.5 * (2 * b + (d - a) * f + (2 * a - 5 * b + 4 * d - e) * f * f + (3 * b - a - 3 * d + e) * f ** 3))
    A = np.zeros((n, 9, 3))
    for k, p in enumerate(path):
        d = (path[min(n - 1, k + 1)] - path[max(0, k - 1)]).normalized(); q = Vector((-d.y, d.x, 0)); w = .85 + .10 * math.sin(k * .16) + .05 * math.sin(k * .37)
        for j in range(9): o = (j / 4 - 1) * w; A[k, j] = (p.x + q.x * o, p.y + q.y * o, .012 + .02 * (1 - (j / 4 - 1) ** 2))
    kit.grid('path', A, noise_mix(mat('path', lin('#E2D3A0'), .95), lin('#D9CB92'), lin('#ECDFB4'), .9, 5, .3, .7, .4, 30))
    near = lambda x, y, d: min((p.x - x) ** 2 + (p.y - y) ** 2 for p in path[::4]) < d * d
    # dans pisti
    u, q, R_, k = (.835, .432, 4.1, 1.0) if W else (.5, .305, 7.4, 1.9); fx, fy = v.at(u, q)
    with G(fx, fy, 0, 0, k): floor_(0, 0, R_ / k)
    # büyük ağaçlar ve flama telleri
    if W:
        a = v.at(.035, .47); toytree(a[0], a[1], 0, 1.9, '#5CAB57', 0); b = v.at(.125, .36); toytree(b[0], b[1], 0, 1.6, '#E8A24A', 2)
        p0, p1, p2 = (*v.at(.02, .53), 4.9), (*v.at(.355, .35), 4.2), (*v.at(.655, .37), 4.2); [pole(p[0], p[1], p[2], c) for p, c in ((p1, '#E8584F'), (p2, '#E8584F'))]
        garland(p0, p1, .5, 13, .32); garland(p1, p2, .5, 11, .32, 2); garland(p2, (*v.at(1.03, .33), 4.4), .55, 13, .32, 4)
        x, y = v.at(.245, .43); buffet(x, y, 3.2, 6); x, y = v.at(.335, .455); gift(x, y, 0, .75, '#9A6BD0', '#F7C23C', 20); gift(x + .75, y - .3, 0, .55, '#E8584F', '#FFF3DA', -12); x, y = v.at(.158, .45); gift(x, y, 0, .62, '#3E8FD8', '#FFF3DA', 12); balloons(x - .6, y, 0, ('#E8584F', '#F7C23C', '#3E8FD8', '#54AE5E'), 1.0, 2.5)
        for u, q, s in ((-.0, .60, 1.2), (.56, .40, .8), (.995, .56, .9), (.67, .47, .7), (.015, 1.03, 1.0), (.995, 1.05, 1.0)): bush(*v.at(u, q), s, r)
    else:
        p0, p1, p2 = (*v.at(-.03, .315), 6.0), (*v.at(.5, .245), 7.6), (*v.at(1.03, .315), 6.0); garland(p0, p1, 1.1, 13, .62); garland(p1, p2, 1.1, 13, .62, 3); pole(p1[0], p1[1], p1[2])
        x, y = v.at(.93, .37); gift(x, y, 0, .9, '#9A6BD0', '#F7C23C', 20); gift(x - .9, y - .4, 0, .65, '#E8584F', '#FFF3DA', -12); balloons(x + .3, y + .6, 0, ('#E8584F', '#F7C23C', '#3E8FD8'), 1.2, 2.5)
        for u, q, s in ((-.0, .40, 1.1), (1.0, .43, 1.1), (-.02, .73, 1.0), (1.02, .70, 1.0), (.03, 1.02, 1.1), (.97, 1.03, 1.1)): bush(*v.at(u, q), s, r)
    # küçük çiçekler: kenarlarda çok, ortada az
    for i in range(210):
        u, q = r.uniform(-.02, 1.02), .27 + .76 * r.random() ** .8; e = abs(u - .5) * 2
        if r.random() > .18 + .82 * e ** 2: continue
        x, y = v.at(u, q)
        if math.hypot(x - fx, y - fy) < R_ + .7 or near(x, y, 1.25): continue
        flowers(x, y, r, .9)
    m1 = M('#79B34A', .95)
    for i in range(420):
        x, y = v.at(r.uniform(-.02, 1.02), .28 + .75 * r.random() ** .7)
        if math.hypot(x - fx, y - fy) < R_ + .4 or near(x, y, .95): continue
        for k in (-1, 0, 1): line([(x + k * .035, y, 0), (x + k * .06, y, .08), (x + k * .11, y, .15)], [.02, .016, .003], m1, 1)
    # güneş solda önde; gökyüzü açık mavi
    sky((.30, .60, .98), (.92, .95, .96), 1.0); sun(R(50, 0, -34), 3.1, .05, (1, .94, .82)); sun(R(-62, 0, 24), .5, .5, (1, .93, .82))
    for gr in GLOW.values(): [setattr(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value', p) for m, p in gr]
    return v
def v_(a, b, W): return a if W else b
if __name__ == '__main__':
    out, kind, w, n = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); part, of = (int(x) for x in (sys.argv[5] if len(sys.argv) > 5 else '0/1').split('/')); f = f'{out}/{kind}.{part}.png'; os.makedirs(out, exist_ok=True)
    if os.path.exists(f): sys.exit()
    t0 = time.time(); s = kit.reset(64, 64, n, False); s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .04; v = world(kind); v.camera(w); print('kuruldu', round(time.time() - t0), flush=True)
    r = s.render; r.use_border = r.use_crop_to_border = of > 1; H = r.resolution_y; r.border_min_x, r.border_max_x = 0, 1; r.border_max_y, r.border_min_y = 1 - round(H * part / of) / H, 1 - round(H * (part + 1) / of) / H
    r.filepath = os.path.abspath(f); bpy.ops.render.render(write_still=True); print('bitti', round(time.time() - t0))
