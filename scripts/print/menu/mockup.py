import json,html
R='/home/claude/ai-games'
us=json.load(open(R+'/bank/seed/grade-4.json'))['units'];u4=us[3]
name=lambda u:html.escape(u.get('en') or u.get('name') or u.get('title') or '')
print({k:us[3][k] for k in us[3] if k not in('words','sentences')})
ff=''.join(f"@font-face{{font-family:{n};font-weight:{w};src:url(file://{p}{x}-{w}-normal.woff2);unicode-range:{r}}}" for n,p,ws in (('Andika',R+'/bank/fonts/andika-latin',(400,700)),('Grand',R+'/home/fonts/grandstander-latin',(800,))) for w in ws for x,r in (('-ext','U+0100-02BA'),('','U+0000-00FF,U+0131,U+2000-206F')))
games=[('free-time','Free Time Club'),('secret-friend','Secret Friend'),('match','Word Match'),('wheel','Word Wheel')]
nav=''.join(f'<a class="{"on" if i==0 else ""}">{t}</a>' for i,t in enumerate(['Oyunlar','Kartlar ve Çalışma Kâğıtları','Öğretmenler İçin']))
side='<aside><div class="gr">'+''.join(f'<a class="{"on" if g==4 else ""}">{g}</a>' for g in range(1,6))+'</div><h3>4. Sınıf üniteleri</h3>'+''.join(f'<a class="u {"on" if u["unit"]==4 else ""}"><b>{u["unit"]}</b>{name(u)}</a>' for u in us)+'</aside>'
def body(ph): return f'''<div class="top"><strong>PlayTown English</strong>{'<span class="burger">Menü</span>' if ph else f'<nav>{nav}</nav><a class="en">English</a>'}</div>
<div class="wrap">{'' if ph else side}<main><p class="bc">4. Sınıf › 4. Ünite</p><h1>Free Time</h1><p class="tr">Boş Zaman</p>{'<span class="open">4. Sınıf üniteleri ▾</span>' if ph else ''}
<div class="tabs"><a class="on">Oyunlar</a><a>Kelimeler</a><a>Kartlar</a><a>Çalışma kâğıdı</a></div>
<div class="g">{''.join(f'<div><img src="file://{R}/games/{k}/preview.webp"><b>{t}</b></div>' for k,t in games)}</div></main></div>'''
css=ff+'''*{box-sizing:border-box}body{margin:0;background:#fff;font:400 17px/1.4 Andika;color:#14213d;--k:#12794a}
.top{display:flex;align-items:center;gap:28px;background:#14213d;color:#fff;padding:0 28px;height:68px}.top strong{font:800 24px Grand;padding-top:5px}nav{display:flex;gap:6px;flex:1}nav a{padding:11px 16px;border-radius:8px;font-weight:700}nav .on{background:#fff;color:#14213d}.en{text-decoration:underline}
.wrap{display:flex}aside{width:280px;background:#eef5fb;padding:20px 16px;min-height:732px}.gr{display:flex;gap:6px}.gr a{flex:1;text-align:center;font:800 20px Grand;padding:10px 0 5px;border-radius:8px;background:#fff}.gr .on{background:var(--k);color:#fff}h3{font:800 18px Grand;margin:20px 8px 8px;color:var(--k)}.u{display:flex;gap:10px;padding:10px 10px;border-radius:8px}.u b{width:20px;text-align:right;color:var(--k)}.u.on{background:var(--k);color:#fff;font-weight:700}.u.on b{color:#fff}
main{flex:1;padding:22px 32px}.bc{margin:0;color:#4c5b76}h1{font:800 42px/1.05 Grand;margin:6px 0 0;color:var(--k)}.tr{margin:0 0 14px;color:#4c5b76}.tabs{display:flex;border-bottom:3px solid #c4d9ec;gap:4px;margin-bottom:22px}.tabs a{padding:11px 18px;font-weight:700;color:#4c5b76;white-space:nowrap}.tabs .on{color:var(--k);border-bottom:5px solid var(--k);margin-bottom:-3px}
.g{display:grid;grid-template-columns:1fr 1fr;gap:20px 24px}.g img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:10px;display:block}.g b{font:800 21px Grand;display:block;padding-top:9px}
.ph .top{justify-content:space-between;padding:0 16px;height:60px}.ph .top strong{font-size:20px}.burger{border:2px solid #fff;border-radius:8px;padding:7px 12px;font-weight:700}.ph main{padding:16px}.ph h1{font-size:34px}.open{display:block;border:2px solid var(--k);color:var(--k);font-weight:700;border-radius:8px;padding:11px 14px;margin-bottom:10px}.ph .g{grid-template-columns:1fr}.ph .tabs a{padding:11px 7px;font-size:15px}'''
for n,ph in (('d',0),('p',1)): open(n+'.html','w').write(f'<meta charset=utf-8><style>{css}</style><body class="{"ph" if ph else ""}">{body(ph)}')
