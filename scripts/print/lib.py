"""Ortak baskı parçaları: resim hazırlama, sayfa düzeni, kartlar, bulmaca, zar oyunu. Her ünitenin kendi dosyası bunu kullanır (ilk örnek g2u1.py)."""
import json, html, os, random, itertools, segno
from PIL import Image, ImageDraw, ImageFilter, ImageChops
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HD, EM = os.environ.get('HD', '/tmp/hd'), os.environ.get('EM', '/tmp/em/png')
e = html.escape
MAP = json.load(open(R + '/scripts/art/words/map.json'))
SHEETS = json.load(open(R + '/bank/pictures/words.json'))

import unicodedata
SPECIAL = {'👓': 'glasses', '👴': 'old-man', '👵': 'old-woman', '🐹': 'hamster', '👁️': 'eye', '👃': 'nose', '👄': 'mouth', '✋': 'raised-hand', '☂️': 'umbrella', '🥵': 'hot-face', '🥶': 'cold-face', '🌧️': 'cloud-with-rain', '🌨️': 'cloud-with-snow', '☀️': 'sun', '🌬️': 'wind-face', '☁️': 'cloud', '🎂': 'birthday-cake', '👟': 'running-shoe', '👢': 'womans-boot', '👒': 'womans-hat', '🧢': 'billed-cap', '🕒': 'three-oclock', '🎁': 'wrapped-gift', '😊': 'smiling-face-with-smiling-eyes', '😢': 'crying-face', '🛋️': 'couch-and-lamp', '🛏️': 'bed', '🏡': 'house-with-garden', '💃': 'woman-dancing', '💻': 'laptop', '📓': 'notebook', '📕': 'closed-book', '✂️': 'scissors', '🖼️': 'framed-picture', '🖊️': 'pen', '📏': 'straight-ruler', '🖍️': 'crayon', '✏️': 'pencil', '🔤': 'input-latin-letters', '🙋': 'person-raising-hand', '👜': 'handbag', '💧': 'droplet', '🍵': 'teacup-without-handle', '☕': 'hot-beverage', '🍇': 'grapes', '🍊': 'tangerine', '🫑': 'bell-pepper', '🥬': 'leafy-green', '🍞': 'bread', '🍗': 'poultry-leg', '🥩': 'cut-of-meat', '🥛': 'glass-of-milk', '🍆': 'eggplant', '🫛': 'pea-pod', '🧀': 'cheese-wedge', '🧃': 'beverage-box', '🍚': 'cooked-rice', '🍲': 'pot-of-food', '🍦': 'soft-ice-cream', '🥝': 'kiwi-fruit', '🌽': 'ear-of-corn', '🪽': 'wing', '🏠': 'house', '💤': 'zzz', '❤️': 'red-heart', '🤗': 'hugging-face', '😴': 'sleeping-face', '🎉': 'party-popper', '🕯️': 'candle', '🎈': 'balloon'}
def emoji_name(c): return SPECIAL.get(c) or unicodedata.name(c[0]).lower().replace(' ', '-')

class Pack:
    """Bir ünitenin paketi. own: kelime kimliği -> başka resim; emoji: kelime kimliği -> emoji dosyası"""
    def __init__(s, grade, unit, own=None, emoji=None):
        s.g, s.u, s.own, s.emoji, s.draft, s.n = grade, unit, own or {}, emoji or {}, [], itertools.count(1)
        s.out = f'/tmp/print/g{grade}u{unit}'; os.makedirs(s.out + '/img', exist_ok=True)
        s.unit = next(x for x in json.load(open(f'{R}/bank/seed/grade-{grade}.json'))['units'] if x['unit'] == unit)
        s.name = s.unit['name']; s.url = f'https://playtownenglish.com/turkiye/{grade}-sinif/{unit}-unite/' # basılır, hiç değişmez: docs/ADDRESSES.md
        for n, u in (('qr', s.url), ('qr_dinleme', s.url + 'dinleme/')): segno.make(u, error='m').save(f'{s.out}/img/{n}.svg', scale=4, border=0, dark='#14213d')
        s.words = [dict(w, pic=s.word(w)) for w in s.unit['words']]; s.by = {w['en']: w['pic'] for w in s.words}; s.P = []
    def flat(s, p, n, solid=False):
        """Beyaz kâğıda yapıştırır, JPEG yapar. solid: gölge kesilen kenarda yumuşakça biter, cisim aynen kalır."""
        if solid:
            a = p.getchannel('A'); w, h = p.size; d = int(w * .1); big = Image.new('L', (w + 2 * d, h + 2 * d), 0); ImageDraw.Draw(big).rectangle((2 * d, 2 * d, w, h), fill=255)
            k = big.filter(ImageFilter.GaussianBlur(d * .5)).crop((d, d, w + d, h + d)); obj = a.point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MaxFilter(3)); p.putalpha(ImageChops.lighter(ImageChops.multiply(a, k), ImageChops.multiply(a, obj)))
        b = Image.new('RGB', p.size, 'white'); b.paste(p, (0, 0), p); b.thumbnail((680, 680), Image.LANCZOS); b.save(f'{s.out}/img/{n}.jpg', quality=88, subsampling=0); return f'img/{n}.jpg'
    def art(s, n):
        """Kendi çizimimiz, baskı boyutunda; henüz çizilmediyse sitedeki küçüğü (taslak)."""
        f = f'{HD}/{n}.png'
        if not os.path.exists(f):
            s.draft.append(n)
            for q in SHEETS['sheets'].values():
                if n in q['pictures']:
                    j, z = q['pictures'].index(n), SHEETS['size']; c, r = j % SHEETS['cols'], j // SHEETS['cols']
                    return s.flat(Image.open(f"{R}/bank/pictures/{q['file']}").convert('RGBA').crop((c * z, r * z, c * z + z, r * z + z)), 'b_' + n)
            return s.flat(Image.new('RGBA', (400, 400), '#ccddee'), 'b_' + n)
        p = Image.open(f).convert('RGBA'); a = p.getchannel('A'); w, h = p.size
        k = Image.new('L', p.size, 0); d = w * .09; ImageDraw.Draw(k).rounded_rectangle((d, d * .4, w - d, h - d * .6), d, fill=255); k = k.filter(ImageFilter.GaussianBlur(w * .04))
        solid = a.point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MaxFilter(3)); a = ImageChops.lighter(ImageChops.multiply(a, k), ImageChops.multiply(a, solid)).point(lambda v: 0 if v < 6 else v)
        p.putalpha(a); p = p.crop(a.point(lambda v: 255 if v > 24 else 0).getbbox()); return s.flat(p, 'b_' + n, True)
    def duo(s, n, a, b):
        """İki resmi yan yana koyar. Ad HD klasöründe yoksa emojidir."""
        q = [Image.open(next(f for f in (f'{HD}/{x}.png', f'{EM}/{x}.png') if os.path.exists(f))).convert('RGBA') for x in (a, b)]; q = [x.crop(x.getchannel('A').point(lambda v: 255 if v > 200 else 0).getbbox()) for x in q]; h = 560; q = [x.resize((x.width * h // x.height, h)) for x in q]
        o = Image.new('RGBA', (q[0].width + q[1].width + 30, h)); o.paste(q[0], (0, 0)); o.paste(q[1], (q[0].width + 30, 0)); return s.flat(o, 'd_' + n)
    def recolour(s, n, hue):
        """Emojinin mor-mavi parçalarını başka renge çevirir (hue 0-255)."""
        p = Image.open(f'{EM}/{n}.png').convert('RGBA'); a = p.getchannel('A'); h, sa, v = p.convert('RGB').convert('HSV').split(); m = h.point(lambda x: 255 if 150 < x < 215 else 0)
        h = Image.composite(Image.new('L', p.size, hue), h, m); sa = Image.composite(sa.point(lambda x: min(255, int(x * 1.25))), sa, m); v = Image.composite(v.point(lambda x: min(255, int(90 + x * .95))), v, m); q = Image.merge('HSV', (h, sa, v)).convert('RGBA'); q.putalpha(a); return s.flat(q, f'r_{n}{hue}')
    def emo(s, n): return s.flat(Image.open(f'{EM}/{n}.png').convert('RGBA'), 'e_' + n)
    def word(s, w):
        if w['id'] in s.own: return s.art(s.own[w['id']])
        if w['id'] in s.emoji: return s.emoji[w['id']] if s.emoji[w['id']].startswith('img/') else s.emo(s.emoji[w['id']])
        if 'emoji' in w: return s.emo(emoji_name(w['emoji']))
        return s.art(MAP['ids'].get(w['id']) or MAP['en'][w['en'].lower()])
    # ---- sayfalar
    def foot(s, t, qr='qr'): return f'<footer><span class="url">playtownenglish.com</span><span class="t"><b>{s.g}. Sınıf · {s.u}. Ünite: {e(s.name)}</b><br>{t}</span><img src="img/{qr}.svg"></footer>'
    def page(s, icon, title, en, tr, body, who=True, cls='', t=None, qr='qr'):
        w = '<div class="who"><span>Name:</span><span>Class:</span></div>' if who else ''
        return f'<section class="page sheet {cls}"><header><img src="{icon}"><div><h1>{title}</h1><p class="q">{en} <small>{tr}</small></p></div></header>{w}{body}{s.foot(t or f"Çalışma kâğıdı {next(s.n)}", qr)}</section>'
    def write(s, name, title, pages, css=''):
        open(f'{s.out}/{name}.html', 'w').write(f'<!doctype html><html lang="tr"><meta charset="utf-8"><title>{s.g}. Sınıf İngilizce {e(s.name)} {title}</title><style>{FONTS}{CSS}{css}</style><body>{"".join(pages)}</body></html>')
    def cards(s):
        """Kelime kartları ve arkası Türkçe olanları."""
        front = lambda w: f'<div class="card"><div class="in"><img src="{w["pic"]}"><div class="w{" s" if len(w["en"]) > 26 else ""}">{e(w["en"])}</div></div></div>' if w else '<div class="card blank"><div class="in"><div class="w"></div></div></div>'
        back = lambda w: f'<div class="card"><div class="in"><div class="w">{e(w["tr"]) if w else ""}</div></div></div>'
        grid = lambda c, cls, t: f'<section class="page {cls}"><div class="cards">{"".join(c)}</div>{s.foot(t)}</section>'
        al = s.words + [None] * (-len(s.words) % 9); pg = [al[i:i + 9] for i in range(0, len(al), 9)]; N = len(pg)
        fr = [grid(map(front, p), '', f'Kelime kartları {i + 1}/{N}') for i, p in enumerate(pg)]
        bk = [grid([back(p[r * 3 + c]) for r in range(3) for c in (2, 1, 0)], 'back', f'Arka yüz {i + 1}/{N}') for i, p in enumerate(pg)]
        s.write('kelime-kartlari', 'Kelime Kartları', fr); s.write('kelime-kartlari-arkali', 'Kelime Kartları (arkası Türkçe)', [x for p in zip(fr, bk) for x in p])
    def talk_cards(s, pairs):
        """Cümle kartları: soru (mavi) ve cevap (yeşil). pairs: (cümle kimliği, resim)"""
        S = {x['id']: x for x in s.unit['sentences']}; out = []; N = -(-len(pairs) // 4); s.pairs = len(pairs)
        for i in range(0, len(pairs), 4):
            c = ''
            for k, p in pairs[i:i + 4] + [(None, None)] * (4 - len(pairs[i:i + 4])):
                if not k: c += '<div class="card"><div class="in ask"></div></div><div class="card"><div class="in"></div></div>'; continue
                x = S[k]; c += f'<div class="card"><div class="in ask"><img src="{p}"><div><b>{e(x["en"])}</b><small>{e(x["tr"])}</small></div></div></div><div class="card"><div class="in"><div><b>{e(x["reply"])}</b><small>{e(x["replyTr"])}</small></div></div></div>'
            out.append(f'<section class="page"><div class="cards talk2">{c}</div>{s.foot(f"Cümle kartları {i // 4 + 1}/{N}")}</section>')
        s.write('cumle-kartlari', 'Cümle Kartları', out)

def search(words, n, seed=1, ban=()):
    """Kelime avı: soldan sağa ve yukarıdan aşağıya. (harfler, cevap kareleri)"""
    for k in range(seed, seed + 5000):
        r = random.Random(k); G = {}; A = {}
        for w in sorted(words, key=len, reverse=True):
            o = []
            for d in (0, 1):
                for x in range(n - (len(w) - 1) * (d == 0)):
                    for y in range(n - (len(w) - 1) * (d == 1)):
                        c = [(x + i * (d == 0), y + i * (d == 1)) for i in range(len(w))]
                        if all(G.get(p, q) == q for p, q in zip(c, w)): o.append(c)
            if not o: break
            A[w] = r.choice(o); G.update(zip(A[w], w))
        else:
            v = sum(A[w][0][0] == A[w][1][0] for w in words)
            if not len(words) // 2 <= v <= len(words) - len(words) // 2: continue
            for y in range(n):
                for x in range(n): G.setdefault((x, y), r.choice('abcdefghiklmnoprstuvwy'))
            L = [''.join(G[x, y] for x in range(n)) for y in range(n)] + [''.join(G[x, y] for y in range(n)) for x in range(n)]
            if all(sum(l.count(w) for l in L) == 1 for w in words) and all(sum(l.count(b) for l in L) == sum(w.count(b) for w in words) for b in BAN + tuple(ban)): return G, A
BAN = ('sex', 'ass', 'fuk', 'sik', 'got', 'am', 'pic', 'bok', 'kaka', 'mal', 'gay', 'tit', 'cum', 'die', 'kill', 'pis', 'pus', 'gun', 'hell', 'nazi', 'poo', 'pee', 'amk', 'aq', 'oc')

def race(Q, show):
    """24 karelik zar oyunu. Q: kareler; 'S' başla, 'F' bitir, yazı: ceza/ödül, ötekiler show(x) ile çizilir."""
    out = []
    for i, x in enumerate(Q):
        r, c = divmod(i, 4); pos = (5 - r) * 4 + (c if r % 2 == 0 else 3 - c); last = c == 3
        a = '' if x == 'F' else f'<span class="ar" style="{"top:-3.3mm;left:calc(50% - 3mm)" if last else ("right:-3.3mm" if r % 2 == 0 else "left:-3.3mm") + ";top:calc(50% - 3mm)"}">{"↑" if last else "→" if r % 2 == 0 else "←"}</span>'
        if x == 'S': h = f'<div class="e">START{a}</div>'
        elif x == 'F': h = '<div class="e">FINISH</div>'
        elif isinstance(x, str): h = f'<div class="x"><small>{i}</small>{x}{a}</div>'
        else: h = f'<div><small>{i}</small>{show(x)}{a}</div>'
        out.append((pos, h))
    return f'<div class="bd">{"".join(h for _, h in sorted(out))}</div>'

STAR = '<svg viewBox="0 0 24 24"><path d="M12 2l3 6.6 7 .8-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.8z" fill="none" stroke="#14213d" stroke-width="1.400" stroke-linejoin="round"/></svg>'
def stars(items): return f'<div class="can">{"".join(f"<div><span>{x}</span><span class=st>{STAR * 3}</span></div>" for x in items)}</div>'
LN = '<span class="ln"></span>'
F, G_ = R + '/bank/fonts/andika-latin', R + '/home/fonts/grandstander-latin'
FONTS = ''.join(f"@font-face{{font-family:{n};font-weight:{w};src:url(file://{p}{x}-{w}-normal.woff2);unicode-range:{r}}}" for n, p, ws in (('Andika', F, (400, 700)), ('Grand', G_, (800,))) for w in ws for x, r in (('-ext', 'U+0100-02BA,U+1E00-1E9F'), ('', 'U+0000-00FF,U+0131,U+0152-0153,U+2000-206F')))
CSS = """
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:400 12pt/1.35 Andika;color:#14213d;--kap:#12794a;--blue:#1d5fbf;--gri:#4c5b76;-webkit-print-color-adjust:exact}
.page{width:210mm;height:297mm;padding:8mm 9mm 7mm;position:relative;break-after:page;overflow:hidden;display:flex;flex-direction:column}.page:last-child{break-after:auto}
footer{display:flex;justify-content:space-between;align-items:center;gap:5mm;margin-top:auto;border-top:.6mm solid #d1121f;padding-top:2.5mm;height:24mm;flex:none;font-size:10.5pt;line-height:1.25}
footer .url{font:800 25pt/1 Grand;color:#d1121f;padding-top:1.5mm}footer .t{flex:1;text-align:right}footer img{width:20mm;height:20mm}
.cards{flex:1;display:grid;grid-template-columns:repeat(3,64mm);grid-template-rows:repeat(3,84mm);justify-content:center;align-content:start}
.card{border:.25mm dashed #93a3b8;margin:0 -.25mm -.25mm 0;padding:3mm}
.in{height:100%;border:.9mm solid var(--kap);border-radius:5mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:3mm 2mm 2.5mm;background:#fff}
.in img{width:50mm;height:52mm;object-fit:contain}.w{font-weight:700;font-size:18pt;line-height:1.1;text-align:center;min-height:15mm;display:grid;place-items:center}.w.s{font-size:13.5pt}
.back .in{justify-content:center;border-color:#c4d9ec}.back .w{font-size:20pt;padding:0 2mm}
.blank .in{justify-content:flex-end}.blank .w{width:84%;border-bottom:.4mm solid #93a3b8;min-height:11mm}
.cards.talk2{grid-template-columns:repeat(2,96mm);grid-template-rows:repeat(4,63mm)}.talk2 .in{flex-direction:row;justify-content:center;gap:3mm;padding:3mm;text-align:center}.talk2 .ask{border-color:var(--blue)}.talk2 img{width:36mm;height:44mm}.talk2 b{display:block;font-size:20pt;line-height:1.15}.talk2 small{display:block;margin-top:2.5mm;font-size:11.5pt;color:var(--gri)}
.sheet{padding:9mm 13mm 6mm;font-size:17pt;line-height:1.35}
header{display:flex;align-items:center;gap:4mm;margin-bottom:3mm}header>img{width:17mm;height:17mm;object-fit:contain}
h1{font:800 27pt/1 Grand;margin:0;color:var(--kap);padding-top:1.5mm}.q{margin:.5mm 0 0;font-size:15pt;font-weight:700}.q small{font-size:12pt;font-weight:400;color:var(--gri)}
.who{display:flex;gap:7mm;margin-bottom:4mm;font-size:13pt}.who span{flex:1;border-bottom:.4mm solid #14213d}.who span+span{flex:0 0 45mm}
.ln{display:block;height:12mm;border-bottom:.45mm solid #14213d;position:relative}.ln::after{content:"";position:absolute;left:0;right:0;bottom:5mm;border-bottom:.25mm dashed #a9bfd4}
.bank{display:flex;flex-wrap:wrap;justify-content:center;gap:1.5mm 8mm;border:.7mm solid var(--kap);border-radius:5mm;padding:2.5mm 5mm;font-weight:700}
h2{font:800 17pt/1.1 Grand;margin:5mm 0 2mm;color:var(--kap)}h2 small{font:400 12pt Andika;color:var(--gri)}
table{border-collapse:collapse;width:100%}td,th{border:.45mm solid #14213d;padding:.6mm 3mm;text-align:left}th{background:#e3f2ea}
.bd{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:33mm}.bd div{border:.6mm solid #14213d;margin:0 -.6mm -.6mm 0;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-weight:700;font-size:14pt;line-height:1.1}.bd .p{width:33mm;height:28mm;object-fit:contain;margin:2mm 4mm 0 0}.bd small{position:absolute;left:1.5mm;top:.5mm;font-size:11pt;color:var(--gri)}.bd .ask{position:absolute;right:1.5mm;top:0;font:800 24pt Grand;color:var(--blue)}.bd .x{background:#fff3c9;padding:0 3mm}.bd .e{background:#e3f2ea;font:800 20pt Grand;color:var(--kap)}.bd .ar{position:absolute;font:700 19pt sans-serif;color:#d1121f;z-index:2;background:#fff;border-radius:50%;width:6mm;height:6mm;line-height:5.6mm}
.can div{display:flex;align-items:center;justify-content:space-between;margin-top:1mm}.can svg{width:10mm;height:10mm;margin-left:1.5mm}.st{white-space:nowrap}
.tr{font-size:11.5pt;line-height:1.3}.tr table{font-size:11.5pt}.tr td,.tr th{border-width:.3mm;padding:.9mm 2.5mm;vertical-align:top}.tr h2{font-size:15pt;margin:3.5mm 0 1.5mm}.tr p{margin:0 0 1.2mm}.tr ol{margin:0;padding-left:6mm}
.key{font-size:12pt;line-height:1.3}.key h2{font-size:13.5pt;margin:2.6mm 0 .6mm}.key p{margin:0}.two{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm}
"""

# ---- etkinlik sayfalarının biçimi (bütün üniteler)
ACT = """
.g4{display:grid;grid-template-columns:1fr 1fr;gap:8mm 8mm;margin-top:8mm}.g4 div{display:flex;align-items:flex-end;gap:3mm}.g4 img{width:40mm;height:41mm;object-fit:contain}.g4 .ln{flex:1}
.ws{display:grid;margin:1mm auto 0;width:max-content;border:.7mm solid var(--kap);border-radius:5mm;padding:2mm 3mm}.ws i{font-style:normal;font-size:20pt;line-height:1;width:12mm;height:10.3mm;display:grid;place-items:center}.key .ws{margin:1mm 0}.key .ws i{width:6mm;height:4.3mm;font-size:10pt;color:#93a3b8}.key .ws i.a{color:#d1121f;font-weight:700}
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm 7mm;margin-top:4mm;text-align:center}.g3 img{width:44mm;height:33mm;object-fit:contain;display:block;margin:auto}
.rd{display:grid;grid-template-columns:1fr 1fr;gap:0 2mm;border:.7mm solid var(--kap);border-radius:5mm;padding:2.5mm 3mm;font-size:13.8pt;line-height:1.5}
.rooms{display:grid;grid-template-columns:1fr 1fr;gap:2mm 6mm;margin-top:3mm}.rooms div{display:flex;align-items:center;justify-content:space-between;border:.5mm solid #c4d9ec;border-radius:4mm;padding:1mm 2mm}.rooms img{width:54mm;height:42mm;object-fit:contain}.rooms i{width:28mm;height:34mm;border:.5mm dashed #93a3b8;border-radius:3mm}
.cut{display:grid;grid-template-columns:repeat(6,28mm);justify-content:space-between;margin-top:2mm;border-top:.5mm dashed #14213d;padding-top:2mm}.cut div{width:28mm;height:34mm;border:.4mm dashed #14213d;display:grid;place-items:center}.cut img{width:25mm;height:31mm;object-fit:contain}
.week{display:grid;grid-template-columns:repeat(4,1fr);gap:8mm 3mm;margin:4mm 0 5mm}.week div{position:relative;height:27mm;border:1mm solid var(--c);border-radius:4mm;padding:0 2mm;display:flex;flex-direction:column;justify-content:center;text-align:center;font-weight:700;font-size:19pt}.week div::before,.week div::after{content:"";position:absolute;bottom:-5mm;width:7mm;height:7mm;border-radius:50%;background:#fff;border:1.4mm solid #14213d}.week div::before{left:5mm}.week div::after{right:5mm}.week small{position:absolute;left:2mm;top:.5mm;font-size:11pt;color:var(--gri)}.week .eng{border-color:#14213d;background:#e3f2ea;font:800 18pt/1.1 Grand;color:var(--kap)}
.cal{display:grid;grid-template-columns:repeat(3,1fr);gap:5mm;text-align:center}.cal img{width:44mm;height:38mm;object-fit:contain}.cal p{margin:0}.cal .ln,.say .ln{height:10mm}
.say p{display:flex;align-items:flex-end;gap:2mm;margin:2.5mm 0 0;white-space:nowrap}.say .ln{flex:1}
.num{display:grid;grid-template-columns:repeat(3,1fr);gap:2mm 5mm}.num div{display:flex;align-items:center;justify-content:center;gap:3mm}.num img{width:38mm;height:28mm;object-fit:contain}.num i{width:13mm;height:13mm;border:.6mm solid #14213d;border-radius:3mm}
.join{display:grid;grid-template-columns:repeat(4,1fr);text-align:center}.join div{display:flex;flex-direction:column;align-items:center;gap:1.5mm}.join img{width:38mm;height:25mm;object-fit:contain}.join i{width:3mm;height:3mm;border-radius:50%;background:#14213d}.gap{height:15mm}
.days{display:grid;grid-template-columns:10mm repeat(3,1fr);gap:2mm 4mm;align-items:center}.days u{text-decoration:none;border:.5mm solid #14213d;border-radius:4mm;text-align:center;font-weight:700;padding:.3mm}
.d{display:grid;grid-template-columns:20mm 1fr;gap:4mm;align-items:center;margin-bottom:1.6mm;width:88%}.d.r{grid-template-columns:1fr 20mm;margin-left:12%}.d img{width:20mm;height:20mm;object-fit:contain}.d p{margin:0;border:.6mm solid #93a3b8;border-radius:5mm;padding:1.4mm 4mm;font-size:17pt;line-height:1.25}.d.r p{border-color:var(--blue)}.d .bl{display:flex;justify-content:flex-end;align-items:flex-end;height:11mm;border-bottom:.45mm solid #14213d;margin-bottom:1.2mm}.d small{font-size:11.5pt;color:var(--gri)}
.ask2{display:grid;grid-template-columns:28mm 1fr 1fr 28mm;gap:3mm;align-items:center}.ask2 img{width:28mm;height:34mm;object-fit:contain}.bub{border:.7mm solid var(--blue);border-radius:6mm;padding:2.5mm 3mm;text-align:center;font-size:16pt;line-height:1.3}.bub+.bub{border-color:var(--kap)}
.sv td{height:15mm}.sv td:first-child{width:12mm;text-align:center;font-weight:700}.sv td:last-child{width:66mm;text-align:center;color:var(--gri)}.sv th{font-size:15pt}
.fr{display:grid;grid-template-columns:repeat(3,1fr);gap:6mm}.fr i{display:block;height:58mm;border:.8mm solid var(--kap);border-radius:4mm}.fr p{margin:2mm 0 0;display:flex;align-items:flex-end;gap:1.5mm;font-size:15pt;white-space:nowrap}.fr .ln{flex:1;height:9mm}
.ab{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm 5mm;text-align:center;margin-top:2mm}.ab img{width:44mm;height:31mm;object-fit:contain;display:block;margin:auto}.ab b{font-size:21pt;letter-spacing:.3mm;white-space:nowrap}.ab u{display:inline-block;width:8mm;height:8.5mm;text-decoration:none;border:.5mm solid #d1121f;border-radius:1.5mm;vertical-align:-1.6mm;margin:0 .6mm}
.bag{display:grid;grid-template-columns:1fr 1fr;gap:6mm;margin-top:3mm}.bag div{border:.7mm solid var(--blue);border-radius:5mm;padding:2mm 5mm 4mm}.bag b{color:var(--blue)}
.ma{display:grid;grid-template-columns:42mm 5mm 1fr 5mm 92mm;align-items:center;row-gap:1mm;margin-top:-1mm}.ma img{width:37mm;height:22mm;object-fit:contain;justify-self:center}.ma i{width:3.4mm;height:3.4mm;border-radius:50%;background:#14213d}.ma p{margin:0;border:.5mm solid var(--kap);border-radius:4mm;padding:1mm 3mm;font-weight:700;font-size:13.5pt;line-height:1.15;text-align:center}.ma small{display:block;font-weight:400;font-size:12pt}
.fl{display:grid;grid-template-columns:66mm 1fr;gap:6mm;align-items:center}.fl img{width:66mm}
.how{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin-bottom:3mm;font-size:13.5pt;line-height:1.2}.how span{display:flex;align-items:center;gap:2mm}.how img{width:15mm;height:13mm;object-fit:contain}
.draw{border:.7mm dashed #93a3b8;border-radius:6mm;height:108mm;padding:2mm 4mm;color:var(--gri);font-size:13pt}.wr p{margin:0;display:flex;align-items:flex-end;gap:2mm;height:14mm;font-size:18pt;white-space:nowrap}.wr .ln{flex:1}
"""
ACT += """
.cw{display:grid;margin:3mm auto 4mm;width:max-content}.cw i{font-style:normal;width:13mm;height:13mm;position:relative}.cw i.c{border:.45mm solid #14213d;margin:0 -.45mm -.45mm 0;background:#fff;display:grid;place-items:center;font:700 19pt Andika}.cw small{position:absolute;left:.9mm;top:.1mm;font:700 9.5pt Andika}.key .cw{margin:1mm 0}.key .cw i{width:6mm;height:6mm}.key .cw i.c{font-size:10.5pt;color:#d1121f}.key .cw small{display:none}
.cl{display:grid;grid-template-columns:repeat(4,1fr);gap:2mm}.cl div{text-align:center;font-weight:700}.cl img{width:38mm;height:32mm;object-fit:contain;display:block;margin:auto}
.co{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;text-align:center}.co img,.co svg{width:40mm;height:38mm;object-fit:contain;display:block;margin:auto}.co b{font-size:15pt}
.ol{margin:0;padding:0;list-style:none}.ol li{display:flex;align-items:center;gap:3mm;padding:1.1mm 0}.ol li>b:first-child{flex:none;width:8mm;color:var(--kap)}
.nb{display:inline-block;flex:none;width:12mm;height:12mm;border:.6mm solid #14213d;border-radius:3mm}
.six{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm 6mm;text-align:center}.six img{width:48mm;height:36mm;object-fit:contain;display:block;margin:auto}.six .ln{height:11mm}
.row{display:grid;align-items:center;gap:4mm;margin-top:3.5mm}.row img{object-fit:contain}
.say2{white-space:nowrap;display:flex;align-items:flex-end;gap:2mm}.say2 .ln{flex:1;height:11mm}
.pic3{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm}.pic3>div{border:.6mm solid var(--blue);border-radius:5mm;padding:2mm;text-align:center}
.slot{display:flex;justify-content:center;gap:2mm}.slot i{width:25mm;height:27mm;border:.5mm dashed #93a3b8;border-radius:3mm}
.faces{display:flex;justify-content:space-around}.faces .o,.o{display:inline-block;width:15mm;height:15mm;border:.6mm solid #14213d;border-radius:50%}
.tf{display:grid;grid-template-columns:1fr 20mm 20mm;gap:2mm 3mm;align-items:center}.tf u{text-decoration:none;border:.5mm solid #14213d;border-radius:3mm;text-align:center;font-weight:700;font-size:15pt}
"""
# Dolu sayfalar (öğretmenin isteği, 2 Ocak 2027): bir sayfada A, B, C bölümleri. page(..., cls='ds') ve part('A', ...)
ACT += """
.ds{font-size:14.5pt;line-height:1.3}.ds header{margin-bottom:1.5mm}.ds header>img{width:14mm;height:14mm}.ds h1{font-size:24pt}.ds .q{font-size:13.5pt}.ds .q small{font-size:11.5pt}.ds .who{margin-bottom:2mm}.ds h2{font-size:15pt;margin:3.5mm 0 1.5mm}.ds h2 u{text-decoration:none;display:inline-grid;place-items:center;width:7mm;height:7mm;border-radius:50%;background:var(--kap);color:#fff;font-size:13pt;padding-top:.8mm;margin-right:1mm}.ds h2 small{font-size:11.5pt}
.ds .ln{height:9.5mm}.ds .ln::after{bottom:4mm}.ds .bank{padding:1.5mm 4mm;gap:.5mm 6mm}.ds .say2 .ln,.ds .say .ln{height:9.5mm}.ds .say p{margin-top:1mm}.ds .cw{margin:0 auto 1mm}.ds .cw i{width:11.5mm;height:11.5mm}.ds .cw i.c{font-size:17pt}.ds .d p{font-size:15pt}.ds .d{margin-bottom:1mm}.ds .bd{grid-auto-rows:28.5mm}.ds .bd .p{height:24mm}
.q2{display:grid;grid-template-columns:1fr 1fr;gap:.5mm 8mm}.pq{display:grid;gap:1.5mm 4mm;text-align:center}.pq img{object-fit:contain;display:block;margin:auto}.yn td,.yn th{text-align:center;padding:.9mm 1mm .3mm;font-size:14pt}.yn td img{object-fit:contain;display:block;margin:auto}.yn td:first-child{text-align:left;padding-left:3mm;font-weight:700}
"""
def part(k, t, tr=''): return h2(f'<u>{k}</u>{t}', tr)
AR = '<svg viewBox="0 0 20 20" style="width:5mm;height:5mm;display:inline;vertical-align:-.6mm;margin:0{}"><path d="M2 10h14M11 4l6 6-6 6" fill="none" stroke="#d1121f" stroke-width="3"/></svg>'
def crossword(CW, seeds=4000, maxw=13):
    """CW: {KELİME: resim}. (boş bulmaca, ipuçları, çözüm)"""
    best = None
    for seed in range(seeds):
        r = random.Random(seed); ws = sorted(CW, key=lambda w: -len(w) + r.random() * 5); G = {}; pl = []
        def ok(w, x, y, d):
            n = 0
            if (x - (d == 0), y - (d == 1)) in G or (x + (d == 0) * len(w), y + (d == 1) * len(w)) in G: return 0
            for i, c in enumerate(w):
                X, Y = x + (d == 0) * i, y + (d == 1) * i
                if (X, Y) in G:
                    if G[X, Y] != c: return 0
                    n += 1
                elif any(q in G for q in (((X, Y - 1), (X, Y + 1)) if d == 0 else ((X - 1, Y), (X + 1, Y)))): return 0
            return n
        def put(w, x, y, d):
            for i, c in enumerate(w): G[x + (d == 0) * i, y + (d == 1) * i] = c
            pl.append((w, x, y, d))
        put(ws[0], 0, 0, 0); fail = False
        for w in ws[1:]:
            o = {(x - (d == 0) * i, y - (d == 1) * i, d) for (x, y), c in G.items() for i, k in enumerate(w) if k == c for d in (0, 1)}; o = [p for p in sorted(o) if ok(w, *p)]
            if not o: fail = True; break
            def size(p):
                xs = [a for a, _ in G] + [p[0], p[0] + (p[2] == 0) * (len(w) - 1)]; ys = [b for _, b in G] + [p[1], p[1] + (p[2] == 1) * (len(w) - 1)]; return (max(xs) - min(xs) + 1) + (max(ys) - min(ys) + 1) * 1.5 + r.random()
            put(w, *min(o, key=size))
        if fail: continue
        xs = [a for a, _ in G]; ys = [b for _, b in G]; W, H = max(xs) - min(xs) + 1, max(ys) - min(ys) + 1
        if W <= maxw and (best is None or H * 1.5 + W < best[0]): best = (H * 1.5 + W, W, H, {(a - min(xs), b - min(ys)): c for (a, b), c in G.items()}, [(w, x - min(xs), y - min(ys), d) for w, x, y, d in pl])
    _, W, H, G, pl = best; num = {}
    for w, x, y, d in sorted(pl, key=lambda p: (p[2], p[1])): num.setdefault((x, y), len(num) + 1)
    grid = lambda key: f'<div class="cw" style="grid-template-columns:repeat({W},auto)">' + ''.join((f'<i class="c">{f"<small>{num[x, y]}</small>" if (x, y) in num else ""}{G[x, y] if key else ""}</i>' if (x, y) in G else '<i></i>') for y in range(H) for x in range(W)) + '</div>'
    clue = ''.join(f'<div><img src="{CW[w]}">{num[x, y]} {AR.format("" if d == 0 else ";transform:rotate(90deg)")}</div>' for w, x, y, d in sorted(pl, key=lambda p: (num[p[1], p[2]], p[3])))
    return grid(0), f'<div class="cl">{clue}</div>', grid(1)

def words_grid(W, n, seed=1):
    G, A = search(W, n, seed); hit = {c for v in A.values() for c in v}
    f = lambda key: f'<div class="ws" style="grid-template-columns:repeat({n},auto)">{"".join(f"<i class={chr(97) if key and (x, y) in hit else chr(98)}>{G[x, y]}</i>" for y in range(n) for x in range(n))}</div>'
    return f(0), f(1)
def bank(ws, st=''): return f'<div class="bank" style="{st}">{"".join(f"<span>{w}</span>" for w in ws)}</div>'
def h2(t, tr='', st=''): return f'<h2 style="{st}">{t} <small>{tr}</small></h2>'
def say(*xs): return '<div class="say">' + ''.join(f'<p>{x.replace("__", LN)}</p>' for x in xs) + '</div>'
def missing(items, pic):
    """items: (kelime, 'c_ock') - eksik harf"""
    return f'<div class="ab">{"".join(f"<div><img src={pic(w)!r}><b>{x.replace(chr(95), chr(60) + 'u></u>')}</b></div>" for w, x in items)}</div>'
def sort2(a, b): return f'<div class="bag"><div>{a}{LN * 3}</div><div>{b}{LN * 3}</div></div>'
def dialogue(rows, left, right):
    """rows: (0 sol / 1 sağ, yazı) ya da (kim, (Türkçe ipucu, cevap, devamı))"""
    out = ''
    for w, x in rows:
        b = x if isinstance(x, str) else f'<span class="bl"><small>{x[0]}</small></span>{x[2]}'
        out += f'<div class="d r"><p>{b}</p><img src="{right}"></div>' if w else f'<div class="d"><img src="{left}"><p>{b}</p></div>'
    return out
def answers(rows): return [x[1] for _, x in rows if not isinstance(x, str)]
def number_boxes(pics): return f'<div class="num">{"".join(f"<div><img src={p!r}><i></i></div>" for p in pics)}</div>'
def join(top, bottom): return f'<div class="join">{"".join(f"<div><img src={p!r}><i></i></div>" for p in top)}</div><div class="gap"></div><div class="join">{"".join(f"<div><i></i><img src={p!r}></div>" for p in bottom)}</div>'
def circle(rows): return f'<div class="days">{"".join(f"<b>{i + 1}.</b>" + "".join(f"<u>{d}</u>" for d in o) for i, o in enumerate(rows))}</div>'
def cut(pics, w=28, h=34): return f'<div class="cut" style="grid-template-columns:repeat({len(pics)},{w}mm)">{"".join(f"<div style=width:{w}mm;height:{h}mm><img src={p!r} style=width:{w - 3}mm;height:{h - 3}mm></div>" for p in pics)}</div>'
def slots(n, w=28, h=34): return ''.join(f'<i style="flex:none;width:{w}mm;height:{h}mm;border:.5mm dashed #93a3b8;border-radius:3mm"></i>' for _ in range(n))
TFR = lambda rows: f'<div class="tf">{"".join(f"<span>{i + 1}. {t}</span><u>True</u><u>False</u>" for i, (t, _) in enumerate(rows))}</div>'
tf_key = lambda rows: ', '.join(f'{i + 1} {"True" if v else "False"}' for i, (_, v) in enumerate(rows)) + '.'
ANY = ('Cevaplar öğrenciye göre değişir.')
GAME = '3-4 kişilik gruplar, bir zar, kişi başına bir silgi. Cümle yanlışsa eski karesine döner.'
def race_page(K, title, how, Q, ASK, q):
    pic = lambda w: K.by.get(w, w)
    return K.page(K.emo('game-die'), title, 'Roll the dice and speak!', 'Zar at, karedeki resmin cümlesini söyle.', f'<div class="how">{"".join(f"<span><img src={pic(w)!r}>{t}</span>" for w, t in how)}</div>' + race(Q, lambda x: f'<img class="p" src="{pic(x[0])}">' + ('<span class="ask">?</span>' if Q.index(x) in ASK else '')) + f'<p style="margin:3mm 0 0;font-size:14pt"><b style="color:var(--blue)">?</b> = Ask a friend: {q} <small style="font-size:12pt;color:var(--gri)">Arkadaşına sor.</small></p>', who=False)
LINES = {n: json.load(open(next(__import__("pathlib").Path('/tmp/lu').glob(f'iconify-json-{n}-*/package/icons.json')))) for n in ('lucide', 'tabler')}
def outline(name, w=.55, style=''):
    """Boyama için çizgi resim: Lucide (ISC) ya da 't:ad' ile Tabler (MIT)."""
    s, n = ('tabler', name[2:]) if name.startswith('t:') else ('lucide', name); i = LINES[s]['icons'][n]
    return f'<svg viewBox="0 0 24 24" style="{style}">{i["body"].replace('stroke-width="2"', f'stroke-width="{w}"').replace("currentColor", "#14213d")}</svg>'
def svg_word(path, body, box='0 0 100 100'): open(path, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}">{body}</svg>')
def teacher(K, T, script):
    """T: (başlık, süre, öğretmene not, sitedeki kısa açıklama)"""
    K.meta = T
    K.P.append(K.page(K.emo('open-book'), 'Öğretmen sayfası', e(K.name), f'{K.g}. sınıf, {K.u}. ünite. Sayfalar ayrı ayrı da kullanılabilir.', f'<table><tr><th>No</th><th>Sayfa</th><th>Süre</th><th>Derste nasıl kullanılır?</th></tr>{"".join(f'<tr><td>{i + 1}</td><td><b>{a}</b></td><td style="white-space:nowrap">{b}</td><td>{c}</td></tr>' for i, (a, b, c, _) in enumerate(T))}</table><h2>Dinleme metni (5. sayfa)</h2><div class="two">' + ''.join(f'<div><p><b>{t}</b></p><ol>{"".join(f"<li>{x}</li>" for x in L)}</ol></div>' for t, L in script) + '</div>', who=False, cls='tr', t='Öğretmen sayfası'))
def key(K, blocks):
    K.P.append(K.page(K.emo('star'), 'Cevap anahtarı', e(K.name), f'{K.g}. sınıf, {K.u}. ünite', ''.join(f'<h2{" style=margin-top:0" if i == 0 else ""}>{t}</h2>{x if x.startswith("<") else f"<p>{x}</p>"}' for i, (t, x) in enumerate(blocks)), who=False, cls='key', t='Cevap anahtarı'))
def finish(K, acts=None):
    """Sayfaları ve sitenin okuyacağı listeyi yazar. acts: dolu sayfalarda bölümlerin toplam sayısı."""
    assert len(K.meta) == 11 and len(K.P) == 13, (len(K.meta), len(K.P))
    K.write('calisma-kagidi', 'Çalışma Kâğıdı', K.P, ACT)
    json.dump(dict(name=K.name, acts=acts, words=len(K.words), pairs=K.pairs, pages=[(a, b, d) for a, b, _, d in K.meta]), open(K.out + '/meta.json', 'w'), ensure_ascii=False)
    print(K.g, K.u, 'taslak resim:', len(set(K.draft)), sorted(set(K.draft)))
