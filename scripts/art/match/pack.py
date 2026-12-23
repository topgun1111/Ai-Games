"""Blender karelerini oyunun KAYIPSIZ WebP dosyalarına çevirir (öğretmenin isteği: görüntü sıkıştırılmaz): python pack.py RENDER_KLASORU games/match/img"""
import cv2, numpy as np, sys, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
def load(p, shadow=False):
    a = np.asarray(Image.open(f'{src}/{p}.png').convert('RGBA')).astype('f4') / 255
    if shadow:  # Gölge yakalayıcı bütün kareyi hafif karartır; yalnız cismin yanındaki gölge kalsın.
        dark = a[..., :3].max(-1) < .06; al = a[..., 3]; h, w = al.shape
        edge = np.concatenate([al[0], al[-1], al[:, 0], al[:, -1]]); edge = edge[edge < .5]; lo = float(np.percentile(edge, 85)) + .02
        x, y = np.linspace(-1, 1, w)[None], np.linspace(-1, 1, h)[:, None]
        fade = np.clip((1 - np.maximum(abs(x), abs(y)) ** 6) * 1.6, 0, 1)
        s = np.clip((al - lo) / (1 - lo), 0, 1) * fade; a[..., 3] = np.where(dark, s, al); a[dark, :3] = (.01, .10, .15)
    return Image.fromarray((a * 255 + .5).astype('u1'))
def chest():
    """Sandığın içindeki ışık yerdeki gölgeyi bozar; bütün kareler kapalı sandığın gölgesini kullanır."""
    raw = [np.asarray(Image.open(f'{src}/props/chest-{i:02d}.png').convert('RGBA')).astype('f4') / 255 for i in range(10)]
    base = np.asarray(load('props/chest-00', True)).astype('f4') / 255; floor = raw[0][..., :3].max(-1) < .012
    w, h = 560, 480; im = Image.new('RGBA', (5 * w, 2 * h))
    for i, a in enumerate(raw):
        a = a.copy(); d = (a[..., :3].max(-1) < .012) & (a[..., 3] < .995); a[d] = np.where(floor[d][:, None], base[d], 0)
        im.paste(Image.fromarray((a * 255 + .5).astype('u1')).resize((w, h), Image.LANCZOS), (i % 5 * w, i // 5 * h))
    im.save(f'{out}/chest.webp', lossless=True, method=6)
def sheet(names, cols, name, size, shadow=False):
    w, h = size; rows = -(-len(names) // cols); im = Image.new('RGBA', (cols * w, rows * h))
    for i, n in enumerate(names): im.paste(load(n, shadow).resize(size, Image.LANCZOS), (i % cols * w, i // cols * h))
    im.save(f'{out}/{name}.webp', lossless=True, method=6)
def one(p, name, size, crop=False, dark=1):
    im = load(p)
    if dark < 1: a = np.asarray(im).copy(); a[..., :3] = a[..., :3] * np.array([dark * 1.06, dark * .97, dark * .9]); im = Image.fromarray(a)
    if crop: im = im.crop(im.getbbox())
    if dark < 1:  # tahtaların arasından deniz görünmesin
        b = Image.new('RGBA', im.size); b.paste((34, 20, 12, 255), (30, 30, im.width - 30, im.height - 30)); im = Image.alpha_composite(b, im)
    im.thumbnail(size, Image.LANCZOS); im.save(f'{out}/{name}.webp', lossless=True, method=6)
for c in ('coral', 'aqua', 'violet'):
    f = [f'clam/clam-{c}-{i:02d}' for i in range(12)]; sheet(f, 4, f'clam-{c}', (480, 440), True); sheet(f, 4, f'clam-{c}-s', (240, 220), True)
sheet([f'octo/octo-normal-{i:02d}' for i in range(12)], 4, 'octo', (300, 300))
for m in ('happy', 'oops'): one(f'octo/octo-{m}-00', f'octo-{m}', (420, 420))
for t in ('red', 'blue'): sheet([f'props/sub-{t}-{i:02d}' for i in range(6)], 6, f'sub-{t}', (420, 340))
chest()
for k in ('clown', 'tang', 'angel'): sheet([f'props/fish-{k}-{i:02d}' for i in range(8)], 8, f'fish-{k}', (240, 180))
for n in ('pearl', 'pearl-gold', 'star', 'star-off', 'sonar'): one(f'props/{n}', n, (256, 256), True)
for n, rgb in (('red', (1.0, .20, .12)), ('blue', (.12, .36, .98))):  # takım işareti: boyanmış inci (CSS rengi değil, koyu mod çevirmesin)
    a = np.asarray(load('props/pearl')).astype('f4') / 255; l = a[..., :3].mean(-1, keepdims=True); hi = np.clip((l - .86) / .14, 0, 1)
    a[..., :3] = np.clip(np.array(rgb) * (.25 + .85 * l) * (1 - hi) + hi, 0, 1); im = Image.fromarray((a * 255).astype('u1')); im = im.crop(im.getbbox()); im.thumbnail((128, 128), Image.LANCZOS); im.save(f'{out}/mark-{n}.webp', lossless=True, method=6)
one('props/conch', 'conch', (256, 256), True); one('props/sign', 'sign', (900, 640), True, dark=.58)  # açık renk yazı okunsun diye ahşap koyulaştırılır
for n in ('land', 'port'):
    if os.path.exists(f'{src}/sea/{n}.png'): (lambda im: (im.save(f'{out}/sea-{n}.webp', lossless=True, method=6), im.resize((im.width * 2 // 3, im.height * 2 // 3), Image.LANCZOS).save(f'{out}/sea-{n}-s.webp', lossless=True, method=6)))(Image.open(f'{src}/sea/{n}.png').convert('RGB'))
# Kumda oynayan ışık: ucu ucuna eklenen dalga deseni.
S = 512; rng = np.random.default_rng(3); p = rng.uniform(0, S, (46, 2)); y, x = np.mgrid[0:S, 0:S].astype('f4'); d = np.full((2, S, S), 1e9, 'f4')
for px, py in p:
    dx = np.abs(x - px); dy = np.abs(y - py); r = np.hypot(np.minimum(dx, S - dx), np.minimum(dy, S - dy)); d[1] = np.where(r < d[0], d[0], np.minimum(d[1], r)); d[0] = np.minimum(d[0], r)
v = np.exp(-(d[1] - d[0]) / 6.5); v = v + .5 * np.exp(-(d[1] - d[0]) / 22); wx = (x + 15 * np.sin(y / S * 4 * np.pi) + 8 * np.sin(x / S * 6 * np.pi)) % S; wy = (y + 15 * np.sin(x / S * 4 * np.pi + 1)) % S
v = cv2.remap(np.tile(v, (2, 2)), wx.astype('f4'), wy.astype('f4'), cv2.INTER_LINEAR); v = cv2.GaussianBlur(np.tile(v, (3, 3)), (0, 0), 2.2)[S:2 * S, S:2 * S]; v = (v - v.min()) / (v.max() - v.min())
a = np.dstack([np.full((S, S, 3), (225, 255, 250), 'f4'), 118 * v ** 1.35]); Image.fromarray(a.astype('u1')).save(f'{out}/light.webp', lossless=True, method=6)  # karışım kipi gerektirmez, eski tahtada ucuzdur
print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'KB')
