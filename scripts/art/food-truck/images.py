"""Çekimleri oyunun resimlerine çevirir: python images.py LEVHALAR KISILER ../../../games/food-truck/art
Levha: <görünüş>_day/_eve (.webp ve yarım boy _s), <görünüş>_mask (kırmızı: içeride kamyonun duvarı; dışarıda R arka, G orta, B ön masalar). Kişi: 5 poz yan yana, p_<ad>."""
import glob, json, os, sys
import numpy as np
from PIL import Image
src, crew, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); here = os.path.dirname(os.path.abspath(__file__)); fast = 'fast' in sys.argv; P = json.load(open(here + '/../../../games/food-truck/people.json')); POSES = ['idle', 'talk', 'happy', 'oops', 'yum']
def save(im, name, q): im.save(f'{out}/{name}.webp', 'WEBP', quality=q, method=2 if fast else 6, alpha_quality=90)
def small(im, k=.5): return im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
for v in ('land', 'port', 'outl', 'outp'):
    for l in ('day', 'eve'):
        f = f'{src}/{v}_{l}.png'
        if not os.path.exists(f): f = f'{src}/{v}_day.png'
        im = Image.open(f).convert('RGB')
        if l == 'eve' and v[:3] == 'out': im = im.point([round(255 * (i / 255) ** .72) for i in range(256)] * 3)  # akşam, eski projeksiyonda da seçilsin
        save(im, f'{v}_{l}', 88); save(small(im), f'{v}_{l}_s', 82)
    m = [f'{src}/{v}_mask_{k}.png' for k in range(3)]; a = [np.asarray(Image.open(f).convert('RGBA').getchannel('A')) for f in m if os.path.exists(f)]
    if not a: a = [np.zeros((8, 8), 'uint8')]
    a += [np.zeros_like(a[0])] * (3 - len(a)); im = Image.fromarray(np.dstack(a)); im.save(f'{out}/{v}_mask.webp', 'WEBP', lossless=True, method=4)
for w in P['who']:
    ims = []
    for p in POSES:
        f = f'{crew}/{w["id"]}_{p}.png'
        if not os.path.exists(f): f = (glob.glob(f'{crew}/{w["id"]}_idle.png') + sorted(glob.glob(crew + '/*_idle.png')))[0]
        ims.append(Image.open(f).convert('RGBA'))
    W, H = ims[0].size; S = Image.new('RGBA', (W * 5, H)); [S.paste(i.resize((W, H)), (k * W, 0)) for k, i in enumerate(ims)]; a = np.asarray(S).copy(); a[a[..., 3] < 4] = 0; S = Image.fromarray(a); save(S, 'p_' + w['id'], 88); save(small(S), f'p_{w["id"]}_s', 84)
for n, q in (('logo', 90), ('face', 90)):
    im = Image.open(f'{crew}/{n}.png').convert('RGBA'); b = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox(); im = im.crop(b); save(im, n, q)
for n in ('coin', 'coin_silver'):
    f = f'{crew}/{n}.png'
    if os.path.exists(f): save(Image.open(f).convert('RGBA').resize((112, 112), Image.LANCZOS), n, 90)
print(round(sum(os.path.getsize(f) for f in glob.glob(out + '/*')) / 1e6, 2), 'MB', len(glob.glob(out + '/*')), 'dosya')
