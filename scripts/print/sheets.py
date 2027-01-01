# Free Time çalışma paketi: 9 öğrenci sayfası, öğretmen sayfası, cevap anahtarı. Her sayfada tek iş, büyük yazı.
from make import *
import random, itertools
def sh(n,k): return flat(Image.open(f'{OUT}/img/{k}.png').convert('RGBA'),'i_'+k)
I={k:sh(0,k) for k in ('happy','sad','star','trophy','flag','ear','pencil','book','speech','people','crayon','lens','go_camping')}
P=lambda w:by[w]['pic']
ING={'fly a kite':'flying a kite','play chess':'playing chess','play table tennis':'playing table tennis','play football':'playing football','read comics':'reading comics','watch cartoons':'watching cartoons','dance':'dancing','sing':'singing','go camping':'going camping','go fishing':'going fishing','listen to music':'listening to music','paint':'painting','draw':'drawing','collect stamps':'collecting stamps','play volleyball':'playing volleyball','play hide and seek':'playing hide and seek','skip rope':'skipping rope','play hopscotch':'playing hopscotch','play with marbles':'playing with marbles','learn English':'learning English','puzzle':'doing puzzles','skateboard':'skateboard','karate':'karate'}
ELIF,CAN=P('skip rope'),P('read comics')
CSS2="""
.page{padding:9mm 13mm 6mm;font-size:16pt;line-height:1.35}
header{display:flex;align-items:center;gap:4mm;margin-bottom:3mm}header>img{width:17mm;height:17mm;object-fit:contain}
h1{font:800 27pt/1 Grand;margin:0;color:var(--kap);padding-top:1.5mm}.q{margin:.5mm 0 0;font-size:15pt;font-weight:700}.q small{font-size:12pt;font-weight:400;color:#4c5b76}
.who{display:flex;gap:7mm;margin-bottom:4mm;font-size:13pt}.who span{flex:1;border-bottom:.4mm solid #14213d}.who span+span{flex:0 0 45mm}
.ln{display:block;height:11mm;border-bottom:.45mm solid #14213d;position:relative}.ln::after{content:"";position:absolute;left:0;right:0;bottom:4.5mm;border-bottom:.25mm dashed #a9bfd4}
.bank{display:flex;flex-wrap:wrap;justify-content:center;gap:1.5mm 7mm;border:.7mm solid var(--kap);border-radius:5mm;padding:2.5mm 5mm;font-weight:700}
.g4{display:grid;grid-template-columns:repeat(2,1fr);gap:10mm 8mm;margin-top:8mm}.g4 div{display:flex;align-items:flex-end;gap:4mm}.g4 img{width:32mm;height:36mm;object-fit:contain}.g4 .ln{flex:1}
h2{font:800 17pt/1.1 Grand;margin:5mm 0 2mm;color:var(--kap)}h2 small{font:400 12pt Andika;color:#4c5b76}
.cw{display:grid;margin:3mm auto 4mm;width:max-content}.cw i{font-style:normal;width:13mm;height:13mm;position:relative}.cw i.c{border:.45mm solid #14213d;margin:0 -.45mm -.45mm 0;background:#fff;display:grid;place-items:center;font:800 18pt Grand}.cw small{position:absolute;left:.9mm;top:.2mm;font:700 9.5pt Andika}
.cl{display:grid;grid-template-columns:repeat(4,1fr);gap:2mm}.cl div{text-align:center;font-weight:700}.cl img{width:34mm;height:28mm;object-fit:contain;display:block;margin:auto}
.talk{display:grid;grid-template-columns:40mm 1fr;gap:5mm;align-items:center;margin-bottom:1mm}.talk.r{grid-template-columns:1fr 40mm}.talk>img{width:40mm;height:42mm;object-fit:contain}.bub{border:.7mm solid var(--kap);border-radius:6mm;padding:3mm 5mm;font-size:17pt;line-height:1.4}.talk.r .bub{border-color:#1d5fbf}
.f6{display:grid;grid-template-columns:repeat(6,1fr);gap:2mm}.f6.t3{grid-template-columns:repeat(3,1fr);gap:4mm 6mm}.f6 div{text-align:center;font-size:12.5pt;line-height:1.15}.f6 b{display:grid;place-items:center;min-height:2.3em}.t3 b{min-height:0}.f6 img{width:27mm;height:23mm;object-fit:contain}.t3 img{width:40mm;height:33mm}
.o{display:block;width:17mm;height:17mm;border:.6mm solid #14213d;border-radius:50%;margin:1.5mm auto 0}.t3 .o{width:21mm;height:21mm}
.tf{display:grid;grid-template-columns:1fr 22mm 22mm;gap:2mm 3mm;align-items:center}.tf u{text-decoration:none;border:.5mm solid #14213d;border-radius:3mm;text-align:center;font-weight:700}
.hint{display:flex;align-items:center;gap:3mm;font-size:14pt}.hint img{width:12mm;height:12mm}
.rule{display:grid;grid-template-columns:repeat(3,1fr);border:.7mm solid var(--kap);border-radius:5mm;padding:2mm;text-align:center}.rule b{color:#d1121f}
.s{display:grid;grid-template-columns:31mm 15mm 1fr;align-items:end;gap:4mm;margin-top:6.5mm}.s>img{width:31mm;height:27mm;object-fit:contain}.s>img+img{width:15mm;height:15mm;margin-bottom:3mm}.s small{display:block;font-size:12.5pt;color:#4c5b76}.s .ex{height:11mm;border-bottom:.45mm solid #14213d;color:#4c5b76;padding-top:1.5mm}
.d{display:grid;grid-template-columns:22mm 1fr;gap:4mm;align-items:center;margin-bottom:2.2mm;width:87%}.d.r{grid-template-columns:1fr 22mm;margin-left:13%}.d img{width:22mm;height:20mm;object-fit:contain}.d p{margin:0;border:.6mm solid #93a3b8;border-radius:5mm;padding:1.8mm 4mm}.d.r p{border-color:#1d5fbf}.d em{color:#d1121f;font-style:normal;font-weight:700}.d small{font-size:11.5pt;color:#4c5b76}.d .bl{display:flex;justify-content:flex-end;align-items:flex-end;height:11mm;border-bottom:.45mm solid #14213d}.d p:has(.bl){padding-bottom:3mm}
table{border-collapse:collapse;width:100%}td,th{border:.45mm solid #14213d;padding:.6mm 3mm;text-align:left}th{background:#e3f2ea}.sv td:first-child{width:26mm;text-align:center;padding:.5mm}.sv td:last-child{width:62mm}.sv img{width:22mm;height:14.5mm;object-fit:contain;display:block;margin:auto}
.bd{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:33mm}.bd div{border:.6mm solid #14213d;margin:0 -.6mm -.6mm 0;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-weight:700;font-size:14pt;line-height:1.1}.bd .p{width:31mm;height:27mm;object-fit:contain;margin:3mm 7mm 0 0}.bd .f{position:absolute;right:1mm;top:1mm;width:10.5mm;height:10.5mm}.bd small{position:absolute;left:1.5mm;top:.5mm;font-size:11pt;color:#4c5b76}.bd .ask{position:absolute;right:1.5mm;top:0;font:800 24pt Grand;color:#1d5fbf}.bd .x{background:#fff3c9}.bd .e{background:#e3f2ea;font:800 20pt Grand;color:var(--kap)}.bd .e img{width:13mm;height:13mm}.bd .ar{position:absolute;font:700 19pt sans-serif;color:#d1121f;z-index:2;background:#fff;border-radius:50%;width:6mm;height:6mm;line-height:5.6mm}
.how{display:grid;grid-template-columns:repeat(3,1fr);gap:4mm;margin-bottom:3mm;font-size:13.5pt;line-height:1.2}.how span{display:flex;align-items:center;gap:2mm}.how img{width:11mm;height:11mm}.how b{font:800 22pt Grand;color:#1d5fbf;width:11mm;text-align:center}
.draw{border:.7mm dashed #93a3b8;border-radius:6mm;height:97mm;padding:2mm 4mm;color:#93a3b8;font-size:13pt}
.wr p{margin:0;display:flex;align-items:flex-end;gap:1mm;height:14.5mm;font-size:18pt}.wr p i{flex:1;margin-left:1mm;border-bottom:.45mm solid #14213d}
.can div{display:flex;align-items:center;justify-content:space-between;margin-top:1mm}.can svg{width:10mm;height:10mm;margin-left:1.5mm}
.tr{font-size:12pt;line-height:1.34}.tr table{font-size:12pt}.tr td,.tr th{border-width:.3mm;padding:1.1mm 2.5mm;vertical-align:top}.tr h2{font-size:15pt;margin:3.5mm 0 1.5mm}.tr p{margin:0 0 1.2mm}.tr ol{margin:0;padding-left:6mm}
.key{font-size:12.5pt;line-height:1.35}.key h2{font-size:14pt;margin:3mm 0 1mm}.key p{margin:0}.key .cw i{width:7mm;height:7mm}.key .cw i.c{font-size:11pt;color:#d1121f}.key .cw small{display:none}.two{display:grid;grid-template-columns:1fr 1fr;gap:0 8mm}
"""
WHO='<div class="who"><span>Name:</span><span>Class:</span></div>'
pn=itertools.count(1)
def pg(icon,title,en,tr,body,who=True,cls='',t=None,qr='qr'): return f'<section class="page {cls}"><header><img src="{icon}"><div><h1>{title}</h1><p class="q">{en} <small>{tr}</small></p></div></header>{WHO if who else ""}{body}{foot(t or f"Çalışma kâğıdı {next(pn)}",qr)}</section>'
IM=lambda w:f'<img src="{P(w)}">'
pages=[]
# 1 kelime yazma
W1=['play chess','go fishing','skip rope','collect stamps','paint','go camping','play hopscotch','listen to music']; B1=['collect stamps','go camping','listen to music','paint','play chess','play hopscotch','skip rope','go fishing']
assert sorted(W1)==sorted(B1)
pages.append(pg(I['pencil'],'Free time words','Look and write.','Resme bak, kelimeyi yaz.',f'<div class="bank">{"".join(f"<span>{w}</span>" for w in B1)}</div><div class="g4">{"".join(f"<div>{IM(w)}<span class=ln></span></div>" for w in W1)}</div>'))
# 2 bulmaca
CW={'KITE':'fly a kite','CHESS':'play chess','ORIGAMI':'origami','PUZZLE':'puzzle','MARBLES':'marbles','KARATE':'karate','SKATEBOARD':'skateboard','COMICS':'read comics'}
def build():
    best=None
    for seed in range(4000):
        r=random.Random(seed); ws=sorted(CW,key=lambda w:-len(w)+r.random()*5); G={}; pl=[]
        def ok(w,x,y,d):
            n=0
            if (x-(d==0),y-(d==1)) in G or (x+(d==0)*len(w),y+(d==1)*len(w)) in G: return 0
            for i,c in enumerate(w):
                X,Y=x+(d==0)*i,y+(d==1)*i
                if (X,Y) in G:
                    if G[X,Y]!=c: return 0
                    n+=1
                elif any(q in G for q in (((X,Y-1),(X,Y+1)) if d==0 else ((X-1,Y),(X+1,Y)))): return 0
            return n
        def put(w,x,y,d):
            for i,c in enumerate(w): G[x+(d==0)*i,y+(d==1)*i]=c
            pl.append((w,x,y,d))
        put(ws[0],0,0,0); fail=False
        for w in ws[1:]:
            o=[(x-(d==0)*i,y-(d==1)*i,d) for (x,y),c in G.items() for i,k in enumerate(w) if k==c for d in (0,1)]; o=[p for p in o if ok(w,*p)]
            if not o: fail=True;break
            def size(p): 
                xs=[a for a,_ in G]+[p[0],p[0]+(p[2]==0)*(len(w)-1)]; ys=[b for _,b in G]+[p[1],p[1]+(p[2]==1)*(len(w)-1)]; return (max(xs)-min(xs)+1)*1.0+(max(ys)-min(ys)+1)*1.5+r.random()
            put(w,*min(o,key=size))
        if fail: continue
        xs=[a for a,_ in G]; ys=[b for _,b in G]; W,H_=max(xs)-min(xs)+1,max(ys)-min(ys)+1
        if W<=14 and (best is None or H_*1.5+W<best[0]): best=(H_*1.5+W,W,H_,{(a-min(xs),b-min(ys)):c for (a,b),c in G.items()},[(w,x-min(xs),y-min(ys),d) for w,x,y,d in pl])
    return best
_,cw,ch,G,pl=build(); print('bulmaca',cw,ch,pl)
num={};
for w,x,y,d in sorted(pl,key=lambda p:(p[2],p[1])): num.setdefault((x,y),len(num)+1)
def grid(key): return f'<div class="cw" style="grid-template-columns:repeat({cw},auto)">'+''.join((f'<i class="c">{f"<small>{num[x,y]}</small>" if (x,y) in num else ""}{G[x,y] if key else ""}</i>' if (x,y) in G else '<i></i>') for y in range(ch) for x in range(cw))+'</div>'
clue=sorted(pl,key=lambda p:(num[p[1],p[2]],p[3]))
AR='<svg viewBox="0 0 20 20" width="5mm" height="5mm" style="vertical-align:-.6mm{}"><path d="M2 10h14M11 4l6 6-6 6" fill="none" stroke="#d1121f" stroke-width="3"/></svg>'
pages.append(pg(I['lens'],'Crossword','Look at the pictures. Do the puzzle.','Resimlere bak, bulmacayı çöz.',grid(0)+f'<div class="cl">{"".join(f"<div>{IM(CW[w])}{num[x,y]} {AR.format("" if d==0 else ";transform:rotate(90deg)")}</div>" for w,x,y,d in clue)}</div><h2>What do you like? <small>İki cümle yaz.</small></h2><p style="margin:0;color:#4c5b76">I like playing with marbles.</p><span class="ln"></span><span class="ln"></span>'))
# 3 okuma
def faces(ws): return ''.join(f'<div>{IM(w)}<b>{ING[w]}</b><span class="o"></span></div>' for w in ws)
TF=[('Elif likes skipping rope.',1),('Elif likes playing chess.',0),('Can likes reading comics.',1),('Can likes dancing.',0)]
pages.append(pg(I['book'],'Elif and Can','Read.','Oku.',f'''<div class="talk"><img src="{ELIF}"><div class="bub">Hi! I'm <b>Elif</b>. I like skipping rope with my friends. I like listening to music, but I don't like playing chess.</div></div>
<div class="talk r"><div class="bub">Hello! I'm <b>Can</b>. I like reading comics and doing puzzles. I like playing football, but I don't like dancing.</div><img src="{CAN}"></div>
<h2>Draw a happy or a sad face. <small>Seviyorsa gülen, sevmiyorsa üzgün yüz çiz.</small></h2>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:6mm"><div><b>Elif</b><div class="f6" style="grid-template-columns:repeat(3,1fr)">{faces(['skip rope','listen to music','play chess'])}</div></div><div><b>Can</b><div class="f6" style="grid-template-columns:repeat(3,1fr)">{faces(['puzzle','play football','dance'])}</div></div></div>
<h2>True or false? <small>Doğru mu, yanlış mı? Yuvarlak içine al.</small></h2><div class="tf">{"".join(f"<span>{i+1}. {s}</span><u>True</u><u>False</u>" for i,(s,_) in enumerate(TF))}</div>'''))
# 4 dinleme
L1=[('fly a kite',1),('play table tennis',0),('go fishing',0),('go camping',1),('paint',1),('play volleyball',0)]
pages.append(pg(I['ear'],'Listening','Listen. Draw a happy or a sad face.','Dinle, yüzü çiz.',f'''<div class="hint"><img src="{I['happy']}">Yes, I do. &nbsp;&nbsp;<img src="{I['sad']}">No, I don't.</div>
<div class="f6 t3" style="margin-top:4mm">{"".join(f'<div>{IM(w)}<b style="font-size:15pt">{i+1}. {ING[w]}</b><span class="o"></span></div>' for i,(w,_) in enumerate(L1))}</div>
<h2>Listen and write 1, 2 or 3. <small>Dinle, sırasını kutuya yaz.</small></h2>
<div style="display:grid;gap:3mm">{"".join(f'<div style="display:flex;gap:5mm;align-items:center"><span style="width:14mm;height:14mm;border:.6mm solid #14213d;border-radius:3mm"></span><span class="bub" style="flex:1;padding:2mm 5mm">{s}</span></div>' for s in ("Pardon me?","Slowly, please.","Can you say that again, please?"))}</div>''',qr='qr_dinleme'))
# 5 cümle yazma
S5=[('read comics',1),('play football',0),('watch cartoons',1),('skip rope',0),('dance',1),('collect stamps',0)]
sent=lambda w,l:f"I {'like' if l else chr(100)+'on'+chr(39)+'t like'} {ING[w]}."
pages.append(pg(I['pencil'],'I like, I don\'t like','Look and write sentences.','Resme ve yüze bak, cümleyi yaz.',f'''<div class="rule"><span>play → play<b>ing</b></span><span>danc<s>e</s> → danc<b>ing</b></span><span>skip → skip<b>ping</b></span></div>
{"".join(f'<div class="s">{IM(w)}<img src="{I["happy" if l else "sad"]}"><div><small>{w}</small>'+(f'<div class="ex">{e(sent(w,l))}</div>' if i==0 else '<span class="ln"></span>')+'</div></div>' for i,(w,l) in enumerate(S5))}'''))
# 6 diyalog
BK=["No, I don't.","Pardon me?","Yes, I do.","Can you say that again, please?"]
D6=[(0,'Do you like <em>doing puzzles</em>?'),(1,('Efendim?','','Pardon me?')),(0,'Do you like <em>doing puzzles</em>?'),(1,('Evet, severim.',' What do you like, Can?','Yes, I do.')),(0,'I like <em>playing table tennis</em>.'),(1,('Tekrar söyleyebilir misin, lütfen?','','Can you say that again, please?')),(0,'Yes, of course. I like <em>playing table tennis</em>. Do you like <em>playing table tennis</em>?'),(1,('Hayır, sevmem.','',"No, I don't."))]
def line6(w,x):
    b=x if isinstance(x,str) else f'<span class="bl"><small>{x[0]}</small></span>{x[1]}'
    return f'<div class="d r"><p>{b}</p><img src="{ELIF}"></div>' if w else f'<div class="d"><img src="{CAN}"><p>{b}</p></div>'
pages.append(pg(I['speech'],'Can you say that again?','Complete the dialogue.','Diyaloğu tamamla.',f'<div class="bank" style="margin-bottom:3.5mm;font-size:15pt">{"".join(f"<span>{s}</span>" for s in BK)}</div>'+''.join(line6(*x) for x in D6)+'<p style="margin:2mm 0 0;font-size:14.5pt"><b>Act it out with a friend.</b> Change the <b style="color:#d1121f">red</b> words. <small style="font-size:12pt;color:#4c5b76">Kırmızı yerleri değiştir.</small></p>'))
# 7 anket
S7=['fly a kite','play chess','sing','go fishing','play hide and seek','draw','watch cartoons','play volleyball']
pages.append(pg(I['people'],'Find a friend','Ask your classmates. Write a name.','"Yes, I do." diyenin adını yaz.',f'''<table class="sv"><tr><th></th><th>Do you like …?</th><th>Yes, I do!</th></tr>{"".join(f'<tr><td>{IM(w)}</td><td>{ING[w]}?</td><td></td></tr>' for w in S7)}</table>
<h2>Write about three friends. <small>Üç arkadaşını yaz.</small></h2><p style="margin:0;color:#4c5b76">Ayşe likes flying a kite.</p><span class="ln"></span><span class="ln"></span><span class="ln"></span>'''))
# 8 zar oyunu
Q=['S',('fly a kite',1),('play chess',0),('dance','?'), ('read comics',1),'Go forward 2!',('go camping','?'),('play football',0), ('listen to music',1),('skip rope','?'),'Mime it! Your friends guess.',('collect stamps',0), ('sing','?'),('go fishing',1),'Miss a turn!',('paint',0), ('watch cartoons','?'),('play hopscotch',1),('play table tennis',0),'Go back 3!', ('play hide and seek',1),('play volleyball','?'),('draw',0),'F']
def sq(i,x):
    r,c=divmod(i,4); pos=(5-r)*4+(c if r%2==0 else 3-c); last=c==3
    arrow='' if x=='F' else f'<span class="ar" style="{"top:-3.3mm;left:calc(50% - 3mm)" if last else ("right:-3.3mm" if r%2==0 else "left:-3.3mm")+";top:calc(50% - 3mm)"}">{"↑" if last else "→" if r%2==0 else "←"}</span>'
    if x in 'SF' if isinstance(x,str) else False: h=f'<div class="e">{"START" if x=="S" else "FINISH"}<img src="{'img/flag.png' if x=="S" else 'img/trophy.png'}">{arrow}</div>'
    elif isinstance(x,str): h=f'<div class="x"><small>{i}</small>{x}{arrow}</div>'
    else: h=f'<div><small>{i}</small><img class="p" src="{P(x[0])}">'+('<span class="ask">?</span>' if x[1]=='?' else f'<img class="f" src="img/{'happy' if x[1] else 'sad'}.png">')+arrow+'</div>'
    return pos,h
pages.append(pg(P('board game'),'Free time race','Roll the dice and speak!','Zar at, karedeki cümleyi söyle.',f'''<div class="how"><span><img src="{I['happy']}">I like flying a kite.</span><span><img src="{I['sad']}">I don't like playing chess.</span><span><b>?</b>Do you like dancing?</span></div><div class="bd">{"".join(h for _,h in sorted(sq(i,x) for i,x in enumerate(Q)))}</div>''',who=False))
# 9 yazma
ST='<svg viewBox="0 0 24 24"><path d="M12 2l3 6.6 7 .8-5.200 4.800 1.400 7L12 17.700 5.800 21.200l1.400-7L2 9.400l7-.8z" fill="none" stroke="#14213d" stroke-width="1.400" stroke-linejoin="round"/></svg>'
pages.append(pg(I['crayon'],'My free time','Draw and write about you.','Kendini çiz ve yaz. Panoya asabilirsin.',f'''<div class="draw">This is me!</div><div class="wr"><p>My name is <i></i>.</p><p>I like <i></i> and <i></i>.</p><p>I like <i></i>, but I don't like <i></i>.</p><p>My favourite game is <i></i>.</p></div>
<h2>I can … <small>Kendine göre yıldızları boya.</small></h2><div class="can">{"".join(f"<div><span>{s}</span><span style='white-space:nowrap'>{ST*3}</span></div>" for s in ("say ten free time activities.","ask “Do you like …?” and answer.","say “Slowly, please.” when I don’t understand."))}</div>''',who=False))
# öğretmen
T=[('1','Free time words','10 dk','Önce resimleri gösterip kelimeleri birlikte söyleyin, sonra yazsınlar. Hızlı bitiren, kelimeyi bir de cümlede kullansın.'),('2','Crossword','10 dk','İkili çalışma. Zorlananlar için kelimeleri tahtaya karışık yazın: kite, chess, origami, puzzle, marbles, karate, skateboard, comics.'),('3','Elif and Can','15 dk','İlk okuyuşta yalnız yüzleri çizsinler, ikinci okuyuşta True/False. Sonra iki öğrenci metinleri sesli okusun.'),('4','Listening','10 dk','Aşağıdaki metni iki kez okuyun. Soruları doğal hızda, cevapları farklı bir sesle söyleyin.'),('5','I like, I don\'t like','15 dk','Önce üstteki -ing kuralını tahtada örnekleyin. İlk cümle örnektir.'),('6','Can you say that again?','15 dk','Diyalog tamamlanınca ikili canlandırma: kırmızı yerlere yeni etkinlikler koysunlar.'),('7','Find a friend','15 dk','Sınıfta dolaşarak. Her isim bir kez yazılır, Türkçe konuşan yerine oturur. Sonunda birkaç cümle sınıfa okunur.'),('8','Free time race','20 dk','3-4 kişilik gruplar, bir zar, kişi başına bir silgi ya da düğme. Soru işaretli karede sağdaki arkadaşına sorar. Cümle yanlışsa eski karesine döner.'),('9','My free time','20 dk','Ünite sonu ürünü. Panoda sergilenebilir ya da ürün dosyasına konabilir.')]
SC=[('fly a kite',"Yes, I do. It's fun!"),('play table tennis',"No, I don't."),('go fishing',"No, I don't."),('go camping','Yes, I do.'),('paint','Yes, I do. I love it.'),('play volleyball',"No, I don't.")]
for (w,l),(w2,a) in zip(L1,SC): assert w==w2 and a.startswith('Yes' if l else 'No')
pages.append(pg(I['book'],'Öğretmen sayfası','Free Time','4. sınıf, 4. ünite. Sayfalar ayrı ayrı da kullanılabilir.',f'''<table><tr><th>No</th><th>Sayfa</th><th>Süre</th><th>Derste nasıl kullanılır?</th></tr>{"".join(f'<tr><td>{a}</td><td><b>{b}</b></td><td style="white-space:nowrap">{c}</td><td>{d}</td></tr>' for a,b,c,d in T)}</table>
<h2>Dinleme metni (4. sayfa)</h2><div class="two"><div><p><b>Birinci bölüm</b></p><ol>{"".join(f"<li>Do you like {ING[w]}? – {a}</li>" for w,a in SC)}</ol></div><div><p><b>İkinci bölüm</b></p><ol><li>Do you like watching cartoons? (çok hızlı okuyun) – Slowly, please. – Do you … like … watching … cartoons? – Yes, I do.</li><li>Do you like playing with marbles? – Can you say that again, please? – Yes, of course. Do you like playing with marbles? – No, I don't.</li><li>Do you like singing? – Pardon me? – Do you like singing? – Yes, I do.</li></ol></div></div>''',who=False,cls='tr',t='Öğretmen sayfası'))
fc=lambda l:'gülen yüz' if l else 'üzgün yüz'
pages.append(pg(I['star'],'Cevap anahtarı','Free Time','4. sınıf, 4. ünite',f'''<h2>1. Free time words</h2><p>Soldan sağa: {", ".join(W1)}.</p><h2>2. Crossword</h2>{grid(1)}
<h2>3. Elif and Can</h2><p><b>Elif:</b> skipping rope: gülen, listening to music: gülen, playing chess: üzgün. <b>Can:</b> doing puzzles: gülen, playing football: gülen, dancing: üzgün.</p><p>{", ".join(f"{i+1} {'True' if t else 'False'}" for i,(_,t) in enumerate(TF))}.</p>
<h2>4. Listening</h2><p>{", ".join(f"{i+1} {fc(l)}" for i,(_,l) in enumerate(L1))}.</p><p>Pardon me? <b>3</b>, Slowly, please. <b>1</b>, Can you say that again, please? <b>2</b></p>
<div class="two"><div><h2>5. I like, I don't like</h2>{"".join(f"<p>{i+1}. {e(sent(w,l))}</p>" for i,(w,l) in enumerate(S5))}</div><div><h2>6. Can you say that again?</h2>{"".join(f"<p>{e(x[2])}</p>" for _,x in D6 if not isinstance(x,str))}</div></div>
<h2>7, 8, 9</h2><p>Cevaplar öğrenciye göre değişir. 7. sayfada cümlelerin <b>likes</b> ile kurulduğuna bakın.</p>''',who=False,cls='key',t='Cevap anahtarı'))
open(OUT+'/kagit.html','w').write(H(''.join(pages),CSS2,'4. Sınıf İngilizce Free Time Çalışma Kâğıdı'))
