"""Çekimleri oyunun resimlerine çevirir: python pack.py CEKIMLER ../../../games/echo/img   Kelime resimleri havuzdan (bank/world) tek sayfaya toplanır."""
import sys, json, os, re
from PIL import Image, ImageEnhance
src, out = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__)); bank = here + '/../../../bank/world/'
for n in ('room1', 'room2', 'room3', 'exit'):
    for t in ('', '-tall'):
        if os.path.exists(f'{src}/{n}{t}.png'): Image.open(f'{src}/{n}{t}.png').convert('RGB').save(f'{out}/{n}{t}.webp', quality=84, method=6); a = Image.open(f'{src}/{n}{t}.png').convert('RGB'); k = (640 if t else 1024) / a.width; a.resize((round(a.width * k), round(a.height * k)), 1).save(f'{out}/{n}{t}-low.webp', quality=78, method=6)
for f in os.listdir(src):
    m = re.match(r'(fly|talk|back|joy|dizzy|logo|gem)\d?\.png$', f)
    if m: a = Image.open(f'{src}/{f}').convert('RGBA'); (a.resize((96, 96), 1) if m[1] == 'gem' else a).save(f'{out}/{f[:-4]}.webp', quality=88, method=6)
a = Image.open(f'{src}/gem.png').convert('RGBA').resize((96, 96), 1); r, g, b, k = a.split(); Image.merge('RGBA', (*[ImageEnhance.Brightness(a.convert('L')).enhance(v) for v in (1.18, 1.24, 1.36)], k)).save(f'{out}/gem2.webp', quality=88)
words = list(dict.fromkeys(w for l in re.findall(r"list\('([^']+)'\)", open(here + '/../../../games/echo/rules.ts').read()) for w in re.split('[ /]', l))); pool = {}
for w in json.load(open(bank + 'words.json'))['words']: pool.setdefault(w['en'], w)
W = {w: pool[w]['pic'] for w in words}
P = json.load(open(bank + 'pictures.json')); at = {p: (s['file'], i) for s in P['sheets'].values() for i, p in enumerate(s['pictures'])}; sheet = Image.new('RGBA', (8 * 256, -(-len(words) // 8) * 256)); z = P['size']
for i, w in enumerate(words): f, j = at[W[w]]; x, y = j % P['cols'] * z, j // P['cols'] * z; sheet.paste(Image.open(bank + f).convert('RGBA').crop((x, y, x + z, y + z)).resize((256, 256), 1), (i % 8 * 256, i // 8 * 256))
sheet.save(f'{out}/pairs.webp', quality=88, method=6); json.dump(json.load(open(f'{src}/meta.json')), open(f'{out}/meta.json', 'w'))
for w in words: print(w, pool[w]['id'], pool[w]['type'], end='; ')
