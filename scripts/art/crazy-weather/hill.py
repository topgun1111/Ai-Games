"""Crazy Weather, 4. sahne: okulun tepesi (bpy 5.x): python hill.py CIKTI autumn|snow wide|tall GENISLIK ORNEK      horoz ve logo: python hill.py CIKTI cock|pole|ice|logo - GENISLIK ORNEK
Sonbahar ve kar aynı kamerayla çekilir; oyun birinden ötekine geçirir. Yer noktaları: feet (iki çocuğun ortası), cock (horozun mili). Manzara parçaları Sentence Train'indir."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE, HERE + '/../train']
import land; from land import *
from bpy_extras.object_utils import world_to_camera_view as wcv
land.KY = 0
EL, DIST = 11, 46
_peak = land.peak
def peak(*a, **k):
    """Dağın düz yüzü güneşi ayna gibi yansıtıp beyaz leke yapmasın."""
    was = set(bpy.data.objects); _peak(*a, **k)
    for o in set(bpy.data.objects) - was:
        for m in o.data.materials: i = m.node_tree.nodes['Principled BSDF'].inputs; i['Coat Weight'].default_value = 0; i['Specular IOR Level'].default_value = 0; i['Roughness'].default_value = 1
VIEW = dict(wide=dict(w=17.6, h=9.9, cz=3.35), tall=dict(w=8.4, h=18.2, cz=.9))
P_ = {}
SNOW_ = lambda: _s('snow')
_c = {}
def _s(k):
    if k not in _c or k not in [m.name for m in bpy.data.materials]:
        m = mat(k, (.86, .92, 1.0), .62, coat=.08, sss=.12, sss_color=(.3, .5, .8)); n, l, p = kit.nodes(m); tc = n.new('ShaderNodeTexCoord'); a, b = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value, b.inputs['Scale'].default_value = 26, 1.3
        b1, b2 = n.new('ShaderNodeBump'), n.new('ShaderNodeBump'); b1.inputs['Strength'].default_value, b1.inputs['Distance'].default_value = .22, .03; b2.inputs['Strength'].default_value, b2.inputs['Distance'].default_value = .5, .25
        for t, q in ((a, b1), (b, b2)): l.new(tc.outputs['Object'], t.inputs['Vector']); l.new(t.outputs['Fac'], q.inputs['Height'])
        l.new(b1.outputs['Normal'], b2.inputs['Normal']); l.new(b2.outputs['Normal'], p.inputs['Normal']); _c[k] = m
    return _c[k]
def terrain(m, x0, x1, y0, y1, seed=1, amp=.5):
    r = random.Random(seed); w = [(r.uniform(.15, .55), r.uniform(.15, .5), r.uniform(0, 6)) for _ in range(6)]; X, Y = np.linspace(x0, x1, 180), np.linspace(y0, y1, 160); A = np.zeros((180, 160, 3))
    for i, x in enumerate(X):
        for j, y in enumerate(Y): calm = min(1, max(0, (abs(y) - 2.2) / 4)); A[i, j] = (x, y, amp * calm * sum(math.sin(x * a + y * b + c) for a, b, c in w) / 3 - (0 if y < 12 else (y - 12) * .02))
    return kit.grid('yer', A, m)
def drift(x, y, w, d, h): o = ball((x, y, -.05), 1, SNOW_(), (w, d, h), seg=48); return o
def fir(x, y, s, snow, seed=0):
    """Katmanlı çam; karda her katın üstü beyaz."""
    r = random.Random(seed); c = r.choice(('#2E7D5B', '#35895F', '#286F57')); cyl((x, y, .25 * s), .16 * s, .6 * s, raw('#7A4F2C', 'z'))
    for k in range(4):
        R0, z, H = (1.12 - k * .24) * s, (.45 + k * .62) * s, 1.05 * s; n = 13; A = np.zeros((n * 8, 9, 3)); q = r.uniform(0, 1)
        for i in range(n * 8):
            a = i / (n * 8) * 2 * pi; e = .86 + .14 * abs(math.cos(a * n / 2 + q)) ** .6
            for j, t in enumerate(np.linspace(0, 1, 9)): rr = R0 * (1 - t) ** .82 * (e + (1 - e) * t); A[i, j] = (x + math.cos(a) * rr, y + math.sin(a) * rr, z + H * t - .16 * s * (1 - t) ** 2 * (e - .86) * 5)
        kit.grid('fir', A, wood(c, .85, 0, .12, 1, 'z'), close_u=True)
        if snow:
            B = A[:, 2:].copy(); m = np.array([x, y]); B[:, :, :2] = m + (B[:, :, :2] - m) * 1.035; B[:, :, 2] += .055 * s; B[:, 0, 2] -= .05 * s; kit.grid('kar', B, SNOW_(), close_u=True)
    ball((x, y, 3.42 * s), .1 * s, SNOW_() if snow else M(c, .7), seg=14)
def leafy(x, y, s, c, seed=0):
    r = random.Random(seed); cyl((x, y, .8 * s), .17 * s, 1.7 * s, raw('#7A4F2C', 'z'), r2=.12 * s); [ball((x + r.uniform(-.75, .75) * s, y + r.uniform(-.4, .4) * s, (2.1 + r.uniform(-.55, .75)) * s), r.uniform(.24, .44) * s, M(r.choice(c), .9), (1, .9, .88), seg=18) for _ in range(46)]
def bare(x, y, s, seed=0):
    """Karda yapraksız ağaç."""
    r = random.Random(seed); m = raw('#7A5338', 'z')
    def br(p, d, L, w, n):
        q = p + d * L; line([tuple(p), tuple((p + q) / 2 + Vector((r.uniform(-.05, .05), 0, .03)) * L), tuple(q)], [w, w * .85, w * .65], m, 4); line([tuple(p + Vector((0, 0, w * .7))), tuple((p + q) / 2 + Vector((0, 0, w * .75))), tuple(q + Vector((0, 0, w * .6)))], [w * .62, w * .6, w * .4], SNOW_(), 4)
        if n:
            for a in (-.55, .1, .6): e = Vector((d.x * math.cos(a) + d.z * math.sin(a), r.uniform(-.25, .25), d.z * math.cos(a) - d.x * math.sin(a))).normalized(); br(q, e, L * r.uniform(.6, .74), w * .62, n - 1)
    br(Vector((x, y, 0)), Vector((0, 0, 1)), 1.25 * s, .15 * s, 3)
def snowman(x, y, s=1):
    with G(x, y, 0, 0, s):
        S = SNOW_(); ball((0, 0, .62), .78, S, (1, 1, .9)); ball((0, 0, 1.62), .56, S); ball((0, 0, 2.38), .42, S); [ball((q * .15, -.385, 2.48), .055, '#20222C', seg=14) for q in (-1, 1)]; lathe([(0, .55), (.05, .3), (.095, 0), (0, 0)], M('#F0822E', .5), loc=(0, -.38, 2.38)).rotation_euler = (pi / 2 + .1, 0, 0)
        [ball((math.sin(a) * .22, -.36 - .02 * math.cos(a), 2.36 - math.cos(a) * .2), .03, '#20222C', seg=10) for a in np.linspace(-.9, .9, 6)]; [ball((0, -.56 + .02 * i, 1.4 + i * .22), .055, '#20222C', seg=12) for i in range(3)]
        [(line([(q * .5, 0, 1.72), (q * .95, -.08, 1.95), (q * 1.25, -.1, 2.35)], [.05, .042, .03], raw('#7A4F2C'), 4), line([(q * 1.05, -.09, 2.07), (q * 1.3, -.1, 2.1)], [.03, .02], raw('#7A4F2C'), 3)) for q in (-1, 1)]; lathe([(0, 0), (.36, 0), (.33, .5), (0, .52)], M('#E8A13A', .5), loc=(0, 0, 2.68)).scale = (1, 1, 1); torus((0, 0, 2.72), .36, .045, M('#C9772A', .5))
def lampost(x, y, snow, s=1):
    with G(x, y, 0, 0, s):
        m = M('#2C4A57', .45, .4); lathe([(0, 0), (.22, 0), (.2, .12), (.09, .3), (.06, 2.6), (.13, 2.68), (0, 2.7)], m); box((0, 0, 2.98), (.36, .36, .52), glow('#FFD98C', 3.2 if snow else .5, 'street'), b=.03); [box((a * .18, b * .18, 2.98), (.045, .045, .58), m, b=.01) for a in (-1, 1) for b in (-1, 1)]; lathe([(.36, 0), (.06, .3), (0, .32)], m, loc=(0, 0, 3.26), seg=4, sm=False).rotation_euler = (0, 0, pi / 4); snow and ball((0, 0, 3.36), .27, SNOW_(), (1.1, 1.1, .5))
def sled(x, y, rot):
    with G(x, y, 0, rot, 1):
        [line([(-1.0, q * .3, .1), (.7, q * .3, .1), (1.05, q * .3, .25), (1.05, q * .3, .52)], .045, M('#C8D2DC', .25, .9), 6) for q in (-1, 1)]; [box((-.6 + i * .5, 0, .28), (.08, .64, .3), raw('#A66A38'), b=.02) for i in range(3)]; [box((-.1, q * .22, .46), (1.9, .19, .07), c_('#DB3B2F'), b=.03) for q in (-1, 0, 1)]; line([(1.0, -.3, .5), (1.5, 0, .2), (1.0, .3, .5)], .025, '#F2B23A', 5)
def school(x, y, s, snow, tz):
    """Okul ve horozun kulesi. tz: horoz milinin tepesi (dünya z)."""
    with G(x, y, 0, 0, s):
        house(0, 0, 5.6, 3.0, 3.2, '#E9A64B', '#B4432F', lit=1.6 if snow else None, snow=snow, floors=2, rh=1.5, seed=4, chim=False)
        H = tz / s - 1.5; box((-.2, -.35, H / 2), (1.5, 1.4, H), c_('#F3D9A6', 'z'), b=.05); [box((-.2, -.35, z), (1.66, 1.56, .14), c_(CREAM), b=.03) for z in (3.3, H)]; door(-.2, -1.08, 0, .8, 1.45, '#2F8FB8')
        cyl((-.2, -1.08, 3.95 if H > 4.6 else 2.6), .5, .1, brass(), (90, 0, 0), .02); cyl((-.2, -1.13, 3.95 if H > 4.6 else 2.6), .43, .06, M('#FFFDF4', .4), (90, 0, 0), .01); zc = 3.95 if H > 4.6 else 2.6; line([(-.2, -1.18, zc), (-.2, -1.18, zc + .3)], .03, '#1F3557'); line([(-.2, -1.18, zc), (.02, -1.18, zc - .1)], .03, '#1F3557')
        lathe([(1.22, 0), (.72, .45), (.3, 1.0), (0, 1.3)], c_('#B4432F'), (-.2, -.35, H + .05), 4, False).rotation_euler = (0, 0, pi / 4); snow and (lambda o: setattr(o, 'rotation_euler', (0, 0, pi / 4)))(lathe([(1.02, .17), (.74, .52), (.33, 1.07), (0, 1.4)], SNOW_(), (-.2, -.35, H + .05), 4, False))
    P_['cock'] = (x - .2 * s, y - .35 * s, tz - .12 * s)
def scene_(snow, wide):
    r = random.Random(7); S = SNOW_ if snow else None; F = ('#F0A02E', '#E8743A', '#D9502F', '#F2C341')
    g = SNOW_() if snow else noise_mix(mat('cim', lin('#8DB84A'), .95, sheen=.3), lin('#86AE45'), lin('#C2B24E'), .5, 5, .3, .72, .4, 30)
    terrain(g, -26, 26, -26, 26)
    for i, (y, z0, a, c) in enumerate(((34, 2.2, 1.0, '#AFC7E4' if snow else '#8FB9C4'), (27, 1.5, .8, '#D3E2F5' if snow else '#A6BF6A'), (21, .9, .6, '#EAF2FD' if snow else '#BDB352'))): hill(y, z0, a, c, 3 + i * 4, .8)
    for i, (x, h, R_) in enumerate(((-12, 3.6, 6.5), (-3, 2.5, 5.6), (8.6, 4.2, 7), (18, 2.6, 6)) if wide else ((-3.6, 6.2, 5.5), (4.2, 7.6, 6))): peak(x, 40, 0, R_, h, '#7F93B2' if snow else '#8AA0B4', .62 if snow else .2, i + 2)
    tr = lambda x, y, s, k, sd: fir(x, y, s, snow, sd) if k else (bare(x, y, s, sd) if snow else leafy(x, y, s, F, sd))
    cs = ('#CFE3F2', '#F2D0B0', '#E9C3C9')
    if wide:
        P_['feet'] = (-4.85, 0, 0); P_['unit'] = (-3.85, 0, 0); school(1.6, 8.5, .86, snow, 4.3)
        house(-8.3, 11, 2.6, 2.2, 1.7, cs[0], '#3F6FA8', lit=1.7 if snow else None, snow=snow, seed=1); house(-4.6, 13.5, 2.4, 2.1, 1.6, cs[1], '#A8483C', lit=1.7 if snow else None, snow=snow, seed=2); house(8.0, 12.5, 2.6, 2.2, 1.7, cs[2], '#4E8A6B', lit=1.7 if snow else None, snow=snow, seed=3)
        for a in ((-9.0, 5.4, 1.25, 1, 1), (-6.6, 9.2, .9, 0, 2), (-2.4, 10.5, .95, 1, 3), (9.0, 5.8, 1.4, 1, 4), (6.6, 9.6, 1.0, 0, 5), (-10.6, 8.6, 1.3, 1, 6), (10.8, 9.5, 1.3, 1, 7), (5.4, 15, .9, 1, 8), (-11, 15, 1.1, 1, 9), (-1.2, 16, .8, 1, 10)): tr(*a)
        fence(-11.5, -3.1, 7.3, s=.8); fence(5.4, 11.5, 7.3, s=.8); lampost(-1.45, 4.6, snow, .95); lampost(5.4, 5.4, snow, .95)
        if snow: [drift(x, 7.0, w, .5, .32) for x, w in ((-9, 2.2), (-5.4, 1.8), (8.6, 2.4))]; snowman(-.95, 2.4, .82); sled(7.0, -2.6, 158); [ball(p, .27, SNOW_()) for p in ((-8.3, -1.2, .2), (-7.85, -1.35, .2), (-8.1, -1.0, .2), (-8.08, -1.2, .56))]; [drift(x, y, w, d, h) for x, y, w, d, h in ((-9.2, 2.6, 2.0, 1.2, .5), (3.4, 5.2, 2.6, 1.2, .4), (9, 1.6, 2.2, 1.4, .55))]
    else:
        P_['feet'] = (0, 0, 0); P_['unit'] = (1, 0, 0); school(.15, 9.5, .92, snow, 6.0)
        house(-3.6, 12, 2.4, 2.1, 1.6, cs[0], '#3F6FA8', lit=1.7 if snow else None, snow=snow, seed=1)
        for a in ((-4.3, 6.4, 1.35, 1, 1), (4.4, 6.0, 1.4, 1, 4), (3.6, 11.5, 1.0, 0, 5), (-2.5, 15, .9, 1, 3), (5.4, 13, 1.2, 1, 7)): tr(*a)
        fence(-6, -2.6, 7.4, s=.8); fence(2.9, 6, 7.4, s=.8)
        if snow: [drift(*a) for a in ((-4, 3, 1.6, 1, .45), (4.2, 2.6, 1.6, 1, .5), (-3.6, 7.1, 1.6, .5, .3))]; snowman(3.35, 3.6, .72)
    if not snow:
        for i in range(170 if wide else 210):
            x, y = r.uniform(-10, 10) if wide else r.uniform(-4.6, 4.6), r.uniform(-7, 7) if wide else r.uniform(-27, 6); z = .03; o = prism([(math.cos(a) * .15 * (1 + .35 * math.cos(3 * a)), math.sin(a) * .11 * (1 + .35 * math.cos(3 * a))) for a in np.linspace(0, 2 * pi, 18, endpoint=False)], .012, M(r.choice(F), .8), 'z', b=0); o.location = (x, y, z); o.rotation_euler = (r.uniform(-.4, .4), r.uniform(-.4, .4), r.uniform(0, 6)); o.scale = (1.15,) * 3
        for x, y, s in ((-9.0, 1.6, .8), (-8.2, 2.1, .55), (8.6, -1.6, .75)) if wide else ((-3.4, 2.6, .6), (3.5, 2.2, .55)): pumpkin(x, y, s)
# öteki yerler scenes.py içindedir
def cock():
    """Teneke horoz: sola bakar; mil (0,0)."""
    red, gold, dk, bl = M('#D8392E', .3, .35, coat=.5), M('#F2B23A', .28, .6, coat=.4), M('#23415C', .35, .4), M('#2C8C93', .3, .4, coat=.5)
    line([(0, 0, -.35), (0, 0, .62)], .045, brass()); line([(-1.35, 0, .3), (0, 0, .3), (1.3, 0, .3)], .045, brass()); prism([(-1.75, .3), (-1.25, .56), (-1.25, .04)], .09, gold, b=.02); prism([(1.05, .3), (1.5, .62), (1.5, -.02)], .09, gold, b=.02)
    body_ = soft_([(-.75, 1.45), (-.62, 1.0), (-.2, .66), (.35, .64), (.8, .95), (.98, 1.5), (.62, 1.45), (.2, 1.36), (-.12, 1.6), (-.24, 2.0), (-.44, 2.2), (-.68, 2.1), (-.76, 1.85)]); prism(body_, .3, gold, b=.1)
    for i, (a, c) in enumerate(((.15, bl), (.5, red), (.85, gold), (1.2, bl))): t = np.linspace(0, 1, 9); P = [(.62 + math.sin(a + v * 1.5) * (.35 + v * .85) - .1 * i * 0, 0, 1.25 + math.cos(a * .9 + v * 1.25) * (.3 + v * .95)) for v in t]; line([P[0], P[3], P[5], P[8]], [.13, .15, .13, .04], c, 8)
    prism(soft_([(-.25, 1.3), (.1, 1.38), (.5, 1.2), (.62, .98), (.2, .86), (-.18, .98)]), .42, red, b=.08); [ball((-.66 + i * .15, 0, 2.32 + .05 * (i == 1)), .13, red, (1, .8, 1.25)) for i in range(3)]; ball((-.74, 0, 1.66), .12, red, (.8, .8, 1.5)); lathe([(0, .38), (.04, .24), (.13, 0), (0, 0)], M('#F0822E', .35), loc=(-.68, 0, 1.92)).rotation_euler = (0, -pi / 2, 0)
    ball((-.52, -.16, 1.98), .1, M('#FFFFFF', .2), (1, .4, 1)); ball((-.54, -.2, 1.98), .055, '#16181F', (1, .4, 1)); [line([(x, 0, .68), (x - .02, 0, .32)], .05, M('#F0822E', .4)) for x in (0, .22)]
def soft_(P): sys.path.insert(0, HERE + '/../achoo'); from toys import soft; return soft([*P, P[0]], 80)[:-1]
def pole(): cyl((0, 0, -.5), .06, 1.1, brass()); ball((0, 0, -.2), .13, brass()); [(line([(0, 0, -.45), (q * .8, 0, -.45)], .035, brass()), ball((q * .82, 0, -.45), .07, brass())) for q in (-1, 1)]
def ice():
    """Buz kalıbı: çocuğun önüne konur, ortası saydamdır."""
    m = mat('ice', (.55, .82, 1), .08, coat=1); n, l, p = kit.nodes(m); lw = n.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = .32; rp = n.new('ShaderNodeValToRGB'); e = rp.color_ramp.elements; e[0].position, e[1].position = 0, .8; e[0].color, e[1].color = (.2,) * 3 + (1,), (.95,) * 3 + (1,); l.new(lw.outputs['Facing'], rp.inputs['Fac']); l.new(rp.outputs['Color'], p.inputs['Alpha'])
    no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 1.1; bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = .6, .5; l.new(no.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], p.inputs['Normal'])
    o = kit.box((0, 0, 2.55), (3.3, 2.4, 5.1), m, (0, 0, 0), .34); r = random.Random(4); w = M('#FFFFFF', .3, glass=.75); [line([(x0, -1.3, z0), (x0 + d * .5, -1.3, z0 - L * .5 + .06), (x0 + d, -1.3, z0 - L)], [.012, .03, .008], w, 3) for x0, z0, d, L in ((-1.3, 4.6, .35, 1.1), (-1.02, 4.75, .2, .7), (1.15, 1.8, .22, .9), (.95, 1.2, .3, .5))]
    [ball((r.uniform(-1.45, 1.45), -1.22, r.uniform(.3, 4.6)), r.uniform(.03, .075), w, seg=12) for _ in range(26)]; [ball((x, 0, 5.05), w_, SNOW_(), (1.5, 1.6, .55)) for x, w_ in ((-1.0, .52), (-.2, .62), (.65, .58), (1.2, .4))]
    [lathe([(0, -.55 * q), (.05, -.3 * q), (.1, 0), (0, .02)], m, loc=(x, -1.05, .12 + 4.72)) for x, q in ((-1.35, 1), (-1.05, .6), (1.05, .8), (1.38, 1.2))]
def logo():
    f = bpy.data.fonts.load(os.environ['TITAN']); dark = wood('#23415C', .4, .5); n = 0
    for row, z0, size, K in (('Crazy', 1.3, 2.5, ('#F2607A', '#FFC93C', '#5FC96B', '#FF8A3C', '#B07AF0')), ('Weather', -1.2, 2.15, ('#FFC93C', '#FF8A3C', '#8FC4E8', '#4FB4F0', '#EAF6FF', '#EAF6FF', '#EAF6FF'))):
        L = []
        for i, ch in enumerate(row): o = text(ch, (0, 0, 0), size, wood(K[i], .2, .9, .03), d=.13); o.data.font = f; o.data.bevel_depth = .06; o.data.bevel_resolution = 4; bpy.context.view_layer.update(); L.append((o, o.dimensions.x))
        x = -sum(w + .1 for _, w in L) / 2
        for i, (o, w) in enumerate(L):
            o.location = (x + w / 2, 0, z0 + .13 * math.sin(i * 2.1)); o.rotation_euler = (pi / 2, math.radians((-7, 5, -3, 6, -6, 7)[i % 6]), 0); b = text(o.data.body, (0, 0, 0), size, dark, d=.16); b.data.font = f; b.data.bevel_depth = .06; b.data.offset = .1; b.location = o.location + Vector((0, .24, 0)); b.rotation_euler = o.rotation_euler
            if row == 'Weather' and i > 3: top = z0 + size * (.36 if i == 4 else .17) + .13 * math.sin(i * 2.1); [ball((x + w * a, -.08, top), .19, SNOW_(), (1.35, 1, .62), seg=24) for a in ((.14, .32) if i == 4 else (.3, .52, .74))]
            x += w + .1
    with G(-3.9, -.1, 1.75): [line([(math.cos(a) * .78, 0, math.sin(a) * .78), (math.cos(a) * 1.08, 0, math.sin(a) * 1.08)], [.1, .05], M('#FFB52E', .35, coat=.6), 6) for a in np.arange(12) * pi / 6]; ball((0, 0, 0), .66, M('#FFD23F', .3, coat=.7), (1, .5, 1))
    with G(3.95, -.1, 1.7): [ball((x, 0, z), r_, M('#F4FAFF', .5, coat=.3), (1, .7, 1)) for x, z, r_ in ((-.55, 0, .42), (0, .22, .58), (.55, .02, .44), (0, -.1, .45))]; prism([(.1, -.35), (-.35, -1.05), (-.03, -1.05), (-.22, -1.65), (.4, -.88), (.1, -.88), (.3, -.35)], .16, M('#FFC93C', .3, coat=.6), b=.04)
LIGHT = dict(snow=((.45, .62, .95), (.86, .9, .97), .74, 1.7, (1, .9, .82)), autumn=((.42, .6, .95), (.98, .86, .7), .72, 3.3, (1, .86, .66)), school=((.36, .6, 1), (.95, .93, .86), .85, 3.2, (1, .92, .8)), rain=((.42, .5, .66), (.62, .68, .78), .8, 1.3, (.86, .92, 1)),
             windy=((.5, .62, .8), (.86, .86, .84), .8, 1.9, (1, .93, .84)), beach=((.24, .58, 1), (1, .93, .78), .92, 3.9, (1, .94, .8)), party=((.4, .62, 1), (1, .88, .84), .84, 3.0, (1, .9, .8)), night=((.12, .16, .42), (.3, .28, .5), .62, .7, (.62, .72, 1)))
SM = dict(cock=(-1.9, 1.95, -.45, 2.95), pole=(-.95, .95, -1.05, .1), ice=(-1.85, 1.85, -.1, 5.5), logo=(-5.6, 5.4, -2.6, 3.3))
if __name__ == '__main__':
    out, k, v, w, n = os.path.abspath(sys.argv[1]), sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]); os.makedirs(out, exist_ok=True); s = scene(w, n); s.view_settings.view_transform = 'Khronos PBR Neutral'; s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .06; s.render.film_transparent = True; random.seed(1)
    if k in SM:
        x0, x1, z0, z1 = SM[k]; globals()[k](); s.render.resolution_x, s.render.resolution_y = w, round(w * (z1 - z0) / (x1 - x0)); sky((.92, .95, 1), (.98, .88, .82), .72); sun((math.radians(46), math.radians(-14), math.radians(-24)), 2.7, .3, (1, .95, .87)); name = k
        d = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', d); bpy.context.collection.objects.link(c); c.location, c.rotation_euler = ((x0 + x1) / 2, -20, (z0 + z1) / 2), (pi / 2, 0, 0); d.type = 'ORTHO'; d.ortho_scale = max(x1 - x0, z1 - z0); s.camera = c
    else:
        q = VIEW[v]; snow = k == 'snow'; (scene_(snow, v == 'wide') if k in ('snow', 'autumn') else __import__('scenes').build(k, v == 'wide', globals())); s.render.resolution_x, s.render.resolution_y = w, round(w * q['h'] / q['w']); name = f'{k}-{v}'
        for m, p in GLOW.get('street', []): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = p
        daylight(*LIGHT[k])
        e = math.radians(EL); t = Vector((0, 0, q['cz'])); c = kit.camera(tuple(t + Vector((0, -math.cos(e), math.sin(e))) * DIST), tuple(t), lens=36 * DIST / max(q['w'], q['h'])); c.data.sensor_fit = 'AUTO'; c.data.clip_end = 300; s.camera = c
        bpy.context.view_layer.update(); H = s.render.resolution_y; f = lambda p: [round(p.x * w), round((1 - p.y) * H)]; P = {k: f(wcv(s, c, Vector(P_[k]))) for k in P_}; json.dump(dict(w=w, h=H, feet=P['feet'], u=P['unit'][0] - P['feet'][0], cock=P['cock']), open(f'{out}/{v}.json', 'w'))
    s.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True); print('bitti', name, flush=True)
