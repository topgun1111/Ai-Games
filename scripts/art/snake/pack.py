"""Üretilen görselleri oyuna paketler: python pack.py KAYNAK ../../../games/snake/art
KAYNAK içinde skins/, models/, ground/, env/ klasörleri olmalı (README.md)."""
import sys, os, json
import numpy as np, cv2
from PIL import Image
from kit import *

SRC, DST = sys.argv[1:3]
ONLY = set(sys.argv[3:])
os.makedirs(DST, exist_ok=True)


def webp(name, a, q=None, size=None):
    """q yoksa kayıpsız. a: BGR(A)."""
    if size:
        a = cv2.resize(a, size, interpolation=cv2.INTER_AREA)
    im = Image.fromarray(a[..., ::-1] if a.ndim == 3 and a.shape[2] == 3 else a if a.ndim == 2 else a[..., [2, 1, 0, 3]])
    im.save(f'{DST}/{name}.webp', lossless=q is None, quality=q or 80, method=5, use_sharp_yuv=q is not None, exact=True)
    print(name, os.path.getsize(f'{DST}/{name}.webp') // 1024, 'KB')


def renorm(a, size):
    n = a[..., ::-1].astype(np.float32) / 127.5 - 1
    n = cv2.resize(n, size, interpolation=cv2.INTER_AREA)
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    return ((n * .5 + .5)[..., ::-1] * 255 + .5).astype(np.uint8)


rd = lambda p, f=cv2.IMREAD_UNCHANGED: cv2.imread(f'{SRC}/{p}', f)

# ---- Ağlar ----
def weld_normals(v, f):
    """Aynı noktadaki köşelerin normali ortaktır (doku dikişi görünmesin)."""
    _, inv = np.unique(np.round(v, 4), axis=0, return_inverse=True)
    inv = inv.ravel()
    a, b, c = (v[f[:, i]] for i in range(3))
    n = np.cross(b - a, c - a)
    s = np.zeros((inv.max() + 1, 3))
    for i in range(3):
        np.add.at(s, inv[f[:, i]], n)
    s /= np.maximum(np.linalg.norm(s, axis=1, keepdims=True), 1e-12)
    return s[inv]


def compact(v, f, *more):
    key = np.concatenate([np.round(v, 4)] + [np.round(m.reshape(len(v), -1), 3) for m in more], 1)
    _, idx, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    f = inv.ravel()[f]
    f = f[(f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2])]
    # köşe sırası üçgen sırasını izlesin (ekran kartı belleği)
    used, first = np.unique(f.ravel(), return_index=True)
    order = used[np.argsort(first)]
    back = np.zeros(len(idx), int); back[order] = np.arange(len(order))
    return back[f], [m[idx][order] for m in (v,) + more]


if not ONLY or 'mesh' in ONLY:
    blob, head = bytearray(), {}

    def put(a):
        while len(blob) % 4:
            blob.append(0)
        o = len(blob); blob.extend(a.tobytes()); return o

    def mesh(name, v, f, c, uv, n=None, sway=None, swap=True):
        v = np.asarray(v, np.float64)
        n = weld_normals(v, f) if n is None else np.asarray(n)
        sway = np.zeros(len(v)) if sway is None else np.asarray(sway)
        f, (v, n, c, uv, sway) = compact(v, f, n, np.asarray(c), np.asarray(uv), sway)
        if swap:
            v, n = v[:, [0, 2, 1]], n[:, [0, 2, 1]]
        else:
            f = f[:, ::-1]
        col = np.concatenate([np.clip(c / 2, 0, 1), np.clip(sway, 0, 1)[:, None]], 1)
        head[name] = dict(v=len(v), i=f.size, p=put(v.astype('<f4')), n=put(np.concatenate([np.round(n * 127), 0 * n[:, :1]], 1).astype('i1')),
                          t=put(uv.astype('<f4')), c=put(np.round(col * 255).astype('u1')), x=put(f.astype('<u4' if len(v) > 65535 else '<u2')))

    for k, (v, f, c, uv) in np.load(f'{SRC}/skins/head.npy', allow_pickle=True).item().items():
        mesh('head_' + k, v, f, c, uv, swap=False)
    for k, m in np.load(f'{SRC}/models/models.npy', allow_pickle=True).item().items():
        mesh(k, m['v'], m['f'], m['c'], m['uv'], m['n'], m['sway'])
    place = {}
    for n, x, y, z, a, k in np.load(f'{SRC}/models/layout.npy', allow_pickle=True):
        place.setdefault(n, []).append([round(float(q), 3) for q in (x, y, z, -a, k)])
    import models
    J = json.dumps({'mesh': head, 'place': place, 'rocks': [[x, y, r, i, k, -a] for x, y, r, i, k, a in models.ROCKS]}, separators=(',', ':')).encode()
    J += b' ' * (-(len(J) + 4) % 4)
    open(f'{DST}/models.bin', 'wb').write(np.uint32(len(J)).tobytes() + J + bytes(blob))
    print('models.bin', os.path.getsize(f'{DST}/models.bin') // 1024, 'KB', sum(h['i'] for h in head.values()) // 3, 'üçgen')

if not ONLY or 'skin' in ONLY:
    from skins import SKINS
    for k in SKINS:
        webp(k + '_body', rd(f'skins/{k}_body.png')); webp(k + '_head', rd(f'skins/{k}_head.png'))
    webp('body_n', rd('skins/body_n.png')); webp('head_n', rd('skins/head_n.png')); webp('eye', rd('skins/eye.png'))

if not ONLY or 'model' in ONLY:
    from models import FRUIT
    # Altı meyve tek dosyada: 2 sütun, 3 satır
    webp('fruits', np.vstack([np.hstack([rd(f'models/fruit_{k}.png') for k in FRUIT[i:i + 2]]) for i in (0, 2, 4)]))
    webp('fruits_n', np.vstack([np.hstack([rd(f'models/fruit_{k}_n.png') for k in FRUIT[i:i + 2]]) for i in (0, 2, 4)]))
    webp('leaf', np.dstack([rd('models/leaf_rgb.png'), rd('models/leaf_a.png')])); webp('leaf_n', rd('models/leaf_n.png'))
    for k in ('stone', 'bark'):
        webp(k, rd(f'models/{k}.png')); webp(k + '_n', rd(f'models/{k}_n.png'))

if not ONLY or 'ground' in ONLY:
    # Satır 0 güney kenarı olsun (v = 0)
    c, n, m = rd('ground/color.png')[::-1], rd('ground/normal.png')[::-1], rd('ground/mask.png', 0)[::-1]
    webp('ground', c.copy(), 93); webp('ground_n', renorm(n, (2048, 2048)), 94)
    webp('ground_s', c.copy(), 92, (2048, 2048)); webp('ground_ns', renorm(n, (1024, 1024)), 93)
    webp('mask', cv2.resize(m, (256, 256), interpolation=cv2.INTER_AREA))

if not ONLY or 'env' in ONLY:
    for k in ('gunduz', 'aksam', 'gece'):
        h = rd(f'env/{k}.hdr')
        if h is None:
            continue
        # Uzak ağaçlar sisin içinde kalsın: ufukta sis rengine karışır, hafif bulanıktır (değerler scene.ts LOOK ile aynı).
        fog, sky = {'gunduz': ((.55, .72, .62), 4), 'aksam': ((.82, .42, .26), 4), 'gece': ((.03, .09, .17), 7)}[k]
        el = 90 - (np.arange(h.shape[0]) + .5) / h.shape[0] * 180
        w = (.5 * (1 - smooth(8, 45, el)))[:, None, None]
        # oyunda (renk^2.2 * sky) olarak açılır; karıştırma o uzayda yapılır
        h = cv2.GaussianBlur(h, (0, 0), 5)
        h = np.clip(h / 4, 0, 1) ** 1.1 * sky * (1 - w) + np.array(fog[::-1]) * w
        webp('sky_' + k, (np.clip(h / sky, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8), 94)
