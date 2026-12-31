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
def body(k): a = [cyl((0, .02, 2.32), .27, .5, '#FFFFFF', b=.02), turn([(.001, 2.3), *soft(TP, 60), (.001, .92)], '#FFFFFF', thick=0), ball((0, 0, 1.02), .5, '#FFFFFF', (1.1, .74, .5))]; ap(); fuse(a, vinyl(SKIN[k][0], .45, .15), .025, 6)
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
    turn([(.62, 1.36), (.665, 1.3), (.67, 1.14), (.66, .98), (.5, .9)], m, .79); ball((0, 0, 1.0), .55, m, (1.12, .8, .42))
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

# ---- öteki sahnelerin kıyafetleri ---------------------------------------------
RZ = lambda z: float(np.interp(z, [q[1] for q in TP[::-1]], [q[0] for q in TP[::-1]]))
def printed(c, marks, ru=4, rv=2, s=256, seed=2, kind='star', rough=.85):
    """Desenli kumaş: yıldız, nokta ya da çiçek."""
    from PIL import Image as I_, ImageDraw
    r = random.Random(seed); im = I_.new('RGB', (s * 2, s * 2), c); d = ImageDraw.Draw(im); L = [(x, y) for x, y in ((.25, .22), (.75, .3), (.5, .62), (.05, .8), (.95, .8), (.28, .95), (.74, .92))]
    for i, (x, y) in enumerate(L):
        col, R_, a0 = marks[i % len(marks)], s * r.uniform(.17, .25), r.uniform(0, 6)
        for ox in (-1, 0, 1):
            for oy in (-1, 0, 1):
                X, Y = (x + ox) * 2 * s, (y + oy) * 2 * s
                if kind == 'star': d.polygon([(X + math.sin(a0 + j * pi / 5) * R_ * (.48 if j % 2 else 1), Y + math.cos(a0 + j * pi / 5) * R_ * (.48 if j % 2 else 1)) for j in range(10)], fill=col)
                elif kind == 'dot': d.ellipse((X - R_ * .6, Y - R_ * .6, X + R_ * .6, Y + R_ * .6), fill=col)
                else: [d.ellipse((X + math.cos(j * 1.2566) * R_ * .55 - R_ * .42, Y + math.sin(j * 1.2566) * R_ * .55 - R_ * .42, X + math.cos(j * 1.2566) * R_ * .55 + R_ * .42, Y + math.sin(j * 1.2566) * R_ * .55 + R_ * .42), fill=col) for j in range(5)]; d.ellipse((X - R_ * .3, Y - R_ * .3, X + R_ * .3, Y + R_ * .3), fill='#FFD35A')
    m = mat('pr', (1, 1, 1), rough, sheen=.3); n, l, b = kit.nodes(m); uv = n.new('ShaderNodeUVMap'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (ru, rv, 1); t = n.new('ShaderNodeTexImage'); t.image = img('p', np.asarray(im).astype('f4') / 255); l.new(uv.outputs[0], mp.inputs['Vector']); l.new(mp.outputs[0], t.inputs['Vector']); l.new(t.outputs['Color'], b.inputs['Base Color'])
    tc = n.new('ShaderNodeTexCoord'); no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 2.6; bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = .3, .14; l.new(tc.outputs['Object'], no.inputs['Vector']); l.new(no.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], b.inputs['Normal']); return m
def front(z, d, sy=.77): return -(RZ(z) + d) * sy
def studs(zs, d, c, r=.042, sy=.77): [cyl((0, front(z, d, sy) - .02, z), r, .04, c, (90, 0, 0), .012) for z in zs]
def ribs(c, z, r, k=40, sy=.78, h=.13): turn([(r - .01, z + h / 2), (r + .02, z + h * .3), (r + .02, z - h * .3), (r - .02, z - h / 2)], knit([[0]], (c, c), k * 1.3, 3), sy, rib(k, .012))
def vest(k): turn(grow(.03, 2.16, .98), cloth('#FFFFFF', .9, 80, .4), .77); turn([(.41, 2.13), (.44, 2.16), (.42, 2.2)], cloth('#E9EEF5'), .85)
def shirt_t(k):
    m = cloth('#EAF3FF', .75); turn(grow(.035, 2.2, .98), m, .77); line([(0, front(z, .045), z) for z in np.linspace(2.12, 1.02, 14)], .05, m, 6); studs((1.95, 1.7, 1.45), .1, '#5B7DA8', .032)
    for q in (-1, 1): prism([(0, 0), (q * .3, .16), (q * .34, .02), (q * .13, -.2)], .05, cloth('#FFFFFF', .7), loc=(q * .015, -.56, 2.13), b=.02).rotation_euler = (math.radians(-12), 0, 0)
    prism([(-.13, .12), (.13, .12), (.13, -.08), (0, -.15), (-.13, -.08)], .03, cloth('#DCE9FA', .75), loc=(.34, -.46, 1.72), b=.012).rotation_euler = (0, 0, math.radians(24))
def shirt_a(k): m = cloth('#EAF3FF', .75); sleeve(m, (.25, .23, .18), -.76); turn([(.18, -.7), (.2, -.72), (.2, -.85), (.18, -.87)], cloth('#FFFFFF', .7), 1, None, 60)
def tie_(k):
    a, b = cloth('#D8342E', .6, 90, .3, .1), cloth('#FFD35A', .6); w = lambda z: np.interp(z, [1.22, 1.42, 2.06], [0, .155, .06]); y = lambda z: front(z, .12)
    A = np.array([[(w(z) * u, y(z) - .03 * (1 - u * u), z) for z in np.linspace(1.22, 2.06, 30)] for u in np.linspace(-1, 1, 12)]); skin_grid(A, a, False).modifiers.new('t', 'SOLIDIFY').thickness = .03
    for z in (1.42, 1.62, 1.82): line([(w(z - .06) * u, y(z) - .035 - .03 * (1 - u * u), z + .07 * u) for u in np.linspace(-.92, .92, 7)], .024, b, 4)
    ball((0, y(2.06) - .05, 2.09), .1, a, (1.05, .7, .95))
def belt_(k):
    m = cloth('#7A4526', .5, 60, .4, .1, .1, .3); turn([(.7, 1.18), (.725, 1.19), (.725, 1.34), (.7, 1.35)], m, .79); y = -.6; [line([(x, y - .02, 1.18), (x, y - .035, 1.265), (x, y - .02, 1.35)], .03, m, 4) for x in (-.34, .34)]
    prism([(-.14, -.11), (.14, -.11), (.14, .11), (-.14, .11)], .05, M('#F2C14E', .22, .9), loc=(0, y - .02, 1.265), b=.02); prism([(-.09, -.06), (.09, -.06), (.09, .06), (-.09, .06)], .05, m, loc=(0, y - .035, 1.265), b=.01); line([(-.1, y - .07, 1.265), (.08, y - .075, 1.265)] * 1 + [(.1, y - .07, 1.265)], .016, M('#F2C14E', .22, .9), 4)
def trousers(k): m = cloth('#5D6B80', .85, 100, .3); trous(m, (.33, .29, .275), .2, 1); [seam([(q * .33, -.56 + .1 * (z < 1), z) for z in (1.0, .6, .25)], '#4A566A', .008, .05) for q in (-1, 1)]
def pleats(n, d, z1): return lambda a, z: d * max(0, z1 - z) * (2 * abs((a * n / (2 * pi)) % 1 - .5) * 2 - 1)
def flare(P, m, n, d, k=.8): turn(soft(P, 40), m, k, pleats(n, d, P[0][1]), 480, .025)
def uniform_t(k):
    w, nv = cloth('#FFFFFF', .75), cloth('#27437E', .85, 110, .35); turn(grow(.03, 2.2, 1.3), w, .77); turn(grow(.055, 1.86, 1.2), nv, .78); flare([(.69, 1.3), (.72, 1.2), (.86, .95), (1.0, .68), (.99, .63)], nv, 22, .09); turn([(.7, 1.17), (.725, 1.19), (.725, 1.29), (.7, 1.31)], cloth('#E8B93E', .7), .79)
    for q in (-1, 1): line([(q * .3, front(1.8, .06), 1.82), (q * .32, -.46, 2.08), (q * .3, -.2, 2.27)], [.075, .075, .07], nv, 6); ball((q * .3, front(1.8, .1), 1.8), .045, M('#F2C14E', .25, .9), (1, .5, 1)); prism([(0, 0), (q * .28, .15), (q * .32, .0), (q * .12, -.17)], .05, w, loc=(q * .015, -.55, 2.13), b=.02); prism([(0, 0), (q * .22, .12), (q * .22, -.12)], .06, cloth('#E2463A', .6), loc=(0, -.61, 2.02), b=.03)
    ball((0, -.64, 2.02), .06, cloth('#E2463A', .6)); badge_(-.3, 1.62, '#F2C14E')
def badge_(x, z, c, r=.1): prism([(math.sin(i * pi / 5) * r * (.5 if i % 2 else 1), math.cos(i * pi / 5) * r * (.5 if i % 2 else 1)) for i in range(10)], .04, cloth(c, .6), loc=(x, front(z, .09), z), b=.012)
def uniform_a(k): w = cloth('#FFFFFF', .75); sleeve(w, (.245, .25, .235), -.4); turn([(.225, -.36), (.255, -.38), (.255, -.47), (.225, -.49)], cloth('#27437E', .85), 1, None, 60)
def socks(k):
    m = stripes(('#FFFFFF', '#F2607A', '#FFFFFF', '#4FB4F0'), 1.6)
    for q in (-1, 1):
        x = q * .31; a = [ball((q * .36, -.2, .15), .265, '#FFFFFF', (.92, 1.42, .62)), ball((q * .32, .02, .2), .22, '#FFFFFF')]; ap(); fuse(a, cloth('#FFFFFF', .95, 60, .5), .016, 5); ball((q * .37, -.42, .15), .2, cloth('#F2607A', .95), (.92, .85, .66)); turn([(.235, .74), (.25, .7), (.236, .5), (.215, .25), (.21, .16)], m, 1, rib(26, .006), 90, .02, (x, 0)); turn([(.25, .79), (.268, .77), (.268, .69), (.25, .67)], cloth('#F2607A', .95), 1, rib(26, .008), 90, .02, (x, 0))
BAG = dict(can=('#2F7FD6', '#FFC93C'), elif_=('#E4527C', '#7ED0C8'))
def bagback(k): a, b = BAG[k]; box((0, .62, 1.72), (1.96, .5, 1.5), cloth(a, .7), b=.22)
def bag(k):
    a, b = BAG[k]
    for q in (-1, 1): line([(q * .34, -.12, 2.32), (q * .38, -.5, 2.08), (q * .43, front(1.7, .12), 1.72), (q * .55, front(1.35, .05) + .08, 1.36), (q * .72, -.05, 1.22)], [.085, .09, .09, .075, .06], cloth(a, .7), 8); box((q * .435, front(1.62, .2), 1.62), (.22, .06, .12), cloth(b, .5), (0, q * 8, 0), .02)
def bag_item(k):
    a, b = BAG[k]; m, n = cloth(a, .7), cloth(b, .6); box((0, .1, 1.35), (1.7, .7, 1.75), m, b=.3); box((0, -.32, 1.0), (1.3, .3, .8), m, b=.14); box((0, -.45, 1.34), (1.36, .14, .14), n, b=.05); line([(-.55, -.3, 1.95), (0, -.34, 2.03), (.55, -.3, 1.95)], .035, n, 6); ball((.42, -.36, 1.9), .06, M('#F2C14E', .25, .9)); line([(-.28, .1, 2.2), (0, .1, 2.5), (.28, .1, 2.2)], .06, n, 8)
    for q in (-1, 1): box((q * .86, .05, .95), (.24, .5, .7), n, b=.1)
    prism([(math.sin(i * pi / 5) * .2 * (.5 if i % 2 else 1), math.cos(i * pi / 5) * .2 * (.5 if i % 2 else 1)) for i in range(10)], .06, n, loc=(0, -.5, .95), b=.02); line([(0, .1, 2.48), (.0, .1, 2.6), (.13, .1, 2.76), (.04, .1, 2.9), (-.1, .1, 2.83)], .028, brass(), 8)
RAIN = dict(can=('#FFC81E', '#E09A00', '#2F7FD6'), elif_=('#5CC4E8', '#2C93BE', '#E4527C'))
def gum(c): return vinyl(c, .14, 1)
def raincoat_t(k):
    c, d, e = RAIN[k]; P = [(r + .1 + max(0, 1.6 - z) * .2, z) for r, z in soft(TP[:-1] + [(.62, .8), (.62, .56)], 90)]; turn(P, gum(c), .84, lambda a, z: .02 * max(0, 1.7 - z) * math.sin(a * 7 + 1), 200, .025); turn([(.92, .6), (.955, .57), (.94, .5), (.9, .49)], gum(d), .84)
    y = lambda z: -(np.interp(z, [.56, 1.0, 1.45, 1.6, 2.0, 2.2], [.93, .82, .73, .7, .7, .6])) * .84; line([(0, y(z) - .012, z) for z in np.linspace(2.14, .54, 18)], .075, gum(d), 6); [button_at(z, y(z), e) for z in (1.9, 1.0)]
    for q in (-1, 1):
        with G(q * .45, y(1.0) + .1, 1.0, q * 22): box((0, 0, 0), (.36, .07, .3), gum(c), b=.03); box((0, -.03, .13), (.4, .08, .11), gum(d), b=.03)
    rope([(math.sin(t) * .56, -math.cos(t) * .5, 2.2 + .05 * math.cos(t)) for t in np.linspace(.12, 2 * pi - .12, 40)], .12, gum(d), 24)
def button_at(z, y, c, r=.095):
    m = M(c, .25, coat=.8); cyl((0, y - .07, z), r, .045, m, (90, 0, 0), .015, seg=48); torus((0, y - .095, z), r * .86, r * .14, m, (90, 0, 0)); [ball((a * r * .3, y - .098, z + b * r * .3), r * .13, '#3A2A33', seg=10) for a in (-1, 1) for b in (-1, 1)]
def button_(k): button_at(1.45, -.73 * .84, RAIN[k][2])
def raincoat_a(k): c, d, e = RAIN[k]; sleeve(gum(c), (.3, .29, .27), -.82, lambda a, z: .012 * math.sin(z * 14)); turn([(.265, -.76), (.29, -.78), (.29, -.88), (.265, -.9)], gum(d), 1, None, 72)
def boots(k):
    c, d, e = dict(can=('#E2463A', '#A92A22', '#FFF6E4'), elif_=('#8E5BD0', '#5F34A0', '#FFF6E4'))[k]
    for q in (-1, 1): x = q * .35; a = [ball((x, -.2, .26), .29, c, (.98, 1.42, .78)), *pill([(q * .33, .03, .25), (q * .32, .03, .4)], [.27, .27], c)]; ap(); fuse(a, gum(c), .018, 5); turn([(.262, .36), (.268, .55), (.285, .72)], gum(c), 1, None, 72, .02, (q * .32, .03)); cyl((q * .32, .03, .69), .275, .02, M('#3A1E2A', .9), b=.002); o = [ball((x, -.2, .08), .32, d, (.99, 1.4, .3))]; ap(); fuse(o, gum(d), .018, 3); turn([(.285, .75), (.32, .73), (.32, .63), (.285, .61)], gum(e), 1, None, 72, .02, (q * .32, .03)); line([(x - .13, -.44, .42), (x, -.5, .43), (x + .13, -.44, .42)], .02, gum(d), 4)
def openturn(P, m, sy, gap, n=150, thick=.035, f=None):
    A = np.zeros((n, len(P), 3))
    for i, a in enumerate(np.linspace(0, 1, n)):
        for j, (r, z) in enumerate(P): g = gap(z); b = g + a * (2 * pi - 2 * g); q = r + (f(b, z) if f else 0); A[i, j] = (q * math.sin(b), -q * math.cos(b) * sy, z)
    o = skin_grid(A, m, False); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness, s.offset = thick, 1; return A
JAC = dict(can=('#2F8F5B', '#FFF1D6', '#1D5E3B'), elif_=('#F0822E', '#FFF1D6', '#B4541A'))
def jacket_t(k):
    c, s_, d = JAC[k]; gap = lambda z: .3 + .16 * max(0, z - 1.5); P = [(r + .11, z) for r, z in soft(TP, 60) if 1.12 <= z <= 2.26]; A = openturn(P, cloth(c, .7, 80, .3, .5), .8, gap, f=lambda a, z: .014 * math.sin(a * 6 + z * 8)); openturn([(.7, 1.16), (.75, 1.13), (.75, 1.02), (.7, .99)], knit([[0]], (d, d), 60, 3), .8, gap, f=rib(44, .012)); openturn([(.5, 2.17), (.56, 2.22), (.54, 2.32), (.47, 2.34)], knit([[0]], (d, d), 44, 3), .85, lambda z: .5, f=rib(32, .012))
    for i in (0, -1): line([tuple(A[i, j] + np.array((0, -.02, 0))) for j in range(0, A.shape[1], 6)], .028, M('#E8C25A', .3, .85), 5)
    for q in (-1, 1): line([(q * .42, front(1.5, .15), 1.52), (q * .5, front(1.4, .15) + .04, 1.4), (q * .56, front(1.3, .15) + .08, 1.28)], .025, cloth(s_, .8), 5)
    badge_(.42, 1.86, s_, .12)
def jacket_a(k): c, s_, d = JAC[k]; sleeve(cloth(s_, .7, 80, .3, .6), (.3, .285, .24), -.78, lambda a, z: .012 * math.sin(z * 18 + a * 2)); [torus((0, 0, z), .285, .018, cloth(c, .7)) for z in (-.22, -.32)]; turn([(.225, -.74), (.25, -.77), (.245, -.88), (.2, -.91)], knit([[0]], (d, d), 26, 3), 1, rib(20, .01), 90)
SWE = dict(can=('#F2A62E', '#FFFFFF', '#2F6FC4'), elif_=('#7ED0B4', '#FFFFFF', '#E4527C'))
def sweat_t(k):
    c, d, e = SWE[k]; m = cloth(c, .95, 50, .6, .35, .7); turn(grow(.06, 2.18, 1.08), m, .78); ribs(c, 1.03, .7); turn([(.45, 2.12), (.48, 2.18), (.45, 2.27), (.4, 2.29)], knit([[0]], (c, c), 44, 3), .85, rib(32, .012))
    if k == 'can': prism([(math.sin(i * pi / 5) * .3 * (.5 if i % 2 else 1), math.cos(i * pi / 5) * .3 * (.5 if i % 2 else 1)) for i in range(10)], .05, cloth(e, .8), loc=(0, front(1.66, .085), 1.68), b=.02)
    else: [prism([(math.sin(a) * rr, math.cos(a) * rr) for a in np.linspace(-pi / 2, pi / 2, 24)] + [(math.sin(a) * (rr - .08), math.cos(a) * (rr - .08)) for a in np.linspace(pi / 2, -pi / 2, 24)], .05, cloth(cc, .8), loc=(0, front(1.6, .085), 1.55), b=.008) for rr, cc in ((.33, '#E4527C'), (.25, '#FFD35A'), (.17, '#4FB4F0'))]
    prism([(-.34, -.13), (.34, -.13), (.34, -.02), (.22, .15), (-.22, .15), (-.34, -.02)], .06, m, loc=(0, front(1.28, .075), 1.27), b=.025)
def sweat_a(k): c = SWE[k][0]; sleeve(cloth(c, .95, 50, .6, .4, .7), (.265, .25, .215), -.78); turn([(.2, -.74), (.22, -.77), (.215, -.89), (.18, -.92)], knit([[0]], (c, c), 24, 3), 1, rib(18, .01), 90)
PYJ = dict(can=('#3E5FB8', ('#FFE28A', '#FFFFFF'), '#FFE28A'), elif_=('#C79BE8', ('#FFFFFF', '#FFE28A'), '#FFFFFF'))
def pyj_t(k):
    c, s_, d = PYJ[k]; turn(grow(.05, 2.2, .86), printed(c, s_, 3, 1.2), .79); line([(0, front(z, .06, .79), z) for z in np.linspace(2.1, .9, 14)], .035, cloth(d), 6); [cyl((0, front(z, .11, .79), z), .042, .03, cloth('#F2607A', .4), (90, 0, 0), .01) for z in (1.95, 1.65, 1.35, 1.05)]
    for q in (-1, 1): prism([(0, 0), (q * .32, .17), (q * .4, .02), (q * .16, -.2)], .05, cloth(d), loc=(q * .015, -.57, 2.13), b=.03)
def pyj_a(k): c, s_, d = PYJ[k]; sleeve(printed(c, s_, 1.4, 1.4), (.265, .255, .25), -.8); torus((0, 0, -.8), .245, .035, cloth(d))
def pyjlegs(k): c, s_, d = PYJ[k]; trous(printed(c, s_, 1.6, 1.2), (.34, .32, .31), .24, 1); [turn([(.31, .32), (.34, .3), (.34, .2), (.31, .18)], cloth(d), .92, None, 90, .02, (q * .32, 0)) for q in (-1, 1)]
def slippers(k):
    c, e = dict(can=('#7CB9F2', '#FFFFFF'), elif_=('#FFFFFF', '#F8A8C0'))[k]; f = cloth(c, 1, 34, .9, .1, 1); i = cloth(e, 1, 34, .6, 0, 1)
    for q in (-1, 1):
        x = q * .37; a = [ball((x, -.24, .2), .3, c, (1, 1.42, .72))]; ap(); fuse(a, f, .018, 4); o = [ball((x, -.24, .06), .32, '#8A6A5A', (.98, 1.4, .24))]; ap(); fuse(o, cloth('#B58F78', .9), .018, 3)
        [(ball((x + s * .1, -.36, .53), .085, f, (.85, .6, 2.1), (12, s * 14, 0)), ball((x + s * .1, -.405, .53), .05, i, (.8, .4, 2.3), (12, s * 14, 0)), ball((x + s * .09, -.62, .3), .033, '#2A1E24', seg=12)) for s in (-1, 1)]; ball((x, -.67, .23), .04, '#F2607A', (1.2, 1, .8), seg=12)
def skirt(k): m = printed('#F2607A', ('#FFFFFF', '#FFE28A'), 6, 1, kind='flower'); flare([(.68, 1.36), (.72, 1.26), (.86, 1.0), (1.02, .7), (1.01, .66)], m, 18, .08); turn([(.69, 1.24), (.72, 1.26), (.72, 1.36), (.69, 1.38)], cloth('#C93A5E', .8), .8); turn([(1.0, .72), (1.05, .7), (1.05, .63), (1.0, .61)], cloth('#FFFFFF', .8), .8, pleats(18, .055, 1.36), 480)
def dress_t(k):
    c = cloth('#8A3FC2', .4, 90, .15, .4, .6, .3); turn(grow(.045, 2.14, 1.2), c, .78); wav = lambda n, d, z1: lambda a, z: d * max(0, z1 - z) * math.cos(a * n)
    turn(soft([(.7, 1.3), (.8, 1.14), (1.04, .82), (1.24, .46), (1.23, .42)], 40), cloth('#F4B8E8', .5, 90, .1, .2, .8), .82, wav(13, .1, 1.3), 320, .02); turn(soft([(.71, 1.32), (.83, 1.18), (1.05, .9), (1.2, .62), (1.19, .58)], 40), c, .82, wav(9, .13, 1.32), 320, .025)
    turn([(.7, 1.2), (.735, 1.22), (.735, 1.36), (.7, 1.38)], cloth('#FFD35A', .4, coat=.3), .79); [(ball((q * .19, -.68, 1.3), .15, cloth('#FFD35A', .4, coat=.3), (1.25, .5, .85), (0, q * 14, 0)), line([(0, -.66, 1.28), (q * .1, -.76, 1.05), (q * .18, -.86, .84)], [.03, .055, .05], cloth('#FFD35A', .4, coat=.3), 5)) for q in (-1, 1)]; ball((0, -.72, 1.3), .07, cloth('#E8A82E', .4, coat=.3))
    g = random.Random(4)
    for _ in range(70): a, z = g.uniform(-1.3, 1.3), g.uniform(.66, 1.15); r = np.interp(z, [.6, .9, 1.18], [1.22, 1.07, .86]) + .13 * (1.32 - z) * math.cos(a * 9) + .015; ball((r * math.sin(a), -r * math.cos(a) * .82, z), g.uniform(.014, .026), M('#FFE9A8', .15, .6, emit=.25), seg=10)
    for _ in range(26): a, z = g.uniform(-1.1, 1.1), g.uniform(1.45, 2.05); r = RZ(z) + .06; ball((r * math.sin(a), -r * math.cos(a) * .78, z), g.uniform(.014, .024), M('#FFE9A8', .15, .6, emit=.25), seg=10)
def dress_a(k): turn(soft([(.12, .22), (.26, .16), (.35, -.02), (.34, -.2), (.24, -.32), (.2, -.36)], 40), cloth('#8A3FC2', .4, 90, .15, .4, .6, .3), 1, lambda a, z: .018 * math.cos(a * 11), 200); torus((0, 0, -.35), .2, .03, cloth('#FFD35A', .4, coat=.3))
def necklace(k, c=('#4FB4F0', '#FFFFFF', '#5FC96B', '#FFFFFF', '#FFC93C', '#FFFFFF')):
    for i, u in enumerate(np.linspace(-1, 1, 19)): x = .43 * math.sin(u * 1.35); z = 1.74 + .46 * u * u; ball((x, front(min(2.2, z), .1) + .1 * abs(u) ** 3, z), .062, M(c[i % 6], .12, coat=1), seg=24)
    P = [(.011 * 16 * math.sin(t) ** 3, .011 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in np.linspace(0, 2 * pi, 40, endpoint=False)]; prism(P, .1, M('#F03A5F', .12, coat=1), loc=(0, front(1.6, .13), 1.56), b=.04)
def star_(x, y, z, r, d=.07): prism([(math.sin(i * pi / 5) * r * (.52 if i % 2 else 1), math.cos(i * pi / 5) * r * (.52 if i % 2 else 1)) for i in range(10)], d, M('#FFC52E', .18, .85, coat=.6), loc=(x, y, z), b=.025)
def earring(k): [(torus((q * 1.15, -.5, 3.02), .05, .014, M('#FFC52E', .2, .9), (90, 0, 0)), star_(q * 1.15, -.52, 2.84, .145), ball((q * 1.15, -.57, 2.84), .04, M('#F03A5F', .1, coat=1))) for q in (-1, 1)]
def big(f, k, s, z, cz):
    """Küçük eşyayı askıda büyütür: s kat, cz yüksekliği z'ye gelir."""
    with G(0, 0, z - cz * s, 0, s): f(k)
def hook(z): line([(0, .1, z), (0, .1, z + .2), (.13, .1, z + .36), (.04, .1, z + .5), (-.1, .1, z + .43)], .028, brass(), 8)
def earring_item(k): [(line([(q * .5, 0, 1.75), (q * .5, 0, 1.45)], .02, M('#FFC52E', .2, .9), 4) if 0 else torus((q * .5, 0, 1.42), .12, .03, M('#FFC52E', .2, .9), (90, 0, 0)), star_(q * .5, 0, .98, .42, .16), ball((q * .5, -.12, .98), .11, M('#F03A5F', .1, coat=1))) for q in (-1, 1)]; pegs((-.5, .5), 1.5)
def button_item(k): button_at(1.0, 0, RAIN[k][2], .62); pegs((0,), 1.66)
def shoes_open(k): shoes(k); [(cyl((q * .32, .03, .625), .17, .03, M('#3A1E2A', .9), b=.002), torus((q * .32, .03, .625), .18, .035, cloth('#FFFFFF', .8))) for q in (-1, 1)]
def foot_item(f, k, z=.7, x=.5):
    with G(0, 0, .3, 0, (1.35, 1.35, 1.35), rx=14): f(k)
    pegs((-x, x), .3 + z * 1.35)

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
item('T-shirt', .7, 2.95, lambda k: (hanger(), tee_t(k), arms(tee_a, k))); item('shirt', .7, 2.95, lambda k: (hanger(), shirt_t(k), arms(shirt_a, k))); item('sweatshirt', .7, 2.95, lambda k: (hanger(), sweat_t(k), arms(sweat_a, k))); item('jacket', .7, 2.95, lambda k: (hanger(), jacket_t(k), arms(jacket_a, k)))
item('raincoat', .3, 2.95, lambda k: (hanger(), raincoat_t(k), button_(k), arms(raincoat_a, k))); item('uniform', .4, 2.95, lambda k: (hanger(), uniform_t(k), arms(uniform_a, k))); item('dress', .2, 2.95, lambda k: (hanger(), dress_t(k), arms(dress_a, k))); item('pyjamas', .1, 2.95, lambda k: (hanger(), pyj_t(k), pyjlegs(k), arms(pyj_a, k)))
item('jeans', .0, 2.35, lambda k: (jeans(k), pegs((-.42, .42), 1.34))); item('skirt', .4, 2.4, lambda k: (skirt(k), pegs((-.42, .42), 1.38))); item('tie', -.1, 2.5, lambda k: (big(tie_, k, 1.75, .9, 1.65), pegs((0,), 1.68))); item('belt', .5, 2.3, lambda k: (big(belt_, k, 1.5, 1.0, 1.265), pegs((-.7, .7), 1.12)))
item('socks', -.1, 2.4, lambda k: foot_item(socks, k, .82, .43)); item('shoes', -.1, 2.0, lambda k: foot_item(shoes_open, k, .56, .43)); item('boots', -.1, 2.3, lambda k: foot_item(boots, k, .74, .43)); item('slippers', -.1, 2.2, lambda k: foot_item(slippers, k, .58, .5))
item('bag', .2, 2.95, lambda k: bag_item(k)); item('necklace', -.2, 2.6, lambda k: (big(necklace, k, 1.9, .9, 1.85), pegs((-.72, .72), 1.6))); item('earring', .4, 2.9, lambda k: earring_item(k)); item('button', .3, 2.7, lambda k: button_item(k))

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
# öteki sahneler: C yalnız Can, E yalnız Elif
for g, who in dict(vest='c', shirt='c', tie='c', belt='c', uniform='e', socks='e', skirt='e', dress='e', necklace='e', earring='e', bagback='ce', bag='ce', raincoat='ce', button='ce', boots='ce', jacket='ce', sweatshirt='ce', pyjamas='ce', pyjlegs='ce', slippers='ce').items():
    T_, A2 = dict(vest=(vest,), shirt=(shirt_t, shirt_a), tie=(tie_,), belt=(belt_,), uniform=(uniform_t, uniform_a), socks=(socks,), skirt=(skirt,), dress=(dress_t, dress_a), necklace=(necklace,), earring=(earring,), bagback=(bagback,), bag=(bag,), raincoat=(raincoat_t, raincoat_a), button=(button_,), boots=(boots,), jacket=(jacket_t, jacket_a), sweatshirt=(sweat_t, sweat_a), pyjamas=(pyj_t, pyj_a), pyjlegs=(pyjlegs,), slippers=(slippers,))[g][0], None
    A2 = dict(shirt=shirt_a, uniform=uniform_a, dress=dress_a, raincoat=raincoat_a, jacket=jacket_a, sweatshirt=sweat_a, pyjamas=pyj_a).get(g)
    for w in who:
        k = 'can' if w == 'c' else 'elif_'; n = k.strip('_'); lay(f'{g}_{n}', lambda f=T_, k=k: f(k), B, *([(body, k)] if g not in ('socks', 'boots', 'slippers', 'bagback', 'earring') else [])); A2 and lay(f'{g}a_{n}', lambda f=A2, k=k: f(k), A_, (arm, k))
        if g in ITEM: f, z0, z1 = ITEM[g]; S[f'item-{g}_{n}'] = (lambda f=f, k=k: f(k), 190, -1.35, 1.35, z0, z1)
lay('trousers', lambda: trousers(0), B)
for i in ('T-shirt', 'shoes'):
    for k in ('can', 'elif_'): f, z0, z1 = ITEM[i]; S[f"item-{i}_{k.strip('_')}"] = (lambda f=f, k=k: f(k), 190, -1.35, 1.35, z0, z1)
S['item-jeans'] = (lambda: ITEM['jeans'][0](0), 190, -1.35, 1.35, *ITEM['jeans'][1:])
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
