"""Yılanın başı, gövde dokusu ve altı deri: python skins.py CIKTI
head.npz (ağlar), body_n.png, head_n.png ve <deri>_body.png / <deri>_head.png yazar."""
import sys, os
import numpy as np
import cv2
from scipy.spatial import cKDTree
from kit import *

# ---- Baş: s=0 boyun, s=1 burun ucu. Birim: boyun yarıçapı. x sağ, y yukarı, z ileri. ----
LEN = 3.15


def curve(s, pts):
    """Yumuşak (monoton) eğri."""
    from scipy.interpolate import PchipInterpolator
    x, y = zip(*pts)
    return PchipInterpolator(x, y)(s)


width = lambda s: curve(s, [(0, 1), (.14, 1.08), (.34, 1.42), (.5, 1.40), (.68, 1.12), (.84, .92), (.94, .70), (1, .0)])
top = lambda s: curve(s, [(0, 1), (.2, 1.06), (.4, 1.20), (.55, 1.12), (.72, .80), (.88, .58), (.96, .36), (1, -.12)])
low = lambda s: curve(s, [(0, 1), (.15, .98), (.35, .86), (.6, .66), (.85, .50), (.95, .34), (1, .10)])
lip = lambda s: curve(s, [(0, -.02), (.22, .12), (.36, -.02), (.6, -.16), (.85, -.10), (1, -.12)])
zpos = lambda s: LEN * s

EYE = np.array([.86, .74, LEN * .56])
ER = .50


def skull_point(s, a):
    """a: 0 sağ dudak çizgisi, pi/2 tepe, pi sol dudak çizgisi."""
    w, h, m = width(s), top(s), lip(s)
    c, d = np.cos(a), np.sin(a)
    e = 2.25  # köşeli elips: yanaklar dolgun
    k = (np.abs(c) ** e + np.abs(d) ** e) ** (-1 / e)
    x, y = w * c * k, m + (h - m) * d * k
    z = zpos(s) + 0 * x
    # Kaş çıkıntısı ve göz çukuru
    for sx in (-1, 1):
        q = np.sqrt((x - sx * EYE[0]) ** 2 + (y - EYE[1]) ** 2 + (z - EYE[2]) ** 2)
        ridge = .13 * np.exp(-((q - ER * 1.02) / .2) ** 2) * (d > 0)
        x, y = x + sx * ridge * .5, y + ridge
    # Burun üstü sırt ve burun delikleri
    y = y + .05 * np.exp(-(x / .3) ** 2) * smooth(.6, .8, s) * (1 - smooth(.93, 1, s))
    for sx in (-1, 1):
        q = np.hypot(x - sx * .40, (z - LEN * .925) * .8)
        y = y - .12 * np.exp(-(q / .085) ** 2) * (d > .2) + .035 * np.exp(-((q - .15) / .07) ** 2) * (d > .2)
    return x, y, z


def jaw_point(s, a):
    """a: 0 sağ dudak, pi/2 çene altı, pi sol dudak."""
    w, h, m = width(s) * (1 - .045 * smooth(.2, .5, s)), low(s), lip(s)
    c, d = np.cos(a), np.sin(a)
    e = 2.2
    k = (np.abs(c) ** e + np.abs(d) ** e) ** (-1 / e)
    x, y = w * c * k, m - (h + m) * d * k
    return x, y, zpos(s) * (1 - .028 * smooth(.6, 1, s)) + 0 * x


def warp(t):
    """Burun ucuna doğru sıklaşan örnekleme."""
    return 1 - (1 - t) ** 1.55


NS, NA = 56, 48
# Üst kafa: s 0..1, a -.06..pi+.06. uv: (açı, s). Boyun halkası gövdeyle aynı açı düzeninde.
S0 = .10
skull = grid(NA, NS, lambda u, v: np.stack(skull_point(warp(v), np.pi * u), 0))
jaw = grid(NA, NS, lambda u, v: np.stack(jaw_point(warp(v), np.pi * u), 0))


def inner(point, sign):
    """Ağız içi: dudaktan içeri, sığ oyuk."""
    def f(u, v):
        s = mix(.02, .985, warp(v))
        x0, y0, z = point(s, 0 * u)
        t = u * 2 - 1
        return -x0 * .97 * t, y0 + sign * (.30 * (1 - t ** 2) ** .7) * smooth(0, .3, 1 - v) * smooth(0, .25, v + .15) - sign * .0, z
    m = grid(20, 26, f)
    t = np.abs(m.uv[:, 0] * 2 - 1)
    m.c = mix(rgb('#8e1f33'), rgb('#e8808a'), smooth(.35, 1, t)[:, None]) * (.35 + .65 * smooth(0, .6, m.uv[:, 1]))[:, None]
    return m


palate, floor = inner(skull_point, 1), inner(jaw_point, -1)


def facing(m, out):
    """Yüzleri dışa çevirir. out(v): köşe için dış yön."""
    n = m.normals()
    if (n * out(m.v)).sum() < 0:
        m.f = m.f[:, ::-1]
    return m


facing(skull, lambda v: v - [0, 0, 1.6]); facing(jaw, lambda v: v - [0, 0, 1.6])
facing(palate, lambda v: np.array([0, -1, 0])); facing(floor, lambda v: np.array([0, 1, 0]))


def tongue():
    ms = []
    for sx in (-1, 1):
        t = np.linspace(0, 1, 16)
        x = sx * (.05 + .28 * smooth(.62, 1, t) ** 1.2)
        ms.append(tube(np.stack([x, .02 * np.sin(t * 6), 2.4 * t], 1), .075 * (1 - .75 * t) + .012, 6))
    m = join(ms); m.c[:] = rgb('#e0384f')
    return m


def eye():
    # z ekseni göz bebeğine bakar; uv: göz bebeği çevresinde düz izdüşüm
    def f(u, v):
        a, b = u * TAU, v * np.pi
        return np.sin(b) * np.cos(a), np.sin(b) * np.sin(a), np.cos(b)
    m = grid(32, 20, f)
    b = m.uv[:, 1] * np.pi
    a = m.uv[:, 0] * TAU
    m.uv = np.stack([.5 + b / np.pi * .98 * np.cos(a) * .5, .5 + b / np.pi * .98 * np.sin(a) * .5], 1)
    return facing(m, lambda v: v)


def lid():
    """Üst göz kapağı: yarım küre kabuk; kapanınca öne döner."""
    def f(u, v):
        a, b = u * np.pi, v * np.pi
        return np.cos(a) * np.sin(b) * 1.0, np.sin(a) * np.sin(b), np.cos(b)
    m = grid(18, 18, f).scale(1.07)
    m.uv = np.stack([.5 + m.v[:, 0] * .06, .52 + m.v[:, 2] * .05], 1)
    return facing(m, lambda v: v)


# ---- Pullar ----
def body_height(n_around=20, W=1024, H=1024):
    """Üst üste binen eşkenar pullar; karında geniş plakalar. v bir çevre uzunluğu boyunca tekrar eder."""
    u, v = np.meshgrid((np.arange(W) + .5) / W, (np.arange(H) + .5) / H)
    N, M = n_around, 24
    best = np.zeros((H, W), np.float32)
    # Her pul: arkaya (v azalan yön) doğru binen yuvarlak uçlu baklava
    for row in range(-2, 3):
        jv = np.floor(v * M) + row
        off = (jv % 2) * .5
        for col in (-1, 0, 1):
            ju = np.floor(u * N - off) + col
            du = u * N - off - ju - .5
            dv = v * M - jv - .5
            # dv: +1.3 (arka uç) .. -1.0 (ön kök)
            t = (dv + .95) / 2.1
            hw = .60 * np.clip(np.sin(np.pi * np.clip(t, 0, 1) ** .82), 0, 1) ** .62
            inside = np.clip(1 - np.abs(du) / np.maximum(hw, 1e-3), 0, 1) * (t > 0) * (t < 1)
            h = np.where(inside > 0, .28 + .55 * t + .22 * np.minimum(inside * 2.2, 1) ** .5 + .07 * np.exp(-(du / .07) ** 2) * t, 0)
            best = np.maximum(best, h)
    # Karın plakaları: u=.75 çevresi
    q = np.abs(u - .75) / .13
    tv = (v * M / 1.0) % 1
    belly = .35 + .5 * tv * (1 - smooth(.88, 1, tv)) + .15
    m = 1 - smooth(.85, 1.0, q)
    return mix(best, belly, m), u, v, q


def normal_map(h, px, py, strength):
    """h: yükseklik; px, py: bir pikselin gerçek boyu (dizi ya da sayı)."""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / (2 * px)
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / (2 * py)
    n = np.dstack([-gx * strength, -gy * strength, np.ones_like(h)])
    return n / np.linalg.norm(n, axis=2, keepdims=True)


def save_normal(path, n):
    """Resim satırı 0 = v 0 (oyunda invertY kapalı)."""
    cv2.imwrite(path, ((n * .5 + .5)[..., ::-1] * 255 + .5).astype(np.uint8))


def save(path, c):
    cv2.imwrite(path, (to_srgb(c)[..., ::-1] * 255 + .5).astype(np.uint8))


# ---- Deri desenleri. back: 0 sırt .. 1 karın; len: gövde boyunca (1 = bir çevre) ----
def C(*h):
    return [rgb(x) for x in h]


def tri(x):
    return np.abs((x % 1) * 2 - 1)


def layer(c, col, m):
    return c + (col - c) * np.clip(m, 0, 1)[..., None]


def pattern(name, side, back, l, n1, n2):
    """side: -1..1 (sırtın solu/sağı), back: |side|, n1/n2: gürültü alanları."""
    wob = (n1 - .5)
    if name == 'emerald':
        a, b, w, y = C('#0f9a3c', '#0a6b33', '#f4f7d2', '#c8e04a')
        c = np.broadcast_to(a, back.shape + (3,)) * (.8 + .5 * n2[..., None])
        c = layer(c, b, smooth(.1, .5, back) * .55)
        c = layer(c, y, smooth(.52, .86, back))
        d = np.abs(tri(l * 2) - .5) * 1.1 + back * 2.1 + wob * .5
        c = layer(c, w, 1 - smooth(.30, .36, d))
        c = layer(c, b, np.exp(-((d - .43) / .06) ** 2) * .85)
        return c
    if name == 'coral':
        r, k, w = C('#d3202a', '#15110f', '#f3e3bd')
        t = (l * 2 + wob * .16) % 1
        c = np.broadcast_to(r, back.shape + (3,)) * (.8 + .4 * n2[..., None])
        e = .018
        c = layer(c, k, smooth(.5 - e, .5 + e, t))
        c = layer(c, w, smooth(.60 - e, .60 + e, t) * (1 - smooth(.86 - e, .86 + e, t)))
        c = layer(c, k, smooth(0, .01, t) * (1 - smooth(.035, .05, t)))
        return c
    if name == 'ocean':
        a, b, y, w = C('#1257c9', '#0a2468', '#1fd6e8', '#cdf6ff')
        c = layer(np.broadcast_to(a, back.shape + (3,)) * (.75 + .5 * n2[..., None]), b, smooth(.0, .32, .32 - back + wob * .3))
        d = np.hypot((tri(l * 4) - 1) * .62, (back - .46) * 1.7) + wob * .18
        c = layer(c, b, 1 - smooth(.33, .4, d)); c = layer(c, y, 1 - smooth(.2, .27, d)); c = layer(c, w, 1 - smooth(.06, .12, d))
        c = layer(c, y, smooth(.72, .95, back))
        return c
    if name == 'sunset':
        a, w, y = C('#f08a12', '#fff2cf', '#ffc93a')
        c = np.broadcast_to(w, back.shape + (3,)) * (.9 + .15 * n2[..., None])
        d = np.minimum(np.abs(tri(l * 2 + .1) - .55 + wob * .5) * 1.0 + np.clip(back - .42, 0, 1) * 1.8, np.abs(back - .08 + wob * .3) * 4.2)
        c = layer(c, y, 1 - smooth(.42, .5, d)); c = layer(c, a, 1 - smooth(.30, .38, d))
        return c
    if name == 'royal':
        k, g, t = C('#241710', '#c98a3c', '#f0cf93')
        c = np.broadcast_to(k, back.shape + (3,)) * (.8 + .5 * n2[..., None])
        d = np.hypot((tri(l * 3 + .25) - 1) * .85, (back - .58) * 1.15) + wob * .42
        c = layer(c, g, 1 - smooth(.46, .52, d)); c = layer(c, t, np.exp(-((d - .44) / .045) ** 2) * .9); c = layer(c, k, 1 - smooth(.10, .15, d))
        s = np.abs(back) + wob * .2
        c = layer(c, g, (1 - smooth(.07, .11, s)) * smooth(.35, .5, tri(l * 3)))
        c = layer(c, t, smooth(.80, .95, back))
        return c
    if name == 'candy':
        p, v, b, w = C('#ff4fa3', '#6a2be0', '#2fd0ff', '#fff0fb')
        t = (np.sin(TAU * (l + wob * .25)) + 1) / 2
        c = np.asarray(p) * (1 - t)[..., None] + np.asarray(v) * t[..., None]
        c = layer(c, b, smooth(.5, .95, back) * .8) * (.85 + .3 * n2[..., None])
        d = tri(l * 4 + side * .9) + wob * .25
        c = layer(c, w, (1 - smooth(.10, .15, d)) * (1 - smooth(.42, .5, back)))
        return c
    raise KeyError(name)


SKINS = {'emerald': '#eef0c0', 'coral': '#f6e4c8', 'ocean': '#d6f4ff', 'sunset': '#fff6df', 'royal': '#f4e2c0', 'candy': '#fff0fa'}

if __name__ == '__main__':
    OUT = sys.argv[1]
    os.makedirs(OUT, exist_ok=True)
    W = 1024
    h, u, v, q = body_height(W=W, H=W)
    def blur(h, s):  # kenarları birbirine dikişsiz bağlanan bulanıklık
        k = 40
        return cv2.GaussianBlur(np.pad(h, k, 'wrap').astype(np.float32), (0, 0), s)[k:-k, k:-k]
    h = blur(h, .8)
    save_normal(f'{OUT}/body_n.png', normal_map(h, TAU / W, TAU / W, .115))
    cav = np.clip(.45 + (h - blur(h, 9)) * 1.6 + .45, .4, 1.15)
    side = np.abs(((u - .25 + .5) % 1) - .5) * 2      # 0 sırt, 1 karın ortası
    signed = (((u - .25 + .5) % 1) - .5) * 2
    n1, n2 = fbm(u * 6, v * 6, 0, 4, 3, 6), fbm(u * 24, v * 24, 0, 3, 5, 24)
    # Pul başına küçük renk farkı
    sc = noise(np.floor(u * 20), np.floor(v * 24), 0, 9, 40)
    for name, belly in SKINS.items():
        c = pattern(name, signed, side, v, n1, n2) * (.88 + .24 * sc[..., None])
        c = layer(c, rgb(belly) * (.85 + .2 * n2[..., None]), 1 - smooth(.8, 1.02, q))
        save(f'{OUT}/{name}_body.png', c * cav[..., None])

    # Baş dokusu: üst yarı (u 0..0.5 skull), alt yarı (u .5..1 jaw); v = burun yönü
    a, t = np.meshgrid((np.arange(W) + .5) / W, (np.arange(W) + .5) / W)
    P = np.zeros((W, W, 3)); half = W // 2
    P[:, :half] = np.dstack(skull_point(warp(t[:, :half]), np.pi * a[:, :half] * 2))
    P[:, half:] = np.dstack(jaw_point(warp(t[:, half:]), np.pi * (a[:, half:] - .5) * 2))
    rng = np.random.default_rng(4)

    def plates(seed_n, density):
        """Yüzeye aralıklı serpilmiş merkezler (dart atma)."""
        idx = rng.integers(0, W, (seed_n, 2))
        pts = P[idx[:, 0], idx[:, 1]]
        keep, tree = [], []
        cells = {}
        for p in pts:
            r = density(p)
            k = tuple((p / .4).astype(int))
            near = [q for dx in (-1, 0, 1) for dy in (-1, 0, 1) for dz in (-1, 0, 1) for q in cells.get((k[0] + dx, k[1] + dy, k[2] + dz), ())]
            if all(np.sum((p - q) ** 2) > r * r for q in near):
                keep.append(p); cells.setdefault(k, []).append(p)
        return np.array(keep)
    dens = lambda p: .17 + .16 * smooth(1.0, 2.0, p[2]) * smooth(.1, .5, p[1]) * (1 - smooth(.5, .95, abs(p[0]))) - .03 * smooth(2.2, 3, p[2])
    cen = plates(26000, dens)
    print('plates', len(cen))
    d, ix = cKDTree(cen).query(P.reshape(-1, 3), k=2)
    edge = ((d[:, 1] - d[:, 0]) / np.maximum(d[:, 1], 1e-4)).reshape(W, W)
    dome = np.clip(1 - (d[:, 0].reshape(W, W) / .22) ** 2, 0, 1)
    hh = smooth(0, .34, edge) * .75 + dome * .25
    hh = cv2.GaussianBlur(hh.astype(np.float32), (0, 0), 1.2)
    tone = np.random.default_rng(1).uniform(.86, 1.1, len(cen))[ix[:, 0]].reshape(W, W)
    pu = np.linalg.norm(np.gradient(P, axis=1), axis=2); pv = np.linalg.norm(np.gradient(P, axis=0), axis=2)
    nn = normal_map(hh, np.maximum(pu, 7e-4), np.maximum(pv, 7e-4), .045)
    seam = np.minimum(np.minimum(np.abs(a - .5), a), 1 - a)
    nn = mix(np.array([0, 0, 1.]), nn, (smooth(0, .012, seam) * smooth(0, .03, 1 - t))[..., None])
    save_normal(f'{OUT}/head_n.png', nn / np.linalg.norm(nn, axis=2, keepdims=True))
    x, y, z = P[..., 0], P[..., 1], P[..., 2]
    jawmask = (a > .5)
    n1, n2 = fbm(x * 1.6, y * 1.6, z * 1.6, 4, 3), fbm(x * 6, y * 6, z * 6, 3, 5)
    lipline = np.where(jawmask, np.minimum(a - .5, 1 - a), np.minimum(a, .5 - a))
    MARK = {'emerald': ('#0a6b33', '#f4f7d2'), 'coral': ('#15110f', '#f3e3bd'), 'ocean': ('#0a2468', '#1fd6e8'), 'sunset': ('#f08a12', '#ffc93a'), 'royal': ('#241710', '#f0cf93'), 'candy': ('#6a2be0', '#fff0fb')}
    for name, belly in SKINS.items():
        sd = np.clip(1 - y / 1.1, 0, 1) * .95
        l = z / TAU
        c = pattern(name, np.sign(x) * sd, sd, l * 0 + .31, n1, n2)
        if name == 'coral':
            c = np.broadcast_to(rgb('#15110f'), P.shape) * 1.
            c = layer(c, rgb('#f3e3bd'), smooth(.42, .62, z + (n1 - .5) * .2) * (1 - smooth(1.05, 1.2, z + (n1 - .5) * .2)))
            c = layer(c, rgb('#d3202a'), smooth(2.35, 2.5, z + (n1 - .5) * .25))
        dk, lt = (rgb(q) for q in MARK[name])
        if name != 'coral':
            # Tepede ok biçimli işaret, gözden boyna bant
            arrow = np.abs(np.abs(x) - (1.95 - z) * .42) + 9 * (z > 1.95) + 9 * (z < .1)
            c = layer(c, lt, (1 - smooth(.07, .12, arrow + (n1 - .5) * .12)) * (y > .5) * .95)
            band = np.abs(y - .42 - .12 * (z - 1.7)) / .2 + 9 * (z > 1.9)
            c = layer(c, dk, (1 - smooth(.6, 1, band + (n1 - .5) * .5)) * (np.abs(x) > .7))
        c = layer(c, rgb(belly), np.where(jawmask, smooth(.10, .24, lipline), 0))
        # Dudak kenarı açık, burun delikleri koyu
        c = layer(c, rgb(belly), (1 - smooth(.012, .05, lipline)) * smooth(.35, .8, z) * .75)
        for sx in (-1, 1):
            q = np.hypot(x - sx * .40, (z - LEN * .925) * .8)
            c = layer(c, rgb('#120a08'), (1 - smooth(.05, .085, q)) * ~jawmask)
            e = np.sqrt((x - sx * EYE[0]) ** 2 + (y - EYE[1]) ** 2 + (z - EYE[2]) ** 2)
            c = layer(c, dk * .5, (1 - smooth(ER * .98, ER * 1.22, e)) * .85)
        c = c * tone[..., None] * (.5 + .55 * smooth(0, .22, edge))[..., None]
        save(f'{OUT}/{name}_head.png', c)
    # Göz: altın iris, dikey ama dost canlısı bebek
    n = 512
    gx, gy = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n))
    r, an = np.hypot(gx, gy), np.arctan2(gy, gx)
    fib = fbm(np.cos(an) * 9, np.sin(an) * 9, r * 2.5, 4, 6)
    iris = mix(rgb('#ffb400'), rgb('#fff07a'), smooth(.3, .75, fib)[..., None]) * (.55 + .7 * smooth(.05, .3, r))[..., None]
    iris = layer(iris, rgb('#8a3a00'), smooth(.28, .40, r) * .9)
    c = np.broadcast_to(rgb('#fffaf0'), (n, n, 3)) * (1 - .35 * smooth(.45, .9, r))[..., None]
    c = layer(c, rgb('#2a1204'), 1 - smooth(.415, .435, r)); c = layer(c, iris, 1 - smooth(.385, .40, r))
    c = layer(c, rgb('#080404'), 1 - smooth(.95, 1.05, np.hypot(gx / .17, gy / .29)))
    save(f'{OUT}/eye.png', c)
    # Ağların uv'si: skull u 0..0.5, jaw u .5..1
    skull.uv[:, 0] *= .5; jaw.uv[:, 0] = .5 + jaw.uv[:, 0] * .5
    parts = {'skull': skull, 'jaw': jaw, 'palate': palate, 'floor': floor, 'tongue': tongue(), 'eye': eye(), 'lid': lid()}
    np.save(f'{OUT}/head.npy', {k: (m.v, m.f, m.c, m.uv) for k, m in parts.items()}, allow_pickle=True)
    print({k: len(m.f) for k, m in parts.items()})
