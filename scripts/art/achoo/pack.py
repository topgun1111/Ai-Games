"""Çekimleri oyunun resimlerine çevirir: python pack.py PARCALAR ATOLYE ../../../games/achoo/img
Her çocuğun parçaları tek sayfadadır (max, lily, sam, zoe), ortak parçalar "all" sayfasında. art.json: parça -> [x, y, g, y, birim başına piksel, takılma noktası x, y]"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt
os.environ.setdefault('TITAN', '-'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from toys import S, KIDS
src, shop, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True)
def bleed(im):
    a = np.asarray(im).copy(); e = a[..., 3] < 5; i = distance_transform_edt(e, return_distances=False, return_indices=True); a[..., :3] = a[i[0], i[1], :3]; a[a[..., 3] < 3, 3] = 0; return Image.fromarray(a)
def cut(n):
    _, u, x0, x1, z0, z1 = S[n]; im = Image.open(f'{src}/{n}.png').convert('RGBA'); b = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); return bleed(im.crop(b)), u, -x0 * u - b[0], z1 * u - b[1]
A = {}
for sheet in [*KIDS, 'all']:
    K = []
    for n in S:
        k = n.split('_')[1] if '_' in n else ''; 
        if n == 'logo' or (k in KIDS and k != sheet) or (k not in KIDS and sheet != 'all'): continue
        im, u, ox, oy = cut(n); K.append((n.replace('_' + sheet, ''), im, u, ox, oy))
    K.sort(key=lambda k: -k[1].height); W = 1200 if sheet != 'all' else 760; x = y = row = 0; M = {}; P = []
    for n, im, u, ox, oy in K:
        if x + im.width > W: x = 0; y += row + 4; row = 0
        M[n] = [x, y, im.width, im.height, u, round(ox, 1), round(oy, 1)]; P.append((im, x, y)); x += im.width + 4; row = max(row, im.height)
    I = Image.new('RGBA', (W, y + row)); [I.paste(im, (a, b)) for im, a, b in P]; I.save(f'{out}/{sheet}.webp', 'WEBP', quality=90, method=6, exact=True, alpha_quality=95); A[sheet] = M; print(sheet, I.size)
logo = cut('logo')[0]; logo.resize((1100, round(logo.height * 1100 / logo.width)), Image.LANCZOS).save(f'{out}/logo.webp', 'WEBP', quality=90, method=6)
R = {}
for v in ('wide', 'tall'): Image.open(f'{shop}/{v}.png').convert('RGB').save(f'{out}/{v}.webp', 'WEBP', quality=86, method=6); R[v] = json.load(open(f'{shop}/{v}.json'))
json.dump(dict(sheets=A, rooms=R), open(f'{out}/art.json', 'w'), separators=(',', ':')); print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1000, 'KB')
