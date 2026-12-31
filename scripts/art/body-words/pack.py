"""Body Words çizimlerini tek sayfada toplar: python pack.py /is/art ../../../games/body-words/img   (çekim: draw.py)"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage
src, out = map(os.path.abspath, sys.argv[1:3]); os.makedirs(out, exist_ok=True)
S = dict(headback_can=(300, -1.35, 4.75), feetback_can=(240, -.75, .7), armwave_can=(300, -.35, .35), armwave_elif=(300, -.35, .35), mouthbig=(900, -.46, .2), lash=(400, -.4, .52), plaster=(500, -.2, .16))
def bleed(im):
    """Saydam piksellere en yakın rengi taşır ki kenarda koyu çizgi kalmasın."""
    a = np.array(im); m = a[..., 3] > 24; i = ndimage.distance_transform_edt(~m, return_distances=False, return_indices=True); a[..., :3] = a[..., :3][tuple(i)]; return Image.fromarray(a)
K = []
for n, (u, x0, z1) in S.items():
    im = Image.open(f'{src}/{n}.png').convert('RGBA'); b = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); K.append((n, bleed(im.crop(b)), u, -x0 * u - b[0], z1 * u - b[1]))
K.sort(key=lambda k: -k[1].height); W = 1400; x = y = row = 0; M, P = {}, []
for n, im, u, ox, oy in K:
    if x + im.width > W: x = 0; y += row + 4; row = 0
    M[n] = [x, y, im.width, im.height, u, round(ox, 1), round(oy, 1)]; P.append((im, x, y)); x += im.width + 4; row = max(row, im.height)
I = Image.new('RGBA', (W, y + row)); [I.paste(im, (a, b)) for im, a, b in P]; I.save(f'{out}/parts.webp', quality=92, method=6, exact=True, alpha_quality=100); json.dump(M, open(f'{out}/parts.json', 'w'), separators=(',', ':'))
im = Image.open(f'{src}/logo.png').convert('RGBA'); im = im.crop(im.getbbox()); im.resize((1000, round(im.height * 1000 / im.width)), Image.LANCZOS).save(f'{out}/logo.webp', quality=90, method=6)
print(I.size, {f: os.path.getsize(f'{out}/{f}') // 1000 for f in os.listdir(out)})
