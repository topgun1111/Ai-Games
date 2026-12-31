"""python pack.py COCUKLAR TEPE ../../../games/crazy-weather/img : çekimleri oyunun resimlerine çevirir.
can, elif, all: katman sayfaları; items: askıdaki ürünler (4 sütun); art.json: parça -> [x, y, g, y, birim başına piksel, sıfır noktası x, y] (sıfır: ayak tabanı ya da omuz), items: ad -> göz numarası."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kids import S
src, hill, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); KIDS = ('can', 'elif'); q = dict(quality=90, method=6, exact=True, alpha_quality=95)
def bleed(im): a = np.asarray(im).copy(); e = a[..., 3] < 5; i = distance_transform_edt(e, return_distances=False, return_indices=True); a[..., :3] = a[i[0], i[1], :3]; a[a[..., 3] < 3, 3] = 0; return Image.fromarray(a)
def cut(p, u, x0, z1): im = Image.open(p).convert('RGBA'); b = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); return bleed(im.crop(b)), u, -x0 * u - b[0], z1 * u - b[1]
sheets, items = {}, {}
for sh in (*KIDS, 'all'):
    K = []
    for n, (_, u, x0, x1, z0, z1) in S.items():
        k = n.rsplit('_', 1)[-1]; own = k if k in KIDS else 'all'
        if n.startswith('item-') or own != sh: continue
        K.append((n[:-len(k) - 1] if own != 'all' else n, *cut(f'{src}/{n}.png', u, x0, z1)))
    if sh == 'all':
        for n, u, x0, z1 in (('cock', 560 / 3.85, -1.9, 2.95), ('pole', 260 / 1.9, -.95, .1), ('ice', 700 / 3.7, -1.85, 5.5)): K.append((n, *cut(f'{hill}/{n}.png', u, x0, z1)))
    K.sort(key=lambda k: -k[1].height); W = 2000; x = y = row = 0; M, P = {}, []
    for n, im, u, ox, oy in K:
        if x + im.width > W: x = 0; y += row + 4; row = 0
        M[n] = [x, y, im.width, im.height, round(u, 3), round(ox, 1), round(oy, 1)]; P.append((im, x, y)); x += im.width + 4; row = max(row, im.height)
    I = Image.new('RGBA', (W, y + row)); [I.paste(im, (a, b)) for im, a, b in P]; I.save(f'{out}/{sh}.webp', **q); sheets[sh] = M; print(sh, I.size)
L = [n for n in S if n.startswith('item-')]; CW, CH, NC = 400, 400, 7; I = Image.new('RGBA', (CW * NC, CH * -(-len(L) // NC)))
for i, n in enumerate(L):
    im = Image.open(f'{src}/{n}.png').convert('RGBA'); im = im.crop(im.getbbox()); k = min((CW - 8) / im.width, (CH - 4) / im.height, 1.05); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); I.paste(im, (i % NC * CW + (CW - im.width) // 2, i // NC * CH + 2)); items[n[5:]] = i
bleed(I).save(f'{out}/items.webp', **{**q, 'quality': 86}); rooms = {}
SKY = dict(autumn=((84, 158, 230), (252, 230, 196)), snow=((138, 168, 208), (226, 236, 248)), school=((70, 150, 238), (214, 238, 252)), rain=((92, 108, 134), (176, 190, 208)), windy=((112, 146, 186), (226, 226, 214)), beach=((44, 142, 236), (196, 236, 250)), party=((86, 164, 244), (255, 226, 216)), night=((18, 24, 70), (74, 70, 132)))
TH = []
for v in ('wide', 'tall'):
    cock = {}
    for k, (top, bot) in SKY.items():
        p = f'{hill}/{k}-{v}.png'; js = f'{hill}/{k}-{v}.json'; J = json.load(open(js if os.path.exists(js) else f'{hill}/hill-{v}.json')); W0 = 2400 if v == 'wide' else 1200; im = Image.open(p).convert('RGBA'); cock[k] = [round(c * W0 / J['w']) for c in J['cock']]
        if im.width != W0: im = im.resize((W0, round(im.height * W0 / im.width)), Image.LANCZOS)
        w, h = im.size; t = np.clip(np.linspace(0, 1, h) / (.4 if v == 'wide' else .3), 0, 1)[:, None]
        sky = np.repeat((np.array([top]) * (1 - t) + np.array([bot]) * t)[:, None], w, 1) + np.random.default_rng(1).uniform(-.5, .5, (h, w, 1)); bg = Image.fromarray(sky.clip(0, 255).round().astype('u1')); bg.paste(im, (0, 0), im); bg.save(f'{out}/{k}-{v}.webp', quality=86, method=6)
        if v == 'wide' and k in ('school', 'rain', 'windy', 'snow', 'beach', 'party'): TH.append((('school', 'rain', 'windy', 'snow', 'beach', 'party').index(k), bg.crop((700, 120, 2400, 1220)).resize((204, 132), Image.LANCZOS)))
    rooms[v] = dict(w=w, h=h, feet=[round(c * W0 / J['w']) for c in J['feet']], u=round(J['u'] * W0 / J['w'], 2), cock=cock)
I = Image.new('RGB', (204 * 6, 132)); [I.paste(m, (i * 204, 0)) for i, m in TH]; I.save(f'{out}/thumbs.webp', quality=84, method=6)
im = Image.open(f'{hill}/logo.png').convert('RGBA'); im = im.crop(im.getbbox()); im.resize((1100, round(im.height * 1100 / im.width)), Image.LANCZOS).save(f'{out}/logo.webp', quality=90, method=6)
json.dump(dict(sheets=sheets, items=items, cols=NC, rows=-(-len(L) // NC), rooms=rooms), open(f'{out}/art.json', 'w'), separators=(',', ':')); print({f: os.path.getsize(f'{out}/{f}') // 1000 for f in os.listdir(out)})
