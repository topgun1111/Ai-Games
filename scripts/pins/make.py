#!/usr/bin/env python3
"""Pinterest pinlerini çizer (1000x1500 JPEG) ve RSS'in okuduğu listeyi yazar: pins/pins.json (AG-101).

Kullanım: python3 scripts/pins/make.py            yalnız eksik pinleri çizer
          python3 scripts/pins/make.py 4-4 snake  bu ünitenin ya da oyunun pinlerini yeniden çizer
Gerekir: pip install playwright pillow; Chrome (CHROME ile yolu verilebilir).

Kaynaklar: print/print.json ve sayfa resimleri, games/<oyun>/preview*.webp, scripts/pins/texts.json.
Yeni ünite, oyun ve dünya kâğıdı kendiliğinden pin alır (AG-107); texts.json yalnız daha iyi kapak ve yazı seçmek içindir
("crop": 1280x720 önizlemede gösterilecek parçanın solu ve genişliği). Hepsi bir komut: npm run pins
Oyundan sahneler (AG-102): scripts/pins/scenes.json; önce shoot.mjs resimleri çeker. Sahneden iki resim çıkar: pin ve konu sayfası için geniş .webp.
Pinterest yayınlanmış pini değiştirmez: resimlere, akışa girmeden önce tek tek bakılır. Bkz. docs/PINTEREST.md
"""
import html, json, os, re, sys
from datetime import datetime, timedelta, timezone
from io import BytesIO
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'pins'
SHOTS = ROOT / 'scripts/pins/shots'
REDO = set(sys.argv[1:])
URL = ROOT.as_uri() + '/'
read = lambda p: json.loads((ROOT / p).read_text('utf8'))
esc = lambda s: html.escape(s, quote=False)
FONTS = ''.join(f"@font-face{{font-family:{f};font-weight:{w};src:url({URL}{p}-{s}-{w}-normal.woff2);unicode-range:{r}}}"
                for f, w, p in [('G', 800, 'home/fonts/grandstander'), ('N', 700, 'bank/fonts/andika')]
                for s, r in [('latin-ext', 'U+0100-02BA,U+1E00-1EFF'), ('latin', 'U+0000-00FF,U+0131,U+2000-206F')])
CSS = FONTS + '''*{box-sizing:border-box;margin:0}body{width:1000px;height:1500px;position:relative;overflow:hidden;color:#14213d;font-family:N;font-weight:700}
h1{font:800 104px/1 G;position:absolute;left:60px;top:64px;width:880px}
p{position:absolute;left:60px;width:880px;font-size:38px;line-height:1.3}
img{position:absolute;display:block}.s{box-shadow:0 10px 34px rgba(20,33,61,.28);background:#fff}
.crop{position:absolute;overflow:hidden;background:#fff;border-radius:18px}
.game{position:absolute;left:60px;right:60px;bottom:126px;display:flex;flex-direction:column;justify-content:center;gap:26px;padding-top:12px}
.game>*{position:static;width:auto}.game p{font-size:46px;text-wrap:balance}.game .free{color:#1a55ab;font-size:38px}
footer{position:absolute;left:0;right:0;bottom:0;height:126px;background:#14213d;color:#fff;display:flex;align-items:center;justify-content:space-between;padding:8px 60px 0;font:800 50px/1 G}
footer span{font:700 32px N;color:#ffd166}'''
YELLOW, GREEN = '#ffd166', '#a5e0a0'
SHEETS = ['#a5e0a0', '#9bd0f5', '#ffc2b0', '#d8c8f6', '#ffd166']
FREE = '<footer>playtownenglish.com<span>Ücretsiz PDF</span></footer>'


def unit_pins(key, sets, text):
    """Bir ünitenin pinleri: her türün kapağı, sonra her sayfası."""
    g, u = key.split('-')
    unit = next(x for x in read(f'bank/seed/grade-{g}.json')['units'] if x['unit'] == int(u))
    name, count = unit['name'], len(unit['words'])
    words = lambda i: text['words'][f'kelime-kartlari-arkali-{i + 1}'] if 'words' in text else ', '.join(w['en'] for w in unit['words'][i // 2 * 9:i // 2 * 9 + 9])
    long = len(name) > 18 # uzun ünite adı kendi satırında küçülür
    where, folder = f'{g}. sınıf İngilizce, {u}. ünite', f'{URL}print/g{g}u{u}/'
    board, pins = f'{g}-sinif', []
    def add(slug, title, about, link, colour, body):
        pins.append(dict(id=f'{key}/{slug}', board=board, file=f'g{g}u{u}/{g}-sinif-ingilizce-{slug_of(name)}-{slug}-pin.jpg',
                         title=title, text=about, link=f'turkiye/{g}-sinif/{u}-unite/{link}', html=(colour, body + FREE)))
    for kind, what in [('kartlar', 'Kelime Kartları'), ('calisma-kagidi', 'Çalışma Kâğıtları')]:
        if kind not in sets:
            continue
        files, lead, covers = sets[kind]['files'], text[kind]['lead'], text[kind]['cover']
        sheet = lambda n: folder + files[0]['pages'][n - 1]['picture']
        head = (f'<h1 class="fit" style="font-size:72px;white-space:nowrap;top:62px">{esc(name)}</h1><h1 class="fit" style="font-size:110px;white-space:nowrap;top:156px">{what}</h1>' if long or len(name) > 15 else f'<h1 style="font-size:{104 if kind == "kartlar" else 96}px">{esc(name)}<br>{what}</h1>') + f'<p style="top:292px;white-space:nowrap">{where}. {esc(lead)}</p>'
        add(f'{kind}-kapak', f'{name} {what} | {g}. Sınıf İngilizce {u}. Ünite (Ücretsiz PDF)', sets[kind]['about'], f'{kind}/',
            YELLOW if kind == 'kartlar' else GREEN,
            head + (f'<div class="crop s" style="left:60px;top:372px;width:880px;height:968px"><img src="{sheet(covers[0])}" style="width:960px;left:-40px;top:-34px"></div>' if kind == 'kartlar'
                    else f'<img class="s" src="{sheet(covers[0])}" style="width:500px;left:60px;top:400px"><img class="s" src="{sheet(covers[1])}" style="width:560px;left:380px;top:540px">'))
        # Kartların iki yüzü bir pinde: ön sayfa önde, Türkçe arkası arkasında.
        both = next((f for f in files if f['file'].endswith('-arkali')), None) if kind == 'kartlar' else None
        if both:
            for i in range(0, len(both['pages']), 2):
                front, back = both['pages'][i:i + 2]
                if 'words' not in text and count - i // 2 * 9 < 5: # neredeyse boş yaprak pin olmaz
                    continue
                anchor, n, of = f"{both['file']}-{i + 1}", i // 2 + 1, len(both['pages']) // 2
                add(f'kelime-kartlari-{n}', f'{name} Kelime Kartları {n}/{of} | {g}. Sınıf İngilizce {u}. Ünite',
                    f"Önü resimli İngilizce, arkası Türkçe kelime kartları: {words(i)}. {g}. sınıf İngilizce {u}. ünite {name}, ücretsiz PDF.",
                    f'{kind}/?pin={anchor}#{anchor}', SHEETS[(n - 2) % 5],
                    (f'<h1 class="fit" style="font-size:64px;white-space:nowrap;top:64px">{esc(name)}</h1><h1 style="font-size:88px;top:148px">Kelime Kartları {n}</h1>' if long else f'<h1 style="font-size:88px;top:60px">{esc(name)}<br>Kelime Kartları {n}</h1>') + f'<p style="top:254px">{where}. Arkası Türkçe</p>'
                    f'<img class="s" src="{folder}{back["picture"]}" style="width:640px;left:324px;top:330px"><img class="s" src="{folder}{front["picture"]}" style="width:640px;left:36px;top:446px">')
            talk = next((f for f in files if f['file'] == 'cumle-kartlari'), None)
            if talk:
                one, two = talk['pages'][0], talk['pages'][1]
                add('cumle-kartlari-1', f'{name} Cümle Kartları | {g}. Sınıf İngilizce {u}. Ünite (Ücretsiz PDF)',
                    f"Soru ve cevap kartları: kesin, karıştırın, eşini bulsunlar. {talk['text']}. {where} {name}, ücretsiz PDF.", f'{kind}/?pin=cumle-kartlari-1#cumle-kartlari-1', '#9bd0f5',
                    (f'<h1 class="fit" style="font-size:64px;white-space:nowrap;top:64px">{esc(name)}</h1><h1 style="font-size:88px;top:148px">Cümle Kartları</h1>' if long else f'<h1 style="font-size:88px;top:60px">{esc(name)}<br>Cümle Kartları</h1>') + f'<p style="top:254px">{where}. Soru ve cevap</p>'
                    f'<img class="s" src="{folder}{two["picture"]}" style="width:640px;left:324px;top:330px"><img class="s" src="{folder}{one["picture"]}" style="width:640px;left:36px;top:446px">')
            continue
        f = files[0]
        for i, p in enumerate(f['pages'], 1):
            if 'words' not in text and not p['title'][0].isdigit(): # öğretmen sayfası ve cevap anahtarı pin olmaz
                continue
            title, about = p['title'].split('. ', 1)[-1], re.sub(r' \(\d+ dk\)$', '', p['text'])
            full = f'{title} | {name} Çalışma Kâğıdı, {g}. Sınıf İngilizce {u}. Ünite'
            add(f"{f['file']}-{i}", full if len(full) <= 100 else full.replace(' Çalışma Kâğıdı', ''), # Pinterest sınırı 100 harf
                f"{about}. {g}. sınıf İngilizce {u}. ünite {name} çalışma kâğıdı, ücretsiz PDF. Yazdırıp derste kullanın; cevap anahtarı içinde.",
                f"{kind}/?pin={f['file']}-{i}#{f['file']}-{i}", SHEETS[(i - 1) % 5],
                f'<h1 class="fit" style="font-size:84px;top:58px;white-space:nowrap">{esc(title)}</h1><p style="top:158px;font-size:36px">{esc(about)}<br>{where}{"" if long else ": " + esc(name)}</p>'
                f'<img class="s" src="{folder}{p["picture"]}" style="width:752px;left:124px;top:276px">')
    return pins


def sheet_pins(slug, d):
    """Dünya için kâğıtlar (print/world.json): her PDF'in her sayfası bir pin, İngilizce. Akış: /rss/worksheets/"""
    name = next(t['name'] for t in read('home/search.json')['topics'] if t['slug'] == slug)
    pins = []
    for f in d['files']:
        for i, p in enumerate(f['pages'], 1):
            anchor = f"{f['file']}-{i}"
            title = p['title'] if not p['title'].startswith('Page ') else f"{f['title']} {i}"
            pins.append(dict(id=f'worksheets/{anchor}', board='worksheets', file=f'worksheets/{slug}/{anchor}-pin.jpg',
                title=f'{name}: {title} | Free English Worksheets (PDF)'[:100], text=f"{title}: {p['text']}. {d['about']}"[:500],
                link=f'worksheets/{slug}/?pin={anchor}#{anchor}', html=(SHEETS[(i - 1) % 5],
                f'<h1 class="fit" style="font-size:88px;top:58px;white-space:nowrap">{esc(name)}</h1><p style="top:164px">{esc(title)}<br>{esc(p["text"])}. Level {d["level"]}</p>'
                f'<img class="s" src="{URL}print/world/{slug}/{p["picture"]}" style="width:752px;left:124px;top:288px">'
                '<footer>playtownenglish.com<span>Free PDF</span></footer>')))
    return pins


def mixed(units):
    """Bir panonun üniteleri: önce kapaklar, sonra bir etkinlik, bir kart; her adımda bütün üniteler sırayla."""
    rows = []
    for pins in units:
        part = lambda *k: [p for p in pins if p['id'].split('/')[1].rsplit('-', 1)[0] in k]
        covers, rest = [p for p in pins if p['id'].endswith('-kapak')][::-1], []
        work, cards = part('calisma-kagidi'), part('cumle-kartlari') + part('kelime-kartlari')
        work = [p for p in work if not p['id'].endswith('-kapak')]
        while work or cards:
            rest += work[:1] + cards[:1]
            work, cards = work[1:], cards[1:]
        rows.append(covers + rest)
        assert len(rows[-1]) == len(pins)
    return [row[i] for i in range(max(map(len, rows))) for row in rows if i < len(row)]


def slug_of(name):
    return '-'.join(name.lower().replace('&', 'and').split())


def game_pin(name, text):
    meta, guide = read(f'games/{name}/game.json'), read('home/games.json')[name]
    title, picture = read('home/search.json')['games'][name], next(f for f in ('preview-world.webp', 'preview.webp') if (ROOT / 'games' / name / f).exists())
    x, w = text['crop']
    k = 1000 / w
    high = round(720 * k)
    return dict(id=f'games/{name}', board='games', file=f'games/{name}-free-esl-game-pin.jpg', title=f"{meta['title']} | {title}",
                text=guide['about'], link=f'games/{name}/', html=('#dfebf6',
        f'<div class="crop" style="left:0;top:0;width:1000px;height:{high}px;border-radius:0"><img src="{URL}games/{name}/{picture}" style="height:{high}px;left:{-x * k:.1f}px;top:0"></div>'
        f'<div class="game" style="top:{high}px"><h1 class="fit" style="white-space:nowrap">{esc(meta["title"])}</h1><p>{esc(text["line"])}</p><p class="free">{esc(guide["teaches"])}<br>Play in the browser. No sign-up.</p></div>'
        '<footer>playtownenglish.com<span>Free ESL game</span></footer>'))


def scene_pins(game, d, scenes):
    """Oyunun içinden sahneler: Pinterest için dik kart, konu ya da ünite sayfası (Google) için geniş resim. İkisi aynı klasörde, aynı adla."""
    by, pins, meta, guide = {s['id']: s for s in d['scenes']}, [], read(f'games/{game}/game.json'), read('home/games.json').get(game, {})
    about, teaches = guide.get('about') or meta.get('description', ''), guide.get('teaches', '')
    for s in d['scenes']:
        wide, shot = OUT / game / f"{s['name']}.webp", SHOTS / game / f"{s['name']}-wide.png"
        if shot.exists() and (not wide.exists() or game in REDO):
            wide.parent.mkdir(parents=True, exist_ok=True)
            Image.open(shot).convert('RGB').save(wide, 'WEBP', quality=82, method=6)
        where = dict(topic=d['topic']) if 'topic' in d else dict(unit=s.get('play', {}).get('unit', d['unit']))
        scenes.append(dict(**where, game=game, file=f"{game}/{wide.name}", group=s.get('group', meta['title']), name=s['name'], say=s['say'], alt=s['alt']))
    for i, k in enumerate(d.get('pins') or list(by)):
        s, tr = by[k], 'unit' in d
        unit = s.get('play', {}).get('unit', d.get('unit', ''))
        picture, key = SHOTS / game / f"{s['name']}-pin.png", k if 'group' in s else f'{game}-{k}'
        page = f"turkiye/{unit.replace('-', '-sinif/')}-unite/" if tr else f"topics/{d['topic']}/"
        line = d.get('line') or teaches or d['title']
        title, text = f"{s['say']} | {d['title']}", f"{s['say']} {d['text'].format(words=s['words'])}" if 'text' in d else f"{s['say']} {meta['title']}: {about}"
        if len(title) > 100: # Pinterest sınırı: sığmayan cümle yazıda ve resimde tam durur
            title = f"{d['title']} | {meta['title']}"
        pins.append(dict(id=f'{game}/{k}', board=unit.split('-')[0] + '-sinif' if tr else d['board'], file=f"{game}/{s['name']}-pin.jpg", title=title, text=text[:500],
                         # Biri resmin durduğu konu ya da ünite sayfasına, sonraki oyuna gider.
                         link=f"{page}?pin={key}#{s['name']}" if i % 2 == 0 else f"games/{game}/?{'grade={}&unit={}&'.format(*unit.split('-')) if tr else ''}pin={key}", html=(SHEETS[i % 5],
            f'<div class="crop" style="left:0;top:0;width:1000px;height:930px;border-radius:0"><img src="{picture.as_uri()}" style="{"width:1250px;left:-125px;top:-120px" if "group" in s else "width:1000px;left:0;top:0"}"></div>'
            f'<div class="game" style="top:930px"><h1 class="shrink" style="font-size:92px;text-wrap:balance">{whole(esc(s["say"]))}</h1><p class="free" style="color:#14213d">{esc(line)}</p></div>'
            f'<footer>playtownenglish.com<span>{"Ücretsiz oyun" if tr else "Free ESL game"}</span></footer>')))
    return pins


def whole(text):
    """T-shirt gibi kelimeler satır sonunda bölünmez."""
    return ' '.join(f'<span style="white-space:nowrap">{w}</span>' if '-' in w else w for w in text.split(' '))


def weave(a, b, every):
    """a'nın sırası bozulmaz; her `every` pinden sonra b'den bir pin girer, artan b sona eklenir."""
    out, rest = [], list(b)
    for i, p in enumerate(a, 1):
        out.append(p)
        if i % every == 0 and rest:
            out.append(rest.pop(0))
    return out + rest


def in_turn(lists):
    """Her oyundan birer birer: önce hepsinin ilk sahnesi, sonra ikincileri."""
    return [l[i] for i in range(max(map(len, lists), default=0)) for l in lists if i < len(l)]


def check(files):
    """Boş ya da birbirine çok benzeyen resim listeye girmez."""
    small = {f: Image.open(OUT / f).convert('L').resize((64, 64)) for f in files}
    for f, im in small.items():
        if ImageStat.Stat(im).stddev[0] < 12:
            raise SystemExit(f'Resim boş görünüyor: {f}')
    names = list(small)
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            if ImageStat.Stat(ImageChops.difference(small[a], small[b])).mean[0] < 1:
                raise SystemExit(f'İki resim çok benziyor: {a} ve {b}')


def main(redo):
    texts, prints = read('scripts/pins/texts.json'), read('print/print.json')
    scenes, shots, grades = [], [], {}
    for game, d in read('scripts/pins/scenes.json').items():
        if isinstance(d, dict):
            shots.append(scene_pins(game, d, scenes))
    extra = lambda board: in_turn([[p for p in l if p['board'] == board] for l in shots])
    # Yazısı verilmemiş yeni oyun ve ünite de pin alır: cümle oyunun kendi kartından, kapaklar ilk sayfalardan.
    world = [g.name for g in sorted((ROOT / 'games').iterdir()) if (g / 'game.json').exists() and read(f'games/{g.name}/game.json').get('world')]
    covers = [game_pin(n, texts['games'].get(n) or dict(crop=[140, 1000], line=read(f'games/{n}/game.json')['world']['description'])) for n in [*texts['games'], *(w for w in world if w not in texts['games'])]]
    pins = weave(covers, extra('games')[3:] + extra('games')[:3], 1) + extra('reading')
    for key, sets in prints.items():
        t = texts['units'].get(key) or {k: dict(lead=v['files'][0]['text'].split(', ')[1 if k == 'kartlar' and ', ' in v['files'][0]['text'] else 0], cover=[1] if k == 'kartlar' else [min(2, n := len(v['files'][0]['pages'])), max(1, min(5, n - 2))]) for k, v in sets.items()}
        grades.setdefault(key.split('-')[0], []).append(unit_pins(key, sets, t))
    for g in sorted({*grades, *(p['board'][0] for l in shots for p in l if p['board'].endswith('-sinif'))}):
        units = grades.get(g, [])
        pins += weave(mixed(units) if len(units) > 1 else units[0] if units else [], extra(f'{g}-sinif'), 3)
    for slug, d in read('print/world.json').items():
        pins += sheet_pins(slug, d)
    file = OUT / 'pins.json'
    old = {p['id']: p for p in json.loads(file.read_text('utf8'))['pins']} if file.exists() else {}
    now, fresh = datetime.now(timezone.utc).replace(microsecond=0), [p for p in pins if p['id'] not in old]
    with sync_playwright() as pw:
        page = pw.chromium.launch(executable_path=os.environ.get('CHROME') or os.environ.get('CHROMIUM_PATH') or '/usr/bin/google-chrome').new_page(viewport={'width': 1000, 'height': 1500})
        tmp = OUT / 'taslak.html'
        for p in pins:
            colour, body = p.pop('html')
            target = OUT / p['file']
            if not target.exists() or {p['id'].split('/')[0], p['id'].split('/')[1]} & set(redo):
                target.parent.mkdir(parents=True, exist_ok=True)
                tmp.write_text(f'<!doctype html><meta charset=utf-8><style>{CSS}body{{background:{colour}}}</style><body>{body}', 'utf8')
                page.goto(tmp.as_uri())
                page.evaluate('''async()=>{await document.fonts.ready;for(const i of document.images)await i.decode();
                  for(const h of document.querySelectorAll('.fit'))for(let s=parseInt(getComputedStyle(h).fontSize);h.scrollWidth>h.clientWidth;)h.style.fontSize=--s+'px';
                  const g=document.querySelector('.game'),t=document.querySelector('.shrink');const high=()=>g.lastElementChild.getBoundingClientRect().bottom-g.firstElementChild.getBoundingClientRect().top;if(t)for(let s=92;s>44&&(high()>g.clientHeight-66||t.scrollWidth>t.clientWidth);)t.style.fontSize=--s+'px';if(g&&(g.scrollHeight>g.clientHeight+1))throw Error('Yazı sığmıyor: '+g.innerText)}''')
                shot = Image.open(BytesIO(page.screenshot())).convert('RGB')
                for quality in range(92, 60, -3):
                    shot.save(target, 'JPEG', quality=quality, optimize=True, progressive=True)
                    if target.stat().st_size <= 260_000:
                        break
                print(target.relative_to(ROOT), target.stat().st_size // 1024, 'KB')
            p['size'] = target.stat().st_size
            # Tarih bir kez verilir; Pinterest eskiden yeniye doğru yayınlar.
            p['date'] = old[p['id']]['date'] if p['id'] in old else (now - timedelta(minutes=len(fresh) - fresh.index(p))).strftime('%Y-%m-%dT%H:%M:%SZ')
        tmp.unlink(missing_ok=True)
    check([x['file'] for x in scenes])
    file.write_text(json.dumps({'pins': pins, 'scenes': scenes}, ensure_ascii=False, indent=1) + '\n', 'utf8')
    print(len(pins), 'pin,', len(fresh), 'yeni')


main(sys.argv[1:])
