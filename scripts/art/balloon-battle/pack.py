"""Balloon Battle çizimlerini toplar: python pack.py /is/art ../../../games/balloon-battle/img   (çekim: draw.py, worlds.py)"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
src, out = map(os.path.abspath, sys.argv[1:3]); os.makedirs(out, exist_ok=True)
S = {n: (230, -1.16, 1.2) for n in ('rubber', *[f'paper{i}' for i in range(6)], *[f'clay{i}' for i in range(4)])}; S.update({f'star{i}': (230, -1.36, 1.36) for i in range(5)}); S['wind'] = (220, -1.8, 1.2); S['cloud'] = (160, -1.8, 1.2)
for q in ('idle', 'shoot', 'win', 'sad'): S['hedgehog_' + q] = (200, -1.75, 2.75); S['cactus_' + q] = (200, -1.6, 3.05)
def bleed(im):
    """Saydam piksellere en yakın rengi taşır ki kenarda koyu çizgi kalmasın."""
    a = np.array(im); m = a[..., 3] > 24; i = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True); a[..., :3] = a[..., :3][tuple(i)]; return Image.fromarray(a)
K = []; W = 2700
for n, (u, x0, z1) in S.items():
    p = f'{src}/{n}.png'
    if not os.path.exists(p): print('yok', n); continue
    im = Image.open(p).convert('RGBA'); b = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); K.append((n, bleed(im.crop(b)), u, -x0 * u - b[0], z1 * u - b[1]))
K.sort(key=lambda k: -k[1].height); x = y = row = 0; M, P = {}, []
for n, im, u, ox, oy in K:
    if x + im.width > W: x = 0; y += row + 4; row = 0
    M[n] = [x, y, im.width, im.height, u, round(ox, 1), round(oy, 1)]; P.append((im, x, y)); x += im.width + 4; row = max(row, im.height)
I = Image.new('RGBA', (W, y + row)); [I.paste(im, (a, b)) for im, a, b in P]; I.save(f'{out}/sprites.webp', quality=90, method=6, exact=True, alpha_quality=100); json.dump(M, open(f'{out}/sprites.json', 'w'), separators=(',', ':'))
if os.path.exists(f'{src}/logo.png'): im = Image.open(f'{src}/logo.png').convert('RGBA'); im = im.crop(im.getbbox()); im.resize((1000, round(im.height * 1000 / im.width)), Image.LANCZOS).save(f'{out}/logo.webp', quality=90, method=6)
for k in ('meadow', 'desert'):
    for t in ('day', 'sunset', 'night'):
        p = f'{src}/{k}-{t}.png'
        if os.path.exists(p): im = Image.open(p).convert('RGBA'); b = im.getbbox(); bleed(im).save(f'{out}/{k}-{t}.webp', quality=84, method=6, alpha_quality=95)
print(I.size, {f: os.path.getsize(f'{out}/{f}') // 1000 for f in os.listdir(out)})
