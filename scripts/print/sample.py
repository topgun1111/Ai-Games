# Örnek: 4. sınıf 4. ünite kartları ve çalışma kâğıdı (HTML; PDF'i pdf.mjs yapar)
import json, html, os, segno, sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops
R='/home/claude/ai-games'; HD='/tmp/hd'; OUT='/tmp/print'
e=html.escape
unit=[x for x in json.load(open(R+'/bank/seed/grade-4.json'))['units'] if x['unit']==4][0]
m=json.load(open(R+'/scripts/art/words/map.json'))
def flat(p,n,solid=0):
    """Beyaz kâğıda yapıştırır, JPEG yapar (küçük dosya). solid: gölge kesilen kenarda yumuşakça biter, cisim aynen kalır."""
    if solid:
        a=p.getchannel('A'); w,h=p.size; d=int(w*.1); big=Image.new('L',(w+2*d,h+2*d),0); ImageDraw.Draw(big).rectangle((2*d,2*d,w,h),fill=255)
        k=big.filter(ImageFilter.GaussianBlur(d*.5)).crop((d,d,w+d,h+d)); obj=a.point(lambda v:255 if v>200 else 0).filter(ImageFilter.MaxFilter(3)); p.putalpha(ImageChops.lighter(ImageChops.multiply(a,k),ImageChops.multiply(a,obj)))
    b=Image.new('RGB',p.size,'white'); b.paste(p,(0,0),p); b.thumbnail((900,900),Image.LANCZOS); b.save(f'{OUT}/img/{n}.jpg',quality=92,subsampling=0); return f'img/{n}.jpg'
def clean(n):
    """scripts/art/words/pack.py ile aynı temizlik, baskı boyutunda."""
    o=f'{OUT}/img/b_{n}.png'
    p=Image.open(f'{HD}/{n}.png').convert('RGBA'); a=p.getchannel('A'); w,h=p.size
    k=Image.new('L',p.size,0); d=w*.09; ImageDraw.Draw(k).rounded_rectangle((d,d*.4,w-d,h-d*.6),d,fill=255); k=k.filter(ImageFilter.GaussianBlur(w*.04))
    solid=a.point(lambda v:255 if v>200 else 0).filter(ImageFilter.MaxFilter(3)); a=ImageChops.lighter(ImageChops.multiply(a,k),ImageChops.multiply(a,solid)).point(lambda v:0 if v<6 else v)
    p.putalpha(a); p=p.crop(a.point(lambda v:255 if v>24 else 0).getbbox()); return flat(p,f'b_{n}',solid=150)
def pic(w):
    if 'emoji' in w: k=w['en'].lower().replace(' ','_'); return flat(Image.open(f'{OUT}/img/{k}.png').convert('RGBA'),'e_'+k)
    n=m['ids'].get(w['id'],m['en'].get(w['en'].lower())); return clean(n) if os.path.exists(f'{HD}/{n}.png') else ''
words=[dict(w,pic=pic(w)) for w in unit['words']]; by={w['en']:w for w in words}
miss=[w['en'] for w in words if not w['pic'] or not os.path.exists(OUT+'/'+w['pic'])]; print('eksik resim:',miss)
URL='https://playtownenglish.com/index.php?sinif=4&unite=4'
segno.make(URL,error='m').save(OUT+'/img/qr.svg',scale=4,border=0,dark='#14213d')
F=R+'/bank/fonts/andika-latin'; G=R+'/home/fonts/grandstander-latin'
ff=''.join(f"@font-face{{font-family:{n};font-weight:{w};src:url(file://{p}{x}-{w}-normal.woff2);unicode-range:{r}}}" for n,p,ws in (('Andika',F,(400,700)),('Grand',G,(800,))) for w in ws for x,r in (('-ext','U+0100-02BA,U+1E00-1E9F'),('','U+0000-00FF,U+0131,U+0152-0153,U+2000-206F')))
CSS=ff+"""
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:400 12pt/1.35 Andika;color:#14213d;--kap:#12794a;-webkit-print-color-adjust:exact}
.page{width:210mm;height:297mm;padding:8mm 9mm 7mm;position:relative;break-after:page;overflow:hidden;display:flex;flex-direction:column}
.page:last-child{break-after:auto}
footer{display:flex;justify-content:space-between;align-items:center;font-size:9pt;color:#4c5b76;padding-top:2mm}
footer b{color:#14213d}
.cards{flex:1;display:grid;grid-template-columns:repeat(3,64mm);grid-template-rows:repeat(3,90mm);justify-content:center;align-content:start}
.card{border:.25mm dashed #93a3b8;margin:0 -.25mm -.25mm 0;padding:3mm}
.in{height:100%;border:.9mm solid var(--kap);border-radius:5mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:3mm 2mm 2.5mm;background:#fff}
.in img{width:50mm;height:56mm;object-fit:contain}
.w{font-weight:700;font-size:18pt;line-height:1.1;text-align:center;min-height:15mm;display:grid;place-items:center}
.back .in{justify-content:center;border-color:#c4d9ec}.back .w{font-size:20pt;font-weight:700;padding:0 2mm}
.blank .in{justify-content:flex-end}.blank .w{width:84%;border-bottom:.4mm solid #93a3b8;min-height:11mm}
"""
def page(cells,cls,foot): return f'<section class="page {cls}"><div class="cards">{"".join(cells)}</div>{foot}</section>'
def foot(t): return f'<footer><span><b>4. Sınıf İngilizce · 4. Ünite: Free Time</b> · {t}</span><span>playtownenglish.com</span></footer>'
def front(w): return f'<div class="card"><div class="in"><img src="{w["pic"]}"><div class="w">{e(w["en"])}</div></div></div>' if w else '<div class="card blank"><div class="in"><div class="w"></div></div></div>'
def back(w): return f'<div class="card"><div class="in"><div class="w">{e(w["tr"]) if w else ""}</div></div></div>'
all_=words+[None]*(-len(words)%9); pages=[all_[i:i+9] for i in range(0,len(all_),9)]; N=len(pages)
fr=[page(map(front,p),'',foot(f'Kelime kartları {i+1}/{N}')) for i,p in enumerate(pages)]
bk=[page([back(p[r*3+c]) for r in range(3) for c in (2,1,0)],'back',foot(f'Arka yüz {i+1}/{N}')) for i,p in enumerate(pages)]
H=lambda b,c='':f'<!doctype html><html lang="tr"><meta charset="utf-8"><style>{CSS}{c}</style><body>{b}</body></html>'
open(OUT+'/kart1.html','w').write(H(''.join(fr))); open(OUT+'/kart2.html','w').write(H(''.join(a+b for a,b in zip(fr,bk))))

# ---- çalışma kâğıdı
WS="""
.page{padding:10mm 13mm 7mm}
.top{display:flex;justify-content:space-between;align-items:flex-start;gap:6mm}
h1{font:800 23pt/1.05 Grand;margin:0;color:var(--kap)}.sub{margin:.5mm 0 0;font-size:10.5pt;color:#4c5b76}
.qr{text-align:center;font-size:8pt;line-height:1.15;color:#4c5b76}.qr img{width:19mm;height:19mm;display:block;margin:0 auto 1mm}
.who{display:flex;gap:8mm;margin:2mm 0 0}.who span{flex:1;border-bottom:.35mm solid #14213d;padding-bottom:.5mm}.who span+span{flex:0 0 42mm}
h2{font:800 14pt/1.1 Grand;margin:5mm 0 2.5mm;display:flex;align-items:center;gap:2.5mm}h2 i{font-style:normal;background:var(--kap);color:#fff;border-radius:50%;width:7.5mm;height:7.5mm;display:grid;place-items:center;font-size:12pt;padding-top:.6mm}h2 small{font:400 10pt Andika;color:#4c5b76}
.m{display:grid;grid-template-columns:repeat(6,1fr);gap:2mm}.m div{text-align:center}.m img{width:27mm;height:25mm;object-fit:contain}
.m b{display:block;border:.35mm solid #14213d;border-radius:1.5mm;width:9mm;height:8mm;margin:1mm auto 0;line-height:7.6mm;color:var(--ans,transparent)}
.opts{display:grid;grid-template-columns:repeat(3,1fr);gap:1mm 6mm;margin-top:2.5mm;padding:2mm 4mm;border:.35mm solid #c4d9ec;border-radius:3mm}
.l{display:grid;grid-template-columns:1fr 1fr;gap:2mm 8mm}.l div{display:flex;align-items:center;gap:4mm;font-size:16pt}.l img{width:17mm;height:16mm;object-fit:contain}.l u{text-decoration:none;display:inline-block;width:5.5mm;border-bottom:.45mm solid #14213d;text-align:center;margin:0 .5mm;line-height:1;color:var(--ans,transparent)}
.o{margin:0;padding:0;list-style:none}.o li{margin-bottom:2.2mm}.o span{display:inline-block;border:.35mm solid #93a3b8;border-radius:1.5mm;padding:.2mm 2.4mm;margin-right:1.6mm}.o p{margin:1mm 0 0;height:8.5mm;border-bottom:.35mm solid #14213d;color:var(--ans,transparent);padding-top:1.4mm}
table{border-collapse:collapse;width:100%}td,th{border:.35mm solid #93a3b8;padding:.8mm 3mm;font-weight:400;text-align:left}th{background:#eef5fb;font-weight:700}td:not(:first-child),th:not(:first-child){width:33mm;text-align:center}
td img{width:11mm;height:10mm;object-fit:contain;vertical-align:middle;margin-right:3mm}.box{display:inline-block;width:5mm;height:5mm;border:.4mm solid #14213d;border-radius:1mm;vertical-align:middle}
.key{--ans:#c8202f}.key u,.key .m b{font-weight:700}
footer{margin-top:auto}
"""
A=['play chess','skip rope','go camping','origami','read comics','listen to music']; O=['read comics','origami','go camping','listen to music','play chess','skip rope']
B=[('fly a kite','fly a k*te'),('spinning top','spin*ing t*p'),('puppet show','pup*et sh*w'),('collect stamps','coll*ct st*mps')]
C=[(['like','a','I','kite.','flying'],'I like flying a kite.'),(['chess?','you','playing','Do','like'],'Do you like playing chess?'),(['rope','I','skipping','with','friends.','my','like'],'I like skipping rope with my friends.')]
D=[('fly a kite','flying a kite'),('play hide and seek','playing hide and seek'),('paint','painting')]
def gaps(full,g): return ''.join(f'<u>{f}</u>' if c=='*' else e(c) for f,c in zip(full,g))
for f,g in B: assert len(f)==len(g) and all(a==b or b=='*' for a,b in zip(f,g)),f
for p,s in C: assert sorted(p)==sorted(s.split()) and s in [x['en'] for x in unit['sentences']],s
def sheet(key):
    L='abcdef'
    return f'''<section class="page {'key' if key else ''}">
<div class="top"><div style="flex:1"><h1>Free Time{' – Cevap anahtarı' if key else ''}</h1><p class="sub">4. Sınıf İngilizce · 4. Ünite · Çalışma kâğıdı</p>{'' if key else '<div class="who"><span>Name:</span><span>Class:</span></div>'}</div><div class="qr"><img src="img/qr.svg">Oyunları oyna</div></div>
<h2><i>1</i>Look and match. <small>Resme uyan harfi kutuya yaz.</small></h2>
<div class="m">{''.join(f'<div><img src="{by[w]["pic"]}"><b>{L[O.index(w)]}</b></div>' for w in A)}</div>
<div class="opts">{''.join(f'<span><strong>{L[i]})</strong> {e(w)}</span>' for i,w in enumerate(O))}</div>
<h2><i>2</i>Write the missing letters. <small>Eksik harfleri yaz.</small></h2>
<div class="l">{''.join(f'<div><img src="{by[f]["pic"]}"><span>{gaps(f,g)}</span></div>' for f,g in B)}</div>
<h2><i>3</i>Put the words in order. <small>Kelimeleri sıraya koy, cümleyi yaz.</small></h2>
<ol class="o">{''.join(f'<li>{"".join(f"<span>{e(x)}</span>" for x in p)}<p>{e(s)}</p></li>' for p,s in C)}</ol>
<h2><i>4</i>Ask your friend. <small>Arkadaşına sor, cevabını işaretle.</small></h2>
<table><tr><th>Do you like …?</th><th>Yes, I do.</th><th>No, I don't.</th></tr>{''.join(f'<tr><td><img src="{by[w]["pic"]}">{e(t)}?</td><td><span class="box"></span></td><td><span class="box"></span></td></tr>' for w,t in D)}</table>
{foot('Çalışma kâğıdı' if not key else 'Cevap anahtarı (4. bölümde cevaplar öğrenciye göre değişir)')}</section>'''
open(OUT+'/kagit.html','w').write(H(sheet(0)+sheet(1),WS))
