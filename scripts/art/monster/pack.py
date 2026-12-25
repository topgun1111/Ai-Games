"""Çekimleri oyunun resimlerine çevirir: python pack.py CEKIMLER ../../../games/monster/img [yalnız=parts]
parts0/parts5: parçaların renksiz ve .5 grili hâli, aynı yerleşimle iki sayfa; parts.json: yerleri. Renk oyunda verilir (tint.ts)."""
import glob, json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
HERE = os.path.dirname(os.path.abspath(__file__)); src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); SCALE = 1.5   # 1'den parlak ışık da saklanır
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def neutral(c):
    """Khronos PBR Neutral (Blender'ın görüntü dönüşümü)."""
    x = c.min(-1); o = np.where(x < .08, x - 6.25 * x * x, .04)[..., None]; c = c - o; p = c.max(-1)[..., None]; s = .8 - .04; d = 1 - s; q = 1 - d * d / np.maximum(p + d - s, 1e-6); r = c * np.where(p > 0, q / np.maximum(p, 1e-6), 1); g = 1 - 1 / (.15 * (p - q) + 1); return np.where(p < s, c, r * (1 - g) + q * g)
def rd(p): a = np.load(p)['a'].astype('f4'); al = a[..., 3]; c = a[..., :3] / np.maximum(al, 1e-3)[..., None]; return fill(c, al), np.clip(al, 0, 1)
def fill(c, al):
    """Saydam yerlerin rengi en yakın dolu pikselden gelir; küçültünce kenar kararmaz."""
    i = distance_transform_edt(al < .5, return_distances=False, return_indices=True); return c[i[0], i[1]] * (al < .5)[..., None] + c * (al >= .5)[..., None]
def parts():
    from parts import PARTS
    K = []
    for n, (_, x0, x1, z0, z1, col) in PARTS.items():
        a, al = rd(f'{src}/{n}.0.npz'); b = rd(f'{src}/{n}.5.npz')[0] if col else None; h, w = al.shape; ppu = w / (x1 - x0); ys, xs = np.nonzero(al > .02); bx = (max(0, xs.min() - 2), max(0, ys.min() - 2), min(w, xs.max() + 3), min(h, ys.max() + 3))
        cut = lambda v: v[bx[1]:bx[3], bx[0]:bx[2]]; K.append(dict(n=n, a=cut(a), al=cut(al), b=cut(b) if col else None, ox=-x0 * ppu - bx[0], oy=z1 * ppu - bx[1], ppu=ppu))
    K.sort(key=lambda k: -k['al'].shape[0]); W = 1400; x = y = row = 0; M = {}
    for k in K:
        h, w = k['al'].shape
        if x + w > W: x = 0; y += row + 4; row = 0
        k['x'], k['y'] = x, y; x += w + 4; row = max(row, h)
    H = y + row; A = np.zeros((H, W, 4), 'u1'); B = np.zeros((H, W, 3), 'u1'); A[..., :3] = 128; B[:] = 128; ppu = K[0]['ppu']
    enc = lambda v: (srgb(v / SCALE) * 255).round().astype('u1')
    for k in K:
        h, w = k['al'].shape; s = np.s_[k['y']:k['y'] + h, k['x']:k['x'] + w]
        # Boyanmayan parça bitmiş renkle durur.
        A[s][..., :3] = enc(k['a']) if k['b'] is not None else (srgb(neutral(np.maximum(k['a'], 0))) * 255).round(); A[s][..., 3] = (k['al'] * 255).round()
        if k['b'] is not None: B[s] = enc(k['b'])
        M[k['n']] = [k['x'], k['y'], w, h, round(k['ox'], 1), round(k['oy'], 1), int(k['b'] is not None)]
        if k['n'].startswith('body_'):   # yarı genişlik eğrisi: tabandan yukarı, .1 birim aralıkla
            al = k['al'] > .5; rows = [al[min(h - 1, max(0, round(k['oy'] - z * ppu)))].sum() / 2 / ppu for z in np.arange(0, 3.0, .1)]; top = (k['oy'] - np.nonzero(al.any(1))[0][0]) / ppu; M[k['n']] += [round(float(top), 3), [round(float(r), 3) for r in rows]]
    # Bilinen: kayıplı webp gri resimde renk kaydırmaz; saydamlık yalnız ilk sayfadadır.
    for name, im in (('parts0', Image.fromarray(A, 'RGBA')), ('parts5', Image.fromarray(B, 'RGB'))): im.save(f'{out}/{name}.webp', 'WEBP', quality=91, method=6, alpha_quality=95, exact=True)
    json.dump({'ppu': round(ppu, 3), 'scale': SCALE, 'parts': M}, open(f'{out}/parts.json', 'w'), separators=(',', ':')); print('parts', W, H, [round(os.path.getsize(f'{out}/{n}.webp') / 1e3) for n in ('parts0', 'parts5')], 'KB')
if __name__ == '__main__':
    parts()
