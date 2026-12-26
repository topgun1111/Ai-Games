"""Body Detective oyuncaklarının parçaları (bpy 5.x): python toys.py CIKTI [ölçek örnek] [ad,ad]
Kamera tam önden, paralel bakar; birim: başın yarıçapı. Her parça kendi takılma noktası (0,0) olacak biçimde durur:
kol, el, bacak ve ayak aşağı doğru uzanır, kulak sağa, saç başın merkezine göredir. Ortak takım: ../words/wk.py, ../clock/town.py"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'clock'))
from town import *
import town, bmesh, time
KIDS = {  # ten, koyu ten (kulak içi, dudak kenarı), saç, tişört, yaka, şort
    'max': ('#F7C59B', '#E59A70', '#8A4A22', '#E8503F', '#FFF3DA', '#2C6FC0'),
    'lily': ('#FBD3B0', '#EDA583', '#F5C243', '#8E5BD0', '#FFE08A', '#F06A9A'),
    'sam': ('#C98A58', '#A5653A', '#2B2325', '#2FA36B', '#FFE08A', '#F29A2E'),
    'zoe': ('#8F5A38', '#6E3F25', '#3A2420', '#F7B32B', '#FFFFFF', '#1F9A94')}
def vinyl(c, rough=.4, coat=.25):
    k = ('v', c, rough, coat)
    if k not in town._w: town._w[k] = mat('v', lin(c), rough, 0, coat, sss=.12, sss_color=(.5, .2, .12))
    return town._w[k]
def fuse(objs, m, voxel=.022, smooth=10):
    """Parçaları tek, yumuşak bir gövdede birleştirir."""
    dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new()
    for o in objs:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.transform(o.matrix_world); bm.from_mesh(me); e.to_mesh_clear()
    me = bpy.data.meshes.new('f'); bm.to_mesh(me); bm.free()
    for o in objs: bpy.data.objects.remove(o)
    o = bpy.data.objects.new('f', me); bpy.context.collection.objects.link(o); me.materials.append(m)
    r = o.modifiers.new('r', 'REMESH'); r.mode, r.voxel_size, r.use_smooth_shade = 'VOXEL', voxel, True
    s = o.modifiers.new('s', 'SMOOTH'); s.factor, s.iterations = .5, smooth
    return o
def pill(pts, r, c='#FFFFFF'):
    """Uçları yuvarlak, yarıçapı değişen boru."""
    o = [line(pts, r, c, 8)]; r = r if isinstance(r, (list, tuple)) else [r] * len(pts); return o + [ball(pts[0], r[0], c), ball(pts[-1], r[-1], c)]
def soft(P, n=40):
    """Profilin köşelerini yuvarlar (Catmull-Rom)."""
    P = np.array([P[0], *P, P[-1]]); o = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for f in np.linspace(0, 1, n // (len(P) - 3) + 2, endpoint=False): o.append(tuple(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)))
    return o + [tuple(P[-1])]
def ap(): bpy.context.view_layer.update()

def head_(k):
    s, d, *_ = KIDS[k]; a = [ball((0, 0, 0), 1, s, (1, .92, .95), seg=96), ball((0, -.1, -.3), .84, s, (1.06, .92, .8), seg=64), cyl((0, .1, -1.0), .33, .5, s, b=.02)]; ap(); fuse(a, vinyl(s), .03, 14)
def ear(k):
    s, d, *_ = KIDS[k]; a = [ball((.2, 0, .02), .3, s, (.86, .5, 1.2)), ball((.13, 0, -.24), .14, s, (.9, .7, 1)), ball((.02, .04, 0), .11, s, (1, .8, 1.3))]; ap(); fuse(a, vinyl(s), .014, 6)
    ball((.22, -.12, .04), .19, vinyl(d), (.78, .3, 1.15)); line([(.1, -.17, .2), (.25, -.2, .27), (.36, -.18, .1), (.3, -.2, -.1), (.2, -.19, -.16)], [.02, .045, .05, .045, .02], vinyl(s)); line([(.12, -.17, .1), (.2, -.2, .05), (.17, -.19, -.08)], [.03, .045, .03], vinyl(s))
def nose(k):
    s, d, *_ = KIDS[k]; a = [ball((0, 0, 0), .19, s, (1, .95, .92)), ball((-.14, .03, -.05), .1, s), ball((.14, .03, -.05), .1, s), ball((0, .06, .14), .12, s, (.8, .8, 1.2))]; ap(); fuse(a, vinyl(s, .34, .4), .012, 8)
    for q in (-1, 1): ball((q * .085, -.1, -.125), .042, M('#5A2A1C', .7), (1.2, .7, .75))
def hand(k):
    s, *_ = KIDS[k]; a = [ball((0, 0, -.27), .235, s, (1, .55, 1.0)), *pill([(0, 0, .02), (0, 0, -.1), (0, 0, -.22)], [.135, .14, .15], s)]
    for x, L, t in ((-.165, .2, -9), (-.055, .27, -3), (.06, .28, 4), (.17, .23, 11)):
        q = math.radians(t); p = (x, 0, -.42); a += pill([p, (x + math.sin(q) * L / 2, -.01, -.42 - L / 2), (x + math.sin(q) * L, -.03, -.42 - L)], [.07, .072, .066], s)
    a += pill([(-.14, -.03, -.2), (-.26, -.06, -.3), (-.34, -.08, -.42)], [.09, .082, .072], s); ap(); fuse(a, vinyl(s), .013, 5)
def foot(k):
    """Ayak yarı bize, yarı yana bakar; beş parmağı ve tırnakları görünür."""
    s, d, *_ = KIDS[k]
    with G(0, 0, -.12, -52, 1.06, rx=24):   # önce yana döner, sonra üstü bize eğilir
        a = [*pill([(0, .0, .12), (0, 0, -.02), (.02, 0, -.1)], [.15, .15, .165], s), ball((-.05, 0, -.17), .17, s, (1, .95, .85)), *pill([(.02, 0, -.14), (.24, 0, -.18), (.4, .0, -.21)], [.17, .165, .13], s), ball((.42, 0, -.22), .17, s, (.9, 1.45, .62))]
        T_ = ((.66, -.2, .105), (.68, -.03, .078), (.655, .1, .07), (.615, .205, .062), (.56, .29, .055))
        for x, y, r in T_: a += pill([(x - .2, y * .85, -.2), (x - .08, y, -.2), (x, y, -.22)], [r * .9, r * .95, r], s)
    ap(); fuse(a, vinyl(s), .011, 3)
    with G(0, 0, -.12, -52, 1.06, rx=24):
        for x, y, r in T_: ball((x + r * .5, y, -.22 + r * .62), r * .55, vinyl(d, .2, .8), (.9, .95, .5), (0, 38, 0), 24)
def arm(k):
    s, d, h, sh, co, _ = KIDS[k]; a = pill([(0, 0, -.05), (0, 0, -.5), (0, 0, -1.0)], [.2, .172, .135], s); ap(); fuse(a, vinyl(s), .018, 6)
    a = [ball((0, 0, 0), .26, sh), line([(0, 0, 0), (0, 0, -.2), (0, 0, -.4)], [.26, .262, .27], sh, 10)]; ap(); fuse(a, vinyl(sh, .6, 0), .016, 5); torus((0, 0, -.41), .235, .04, vinyl(co, .6, 0))
def leg(k):
    s, d, *_ = KIDS[k]; a = [*pill([(0, 0, .06), (0, 0, -.45), (0, 0, -1.0)], [.235, .195, .15], s), ball((0, -.09, -.5), .15, s)]; ap(); fuse(a, vinyl(s), .02, 8)
def torso(k):
    s, d, h, sh, co, pa = KIDS[k]; cyl((0, .05, 1.5), .2, .4, vinyl(s), b=.02)
    with G(0, 0, 0, 0, (1, .72, 1)):
        lathe([(0, 0), (.6, 0)] + soft([(.62, .02), (.625, .4), (.585, .85), (.51, 1.15), (.39, 1.34), (.24, 1.42)]) + [(0, 1.43)], vinyl(sh, .6, 0), seg=96); lathe([(0, -.28), (.55, -.24), (.6, -.05), (.6, .06), (0, .06)], vinyl(pa, .6, 0), seg=96); torus((0, 0, 1.42), .235, .055, vinyl(co, .6, 0)); torus((0, 0, .05), .615, .035, vinyl(co, .6, 0))
    for q in (-1, 1): cyl((q * .31, 0, -.32), .3, .38, vinyl(pa, .6, 0), b=.05); torus((q * .31, 0, -.49), .275, .035, vinyl(co, .6, 0))
    badge(k, .72, -.44)
def badge(k, z, y):
    co = KIDS[k][4]; m = vinyl(co, .5, .2); star = lambda n, r, q: [(math.sin(i * pi / n) * (r if i % 2 == 0 else r * q), math.cos(i * pi / n) * (r if i % 2 == 0 else r * q)) for i in range(2 * n)]
    if k == 'max': o = prism(star(5, .25, .5), .1, m, loc=(0, y, z), b=.03)
    elif k == 'lily': o = prism([(.016 * 16 * math.sin(t) ** 3, .016 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in np.linspace(0, 2 * pi, 40, endpoint=False)], .1, m, loc=(0, y, z), b=.02)
    elif k == 'sam': o = prism([(-.05, .28), (.17, .28), (.05, .06), (.18, .06), (-.1, -.3), (-.02, -.04), (-.16, -.04)], .1, m, loc=(0, y, z), b=.02)
    else: o = prism(star(9, .25, .72), .1, m, loc=(0, y, z), b=.02); ball((0, y - .05, z), .12, vinyl('#E8503F', .5, .2), (1, .5, 1))
def bust(k):
    """Yüz oyununda başın durduğu büst."""
    s, d, h, sh, co, _ = KIDS[k]; cyl((0, .1, .0), .33, .7, vinyl(s), b=.02)
    with G(0, 0, 0, 0, (1.15, .8, 1)): lathe([(0, -1.0), (.99, -1.0)] + soft([(1.0, -.92), (.95, -.5), (.78, -.2), (.55, -.05), (.36, .02)]) + [(0, .02)], vinyl(sh, .6, 0), seg=96); torus((0, 0, .0), .37, .075, vinyl(co, .6, 0))
    badge(k, -.52, -.76); lathe([(0, -1.2), (1.32, -1.2), (1.36, -1.15), (1.32, -1.02), (1.2, -.97), (0, -.97)], wood('#FFF3DA', .36, .5, .06), seg=96); torus((0, 0, -1.1), 1.33, .035, brass())
def hair(k):
    """Peruk: başın kapladığı yer boştur."""
    c = KIDS[k][2]; L = lin(c); hexof = lambda f: '#%02X%02X%02X' % tuple(int(255 * min(1, v * f) ** (1 / 2.2)) for v in L); m = [vinyl(hexof(f), .34, .45) for f in (1, .84, 1.2)]
    o = ball((0, .0, 0), .985, '#000000', (1, .92, .95), seg=96); o.is_holdout = True; r = random.Random(3)
    def lock(p, q, w, i=0, sag=.12, e=.015):
        """Baştan dışarı kabaran bir tutam."""
        p, q = Vector(p), Vector(q); mid = (p + q) / 2; mid += mid.normalized() * sag; line([p, mid, q], [w * .75, w, e], m[i % 3], 8)
    def cap(front, side, back=-.3, t=.1):
        """Başın üstünü saran kabuk. front: alındaki sınır, side: şakak."""
        A = np.zeros((72, 26, 3))
        for i in range(72):
            a = i / 72 * 2 * pi; f = -math.sin(a); lim = front + (side - front) * max(0, 1 - max(0, f) * 1.55) if f > 0 else side + (back - side) * -f
            th1 = math.acos(max(-1, min(1, lim)))
            for j in range(26): th = th1 * j / 25; q = 1 + t * (1 - (j / 25) ** 7); A[i, j] = (math.sin(th) * math.cos(a) * q, math.sin(th) * math.sin(a) * .92 * q, math.cos(th) * .95 * q)
        kit.grid('cap', A, m[0], close_u=True)
    if k == 'max':
        cap(.62, .12)
        for i, x in enumerate(np.linspace(-.85, .85, 9)): lock((x * .86, -.3, .72 - .34 * x * x), (x * 1.12 + .1, -.5, 1.2 - .42 * x * x + .1 * (i % 2)), .2, i, .1)
        for i, x in enumerate(np.linspace(-.7, .7, 7)): lock((x * .8, .0, .85 - .3 * x * x), (x * 1.1 + .12, -.1, 1.42 - .5 * x * x), .22, i + 1, .1)
        for i, x in enumerate(np.linspace(-.72, .72, 7)): lock((x * .72, -.52, .78 - .2 * x * x), (x * .95 + .16, -.86, .5 - .2 * x * x + .06 * (i % 2)), .16, i, .16)
        for q in (-1, 1): lock((q * .88, -.2, .45), (q * .99, -.32, .02), .13, 1, .06)
    elif k == 'lily':
        cap(.62, .44)
        for i, x in enumerate(np.linspace(-1, 1, 11)): lock((.1 + x * .16, -.5, .93), (x * .9, -.62 - .22 * (1 - x * x), .5 - .28 * x * x), .15, i, .16, .03)
        for q in (-1, 1):
            torus((q * 1.0, .0, .34), .11, .055, vinyl('#F0508A', .4, .3), (0, 70 * q, 0))
            for i in range(5): a = i / 5 * 2 * pi; line([(q * 1.02, math.sin(a) * .05, .34), (q * (1.42 + .1 * math.cos(a)), math.sin(a) * .16, .28 + .1 * math.sin(a)), (q * (1.56 + .1 * math.cos(a)), math.sin(a) * .14, -.2), (q * 1.42, 0, -.66 + .05 * i)], [.09, .19, .18, .015], m[i % 3], 8)
    elif k == 'sam':
        cap(.5, .0, -.5, .13)
        for i, x in enumerate(np.linspace(-.86, .86, 10)): lock((x * .5, -.42, 1.0 - .2 * x * x), (x * .98, -.78 + .34 * x * x, .36 - .16 * x * x), .165, i, .2, .1)
        for q in (-1, 1): lock((q * .86, -.1, .5), (q * 1.03, -.2, -.12), .15, 2, .08, .08)
        lock((0, .0, 1.02), (.2, -.05, 1.42), .1, 1, .05)
    else:
        for i in range(150):
            z = .12 + .92 * r.random(); a = r.uniform(0, 2 * pi); q = math.sqrt(max(0, 1 - min(1, z) ** 2)); x, y = math.cos(a) * q, math.sin(a) * q
            if y < -.25 and z < .56 - .1 * abs(x): continue
            ball((x * 1.02, y * .95, z * .98), r.uniform(.15, .2), m[i % 3], seg=20)
        for q in (-1, 1):
            torus((q * .72, .0, .92), .17, .06, vinyl('#E8503F', .4, .3), (0, 38 * q, 0))
            for i in range(46): v = Vector((r.gauss(0, 1), r.gauss(0, 1), r.gauss(0, 1))).normalized(); ball(tuple(Vector((q * .98, .0, 1.22)) + v * .3), r.uniform(.12, .16), m[i % 3], seg=18)
            for i in range(4): ball((q * (.93 + .03 * i), -.18, .3 - .1 * i), .12, m[i % 3], seg=18)
def white():
    ball((0, 0, 0), .29, M('#FFFFFF', .12, coat=1), (1, .5, 1.08), seg=64); torus((0, .03, 0), .295, .03, M('#3A2A33', .5), (90, 0, 0)).scale = (1, 1.08, 1)
def closed(k):
    s, d, *_ = KIDS[k]; ball((0, 0, 0), .29, vinyl(s), (1, .5, 1.08), seg=64); torus((0, .03, 0), .295, .03, vinyl(d), (90, 0, 0)).scale = (1, 1.08, 1)
    line([(-.23, -.1, .0), (-.13, -.15, -.08), (0, -.165, -.115), (.13, -.15, -.08), (.23, -.1, .0)], .028, '#3A2A33')
def iris(c):
    cyl((0, 0, 0), .165, .04, M(c, .25, coat=1), (90, 0, 0), .02, seg=64); torus((0, -.015, 0), .155, .018, M('#2B2028', .5), (90, 0, 0)); cyl((0, -.03, 0), .088, .03, M('#120C12', .15, coat=1), (90, 0, 0), .01, seg=48); ball((.06, -.07, .065), .04, M('#FFFFFF', .3, emit=1)); ball((-.05, -.07, -.06), .02, M('#FFFFFF', .3, emit=.8))
def mouth(kind):
    lip, dark, tooth, tongue = vinyl('#D8443F', .3, .5), M('#5B1220', .8), M('#FFFDF6', .2, coat=.8), vinyl('#F27A86', .4, .3)
    P = dict(smile=[(-.42, .1), (-.2, .035), (0, .02), (.2, .035), (.42, .1), (.34, -.08), (.18, -.2), (0, -.235), (-.18, -.2), (-.34, -.08)], laugh=[(-.42, .14), (-.2, .15), (0, .14), (.2, .15), (.42, .14), (.36, -.14), (.2, -.32), (0, -.38), (-.2, -.32), (-.36, -.14)],
             talk=[(-.28, .07), (-.12, .13), (0, .11), (.12, .13), (.28, .07), (.24, -.08), (.12, -.17), (0, -.19), (-.12, -.17), (-.24, -.08)], oh=[(math.cos(a) * .15, math.sin(a) * .19) for a in np.linspace(pi, -pi, 10, endpoint=False)], grump=[(-.34, -.1), (-.18, .06), (0, .1), (.18, .06), (.34, -.1), (.26, -.13), (.13, -.06), (0, -.04), (-.13, -.06), (-.26, -.13)])[kind]
    n = len(P); C = lambda t: tuple(np.array(sum((np.array(P[(int(t) + j) % n]) * w for j, w in zip((-1, 0, 1, 2), (lambda f: (-.5 * f + f * f - .5 * f ** 3, 1 - 2.5 * f * f + 1.5 * f ** 3, .5 * f + 2 * f * f - 1.5 * f ** 3, -.5 * f * f + .5 * f ** 3))(t % 1))))))
    Q = [C(t) for t in np.linspace(0, n, 80, endpoint=False)]; prism(Q, .02, dark, loc=(0, .05, 0), b=0)
    cu = bpy.data.curves.new('lip', 'CURVE'); cu.dimensions, cu.bevel_depth, cu.bevel_resolution = '3D', .052 if kind != 'grump' else .045, 8; sp = cu.splines.new('POLY'); sp.points.add(len(Q) - 1); sp.use_cyclic_u = True
    for p, q in zip(sp.points, Q): p.co = (q[0], 0, q[1], 1)
    cu.materials.append(lip); bpy.context.collection.objects.link(bpy.data.objects.new('lip', cu))
    xs = [q for q in Q]; top = lambda x: max(q[1] for q in xs if abs(q[0] - x) < .03); bot = lambda x: min(q[1] for q in xs if abs(q[0] - x) < .03)
    if kind in ('smile', 'laugh', 'talk'):
        w = dict(smile=.13, laugh=.14, talk=.115)[kind]; N = 6 if kind != 'talk' else 4; H = dict(smile=.115, laugh=.15, talk=.08)[kind]
        for i in range(N):
            x = (i - (N - 1) / 2) * w; t = top(x) - .02; h = min(H, t - bot(x) - .03); box((x, .02, t - h / 2), (w - .012, .05, h), tooth, b=.022)
    if kind in ('laugh', 'talk'): ball((0, .035, -.31 if kind == 'laugh' else -.15), .17 if kind == 'laugh' else .09, tongue, (1.1, .2, .62))
def stud():
    """Boş yuvanın çıtçıtı."""
    lathe([(.05, 0), (.075, .03), (.1, .035), (.125, .02), (.13, 0)], M('#E9C46A', .22, .9), seg=48).rotation_euler = (pi / 2, 0, 0); cyl((0, .01, 0), .075, .02, M('#4A2B2B', .8), (90, 0, 0), .001)
def tile():
    """Parçanın durduğu minder: ahşap çerçeve, açık keçe."""
    def rr(w, r): return [(sx * (w - r) + math.cos(a) * r, sz * (w - r) + math.sin(a) * r) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(np.linspace(a0, a0 + 90, 12))]
    prism(rr(1.0, .32), .3, wood('#F2A93B', .3, .6, .08), loc=(0, .15, 0), b=.07); prism(rr(.86, .24), .1, M('#FFF6E2', .95), loc=(0, .0, 0), b=.045)
def logo():
    """Body Detective: iki satır ve içinden göz bakan büyüteç."""
    f = bpy.data.fonts.load(os.environ['TITAN']); K = ('#FFC93C', '#F2607A', '#5FC96B', '#4FB4F0', '#FF8A3C', '#B07AF0'); dark = wood('#23415C', .4, .5)
    def row(s, x0, z, size, c0, tilt):
        for y, off, ex in ((.24, .11, .16), (0, 0, .13)):
            cx = x0
            for i, ch in enumerate(s):
                o = text(ch, (0, 0, 0), size, dark if y else wood(K[(i + c0) % 6], .2, .9, .03), d=ex); o.data.font = f; o.data.bevel_depth = .055; o.data.bevel_resolution = 4; ap(); w = o.dimensions.x; o.data.offset = off
                o.location = (cx + w / 2, y, z + .08 * math.sin(i * 1.9)); o.rotation_euler = (pi / 2, math.radians(tilt[i % len(tilt)]), 0); cx += w + .1
        return cx
    row('Body', -4.35, 1.25, 2.5, 0, (-6, 5, -4, 6)); row('Detective', -4.6, -1.15, 1.8, 3, (-5, 4, -3, 5, -4, 3))
    # büyüteç: çerçeve, cam, sap ve meraklı bir göz
    x, z = 3.05, 1.5; cyl((x, .1, z), 1.02, .1, M('#DFF4FF', .1, coat=1), (90, 0, 0), .02, seg=72); torus((x, 0, z), 1.08, .2, dark, (90, 0, 0)); torus((x, -.12, z), 1.08, .13, brass(), (90, 0, 0))
    line([(x + .84, .1, z - .84), (x + 1.3, .1, z - 1.3), (x + 1.75, .1, z - 1.75)], [.2, .27, .27], dark, 10); ball((x + 1.75, .1, z - 1.75), .27, dark); line([(x + .84, -.1, z - .84), (x + 1.3, -.1, z - 1.3), (x + 1.72, -.1, z - 1.72)], [.13, .19, .19], wood('#F2607A', .25, .8), 10); ball((x + 1.72, -.1, z - 1.72), .19, wood('#F2607A', .25, .8))
    with G(x, -.12, z, 0, 2.5): white()
    with G(x - .1, -.62, z - .06, 0, 2.6): iris('#3E8FE0')
# ad -> (çizen, piksel/birim, x0, x1, z0, z1)
S = {}
for k in KIDS:
    for n, f, u, b in (('head', head_, 300, (-1.1, 1.1, -1.25, 1.05)), ('ear', ear, 340, (-.2, .55, -.5, .48)), ('nose', nose, 340, (-.32, .32, -.28, .34)), ('hand', hand, 300, (-.5, .42, -.85, .2)), ('foot', foot, 300, (-.35, .75, -.78, .2)), ('arm', arm, 240, (-.34, .34, -1.2, .32)), ('leg', leg, 240, (-.3, .3, -1.2, .34)), ('torso', torso, 240, (-.75, .75, -.6, 1.75)), ('bust', bust, 260, (-1.45, 1.45, -1.3, .4)), ('hair', hair, 280, (-1.8, 1.8, -.85, 1.75)), ('closed', closed, 340, (-.36, .36, -.38, .38))):
        S[f'{n}_{k}'] = (lambda f=f, k=k: f(k), u, *b)
S['white'] = (white, 340, -.36, .36, -.38, .38)
for n, c in (('brown', '#8A4B22'), ('blue', '#3E8FE0'), ('green', '#3FA45B'), ('dark', '#5A3018')): S['iris_' + n] = (lambda c=c: iris(c), 340, -.2, .2, -.2, .2)
for n in ('smile', 'laugh', 'talk', 'oh', 'grump'): S['mouth_' + n] = (lambda n=n: mouth(n), 340, -.52, .52, -.48, .28)
S['stud'] = (stud, 240, -.17, .17, -.17, .17); S['tile'] = (tile, 150, -1.1, 1.1, -1.1, 1.1); S['logo'] = (logo, 150, -5.2, 6.0, -2.7, 3.1)
def shoot(out, name, k=1, n=48):
    f, u, x0, x1, z0, z1 = S[name]; s = scene(64, n); s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.resolution_x, s.render.resolution_y = round((x1 - x0) * u * k), round((z1 - z0) * u * k); random.seed(2); f()
    sky((.92, .95, 1), (.98, .86, .78), .72); sun((math.radians(46), math.radians(-14), math.radians(-24)), 2.7, .3, (1, .95, .87)); kit.area((4, -7, 1), (0, 0, 0), 90, 5, (.85, .92, 1))
    d = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', d); bpy.context.collection.objects.link(c); c.location, c.rotation_euler = ((x0 + x1) / 2, -20, (z0 + z1) / 2), (pi / 2, 0, 0); d.type = 'ORTHO'; d.ortho_scale = max(x1 - x0, z1 - z0); d.clip_end = 60; s.camera = c
    s.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1]); k = float(sys.argv[2]) if len(sys.argv) > 2 else 1; n = int(sys.argv[3]) if len(sys.argv) > 3 else 48; only = sys.argv[4].split(',') if len(sys.argv) > 4 else None; os.makedirs(out, exist_ok=True)
    for name in S:
        if only and not any(name.startswith(o) for o in only) or not only and os.path.exists(f'{out}/{name}.png'): continue
        t = time.time(); shoot(out, name, k, n); print(name, round(time.time() - t, 1), flush=True)
