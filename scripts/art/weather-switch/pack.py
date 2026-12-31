"""python pack.py HAVA KOY ../../../games/weather-switch/img : çekimleri oyunun resimlerine çevirir.
sky.webp: 4 sütun, sıra stage.ts içindeki CELLS ile aynıdır; summer/rain × wide/tall: arka planlar; logo."""
import os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
sky, hill, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); CELLS = 'sunny hot warm cold raining snowing windy cloudy foggy stormy white dark'.split(); C = 400
def bleed(im): a = np.asarray(im).copy(); e = a[..., 3] < 5; i = distance_transform_edt(e, return_distances=False, return_indices=True); a[..., :3] = a[i[0], i[1], :3]; a[a[..., 3] < 3, 3] = 0; return Image.fromarray(a)
S = Image.new('RGBA', (C * 4, C * 3))
for i, n in enumerate(CELLS): S.paste(Image.open(f'{sky}/{n}.png').convert('RGBA').resize((C, C), Image.LANCZOS), (i % 4 * C, i // 4 * C))
bleed(S).save(f'{out}/sky.webp', quality=90, method=6, exact=True, alpha_quality=95)
for v in ('wide', 'tall'):
    for k, top, bot in (('summer', (58, 148, 240), (196, 232, 252)), ('rain', (112, 128, 152), (188, 200, 214))):
        im = Image.open(f'{hill}/{k}-{v}.png').convert('RGBA'); w, h = im.size; t = np.clip(np.linspace(0, 1, h) / (.4 if v == 'wide' else .3), 0, 1)[:, None]
        g = np.repeat((np.array([top]) * (1 - t) + np.array([bot]) * t)[:, None], w, 1) + np.random.default_rng(1).uniform(-.5, .5, (h, w, 1)); bg = Image.fromarray(g.clip(0, 255).round().astype('u1')); bg.paste(im, (0, 0), im); bg.save(f'{out}/{k}-{v}.webp', quality=86, method=6)
if os.path.exists(f'{sky}/logo.png'): im = Image.open(f'{sky}/logo.png').convert('RGBA'); im = im.crop(im.getbbox()); im.resize((1100, round(im.height * 1100 / im.width)), Image.LANCZOS).save(f'{out}/logo.webp', quality=90, method=6)
print({f: os.path.getsize(f'{out}/{f}') // 1000 for f in sorted(os.listdir(out))})
