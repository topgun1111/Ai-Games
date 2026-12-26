"""Crane Master'ın gerçek zamanlı modelleri (bpy 5.x). Hepsi özgün ve koddan; yerleri ve malzemeleri games/crane/scene.json.
Oyuncakların boyu yaklaşık 1 birimdir, tabanı z=0; oyun SIZE ile büyütür. 'body' malzemesi oyunda boyanır."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'clock'))
from town import *
import fast, kit
GAME = os.path.join(HERE, '..', '..', '..', 'games', 'crane'); S = json.load(open(GAME + '/scene.json')); PAINT = S['paint']
_t = {}; TINT = {'body': None}
def T(n):
    """scene.json malzemesi; boyanan malzeme o anki renkle ayrı kopya olur (adı 'body' ile başlar)."""
    c, rough, metal, coat = S['mats'][n]; col = TINT['body'] if n == 'body' and TINT['body'] else c; k = (n, col)
    if k not in _t or _t[k].name not in bpy.data.materials: m = mat(n, lin(col), rough, metal, coat, emit=lin(c) if n == 'lamp' else None, emit_strength=.6 if n == 'lamp' else 0); m['n'] = n; _t[k] = m
    return _t[k]
def fresh(): _t.clear()
def B(loc, size, m, rot=(0, 0, 0), b=.04): return box(loc, size, T(m), rot, b)
def C(loc, r, h, m, rot=(0, 0, 0), b=.02, seg=28, r2=None): return cyl(loc, r, h, T(m), rot, b, r2, seg)
def O(loc, r, m, s=(1, 1, 1), seg=24): return ball(loc, r, T(m), s, (0, 0, 0), seg)
def TR(loc, r, t, m, rot=(0, 0, 0), n=28):
    A = np.array([[((r + t * math.cos(b)) * math.cos(a), (r + t * math.cos(b)) * math.sin(a), t * math.sin(b)) for b in np.linspace(0, 2 * pi, 9)] for a in np.linspace(0, 2 * pi, n, endpoint=False)])
    o = kit.grid('t', A, T(m), close_u=True); o.location, o.rotation_euler = loc, R(*rot); return o
def bar(p, q, r, m, seg=8):
    p, q = Vector(p), Vector(q); d = q - p; o = fast.cyl(tuple((p + q) / 2), r, d.length, T(m), tuple(d.to_track_quat('Z', 'Y').to_euler()), 0, seg); return o
def P(pts, d, m, axis='y', loc=(0, 0, 0), b=.03): return prism(pts, d, T(m), axis, loc, b)
def rounded(pts, r=.08, n=4):
    """Köşeleri yuvarlatılmış çokgen."""
    out = []; k = len(pts)
    for i in range(k):
        a, b, c = Vector(pts[i - 1]), Vector(pts[i]), Vector(pts[(i + 1) % k]); u, v = (a - b), (c - b); q = min(r, u.length * .45, v.length * .45); s, e = b + u.normalized() * q, b + v.normalized() * q
        for t in np.linspace(0, 1, n + 1): out.append(tuple((1 - t) ** 2 * s + 2 * t * (1 - t) * b + t * t * e))
    return out

# ---- oyuncaklar ----------------------------------------------------------
def ball_(): fast.ball((0, 0, .5), .5, T('body'), seg=48)
def box_():
    B((0, 0, .39), (.9, .9, .78), 'body', b=.035); B((0, 0, .86), (.98, .98, .2), 'body', b=.05)
    for s in (-1, 1): B((s * .452, 0, .52), (.02, .3, .1), 'dark', b=.008)
    B((0, -.455, .52), (.3, .02, .1), 'dark', b=.008)
def wheel_at(x, y, r, w=.16, hub='white'):
    s = -1 if y < 0 else 1; C((x, y, r), r, w, 'rubber', (90, 0, 0), .03, 24); C((x, y + s * w * .42, r), r * .56, w * .3, hub, (90, 0, 0), .015, 20); C((x, y + s * w * .56, r), r * .2, w * .16, 'metal', (90, 0, 0), .008, 12)
def car_():
    low = rounded([(-.6, .16), (.6, .16), (.62, .36), (.55, .46), (-.52, .5), (-.62, .42)], .07); P(low, .62, 'body', b=.05)
    top = rounded([(-.36, .44), (.36, .44), (.22, .76), (-.2, .78)], .09); P(top, .5, 'body', b=.05)
    g = rounded([(-.29, .5), (-.03, .5), (-.03, .71), (-.17, .71)], .03, 3); h = rounded([(.03, .5), (.28, .5), (.18, .71), (.03, .71)], .03, 3)
    for s in (-1, 1): P(g, .02, 'glass', loc=(0, s * .25, 0), b=.006); P(h, .02, 'glass', loc=(0, s * .25, 0), b=.006)
    B((-.305, 0, .605), (.02, .38, .2), 'glass', (0, 24, 0), .008); B((.312, 0, .6), (.02, .38, .2), 'glass', (0, -24, 0), .008)
    for x in (-.36, .36):
        for y in (-.3, .3): wheel_at(x, y, .165)
    for y in (-.2, .2): O((-.605, y, .35), .07, 'lamp', (.5, 1, 1), 14); B((.61, y, .36), (.03, .1, .07), 'red', b=.01)
    for x in (-.62, .62): B((x, 0, .2), (.06, .6, .07), 'white', b=.025)
def truck_():
    B((.02, 0, .24), (1.18, .4, .1), 'dark', b=.02)
    P(rounded([(-.6, .26), (-.22, .26), (-.22, .82), (-.48, .82), (-.6, .56)], .05), .6, 'body', b=.04)
    P(rounded([(-.545, .56), (-.3, .56), (-.3, .75), (-.46, .75)], .025, 3), .61, 'glass', b=.004); B((-.545, 0, .68), (.02, .44, .19), 'glass', (0, 25, 0), .008)
    with G(.22, 0, .34, 0, 1, ry=-7):
        P([(-.36, .0), (.36, .0), (.44, .4), (-.4, .4)], .62, 'body', b=.03); P([(-.31, .385), (.38, .385), (.38, .41), (-.31, .41)], .5, 'dark', b=.002)
        for x in (-.18, .04, .26): [P([(-.025, .03), (.025, .03), (.03, .37), (-.03, .37)], .02, 'white', loc=(x, s * .315, 0), b=.005) for s in (-1, 1)]
    for x in (-.38, .12, .42):
        for y in (-.27, .27): wheel_at(x, y, .16)
    for y in (-.19, .19): O((-.605, y, .4), .055, 'lamp', (.5, 1, 1), 12)
    B((-.61, 0, .28), (.05, .58, .07), 'white', b=.02)
def robot_():
    for s in (-1, 1): B((s * .15, 0, .1), (.2, .3, .16), 'dark', b=.05); C((s * .15, 0, .24), .055, .14, 'metal', b=.005, seg=14); bar((s * .3, 0, .62), (s * .44, -.03, .44), .05, 'metal', 12); O((s * .3, 0, .63), .085, 'body', seg=16); TR((s * .46, -.05, .38), .065, .03, 'dark', (90, 0, 0), 16)
    B((0, 0, .48), (.56, .4, .42), 'body', b=.07); B((0, -.2, .5), (.36, .03, .24), 'white', b=.02)
    for x, m in ((-.1, 'red'), (0, 'gold'), (.1, 'glass')): C((x, -.225, .54), .032, .03, m, (90, 0, 0), .006, 14)
    B((0, -.22, .44), (.24, .02, .04), 'dark', b=.006); C((0, 0, .72), .08, .08, 'metal', b=.005, seg=14)
    B((0, 0, .9), (.5, .38, .3), 'body', b=.08)
    for s in (-1, 1): C((s * .115, -.19, .92), .085, .04, 'white', (90, 0, 0), .01, 20); C((s * .105, -.215, .915), .042, .03, 'dark', (90, 0, 0), .006, 14); C((s * .27, 0, .9), .07, .06, 'metal', (0, 90, 0), .01, 14)
    B((0, -.195, .8), (.2, .02, .035), 'dark', b=.008); bar((0, 0, 1.04), (0, 0, 1.14), .014, 'metal'); O((0, 0, 1.17), .045, 'gold', seg=14)
def star_():
    """Şişkin yıldız: iki ucunun üstünde durur."""
    n = 5; Ro, Ri, D = .58, .30, .21; ring = []
    for i in range(2 * n): a = pi / 2 + i * pi / n; r = Ro if i % 2 == 0 else Ri; ring.append((r * math.cos(a), r * math.sin(a)))
    ol = np.array(rounded(ring, .1, 6)); m = len(ol); v = [(0, -D, 0)]; f = []; lv = [(.25, .985), (.5, .93), (.72, .8), (.88, .58), (.97, .3), (1, 0)]
    for side in (-1, 1):
        for k, d in lv[:-1] if side == 1 else lv: v += [(x * k, side * D * d, z * k) for x, z in ol]
    L = len(lv); at = lambda s, j, i: 1 + (j * m if s < 0 else (L * m + j * m)) + i % m; far = len(v); v.append((0, D, 0))
    for i in range(m):
        f.append((0, at(-1, 0, i), at(-1, 0, i + 1))); f.append((far, at(1, 0, i + 1), at(1, 0, i)))
        for j in range(L - 1): f.append((at(-1, j, i), at(-1, j + 1, i), at(-1, j + 1, i + 1), at(-1, j, i + 1)))
        for j in range(L - 2): f.append((at(1, j, i), at(1, j, i + 1), at(1, j + 1, i + 1), at(1, j + 1, i)))
        f.append((at(1, L - 2, i), at(1, L - 2, i + 1), at(-1, L - 1, i + 1), at(-1, L - 1, i)))
    me = bpy.data.meshes.new('star'); me.from_pydata(v, [], f); me.materials.append(T('body')); me.polygons.foreach_set('use_smooth', [True] * len(f)); o = bpy.data.objects.new('star', me); bpy.context.scene.collection.objects.link(o)
    import bmesh; b = bmesh.new(); b.from_mesh(me); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); o.location = (0, 0, .47); o.rotation_euler = R(-6, 0, 0); return o
TOYS = {'ball': ball_, 'box': box_, 'car': car_, 'truck': truck_, 'robot': robot_, 'star': star_}

# ---- araçlar: önleri sola (-x) bakar; yük yeri 'spots' ------------------------
def rim(x0, x1, w, z, h, m, t=.09):
    """Alçak kasa kenarı."""
    for s in (-1, 1): B(((x0 + x1) / 2, s * (w / 2 - t / 2), z + h / 2), (x1 - x0, t, h), m, b=.03)
    for x in (x0 + t / 2, x1 - t / 2): B((x, 0, z + h / 2), (t, w - t * 2, h), m, b=.03)
def lorry():
    B((.1, 0, .56), (4.5, .9, .2), 'dark', b=.04); W = 1.8
    P(rounded([(-2.3, .5), (-.98, .5), (-.98, 1.98), (-1.95, 1.98), (-2.3, 1.2)], .16, 5), 1.62, 'body', b=.09)
    P(rounded([(-2.0, 1.2), (-1.2, 1.2), (-1.2, 1.76), (-1.84, 1.76)], .08, 4), 1.66, 'glass', b=.01); B((-2.135, 0, 1.52), (.05, 1.26, .62), 'glass', (0, 24, 0), .02)
    B((-2.33, 0, .84), (.06, 1.0, .3), 'white', b=.03); [B((-2.37, 0, .76 + i * .08), (.03, .88, .03), 'dark', b=.008) for i in range(3)]
    B((-2.32, 0, .52), (.2, 1.7, .2), 'white', b=.06)
    for y in (-.64, .64): C((-2.34, y, .86), .13, .08, 'lamp', (0, 90, 0), .03, 18); O((-1.55, y * .6, 2.02), .07, 'lamp', seg=12); B((-1.98, y * 1.44, 1.4), (.1, .08, .26), 'dark', b=.03)
    bar((-.84, .6, .6), (-.84, .6, 2.2), .07, 'metal', 14); B((.72, 0, .77), (3.1, W, .14), 'body', b=.03); B((.72, 0, .85), (2.94, W - .16, .04), 'wood', b=.01); rim(-.83, 2.27, W, .82, .26, 'body')
    for x in (-.1, .7, 1.5): [B((x, s * (W / 2 + .005), .95), (.07, .03, .24), 'white', b=.01) for s in (-1, 1)]
    for y in (-.62, .62): B((2.29, y, .68), (.04, .22, .12), 'red', b=.015)
    for x in (-1.62, 1.42): [P([(-.56, .0), (-.44, .2), (.44, .2), (.56, .0), (.47, .0), (.36, .1), (-.36, .1), (-.47, 0)], .2, 'dark', loc=(x, s * .8, .62), b=.02) for s in (-1, 1)]
def tyre():
    C((0, 0, 0), .42, .3, 'rubber', (90, 0, 0), .07, 36); C((0, -.13, 0), .25, .08, 'white', (90, 0, 0), .02, 28); C((0, -.17, 0), .09, .05, 'metal', (90, 0, 0), .015, 14); [O((.16 * math.cos(a), -.17, .16 * math.sin(a)), .028, 'metal', seg=8) for a in np.linspace(0, 2 * pi, 6)[:-1]]
def train():
    # lokomotif
    B((-1.5, 0, .5), (2.1, .9, .22), 'dark', b=.04); C((-1.72, 0, 1.06), .52, 1.36, 'body', (0, 90, 0), .05, 40); C((-2.44, 0, 1.06), .55, .14, 'white', (0, 90, 0), .03, 40); C((-2.52, 0, 1.06), .3, .06, 'gold', (0, 90, 0), .02, 28); C((-2.56, 0, 1.38), .15, .12, 'gold', (0, 90, 0), .03, 20); C((-2.63, 0, 1.38), .11, .04, 'lamp', (0, 90, 0), .01, 18)
    for x in (-2.0, -1.4): TR((x, 0, 1.06), .525, .03, 'gold', (0, 90, 0), 36)
    lathe([(0, 0), (.14, 0), (.14, .34), (.24, .52), (.24, .62), (.16, .62), (.12, .4), (0, .4)], T('dark'), loc=(-2.12, 0, 1.52), seg=28); TR((-2.12, 0, 2.13), .21, .035, 'gold', n=24); lathe([(0, .3), (.1, .28), (.18, .16), (.2, 0), (0, 0)], T('gold'), loc=(-1.52, 0, 1.54), seg=28)
    B((-.78, 0, 1.0), (.92, 1.36, .9), 'body', b=.05); [B((-.78 + sx * .4, sy * .62, 1.68), (.1, .1, .62), 'body', b=.02) for sx in (-1, 1) for sy in (-1, 1)]; B((-.78, 0, 1.62), (.72, 1.2, .4), 'glass', b=.02); B((-.78, 0, 2.04), (1.16, 1.62, .12), 'white', b=.05)
    B((-.78, -.69, 1.0), (.6, .03, .5), 'white', b=.012); P([(-.42, 0), (.0, 0), (.0, .42), (-.12, .42)], 1.1, 'red', loc=(-2.5, 0, .2), b=.03)
    for s in (-1, 1): bar((-2.2, s * .62, .44), (-.75, s * .62, .44), .04, 'metal', 10); C((-2.28, s * .5, .62), .15, .5, 'dark', (0, 90, 0), .03, 18)
    # vagon
    bar((-.35, 0, .5), (-.02, 0, .5), .07, 'metal', 12); W = 1.8; B((1.25, 0, .6), (2.66, .9, .18), 'dark', b=.03); B((1.25, 0, .77), (2.8, W, .14), 'body', b=.03); B((1.25, 0, .85), (2.66, W - .16, .04), 'wood', b=.01); rim(-.15, 2.65, W, .82, .26, 'body')
    for x in (.35, 1.25, 2.15): [B((x, s * (W / 2 + .005), .95), (.07, .03, .24), 'white', b=.01) for s in (-1, 1)]
def twheel():
    TR((0, 0, 0), .33, .05, 'metal', (90, 0, 0), 32); C((0, 0, 0), .32, .1, 'red', (90, 0, 0), .02, 32); C((0, -.06, 0), .1, .08, 'gold', (90, 0, 0), .02, 16); [bar((.1 * math.cos(a), -.06, .1 * math.sin(a)), (.29 * math.cos(a), -.06, .29 * math.sin(a)), .03, 'white', 6) for a in np.linspace(0, 2 * pi, 7)[:-1]]
def hull_ring(z, wide, x0, x1, bow):
    """Gövdenin yatay kesiti: pruva sağda (+x)."""
    out = []; n = 14
    for t in np.linspace(0, 1, n): a = t * pi / 2; out.append((x1 - bow + bow * math.sin(a), -wide * math.cos(a) ** .8))
    out += [(x, -y) for x, y in out[::-1][1:]]
    r = .5; out += [(x0 + r - r * math.sin(a), wide - r + r * math.cos(a)) for a in np.linspace(0, pi / 2, 5)] + [(x0 + r - r * math.cos(a), -wide + r - r * math.sin(a)) for a in np.linspace(0, pi / 2, 5)]
    return [(x, y, z) for x, y in out]
def loft(rings, m, cap=True, smooth=.6):
    import bmesh; bm = bmesh.new(); V = [[bm.verts.new(p) for p in r] for r in rings]; n = len(rings[0])
    for a, b in zip(V, V[1:]):
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
    if cap: bm.faces.new(V[0]); bm.faces.new(V[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return fast._obj('h', bm, T(m), angle=smooth)
DECK = 1.62
def ship():
    """z=0 su çizgisi; pruva sağda. Güverte 1.62."""
    sheer = lambda ring, k: [(x, y, z + k * max(0, (x + .5) / 4.6) ** 2.4) for x, y, z in ring]
    loft([hull_ring(-.7, 1.1, -3.7, 3.2, 2.0), hull_ring(.16, 1.42, -4.05, 3.9, 2.4)], 'dark'); loft([hull_ring(.16, 1.43, -4.06, 3.92, 2.4), hull_ring(.34, 1.47, -4.1, 3.98, 2.4)], 'white')
    loft([sheer(hull_ring(.34, 1.47, -4.1, 3.98, 2.4), 0), sheer(hull_ring(1.1, 1.6, -4.2, 4.25, 2.5), .35), sheer(hull_ring(1.86, 1.68, -4.25, 4.5, 2.6), .8), sheer(hull_ring(1.86, 1.58, -4.13, 4.36, 2.55), .8), sheer(hull_ring(DECK - .04, 1.55, -4.1, 4.3, 2.55), 0)], 'body', cap=False)
    loft([hull_ring(DECK - .06, 1.6, -4.15, 4.0, 2.5), hull_ring(DECK, 1.6, -4.15, 4.0, 2.5)], 'wood'); rail = sheer(hull_ring(1.88, 1.63, -4.19, 4.43, 2.58), .8); line([Vector(p) for p in rail] + [Vector(rail[0])], .055, T('white'), 3)
    # köşk (kıçta, solda)
    B((-2.9, 0, DECK + .55), (1.8, 2.3, 1.1), 'white', b=.07); B((-2.9, 0, DECK + 1.13), (2.0, 2.5, .1), 'navy', b=.03); B((-2.8, 0, DECK + 1.62), (1.4, 1.9, .9), 'white', b=.07); B((-2.8, 0, DECK + 2.12), (1.72, 2.2, .12), 'body', b=.05)
    for x in (-3.35, -2.9, -2.45): C((x, -1.16, DECK + .62), .17, .05, 'gold', (90, 0, 0), .015, 24); C((x, -1.18, DECK + .62), .12, .04, 'glass', (90, 0, 0), .01, 20)
    B((-2.8, -.955, DECK + 1.72), (1.14, .04, .46), 'glass', b=.02); B((-2.095, 0, DECK + 1.72), (.04, 1.6, .46), 'glass', b=.02); B((-1.99, .3, DECK + .5), (.04, .5, .84), 'wood', b=.02)
    [B((x, -.98, DECK + 1.72), (.06, .04, .5), 'white', b=.01) for x in (-3.02, -2.58)]
    C((-3.5, 0, DECK + 2.6), .33, 1.0, 'body', (0, -6, 0), .04, 32); C((-3.515, 0, DECK + 2.78), .345, .24, 'white', (0, -6, 0), .02, 32); C((-3.55, 0, DECK + 3.12), .35, .1, 'dark', (0, -6, 0), .02, 32)
    bar((-2.35, 0, DECK + 2.1), (-2.35, 0, DECK + 4.0), .055, 'white', 12); bar((-2.35, -.6, DECK + 3.3), (-2.35, .6, DECK + 3.3), .035, 'white', 8); O((-2.35, 0, DECK + 4.05), .09, 'gold', seg=14); bar((3.75, 0, DECK + .5), (3.95, 0, DECK + 2.3), .045, 'white', 10); O((3.96, 0, DECK + 2.35), .07, 'gold', seg=12)
    for x, y in ((-1.1, -1.66), (2.4, -1.5)): TR((x, y - .03, 1.42), .22, .075, 'white', (90, 0, 0 if x < 0 else 14), 28); [TR((x, y - .03, 1.42), .22, .078, 'red', (90, 0, 0), 28)] if 0 else None
    C((3.2, 0, DECK + .12), .16, .3, 'dark', b=.03, seg=18); C((3.55, .0, DECK + .3), .1, .5, 'gold', (90, 0, 0), .02, 16)
def bunting():
    """Gemi yola çıkarken açılan flamalar: direkten direğe."""
    pts = [Vector((-3.55, 0, DECK + 3.2)), Vector((-2.35, 0, DECK + 4.0)), Vector((3.95, 0, DECK + 2.3))]; r = 0
    for a, b, n in ((pts[0], pts[1], 3), (pts[1], pts[2], 13)):
        q = [a.lerp(b, t) - Vector((0, 0, .5 * (b - a).length / 6 * 4 * t * (1 - t))) for t in np.linspace(0, 1, n * 2 + 1)]; line(q, .018, T('white'), 2)
        for i in range(n): c = q[i * 2 + 1]; d = (q[i * 2 + 2] - q[i * 2]).normalized() * .17; P([(-d.x, -d.z), (d.x, d.z), (0, -.42)], .02, ('red', 'gold', 'navy', 'white')[r % 4], loc=tuple(c), b=.003); r += 1

# ---- vinç -------------------------------------------------------------------
def lattice(L, w, n, r, axis='z', tri=False):
    """Kafes kiriş parçası, boyu L. tri: üçgen kesit (kol)."""
    c = [(-w / 2, -w / 2), (w / 2, -w / 2), (w / 2, w / 2), (-w / 2, w / 2)] if not tri else [(-w / 2, 0), (w / 2, 0), (0, w * 1.05)]
    f = (lambda u, v, t: (u, v, t)) if axis == 'z' else (lambda u, v, t: (t, u, v))
    for u, v in c: bar(f(u, v, 0), f(u, v, L), r, 'crane', 8)
    k = len(c); h = L / n
    for i in range(k):
        a, b = c[i], c[(i + 1) % k]
        for j in range(n): p, q = (a, b) if j % 2 == 0 else (b, a); bar(f(*p, j * h), f(*q, (j + 1) * h), r * .62, 'crane', 6)
        for j in range(n): bar(f(*a, j * h), f(*b, j * h), r * .62, 'crane', 6)
def mast(): lattice(1.5, 1.05, 2, .085)
def base(): C((0, 0, .22), 1.5, .44, 'stone', b=.08, seg=40); B((0, 0, .5), (1.7, 1.7, .22), 'crane', b=.05); [C((x, y, .64), .1, .12, 'metal', b=.02, seg=10) for x in (-.66, .66) for y in (-.66, .66)]; TR((0, 0, .3), 1.505, .05, 'dark', n=48)
def jib(): lattice(2.0, .8, 4, .07, 'x', True)
def tip(): bar((0, -.4, 0), (.7, 0, .3), .06, 'crane'); bar((0, .4, 0), (.7, 0, .3), .06, 'crane'); bar((0, 0, .84), (.7, 0, .3), .06, 'crane'); O((.74, 0, .3), .13, 'red', seg=16)
def cab():
    """Dönen baş: tabla, kabin, karşı ağırlık, tepe direği. Kol +x yönünde z=.35'ten başlar."""
    C((0, 0, .1), .78, .3, 'dark', b=.05, seg=36); B((.1, 0, .32), (1.9, 1.3, .16), 'crane', b=.04)
    # kabin: önü +x, ağır yuvarlak cam
    P(rounded([(.1, -1.0), (1.1, -1.0), (1.34, -.55), (1.34, .28), (.1, .28)], .1, 4), 1.02, 'crane', loc=(0, -1.12, 0), b=.05); P(rounded([(.36, -.5), (1.4, -.5), (1.4, .1), (.36, .1)], .06, 3), .84, 'glass', loc=(0, -1.12, 0), b=.02); P(rounded([(.36, -.5), (1.2, -.5), (1.2, .1), (.36, .1)], .06, 3), 1.05, 'glass', loc=(0, -1.12, 0), b=.01); B((.7, -1.12, .34), (1.36, 1.16, .1), 'white', b=.04); [B((.78, -1.12 + s * .53, -.2), (.05, .03, .62), 'crane', b=.01) for s in (-1, 1)]
    # karşı kol ve beton ağırlık
    for s in (-1, 1): bar((0, s * .38, .4), (-3.3, s * .38, .4), .08, 'crane'); [bar((-i * .8 - .1, s * .38, .4), (-i * .8 - .9, -s * .38, .4), .045, 'crane', 6) for i in range(4)]
    B((-2.75, 0, .1), (.95, 1.15, 1.0), 'stone', b=.07); [B((-2.75 + x, -.585, .1), (.16, .02, .8), 'dark', (0, 24, 0), .004) for x in (-.26, .02, .3)]
    for y in (-.38, .38): bar((-.35, y, .4), (0, 0, 2.7), .075, 'crane'); bar((.35, y, .4), (0, 0, 2.7), .075, 'crane')
    O((0, 0, 2.76), .14, 'red', seg=18); bar((0, 0, 2.66), (-3.1, 0, .5), .028, 'dark', 6)
def trolley():
    B((0, 0, -.1), (.8, .98, .16), 'red', b=.04); [C((x, y, .03), .12, .08, 'dark', (90, 0, 0), .02, 18) for x in (-.26, .26) for y in (-.5, .5)]; [C((x, 0, -.24), .14, .1, 'metal', (90, 0, 0), .02, 20) for x in (-.16, .16)]
def magnet():
    """Kanca bloğu ve yuvarlak mıknatıs; z=0 mıknatısın alt yüzü."""
    C((0, 0, .06), .62, .12, 'metal', b=.03, seg=48); C((0, 0, .2), .64, .2, 'red', b=.05, seg=48); C((0, 0, .33), .3, .1, 'dark', b=.03, seg=28); [bar((.42 * math.cos(a), .42 * math.sin(a), .3), (0, 0, .82), .025, 'metal', 6) for a in (.5, 2.6, 4.7)]; TR((0, 0, .85), .085, .035, 'metal', (90, 0, 0), 18)
    line([(0, 0, 1.22), (0, 0, 1.1), (.11, 0, 1.0), (.1, 0, .86), (0, 0, .8), (-.1, 0, .86), (-.09, 0, .93)], [.05, .055, .06, .06, .055, .05, .02], T('metal'), 4)
    B((0, 0, 1.42), (.46, .3, .42), 'crane', b=.07); [C((0, s * .16, 1.42), .15, .04, 'dark', (90, 0, 0), .01, 22) for s in (-1, 1)]
def rope(): C((0, 0, .5), .5, 1, 'dark', b=0, seg=10)
def gull(): O((0, 0, 0), .16, 'white', (1.9, .8, .75), 18); O((-.3, 0, .06), .1, 'white', seg=14); P([(-.5, .03), (-.37, .0), (-.37, .08)], .05, 'gold', b=.008); P([(.25, 0), (.5, .03), (.48, -.05), (.25, -.05)], .16, 'white', b=.01); [O((-.35, s * .075, .09), .018, 'dark', seg=8) for s in (-1, 1)]
def wing():
    """Martının kanadı: kökü (0,0,0), ucu +y."""
    P([(-.14, 0), (.16, 0), (.2, .45), (.26, .85), (.12, .62), (-.12, .4)], .03, 'white', 'z', b=.008); P([(.2, .5), (.27, .87), (.13, .64)], .034, 'dark', 'z', b=.004)
MODELS = {**TOYS, 'lorry': lorry, 'tyre': tyre, 'train': train, 'twheel': twheel, 'ship': ship, 'bunting': bunting, 'mast': mast, 'base': base, 'jib': jib, 'tip': tip, 'cab': cab, 'trolley': trolley, 'magnet': magnet, 'rope': rope, 'gull': gull, 'wing': wing}
