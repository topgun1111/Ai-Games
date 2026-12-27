"""Çekimleri oyunun resimlerine çevirir: python pack.py CEKIMLER ../../../games/luggage/img
Küçük parçalar dört sayfada durur (bags, marks, folk, props); yerleri ve bağlantı noktaları img/air.json'da. -low: yarım boy."""
import glob, os, sys
from folk import *            # ölçüler ve yolcu bilgisi tek yerden gelir
from PIL import Image
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); [os.remove(f) for f in glob.glob(out + '/*')]
def webp(im, name, q, k=1.0):
    if k != 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(f'{out}/{name}.webp', 'WEBP', quality=q, method=6, alpha_quality=92, exact=False)
def soft(im):
    """Hücrenin kenarında kesilen gölge yumuşar; boş pikseller temizlenir."""
    a = np.asarray(im.convert('RGBA')).astype('f4'); h, w = a.shape[:2]; X = np.minimum(np.arange(w), np.arange(w)[::-1])[None, :]; Y = np.minimum(np.arange(h), np.arange(h)[::-1])[:, None]
    e = np.clip(np.minimum(X / (w * .16), Y / (h * .10)), 0, 1); e = e * e * (3 - 2 * e); low = (a[..., 3] < 205) & (a[..., :3].max(2) < 70); a[..., 3] = np.where(low, a[..., 3] * e * .8, a[..., 3]); a[a[..., 3] < 5] = 0; return Image.fromarray(a.round().astype('uint8'))
DRAFT = os.environ.get('DRAFT', '').split(':') if os.environ.get('DRAFT') else []      # deneme: eksik çekimin yerine en yakın taslak
def find(f):
    if os.path.exists(f) or not DRAFT: return f
    n = os.path.basename(f)[:-4]; p = n.replace('_', '.').split('.')
    for t in range(len(p), 0, -1):
        for d in [src] + DRAFT:
            g = sorted(x for x in glob.glob(d + '/*.png') if os.path.basename(x)[:-4].replace('_', '.').split('.')[:t] == p[:t] and len(os.path.basename(x)[:-4].replace('_', '.').split('.')) == len(p))
            if g: return g[len(n) * 7 % len(g)]
    raise SystemExit('yok ' + f)
cells, sheets, width = {}, [], []
def sheet(name, files, q):
    """files: ad -> (dosya, genişlik, yükseklik, orta z, açı)"""
    got = []
    for key, (f, w, h, z, el) in files.items():
        im = soft(Image.open(find(f))); k = im.width / w; b = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); got.append((key, im.crop(b), k, -w / 2 + b[0] / k, -h / 2 - z * math.cos(math.radians(el)) + b[1] / k))
    got.sort(key=lambda g: -g[1].height); SW = 2048; x = y = row = 0; at = []
    for g in got:
        w, h = g[1].size
        if x + w > SW: x = 0; y += row; row = 0
        at.append((x, y)); x += (w + 7) // 4 * 4; row = max(row, (h + 7) // 4 * 4)
    S = Image.new('RGBA', (SW, y + row))
    for g, p in zip(got, at): S.paste(g[1], p); cells[g[0]] = [len(sheets), *p, *g[1].size, round(g[2], 3), round(g[3], 4), round(g[4], 4)]
    sheets.append(name); width.append(SW); webp(S, name, q); webp(S, name + '-low', 80, .5); print(name, S.size, len(got))
B = (BOXW, BOXH, BOXZ, EL)
sheet('bags', {f'{t}.{p}.{c}': (f'{src}/{t}.{p}.{c}.png', *B) for t in MAKE for p in 'ablo' for c in COL}, 88)
sheet('marks', {f'{t}.{p}.{s}.{c}': (f'{src}/{t}.{p}.{s}.{c}.png', *B) for t in ('suitcase', 'backpack', 'bag') for p in ('abl' if t == 'suitcase' else 'ablo') for s in SHAPE for c in MARK}, 90)
sheet('folk', {n: (f'{src}/{n}.png', w, h, z, el) for n, (_, w, h, z, el, _s) in SPR.items()}, 89)
sheet('props', {n: (f'{src}/{n}.png', w, h, z, el) for n, (_, w, h, z, el, _s) in {**PROP, **BIG}.items()}, 90)
for n in ('plate_l', 'plate_p'):      # şerit şerit çekilen salon birleşir
    t = sorted(glob.glob(f'{src}/{n}.[0-9].png'))
    if t and len(t) == 6: ims = [Image.open(x).convert('RGBA') for x in t]; S = Image.new('RGBA', (ims[0].width, sum(i.height for i in ims))); [(S.paste(i, (0, sum(q.height for q in ims[:k])))) for k, i in enumerate(ims)]; S.save(f'{src}/{n}.png')
for n in ('plate_l', 'plate_p', 'out'): im = Image.open(find(f'{src}/{n}.png')); im = im.convert('RGB') if n == 'out' else im; webp(im, n, 88); webp(im, n + '-low', 80, .5)
def cut(n): im = Image.open(find(f'{src}/{n}.png')).convert('RGBA'); return im.crop(im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox())
im = cut('logo'); webp(im, 'logo', 90, min(1, 1100 / im.width)); [webp(cut('tag_' + c), 'tag_' + c, 88, .8) for c in ('gold', 'silver')]
e = math.radians(BIG['plane'][4]); R = lambda v: round(v, 4)
win = [[x, R(-(z * math.cos(e) - 2.0 * math.sqrt(max(0, 1 - ((z - .35) / 2.75) ** 2)) * math.sin(e)))] for x, z in PW]
heads = {w: R((.72 * d['h'] - .03 + .74 * (.75 + .25 * d['h']) + .44) * math.cos(math.radians(26))) for w, d in WHO.items()}
json.dump(dict(sheets=sheets, width=width, hall=json.load(open(HERE + '/hall.json')), windows=dict(r=PR, at=win), heads=heads, cells=cells), open(out + '/air.json', 'w'), separators=(',', ':'))
print(round(sum(os.path.getsize(f) for f in glob.glob(out + '/*')) / 1e6, 2), 'MB', len(glob.glob(out + '/*')), 'dosya')
