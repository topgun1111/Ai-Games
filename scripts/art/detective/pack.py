"""Çekimleri oyunun resimlerine çevirir: python pack.py PARÇALAR EŞYALAR SAHNE ../../../games/detective/img
Parça sayfaları: hair-<renk> (4), cloth-<renk> (6), base (ten, yüz, bacak, dedektif). Aynı türün bütün renkleri aynı yerleşimi kullanır; yerler parts.json'da.
Ölçü: P piksel = 1 birim; kare guests.py'nin çerçevesidir, foot: ayakların kare içindeki yeri."""
import glob, json, math, os, random, sys
from PIL import Image, ImageDraw, ImageFilter
from colour import *
G, S, W, out = sys.argv[1:5]; os.makedirs(out, exist_ok=True); [os.remove(f) for f in glob.glob(out + '/*')]
FW, FH, FZ, EL, HZ = 2.6, 2.7, 1.12, 10, 1.37; ce, se = math.cos(math.radians(EL)), math.sin(math.radians(EL))
im8 = lambda a: Image.fromarray((a * 255).round().astype('uint8')); _e = {}
def raw(n, t):
    if (n, t) not in _e: f = f'{G}/{n}.{t}.exr'; _e[n, t] = exr(f if os.path.exists(f) else f'{G}/{n}.1.exr')
    return _e[n, t]
def part(n, c=None): a = im8(paint(raw(n, 0), raw(n, 1), c)); return a
FULL = raw('head', 1).shape; P = FULL[1] / FW
def box_(n):
    a = raw(n, 1)[..., 3] > .012; ys, xs = np.nonzero(a); return max(0, xs.min() - 2), max(0, ys.min() - 2), min(FULL[1], xs.max() + 3), min(FULL[0], ys.max() + 3)
def shelf(sizes, SW):
    """Raf raf yerleştirme; araya 4 piksel boşluk."""
    at = {}; x = y = row = 0
    for k, (w, h) in sorted(sizes.items(), key=lambda q: -q[1][1]):
        if x + w > SW: x = 0; y += row + 4; row = 0
        at[k] = (x, y); x += w + 4; row = max(row, h)
    return at, y + row
def save(im, name, q=90): im.save(f'{out}/{name}.webp', 'WEBP', quality=q, method=6, alpha_quality=95)
J = {'P': P, 'foot': [FULL[1] / 2, FULL[0] / 2 + FZ * ce * P], 'parts': {}, 'things': {}}
def sheets(group, names, colours, SW):
    b = {n: box_(n) for n in names}; at, H = shelf({n: (b[n][2] - b[n][0], b[n][3] - b[n][1]) for n in names}, SW)
    for n in names: J['parts'][n] = [group, *map(int, at[n]), int(b[n][2] - b[n][0]), int(b[n][3] - b[n][1]), int(b[n][0]), int(b[n][1])]
    for k, c in colours.items():
        im = Image.new('RGBA', (SW, H)); [im.paste(part(n, c).crop(b[n]), at[n]) for n in names]; save(im, f'{group}-{k}'); print(group, k, im.size)
sheets('hair', ['short', 'quiff', 'curly', 'curlyshe', 'long', 'longback', 'bob', 'ponytail', 'plaits', 'beard', 'moustache', 'brows'], HAIRS, 1400)
sheets('cloth', ['tee_he', 'tee_she', 'jumper_he', 'jumper_she', 'sleeve_t', 'sleeve_j', 'scarf', 'hat_he', 'hat_she'], CLOTHES, 1100)
# taban sayfası: ten başına baş, kol, bacak, çil ve al yanak; üç renk pantolon ve etek; yüz parçaları; dedektif
u = P
def face_at(x, z, r=.5): y = -math.sqrt(max(.02, r * r - (x / 1.04) ** 2 - (z / .96) ** 2)) * .95; return FULL[1] / 2 + x * u, FULL[0] / 2 - ((HZ + z - FZ) * ce + y * se) * u
def freckles(c):
    im = Image.new('RGBA', (FULL[1] * 2, FULL[0] * 2)); d = ImageDraw.Draw(im); r = random.Random(5)
    for s in (-1, 1):
        for x, z in ((.125, -.115), (.185, -.095), (.25, -.118), (.16, -.165), (.225, -.172), (.295, -.085), (.07, -.10), (.285, -.15)):
            X, Y = face_at(s * (x + r.uniform(-.008, .008)), z + r.uniform(-.008, .008)); q = u * r.uniform(.0145, .019); d.ellipse([2 * X - 2 * q, 2 * Y - 1.8 * q, 2 * X + 2 * q, 2 * Y + 1.8 * q], fill=c)
    return im.resize((FULL[1], FULL[0]), Image.LANCZOS)
def blush(c, a):
    A = np.zeros(FULL[:2], 'f4'); yy, xx = np.mgrid[:FULL[0], :FULL[1]]
    for s in (-1, 1): X, Y = face_at(s * .275, -.135); A = np.maximum(A, np.exp(-(((xx - X) / (.10 * u)) ** 2 + ((yy - Y) / (.072 * u)) ** 2) ** 1.2))
    return im8(np.dstack([np.broadcast_to(np.array(c, 'f4') / 255, (*A.shape, 3)), A * a]))
B = {}
FR = [(176, 96, 52, 235), (158, 84, 42, 240), (112, 60, 32, 240), (58, 30, 18, 235)]; BL = [((240, 112, 100), .5), ((228, 98, 82), .48), ((206, 84, 66), .42), ((176, 66, 58), .42)]
for i, c in enumerate(SKINS): B |= {f'{n}.{i}': part(n, c) for n in ('head', 'arm', 'legs')}; B[f'freckles.{i}'] = freckles(FR[i]); B[f'blush.{i}'] = blush(*BL[i])
for i, c in enumerate(LEGS): B |= {f'{n}.{i}': part(n, c) for n in ('trousers', 'skirt')}
B |= {n: part(n) for n in ('white', 'lashes', 'shut', 'smile', 'open', 'laugh', 'oh', 'cream', 'glasses', 'temples', 'brown', 'blue', 'green', 'dhat', 'dcoat', 'dsleeve')}; B['kid'] = part('kid', '#B4552A'); B['kidbrows'] = part('brows', '#8A3D1C')
b = {k: v.getchannel('A').point(lambda a: 255 if a > 3 else 0).getbbox() for k, v in B.items()}; at, H = shelf({k: (v[2] - v[0], v[3] - v[1]) for k, v in b.items()}, 2000); im = Image.new('RGBA', (2000, H))
for k, v in B.items(): im.paste(v.crop(b[k]), at[k]); J['parts'][k] = ['base', *map(int, at[k]), b[k][2] - b[k][0], b[k][3] - b[k][1], b[k][0], b[k][1]]
save(im, 'base'); print('base', im.size)
# eşyalar: [sayfa, x, y, g, y, ayak ya da orta x, y (parça içinde), piksel/birim]
import ast
PR = json.load(open(S + '/props.json')); T_ = {}; C = {}
for n, (w, h, cz, el) in PR.items():
    im = Image.open(f'{S}/{n}.png').convert('RGBA'); a = np.asarray(im).astype('f4').copy(); hh, ww = a.shape[:2]
    if el == 11:   # kenarda kesilen gölge yumuşar
        e = np.minimum(np.minimum(np.arange(ww), np.arange(ww)[::-1])[None, :] / (ww * .1), np.arange(hh)[::-1][:, None] / (hh * .04)); low = a[..., 3] < 200; a[..., 3] = np.where(low, a[..., 3] * np.clip(e, 0, 1), a[..., 3])
    a[a[..., 3] < 4] = 0; im = Image.fromarray(a.round().astype('uint8')); bb = im.getbbox(); q = ww / w; foot = hh / 2 + cz * math.cos(math.radians(el)) * q if el == 11 else hh / 2; T_[n] = im.crop(bb); C[n] = (ww / 2 - bb[0], foot - bb[1], q)
save(T_.pop('logo'), 'logo', 92)
for n in ('badge_gold', 'badge_silver'): save(T_.pop(n), n, 90)
save(Image.open(f'{out}/badge_gold.webp').resize((56, 64), Image.LANCZOS), 'icon')
for sheet, names, SW in (('tables', [n for n in T_ if n.startswith('table')], 1780), ('things', [n for n in T_ if not n.startswith('table')], 1800)):
    at, H = shelf({n: T_[n].size for n in names}, SW); im = Image.new('RGBA', (SW, H))
    for n in names: im.paste(T_[n], at[n]); J['things'][n] = [sheet, *at[n], *T_[n].size, *(round(v, 2) for v in C[n])]
    save(im, sheet, 88); print(sheet, im.size)
# sahne: iki kamera, her biri şeritler hâlinde; -low küçükleri
for k in ('wide', 'tall'):
    ps = [Image.open(f).convert('RGB') for f in sorted(glob.glob(f'{W}/{k}.*.png'))]; im = Image.new('RGB', (ps[0].width, sum(p.height for p in ps))); y = 0
    for p in ps: im.paste(p, (0, y)); y += p.height
    save(im, k, 86); save(im.resize((im.width // 2, im.height // 2), Image.LANCZOS), k + '-low', 80); J[k] = list(im.size)
json.dump(J, open(out + '/parts.json', 'w'), separators=(',', ':')); print(round(sum(os.path.getsize(f) for f in glob.glob(out + '/*')) / 1e6, 2), 'MB', len(glob.glob(out + '/*')), 'dosya')
