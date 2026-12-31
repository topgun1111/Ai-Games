"""Secret Friend çizimlerini toplar: python pack.py /is/art ../../../games/secret-friend/img   (çekim: draw.py, sonra duo.mjs)"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
src, out = map(os.path.abspath, sys.argv[1:3]); os.makedirs(out, exist_ok=True)
S = dict(window=(240, -1.12, 1.4), curtain=(240, -.95, 1.12), rail=(240, -.96, .08), leaf=(150, -1.6, 5.15), frame=(150, -2.65, 5.45), sign=(170, -1.55, .42), bricks=(150, -1.05, .18))
def bleed(im):
    """Saydam piksellere en yakın rengi taşır ki kenarda koyu çizgi kalmasın."""
    a = np.array(im); m = a[..., 3] > 24; i = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True); a[..., :3] = a[..., :3][tuple(i)]; return Image.fromarray(a)
K = [(n, bleed(Image.open(f'{src}/{n}.png').convert('RGBA')), u, -x0 * u, z1 * u) for n, (u, x0, z1) in S.items()]; K.sort(key=lambda k: -k[1].height); W = 1700; x = y = row = 0; M, P = {}, []
for n, im, u, ox, oy in K:
    if x + im.width > W: x = 0; y += row + 4; row = 0
    M[n] = [x, y, im.width, im.height, u, round(ox, 1), round(oy, 1)]; P.append((im, x, y)); x += im.width + 4; row = max(row, im.height)
I = Image.new('RGBA', (W, y + row)); [I.paste(im, (a, b)) for im, a, b in P]; I.save(f'{out}/house.webp', quality=90, method=6, exact=True, alpha_quality=100); json.dump(M, open(f'{out}/house.json', 'w'), separators=(',', ':'))
for n in ('roof', 'street'): im = Image.open(f'{src}/{n}.png').convert('RGBA'); bg = Image.new('RGBA', im.size, '#C94A38' if n == 'roof' else '#CFC6B8'); im.save(f'{out}/{n}.webp', quality=88, method=6)
bleed(Image.open(f'{src}/duo.png').convert('RGBA')).save(f'{out}/duo.webp', quality=88, method=6, exact=True)
im = Image.open(f'{src}/logo.png').convert('RGBA'); im = im.crop(im.getbbox()); im.resize((1000, round(im.height * 1000 / im.width)), Image.LANCZOS).save(f'{out}/logo.webp', quality=90, method=6); print(I.size, {f: os.path.getsize(f'{out}/{f}') // 1000 for f in os.listdir(out)})
