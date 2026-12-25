"""Çekimleri oyunun resimlerine çevirir: python pack.py CEKIMLER ../../../games/moving/img
Her eşya-yer çifti, boş odanın üstüne konan saydam bir yamadır: eşyanın görünen parçası, gölgesi ve yansıması. Önündeki mobilya kesmiş olduğu için
"behind" ve "under" kendiliğinden doğru görünür. Yamalar eşya başına tek sayfada durur; yerleri room.json'da."""
import glob, json, os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, binary_dilation
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); here = os.path.dirname(os.path.abspath(__file__)); D = json.load(open(here + '/../../../games/moving/spots.json'))
for f in glob.glob(out + '/*'): os.remove(f)
load = lambda f, m='RGB': np.asarray(Image.open(f).convert(m), np.float32) / 255
plate = load(src + '/plate.png'); H, W = plate.shape[:2]; reg = json.load(open(src + '/items.json')); step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def webp(im, name, q, k=1.0):
    if k != 1: im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    im.save(f'{out}/{name}.webp', 'WEBP', quality=q, method=6, alpha_quality=92, exact=False)
def clean(im):
    """Saydam kenar ve gölge kalıntısı temizlenir; ölçek aynı kalsın diye kırpılmaz."""
    a = np.asarray(im).copy(); a[a[..., 3] < 4] = 0; return Image.fromarray(a)
out_ = {'w': W, 'h': H, 'items': {}, 'sprites': {}}; worst = []
for item in D['items']['all']:
    got = []
    for f in sorted(glob.glob(f'{src}/items/{item}.*.png')):
        k = os.path.basename(f)[len(item) + 1:-4]; x0, x1, y0, y1 = reg[f'{item}.{k}']; A = load(f); M = load(f'{src}/mask/{item}.{k}.png', 'RGBA')[..., 3]; h, w = A.shape[:2]; top = H - y1; P = plate[top:top + h, x0:x0 + w]
        d = A - P; need = np.where(d > 0, d / np.maximum(1 - P, .02), -d / np.maximum(P, .02)).max(2); s = np.abs(gaussian_filter(d, (1.6, 1.6, 0))).max(2)
        e = np.minimum(np.minimum(np.arange(w), np.arange(w)[::-1])[None, :], np.minimum(np.arange(h), np.arange(h)[::-1])[:, None]); a = need * step(.012, .034, s) * step(0, 12, e); solid = gaussian_filter(M, .4) if False else M; a = np.clip(np.maximum(a, solid), 0, 1)
        a[a < .012] = 0; C = np.where(a[..., None] > 0, (A - (1 - a[..., None]) * P) / np.maximum(a[..., None], .012), 0).clip(0, 1); im = np.dstack([C, a]); err = np.abs(C * a[..., None] + (1 - a[..., None]) * P - A).mean() * 255; worst.append((round(float(err), 2), item, k))
        ys, xs = np.nonzero(a > .02); b = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); my, mx = np.nonzero(M > .5); assert len(mx) > 60, (item, k, 'görünmüyor', len(mx))
        got.append(dict(id=k, im=Image.fromarray((im[b[1]:b[3], b[0]:b[2]] * 255).round().astype('uint8')), px=int(x0 + b[0]), py=int(top + b[1]), ax=round(float(x0 + mx.mean())), ay=round(float(top + my.mean())), box=[int(x0 + mx.min()), int(top + my.min()), int(x0 + mx.max()), int(top + my.max())], seen=len(mx)))
    # raf raf yerleştirme; araya 2 piksel boşluk
    got.sort(key=lambda g: -g['im'].height); SW = 2048; x = y = row = 0
    for g in got:
        w, h = g['im'].size
        if x + w > SW: x = 0; y += row + 4; row = 0
        g['x'], g['y'] = x, y; x += (w + 5) // 4 * 4; row = max(row, (h + 3) // 4 * 4)
    S = Image.new('RGBA', (max(g['x'] + g['im'].width for g in got) + 3 & ~3, y + row)); [S.paste(g['im'], (g['x'], g['y'])) for g in got]; webp(S, 'at_' + item, 88); webp(S, 'at_' + item + '-low', 80, .5)
    out_['items'][item] = {g['id']: [g['x'], g['y'], *g['im'].size, g['px'], g['py'], g['ax'], g['ay'], *g['box']] for g in got}
    least = min(got, key=lambda g: g['seen']); print(item, len(got), S.size, 'en az görünen', least['id'], least['seen'])
print('en büyük fark', sorted(worst)[-4:])
webp(Image.open(src + '/plate.png').convert('RGB'), 'plate', 90); webp(Image.open(src + '/plate.png').convert('RGB'), 'plate-low', 82, .5); webp(Image.open(src + '/yard.png').convert('RGB'), 'yard', 84); webp(Image.open(src + '/yard.png').convert('RGB'), 'yard-low', 78, .6)
from render import SPR
for name, (_, px, w, h, cz) in SPR.items():
    im = clean(Image.open(f'{src}/s/{name}.png').convert('RGBA')); b = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    if name.startswith('item_') or name.startswith('host') or name in ('fam_l', 'fam_r', 'box'):  # kenarda kesilen gölge yumuşar
        a = np.asarray(im).astype(np.float32); hh, ww = a.shape[:2]; e = np.minimum(np.arange(ww), np.arange(ww)[::-1])[None, :]; low = a[..., 3] < 200; f = np.where(low, step(0, ww * .1, np.broadcast_to(e, (hh, ww))), 1); a[..., 3] *= f; im = Image.fromarray(a.round().astype('uint8'))
    if name == 'logo': im = im.crop(b)
    if name == 'host_idle':  # kartın yüzü: baş ve omuz
        u = im.width / w; c = im.width / 2; y0 = b[1] - .06 * u; webp(im.crop((round(c - .82 * u), round(y0), round(c + .82 * u), round(y0 + 1.64 * u))).resize((240, 240), Image.LANCZOS), 'face', 90)
    webp(im, name, 90); out_['sprites'][name] = [im.width, im.height, w, cz]
json.dump(out_, open(out + '/room.json', 'w'), separators=(',', ':')); print(round(sum(os.path.getsize(f) for f in glob.glob(out + '/*')) / 1e6, 2), 'MB', len(glob.glob(out + '/*')), 'dosya')
