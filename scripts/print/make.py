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
URL='https://playtownenglish.com/turkiye/4-sinif/4-unite/' # basılır, hiç değişmez: docs/ADDRESSES.md
for n,u in (('qr',URL),('qr_dinleme',URL+'dinleme/')): segno.make(u,error='m').save(f'{OUT}/img/{n}.svg',scale=4,border=0,dark='#14213d')
F=R+'/bank/fonts/andika-latin'; G=R+'/home/fonts/grandstander-latin'
ff=''.join(f"@font-face{{font-family:{n};font-weight:{w};src:url(file://{p}{x}-{w}-normal.woff2);unicode-range:{r}}}" for n,p,ws in (('Andika',F,(400,700)),('Grand',G,(800,))) for w in ws for x,r in (('-ext','U+0100-02BA,U+1E00-1E9F'),('','U+0000-00FF,U+0131,U+0152-0153,U+2000-206F')))
CSS=ff+"""
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;font:400 12pt/1.35 Andika;color:#14213d;--kap:#12794a;-webkit-print-color-adjust:exact}
.page{width:210mm;height:297mm;padding:8mm 9mm 7mm;position:relative;break-after:page;overflow:hidden;display:flex;flex-direction:column}
.page:last-child{break-after:auto}
footer{display:flex;justify-content:space-between;align-items:center;gap:5mm;margin-top:auto;border-top:.6mm solid #d1121f;padding-top:2.5mm;height:24mm;font-size:10.5pt;line-height:1.25;color:#14213d}
footer .url{font:800 25pt/1 Grand;color:#d1121f;padding-top:1.5mm}footer .t{flex:1;text-align:right}footer img{width:20mm;height:20mm}
.cards{flex:1;display:grid;grid-template-columns:repeat(3,64mm);grid-template-rows:repeat(3,84mm);justify-content:center;align-content:start}
.card{border:.25mm dashed #93a3b8;margin:0 -.25mm -.25mm 0;padding:3mm}
.in{height:100%;border:.9mm solid var(--kap);border-radius:5mm;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:3mm 2mm 2.5mm;background:#fff}
.in img{width:50mm;height:52mm;object-fit:contain}
.w{font-weight:700;font-size:18pt;line-height:1.1;text-align:center;min-height:15mm;display:grid;place-items:center}
.back .in{justify-content:center;border-color:#c4d9ec}.back .w{font-size:20pt;font-weight:700;padding:0 2mm}
.blank .in{justify-content:flex-end}.blank .w{width:84%;border-bottom:.4mm solid #93a3b8;min-height:11mm}
"""
def page(cells,cls,foot): return f'<section class="page {cls}"><div class="cards">{"".join(cells)}</div>{foot}</section>'
def foot(t,qr='qr'): return f'<footer><span class="url">playtownenglish.com</span><span class="t"><b>4. Sınıf · 4. Ünite: Free Time</b><br>{t}</span><img src="img/{qr}.svg"></footer>'
def front(w): return f'<div class="card"><div class="in"><img src="{w["pic"]}"><div class="w">{e(w["en"])}</div></div></div>' if w else '<div class="card blank"><div class="in"><div class="w"></div></div></div>'
def back(w): return f'<div class="card"><div class="in"><div class="w">{e(w["tr"]) if w else ""}</div></div></div>'
all_=words+[None]*(-len(words)%9); pages=[all_[i:i+9] for i in range(0,len(all_),9)]; N=len(pages)
fr=[page(map(front,p),'',foot(f'Kelime kartları {i+1}/{N}')) for i,p in enumerate(pages)]
bk=[page([back(p[r*3+c]) for r in range(3) for c in (2,1,0)],'back',foot(f'Arka yüz {i+1}/{N}')) for i,p in enumerate(pages)]
H=lambda b,c='',t='':f'<!doctype html><html lang="tr"><meta charset="utf-8"><title>{t}</title><style>{CSS}{c}</style><body>{b}</body></html>'
open(OUT+'/kart1.html','w').write(H(''.join(fr),t='4. Sınıf İngilizce Free Time Kelime Kartları')); open(OUT+'/kart2.html','w').write(H(''.join(a+b for a,b in zip(fr,bk)),t='4. Sınıf İngilizce Free Time Kelime Kartları (arkası Türkçe)'))

