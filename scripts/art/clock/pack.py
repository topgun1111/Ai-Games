"""EXR ve PNG çıktılarını oyunun görsellerine çevirir: python pack.py R/hi R/sp ../../../games/clock/img [kalite=94]
Işık katmanları doğrusal ışıktır: v = (L / ölçek) ^ (1/2.2). Ölçekler img/town.json içindedir; gölgelendirici aynı işlemin tersini yapar."""
import os, sys, json, glob
import cv2, OpenEXR, numpy as np
from PIL import Image
src, sp, out = sys.argv[1:4]; Q = int(sys.argv[4]) if len(sys.argv) > 4 else 94; os.makedirs(out, exist_ok=True); P = out + '/town.json'
meta = json.load(open(P)) if os.path.exists(P) else {}
def load(f):
    with OpenEXR.File(f) as e: c = e.channels(); return next(iter(c.values())).pixels.astype('f4') if len(c) == 1 else np.stack([c[k].pixels for k in 'RGBA'], -1).astype('f4')
def enc(c, scale): return (np.clip(c / scale, 0, 1) ** (1 / 2.2) * 255 + np.random.default_rng(1).uniform(0, 1, c.shape).astype('f4') * .999).clip(0, 255).astype('u1')
def un(a):
    """Önceden çarpılmış alfayı ayırır, boş alanı komşu renkle doldurur (kenarda koyu çizgi kalmasın)."""
    al = np.clip(a[..., 3:], 0, 1); c = a[..., :3] / np.maximum(al, 1e-3); m = (al[..., 0] > .5).astype('f4'); b, w = c * m[..., None], m
    for k in (5, 25, 101): bb, ww = cv2.blur(b, (k, k)), cv2.blur(w, (k, k)); fill = bb / np.maximum(ww, 1e-4)[..., None]; hole = (m < .5) & (ww > 1e-3); c[hole] = fill[hole]; b, w, m = c * (np.maximum(m, hole.astype('f4')))[..., None], np.maximum(m, hole.astype('f4')), np.maximum(m, hole.astype('f4'))
    c[m < .5] = .2; return c, al[..., 0]
def save(a, name, q=Q): Image.fromarray(a).save(f'{out}/{name}.webp', quality=q, method=5, exact=True, alpha_quality=100)
L = meta.setdefault('scale', {})
for k in ('sky', 's1', 's2', 's3', 's4', 'rooms', 'street'):
    f = f'{src}/{k}.exr'
    if not os.path.exists(f): continue
    c, al = un(load(f)); s = float(np.clip(np.percentile(c[al > .5], 99.7), .2, 6)); L[k] = round(s, 4); e = enc(c, s)
    if k == 'sky': e = np.dstack([e, (al * 255 + .5).astype('u1')])
    save(e, k); meta['w'], meta['h'] = 2880, 1620  # olay konumları bu ölçüdedir
    save(np.asarray(Image.fromarray(e).resize((c.shape[1] // 2, c.shape[0] // 2), Image.LANCZOS)), k + '_low'); print(k, L[k], os.path.getsize(f'{out}/{k}.webp') // 1024, 'KB', flush=True)
E = json.load(open(src + '/events.json')) if os.path.exists(src + '/events.json') else {}; meta.setdefault('events', {})
for n, e in E.items():
    fs = [f'{src}/{n}_{i}.exr' for i in range(e['frames'])]
    if not all(map(os.path.exists, fs)): continue
    A = [load(f) for f in fs]; cols = 2 if e['w'] > 700 else 3 if e['w'] > 560 else 4; rows = -(-len(A) // cols); h, w = A[0].shape[:2]; U = [un(a) for a in A]; s = float(np.clip(np.percentile(np.concatenate([c[::4, ::4].reshape(-1, 3) for c, _ in U]), 99.8), .1, 6))
    S = np.zeros((rows * h, cols * w, 4), 'u1')
    for i, (c, al) in enumerate(U): S[i // cols * h:(i // cols + 1) * h, i % cols * w:(i % cols + 1) * w] = np.dstack([enc(c, s), (al * 255 + .5).astype('u1')])
    save(S, 'ev_' + n); Image.fromarray(S).resize((cols * w // 2, rows * h // 2), Image.LANCZOS).save(f'{out}/ev_{n}_low.webp', quality=Q, method=5, exact=True)
    meta['events'][n] = dict(x=e['x'], y=e['y'], w=w, h=h, cols=cols, rows=rows, n=len(A), scale=round(s, 4), hour=e['hour']); print(n, (cols * w, rows * h), os.path.getsize(f'{out}/ev_{n}.webp') // 1024, 'KB', flush=True)
for f in sorted(glob.glob(sp + '/*.png')):
    n = os.path.basename(f)[:-4]; im = Image.open(f).convert('RGBA'); im.save(f'{out}/{n}.webp', quality=95, method=6, exact=False) if n != 'board' else im.convert('RGB').save(f'{out}/{n}.webp', quality=92, method=6)
if os.path.exists(src + '/proj.json'): meta['proj'] = json.load(open(src + '/proj.json'))
json.dump(meta, open(P, 'w'), separators=(',', ':'))
