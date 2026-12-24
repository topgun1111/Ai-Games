"""Meyveler, böğürtlenler, tırtıl, mıknatıs, bitkiler, ağaçlar ve taş yapı: python models.py CIKTI
Bütün ağlar burada z yukarı, y kuzey düzenindedir; oyuna aktarırken eksenler değişir (pack.py)."""
import sys, os
import numpy as np
import cv2
from kit import *
from skins import normal_map, save_normal, save, facing

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/models'
M = {}      # ad -> Mesh
out = lambda v: v


# ---------------- Meyveler ----------------
def direction(u, v):
    """u: çevre, v: 0 alt .. 1 üst."""
    b = np.pi * (1 - v)
    return np.sin(b) * np.cos(TAU * u), np.sin(b) * np.sin(TAU * u), np.cos(b)


def shape(kind, x, y, z):
    a, r = np.arctan2(y, x), np.hypot(x, y)
    top = lambda w, d: 1 - d * np.exp(-(r / w) ** 2) * (z > 0)
    bot = lambda w, d: 1 - d * np.exp(-(r / w) ** 2) * (z < 0)
    if kind == 'orange':
        return .97 * top(.16, .05) * bot(.2, .04) + .012 * np.sin(a * 5) * r * np.abs(z)
    if kind == 'apple':
        return .98 * top(.34, .30) * bot(.30, .16) * (1 + .05 * z) + .022 * np.cos(a * 5) * smooth(.3, -1, z)
    if kind == 'plum':
        g = np.exp(-((np.angle(np.exp(1j * (a - .35)))) / .16) ** 2) * r
        return .97 * top(.2, .10) * (1 + .05 * z * z) - .045 * g
    if kind == 'peach':
        g = np.exp(-((np.angle(np.exp(1j * (a - .5)))) / .15) ** 2) * r
        return .98 * top(.26, .20) * (1 - .02 * z) - .06 * g + .05 * np.exp(-(r / .12) ** 2) * (z < 0)
    if kind == 'melon':
        return .99 * top(.14, .04) * (1 + .012 * np.cos(a * 10))
    if kind == 'lemon':
        return .93 + .16 * np.exp(-(r / .26) ** 2) * (np.abs(z) > .1) + .02 * noise(x * 3, y * 3, z * 3, 5)


FRUIT = ['orange', 'apple', 'plum', 'peach', 'melon', 'lemon']
SQUASH = {'orange': .94, 'apple': .95, 'plum': 1.0, 'peach': .95, 'melon': .95, 'lemon': .96}


def fruit_texture(kind, W=1024, H=512):
    u, v = np.meshgrid((np.arange(W) + .5) / W, (np.arange(H) + .5) / H)
    x, y, z = direction(u, v)
    a = u * TAU
    f = lambda s, o=4, k=0: fbm(x * s, y * s, z * s, o, k)
    h = np.zeros_like(u)
    if kind == 'orange':
        c = mix(rgb('#f57c00'), rgb('#ff9f1a'), f(2.2)[..., None])
        p = noise(x * 34, y * 34, z * 34, 3) * noise(x * 41, y * 41, z * 41, 8)
        pore = smooth(.38, .62, p)
        h = -pore * .012 + (f(9, 3) - .5) * .012
        c = c * (1 - .16 * pore)[..., None]
    if kind == 'apple':
        s = fbm(np.cos(a) * 16, np.sin(a) * 16, z * 1.3, 4, 2)
        side = noise(x * .9 + 3, y * .9, z * .6, 6)
        c = mix(rgb('#c1121f'), rgb('#e63027'), s[..., None])
        g = smooth(.55, .72, s * .55 + side * .6)
        c = layer(c, rgb('#f2c14e'), g * .75)
        c = layer(c, rgb('#b7c43a'), np.exp(-((1 - z) / .10) ** 2) * .9)
        dots = smooth(.86, .93, noise(x * 44, y * 44, z * 44, 7))
        c = layer(c, rgb('#ffe2a8'), dots * .5)
    if kind == 'plum':
        c = mix(rgb('#3b1054'), rgb('#7a1f6b'), smooth(.35, .7, f(1.7))[..., None])
        bloom = smooth(.42, .7, f(2.6, 5, 4)) * .55 * smooth(-.6, .7, z)
        c = layer(c, rgb('#8f8fd0'), bloom)
        c = c * (.92 + .16 * f(30, 2)[..., None])
    if kind == 'peach':
        t = smooth(.35, .68, f(1.3, 4, 9) * .7 + .35 * (z * .5 + .5) * (1 + .3 * np.cos(a)))
        c = mix(rgb('#ffc266'), rgb('#ee4b3c'), t[..., None])
        c = c * (.9 + .2 * noise(x * 60, y * 60, z * 60, 2)[..., None])
        h = (noise(x * 90, y * 90, z * 90, 2) - .5) * .0022
    if kind == 'melon':
        w = (fbm(x * 5, y * 5, z * 3, 4, 3) - .5) * .32
        s = np.abs(((a / TAU * 11 + w) % 1) * 2 - 1)
        c = mix(rgb('#a7cf5a'), rgb('#7fb23c'), f(7)[..., None])
        c = layer(c, rgb('#1d5b2a'), smooth(.42, .62, s + (f(12, 3, 5) - .5) * .5))
        c = layer(c, rgb('#0f3d1d'), smooth(.8, .95, s + (f(12, 3, 5) - .5) * .4) * .8)
    if kind == 'lemon':
        c = mix(rgb('#ffd60a'), rgb('#ffe75a'), f(2)[..., None])
        p = noise(x * 34, y * 34, z * 34, 3) * noise(x * 43, y * 43, z * 43, 8)
        h = -smooth(.35, .62, p) * .010
        c = layer(c, rgb('#b9c93a'), np.exp(-((1 - np.abs(z)) / .07) ** 2) * .6)
    c = c * (.55 + .45 * smooth(-1, -.2, z))[..., None]   # yere değen alt taraf gölgeli
    b = np.maximum(np.sin(np.pi * v), .05)
    return c, normal_map(h, TAU * b / W, np.pi / H, 1.)


def layer(c, col, m):
    return c + (col - c) * np.clip(m, 0, 1)[..., None]


def stem(r, h, bend, col):
    t = np.linspace(0, 1, 7)
    return tube(np.stack([bend * t ** 2, 0 * t, h * t], 1), mix(r * 1.3, r, t) * (1 + .5 * (t > .95)), 8, col)


def leafblade(L, W, lift, droop, col, turn, n=10, k=4):
    def f(u, v):
        w = np.sin(np.pi * u ** .8) ** .9 * W
        s = v * 2 - 1
        return .06 + u * L, s * w, lift * u - droop * u * u + .22 * np.abs(s) * w
    m = grid(n, k, f)
    s = np.abs(m.uv[:, 1] * 2 - 1)
    m.c = np.asarray(col) * (.8 + .5 * np.exp(-(s / .15) ** 2) + .1 * np.sin(m.uv[:, 0] * 40 - s * 6))[:, None]
    return facing(m, lambda v: np.array([0, 0, 1])).rot('z', turn)


STICK_EL = math.radians(47)


def sticker(kind, hw=1.02, hh=.52, e=2.6):
    """Meyvenin yüzeyine yapışık oval etiket; güneye (oyuncuya) bakar."""
    ax = np.array([0, -math.cos(STICK_EL), math.sin(STICK_EL)])
    rt, up = np.array([1., 0, 0]), np.array([0, math.sin(STICK_EL), math.cos(STICK_EL)])

    def f(u, v):
        a, r = u * TAU, v
        k = (np.abs(np.cos(a)) ** e + np.abs(np.sin(a)) ** e) ** (-1 / e)
        p, q = r * k * np.cos(a) * hw, r * k * np.sin(a) * hh
        t = np.hypot(p, q)
        d = ax * np.cos(t)[..., None] + (rt * p[..., None] + up * q[..., None]) * np.sinc(t / np.pi)[..., None]
        d /= np.linalg.norm(d, axis=-1, keepdims=True)
        # Meyvenin oluklarını izlemez, düz durur
        base = np.maximum(shape(kind, *np.moveaxis(d, -1, 0)), .93)
        R = base * (1.016 + .012 * smooth(.9, 1, r))
        w = d * R[..., None] * [1, 1, SQUASH[kind]]
        return w[..., 0], w[..., 1], w[..., 2]
    m = grid(44, 8, f)
    a, r = m.uv[:, 0] * TAU, m.uv[:, 1]
    k = (np.abs(np.cos(a)) ** e + np.abs(np.sin(a)) ** e) ** (-1 / e)
    m.uv = np.stack([.5 + .5 * r * k * np.cos(a), .5 + .5 * r * k * np.sin(a)], 1)
    return facing(m, lambda v: ax)


G = rgb('#4f8f2f')
for k in FRUIT:
    def f(u, v, k=k):
        x, y, z = direction(u, v)
        r = shape(k, x, y, z)
        return x * r, y * r, z * r * SQUASH[k]
    m = facing(grid(56, 36, f), lambda v: v)
    # Dikişte normal kırılmasın diye ilk ve son sütun aynı noktadadır (pack.py birleştirir).
    m.move(0, 0, 0)
    M['fruit_' + k] = m
    top = {'orange': .90, 'apple': .66, 'plum': .87, 'peach': .76, 'melon': .92, 'lemon': 1.02}[k]
    parts = []
    if k == 'orange':
        star = ico(2).scale(.09, .09, .05).move(0, 0, top); star.c[:] = rgb('#6d8a2c'); parts.append(star)
        parts += [leafblade(.95, .30, .35, .55, G, .5), leafblade(.7, .24, .3, .5, G * 1.2, 2.6)]
    if k == 'apple':
        parts += [stem(.045, .5, .12, rgb('#5a3a1f')), leafblade(.85, .28, .45, .55, G * 1.1, .3).move(0, 0, .22)]
    if k == 'plum':
        parts += [stem(.04, .42, -.1, rgb('#6b5a2c')), leafblade(.8, .25, .4, .5, G, 2.7).move(0, 0, .1)]
    if k == 'peach':
        parts += [stem(.05, .26, .05, rgb('#6b4a2c')), leafblade(1.0, .22, .5, .8, G * 1.1, .4), leafblade(.85, .2, .5, .7, G, 2.4)]
    if k == 'melon':
        t = np.linspace(0, 1, 26)
        curl = np.stack([.05 + .22 * t * np.cos(t * 13), .22 * t * np.sin(t * 13), .34 * np.sin(t * 2.6)], 1)
        parts += [tube(curl, .05 - .032 * t, 8, rgb('#7d9a3c')), leafblade(.7, .3, .3, .4, G, 3.3)]
    if k == 'lemon':
        parts += [leafblade(.9, .27, .4, .6, G * 1.1, .4), leafblade(.75, .24, .35, .5, G, 3.0), ico(1).scale(.08, .08, .05)]
        parts[-1].c[:] = rgb('#6d8a2c')
    M['stem_' + k] = join([p if k == 'orange' and i == 0 else p.move(0, 0, top) for i, p in enumerate(parts)])
    M['sticker_' + k] = sticker(k)              # yazı
    M['badge_' + k] = sticker(k, .80, .78, 2.3)   # resim


# ---------------- Böğürtlenler, tırtıl, mıknatıs ----------------
def lathe(pts, n=16, col=None):
    r, z = np.array(pts, float).T
    t = np.linspace(0, 1, len(r))

    def f(u, v):
        return np.interp(v, t, r) * np.cos(u * TAU), np.interp(v, t, r) * np.sin(u * TAU), np.interp(v, t, z)
    m = grid(n, len(r) - 1, f)
    if col is not None and len(col) != len(r):
        raise ValueError('renk sayısı')
    if col is not None:
        m.c = np.stack([np.interp(m.uv[:, 1], t, np.array(col)[:, i]) for i in range(3)], 1)
    return m


def blueberry():
    b, d = rgb('#3a57c4'), rgb('#0e1440')
    m = lathe([(0, -.92), (.55, -.78), (.93, -.35), (1, .1), (.88, .55), (.55, .86), (.40, .98), (.33, .86), (0, .74)], 14, [b * .4, b * .6, b * .9, b, b * 1.2, b * 1.25, d, d, d])
    crown = []
    for i in range(5):
        p = leafblade(.26, .11, .25, 0, d * 1.5, i * TAU / 5, 3).move(0, 0, .86)
        p.v[:, :2] *= 1.35
        crown.append(p)
    return facing(join([m] + crown), lambda v: v)


def raspberry():
    ms, k = [], 0
    for ring, (z, r, n) in enumerate([(-.72, .42, 5), (-.38, .74, 9), (.02, .84, 10), (.42, .70, 9), (.74, .40, 5)]):
        for i in range(n):
            a = (i + ring % 2 * .5) / n * TAU
            s = ico(0).scale(.33).move(r * math.cos(a), r * math.sin(a), z)
            s.c[:] = rgb('#d81e4f') * (1.15 if (i + ring) % 3 else .8) * (.75 + .3 * z)
            ms.append(s)
    for i in range(5):
        ms.append(leafblade(.62, .17, .1, .35, G * 1.1, i * TAU / 5, 4).move(0, 0, .88))
    return facing(join(ms), lambda v: v)


def goldberry():
    o = rgb('#ff9d0a')
    m = lathe([(0, -.8), (.5, -.68), (.82, -.2), (.82, .25), (.5, .68), (0, .82)], 14, [o * .6, o * .8, o, o * 1.15, o * 1.2, o * 1.2])
    ms = [facing(m, lambda v: v)]
    for i in range(5):
        p = leafblade(1.0, .42, -.35, -.75, rgb('#e6cf96'), i * TAU / 5, 6).move(0, 0, -.62)
        ms.append(p)
    return join(ms)


def cherry():
    c = rgb('#c30d23')
    m = lathe([(0, -.9), (.55, -.78), (.95, -.3), (1, .15), (.84, .6), (.45, .80), (.12, .70), (0, .66)], 16, [c * .5, c * .7, c, c, c * 1.2, c * 1.1, c * .5, c * .4])
    s = stem(.06, 1.35, .5, rgb('#7d9a3c')).move(0, 0, .66)
    return facing(join([m, s]), lambda v: v)


M['berry_0'], M['berry_1'], M['berry_2'], M['berry_3'] = blueberry(), raspberry(), goldberry(), cherry()

seg = ico(2)
seg.c = (.72 + .5 * smooth(-.6, .8, seg.v[:, 2]) - .35 * np.exp(-(seg.v[:, 1] / .16) ** 2) * (seg.v[:, 2] > -.4))[:, None] * np.ones(3)
M['worm_seg'] = seg
feelers = []
for sx in (-1, 1):
    t = np.linspace(0, 1, 6)
    feelers.append(tube(np.stack([sx * (.35 + .25 * t), .2 + .55 * t, .8 + .6 * t], 1), .06, 5, np.ones(3) * .25))
    feelers.append(ico(1).scale(.14).move(sx * .6, .75, 1.4))
M['worm_head'] = join([ico(2).scale(1.12)] + feelers)
eyes = []
for sx in (-1, 1):
    w = ico(1).scale(.36).move(sx * .48, .82, .42); w.c[:] = .95
    p = ico(1).scale(.21).move(sx * .52, 1.06, .46); p.c[:] = .02
    eyes += [w, p]
M['worm_eyes'] = join(eyes)


def magnet():
    n, sides = 40, 20
    ms = []
    t = np.linspace(0, 1, n)
    arc = lambda t: (np.where(t < .25, -1, np.where(t > .75, 1, -np.cos((t - .25) * TAU))), np.where(t < .25, (t - .25) * 4.4, np.where(t > .75, (.75 - t) * 4.4, np.sin((t - .25) * TAU))))
    x, z = arc(t)
    p = np.stack([x, 0 * x, z], 1)
    m = tube(p, .42, sides)
    # yuvarlak köşeli kare kesit
    c = np.repeat(p, sides + 1, 0)
    d = m.v[:len(c)] - c
    r = np.linalg.norm(d, axis=1, keepdims=True)
    q = d / r
    ang = m.uv[:len(c), 0] * TAU
    k = (np.abs(np.cos(ang)) ** 5 + np.abs(np.sin(ang)) ** 5) ** (-1 / 5)
    m.v[:len(c)] = c + d * k[:, None] * .92
    tt = np.repeat(t, sides + 1)
    steel = (tt < .105) | (tt > .895)
    m.c[:len(c)] = np.where(steel[:, None], rgb('#e9edf2'), rgb('#e1142b'))
    m.c[len(c):] = rgb('#e9edf2')
    m.uv = np.zeros_like(m.uv); m.uv[:len(c), 0] = steel; m.uv[len(c):, 0] = 1
    return facing(m, lambda v: v * 0 + m.normals()) if False else m


M['magnet'] = magnet()


# ---------------- Yaprak atlası (4x2 göz, her göz 512) ----------------
CELL = 512


def cell(i):
    return i % 4, i // 4


def leaf_atlas():
    S = 2  # iki kat büyük çizilip küçültülür
    n = CELL * S
    col = np.zeros((2 * CELL, 4 * CELL, 3), np.float32); al = np.zeros((2 * CELL, 4 * CELL), np.float32); ht = np.zeros_like(al)
    X, Y = np.meshgrid((np.arange(n) + .5) / n * 2 - 1, (np.arange(n) + .5) / n)   # x -1..1 (yan), y 0..1 (sap -> uç)
    N = lambda s, k=0, o=4: fbm(X * s, Y * s * 2, 0, o, k)

    def put(i, c, a, h):
        cx, cy = cell(i)
        f = lambda q: cv2.resize(q.astype(np.float32), (CELL, CELL), interpolation=cv2.INTER_AREA)
        s = np.s_[cy * CELL:(cy + 1) * CELL, cx * CELL:(cx + 1) * CELL]
        a = np.clip(a, 0, 1)
        # Saydam alanın rengi yaprağınki kalsın; uzaktan bakınca kenar kararmasın
        w = cv2.GaussianBlur(a.astype(np.float32), (0, 0), 14) + 1e-3
        bg = cv2.GaussianBlur((c * a[..., None]).astype(np.float32), (0, 0), 14) / w[..., None]
        c = np.where(a[..., None] > .5, c, bg)
        col[s] = f(c); al[s] = f(a); ht[s] = f(h)

    def veins(k, slope, sharp=.10):
        """Orta damar ve ona bağlanan yan damarlar."""
        mid = np.exp(-(X / .028) ** 2)
        q = Y * k - np.abs(X) * slope
        side = np.exp(-((((q % 1) + .5) % 1 - .5) / sharp) ** 2)
        return mid, side, q
    edge = lambda d, w=.008: smooth(0, w, d)
    # 0 monstera
    w = .86 * np.sin(np.pi * np.clip(Y, 0, 1) ** .62) ** .72 * smooth(-.04, .1, Y) + .05
    mid, side, q = veins(9, 2.2)
    a = edge(w - np.abs(X)) * (Y > .02) * (Y < .99)
    slot = np.abs(((q + .5) % 1) - .5) / .5       # 0: yan damarların ortası
    cutw = smooth(.38, 1.0, np.abs(X) / np.maximum(w, .05)) * .52
    a = a * (1 - (1 - smooth(cutw - .07, cutw, slot)) * (np.abs(X) > .30) * (Y > .1) * (Y < .93))
    hole = np.hypot((np.abs(X) - .2) / .55, (((q + .5) % 1) - .5) * .28) < .055
    a = a * (1 - hole * (Y > .2) * (Y < .75))
    c = mix(rgb('#1c5a22'), rgb('#3a8a2e'), N(3)[..., None]); c = layer(c, rgb('#9dc65a'), mid * .9 + side * .35)
    put(0, c, a, mid * .5 + np.abs(np.sin(q * np.pi)) * .5)
    # 1 muz yaprağı
    w = .52 * np.sin(np.pi * np.clip(Y * .97 + .01, 0, 1) ** .7) ** .45
    mid, side, q = veins(46, 7, .2)
    tear = (noise(np.floor(q / 3), np.sign(X) * 3, 0, 5) > .72) * smooth(.12, .5, np.abs(X)) * .35
    a = edge(w - np.abs(X)) * (np.abs(((q / 3) % 1) - .5) < .5 - tear) * (Y > .01)
    c = mix(rgb('#3f8f2b'), rgb('#79b83c'), N(2, 3)[..., None]); c = layer(c, rgb('#d8e88a'), mid + side * .15); c = layer(c, rgb('#a88a3a'), smooth(.86, 1, np.abs(X) / np.maximum(w, .05)) * .5)
    put(1, c, a, mid * .6 + side * .12)
    # 2 kalatea: açık kuşaklı
    w = .60 * np.sin(np.pi * np.clip(Y, 0, 1) ** .85) ** .7
    mid, side, q = veins(8, 1.7, .1)
    a = edge(w - np.abs(X)) * (Y > .01)
    c = np.broadcast_to(rgb('#14532d'), X.shape + (3,)) * (.8 + .5 * N(4)[..., None])
    c = layer(c, rgb('#8fd06a'), smooth(.52, .75, np.abs(np.sin(q * np.pi))) * smooth(.02, .1, np.abs(X)) * smooth(.97, .8, np.abs(X) / np.maximum(w, .05)) * .85)
    c = layer(c, rgb('#d9f0a8'), mid)
    put(2, c, a, mid * .5 + np.abs(np.sin(q * np.pi)) * .3)
    # 3 düz yaprak
    w = .40 * np.sin(np.pi * np.clip(Y, 0, 1) ** .75) ** .85
    mid, side, q = veins(11, 2.6, .09)
    a = edge(w - np.abs(X)) * (Y > .01)
    c = mix(rgb('#2f7a2a'), rgb('#5da33a'), N(3, 8)[..., None]); c = layer(c, rgb('#b5d56a'), mid * .8 + side * .3)
    put(3, c, a, mid * .5 + np.abs(np.sin(q * np.pi)) * .35)
    # 4 eğrelti dalı, 5 palmiye dalı
    for i, (k, sl, L, tw, ca, cb) in {4: (24, 1.0, .62, .36, '#3b8a2a', '#8cc63f'), 5: (15, 5.2, .93, .30, '#2f7d32', '#6fae3a')}.items():
        q = Y * k - np.abs(X) * sl * (k / 24) * 4 * (1 if i == 4 else .55)
        idx = np.floor(q)
        t0 = np.clip((idx + .5) / k, 0, 1)
        ln = L * np.sin(np.pi * np.clip(t0 * .93 + .05, 0, 1) ** .62) ** .8
        s = np.abs(X) / np.maximum(ln, .02)
        ww = .46 * np.clip(np.sin(np.pi * np.clip(s * .9 + .1, 0, 1) ** .6), 0, 1) ** .6
        lobes = .82 + .18 * np.sin(np.abs(X) * 95) if i == 4 else 1
        f = np.abs((q % 1) - .5)
        a = edge(ww * lobes - f, .05) * (s < 1) * (idx >= 0) * (t0 < .99)
        rib = np.abs(X) < .022 * (1 - .7 * Y)
        a = np.maximum(a, rib)
        c = mix(rgb(ca), rgb(cb), (np.clip(s, 0, 1) * .5 + .5 * N(3, i))[..., None]); c = layer(c, rgb('#a5b84a'), rib * .9)
        c = layer(c, rgb('#d3e88a'), np.exp(-(f / .05) ** 2) * .35)
        put(i, c, a, (1 - f * 2) * .6 + rib * .3)
    # 6 ebegümeci yaprağı (tek taç yaprağı), 7 kelebek kanadı
    w = .80 * np.sin(np.pi * np.clip(Y * .9 + .02, 0, 1) ** 1.5) ** .55 + .05
    a = edge(w * (1 + .03 * np.sin(Y * 40)) - np.abs(X)) * (Y > .01) * (Y < .985)
    q = X / np.maximum(w, .05)
    c = mix(rgb('#ff5d8f'), rgb('#ffd1dc'), smooth(.45, 1, Y + (N(4) - .5) * .4)[..., None]); c = layer(c, rgb('#9d0b3f'), smooth(.34, .05, Y)); c = layer(c, rgb('#ff8fb1'), np.exp(-((np.abs((q * 5) % 1 - .5)) / .1) ** 2) * .3)
    put(6, c, a, np.abs(np.sin(q * 16)) * .3)
    # kanat: X -1 gövde tarafı, 1 uç; Y 0 arka .. 1 ön
    U = (X + 1) / 2
    fore = 1 - ((U - .46) / .50) ** 2 - ((Y - .66 - .22 * U) / (.27 - .05 * U)) ** 2
    hind = 1 - ((U - .36) / .38) ** 2 - ((Y - .30) / .27) ** 2
    wing = np.maximum(fore, hind)
    a = edge(wing, .03)
    vein = np.exp(-((np.abs((np.arctan2(Y - .48, U + .05) * 7) % 1 - .5) - .5) / .06) ** 2)
    c = mix(rgb('#0a49ff'), rgb('#2fe0ff'), smooth(.0, .8, wing + (N(5) - .5) * .5)[..., None]); c = layer(c, rgb('#062a7a'), vein * .6)
    c = layer(c, rgb('#05060c'), smooth(.26, .08, wing)); dots = np.exp(-((wing - .11) / .035) ** 2) * smooth(.5, .9, np.sin(np.arctan2(Y - .5, U - .4) * 26))
    c = layer(c, rgb('#ffffff'), dots)
    put(7, c, a, vein * .1)
    nor = normal_map(cv2.GaussianBlur(ht, (0, 0), 1.2), 2 / CELL, 2 / CELL, .10)
    return col, al, nor


def atlas_uv(m, i, pad=.012):
    """m.uv = (yan 0..1, boy 0..1) -> atlas."""
    cx, cy = cell(i)
    m.uv = np.stack([(cx + pad + m.uv[:, 0] * (1 - 2 * pad)) / 4, (cy + pad + m.uv[:, 1] * (1 - 2 * pad)) / 2], 1)
    return m


def blade(i, L, W, up, droop, turn, base=(0, 0, 0), fold=.18, n=8, k=4, roll=0., dark=.45):
    """Kavisli yaprak: up açısıyla çıkar, droop kadar kıvrılır."""
    t = np.linspace(0, 1, n + 1)
    ang = up - droop * t ** 1.4
    dx, dz = np.cos(ang) * L / n, np.sin(ang) * L / n
    px, pz = np.r_[0, np.cumsum(dx[:-1])], np.r_[0, np.cumsum(dz[:-1])]

    def f(u, v):
        x, z, a = np.interp(v, t, px), np.interp(v, t, pz), np.interp(v, t, ang)
        s = u * 2 - 1
        h = fold * np.abs(s) * W
        return x - np.sin(a) * h, s * W, z + np.cos(a) * h
    m = grid(k, n, f)
    v = m.uv[:, 1]
    m = atlas_uv(m, i)
    m.c = (dark + (1 - dark) * smooth(0, .5, v))[:, None] * np.ones(3)
    m.sway = v
    facing(m, lambda v: np.array([0, 0, 1.]))
    if roll:
        m.rot('x', roll)
    return m.rot('z', turn).move(*base)


RG = np.random.default_rng(11)


def plant(make, n, spread=.0):
    ms = []
    for j in range(n):
        ms.append(make(j / n, j * 2.39996 + RG.uniform(-.25, .25)))
    m = join(ms)
    m.sway = np.concatenate([q.sway for q in ms])
    return m


def with_stalk(b, i, L, W, up, reach, turn, droop, **k):
    """Saplı büyük yaprak: sap + ucunda yaprak."""
    t = np.linspace(0, 1, 7)
    x, z = reach * t ** 1.3, b * np.sin(t * np.pi * .5)
    st = tube(np.stack([x, 0 * x, z], 1), .035 * L * (1.2 - .5 * t), 5, rgb('#4d7a2c'), False)
    st.uv = np.tile([(3.5 / 4, .25)], (len(st.v), 1))
    st.uv[:] = [(3 + .5) / 4, .5 / 2]
    st.sway = np.repeat(t, 6) * .5
    st.rot('z', turn)
    lf = blade(i, L, W, up, droop, 0, (x[-1], 0, z[-1]), **k).rot('z', turn)
    m = join([st, lf]); m.sway = np.concatenate([st.sway, .5 + .5 * lf.sway])
    return m


M['plant_monstera'] = plant(lambda t, a: with_stalk(2.6 * (1 - .55 * t) , 0, 2.1 - .5 * t, .95 - .2 * t, .35 - .3 * t, .7 + 1.3 * t, a, 1.1, fold=.12), 11)
M['plant_banana'] = plant(lambda t, a: with_stalk(2.2 * (1 - .4 * t), 1, 4.6 - 1.2 * t, .85, 1.25 - .55 * t, .3 + .3 * t, a, 1.6, fold=.22, n=10), 8)
M['plant_calathea'] = plant(lambda t, a: with_stalk(1.1 * (1 - .6 * t), 2, 1.25 - .25 * t, .42, .9 - .75 * t, .2 + .5 * t, a, .9, fold=.2, n=6), 15)
M['plant_fern'] = plant(lambda t, a: blade(4, 2.6 - .7 * t, .62, 1.25 - .75 * t, 1.5, a, fold=.1, n=9, k=2), 16)
M['plant_palm'] = plant(lambda t, a: with_stalk(1.5, 5, 3.1 - .5 * t, 1.0, 1.05 - .75 * t, .4 + .3 * t, a, 1.5, fold=.25, n=9, k=2), 12)
M['plant_leafy'] = plant(lambda t, a: blade(3, 1.5 - .5 * t, .34, 1.3 - 1.0 * t, .9, a, (0, 0, .5 * (1 - t)), fold=.25, n=5, k=2), 22)


def hibiscus():
    ms = []
    for i in range(5):
        ms.append(blade(6, .62, .34, .75, .5, i * TAU / 5, fold=-.05, n=5, k=4, dark=.9))
    t = np.linspace(0, 1, 6)
    st = tube(np.stack([.05 * t, 0 * t, .55 * t], 1), .035, 5, rgb('#ffd84a')); st.uv[:] = [(2.5) / 4, 1.7 / 2]; st.sway = np.ones(len(st.v)) * .9
    st.c[:] = rgb('#ffe9a0') * 1.2
    m = join(ms + [st]); m.sway = np.concatenate([q.sway * .1 + .9 for q in ms] + [st.sway])
    return m


def flowerbush():
    p = plant(lambda t, a: blade(3, 1.5 - .4 * t, .36, 1.2 - .9 * t, .8, a, (0, 0, .7 * (1 - t)), fold=.25, n=5, k=2), 20)
    ms, sw = [p], [p.sway]
    for i in range(5):
        a = i * 1.26 + .3
        h = hibiscus().rot('y', .5).rot('z', a).move(.75 * math.cos(a), .75 * math.sin(a), 1.25 + .2 * (i % 3))
        h2 = hibiscus(); h.sway = h2.sway
        ms.append(h); sw.append(h.sway)
    m = join(ms); m.sway = np.concatenate(sw)
    return m


M['plant_flower'] = flowerbush()


def grass(k, h, spread, seed, seg=3):
    r = np.random.default_rng(seed)
    v, f, c, sw = [], [], [], []
    for i in range(k):
        a, d = r.uniform(0, TAU), spread * r.random() ** .5
        bx, by, q = d * math.cos(a), d * math.sin(a), r.uniform(0, TAU)
        hh, w = h * r.uniform(.6, 1.15), .042 * r.uniform(.8, 1.3)
        lx, ly = math.cos(a) * .55 + r.normal(0, .2), math.sin(a) * .55 + r.normal(0, .2)
        o = len(v)
        for s in range(seg + 1):
            t = s / seg
            wx, wy = math.cos(q) * w * (1 - t ** 1.7), math.sin(q) * w * (1 - t ** 1.7)
            x, y, z = bx + lx * hh * t * t, by + ly * hh * t * t, hh * (t - .22 * t * t)
            v += [(x - wx, y - wy, z), (x + wx, y + wy, z)] if s < seg else [(x, y, z)]
            tone = r.uniform(.85, 1.15) if s == 0 else tone
            c += [np.ones(3) * mix(.5, 1.25, t) * tone] * (2 if s < seg else 1)
            sw += [t * t] * (2 if s < seg else 1)
            if s < seg - 1:
                f += [(o + 2 * s, o + 2 * s + 1, o + 2 * s + 3), (o + 2 * s, o + 2 * s + 3, o + 2 * s + 2)]
            elif s == seg - 1:
                f += [(o + 2 * s, o + 2 * s + 1, o + 2 * s + 2)]
    m = Mesh(v, f, np.array(c)); m.sway = np.array(sw)
    return m


M['grass_a'], M['grass_b'] = grass(9, .62, .26, 1), grass(6, .42, .22, 2, 2)


def daisy(col, seed):
    t = np.linspace(0, 1, 4)
    st = tube(np.stack([.06 * t, 0 * t, .5 * t], 1), .014, 4, rgb('#5f8f35'), False)
    ms = [st]
    for i in range(9):
        ms.append(leafblade(.17, .045, .06, 0, col, i * TAU / 9, 2, 2).move(.06, 0, .5))
    y = ico(0).scale(.065, .065, .035).move(.06, 0, .52); y.c[:] = rgb('#ffbe1a')
    m = join(ms + [y]); m.sway = np.clip(m.v[:, 2] / .5, 0, 1) ** 2 * .9
    return m


M['daisy_a'], M['daisy_b'] = daisy(rgb('#ffffff'), 0), daisy(rgb('#c77dff'), 1)


def mushrooms(cap, spots_, seed):
    r, ms = np.random.default_rng(seed), []
    for i in range(5):
        a, d, s = r.uniform(0, TAU), .42 * (i > 0) * r.uniform(.6, 1.2), (1 if i == 0 else r.uniform(.35, .7))
        w = rgb('#f2e6cf')
        st = lathe([(.10, 0), (.075, .2), (.07, .42), (.09, .5)], 8, [w * .5, w * .8, w, w])
        cp = lathe([(.05, .47), (.26, .43), (.33, .46), (.30, .58), (.18, .70), (0, .75)], 14, [w * .9, w * .8, cap * .7, cap, cap * 1.1, cap * 1.2])
        q = [st, cp]
        if spots_:
            for j in range(11):
                aa, t = j * 2.4, .15 + .75 * j / 11
                p = ico(0).scale(.038 * r.uniform(.7, 1.3), None, .018).move(.30 * t * math.cos(aa), .30 * t * math.sin(aa), .745 - .23 * t ** 2.2)
                p.c[:] = rgb('#fff6e6'); q.append(p)
        ms.append(join(q).scale(s).rot('x', r.normal(0, .12)).move(d * math.cos(a), d * math.sin(a), 0))
    return facing(join(ms), lambda v: v * [1, 1, 1] - [0, 0, .3])


M['shroom_a'], M['shroom_b'] = mushrooms(rgb('#d3202a'), True, 1), mushrooms(rgb('#1fb8c9'), False, 2)


# ---------------- Taş, kabuk dokuları (dikişsiz) ----------------
def tile_uv(n):
    return np.meshgrid((np.arange(n) + .5) / n, (np.arange(n) + .5) / n)


def stone_tex(n=1024):
    u, v = tile_uv(n)
    f = lambda k, o=5, s=0: fbm(u * k, v * k, 0, o, s, k)
    big, mid, fine = f(3, 6, 1), f(12, 5, 2), f(64, 3, 3)
    pit = smooth(.60, .72, f(26, 3, 9)) * .5
    h = big * .5 + mid * .35 + fine * .08 - pit * .22
    crack = np.abs(f(3, 5, 17) - .5)
    h = h - .25 * np.exp(-(crack / .005) ** 2) * smooth(.45, .6, f(2, 3, 5))
    c = np.ones((n, n, 3)) * (.55 + .5 * mid + .25 * (big - .5) + .2 * (fine - .5) - .3 * pit)[..., None]
    c = c * mix(np.array([1.02, 1, .93]), np.array([.93, .98, 1.02]), f(4, 3, 12)[..., None])
    c = layer(c, rgb('#d5d2b0'), smooth(.62, .68, f(8, 6, 31)) * .5)       # liken
    moss = smooth(.52, .62, f(5, 6, 44) + (fine - .5) * .3)
    c = layer(c, rgb('#5d7f2c') * (.6 + .9 * fine[..., None]), moss * .85)
    h = h + moss * (.06 + .12 * fine)
    return c, normal_map(np.pad(h, 2, 'wrap'), 1 / n, 1 / n, .035)[2:-2, 2:-2]


def bark_tex(n=1024):
    u, v = tile_uv(n)
    w = fbm(u * 4, v * 4, 0, 4, 3, 4) - .5
    r = fbm(u * 14 + w * 1.4 * 0, v * 2, 0, 5, 7, None) if False else 0
    a = np.zeros_like(u)
    for k, o in ((7, 1.), (15, .6), (31, .3)):
        a += o * np.abs(noise(u * k + w * 1.2, v * k * .22 * 1.0, 0, k, None) - .5) * 2
    # dikey dikişsizlik için iki kopya karıştırılır
    b = np.zeros_like(u)
    for k, o in ((7, 1.), (15, .6), (31, .3)):
        b += o * np.abs(noise((u - 1) * k + w * 1.2, (v - 1) * k * .22, 0, k, None) - .5) * 2
    s = smooth(0, 1, u); t = smooth(0, 1, v)
    b2 = np.zeros_like(u)
    for k, o in ((7, 1.), (15, .6), (31, .3)):
        b2 += o * np.abs(noise(u * k + w * 1.2, (v - 1) * k * .22, 0, k, None) - .5) * 2
    b3 = np.zeros_like(u)
    for k, o in ((7, 1.), (15, .6), (31, .3)):
        b3 += o * np.abs(noise((u - 1) * k + w * 1.2, v * k * .22, 0, k, None) - .5) * 2
    h = (a * (1 - s) + b3 * s) * (1 - t) + (b2 * (1 - s) + b * s) * t
    fine = fbm(u * 48, v * 24, 0, 3, 5, 48)
    c = mix(rgb('#3a2a1c'), rgb('#9a7a55'), smooth(.15, 1.1, h)[..., None]) * (.75 + .5 * fine[..., None])
    moss = smooth(.5, .66, fbm(u * 5, v * 5, 0, 5, 70, 5))
    c = layer(c, rgb('#58752f') * (.7 + .8 * fine[..., None]), moss * .75)
    return c, normal_map(np.pad(h + fine * .15, 2, 'wrap'), 1 / n, 1 / n, .02)[2:-2, 2:-2]


# ---------------- Taş yapı ----------------
def box_uv(m, k=.28):
    """Kutu izdüşümü: her üçgen baskın eksenine göre dokulanır; köşeler ayrılır."""
    p = m.v[m.f]
    n = np.abs(np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0]))
    ax = n.argmax(1)
    sm = m.normals()[m.f]
    q = p.reshape(-1, 3); a = np.repeat(ax, 3)
    uv = np.where((a == 0)[:, None], q[:, [1, 2]], np.where((a == 1)[:, None], q[:, [0, 2]], q[:, [0, 1]])) * k
    o = Mesh(q, np.arange(len(q)).reshape(-1, 3), m.c[m.f].reshape(-1, 3), uv)
    o.n = sm.reshape(-1, 3)
    return o


def block(sx, sy, sz, seed, bevel=.10, res=5, col=None):
    """Kenarları aşınmış taş blok (küpten yuvarlatılır)."""
    ms = []
    L = np.linspace(-1, 1, res)
    L = np.sign(L) * np.abs(L) ** .75
    for ax in range(3):
        for s in (-1, 1):
            a, b = np.meshgrid(L, L, indexing='ij')
            p = np.zeros((res, res, 3)); p[..., ax] = s; p[..., (ax + 1) % 3] = a; p[..., (ax + 2) % 3] = b
            i, j = np.meshgrid(np.arange(res - 1), np.arange(res - 1), indexing='ij'); k = lambda x, y: (x * res + y).ravel()
            f = np.stack([k(i, j), k(i + 1, j), k(i + 1, j + 1), k(i, j + 1)], 1)
            ms.append(Mesh(p.reshape(-1, 3), f if s > 0 else f[:, ::-1]))
    m = join(ms)
    h = np.array([sx, sy, sz]) / 2
    p = m.v * h
    # yuvarlatılmış kutu: iç kutuya kırp, dışarı bevel kadar it
    core = np.clip(p, -(h - bevel), h - bevel)
    d = p - core
    ln = np.linalg.norm(d, axis=1, keepdims=True)
    p = np.where(ln > 1e-6, core + d / np.maximum(ln, 1e-6) * bevel, p)
    q = p / max(sx, sy, sz) * 3 + seed * 5.1
    p = p + (np.stack([fbm(q[:, 0] + k * 9, q[:, 1], q[:, 2], 3, k) for k in range(3)], 1) - .5) * .14 * min(sx, sy, sz, 1.4)
    m.v = p.astype(np.float32)
    # aynı yerdeki köşeleri birleştir: gölge yumuşak dönsün
    key = np.round(m.v, 4); _, idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    m = Mesh(m.v[idx], inv.ravel()[m.f])
    c = STONES[seed % len(STONES)] if col is None else col
    m.c[:] = c
    return m


STONES = np.array([rgb(c) for c in ('#b9ae93', '#a79c84', '#c4b89a', '#9b927f', '#aea58f', '#8f8876')]) * 1.25


def shade(m, z0=0., z1=1.1, lo=.45):
    """Yere yakın yerler koyu (gölge)."""
    m.c = m.c * (lo + (1 - lo) * smooth(z0 - .1, z1, m.v[:, 2]))[:, None]
    return m


def boulder(seed, sub=3):
    m = ico(sub)
    r = np.random.default_rng(seed)
    p = m.v * [1.15, .9, .72]
    for _ in range(9):   # kırık düzlemler
        n = r.normal(size=3); n[2] = abs(n[2]) * .6; n /= np.linalg.norm(n)
        d = (p @ n) - r.uniform(.62, .86)
        p = p - np.clip(d, 0, None)[:, None] * n * .92
    p = p * (1 + .16 * (fbm(m.v[:, 0] * 2 + seed, m.v[:, 1] * 2, m.v[:, 2] * 2, 5, seed) - .5))[:, None]
    m.v = p.astype(np.float32)
    n = m.normals()
    mossy = smooth(.45, .85, n[:, 2] + (fbm(p[:, 0] * 3, p[:, 1] * 3, p[:, 2] * 3, 4, 9) - .5) * 1.1)
    m.c = layer(np.broadcast_to(STONES[seed % 6], p.shape) * 1., rgb('#6f9434') * 1.3, mossy * .9)
    return shade(m, -.5, .3, .4)


for i in range(3):
    M[f'rock_{i}'] = box_uv(boulder(i + 3))

W0, W1 = 26.6, 28.2     # duvarın iç ve dış yarıçapı
GATES = [TAU / 8 + k * TAU / 4 for k in range(4)]


def wall():
    r = np.random.default_rng(5)
    ms, k = [], 0
    gate = lambda a: min(abs(math.remainder(a - g, TAU)) for g in GATES)
    broken = lambda a: noise(np.array([a * 2.3]), np.array([0.]), 0., 8)[0]
    H = 0
    for course in range(4):
        a = r.uniform(0, .1)
        end = a + TAU
        h = .95 if course < 3 else .55
        while a < end - .02:
            w = r.uniform(1.1, 2.1)
            da = w / (W0 + .8)
            m = a + da / 2
            a += da
            if gate(m) < .098 + da / 2:
                continue
            lim = 1.1 + 3.2 * broken(m)
            if course > lim or (course == 3 and lim < 3.4):
                continue
            k += 1
            d = 1.5 if course < 3 else 1.85
            b = block(d * r.uniform(.94, 1.05), w * .965, h * .97, k)
            b.rot('z', m + r.normal(0, .015)).rot('x', r.normal(0, .008))
            R = (W0 + W1) / 2 + r.normal(0, .035)
            b.move(R * math.cos(m), R * math.sin(m), H + h / 2 - .12)
            ms.append(b)
        H += h
    # yıkılmış bloklar
    for i in range(26):
        a = r.uniform(0, TAU)
        if gate(a) < .12:
            continue
        R = r.choice([r.uniform(28.8, 30.5), r.uniform(28.8, 31)])
        b = block(r.uniform(.8, 1.4), r.uniform(.8, 1.5), r.uniform(.6, .9), 300 + i).rot('x', r.normal(0, .35)).rot('y', r.normal(0, .35)).rot('z', r.uniform(0, TAU))
        ms.append(b.move(R * math.cos(a), R * math.sin(a), .22))
    m = join(ms)
    m.c *= r.uniform(.92, 1.06, (len(m.c), 1))
    return box_uv(shade(m, 0, 1.2, .5))


def gate_mesh():
    """Taş kapı: iki yılan oymalı sütun ve üst taş. Kapı +x yönünde, yüzü merkeze bakar."""
    ms, k = [], 500
    for sy in (-1, 1):
        y = sy * 2.35
        ms.append(block(2.3, 1.75, .7, k).move(0, y, .3)); k += 1
        z = .65
        for h, w in ((1.45, 1.36), (1.3, 1.3), (1.35, 1.26), (.8, 1.24)):
            b = block(w * 1.12, w, h * .985, k, .12, 9); k += 1
            ms.append(b.rot('z', RG.normal(0, .02)).move(0, y + RG.normal(0, .015), z + h / 2)); z += h
        ms.append(block(1.95, 1.75, .5, k).move(0, y, z + .22)); k += 1
        # Sütuna sarılan taş yılan
        t = np.linspace(0, 1, 90)
        a = t * TAU * 1.6 + (0 if sy > 0 else np.pi)
        e = 4.
        q = (np.abs(np.cos(a)) ** e + np.abs(np.sin(a)) ** e) ** (-1 / e)
        coil = tube(np.stack([.80 * q * np.cos(a), y + sy * .74 * q * np.sin(a), 1.0 + 3.9 * t], 1), .10 + .17 * np.sin(np.pi * np.clip(t * 1.1 + .04, 0, 1)) ** .5, 9, rgb('#c9bd9c') * 1.2)
        ms.append(coil)
    top = z + .45
    ms.append(block(1.5, 7.2, 1.05, 540, .14, 11).move(0, 0, top + .5))
    ms.append(block(1.9, 5.0, .45, 541).move(0, 0, top + 1.2))
    # Ortada yılan başı
    h = ico(3)
    v = h.v.copy()
    v = v * [1.25, .82, .62]
    v[:, 1] *= 1 - .22 * smooth(0, 1.2, -v[:, 0])
    v[:, 2] += .12 * np.exp(-((np.abs(v[:, 1]) - .45) / .2) ** 2) * smooth(.3, -.2, v[:, 0])
    for s in (-1, 1):
        q = np.sqrt((v[:, 0] + .55) ** 2 + (v[:, 1] - s * .52) ** 2 + (v[:, 2] - .36) ** 2)
        v[:, 2] += .16 * np.exp(-(q / .2) ** 2)
    v[:, 2] -= .10 * np.exp(-((v[:, 2] + .12) / .05) ** 2) * smooth(.4, -.3, v[:, 0])
    h.v = v.astype(np.float32); h.c[:] = rgb('#cfc3a2') * 1.2
    ms.append(h.move(-.75, 0, top + .55))
    return box_uv(shade(join(ms), 0, 1.6, .5))


M['wall'] = wall()
M['gate'] = gate_mesh()


def bowl():
    """Ateş çanağı (gece yanar)."""
    c = rgb('#a89c80') * 1.2
    ms = [block(1.15, 1.15, .4, 601).move(0, 0, .15), block(.72, .72, 1.5, 602, .1, 7).move(0, 0, 1.05)]
    ms.append(lathe([(.3, 1.75), (.62, 1.95), (.82, 2.3), (.84, 2.42), (.70, 2.42), (.62, 2.2), (0, 2.1)], 20, [c, c, c, c * 1.1, c * .7, c * .2, c * .08]))
    return box_uv(shade(join(ms), 0, .9, .5))


M['bowl'] = bowl()


# ---------------- Ağaçlar ----------------
def tree(seed, H=26., R0=1.0):
    r = np.random.default_rng(seed)
    lean = r.normal(0, .05, 2)
    roots = r.integers(5, 8)
    ph = r.uniform(0, TAU, roots)
    ang = np.sort((np.arange(roots) + r.uniform(-.25, .25, roots)) / roots * TAU)

    def f(u, v):
        z = H * v ** 1.35
        a = u * TAU
        rr = R0 * (1 - .45 * v) * (1 + .08 * np.sin(a * 3 + v * 6 + ph[0]))
        but = np.exp(-z / 1.5)
        ridge = sum(np.exp(-((np.angle(np.exp(1j * (a - q)))) / .30) ** 2) for q in ang)
        rr = rr * (1 + but * (2.4 * ridge - .1)) + (fbm(np.cos(a) * 2, np.sin(a) * 2, z * .5, 3, seed) - .5) * .25
        return rr * np.cos(a) + lean[0] * z + .3 * np.sin(z * .25 + ph[1]), rr * np.sin(a) + lean[1] * z, z - .15
    m = grid(40, 26, f)
    m.uv = np.stack([m.uv[:, 0] * 2, m.v[:, 2] * .16], 1)
    m.c = (.42 + .6 * smooth(0, 2.5, m.v[:, 2]))[:, None] * np.ones(3)
    ms = [facing(m, lambda v: v * [1, 1, 0])]
    # Sarmaşıklar
    for j in range(3):
        t = np.linspace(0, 1, 40)
        a = ph[j] + t * r.uniform(4, 9)
        z = .3 + 15 * t
        rad = R0 * (1 - .45 * (z / H) ** .74) * 1.12 + .10
        v = tube(np.stack([rad * np.cos(a) + lean[0] * z + .3 * np.sin(z * .25 + ph[1]), rad * np.sin(a) + lean[1] * z, z], 1), r.uniform(.06, .13), 6, rgb('#6f8a3c') * 1.6, False)
        v.uv = v.uv * [1, .5]
        ms.append(v)
    return join(ms)


for i in range(3):
    M[f'tree_{i}'] = tree(i + 1, 26, [1.0, 1.35, .75][i])


def foliage(seed, n=70, R=3.4, i=3, size=1.5, W=.55):
    r = np.random.default_rng(seed)
    ms = []
    for j in range(n):
        d = r.normal(size=3); d /= np.linalg.norm(d); d[2] = d[2] * .65 + .12
        p = d * R * r.uniform(.55, 1)
        b = blade(i, size * r.uniform(.8, 1.3), W * r.uniform(.8, 1.2), r.uniform(-.3, .7), .9, math.atan2(d[1], d[0]) + r.normal(0, .6), p, n=3, k=2, dark=.75)
        b.c *= .6 + .5 * smooth(-1, 1, d[2])
        ms.append(b)
    m = join(ms); m.sway = np.concatenate([b.sway for b in ms]) * .5 + .3
    # Küme bir top gibi ışık alsın
    nn = m.v / np.linalg.norm(m.v, axis=1, keepdims=True)
    m.n = nn * .65 + m.normals() * .35; m.n /= np.linalg.norm(m.n, axis=1, keepdims=True)
    return m


M['foliage_a'], M['foliage_b'] = foliage(1), foliage(2, 46, 3.2, 1, 3.0, .62)


def butterfly():
    def f(u, v):
        return u * 1., v * .95 - .5, 0 * u + .0
    w = grid(3, 3, f); w = atlas_uv(w, 7)
    M['wing'] = facing(w, lambda v: np.array([0, 0, 1.]))
    b = [ico(1).scale(.05, .30, .05)]
    for s in (-1, 1):
        t = np.linspace(0, 1, 5)
        b.append(tube(np.stack([s * .12 * t, .25 + .3 * t, .05 + .1 * t], 1), .008, 4))
    M['moth_body'] = join(b); M['moth_body'].c[:] = .03


butterfly()


# ---------------- Yerleşim ----------------
def layout():
    """[(ağ adı, x, y, z, dönüş, ölçek)] sabit süsler."""
    r = np.random.default_rng(21)
    L = [('wall', 0, 0, 0, 0, 1)]
    for g in GATES:
        L.append(('gate', 27.4 * math.cos(g), 27.4 * math.sin(g), 0, g, 1))
        for s in (-1, 1):
            a = g + s * .19
            L.append(('bowl', 25.7 * math.cos(a), 25.7 * math.sin(a), 0, r.uniform(0, TAU), .85))
    taken = []

    def spot(r0, r1, gap, tries=60, clear=.13):
        for _ in range(tries):
            q, a = r.uniform(r0, r1), r.uniform(0, TAU)
            if min(abs(math.remainder(a - g, TAU)) for g in GATES) * q < clear * 27:
                continue
            x, y = q * math.cos(a), q * math.sin(a)
            if all((x - u) ** 2 + (y - v) ** 2 > (gap + w) ** 2 for u, v, w in taken):
                taken.append((x, y, gap))
                return x, y
        return None
    for i in range(46):
        p = spot(33, 56, 1.9, clear=.10)
        if p:
            L.append((f'tree_{r.integers(3)}', *p, 0, r.uniform(0, TAU), r.uniform(.85, 1.35)))
    for i in range(120):
        a = r.uniform(0, TAU); q = r.uniform(30, 52)
        L.append((('foliage_a', 'foliage_b')[r.integers(2)], q * math.cos(a), q * math.sin(a), r.uniform(9, 17) + (q - 30) * .12, r.uniform(0, TAU), r.uniform(1., 1.8)))
    for i in range(110):   # arka çalılık
        a = r.uniform(0, TAU); q = r.uniform(34, 50)
        L.append((('foliage_a', 'foliage_b')[r.integers(2)], q * math.cos(a), q * math.sin(a), r.uniform(.5, 5.5), r.uniform(0, TAU), r.uniform(.8, 1.5)))
    big = ['plant_monstera', 'plant_banana', 'plant_palm']
    for i in range(70):
        p = spot(29.6, 40, 1.0)
        if p:
            L.append((big[r.integers(3)], *p, -.1, r.uniform(0, TAU), r.uniform(.85, 1.35)))
    small = ['plant_fern', 'plant_calathea', 'plant_leafy', 'plant_flower']
    for i in range(90):
        p = spot(29, 37, .45)
        if p:
            L.append((small[r.integers(4)], *p, -.05, r.uniform(0, TAU), r.uniform(.8, 1.4)))
    # duvarın iç dibinde bitkiler
    for i in range(64):
        a = r.uniform(0, TAU)
        if min(abs(math.remainder(a - g, TAU)) for g in GATES) < .22:
            continue
        q = r.uniform(25.5, 26.3)
        n = ['plant_fern', 'plant_calathea', 'plant_leafy', 'shroom_a', 'shroom_b', 'plant_flower'][r.integers(6)]
        L.append((n, q * math.cos(a), q * math.sin(a), -.03, r.uniform(0, TAU), r.uniform(.45, .8) * (1.5 if 'shroom' in n else 1)))
    # duvar üstünde sarkan bitkiler
    for i in range(14):
        a = r.uniform(0, TAU)
        if min(abs(math.remainder(a - g, TAU)) for g in GATES) < .2:
            continue
        L.append(('plant_fern', 27.4 * math.cos(a), 27.4 * math.sin(a), 2.6, r.uniform(0, TAU), r.uniform(.6, .9)))
    return L


# Oyun alanındaki kayalar: (x, y, yarıçap, ağ, ölçek, dönüş)
ROCKS = [(-13.5, 6.5, 1.9, 0, 1.9, .4), (12.8, 9.0, 1.6, 1, 1.6, 2.0), (3.2, -14.8, 1.8, 2, 1.8, 1.1), (-9.6, -12.4, 1.5, 1, 1.5, 4.0), (16.0, -6.2, 1.7, 0, 1.7, 5.2), (-2.0, 16.5, 1.5, 2, 1.5, 3.3)]

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    rows = [fruit_texture(k) for k in FRUIT]
    for k, (c, n) in zip(FRUIT, rows):
        save(f'{OUT}/fruit_{k}.png', c); save_normal(f'{OUT}/fruit_{k}_n.png', n)
    c, a, n = leaf_atlas()
    save(f'{OUT}/leaf_rgb.png', c); cv2.imwrite(f'{OUT}/leaf_a.png', (a * 255).astype(np.uint8)); save_normal(f'{OUT}/leaf_n.png', n)
    for k, f in (('stone', stone_tex), ('bark', bark_tex)):
        c, n = f(); save(f'{OUT}/{k}.png', c * (.75 if k == 'stone' else 1)); save_normal(f'{OUT}/{k}_n.png', n)
    np.save(f'{OUT}/models.npy', {k: dict(v=m.v, f=m.f, c=m.c, uv=m.uv, n=getattr(m, 'n', None), sway=getattr(m, 'sway', None)) for k, m in M.items()}, allow_pickle=True)
    np.save(f'{OUT}/layout.npy', np.array(layout(), dtype=object), allow_pickle=True)
    for k, m in M.items():
        print(k, len(m.f), end=' | ')
    print()
    from collections import Counter
    n = Counter(x[0] for x in layout()); print(n, sum(len(M[k].f) * c for k, c in n.items()))
