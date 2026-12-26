"""Çekimleri oyun dosyalarına toplar: python pack.py PARCALAR MANZARALAR ../../../games/train/img
parts.webp (tren, yolcular...), manzaralar, tünel, köprü, başlık, rail.json; her birinin yarı boyu -low."""
import sys, os, json
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
src, land, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); SP = json.load(open(src + '/sprites.json')) if os.path.exists(src + '/sprites.json') else json.load(open(sys.argv[4]))
ALONE = ('tunnel_b', 'tunnel_f', 'bridge_b', 'bridge_f'); X0, X1, Y0, Y1 = -14.3, 14.3, -6.0, 10.7; W = 2048; K = .8 if 'son' in sys.argv else 1      # son çekim büyük yapılır, küçültülünce keskin durur
def pop(im, sat=1.10, con=1.05):
    a = im.getchannel('A'); r = ImageEnhance.Contrast(ImageEnhance.Color(im.convert('RGB')).enhance(sat)).enhance(con).filter(ImageFilter.UnsharpMask(1.1, 45, 2)); r.putalpha(a); return r
def save(im, name, q=84, low=80):
    im.save(f'{out}/{name}.webp', quality=q, alpha_quality=90, method=6); half = im.resize((max(1, im.width // 2), max(1, im.height // 2)), Image.LANCZOS); half.save(f'{out}/{name}-low.webp', quality=low, alpha_quality=88, method=6)
def feather(im, n):
    # gölge resmin kenarında kesilmesin: sağ ve sol uç yumuşakça söner
    if not n.startswith(('engine', 'wagon_', 'van_b', 'toy_', 'buffer')): return im
    a = np.asarray(im).copy(); m = round({'e': .30, 'w': .62, 'v': .55, 't': .22, 'b': .1}[n[0]] * SP[n][4]); t = np.linspace(1, 0, m) ** 1.2; a[:, -m:, 3] = (a[:, -m:, 3] * t).astype('u1'); return Image.fromarray(a, 'RGBA')
meta = {'sprites': {}, 'alone': {}, 'plate': {'w': X1 - X0, 'h': Y1 - Y0, 'x0': X0, 'y1': Y1, 'ppu': 72}}
# --- atlas: raflara dizilir, kenarlar arasında 4 piksel boşluk; ölçüler 2'ye bölünür ki yarı boy da tam otursun
items = []
for n, (x0, x1, y0, y1, ppu) in SP.items():
    p = f'{src}/{n}.png'
    if not os.path.exists(p) or n in ALONE + ('logo',): continue
    im = feather(Image.open(p).convert('RGBA'), n); im = pop(im.resize((round(im.width * K), round(im.height * K)), Image.LANCZOS), 1.08, 1.03); u = im.width / (x1 - x0); im = im.crop((0, 0, im.width // 2 * 2, im.height // 2 * 2)); items.append((n, im, x0, y1, u))
items.sort(key=lambda t: -t[1].height); x = y = h = 0; place = []
for n, im, x0, y1, u in items:
    if x + im.width > W: x, y, h = 0, y + h + 4, 0
    place.append((n, im, x, y)); meta['sprites'][n] = [x, y, im.width, im.height, round(x0, 3), round(y1, 3), round(u, 3)]; x += im.width + 4; h = max(h, im.height)
sheet = Image.new('RGBA', (W, (y + h + 1) // 2 * 2)); [sheet.paste(im, (x, y)) for n, im, x, y in place]; save(sheet, 'parts', 88, 84); print('parts', sheet.size)
# akşam: aynı sayfanın mavimsi kopyası (oyun içinde boyanırsa bazı tarayıcılarda bellek taşar)
def night(im): a = im.getchannel('A'); r = Image.blend(im.convert('RGB'), Image.new('RGB', im.size, (38, 34, 104)), .40); r.putalpha(a); return r
save(night(sheet), 'parts-night', 86, 82)
for n in ALONE: x0, x1, y0, y1, _ = SP[n]; save(pop(Image.open(f'{src}/{n}.png').convert('RGBA')), n); meta['alone'][n] = [x0, y1, x1 - x0, y1 - y0]
lg = pop(Image.open(f'{src}/logo.png').convert('RGBA')); lg.crop(lg.getbbox()).save(f'{out}/logo.webp', quality=88, method=6)
e = Image.open(f'{src}/engine.png').convert('RGBA'); s = max(e.size); ic = Image.new('RGBA', (s, s)); ic.paste(e, (0, (s - e.height) // 2)); ic.resize((96, 96), Image.LANCZOS).save(f'{out}/icon.webp', quality=88)
f = Image.open(f'{src}/driver_idle.png').convert('RGBA'); b = f.getbbox(); w = b[2] - b[0]; c = (b[0] + b[2]) // 2; k = int((b[3] - b[1]) * 1.04); f.crop((c - k // 2, b[1] - k // 40, c + k // 2, b[1] - k // 40 + k)).resize((220, 220), Image.LANCZOS).save(f'{out}/face.webp', quality=88)
for n in ('village', 'farm', 'forest', 'river', 'mountains', 'autumn', 'seaside', 'city', 'finale'):
    im = pop(Image.open(f'{land}/{n}.png').convert('RGBA'), 1.12, 1.07); a = np.asarray(im).copy(); m = round(2.0 * im.width / (X1 - X0)); t = np.linspace(1, 0, m); t = t * t * (3 - 2 * t); a[:, -m:, 3] = (a[:, -m:, 3] * t).astype('u1'); save(Image.fromarray(a, 'RGBA'), n, 82, 78)
json.dump(meta, open(f'{out}/rail.json', 'w'), separators=(',', ':')); print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'KB')
