"""Hazır PNG'leri ünite sayfalarına toplar: bank/pictures/words/*.webp ve bank/pictures/words.json (kayıpsız).
  python scripts/art/words/pack.py PNG_KLASORU EMOJI_KLASORU
Aynı resmi kullanan kelimeler tek kopyayı paylaşır; resim, ilk geçtiği ünitenin sayfasında durur."""
import json, sys, os, glob, hashlib, io, math, collections
from PIL import Image, ImageDraw, ImageFilter, ImageChops
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'))
src, emoji, S, COLS = sys.argv[1], sys.argv[2], 384, 4
MAP, OUT = json.load(open(R + '/scripts/art/words/map.json')), R + '/bank/pictures/words'
old, kept = {}, {}  # PNG'si olmayan resim eldeki sayfadan aynen alınır; tek resim değiştirmek için hepsini çizmek gerekmez.
if os.path.exists(R + '/bank/pictures/words.json'):
    w = json.load(open(R + '/bank/pictures/words.json'))
    if w['size'] == S and w['cols'] == COLS:
        for s in w['sheets'].values():
            im = Image.open(f"{R}/bank/pictures/{s['file']}").convert('RGBA')
            kept[tuple(s['pictures'])] = s['file']
            for i, n in enumerate(s['pictures']): old[n] = im.crop((i % COLS * S, i // COLS * S, (i % COLS + 1) * S, (i // COLS + 1) * S))
def pic(name):
    if not name.startswith('e:') and not os.path.exists(f'{src}/{name}.png'): return old[name]
    if name.startswith('e:'):
        p = Image.open(f"{emoji}/{'-'.join(f'{ord(c):04x}' for c in name[2:])}.webp").convert('RGBA'); p = p.crop(p.getbbox()); k = (S - 40) / max(p.size); return p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS)
    p = Image.open(f'{src}/{name}.png').convert('RGBA'); a = p.getchannel('A'); w, h = p.size
    # Kenarda kesilen gölge yumuşakça kaybolur; cismin kendisi (alfa yüksek) aynen kalır.
    m = Image.new('L', p.size, 0); d = w * .09; ImageDraw.Draw(m).rounded_rectangle((d, d * .4, w - d, h - d * .6), d, fill=255); m = m.filter(ImageFilter.GaussianBlur(w * .04))
    solid = a.point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MaxFilter(3)); a = ImageChops.lighter(ImageChops.multiply(a, m), ImageChops.multiply(a, solid)).point(lambda v: 0 if v < 6 else v)
    clear = Image.new('RGBA', p.size, (0, 0, 0, 0)); p.putalpha(a); p = Image.composite(p, clear, a.point(lambda v: 255 if v else 0))
    p = p.crop(a.point(lambda v: 255 if v > 24 else 0).getbbox()); p.thumbnail((S - 6, S - 6), Image.LANCZOS); k = (S - 6) / max(p.size); return p.resize((round(p.width * k), round(p.height * k)), Image.LANCZOS) if k > 1 else p
home = collections.OrderedDict(); seen = set()
for g in range(1, 6):
    for u in json.load(open(f'{R}/bank/seed/grade-{g}.json'))['units']:
        for w in u['words']:
            n = MAP['ids'].get(w['id'], MAP['en'].get(w['en'].lower())) if 'emoji' not in w and w['type'] != 'number' else None
            if n and n not in seen: seen.add(n); home.setdefault(f"g{g}u{u['unit']}", []).append(n)
missing = [n for n in seen if not n.startswith('e:') and n not in old and not os.path.exists(f'{src}/{n}.png')]
if missing: sys.exit('Eksik resim: ' + ', '.join(sorted(missing)))
os.makedirs(OUT, exist_ok=True)
# Eldeki resimler sayfadaki yerini korur, yeniler sona eklenir: değişmeyen sayfalar yeniden yazılmaz, depo ve telefon aynı dosyayı bir daha indirmez.
rank = {n: i for i, n in enumerate(old)}
for names in home.values(): names.sort(key=lambda n: rank.get(n, len(rank)))
sheets, total = {}, 0
for key, names in home.items():
    for part in range(math.ceil(len(names) / 12)):  # sayfa başına en çok 12 resim: eski telefonlarda bellek
        some = names[part * 12:part * 12 + 12]; rows = math.ceil(len(some) / COLS); k = key + (f'-{part + 1}' if len(names) > 12 else '')
        if tuple(some) in kept and not any(os.path.exists(f'{src}/{n}.png') for n in some):
            f = kept[tuple(some)]; total += os.path.getsize(f'{R}/bank/pictures/{f}'); sheets[k] = {'file': f, 'rows': rows, 'pictures': some}; continue
        im = Image.new('RGBA', (COLS * S, rows * S))
        for i, n in enumerate(some): p = pic(n); im.paste(p, (i % COLS * S + (S - p.width) // 2, i // COLS * S + (S - p.height) // 2))
        b = io.BytesIO(); im.save(b, 'WEBP', lossless=True, quality=90, method=5); b = b.getvalue(); total += len(b)
        f = f'{k}-{hashlib.sha256(b).hexdigest()[:10]}.webp'; open(f'{OUT}/{f}', 'wb').write(b); sheets[k] = {'file': 'words/' + f, 'rows': rows, 'pictures': some}
for f in glob.glob(OUT + '/*.webp'):
    if 'words/' + os.path.basename(f) not in {s['file'] for s in sheets.values()}: os.remove(f)
json.dump({'v': 1, 'size': S, 'cols': COLS, 'sheets': sheets, 'en': MAP['en'], 'ids': MAP['ids']}, open(R + '/bank/pictures/words.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(sheets), 'sayfa,', len(seen), 'resim,', round(total / 1e6, 1), 'MB')
