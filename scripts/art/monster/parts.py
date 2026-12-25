"""Monster Lab: canavarın parçaları (bpy 5.x). Her parça ayrı bir sprite'tır; oyun onları kukla gibi birleştirir.
Renk oyunda verilir: her boyanan parça iki kez çekilir (renk 0 ve renk .5, doğrusal ışık değerleriyle). Işık renkle doğrusal
arttığı için oyun bu ikisinden her rengi çekimin kendisi kadar doğru üretir (games/monster/tint.ts).
python parts.py CIKTI [px/birim örnek] [parça,parça]"""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'clock')); sys.path.insert(0, os.path.join(HERE, '..', 'words'))
import fast
from wk import *
import kit
TINT = [0.0]
_t = {}
def tint(mult=1.0, add=0.0, rough=.5, coat=.25, sheen=.25, bump=.0, attr=False, sc=26):
    """Rengi TINT*mult+add olan malzeme. attr: çarpan ve ek, ağın 'Col' renginden (r, g) gelir."""
    k = (mult, add, rough, coat, sheen, bump, attr)
    if k in _t: return _t[k]
    v = TINT[0] * mult + add; m = mat('t%d' % len(_t), (v, v, v), rough, 0, coat, sheen=sheen); n, l, p = kit.nodes(m)
    if attr:
        a = n.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; s = n.new('ShaderNodeSeparateColor'); l.new(a.outputs['Color'], s.inputs[0])
        q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; q.inputs[1].default_value = TINT[0]; l.new(s.outputs[0], q.inputs[0]); l.new(s.outputs[1], q.inputs[2]); l.new(q.outputs[0], p.inputs['Base Color'])
    if bump:
        tc = n.new('ShaderNodeTexCoord'); t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value, t.inputs['Detail'].default_value = sc, 5; l.new(tc.outputs['Object'], t.inputs['Vector'])
        b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = bump, .03; l.new(t.outputs['Fac'], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal'])
    _t[k] = m; return m
soft = lambda x: (lambda t: t * t * (3 - 2 * t))(max(0.0, min(1.0, x)))

# ---- gövdeler: tabanı z=0'da; yarı genişlik eğrisi ----------------------
def smooth(pts, n=72):
    """(z, r) denetim noktalarından Catmull-Rom eğrisi."""
    P = [pts[0]] + list(pts) + [pts[-1]]; out = []; m = len(pts) - 1
    for i in range(n + 1):
        t = i / n * m; k = min(m - 1, int(t)); f = t - k; a, b, c, d = (np.array(P[k + j], float) for j in range(4))
        out.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return np.array(out)
def egg(h, w, low=.42, p=2.0, q=2.0):
    """Altı ve üstü farklı yuvarlaklıkta süper elips: low, en geniş yerin yüksekliği (0..1)."""
    o = []
    for i in range(181):
        a = -pi / 2 + pi * i / 180; s, c = math.sin(a), math.cos(a); e = p if s < 0 else q; z = low * h + (math.copysign(abs(s) ** (2 / e), s)) * (low * h if s < 0 else (1 - low) * h); o.append((z, w * max(0, c) ** (2 / e)))
    return np.array(o)
SHAPE = {
    'pear': lambda: smooth([(0, 0), (.0, .6), (.16, .98), (.62, 1.18), (1.1, 1.08), (1.5, .9), (1.9, .83), (2.22, .66), (2.42, .34), (2.47, 0)], 150),
    'ball': lambda: egg(2.2, 1.17, .47, 2.35, 2.05),
    'bean': lambda: smooth([(0, 0), (.0, .5), (.2, .84), (.7, .94), (1.4, .87), (2.05, .86), (2.5, .68), (2.7, .34), (2.76, 0)], 150),
    'gum': lambda: egg(2.0, 1.24, .5, 3.6, 2.9),
}
def body(kind):
    prof = SHAPE[kind](); n = 300; A = np.zeros((n, len(prof), 3)); C = np.zeros((n, len(prof), 3)); H = prof[-1][0]; r = random.Random(7)
    spots = {'pear': [(-.9, .62, .22), (-.72, 1.0, .13), (-1.0, .98, .09), (.92, .5, .17), (.95, .86, .1), (.42, 2.02, .15), (.2, 2.24, .08)], 'gum': [(.86, 1.62, .2), (1.08, 1.32, .11), (.62, 1.84, .09), (-1.0, .5, .16), (-.86, .26, .1)]}.get(kind, [])
    for i in range(n):
        a = i / n * 2 * pi
        for j, (z, rr) in enumerate(prof):
            rr = max(0, rr); x, y = math.cos(a) * rr, math.sin(a) * rr * .86; A[i, j] = (x, y, z); mul, add = 1.0, 0.0
            if y < 0:
                if kind in ('pear', 'ball', 'bean'):   # açık renk karın
                    q = math.hypot(x / (.64 if kind != 'bean' else .5), (z - H * .19) / (H * .17)); k = 1 - soft((q - .9) / .13); mul, add = 1 - .08 * k, .17 * k
                if kind == 'gum': q = math.hypot(x / .74, (z - H * .19) / (H * .17)); k = 1 - soft((q - .9) / .13); mul, add = 1 - .08 * k, .17 * k
                for sx, sz, sr in spots: k = 1 - soft((math.hypot(x - sx, z - sz) - sr) / .035); mul *= 1 - .3 * k
            if kind in ('ball', 'bean'):   # sırttan gelen koyu çizgiler, yalnız yanlarda
                for zz in ((1.15, 1.45, 1.75) if kind == 'ball' else (1.25, 1.6, 1.95, 2.3)): k = (1 - soft((abs(z - zz + .1 * abs(x)) - .055) / .03)) * soft((abs(x) / max(rr, .01) - .74 + .06 * math.sin(zz * 9)) / .05); mul *= 1 - .3 * k
            C[i, j] = (mul, add, 0)
    o = kit.grid('body', A, tint(rough=.55, coat=.18, sheen=.35, bump=.16, attr=True), C, close_u=True); me = o.data; 
    return o
# ---- uzuvlar -----------------------------------------------------------
T_ = lambda **k: tint(**{**dict(rough=.55, coat=.18, sheen=.35, bump=.14), **k})
def limb(pts, m, seg=40, n=48):
    """(x, y, z, r) noktalarından pürüzsüz, ucu yuvarlak boru."""
    P = smooth_nd(pts, n)
    rows = []
    for i in range(len(P)):
        t = P[min(i + 1, len(P) - 1), :3] - P[max(0, i - 1), :3]; t /= np.linalg.norm(t); rows.append((P[i, :3], t, P[i, 3]))
    c, t, r = rows[-1]; cap = [(c + t * r * math.sin(a), t, r * math.cos(a)) for a in np.linspace(0, pi / 2, 10)[1:]]; c, t, r = rows[0]; cap0 = [(c - t * r * math.sin(a), t, r * math.cos(a)) for a in np.linspace(pi / 2, 0, 10)[:-1]]; rows = cap0 + rows + cap
    A = np.zeros((seg, len(rows), 3)); up = np.array((0, 1.0, 0))
    for j, (c, t, r) in enumerate(rows):
        u = np.cross(t, up); u /= np.linalg.norm(u) + 1e-9; v = np.cross(u, t)
        for i in range(seg): a = i / seg * 2 * pi; A[i, j] = c + (u * math.cos(a) + v * math.sin(a)) * r
    return kit.grid('limb', A, m, close_u=True)
def smooth_nd(pts, n):
    P = [np.array(p, float) for p in pts]; P = [2 * P[0] - P[1]] + P + [2 * P[-1] - P[-2]]; m = len(pts) - 1; out = []
    for i in range(n + 1):
        t = i / n * m; k = min(m - 1, int(t)); f = t - k; a, b, c, d = P[k:k + 4]; out.append(.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return np.array(out)
def arm():
    """Omuz (0,0), el sağda. Oyun kolu parça parça bükerek sallar."""
    m = T_(); limb([(0, 0, 0, .25), (.35, 0, 0, .215), (.75, 0, 0, .19), (1.02, 0, 0, .19)], m); ball((1.19, -.02, 0), .285, m, (1, .82, .98))
    for a, r, L in ((38, .125, .26), (0, .13, .32), (-38, .125, .26)): t = math.radians(a); limb([(1.2 + math.cos(t) * .1, -.04, math.sin(t) * .13, r), (1.2 + math.cos(t) * (.1 + L), -.05, math.sin(t) * (.13 + L), r * .95)], m)
    limb([(1.08, -.12, .16, .115), (1.03, -.16, .36, .108)], m)
def leg():
    """Kalça (0,0), ayak aşağıda."""
    m = T_(); limb([(0, 0, .1, .27), (0, 0, -.25, .235), (0, 0, -.55, .22)], m); ball((0, -.14, -.66), .32, m, (1.02, 1.3, .62)); l = tint(.8, .24, .4, .4, .2)
    for x in (-.2, 0, .2): ball((x, -.49 + abs(x) * .22, -.64), .1, l, (1, .8, .95), seg=24)
def tail(long):
    """Kök (0,0), uç sağda."""
    m = T_(); d = T_(mult=.66)
    if long:
        limb([(-.1, 0, 0, .23), (.4, 0, 0, .2), (1.1, 0, 0, .155), (1.9, 0, 0, .125), (2.3, 0, 0, .12)], m); ball((2.5, 0, 0), .27, d, (1.12, .9, 1)); [torus((x, 0, 0), r, .035, d, (0, 90, 0)) for x, r in ((.55, .165), (1.0, .14), (1.45, .12), (1.9, .105))]
    else: limb([(-.1, 0, 0, .27), (.2, 0, 0, .25), (.46, 0, 0, .19)], m); ball((.62, 0, 0), .23, d, (1.05, .9, 1))
def ear():
    """Kök (0,0), yukarı doğru; içi açık renk."""
    n, k = 56, 26; A = np.zeros((n, k, 3)); C = np.zeros((n, k, 3)); W, H = .44, 1.08
    for s in (0, 1):   # arka kabuk ve içi
        for i in range(n):
            a = i / n * 2 * pi
            for j in range(k):
                t = j / (k - 1); f = t * (1 if not s else .7); px = math.sin(a) * W * (1 - .30 * max(0, -math.cos(a)) ** 1.4); pz = -math.cos(a) * -H / 2; q = f
                x = px * q; z = H / 2 + math.cos(a) * (H / 2) * q + (0 if not s else .0); y = (.17 * math.sqrt(max(0, 1 - q * q)) if not s else 0)
                A[i, j] = (x, y if not s else -.13 * math.sqrt(max(0, 1 - q * q)), z); C[i, j] = (1, 0, 0)
        if not s: kit.grid('ear', A, tint(rough=.55, coat=.18, sheen=.35, bump=.14, attr=True), C, close_u=True); B = A.copy(); B[..., 1] *= -1.0; B[..., 1] -= .0; kit.grid('ear', B, tint(rough=.55, coat=.18, sheen=.35, bump=.14, attr=True), C, close_u=True)
        else:
            for i in range(n):
                for j in range(k): A[i, j, 1] = -.175 - .015 * math.cos(j / (k - 1) * pi / 2); A[i, j, 2] -= .02
            kit.grid('in', A, tint(.85, .2, .6, .1, .3), close_u=True)
def horn():
    """Kök (0,0), hafif eğri, halkalı."""
    P = smooth_nd([(0, 0, -.38, .13), (0, 0, -.3, .24), (0, 0, -.12, .3), (.0, 0, .2, .26), (.03, 0, .52, .18), (.1, 0, .84, .09), (.16, 0, 1.0, .05)], 60); seg = 44; A = np.zeros((seg, 61, 3)); C = np.zeros((seg, 61, 3))
    for j, (x, y, z, r) in enumerate(P):
        w = (z + .02) * 6.6; rib = .5 + .5 * math.cos(w * 2 * pi / 1.0) if False else abs(math.sin(z * 11.5)); rr = r * (.93 + .09 * rib)
        for i in range(seg): a = i / seg * 2 * pi; A[i, j] = (x + math.cos(a) * rr, math.sin(a) * rr, z); t = soft((z - .7) / .1); C[i, j] = ((.72 + .28 * rib) * (1 - .55 * t), .42 * t, 0)
    kit.grid('horn', A, tint(rough=.3, coat=.6, sheen=0, attr=True), C, close_u=True); ball((.162, 0, 1.0), .052, tint(.4, .42, .3, .6, 0), seg=16)
def nose(): ball((0, 0, 0), .3, tint(rough=.28, coat=.9, sheen=0), (1.16, .9, .96)); 
def hair(style):
    """Tepe (0,0)."""
    r = random.Random(5); ms = [tint(rough=.5, coat=.3, sheen=.4), tint(.8, 0, .5, .3, .4), tint(1, .035, .5, .3, .4)]
    if style == 'spike':
        for k, (row, y, L) in enumerate(((7, .14, .86), (6, -.02, .74), (5, -.18, .55))):
            for i in range(row):
                u = (i / (row - 1) - .5) * 2; a = u * 1.05 + r.uniform(-.05, .05); q = L * (1 - .2 * abs(u)) * r.uniform(.93, 1.07); x = u * .5; z = -.02 - .2 * u * u; dx, dz = math.sin(a), math.cos(a)
                limb([(x, y, z - .14, .15), (x + dx * q * .45, y - .03, z + dz * q * .45, .15), (x + dx * q * .8 + .03, y - .05, z + dz * q * .8, .085), (x + dx * q + .07, y - .05, z + dz * q, .03)], ms[(i + k) % 3], 20)
    elif style == 'curl':
        for k, (row, y, R_, rr) in enumerate(((9, .1, .62, .2), (7, -.04, .5, .22), (5, -.16, .3, .2))):
            for i in range(row):
                u = (i / (row - 1) - .5) * 2; a = u * 1.5; q = r.uniform(.92, 1.08); ball((math.sin(a) * (R_ + .06) * q, y, -.2 + math.cos(a) * R_ * q + .06 * k), rr * r.uniform(.9, 1.12), ms[(i + k) % 3], seg=24)
        for i in range(12): a = r.uniform(-1.4, 1.4); q = r.uniform(.55, .72); ball((math.sin(a) * q, -.1, -.14 + math.cos(a) * q * .92), r.uniform(.09, .13), ms[i % 3], seg=18)
    else:   # ortadan ayrılan, iki yana dökülen kalın tutamlar
        for k, (y, sp, dr) in enumerate(((.14, 1.0, .5), (.0, .86, .38), (-.14, .7, .2), (-.24, .5, .02))):
            for d in (-1, 1): limb([(d * .03, y * .7, .2 + .05 * k, .11), (d * sp * .42, y - .02, .34 + .02 * k, .19), (d * sp * .8, y - .04, .16 - .04 * k, .185), (d * sp * .98, y - .05, -.12 - dr * .5, .14), (d * sp * 1.04, y - .06, -.28 - dr, .045)], ms[(k + (d > 0)) % 3], 26)
        limb([(0, -.05, .3, .1), (-.06, -.06, .52, .09), (.06, -.07, .7, .07), (.2, -.07, .72, .03)], ms[0], 20); limb([(.02, -.05, .3, .09), (.1, -.06, .46, .08), (.26, -.07, .52, .025)], ms[2], 20)
# ---- yüz ----------------------------------------------------------------
def eye():
    """Göz yuvası (boyanan halka) ve ak; bebek ayrı sprite'tır."""
    torus((0, 0, 0), .315, .075, tint(.86, 0, .45, .4, .2), (90, 0, 0)); ball((0, .06, 0), .32, M('#FFFDF6', .12, coat=1), (1, .62, 1), seg=64)
def lid(): torus((0, 0, 0), .315, .075, tint(.86, 0, .45, .4, .2), (90, 0, 0)); ball((0, .06, 0), .328, tint(.95, 0, .5, .3, .3), (1, .72, 1), seg=64)
def iris():
    n, k = 64, 24; A = np.zeros((n, k, 3)); C = np.zeros((n, k, 3)); R0 = .215
    for i in range(n):
        a = i / n * 2 * pi
        for j in range(k): q = j / (k - 1); A[i, j] = (math.cos(a) * R0 * q, -.06 * math.sqrt(max(0, 1 - q * q * .97)), math.sin(a) * R0 * q); rim = soft((q - .84) / .12); C[i, j] = ((1.12 + .12 * math.sin(a * 17) * q) * (1 - .62 * rim), .02 * (1 - rim), 0)
    kit.grid('iris', A, tint(rough=.25, coat=1, sheen=0, attr=True), C, close_u=True); ball((0, -.045, 0), .112, M('#15131C', .1, coat=1), (1, .3, 1), seg=40); w = M('#FFFFFF', .3, emit=1.4); ball((-.075, -.1, .085), .05, w, (1, .3, 1), seg=24); ball((.07, -.095, -.07), .024, w, (1, .3, 1), seg=16)
LIP, DARK, TON = '#C24A55', '#5B1626', '#F2788A'
def curve(w, d, n=25): return [(u * w, d * u * u) for u in np.linspace(-1, 1, n)]
def tubes(p, r, c, y=-.02, m=None): line([(x, y, z) for x, z in p], [r * (.62 + .38 * min(1, 6 * min(i, len(p) - 1 - i) / len(p))) for i in range(len(p))], m or M(c, .35, coat=.5), 10)
def outline(kind):
    """Ağız deliğinin çizgisi (x, z); üst dudağın ortası (0,0)."""
    if kind == 'open': up = curve(.5, .1); lo = [(math.cos(a) * .5, .1 - .56 * abs(math.sin(a)) ** .8) for a in np.linspace(0, -pi, 40)]; return up + lo[1:-1]
    if kind == 'oh': return [(math.cos(a) * .17, -.2 + math.sin(a) * .2) for a in np.linspace(pi, -pi, 48, endpoint=False)]
    if kind == 'grump': return [(x, z) for x, z in [(u * .42, -.13 * u * u) for u in np.linspace(-1, 1, 21)]] + [(u * .46, -.13 * u * u - .2 - .02 * (1 - u * u)) for u in np.linspace(1, -1, 21)]
def cavity(kind):
    p = outline(kind); prism(p, .06, M(DARK, .5), loc=(0, .03, 0), b=.0)
    if kind == 'open': 
        o = ball((0, .0, -.44), .3, M(TON, .4, coat=.6), (.95, .14, .62), seg=40)
def lips(kind):
    if kind in ('open', 'oh', 'grump'): p = outline(kind); p = p + p[:2]; line([(x, -.01, z) for x, z in p], .062 if kind != 'oh' else .06, M(LIP, .35, coat=.5), 10)
    elif kind == 'smile': tubes(curve(.5, .28), .068, LIP); [ball((s * .515, -.02, .29), .085, M(LIP, .35, coat=.5), seg=20) for s in (-1, 1)]
    elif kind == 'sad': tubes(curve(.42, -.24), .066, LIP); [ball((s * .425, -.02, -.25), .08, M(LIP, .35, coat=.5), seg=20) for s in (-1, 1)]
    elif kind == 'tongue': ball((.14, -.05, -.13), .17, M(TON, .4, coat=.6), (.92, .35, 1.25), (0, -10, 0), seg=40); line([(.14, -.115, .02), (.15, -.125, -.1), (.165, -.11, -.2)], .012, M('#D9566B', .5)); tubes(curve(.5, .28), .068, LIP); [ball((s * .515, -.02, .29), .085, M(LIP, .35, coat=.5), seg=20) for s in (-1, 1)]
def tooth(): 
    o = box((0, 0, -.12), (.2, .13, .3), M('#FFFBEA', .18, coat=.8), b=.07); o.modifiers[0].segments = 5
# ---- liste: ad -> (çizen, x0, x1, z0, z1 birim, boyanır mı) ---------------
def B(k): p = SHAPE[k](); return (-1.32, 1.32, -.12, float(p[-1][0]) + .12)
PARTS = {**{'body_' + k: (lambda k=k: body(k), *B(k), True) for k in SHAPE},
    'arm': (arm, -.32, 1.86, -.62, .66, True), 'leg': (leg, -.42, .42, -.95, .42, True), 'tail_long': (lambda: tail(True), -.4, 2.88, -.36, .36, True), 'tail_short': (lambda: tail(False), -.42, .95, -.36, .36, True),
    'ear': (ear, -.56, .56, -.12, 1.2, True), 'horn': (horn, -.38, .38, -.45, 1.12, True), 'nose': (nose, -.42, .42, -.36, .36, True),
    'hair_spike': (lambda: hair('spike'), -1.2, 1.2, -.5, .98, True), 'hair_curl': (lambda: hair('curl'), -1.0, 1.0, -.55, .9, True), 'hair_mop': (lambda: hair('mop'), -1.25, 1.25, -.95, .9, True),
    'eye': (eye, -.43, .43, -.43, .43, True), 'lid': (lid, -.43, .43, -.43, .43, True), 'iris': (iris, -.25, .25, -.25, .25, True),
    'tooth': (tooth, -.16, .16, -.33, .09, False), **{'c_' + k: (lambda k=k: cavity(k), -.62, .62, -.6, .4, False) for k in ('open', 'oh', 'grump')}, **{'m_' + k: (lambda k=k: lips(k), -.62, .62, -.6, .4, False) for k in ('open', 'oh', 'grump', 'smile', 'sad', 'tongue')}}
def lights():
    kit.sky((.93, .96, 1), (.86, .80, .76), .62)
    def ar(loc, size, e, c):
        d = bpy.data.lights.new('a', 'AREA'); d.energy, d.size, d.color = e, size, c; o = bpy.data.objects.new('a', d); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (-Vector(loc) + Vector((0, 0, .8))).to_track_quat('-Z', 'Y').to_euler()
    ar((-3.6, -6.5, 7), 3.2, 620, (1, .95, .87)); ar((5.5, 3.5, 4.5), 3, 420, (.85, .93, 1)); ar((5, -6, 1.5), 5, 90, (1, .88, .8))
def shoot_part(name, ppu, n, path):
    f, x0, x1, z0, z1, _ = PARTS[name]; w, h = round((x1 - x0) * ppu), round((z1 - z0) * ppu); s = reset(w, h, n); kit_m(); s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .03; s.view_settings.view_transform = 'Standard'; lights(); f()
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam); cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(w, h) / ppu; cam.location, cam.rotation_euler = ((x0 + x1) / 2, -30, (z0 + z1) / 2), (pi / 2, 0, 0); s.camera = cam
    s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_mode = 'RGBA'; s.render.image_settings.color_depth = '32'; s.render.filepath = path[:-4] + '.exr'; bpy.ops.render.render(write_still=True); save(path)
def save(path):
    """EXR yerine sıkıştırılmış yarım duyarlıklı dizi: öteki araçlar Blender istemesin. Doğrusal ışık, önceden çarpılmış saydamlık."""
    e = path[:-4] + '.exr'; i = bpy.data.images.load(e); i.colorspace_settings.name = 'Non-Color'; a = np.empty(len(i.pixels), 'f4'); i.pixels.foreach_get(a); np.savez_compressed(path, a=a.reshape(i.size[1], i.size[0], 4)[::-1].astype('f2')); os.remove(e)
def kit_m():
    import wk; wk._m.clear(); _t.clear()
if __name__ == '__main__':
    import time
    out = os.path.abspath(sys.argv[1]); ppu = int(sys.argv[2]) if len(sys.argv) > 2 else 120; n = int(sys.argv[3]) if len(sys.argv) > 3 else 16; only = sys.argv[4].split(',') if len(sys.argv) > 4 else list(PARTS); os.makedirs(out, exist_ok=True)
    for name in only:
        for k, t in (('0', 0.0), ('5', .5)) if PARTS[name][5] else (('0', 0.0),):
            p = f'{out}/{name}.{k}.npz'
            if os.path.exists(p) and len(sys.argv) < 5: continue
            t0 = time.time(); TINT[0] = t; shoot_part(name, ppu, n, p); print(name, k, round(time.time() - t0, 1), flush=True)
