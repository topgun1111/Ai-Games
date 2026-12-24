"""Oyun alanının zemini: gerçek taş, yaprak ve yosun modellerinin tepeden Blender görüntüsü.

python ground.py CIKTI [px]   -> color.png, normal.png, ao.png (64x64 birimlik alan), mask.png (ot nerede biter)
"""
import sys, os
import numpy as np
import cv2
from kit import *

OUT = sys.argv[1]
PX = int(sys.argv[2]) if len(sys.argv) > 2 else 4096
SIZE = 64.
os.makedirs(OUT, exist_ok=True)
R = np.random.default_rng(7)

GREY = np.array([rgb(c) for c in ('#938b78', '#a79d84', '#827d70', '#9c8f77', '#8d897a')])


def stone_color(n):
    return GREY[R.integers(len(GREY), size=n)] * R.uniform(.72, 1.12, (n, 1))


def slab(inside, thick, lod=16, seed=0, color=None):
    """inside(u,v) -> (x,y): birim kareyi taşın yüzeyine çevirir. Kenarlar yuvarlak ve yontuk."""
    def f(u, v):
        d = np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v))
        x, y = inside(u, v)
        chip = (fbm(x * 1.7, y * 1.7, seed * 3.1, 3, seed) - .5) * .12
        e = smooth(0, .11 + chip, d)
        z = -.35 + (thick + .35) * e ** .55
        z = z + (fbm(x * 1.1, y * 1.1, seed, 4, seed + 5) - .5) * .11 + (noise(x * 7, y * 7, seed, seed + 9) - .5) * .018
        return x, y, z
    return grid(lod, lod, f, c=color)


def rounded(u, v, k=.16):
    """Karenin köşelerini yuvarlar."""
    a, b = u * 2 - 1, v * 2 - 1
    s = 1 - k * (a * a) * (b * b)
    return (a * s + 1) / 2, (b * s + 1) / 2


stones = []
mask = np.ones((1024, 1024), np.float32)  # 1: ot biter


def cut(poly):
    p = ((np.asarray(poly) / SIZE + .5) * 1024 * 16).astype(np.int32)
    cv2.fillPoly(mask, [p], 0, cv2.LINE_AA, 4)


def polar(r0, r1, a0, a1, gap, thick, seed, lod=14, tilt=.02):
    """Halka taşı."""
    g0, g1 = gap / r0, gap / r1
    c = stone_color(1)[0]
    lx, ly = R.normal(0, tilt, 2)

    def f(u, v):
        u, v = rounded(u, v, .1)
        r = mix(r0 + gap, r1 - gap, u)
        a = mix(a0 + mix(g0, g1, u), a1 - mix(g0, g1, u), v)
        return r * np.cos(a), r * np.sin(a)
    m = slab(f, thick, lod, seed, c)
    q = m.v[:, :2] - m.v[:, :2].mean(0)
    m.v[:, 2] += (q * [lx, ly]).sum(1)
    if (m.v[m.f[:, 1]] - m.v[m.f[:, 0]]).shape and m.normals()[len(m.v) // 2][2] < 0:
        m.f = m.f[:, ::-1]
    e = np.linspace(a0, a1, 6)
    cut(np.concatenate([np.stack([r0 * np.cos(e), r0 * np.sin(e)], 1), np.stack([r1 * np.cos(e[::-1]), r1 * np.sin(e[::-1])], 1)]))
    return m


# ---- Ortadaki madalyon: kıvrılmış yılan kabartması ----
MED = 3.9


def medallion():
    n = 900
    x, y = np.meshgrid(np.linspace(-MED, MED, n), np.linspace(-MED, MED, n), indexing='xy')
    r, a = np.hypot(x, y), np.arctan2(y, x)
    d = np.full_like(r, 9.)
    along = np.zeros_like(r)
    # Yılan: içe doğru kıvrılan sarmal, baş dışta.
    t = np.linspace(0, 1, 420)
    th = 2.45 * TAU * t + .4
    rr = .35 + 2.55 * t ** .92
    w = .07 + .35 * smooth(0, .35, t) * (1 - .25 * smooth(.9, 1, t))
    px, py = rr * np.cos(th), rr * np.sin(th)
    best = np.full_like(r, 9.)
    for i in range(len(t)):
        q = np.hypot(x - px[i], y - py[i]) / w[i]
        m = q < best
        best[m] = q[m]; along[m] = t[i]
    body = np.sqrt(np.clip(1 - best ** 2, 0, 1)) * .24
    scales = np.abs(np.sin(along * 170 + best * 2.4)) * .045 * (best < .82)
    h = body + scales * (body > .05)
    # Baş ve göz
    hx, hy = px[-1] - .28 * np.sin(th[-1]), py[-1] + .28 * np.cos(th[-1])
    ca, sa = np.cos(th[-1] + np.pi / 2), np.sin(th[-1] + np.pi / 2)
    u, v = (x - hx) * ca + (y - hy) * sa, -(x - hx) * sa + (y - hy) * ca
    head = 1 - (u / .56) ** 2 - (v / (.4 - .12 * u)) ** 2
    h = np.maximum(h, np.sqrt(np.clip(head, 0, 1)) * .23)
    for s in (-1, 1):
        e = np.hypot(u - .1, v - s * .2)
        h = np.where(e < .1, h - .07, h)
    # Çevre: yaprak kuşağı ve çizgiler
    k = 24
    pa = (a / TAU * k) % 1 - .5
    leaf = 1 - ((r - 3.42) / .34) ** 2 - (np.abs(pa) / (.42 * np.clip((3.8 - r) / .5, .15, 1) ** .6)) ** 2
    h = np.maximum(h, np.sqrt(np.clip(leaf, 0, 1)) * .1 - .05 * (np.abs(pa) < .03) * (leaf > 0))
    for q in (3.02, 3.83):
        h = h + .06 * np.exp(-((r - q) / .035) ** 2)
    # Eskime
    h = h * (.55 + .7 * fbm(x * .9, y * .9, 2, 4, 3)) + (fbm(x * 3, y * 3, 1, 4, 8) - .5) * .05
    # Birkaç gerçek çatlak: kenardan içeri kırık çizgiler
    for a0, r1 in ((.7, 1.5), (2.6, 2.4), (4.1, 1.9), (5.4, 2.7)):
        rr = np.random.default_rng(int(a0 * 10))
        q, p = np.array([np.cos(a0), np.sin(a0)]) * 3.95, a0 + np.pi
        while np.hypot(*q) > r1:
            p1 = q + .28 * np.array([np.cos(p), np.sin(p)])
            dd = p1 - q
            tt = np.clip(((x - q[0]) * dd[0] + (y - q[1]) * dd[1]) / dd.dot(dd), 0, 1)
            h = h - .1 * np.exp(-(np.hypot(x - q[0] - tt * dd[0], y - q[1] - tt * dd[1]) / .013) ** 2)
            q, p = p1, a0 + np.pi + rr.uniform(-.75, .75)
    e = smooth(0, .14, MED - r - (fbm(x * 2, y * 2, 4, 3, 14) - .5) * .1)
    z = .17 * e + h * e - .4 * (1 - e)
    m = grid(n - 1, n - 1, lambda u, v: ((u * 2 - 1) * MED, (v * 2 - 1) * MED, z.T))
    m.c[:] = rgb('#a39b84') * (.8 + .35 * fbm(m.v[:, 0:1] * .8, m.v[:, 1:2] * .8, 5, 4, 2))
    # Oyuklar koyu: kabartma uzaktan okunur
    dark = np.clip(.4 + h.T.ravel() * 3.2, .34, 1.15)
    m.c *= dark[:, None]
    keep = np.hypot(m.v[:, 0], m.v[:, 1])[m.f].max(1) < MED - .01
    m.f = m.f[keep]
    a = np.linspace(0, TAU, 64)
    cut(np.stack([MED * np.cos(a), MED * np.sin(a)], 1))
    return m


stones.append(medallion())
seed = 0
for r0, r1, n, gap, miss in ((4.0, 5.15, 16, .05, 0), (5.2, 6.5, 22, .07, .1), (20.4, 22.1, 66, .1, .2), (22.1, 23.9, 74, .11, .26), (23.9, 25.6, 78, .1, .14)):
    off = R.uniform(0, 1)
    edges = (np.arange(n + 1) + off + np.r_[R.uniform(-.17, .17, n), 0]) / n * TAU
    edges[-1] = edges[0] + TAU
    for i in range(n):
        seed += 1
        if R.random() < miss:
            continue
        stones.append(polar(r0, r1 + R.uniform(-.1, .1), edges[i], edges[i + 1], gap * R.uniform(.7, 1.5), R.uniform(.06, .15), seed))

# Dört yol ve aralardaki tek tük düz taşlar: düzensiz çokgen
def flag(cx, cy, r, seed, lod=10):
    k = R.integers(5, 8)
    ang = np.sort((np.arange(k) + R.uniform(-.28, .28, k)) / k * TAU)
    rad = r * R.uniform(.82, 1.12, k)
    a = np.linspace(0, TAU, 73)
    pts = np.stack([rad * np.cos(ang), rad * np.sin(ang)], 1)
    # Köşeleri yumuşatılmış çokgen sınırı
    edge = np.zeros_like(a)
    for i, q in enumerate(a):
        d = np.array([np.cos(q), np.sin(q)])
        t = 9.
        for j in range(k):
            p0, p1 = pts[j], pts[(j + 1) % k]
            m = np.array([d, p0 - p1]).T
            try:
                s, w = np.linalg.solve(m, p0)
            except np.linalg.LinAlgError:
                continue
            if s > 0 and -1e-6 <= w <= 1 + 1e-6:
                t = min(t, s)
        edge[i] = t
    edge = np.convolve(np.r_[edge[-6:-1], edge, edge[1:6]], np.ones(7) / 7, 'same')[5:-5]
    th = R.uniform(.05, .13)

    def f(u, v):
        q = v * TAU
        rr = u * np.interp(q, a, edge)
        x, y = cx + rr * np.cos(q), cy + rr * np.sin(q)
        d = 1 - u
        e = smooth(0, .2 + (fbm(x * 2, y * 2, seed, 3, seed) - .5) * .2, d)
        z = -.35 + (th + .35) * e ** .55 + (fbm(x * 1.2, y * 1.2, seed, 4, seed) - .5) * .1 + (noise(x * 7, y * 7, seed, seed) - .5) * .015
        return x, y, z
    m = grid(lod, 40, f, c=stone_color(1)[0])
    cut(np.stack([cx + edge * np.cos(a), cy + edge * np.sin(a)], 1))
    return m


for k in range(4):
    a = k * TAU / 4 + TAU / 8
    ca, sa = np.cos(a), np.sin(a)
    for s in np.arange(7.3, 20, 1.22):
        for t in (-1.15, 0.05, 1.2):
            seed += 1
            if R.random() < .16:
                continue
            u, w = s + R.uniform(-.16, .16) + (.5 if t > 1 else 0), t + R.uniform(-.13, .13)
            stones.append(flag(u * ca - w * sa, u * sa + w * ca, R.uniform(.66, .84), seed))
for _ in range(70):
    r, a = 7.5 + 12 * R.random() ** .7, R.uniform(0, TAU)
    seed += 1
    stones.append(flag(r * np.cos(a), r * np.sin(a), R.uniform(.22, .55), seed, 8))
stones = join(stones)
print('stones', len(stones.v))

soft = cv2.GaussianBlur(mask, (0, 0), 2)
at = lambda q: np.clip(((q / SIZE + .5) * 1024).astype(int), 0, 1023)
grass = lambda x, y: soft[at(y), at(x)]
patch = lambda x, y, s=.16, k=0: fbm(x * s + 9, y * s + 3, k, 4, 40 + k)


def spots(n, accept=None, rmax=None):
    x, y = R.uniform(-32.5, 32.5, (2, n))
    if accept is not None:
        k = R.random(n) < accept(x, y)
        x, y = x[k], y[k]
    return x, y


# ---- Küçük parçalar ----
def leaf(kind, seed):
    rr = np.random.default_rng(seed)
    curl, bend = rr.uniform(-.5, .9), rr.uniform(-.3, .5)

    def f(u, v):
        t = u
        w = {0: np.sin(np.pi * t ** .8) ** .8 * .27, 1: np.sin(np.pi * t ** .6) * .36, 2: np.sin(np.pi * t) ** .6 * .17}[kind]
        if kind == 1:
            w = w * (1 + .1 * np.sin(t * 40))
        s = v * 2 - 1
        y = s * w
        z = np.abs(s) ** 1.6 * w * curl + bend * (t - .5) ** 2 + .02 + .03 * np.sin(t * 14 + s * 3)
        return t - .5, y, z
    m = grid(12, 6, f)
    s = np.abs(m.uv[:, 1] * 2 - 1)
    vein = np.exp(-(s / .16) ** 2) * .35 + .12 * (np.sin(m.uv[:, 0] * 60 - s * 9) > .6)
    m.c = m.c * (.85 + vein - .2 * s)[:, None]
    return m


LEAF = np.array([rgb(c) for c in ('#8a6233', '#6e4a2b', '#a5854a', '#5c3b26', '#8f5636', '#86843f', '#b08f58', '#4d3422')])
x, y = spots(17000, lambda x, y: .06 + .3 * smooth(.5, .75, patch(x, y, .2, 1)) + .8 * smooth(23, 29, np.hypot(x, y)))
k = np.hypot(x, y) > 6.6 + R.uniform(-1, 1, len(x))
x, y = x[k], y[k]
n = len(x)
leaves = scatter([leaf(i % 3, i) for i in range(9)], x, y, R.uniform(.01, .09, n) + .12 * (1 - grass(x, y)), R.uniform(0, TAU, n), R.uniform(.22, .62, n), R.normal(0, .22, n), LEAF[R.integers(len(LEAF), size=n)] * R.uniform(.7, 1.2, (n, 1)), R)

peb = []
for i in range(6):
    m = ico(2)
    q = noise(m.v[:, 0] * 1.4 + i * 9, m.v[:, 1] * 1.4, m.v[:, 2] * 1.4, i)
    m.v = m.v * (.75 + .5 * q)[:, None] * [1, .8, .5]
    peb.append(m)
x, y = spots(30000, lambda x, y: .12 + .8 * smooth(.5, .72, patch(x, y, .3, 2)) * grass(x, y))
n = len(x)
pebbles = scatter(peb, x, y, np.zeros(n), R.uniform(0, TAU, n), .035 + .13 * R.random(n) ** 3, None, stone_color(n) * R.uniform(.8, 1.25, (n, 1)), R)

twig = []
for i in range(6):
    t = np.linspace(-.5, .5, 9)
    p = np.stack([t, np.cumsum(R.normal(0, .03, 9)), .03 + np.abs(np.cumsum(R.normal(0, .012, 9)))], 1)
    twig.append(tube(p, np.linspace(.022, .009, 9), 6))
x, y = spots(1500, lambda x, y: .35 + .6 * smooth(20, 28, np.hypot(x, y)))
k = np.hypot(x, y) > 7; x, y = x[k], y[k]
n = len(x)
twigs = scatter(twig, x, y, np.full(n, .05) + .1 * (1 - grass(x, y)), R.uniform(0, TAU, n), R.uniform(.5, 1.5, n), None, rgb('#5b4129') * R.uniform(.6, 1.5, (n, 1)), R)


def tuft(k, h, w, seed):
    """Yosun: sık, kısa sivri yapraklar."""
    rr = np.random.default_rng(seed)
    v, f = [], []
    for i in range(k):
        a, r = rr.uniform(0, TAU), rr.random() ** .5
        bx, by = r * np.cos(a), r * np.sin(a)
        lean = rr.normal(0, .35, 2) + [bx * .6, by * .6]
        q = rr.uniform(0, TAU)
        hh = h * rr.uniform(.6, 1.2) * (1.1 - .5 * r)
        o = len(v)
        dx, dy = np.cos(q) * w, np.sin(q) * w
        v += [(bx - dx, by - dy, 0), (bx + dx, by + dy, 0), (bx + lean[0] * hh, by + lean[1] * hh, hh)]
        f += [(o, o + 1, o + 2)]
    m = Mesh(v, f)
    m.c = m.c * (.45 + .75 * m.v[:, 2:3] / h)
    return m


GREEN = np.array([rgb(c) for c in ('#5f8a2c', '#4d7a28', '#79a03a', '#3f6b2a', '#8aa844')])
moss_at = lambda x, y: np.clip(smooth(.36, .56, patch(x, y, .33, 3)) * .85 + .15, 0, 1)
x, y = spots(420000, lambda x, y: moss_at(x, y) * np.clip(grass(x, y) * 1.3 - .12, 0, 1) * (1 - .6 * smooth(25, 31, np.hypot(x, y))))
n = len(x)
moss = scatter([tuft(16, .5, .07, i) for i in range(8)], x, y, np.full(n, -.01), R.uniform(0, TAU, n), R.uniform(.09, .19, n), None, GREEN[R.integers(len(GREEN), size=n)] * R.uniform(.65, 1.15, (n, 1)), R)

# Taşların üstünde ve kenarında yosun
x, y = spots(150000, lambda x, y: smooth(.52, .7, patch(x, y, .8, 4)) * np.clip(1.15 - grass(x, y), 0, 1) * smooth(5.0, 8, np.hypot(x, y)))
n = len(x)
moss2 = scatter([tuft(14, .35, .08, 50 + i) for i in range(6)], x, y, np.full(n, .09), R.uniform(0, TAU, n), R.uniform(.05, .11, n), None, GREEN[R.integers(len(GREEN), size=n)] * R.uniform(.7, 1.2, (n, 1)), R)


def clover(seed):
    ms = []
    for i in range(3):
        def f(u, v):
            a = (v - .5) * 1.7
            r = u * .5 * (1 - .22 * np.exp(-(a / .2) ** 2))
            return r * np.cos(a), r * np.sin(a), .16 + .1 * u * u - .06 * np.abs(a)
        m = grid(4, 8, f)
        m.c = m.c * (.75 + .5 * np.exp(-((m.uv[:, 0] - .55) / .14) ** 2))[:, None]
        ms.append(m.rot('z', i * TAU / 3))
    return join(ms)


x, y = spots(60000, lambda x, y: .85 * smooth(.56, .68, patch(x, y, .24, 5)) * grass(x, y) * smooth(6, 8, np.hypot(x, y)))
n = len(x)
clovers = scatter([clover(0)], x, y, R.uniform(0, .05, n), R.uniform(0, TAU, n), R.uniform(.12, .3, n), R.normal(0, .25, n), GREEN[R.integers(3, size=n)] * R.uniform(.75, 1.25, (n, 1)), R)

# ---- Malzemeler ----
s = reset()


def base(name, rough_noise=.35, scale=6., moss=0.):
    k = Nodes(name)
    col = k.n('VertexColor', layer_name='Col').outputs[0]
    geo = k.n('NewGeometry')
    nz = k.n('TexNoise', {'Vector': geo.outputs['Position'], 'Scale': scale, 'Detail': 6., 'Roughness': .65}).outputs[0]
    c = k.mixc(rough_noise, col, k.mixc(1., col, k.ramp(nz, [(.3, .35), (.5, .9), (.7, 1.5)]), 'MULTIPLY'))
    if moss:
        big = k.n('TexNoise', {'Vector': geo.outputs['Position'], 'Scale': .9, 'Detail': 8., 'Roughness': .7}).outputs[0]
        fine = k.n('TexNoise', {'Vector': geo.outputs['Position'], 'Scale': 22., 'Detail': 3.}).outputs[0]
        g = k.ramp(fine, [(.3, rgb('#3c5a22')), (.7, rgb('#7d9440'))])
        c = k.mixc(k.ramp(big, [(.5, 0.), (.64, moss)]), c, g)
        lichen = k.n('TexNoise', {'Vector': geo.outputs['Position'], 'Scale': 3.1, 'Detail': 9., 'Roughness': .8}).outputs[0]
        c = k.mixc(k.ramp(lichen, [(.62, 0.), (.68, .55)]), c, (*rgb('#c9c6a8'),))
    b = k.n('Bump', {'Height': nz, 'Strength': .45, 'Distance': .03}).outputs[0]
    return k.out(k.n('BsdfDiffuse', {'Color': c, 'Normal': b}).outputs[0])


def soil():
    k = Nodes('soil')
    p = k.n('NewGeometry').outputs['Position']
    nz = lambda sc, d=8., r=.62: k.n('TexNoise', {'Vector': p, 'Scale': sc, 'Detail': d, 'Roughness': r}).outputs[0]
    a = k.ramp(nz(1.2), [(.3, rgb('#3d2c1c')), (.5, rgb('#5b4329')), (.72, rgb('#7a5f3c'))])
    a = k.mixc(.6, a, k.ramp(nz(11.), [(.35, rgb('#2f2114')), (.65, rgb('#8a6c46'))]))
    a = k.mixc(k.ramp(nz(.33), [(.4, 0.), (.6, .75)]), a, k.ramp(nz(9.), [(.3, rgb('#33491d')), (.7, rgb('#66802f'))]))
    h = k.n('Math', {0: nz(5.), 1: nz(26., 4.)}, operation='ADD').outputs[0]
    b = k.n('Bump', {'Height': h, 'Strength': .8, 'Distance': .09}).outputs[0]
    return k.out(k.n('BsdfDiffuse', {'Color': a, 'Normal': b}).outputs[0])


g = grid(400, 400, lambda u, v: ((u - .5) * 70, (v - .5) * 70, (fbm(u * 40, v * 40, 0, 4, 77) - .5) * .14 - .02))
if g.normals()[1000][2] < 0:
    g.f = g.f[:, ::-1]
add(g, 'soil', soil())
add(stones, 'stones', base('stone', .75, 3.5, .8))
for name, m, k in (('leaves', leaves, .3), ('pebbles', pebbles, .4), ('twigs', twigs, .6), ('moss', moss, .2), ('moss2', moss2, .2), ('clovers', clovers, .2)):
    print(name, len(m.f))
    add(m, name, base(name, k, 9.))

import bpy
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = SIZE
o = bpy.data.objects.new('c', cam); o.location = (0, 0, 10); s.collection.objects.link(o); s.camera = o
s.world.use_nodes = True
v = bpy.context.view_layer
v.use_pass_diffuse_color = v.use_pass_normal = v.use_pass_ambient_occlusion = True
s.world.light_settings.distance = .5
s.render.resolution_x = s.render.resolution_y = PX
s.cycles.samples = 16
if len(sys.argv) > 3:  # deneme: yalnız bir köşe (x0 y0 x1 y1, 0..1)
    b = [float(a) for a in sys.argv[3:7]]
    s.render.use_border = s.render.use_crop_to_border = True
    s.render.border_min_x, s.render.border_min_y, s.render.border_max_x, s.render.border_max_y = b
s.cycles.use_adaptive_sampling = False
s.cycles.max_bounces = 0
s.cycles.use_denoising = False
s.render.filepath = os.path.join(OUT, 'pass.exr')
s.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'
s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'
s.render.image_settings.color_depth = '16'
s.render.image_settings.exr_codec = 'ZIP'
cv2.imwrite(os.path.join(OUT, 'mask.png'), (mask[::-1] * 255).astype(np.uint8))
import time; t0 = time.time()
bpy.ops.render.render(write_still=True)
print('render', time.time() - t0)
