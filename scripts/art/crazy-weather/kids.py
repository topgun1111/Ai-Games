"""Crazy Weather çocukları ve kıyafetleri (bpy 5.x): python kids.py CIKTI [ölçek örnek] [ad,ad]
Kamera tam önden, paralel bakar. Birim: başın yarıçapı; ayak tabanı z=0, başın merkezi z=3.2.
Bütün katmanlar aynı gövdeye göre çizilir; örtülen yerler (holdout) boş kalır, oyun katmanları üst üste koyar.
Kol kendi omzuna (0,0) göre aşağı sarkar; oyun onu döndürür, öteki kol aynasıdır."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../achoo', HERE + '/../clock']
from town import *
import town, time
from toys import vinyl, fuse, pill, soft, ap
HZ, HIP, SHX, SHZ = 3.2, 1.12, .6, 2.06
SKIN = dict(can=('#F3BE93', '#DD9068'), elif_=('#F8CFAE', '#E79E80'))
HAIR = dict(can='#3A2418', elif_='#8A4320')

# ---- kumaş ----------------------------------------------------------------
def img(name, a, linear=False):
    h, w = a.shape[:2]; i = bpy.data.images.new(name, w, h, alpha=False, float_buffer=False); i.colorspace_settings.name = 'Non-Color' if linear else 'sRGB'
    b = np.ones((h, w, 4), 'f4'); b[..., :3] = a[..., None] if a.ndim == 2 else a; i.pixels.foreach_set(b[::-1].ravel()); i.pack(); return i
def hexv(c): return np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)], 'f4')
_k = {}
def knit(pattern, cols, ru=1, rv=1, s=22, rough=.95):
    """Örgü: her ilmek bir V. pattern: ilmeklerin renk numarası (satır, sütun); ru, rv: dokunun tekrarı."""
    key = (str(pattern), str(cols), ru, rv)
    if key in _k: return _k[key]
    p = np.array(pattern); R_, C_ = p.shape; H, W = R_ * s, C_ * s; y, x = np.mgrid[0:H, 0:W].astype('f4') / s
    best = np.zeros((H, W), 'f4'); idx = np.zeros((H, W), int); rng = np.random.default_rng(3); tone = rng.uniform(.93, 1.05, (R_, C_)); T = np.ones((H, W), 'f4')
    for dr in (-1, 0, 1):
        r = np.floor(y).astype(int) + dr
        for side in (-1, 1):
            c = np.floor(x).astype(int); u = x - c - .5; v = y - r - .5              # damla biçimli yarım ilmek
            a = .42 * side; cu, cv = .235 * side, 0; du, dv = u - cu, v - cv; q = du * math.cos(a) + dv * math.sin(a); t = -du * math.sin(a) + dv * math.cos(a)
            h = np.clip(1 - (q / .25) ** 2 - (t / .82) ** 2, 0, None) ** .5 * (1 + .1 * np.sin((t * 3 + q * 5 * side) * 7)); m = h + .02 * dr > best; best = np.where(m, h, best); rr = r % R_; idx = np.where(m, p[rr, c % C_], idx); T = np.where(m, tone[rr, c % C_], T)
    pal = np.array([hexv(c) for c in cols]); col = pal[idx] * (.5 + .5 * np.clip(best * 1.4, 0, 1))[..., None] * T[..., None]
    m = mat('knit', (1, 1, 1), rough, sheen=.6); n, l, b = kit.nodes(m); uv = n.new('ShaderNodeUVMap'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (ru, rv, 1); l.new(uv.outputs[0], mp.inputs['Vector'])
    tc = n.new('ShaderNodeTexImage'); tc.image = img('kc', col.clip(0, 1)); th = n.new('ShaderNodeTexImage'); th.image = img('kh', best.clip(0, 1), True)
    for t in (tc, th): l.new(mp.outputs[0], t.inputs['Vector'])
    l.new(tc.outputs['Color'], b.inputs['Base Color']); bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = .9, .035; l.new(th.outputs['Color'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal']); _k[key] = m; return m
def cloth(c, rough=.85, weave=60, bump=.25, crease=.3, sheen=.3, coat=0, c2=None):
    """Dokuma kumaş: ince doku ve yumuşak kırışık."""
    L = lin(c); m = mat('cloth', L, rough, 0, coat, sheen=sheen); n, l, b = kit.nodes(m); tc = n.new('ShaderNodeTexCoord')
    a, d = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value, a.inputs['Detail'].default_value = weave, 3; d.inputs['Scale'].default_value, d.inputs['Detail'].default_value = 2.6, 2
    for t in (a, d): l.new(tc.outputs['Object'], t.inputs['Vector'])
    b1, b2 = n.new('ShaderNodeBump'), n.new('ShaderNodeBump'); b1.inputs['Strength'].default_value, b1.inputs['Distance'].default_value = bump, .012; b2.inputs['Strength'].default_value, b2.inputs['Distance'].default_value = crease, .16
    l.new(a.outputs['Fac'], b1.inputs['Height']); l.new(d.outputs['Fac'], b2.inputs['Height']); l.new(b1.outputs['Normal'], b2.inputs['Normal']); l.new(b2.outputs['Normal'], b.inputs['Normal'])
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = .32, .68; e[0].color = (*[v * .84 for v in L], 1); e[1].color = (*(lin(c2) if c2 else [min(1, v * 1.1) for v in L]), 1); l.new((a if c2 else d).outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], b.inputs['Base Color']); return m
def stripes(cs, n, rough=.8):
    """v boyunca eşit çizgiler."""
    k = len(cs) * 24; a = np.zeros((k, 8, 3), 'f4')
    for i, c in enumerate(cs): a[i * 24:(i + 1) * 24] = hexv(c)
    m = mat('st', (1, 1, 1), rough, sheen=.3); nd, l, b = kit.nodes(m); uv = nd.new('ShaderNodeUVMap'); mp = nd.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (1, n, 1); t = nd.new('ShaderNodeTexImage'); t.image = img('s', a); l.new(uv.outputs[0], mp.inputs['Vector']); l.new(mp.outputs[0], t.inputs['Vector']); l.new(t.outputs['Color'], b.inputs['Base Color'])
    tc = nd.new('ShaderNodeTexCoord'); no = nd.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 3; bp = nd.new('ShaderNodeBump'); bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = .25, .1; l.new(tc.outputs['Object'], no.inputs['Vector']); l.new(no.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal']); return m
def skin_grid(P, m, close=True):
    """kit.grid ve uv: u çevre, v boy."""
    U, V, _ = P.shape; o = kit.grid('g', P, mm(m), close_u=close); uv = o.data.uv_layers.new(name='uv'); c = []
    for i in range(U if close else U - 1):
        for j in range(V - 1): c += [(i / U, j / (V - 1)), ((i + 1) / U, j / (V - 1)), ((i + 1) / U, (j + 1) / (V - 1)), (i / U, (j + 1) / (V - 1))]
    uv.data.foreach_set('uv', np.array(c, 'f4').ravel()); return o
def turn(prof, m, sy=.76, f=None, n=160, thick=.03, at=(0, 0)):
    """Oval gövdeli giysi: (r, z) profili; f(a, z): yarıçapa eklenen."""
    A = np.zeros((n, len(prof), 3))
    for i, a in enumerate(np.linspace(0, 2 * pi, n, endpoint=False)):
        for j, (r, z) in enumerate(prof): q = r + (f(a, z) if f else 0); A[i, j] = (at[0] + q * math.sin(a), at[1] - q * math.cos(a) * sy, z)
    o = skin_grid(A, m)
    if thick: s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness, s.offset = thick, 1
    return o
def dense(P, n=60): return soft(P, n)
def rope(pts, r, m, n=40, flat=1, tw=0):
    """uv'li boru (atkı, kol): pts orta çizgi."""
    P = np.array(soft(pts, 60) if len(pts) > 2 else pts, float); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; A = np.zeros((n, len(P), 3)); rr = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(r)), r) if isinstance(r, (list, tuple)) else np.full(len(P), r)
    for j, (p, t) in enumerate(zip(P, T)):
        s = np.cross(t, (0, 1, 0)); s /= np.linalg.norm(s) or 1; b = np.cross(s, t)
        for i, a in enumerate(np.linspace(0, 2 * pi, n, endpoint=False)): A[i, j] = p + rr[j] * (s * math.sin(a) + b * math.cos(a) * flat)
    return skin_grid(A, m)
def hold(objs):
    for o in objs: o.is_holdout = True
def under(f, *a):
    """f'nin çizdiği her şey yalnız örter."""
    old = set(bpy.data.objects); f(*a); hold([o for o in bpy.data.objects if o not in old and o.type != 'EMPTY'])
def seam(pts, c, r=.012, dash=.075):
    """Dikiş."""
    P = np.array(pts, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; n = int(d[-1] / dash)
    for i in range(n): q = [tuple(np.interp(v * dash, d, P[:, k]) for k in range(3)) for v in (i + .15, i + .4, i + .65)]; line(q, r, c, 3)

# ---- beden ----------------------------------------------------------------
TP = [(.36, 2.3), (.5, 2.2), (.6, 2.02), (.605, 1.75), (.6, 1.45), (.63, 1.2), (.62, 1.02), (.5, .92)]     # gövde (yarıçap, z)
def grow(d, top=2.3, low=.9): return [(r + d, z) for r, z in soft(TP, 60) if low <= z <= top]
def body(k): a = [cyl((0, .02, 2.32), .27, .5, '#FFFFFF', b=.02), turn(soft(TP, 60), '#FFFFFF', thick=0), ball((0, 0, 1.02), .5, '#FFFFFF', (1.1, .74, .5))]; ap(); fuse(a, vinyl(SKIN[k][0], .45, .15), .025, 6)
def legs(k):
    for q in (-1, 1): a = [*pill([(q * .3, 0, HIP), (q * .31, 0, .7), (q * .32, 0, .22)], [.27, .225, .185], '#FFFFFF')]; ap(); fuse(a, vinyl(SKIN[k][0], .45, .15), .02, 6)
def feet(k):
    for q in (-1, 1):
        s = SKIN[k][0]; a = [*pill([(q * .32, .02, .4), (q * .32, 0, .2)], [.185, .19], s), ball((q * .36, -.2, .14), .25, s, (.92, 1.45, .62))] + [ball((q * (.2 + i * .09) + (q > 0) * 0, -.53 + abs(i - 1) * .025, .1), .072 - i * .004, s) for i in range(5)]; ap(); fuse(a, vinyl(s, .45, .15), .014, 3)
def arm(k):
    s = SKIN[k][0]; a = [*pill([(0, 0, -.02), (0, 0, -.45), (0, 0, -.82)], [.2, .165, .135], s), *hand_(0, s)]; ap(); fuse(a, vinyl(s, .45, .15), .014, 4)
def hand_(d, s):
    """Kısa parmaklı el; d: eldiven kalınlığı."""
    a = [ball((0, 0, -1.0), .19 + d, s, (1, .72, 1))]
    for x, L, t in ((-.125, .13, -8), (-.045, .17, -2), (.04, .17, 4), (.12, .13, 12)): q = math.radians(t); a += pill([(x, 0, -1.08), (x + math.sin(q) * L / 2, -.01, -1.08 - L / 2), (x + math.sin(q) * L, -.03, -1.08 - L)], [.058 + d, .06 + d, .056 + d], s)
    return a + pill([(-.1, -.04, -.93), (-.19, -.07, -1.0), (-.245, -.09, -1.08)], [.07 + d, .066 + d, .058 + d], s)
def head(k):
    s, d = SKIN[k]; a = [ball((0, 0, HZ), 1, s, (1.03, .94, .97), seg=96), ball((0, -.12, HZ - .32), .8, s, (1.12, .93, .74), seg=64)]; ap(); fuse(a, vinyl(s, .42, .2), .03, 14)
    for q in (-1, 1): e = [ball((q * 1.03, .05, HZ - .06), .2, s, (.75, .5, 1.05))]; ap(); fuse(e, vinyl(s, .42, .2), .015, 5); ball((q * 1.07, -.045, HZ - .07), .11, vinyl(d, .5, .1), (.7, .35, 1.1))
    e = [ball((0, -1.0, HZ - .2), .1, s, (1.15, 1, .95))]; ap(); fuse(e, vinyl(d if k == 'x' else s, .35, .35), .01, 3)
def tone(k): L = lin(HAIR[k]); h = lambda f: '#%02X%02X%02X' % tuple(int(255 * min(1, v * f) ** (1 / 2.2)) for v in L); return [vinyl(h(f), .36, .45) for f in (1, .8, 1.35)]
def cap(m, front, side, back, t=.09):
    A = np.zeros((96, 30, 3))
    for i in range(96):
        a = i / 96 * 2 * pi; f = -math.sin(a); lim = front + (side - front) * max(0, 1 - max(0, f) * 1.5) if f > 0 else side + (back - side) * -f; th1 = math.acos(max(-1, min(1, lim)))
        for j in range(30): th = th1 * j / 29; q = 1 + t * (1 - (j / 29) ** 8); A[i, j] = (math.sin(th) * math.cos(a) * q * 1.03, math.sin(th) * math.sin(a) * .95 * q, HZ + math.cos(th) * .97 * q)
    return kit.grid('cap', A, m, close_u=True)
def lock(m, p, q, w, sag=.12, e=.02):
    p, q = Vector(p), Vector(q); o = Vector((0, 0, HZ)); mid = (p + q) / 2; mid += (mid - o).normalized() * sag; line([p, mid, q], [w * .8, w, e], m, 8)
def headhold(k): under(head, k)
def hair(k, hat=False):
    m = tone(k); headhold(k); Z = HZ
    if k == 'can':
        if not hat:
            cap(m[0], .55, .1, -.45)
            for i, x in enumerate(np.linspace(-.8, .8, 8)): lock(m[i % 3], (x * .7 - .1, -.45, Z + .92 - .3 * x * x), (x * .92 + .3, -.86 + .2 * abs(x), Z + .52 - .1 * x * x + .06 * (i % 2)), .17, .16)
            for i, x in enumerate(np.linspace(-.6, .6, 6)): lock(m[(i + 1) % 3], (x, -.1, Z + .98 - .3 * x * x), (x * 1.15 + .22, -.22, Z + 1.3 - .35 * x * x), .17, .06)
        else:
            for i, x in enumerate((-.5, -.2, .12, .44)): lock(m[i % 3], (x, -.8, Z + .62), (x + .2, -.98 + .1 * abs(x), Z + .4), .1, .05)
        for q in (-1, 1): lock(m[1], (q * .93, -.2, Z + .5), (q * 1.02, -.3, Z + .08), .12, .06)
    else:
        if not hat:
            cap(m[0], .6, .3, -.4)
            for i, x in enumerate(np.linspace(-1, 1, 12)): lock(m[i % 3], (.22 + x * .1, -.5, Z + .93), (x * .97, -.66 - .16 * (1 - x * x), Z + .5 - .38 * x * x), .15, .17, .04)
        else:
            for i, x in enumerate(np.linspace(-.8, .8, 9)): lock(m[i % 3], (x, -.72 + .1 * x * x, Z + .66), (x * 1.05, -.9 + .2 * x * x, Z + .45 - .18 * x * x), .11, .05)
        for q in (-1, 1): lock(m[1], (q * .92, -.25, Z + .5), (q * 1.03, -.34, Z - .12), .13, .06, .05)
def braids(k):
    """Örgüler: omuzdan öne iner."""
    m = tone(k)
    for q in (-1, 1):
        for i in range(10): z = HZ - .2 - i * .135; ball((q * (1.0 - .008 * i) + (-1) ** i * .062, -.42 + .012 * i, z), .165 - .005 * i, m[(0, 2)[i % 2]], (.74, .72, 1.12), (0, -(-1) ** i * 40, 0), 32)
        x, z = q * .9, HZ - 1.62; torus((x, -.32, z + .02), .08, .045, vinyl('#F2607A', .4, .3)); [ball((x + e * .11, -.4, z + .03), .085, vinyl('#F2607A', .4, .3), (1.2, .5, .8), (0, e * 25, 0)) for e in (-1, 1)]; lock(m[0], (x, -.32, z), (x + q * .03, -.34, z - .28), .1, 0)

# ---- yüz ------------------------------------------------------------------
def white():
    ball((0, 0, 0), .25, M('#FFFFFF', .12, coat=1), (1, .4, 1.16), seg=64); P = [(math.cos(a) * .262, -.03, math.sin(a) * .302) for a in np.linspace(math.radians(8), math.radians(172), 24)]
    line(P, [.018] + [.03] * 22 + [.018], M('#3A221A', .5), 8)
def iris(c, c2):
    cyl((0, 0, 0), .2, .04, M(c, .25, coat=1), (90, 0, 0), .02, seg=64).scale = (1, 1.12, 1); cyl((0, -.02, -.055), .145, .03, M(c2, .3, coat=1), (90, 0, 0), .012, seg=64); cyl((0, -.04, 0), .122, .03, M('#120C12', .15, coat=1), (90, 0, 0), .01, seg=48).scale = (1, 1.15, 1)
    ball((.075, -.08, .095), .06, M('#FFFFFF', .3, emit=1)); ball((-.06, -.08, -.08), .028, M('#FFFFFF', .3, emit=.9))
def closed(k, up=False): z = 1 if up else -1; line([(-.25, 0, -z * .05), (-.13, -.03, z * .07), (0, -.04, z * .11), (.13, -.03, z * .07), (.25, 0, -z * .05)], .035, '#40281F')
def brow(k): line([(-.2, 0, -.02), (-.06, -.02, .045), (.08, -.02, .05), (.21, 0, 0)], [.035, .055, .055, .025], tone(k)[1])
def mouth(kind):
    dark, tooth, tongue, lip = M('#6B1722', .7), M('#FFFDF6', .2, coat=.8), M('#F27A86', .4, coat=.3), M('#A8443C', .5)
    if kind == 'smile': line([(-.24, 0, .06), (-.12, -.02, -.035), (0, -.03, -.065), (.12, -.02, -.035), (.24, 0, .06)], .032, lip); return
    if kind == 'sad': line([(-.2, 0, -.07), (-.1, -.02, .025), (0, -.03, .055), (.1, -.02, .025), (.2, 0, -.07)], .032, lip); return
    P = dict(laugh=[(-.34, .12)] + [(math.cos(a) * .34, .12 + math.sin(a) * .36) for a in np.linspace(pi * 1.04, pi * 1.96, 22)] + [(.34, .12)], talk=[(math.cos(a) * .19, math.sin(a) * .13) for a in np.linspace(0, 2 * pi, 30, endpoint=False)], oh=[(math.cos(a) * .12, math.sin(a) * .16) for a in np.linspace(0, 2 * pi, 30, endpoint=False)], cold=[(-.28, .1), (.28, .1), (.31, .0), (.28, -.1), (-.28, -.1), (-.31, 0)])[kind]
    prism(P, .05, lip, loc=(0, .05, 0), b=.02); k = .9; cz = sum(p[1] for p in P) / len(P); prism([(x * k, cz + (z - cz) * k) for x, z in P], .05, dark, loc=(0, .03, 0), b=.01)
    if kind == 'laugh': prism([(-.25, .09), (.25, .09), (.22, .0), (-.22, .0)], .05, tooth, loc=(0, 0, 0), b=.02); ball((0, 0, -.15), .14, tongue, (1.15, .2, .55))
    if kind == 'cold': [prism([(x - .036, z0), (x + .036, z0), (x + .036, z0 + .078), (x - .036, z0 + .078)], .05, tooth, loc=(0, 0, 0), b=.014) for z0 in (-.086, .006) for x in np.arange(-.2, .21, .08)]

# ---- kıyafetler -----------------------------------------------------------
def sleeve(m, r, z1, f=None, cuff=None):
    """Omuzdan sarkan kol."""
    P = [(r[0] * .55, .2), (r[0] * .9, .1), (r[0], -.05)] + [(np.interp(t, np.linspace(0, 1, len(r)), r), -.05 + (z1 + .05) * t) for t in np.linspace(.08, 1, 26)]; return turn(P, m, 1, f, 72, .02)
SNOW = [[0, 0, 0, 1, 0, 0, 0, 0], [0, 1, 0, 1, 0, 1, 0, 0], [0, 0, 1, 1, 1, 0, 0, 0], [1, 1, 1, 0, 1, 1, 1, 0], [0, 0, 1, 1, 1, 0, 0, 0], [0, 1, 0, 1, 0, 1, 0, 0], [0, 0, 0, 1, 0, 0, 0, 0], [0] * 8]
def fair(): return [[0] * 8, [2, 0] * 4, [1] * 8, [0, 2] * 4, [0] * 8] + SNOW + [[2, 0] * 4, [1] * 8, [0, 2] * 4] + [[0] * 8] * 3
PAL = dict(can=dict(coat=('#DB3B2F', '#8E1F1B', '#F4E6CF'), jumper=('#27508F', '#FFF6E4', '#F2B23A'), scarf=('#F2B23A', '#FFF6E4'), hat=('#1F8F8A', '#FFF6E4', '#F2B23A'), gloves=('#3F9A48', '#FFF6E4')),
           elif_=dict(coat=('#7447C4', '#472788', '#FFF1DE'), jumper=('#D9466F', '#FFF6E4', '#7ED0C8'), scarf=('#2FA7B8', '#FFF6E4'), hat=('#F0A21E', '#FFF6E4', '#D9466F'), gloves=('#E4527C', '#FFF6E4')))
def rib(n, d): return lambda a, z: d * math.cos(a * n)
def jumper_t(k):
    c = PAL[k]['jumper']; p = fair(); turn(grow(.055, 2.16, 1.02), knit(p, c, 6, 1.0)); z0 = 1.02; turn([(.66, 1.09), (.69, 1.04), (.685, .94), (.65, .88)], knit([[0]], c, 60, 5), .78, rib(44, .014)); turn([(.45, 2.1), (.47, 2.18), (.43, 2.28), (.38, 2.31)], knit([[0]], c, 44, 6), .85, rib(32, .013))
def jumper_a(k): c = PAL[k]['jumper']; sleeve(knit(fair()[:12], c, 2, 2), (.27, .25, .215), -.8); turn([(.2, -.76), (.215, -.8), (.21, -.92), (.18, -.95)], knit([[0]], c, 22, 6), 1, rib(18, .01), 90)
def puff(n, d, z0, z1): return lambda a, z: d * abs(math.sin((z - z0) / (z1 - z0) * n * pi)) ** .55 + .012 * math.sin(a * 9 + z * 21) + .009 * math.sin(a * 17 - z * 13)
def nylon(c): return cloth(c, .36, 90, .08, .5, .25, .35)
def fluff(pts, r, c, seed=1, n=70, w=.09):
    """Kürk ya da ponpon: küçük tüy yumakları."""
    g = random.Random(seed); m = [cloth(c, 1, 34, .9, 0, 1), cloth('#FFFFFF', 1, 34, .9, 0, 1)]; P = np.array(pts, float)
    for i in range(n): p = P[int(i / n * len(P))]; v = Vector((g.gauss(0, 1), g.gauss(0, 1), g.gauss(0, 1))).normalized(); ball(tuple(Vector(p) + v * r), g.uniform(.7, 1.15) * w, m[i % 4 == 0], (1, 1, g.uniform(.8, 1.2)), seg=14)
def coat_t(k):
    c, d, fur = PAL[k]['coat']; N = nylon(c); P = [(r + .1 + max(0, 1.5 - z) * .1, z) for r, z in soft(TP[:-1] + [(.62, .84), (.6, .72)], 120)]; turn(P, N, .86, puff(5, .085, .72, 2.3), 200, .02); turn([(.74, .8), (.8, .75), (.79, .67), (.72, .63)], cloth(d, .7), .86)
    x = lambda z: np.interp(z, [.7, 1.2, 1.6, 2.0, 2.2], [.86, .84, .78, .75, .7]) * .86 + .06
    box((0, -.72, 1.42), (.2, .16, 1.42), cloth(d, .6), b=.05); [cyl((0, -.83, z), .062, .06, M('#F6D58A', .25, .7), (90, 0, 0), .02) for z in (.92, 1.22, 1.52, 1.82)]
    for q in (-1, 1):
        with G(q * .44, -.67, 1.06, q * 22): box((0, 0, 0), (.34, .12, .3), N, (0, 0, 0), .05); box((0, -.05, .13), (.38, .1, .12), cloth(d, .6), b=.04); ball((0, -.12, .12), .035, M('#F6D58A', .25, .7), seg=16)
    a = np.linspace(0, 2 * pi, 60, endpoint=False); fluff(np.c_[np.sin(a) * .56, -np.cos(a) * .52, 2.23 + .03 * np.cos(a)], .1, fur, 2, 230, .1)
def coat_a(k): c, d, fur = PAL[k]['coat']; sleeve(nylon(c), (.33, .315, .27), -.78, puff(3.6, .06, -.8, .1)); a = np.linspace(0, 2 * pi, 30, endpoint=False); fluff(np.c_[np.sin(a) * .2, -np.cos(a) * .2, np.full(30, -.83)], .055, fur, 4, 90, .075)
def scarf(k):
    a, b = PAL[k]['scarf']; S = knit([[0] * 2] * 5 + [[1] * 2] * 5, (a, b), 22, 3.2); 
    for dz, r, w in ((.0, .6, .185), (.17, .53, .165)):
        t = np.linspace(.35, 2 * pi + .55, 44); P = np.c_[np.sin(t) * r, -np.cos(t) * r * .86 - .03, 2.12 + dz + .035 * np.sin(t * 2 + dz * 9)]; rope([tuple(p) for p in P], w, knit([[0] * 5 + [1] * 5], (a, b), 2.4, 60) if 0 else knit([[0] * 2] * 5 + [[1] * 2] * 5, (a, b), 16, 6), 44, 1)
    for x, z1, w in ((.2, 1.02, .22), (.36, 1.24, .2)):
        rope([(x * .8, -.62, 2.1), (x, -.86, 1.8), (x + .04, -.9, 1.45), (x + .06, -.9, z1)], [.17, w, w, w * 1.02], S, 40, .38); [line([(x + .06 + e, -.9, z1 + .02), (x + .06 + e * 1.05, -.92, z1 - .07), (x + .06 + e * 1.1 + .01, -.9, z1 - .17)], [.026, .03, .02], cloth(a if i % 2 else b, 1), 4) for i, e in enumerate(np.linspace(-w * .85, w * .85, 7))]
    rope([(.02, -.74, 2.16), (.2, -.86, 2.1), (.4, -.76, 1.98)], [.12, .19, .12], knit([[0]], (a, b), 14, 8), 40, .7)
def hat(k):
    a, b, c = PAL[k]['hat']; Z = HZ; P = [(.05, Z + 1.5), (.34, Z + 1.47), (.66, Z + 1.33), (.9, Z + 1.06), (1.03, Z + .74), (1.06, Z + .5)]; pat = [[0] * 6] * 3 + [[0, 0, 1, 0, 0, 0], [0, 1, 1, 1, 0, 0], [1, 1, 2, 1, 1, 0], [0, 1, 1, 1, 0, 0], [0, 0, 1, 0, 0, 0]] + [[0] * 6] * 2 + [[1] * 6, [2, 1] * 3, [1] * 6] + [[0] * 6]
    turn(soft(P, 60), knit(pat, (a, b, c), 9, 1), .95, None, 200); turn(soft([(1.04, Z + .78), (1.12, Z + .74), (1.145, Z + .58), (1.13, Z + .42), (1.05, Z + .38)], 30), knit([[0]], (b, a), 80, 8), .95, rib(52, .018), 420); fluff([(0, 0, Z + 1.66)], .2, b, 5, 240, .075)
def glove(k): a, b = PAL[k]['gloves']; o = hand_(.032, a); ap(); fuse(o, cloth(a, 1, 40, .8, .1, .8), .013, 3); turn([(.17, -.78), (.2, -.79), (.21, -.88), (.185, -.95)], knit([[0]], (b, a), 22, 6), 1, rib(18, .012), 90); [line([(x, -.17, -.97), (x, -.175, -1.02), (x, -.17, -1.07)], .012, b, 3) for x in (-.07, 0, .07)]
TEE = dict(can=('#F7F3E8', '#2F78C8'), elif_=('#FFD35A', '#F2607A'))
def tee_t(k): c, d = TEE[k]; m = stripes((c, d), 5) if k == 'can' else cloth(c, .9); turn(grow(.035, 2.2, .98), m, .77); turn([(.39, 2.2), (.42, 2.24), (.39, 2.3), (.35, 2.29)], cloth(d), .85); k != 'can' and [ball((x, -.49 - .02 * (z < 1.7), z), .12, cloth(d), (1, .3, 1)) for x, z in ((-.09, 1.72), (.09, 1.72), (0, 1.62))]
def tee_a(k): c, d = TEE[k]; sleeve(stripes((c, d), 2) if k == 'can' else cloth(c, .9), (.235, .235, .25), -.42); torus((0, 0, -.42), .235, .025, cloth(d))
def trous(m, r, z1, waist): 
    turn([(.62, 1.36), (.665, 1.3), (.67, 1.14), (.66, .98), (.5, .9)], m, .79)
    for q in (-1, 1): turn(soft([(.2, 1.1), (r[0], 1.0), (r[1], .6 if z1 < .5 else .8), (r[2], z1)], 40), m, .92, lambda a, z: .01 * math.sin(z * 26 + math.sin(a) * 2) * (z < .55), 90, .03, (q * .32, 0))
def jeans(k):
    m = cloth('#2F5C9A', .9, 120, .5, .3, .2, 0, '#5B8AC6'); g = '#E3A24A'; trous(m, (.33, .29, .275), .2, 1); [turn(soft([(.28, .3), (.315, .28), (.315, .17), (.28, .15)], 12), cloth('#87AEDD', .9, 120, .5), .92, None, 90, .02, (q * .32, 0)) for q in (-1, 1)]
    seam([(0, -.55, 1.3), (0, -.56, 1.1), (0, -.5, .95)], g); [seam([(q * .5, -.42, 1.28), (q * .38, -.49, 1.12), (q * .22, -.545, 1.08), (q * .14, -.55, 1.26)], g) for q in (-1, 1)]; [seam([(q * .56, -.13, 1.0), (q * .6, -.14, .6), (q * .58, -.14, .3)], g) for q in (-1, 1)]; cyl((0, -.56, 1.28), .04, .04, brass(), (90, 0, 0), .01)
def shorts(k):
    m = cloth('#F28A2E', .75); trous(m, (.36, .39, .42), .66, 1); [turn([(.42, .72), (.44, .7), (.445, .64), (.42, .62)], cloth('#FFF6E4'), .92, None, 90, .015, (q * .32, 0)) for q in (-1, 1)]; [line([(q * .02, -.56, 1.28), (q * .1, -.6, 1.12), (q * .12, -.58, .98)], .022, '#FFFFFF') for q in (-1, 1)]
    for q in (-1, 1):
        for x, z in ((.18, .86), (.42, 1.02), (.5, .78)): [ball((q * x + math.cos(a) * .045, -.46 - .08 * (x < .4), z + math.sin(a) * .045), .034, cloth('#FFF6E4'), (1, .4, 1), seg=12) for a in np.arange(5) * 1.2566]; ball((q * x, -.5 - .08 * (x < .4), z), .025, '#F2B23A', seg=12)
def shoe(q, sole, up, lace='#FFFFFF'):
    x = q * .35; a = [ball((x, -.2, .24), .27, '#FFFFFF', (.98, 1.42, .72)), *pill([(q * .33, .03, .22), (q * .32, .03, .4)], [.24, .235], '#FFFFFF')]; ap(); fuse(a, up, .018, 5); o = [ball((x, -.2, .08), .3, sole, (.99, 1.42, .32))]; ap(); fuse(o, sole, .018, 3); [line([(x - .1, -.42 + i * .1, .4 + i * .035), (x, -.45 + i * .1, .425 + i * .035), (x + .1, -.42 + i * .1, .4 + i * .035)], .02, lace, 4) for i in range(3)]
def shoes(k): [shoe(q, M('#FFFFFF', .5), cloth('#E8503F' if k == 'can' else '#7B4FC9', .7)) for q in (-1, 1)]
def sandals(k):
    for q in (-1, 1): x = q * .36; so = [ball((x, -.22, .02), .33, '#FFFFFF', (.86, 1.4, .2))]; ap(); fuse(so, cloth('#B0713C', .8), .014, 3); s = vinyl('#2FA7D8', .4, .4); [tube_strap(x, y, w, h, s) for y, w, h in ((-.36, .235, .24), (-.16, .24, .32))]; ball((x, -.51, .22), .06, M('#FFD235', .4), (1, .6, 1)); torus((q * .32, .02, .36), .2, .035, s)
def tube_strap(x, y, w, h, m): line([(x - w, y + .02, .06), (x - w * .75, y, h * .8), (x, y - .03, h + .02), (x + w * .75, y, h * .8), (x + w, y + .02, .06)], .045, m, 6)
SW = ('#E2463A', '#FFF6E4')
def swim_t(k):
    m = stripes(SW, 6); turn(grow(.03, 2.12, .95), m, .77); ball((0, 0, 1.0), .56, cloth(SW[0]), (1.16, .8, .52)); [turn([(.3, 1.0), (.325, .9), (.325, .7), (.3, .66)], cloth(SW[0]), .95, None, 90, .02, (q * .31, 0)) for q in (-1, 1)]; [cyl((0, -.5 - .012 * i, 1.98 - i * .17), .038, .03, '#23415C', (90, 0, 0), .01) for i in range(3)]; turn([(.4, 2.12), (.43, 2.14), (.42, 2.18)], cloth(SW[0]), .85)
def swim_a(k): sleeve(stripes(SW, 1.5), (.23, .22, .215), -.32)
def glasses(k):
    f = vinyl('#FFC21E', .25, .8)
    for q in (-1, 1): P = [(q * .4 + math.cos(a) * .33, math.sin(a) * .3 * (1.0 if math.sin(a) < 0 else .85)) for a in np.linspace(0, 2 * pi, 48, endpoint=False)]; prism(P, .1, f, loc=(0, -1.0, HZ + .04), b=.04); prism([(q * .4 + (x - q * .4) * .8, z * .8) for x, z in P], .06, M('#20243C', .06, .3, coat=1), loc=(0, -1.05, HZ + .04), b=.02); line([(q * .5, -1.1, HZ + .14), (q * .38, -1.1, HZ + .02), (q * .28, -1.1, HZ - .08)], [.02, .035, .015], M('#9FC4F2', .3, emit=.5)); line([(q * .72, -.98, HZ + .08), (q * 1.0, -.6, HZ + .08), (q * 1.06, 0, HZ + .02)], .045, f)
    line([(-.12, -1.03, HZ + .08), (0, -1.06, HZ + .12), (.12, -1.03, HZ + .08)], .05, f)

# ---- askıdaki ürün resimleri: giysi bedensiz, kolları yanda ------------------
def hanger(y0=0):
    w = wood('#C98B4E', .4, .5, .2); prism(soft([(-.72, 2.1), (-.4, 2.24), (0, 2.42), (.4, 2.24), (.72, 2.1)], 30) + soft([(.72, 2.02), (.4, 2.14), (0, 2.3), (-.4, 2.14), (-.72, 2.02)], 30), .1, w, loc=(0, .05, 0), b=.03); line([(0, .05, 2.36), (0, .05, 2.62), (.13, .05, 2.76), (.04, .05, 2.9), (-.1, .05, 2.83)], .028, brass(), 8)
def pegs(xs, z, bar=True):
    w = wood('#C98B4E', .4, .5, .2); bar and (cyl((0, .1, z + .28), .05, max(1.2, max(xs) - min(xs) + .6), w, (0, 90, 0), .02), line([(0, .1, z + .3), (0, .1, z + .56), (.13, .1, z + .7), (.04, .1, z + .84), (-.1, .1, z + .77)], .028, brass(), 8)); [(box((x, -.02, z + .12), (.1, .2, .4), wood('#E9B872', .5, .3, .2), b=.02), cyl((x, -.13, z + .12), .025, .14, brass(), (0, 90, 0), .005)) for x in xs]
def arms(f, k, a=14, spread=0):
    for q in (-1, 1):
        with G(q * (SHX + spread), 0, SHZ, 0, 1, ry=-q * a): f(k)
def shift(f, k, dz=0, s=1):
    with G(0, 0, dz, 0, s): f(k)
ITEM = {}
def item(n, z0, z1, f): ITEM[n] = (f, z0, z1)
item('coat', .5, 2.95, lambda k: (hanger(), coat_t(k), arms(coat_a, k))); item('jumper', .7, 2.95, lambda k: (hanger(), jumper_t(k), arms(jumper_a, k)))
item('scarf', .6, 3.0, lambda k: scarf_hang(k)); item('hat', 3.4, 5.7, lambda k: (hat(k), pegs((-.5, .5), HZ + 1.2)))
item('gloves', -2.0, .5, lambda k: gloves_hang(k)); item('swimsuit', .5, 2.95, lambda k: (hanger(), swim_t(k), arms(swim_a, k))); item('shorts', .5, 2.35, lambda k: (shorts(k), pegs((-.42, .42), 1.34)))
item('sandals', -.2, 1.6, lambda k: sandal_hang(k)); item('sunglasses', 2.7, 4.6, lambda k: (glasses(k), pegs((-.5, .5), HZ + .38)))
def scarf_hang(k):
    a, b = PAL[k]['scarf']; S = knit([[0] * 2] * 5 + [[1] * 2] * 5, (a, b), 24, 2.6)
    for x, z1, y in ((-.34, .86, -.05), (.34, 1.1, -.02)):
        rope([(x * .75, y, 2.33), (x * .98, y - .04, 1.95), (x, y - .05, 1.5), (x * 1.04, y - .04, z1)], [.26, .3, .31, .33], S, 44, .3); [line([(x * 1.04 + e, y - .04, z1 + .02), (x * 1.04 + e * 1.03, y - .05, z1 - .09), (x * 1.04 + e * 1.06, y - .04, z1 - .2)], [.03, .034, .022], cloth(a if i % 2 else b, 1), 4) for i, e in enumerate(np.linspace(-.28, .28, 8))]
    cyl((0, .05, 2.36), .07, 1.7, wood('#C98B4E', .4, .5, .2), (0, 90, 0), .02); [rope([(x - .27, -.03, 2.3), (x, -.06, 2.47), (x + .27, -.03, 2.3)], .001, S) for x in ()]; [ball((x * .75, -.02, 2.34), .27, S, (1, .5, .55)) for x in (-.34, .34)]; line([(0, .05, 2.4), (0, .05, 2.62), (.13, .05, 2.76), (.04, .05, 2.9), (-.1, .05, 2.83)], .028, brass(), 8)
def gloves_hang(k):
    for q in (-1, 1):
        with G(q * .6, 0, .9, 0, (-q * 1.8, 1.8, 1.8), ry=q * 3): glove(k)   # başparmaklar dışa bakar
    pegs((-.6, .6), -.52)
def sandal_hang(k):
    with G(0, 0, 1.0, 0, 1.35, rx=52): sandals(k)
    pegs((-.46, .46), .86)

# ad -> (çizen, piksel/birim, x0, x1, z0, z1)
S = {}
B = (240, -1.75, 1.75, -.12, 5.2); A_ = (240, -.55, .55, -1.5, .5)
def lay(n, f, b, *u):
    """u: örten katmanlar"""
    def go(): [under(g, k) for g, k in u]; f()
    S[n] = (go, *b)
for k in ('can', 'elif_'):
    n = k.strip('_'); H = [(body, k), (head, k)]
    lay('body_' + n, lambda k=k: body(k), B); lay('legs_' + n, lambda k=k: legs(k), B); lay('feet_' + n, lambda k=k: feet(k), B); lay('arm_' + n, lambda k=k: arm(k), A_); lay('head_' + n, lambda k=k: head(k), B)
    S['hair_' + n] = (lambda k=k: hair(k), *B); S['hairhat_' + n] = (lambda k=k: hair(k, True), *B); lay('tee_' + n, lambda k=k: tee_t(k), B, (body, k)); lay('teea_' + n, lambda k=k: tee_a(k), A_, (arm, k)); lay('shoes_' + n, lambda k=k: shoes(k), B)
    for g, t, a in (('coat', coat_t, coat_a), ('jumper', jumper_t, jumper_a)): lay(f'{g}_{n}', lambda k=k, t=t: t(k), B, (body, k)); lay(f'{g}a_{n}', lambda k=k, a=a: a(k), A_, (arm, k))
    lay('scarf_' + n, lambda k=k: scarf(k), B); lay('hat_' + n, lambda k=k: hat(k), B, (head, k)); lay('gloves_' + n, lambda k=k: glove(k), A_)
    for i in ('coat', 'jumper', 'scarf', 'hat', 'gloves'): f, z0, z1 = ITEM[i]; S[f'item-{i}_{n}'] = (lambda f=f, k=k: f(k), 190, -1.35, 1.35, z0, z1)
S['braids_elif'] = (lambda: braids('elif_'), *B); lay('jeans', lambda: jeans(0), B); lay('shorts', lambda: shorts(0), B); lay('sandals', lambda: sandals(0), B, (feet, 'can')); lay('swimsuit', lambda: swim_t(0), B, (body, 'can')); lay('swimsuita', lambda: swim_a(0), A_, (arm, 'can')); lay('sunglasses', lambda: glasses(0), B, (head, 'can'))
for i in ('swimsuit', 'shorts', 'sandals', 'sunglasses'): f, z0, z1 = ITEM[i]; S['item-' + i] = (lambda f=f: f('can'), 190, -1.35, 1.35, z0, z1)
S['white'] = (white, 340, -.32, .32, -.38, .38); S['iris_can'] = (lambda: iris('#7A4420', '#B87333'), 340, -.24, .24, -.25, .25); S['iris_elif'] = (lambda: iris('#2F7F5B', '#66BE8C'), 340, -.24, .24, -.25, .25); S['closed'] = (lambda: closed(0), 340, -.32, .32, -.2, .2); S['joy'] = (lambda: closed(0, True), 340, -.32, .32, -.2, .2)
for k in ('can', 'elif_'): S['brow_' + k.strip('_')] = (lambda k=k: brow(k), 340, -.28, .28, -.12, .14)
for n in ('smile', 'laugh', 'talk', 'oh', 'sad', 'cold'): S['mouth_' + n] = (lambda n=n: mouth(n), 340, -.42, .42, -.35, .22)
def shoot(out, name, k=1, n=48):
    f, u, x0, x1, z0, z1 = S[name]; _k.clear(); s = scene(64, n); s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.resolution_x, s.render.resolution_y = round((x1 - x0) * u * k), round((z1 - z0) * u * k); random.seed(2); f()
    sky((.92, .95, 1), (.98, .88, .82), .7); sun((math.radians(46), math.radians(-14), math.radians(-24)), 2.7, .3, (1, .95, .87)); kit.area((4, -7, 3), (0, 0, 2), 90, 5, (.85, .92, 1))
    d = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', d); bpy.context.collection.objects.link(c); c.location, c.rotation_euler = ((x0 + x1) / 2, -20, (z0 + z1) / 2), (pi / 2, 0, 0); d.type = 'ORTHO'; d.ortho_scale = max(x1 - x0, z1 - z0); d.clip_end = 60; s.camera = c
    s.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1]); k = float(sys.argv[2]) if len(sys.argv) > 2 else 1; n = int(sys.argv[3]) if len(sys.argv) > 3 else 48; only = sys.argv[4].split(',') if len(sys.argv) > 4 else None; os.makedirs(out, exist_ok=True)
    for name in S:
        if only and not any(name.startswith(o) for o in only) or not only and os.path.exists(f'{out}/{name}.png'): continue
        t = time.time(); shoot(out, name, k, n); print(name, round(time.time() - t, 1), flush=True)
