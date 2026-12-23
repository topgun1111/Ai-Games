"""Kelime resimleri: bankadaki emojilerin Microsoft Fluent 3D (MIT) görselleri, ünite başına tek dosya.
  npm pack @lobehub/fluent-emoji-3d && tar xzf lobehub-fluent-emoji-3d-*.tgz
  python scripts/art/pictures.py package/assets
Çıktı: bank/pictures/<ünite>-<özet>.webp ve index.json. Seed'e emojili kelime eklenince yeniden çalıştırılır."""
import json, sys, os, glob, hashlib, io, math
from PIL import Image
src, out, S, COLS = sys.argv[1], 'bank/pictures', 192, 8
os.makedirs(out, exist_ok=True)
for f in glob.glob(out + '/*.webp'): os.remove(f)
have, units, missing = set(os.listdir(src)), {}, set()
for g in sorted(glob.glob('bank/seed/grade-*.json')):
    d = json.load(open(g))
    for u in d['units']:
        pics = []
        for w in u['words']:
            e = w.get('emoji')
            if not e or e in [p[0] for p in pics]: continue
            c = [f'{ord(x):04x}' for x in e]
            f = next((n for n in ('-'.join(c) + '.webp', '-'.join(x for x in c if x != 'fe0f') + '.webp', '-'.join(c + ['fe0f']) + '.webp') if n in have), None)
            if f: pics.append((e, f))
            else: missing.add(e)
        if not pics: continue
        im = Image.new('RGBA', (COLS * S, math.ceil(len(pics) / COLS) * S))
        for i, (e, f) in enumerate(pics):
            p = Image.open(os.path.join(src, f)).convert('RGBA'); p = p.crop(p.getbbox()); p.thumbnail((S - 6, S - 6), Image.LANCZOS)
            im.paste(p, (i % COLS * S + (S - p.width) // 2, i // COLS * S + (S - p.height) // 2))
        b = io.BytesIO(); im.save(b, 'WEBP', lossless=True, method=6); b = b.getvalue(); key = f"g{d['grade']}u{u['unit']}"
        name = f'{key}-{hashlib.sha256(b).hexdigest()[:10]}.webp'; open(f'{out}/{name}', 'wb').write(b)
        units[key] = {'file': name, 'rows': math.ceil(len(pics) / COLS), 'pictures': [e for e, _ in pics]}
json.dump({'v': 1, 'size': S, 'cols': COLS, 'units': units}, open(out + '/index.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(units), 'ünite,', sum(len(u['pictures']) for u in units.values()), 'resim; görseli olmayan:', len(missing))
