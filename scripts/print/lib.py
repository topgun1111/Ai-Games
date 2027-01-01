"""Ortak baskı parçaları: resim hazırlama, sayfa düzeni, kartlar, bulmaca, zar oyunu. Her ünitenin kendi dosyası bunu kullanır (ilk örnek g2u1.py)."""
import json, html, os, random, itertools, segno
from PIL import Image, ImageDraw, ImageFilter, ImageChops
R = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HD, EM = os.environ.get('HD', '/tmp/hd'), os.environ.get('EM', '/tmp/em/png')
e = html.escape
MAP = json.load(open(R + '/scripts/art/words/map.json'))
SHEETS = json.load(open(R + '/bank/pictures/words.json'))

class Pack:
    """Bir ünitenin paketi. own: kelime kimliği -> başka resim; emoji: kelime kimliği -> emoji dosyası"""
    def __init__(s, grade, unit, own=None, emoji=None):
        s.g, s.u, s.own, s.emoji, s.draft, s.n = grade, unit, own or {}, emoji or {}, [], itertools.count(1)
        s.out = f'/tmp/print/g{grade}u{unit}'; os.makedirs(s.out + '/img', exist_ok=True)
        s.unit = next(x for x in json.load(open(f'{R}/bank/seed/grade-{grade}.json'))['units'] if x['unit'] == unit)
        s.name = s.unit['name']; s.url = f'https://playtownenglish.com/turkiye/{grade}-sinif/{unit}-unite/' # basılır, hiç değişmez: docs/ADDRESSES.md
        for n, u in (('qr', s.url), ('qr_dinleme', s.url + 'dinleme/')): segno.make(u, error='m').save(f'{s.out}/img/{n}.svg', scale=4, border=0, dark='#14213d')
        s.words = [dict(w, pic=s.word(w)) for w in s.unit['words']]; s.by = {w['en']: w['pic'] for w in s.words}
    def flat(s, p, n, solid=False):
        """Beyaz kâğıda yapıştırır, JPEG yapar. solid: gölge kesilen kenarda yumuşakça biter, cisim aynen kalır."""
        if solid:
            a = p.getchannel('A'); w, h = p.size; d = int(w * .1); big = Image.new('L', (w + 2 * d, h + 2 * d), 0); ImageDraw.Draw(big).rectangle((2 * d, 2 * d, w, h), fill=255)
            k = big.filter(ImageFilter.GaussianBlur(d * .5)).crop((d, d, w + d, h + d)); obj = a.point(lambda v: 255 if v > 200 else 0).filter(ImageFilter.MaxFilter(3)); p.putalpha(ImageChops.lighter(ImageChops.multiply(a, k), ImageChops.multiply(a, obj)))
        b = Image.new('RGB', p.size, 'white'); b.paste(p, (0, 0), p); b.thumbnail((900, 900), Image.LANCZOS); b.save(f'{s.out}/img/{n}.jpg', quality=92, subsampling=0); return f'img/{n}.jpg'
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
    def emo(s, n): return s.flat(Image.open(f'{EM}/{n}.png').convert('RGBA'), 'e_' + n)
    def word(s, w):
        if w['id'] in s.emoji: return s.emoji[w['id']] if s.emoji[w['id']].startswith('img/') else s.emo(s.emoji[w['id']])
        return s.art(s.own.get(w['id']) or MAP['ids'].get(w['id']) or MAP['en'][w['en'].lower()])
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
        S = {x['id']: x for x in s.unit['sentences']}; out = []; N = -(-len(pairs) // 4)
        for i in range(0, len(pairs), 4):
            c = ''
            for k, p in pairs[i:i + 4]:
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
