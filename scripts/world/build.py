"""Dünya kelime havuzunu paketlerden kurar: bank/world/words.json, patterns.json, pictures.json ve pictures/*.webp.
  python scripts/world/build.py [PNG_KLASORU]
Her oyunun kelimeleri scripts/world/packs/<oyun>.json dosyasındadır (biçim: docs/WORLD_WORDS.md). PNG'si verilmeyen resim eldeki sayfadan alınır;
resim yalnız yeni ya da değişecek kelime için gerekir. Sonra sesler: scripts/voices/record.py ve pack.py (docs/SOUND.md)."""
import glob, hashlib, io, json, math, os, re, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from patterns import Grammar, USES, lines, linker, sid
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../..')); OUT = R + '/bank/world'; src = sys.argv[1] if len(sys.argv) > 1 else ''
SIZE, COLS, PER = 384, 4, 24  # sayfada en çok 24 resim: yayımlanan dosya sayısı sınırlı (800), sayfa büyürse eski telefonda bellek yetmez
TYPES, KINDS = {'noun', 'verb', 'adjective', 'adverb', 'number', 'phrase', 'other'}, {'question', 'statement', 'instruction', 'social'}
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower().replace('é', 'e').replace('ü', 'u')).strip('-'); fail = lambda m: sys.exit('HATA: ' + m)

files = sorted(glob.glob(R + '/scripts/world/packs/*.json'), key=lambda f: (not f.endswith('starter.json'), f)); topics, words, sentences, patterns = {}, {}, {}, []
for f in files:
    d = json.load(open(f, encoding='utf8')); game = d['game']
    for k, v in d['topics'].items():
        if topics.setdefault(k, v) != v: fail(f'{game}: "{k}" konusunun adı havuzda "{topics[k]}"')
    for w in d.get('words', []):
        i = w.get('id') or slug(w['en'])
        if w['topic'] not in topics or w['level'] not in (1, 2, 3) or w['type'] not in TYPES: fail(f'{game}: "{w["en"]}" konu, seviye ya da tür yanlış')
        if not re.fullmatch(r"[A-Za-zéü0-9' .,-]{1,60}", w['en']): fail(f'{game}: "{w["en"]}" yalnız İngilizce olmalı')
        if i in words:  # havuzda var: kelime tek kalır, oyunun adı eklenir
            if words[i]['en'].lower() != w['en'].lower(): fail(f'{game}: "{w["en"]}" kimliği ({i}) "{words[i]["en"]}" ile çakışıyor')
            words[i]['games'].append(game); continue
        words[i] = {'id': i, 'en': w['en'], 'type': w['type'], 'topic': w['topic'], 'level': w['level'], 'pic': w.get('pic', i), **({'alt': w['alt']} if 'alt' in w else {}), 'games': [game]}
    for s in d.get('sentences', []):
        i = sid(s['en'], s.get('reply', ''))
        if s['topic'] not in topics or s['level'] not in (1, 2, 3) or s['type'] not in KINDS or s.get('use', 'order') not in USES: fail(f'{game}: "{s["en"]}" konu, seviye, tür ya da kullanım yanlış')
        if i in sentences: sentences[i]['games'].append(game); continue
        sentences[i] = {'id': i, 'en': s['en'], 'type': s['type'], 'topic': s['topic'], 'level': s['level'], **({'reply': s['reply']} if 'reply' in s else {}), **({'use': s['use']} if 'use' in s else {}), 'games': [game]}
    patterns += [{**p, 'game': game} for p in d.get('patterns', [])]

# Etiketler, kalıplardan kurulan cümleler ve cümlelerin kelimelere bağları
grammar = Grammar(words, os.path.dirname(os.path.abspath(__file__)), fail); link = linker(grammar); made = []
for w in words.values(): w.update(grammar.describe(w['id']))
for s in sentences.values(): s['words'] = link(s['en'], s.get('reply'))
for p in patterns:
    if p['topic'] not in topics or p['level'] not in (1, 2, 3) or p['type'] not in KINDS or p['use'] not in USES: fail(f'{p["id"]} kalıbı: konu, seviye, tür ya da kullanım yanlış')
    made.append({'id': 'p-' + p['id'], **{k: p[k] for k in ('use', 'topic', 'level', 'type', 'en', 'reply', 'ask') if k in p}, 'games': [p['game']], 'lines': lines(grammar, p)})
if len({p['id'] for p in made}) < len(made): fail('aynı kimlikte iki kalıp var')

old, kept = {}, {}  # resim -> (dosya, sıra); değişmeyen sayfa yeniden yazılmaz
if os.path.exists(OUT + '/pictures.json'):
    for s in json.load(open(OUT + '/pictures.json'))['sheets'].values():
        kept[tuple(s['pictures'])] = s['file']
        for i, n in enumerate(s['pictures']): old[n] = (s['file'], i)
fresh = lambda n: bool(src) and os.path.exists(f'{src}/{n}.png')
def pic(n):
    if fresh(n):
        p = Image.open(f'{src}/{n}.png').convert('RGBA'); w, h = p.size
        if w >= 500:  # Blender çekimi: kenarda kesilen yer gölgesi yumuşakça kaybolur, cismin kendisi (alfa yüksek) aynen kalır
            a = p.getchannel('A'); m = Image.new('L', p.size, 0); d = w * .09; ImageDraw.Draw(m).rounded_rectangle((d, d * .4, w - d, h - d * .6), d, fill=255); m = m.filter(ImageFilter.GaussianBlur(w * .04))
            solid = a.point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MaxFilter(3)); a = ImageChops.lighter(ImageChops.multiply(a, m), ImageChops.multiply(a, solid)).point(lambda v: 0 if v < 6 else v); p.putalpha(a); p = Image.composite(p, Image.new('RGBA', p.size, (0, 0, 0, 0)), a.point(lambda v: 255 if v else 0))
        b = p.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox(); p = p.crop(b); k = (SIZE - 10) / max(p.size); return p.resize((max(1, round(p.width * k)), max(1, round(p.height * k))), Image.LANCZOS)
    f, i = old[n]; return Image.open(f'{OUT}/{f}').convert('RGBA').crop((i % COLS * SIZE, i // COLS * SIZE, (i % COLS + 1) * SIZE, (i // COLS + 1) * SIZE))
use = {}
for w in words.values(): use.setdefault((w['topic'], w['level']), []); w['pic'] in sum(use.values(), []) or use[(w['topic'], w['level'])].append(w['pic'])
missing = [n for l in use.values() for n in l if not fresh(n) and n not in old]
if missing: fail(f'{len(missing)} kelimenin resmi yok: ' + ', '.join(missing[:40]))
os.makedirs(OUT + '/pictures', exist_ok=True); sheets = {}
for (t, l), names in sorted(use.items(), key=lambda x: (list(topics).index(x[0][0]), x[0][1])):
    for k in range(0, len(names), PER):
        some = names[k:k + PER]; key = f'{t}-{l}-{k // PER + 1}'; rows = math.ceil(len(some) / COLS)
        if tuple(some) in kept and not any(map(fresh, some)): f = kept[tuple(some)]
        else:
            im = Image.new('RGBA', (COLS * SIZE, rows * SIZE))
            for i, n in enumerate(some): p = pic(n); im.paste(p, (i % COLS * SIZE + (SIZE - p.width) // 2, i // COLS * SIZE + (SIZE - p.height) // 2))
            b = io.BytesIO(); im.save(b, 'WEBP', quality=94, method=4, alpha_quality=100); b = b.getvalue(); f = f'pictures/{key}-{hashlib.sha256(b).hexdigest()[:10]}.webp'; open(f'{OUT}/{f}', 'wb').write(b)
        sheets[key] = {'file': f, 'rows': rows, 'pictures': some}
live = {s['file'] for s in sheets.values()}
for f in glob.glob(OUT + '/pictures/*.webp'):
    if 'pictures/' + os.path.basename(f) not in live: os.remove(f)
one = lambda l: '[\n' + ',\n'.join(json.dumps(x, ensure_ascii=False, separators=(',', ':')) for x in l) + ']'
order = lambda x: (list(topics).index(x['topic']), x['level'])
open(OUT + '/words.json', 'w', encoding='utf8').write('{"v":1,"topics":' + one([{'id': k, 'name': v} for k, v in topics.items()]) + ',\n"words":' + one(sorted(words.values(), key=order)) + ',\n"sentences":' + one(sorted(sentences.values(), key=order)) + '}\n')
rows = lambda p: json.dumps({k: v for k, v in p.items() if k != 'lines'}, ensure_ascii=False, separators=(',', ':'))[:-1] + ',"lines":' + one(p['lines']) + '}'
open(OUT + '/patterns.json', 'w', encoding='utf8').write('{"v":1,"patterns":[\n' + ',\n'.join(map(rows, made)) + ']}\n')
json.dump({'v': 1, 'size': SIZE, 'cols': COLS, 'sheets': sheets}, open(OUT + '/pictures.json', 'w'), separators=(',', ':'))
print(len(topics), 'konu,', len(words), 'kelime,', len(sentences), 'cümle,', len(made), 'kalıptan', sum(len(p['lines']) for p in made), 'cümle,', len(sheets), 'sayfa,', round(sum(os.path.getsize(f'{OUT}/{f}') for f in live) / 1e6, 1), 'MB')
