"""Çekimleri oyunun okuduğu dosyalara çevirir:  python pack.py SAHNELER MODELLER SERIF RESIMLER ../../../games/cowboy/art   (depo kökünde: node scripts/art/cowboy/env.mjs SAHNELER games/cowboy/art)"""
import glob, io, json, math, os, sys
import cv2, numpy as np, OpenEXR
from PIL import Image
SC, MO, HO, WP, OUT = sys.argv[1:6]; os.makedirs(OUT, exist_ok=True); info = {}
def save(im, name, q=92, lossless=False): im.save(f'{OUT}/{name}.webp', 'WEBP', quality=q, method=6, lossless=lossless, **({} if im.mode == 'RGB' or lossless else {'alpha_quality': 100}))
def exr(f):
    return {f'{p.name()}/{k}': v.pixels for p in OpenEXR.File(f).parts for k, v in p.channels.items()}
# ---- mekânlar: uzaklığa göre hava, hafif parlama ve renk ayarı
LOOK = {'town': dict(haze=(255, 206, 150), sky=560, near=16, far=240, k=.34, sat=1.17, con=1.06, bloom=.16, warm=(1.03, 1., .95)), 'canyon': dict(haze=(196, 222, 238), sky=560, near=24, far=700, k=.38, sat=1.10, con=1.07, bloom=.10, warm=(1.01, 1., .99)), 'ranch': dict(haze=(88, 74, 128), sky=468, near=20, far=500, k=.34, sat=1.10, con=1.05, bloom=.34, warm=(1.02, 1., 1.0))}
covers = {}
for n, l in LOOK.items():
    f = f'{SC}/{n}.png'
    if not os.path.exists(f): f2 = f.replace('/big/', '/s/'); print('taslak:', f2); f = f2
    im = cv2.imread(f, cv2.IMREAD_UNCHANGED)[..., :3][..., ::-1]; im = im.astype('f4') / (65535 if im.dtype == np.uint16 else 255); h, w = im.shape[:2]
    z = exr(f.replace('.png', '_z.exr')); z = next(iter(z.values())); z = (z[..., 0] if z.ndim == 3 else z) * 1000.; sky = (z <= .01) | (z > l['sky']);  # bulut ve ay da gökyüzüdür
    z = np.where(sky, 1e5, z)
    a = np.clip((np.log(z) - math.log(l['near'])) / (math.log(l['far']) - math.log(l['near'])), 0, 1) ** 1.3 * l['k'] * ~sky; a = a[..., None]; im = im * (1 - a) + np.array(l['haze'], 'f4') / 255 * a
    soft = cv2.GaussianBlur(im, (0, 0), w / 1500); far = np.where(sky, 0, np.clip((z - 30) / 160, 0, 1))[..., None] * .8; im = im * (1 - far) + soft * far  # uzaklık hafif yumuşak: hedefler öne çıkar
    s_ = cv2.resize(im, (w // 4, h // 4), interpolation=cv2.INTER_AREA); hot = np.clip((s_.max(2, keepdims=True) - .72) / .28, 0, 1) * s_; gl = sum(cv2.GaussianBlur(hot, (0, 0), w / d) for d in (260, 90, 34)); im = 1 - (1 - np.clip(im, 0, 1)) * (1 - np.clip(cv2.resize(gl, (w, h)) * l['bloom'], 0, 1))
    g = im @ np.array([.3, .59, .11], 'f4'); im = g[..., None] + (im - g[..., None]) * l['sat']; im = np.clip(im * np.array(l['warm'], 'f4'), 0, 1); im = np.clip(im + (im - .5) * (l['con'] - 1) * 4 * im * (1 - im) * 1.2, 0, 1)
    rgb = (im * 255 + .5).astype('u1'); al = cv2.imread(f.replace('.png', '_cover.png'), cv2.IMREAD_UNCHANGED)[..., 3]; rows = np.where(al.max(1) > 8)[0]; y0, y1 = max(0, rows[0] - 4) // 4 * 4, min(h, (rows[-1] + 8) // 4 * 4)
    covers[n] = [round(float(1 - y1 / h), 6), round(float(1 - y0 / h), 6)]; cv = np.dstack([rgb, al])[y0:y1]; cv[..., :3][cv2.dilate(cv[..., 3], np.ones((9, 9))) == 0] = 90
    for suf, k in (('', 1), ('_s', 2)):
        A, B = Image.fromarray(rgb), Image.fromarray(cv, 'RGBA')
        if k > 1: A = A.resize((w // k, h // k), Image.LANCZOS); B = B.resize((w // k, max(1, B.height // k)), Image.LANCZOS)
        save(A, n + suf, 93 if k == 1 else 88); save(B, f'{n}_cover{suf}', 93 if k == 1 else 88)
info['covers'] = covers
# ---- modeller
blob, head = b'', {}
for f in sorted(glob.glob(f'{MO}/*.npz')):
    parts = {}
    for m, a in np.load(f).items():
        p = np.round(a[:, :3], 5); n = np.clip(np.round(a[:, 3:6] * 127), -127, 127); ao = np.clip(np.round(a[:, 8:9] * 255), 0, 255)
        key = np.concatenate([p, np.round(n / 6), np.round(ao / 6)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); tri = inv.reshape(-1, 3); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
        v = np.zeros(len(first), [('p', '<f4', 3), ('n', 'i1', 3), ('a', 'u1')]); v['p'], v['n'], v['a'] = p[first], n[first], ao[first, 0]; o = len(blob); blob += v.tobytes(); i = len(blob); blob += tri.astype('<u4').tobytes(); parts[m] = {'v': [o, len(first)], 'i': [i, tri.size]}
    head[os.path.basename(f)[:-4]] = parts
hd = json.dumps(head, separators=(',', ':')).encode(); hd += b' ' * (-(len(hd) + 4) % 4); open(OUT + '/models.bin', 'wb').write(np.uint32(len(hd)).tobytes() + hd + blob); print('models.bin', len(blob) // 1024, 'KB')
# ---- hedef yüzü: ışıksız renk ve yüzey yönü
if os.path.exists(f'{MO}/face.exr'):
    c = exr(f'{MO}/face.exr'); find = lambda s: next(v for k, v in c.items() if s in k.lower()); col = find('diffuse col' if any('diffuse col' in k.lower() for k in c) else 'diffcol'); nr = np.stack([find(f'normal.{k}') for k in 'xyz'], -1); col = np.clip(col[..., :3], 0, 1); s = np.where(col < .0031308, col * 12.92, 1.055 * np.power(np.maximum(col, 1e-6), 1 / 2.4) - .055)
    save(Image.fromarray((s * 255 + .5).astype('u1')), 'face', 94); t = np.stack([nr[..., 0] * .35, nr[..., 2] * .35, -nr[..., 1]], -1); t /= np.linalg.norm(t, axis=-1, keepdims=True) + 1e-6; save(Image.fromarray(((t * .5 + .5) * 255 + .5).astype('u1')), 'face_n', 94)
for n in ('wood', 'leather_n', 'rope'): save(Image.open(f'{MO}/{n}.png').convert('RGB'), n, 92)
for n in ('puff', 'flash', 'glow', 'star', 'hole', 'chips'): save(Image.open(f'{MO}/{n}.png'), n, 92)
for n, w in (('board', 1400), ('logo', 1300)):
    if os.path.exists(f'{MO}/{n}.png'): p = Image.open(f'{MO}/{n}.png').convert('RGBA'); p = p.crop(p.getchannel('A').point(lambda v: 255 if v > 12 else 0).getbbox()); save(p.resize((w, round(p.height * w / p.width)), Image.LANCZOS), n, 93)
for f in glob.glob(f'{HO}/host_*.png'): save(Image.open(f).convert('RGBA').resize((860, 860), Image.LANCZOS), os.path.basename(f)[:-4], 93)
# ---- sayılacak şeyler (sıra: rules.ts THINGS) ve rozet
T = 'horseshoe cowboy-hat barrel cactus sheriff-badge lantern gold-coin guitar cowboy-boots wagon-wheel bandana hay-bale'.split(); S = 192; info.update(cols=4, rows=3)
from importlib import util
def clean(n):
    p = Image.open(f'{WP}/{n}.png').convert('RGBA'); a = p.getchannel('A').point(lambda v: 0 if v < 210 else v)  # yer gölgesi burada istenmez
    p.putalpha(a); return p.crop(a.getbbox())
if all(os.path.exists(f'{WP}/{n}.png') for n in T):
    sh = Image.new('RGBA', (4 * S, 3 * S))
    for i, n in enumerate(T): p = clean(n); p.thumbnail((S - 12, S - 12), Image.LANCZOS); sh.paste(p, (i % 4 * S + (S - p.width) // 2, i // 4 * S + (S - p.height) // 2))
    save(sh, 'things', 94); p = clean('sheriff-badge'); p.thumbnail((420, 420), Image.LANCZOS); save(p, 'badge', 94)
json.dump(info, open(OUT + '/info.json', 'w')); print(info, sum(os.path.getsize(f) for f in glob.glob(OUT + '/*')) // 1024, 'KB')
