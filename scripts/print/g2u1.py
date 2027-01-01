"""2. sınıf 1. ünite: School Life. 11 etkinlik, öğretmen sayfası, cevap anahtarı; kelime ve cümle kartları."""
from lib import *
import math
def flag(path, outline=False):
    """Türk bayrağı, kanundaki oranlarla (G=100). outline: boyama için yalnız çizgi."""
    pt = lambda cx, r, n: ' '.join(f'{cx + q * math.cos(a):.2f},{50 + q * math.sin(a):.2f}' for i in range(10) for a in [math.pi + i * math.pi / 5] for q in [r if i % 2 == 0 else r * .381966])
    red, wh, st = ('#fff', '#fff', 'stroke="#14213d" stroke-width=".9" stroke-linejoin="round"') if outline else ('#E30A17', '#fff', '')
    x1, x2 = 50, 56.25; r1, r2 = 25, 20; d = x2 - x1; a = (r1 * r1 - r2 * r2 + d * d) / (2 * d); h = math.sqrt(r1 * r1 - a * a); X = x1 + a
    moon = f'<path d="M{X:.2f} {50 - h:.2f}A{r1} {r1} 0 1 0 {X:.2f} {50 + h:.2f}A{r2} {r2} 0 1 1 {X:.2f} {50 - h:.2f}z" fill="{wh}" {st}/>'
    sx = x2 - r2 + 100 / 3 + 12.5
    open(path, 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 152 102"><rect width="150" height="100" fill="{red}" {st}/>{moon}<polygon points="{pt(sx, 12.5, 5)}" fill="{wh}" {st}/></svg>')
os.makedirs('/tmp/print/g2u1/img', exist_ok=True); flag('/tmp/print/g2u1/img/flag.svg'); flag('/tmp/print/g2u1/img/flag_boya.svg', True)
K = Pack(2, 1, own={'g2u1-w01': 'teacher_class', 'g2u1-w06': 'boy_full', 'g2u1-w07': 'girl_full', 'g2u1-w10': 'canteen', 'g2u1-w11': 'school_canteen', 'g2u1-w14': 'school_garden'},
         emoji={'g2u1-w15': 'playground-slide', 'g2u1-w31': 'school', 'g2u1-w32': 'toilet', 'g2u1-w36': 'bus', 'g2u1-w40': 'img/flag.svg', 'g2u1-w41': 'party-popper'})
B = K.by; I = {k: K.emo(k) for k in ('scissors', 'magnifying-glass-tilted-left', 'spiral-calendar', 'ear', 'speech-balloon', 'busts-in-silhouette', 'pencil', 'open-book', 'star', 'game-die', 'crayon', 'input-latin-letters', 'grinning-face-with-big-eyes')}
ELIF, CAN = K.art('schoolgirl'), B['pupil']
im = lambda w, c='': f'<img class="{c}" src="{B[w]}">'
K.cards()
B['headmaster'], B['headmistress'] = K.art('headmaster_solo'), K.art('headmistress_solo') # küçük resimde ayırt edilsin
K.talk_cards([(f'g2u1-s{n:02}', p) for n, p in ((3, ELIF), (2, B['friend']), (5, CAN), (6, B['headmistress']), (7, B['classroom']), (8, B['library']), (9, B['headmaster']), (23, B['teacher']), (25, B['school bus']), (13, B['Monday']), (26, B['Thursday']), (15, B['Republic Day']), (28, B["National Sovereignty and Children's Day"]), (17, B['lunch hall']), (20, B['school']), (22, B['tomorrow']))])
P = []
bank = lambda ws, st='': f'<div class="bank" style="{st}">{"".join(f"<span>{w}</span>" for w in ws)}</div>'
# 1
W1 = ['headmaster', 'girl', 'teacher', 'school nurse', 'friend', 'librarian', 'pupil', 'headmistress']; B1 = ['teacher', 'pupil', 'friend', 'girl', 'headmaster', 'headmistress', 'librarian', 'school nurse']; assert sorted(W1) == sorted(B1)
P.append(K.page(I['pencil'], 'Who\'s this?', 'Look and write.', 'Resme bak, kelimeyi yaz.', bank(B1) + f'<div class="g4">{"".join(f"<div>{im(w)}{LN}</div>" for w in W1)}</div>'))
# 2
W2 = ['classroom', 'library', 'canteen', 'garden', 'playground', 'school']; N2 = 11
G, A = search(W2, N2, 7); hit = {c for v in A.values() for c in v}
ws = lambda key: f'<div class="ws" style="grid-template-columns:repeat({N2},auto)">{"".join(f"<i class={chr(97) if key and (x, y) in hit else chr(98)}>{G[x, y]}</i>" for y in range(N2) for x in range(N2))}</div>'
P.append(K.page(I['magnifying-glass-tilted-left'], 'Places at school', 'Find six words. Write.', 'Altı kelimeyi bul (→ ve ↓), sonra resmin altına yaz.', ws(0) + f'<div class="g3">{"".join(f"<div>{im(w)}{LN}</div>" for w in ("library", "playground", "garden", "classroom", "school", "canteen"))}</div>'))
# 3
S3 = [('teacher', 'The teacher', 'sports hall'), ('girl', 'The girl', 'library'), ('headmaster', 'The headmaster', 'classroom'), ('boy', 'The boy', "teacher's room"), ('school nurse', 'The school nurse', 'canteen'), ('headmistress', 'The headmistress', 'garden')]
P.append(K.page(I['scissors'], 'Where are they?', 'Read, cut and glue.', 'Oku, kişileri kes, doğru yere yapıştır.', f'''<div class="rd">{"".join(f"<span>{i + 1}. {a} is in the {p}.</span>" for i, (_, a, p) in enumerate(S3))}</div>
<div class="rooms">{"".join(f"<div>{im(w)}<i></i></div>" for w in ("garden", "classroom", "library", "sports hall", "teacher's room", "canteen"))}</div><div class="cut">{"".join(f"<div>{im(w)}</div>" for w in ("boy", "headmistress", "teacher", "headmaster", "girl", "school nurse"))}</div>'''))
# 4
D = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']; DC = ['#1f6fd0', '#f08224', '#22a045', '#8746b5', '#ee3069', '#1ba39c', '#f2ab1f']; GIVE = ('Monday', 'Friday')
cal = ('Wednesday', 'Sunday', 'Tuesday')
P.append(K.page(I['spiral-calendar'], 'Days of the week', 'Write the days on the train.', 'Trendeki eksik günleri sırayla yaz.', bank(['Sunday', 'Wednesday', 'Saturday', 'Tuesday', 'Thursday']) + f'''<div class="week"><div class="eng">The week<br>train</div>{"".join(f'<div style="--c:{c}"><small>{i + 1}</small>{d if d in GIVE else LN}</div>' for i, (d, c) in enumerate(zip(D, DC)))}</div>
<h2>What day is it today? <small>Takvime bak, günü yaz.</small></h2><div class="cal">{"".join(f'<div>{im(d)}<p>It’s</p>{LN}<p>today.</p></div>' for d in cal)}</div>
<h2>Think and write. <small>Düşün ve yaz.</small></h2><div class="say"><p>It’s Friday today. Tomorrow is {LN}.</p><p>It’s Sunday today. Tomorrow is {LN}.</p></div>'''))
# 5
L1 = ['library', 'playground', 'sports hall', 'lunch hall', 'garden', 'classroom']; L1b = ['garden', 'lunch hall', 'library', 'classroom', 'sports hall', 'playground']
L2 = [('girl', 'canteen'), ('headmaster', 'library'), ('teacher', 'sports hall'), ('boy', "teacher's room")]
L3 = [(('Tuesday', 'Thursday', 'Sunday'), 'Thursday'), (('Saturday', 'Sunday', 'Monday'), 'Sunday'), (('Friday', 'Wednesday', 'Tuesday'), 'Tuesday')]
P.append(K.page(I['ear'], 'Listening', 'Listen to your teacher.', 'Öğretmenini dinle.', f'''<h2 style="margin-top:0">1. Listen and number. <small>Dinle, sırasını kutuya yaz.</small></h2><div class="num">{"".join(f"<div>{im(w)}<i></i></div>" for w in L1b)}</div>
<h2>2. Where are they? Listen and match. <small>Dinle, çizgiyle birleştir.</small></h2><div class="join">{"".join(f"<div>{im(w)}<i></i></div>" for w in ("boy", "girl", "teacher", "headmaster"))}</div><div class="gap"></div><div class="join">{"".join(f"<div><i></i>{im(w)}</div>" for w in ("library", "teacher's room", "canteen", "sports hall"))}</div>
<h2>3. What day is it today? Listen and circle. <small>Günü işaretle.</small></h2><div class="days">{"".join(f"<b>{i + 1}.</b>" + "".join(f"<u>{d}</u>" for d in o) for i, (o, _) in enumerate(L3))}</div>''', qr='qr_dinleme'))
# 6
D6 = [(0, 'Hello! What’s your name?'), (1, ('Benim adım Elif.', 'My name is Elif.', 'And you?')), (0, 'My name is Can.'), (1, ('Tanıştığımıza memnun oldum!', 'Nice to meet you!', '')), (0, ('Ben de memnun oldum!', 'Nice to meet you, too!', 'How are you?')), (1, ('İyiyim, teşekkürler!', 'I’m fine, thanks!', '')), (0, 'Can I sit here?'), (1, ('Tabii!', 'Sure!', ''))]
B6 = ['Sure!', 'Nice to meet you!', 'My name is Elif.', 'I’m fine, thanks!', 'Nice to meet you, too!']; assert sorted(B6) == sorted(x[1] for _, x in D6 if not isinstance(x, str))
def line(w, x):
    b = x if isinstance(x, str) else f'<span class="bl"><small>{x[0]}</small></span>{x[2]}'
    return f'<div class="d r"><p>{b}</p><img src="{ELIF}"></div>' if w else f'<div class="d"><img src="{CAN}"><p>{b}</p></div>'
P.append(K.page(I['speech-balloon'], 'Nice to meet you!', 'Complete the dialogue.', 'Cümleleri yaz, sonra canlandır.', bank(B6, 'margin-bottom:3mm;font-size:15pt') + ''.join(line(*x) for x in D6), cls='dia'))
# 7
P.append(K.page(I['busts-in-silhouette'], 'My friends', 'Ask five friends. Write their names.', 'Sor, yaz, işaretle.', f'''<div class="ask2"><img src="{CAN}"><div class="bub">What’s your name?<br>How are you?</div><div class="bub">My name is Elif.<br>I’m fine, thanks!</div><img src="{ELIF}"></div>
<table class="sv" style="margin-top:3mm"><tr><th></th><th>What’s your name?</th><th style="text-align:center">How are you?</th></tr>{"".join(f'<tr><td>{i}</td><td></td><td>☐ I’m fine, thanks!</td></tr>' for i in range(1, 6))}</table>
<h2>Draw three friends. Show and say. <small>Çiz, adını yaz, sınıfa tanıt: “This is Ayşe.”</small></h2><div class="fr">{"".join(f"<div><i></i><p>This is {LN}.</p></div>" for _ in range(3))}</div>'''))
# 8
W8 = [('boy', '_oy'), ('flag', 'fl_g'), ('school bus', 'school _us'), ('library', 'li_rary'), ('garden', 'g_rden'), ('canteen', 'c_nteen'), ('playground', 'pl_yground'), ('celebrate', 'cele_rate'), ('Saturday', 'S_turday')]
for w, x in W8: assert w in [x.replace('_', c) for c in 'ab'], w
S8 = [('name', 1), ('thanks', 0), ('canteen', 0), ('playground', 1), ('today', 1), ('happy', 0)]
S8 = [('name', 1), ('thanks', 0), ('canteen', 0), ('playground', 1), ('today', 1), ('and', 0)]
P.append(K.page(I['input-latin-letters'], 'a or b?', 'Look, say and write a or b.', 'Kelimeyi söyle, eksik harfi yaz.', f'''<div class="ab">{"".join(f"<div>{im(w)}<b>{x.replace('_', '<u></u>')}</b></div>" for w, x in W8)}</div>
<h2>Listen to the “a”. <small>Kelimeyi sesli söyle. “a” hangisine benziyor? Oraya yaz.</small></h2>{bank([w for w, _ in S8])}
<div class="bag"><div><b>a</b> as in fl<b>a</b>g{LN * 3}</div><div><b>a</b> as in d<b>a</b>y{LN * 3}</div></div>'''))
# 9
H = {'Republic Day': '29 October', "National Sovereignty and Children's Day": '23 April', 'Commemoration of Atatürk, Youth and Sports Day': '19 May', 'Democracy and National Unity Day': '15 July', 'Victory Day': '30 August', 'Eid al-Fitr': '', 'Festival of Sacrifice': ''}
L9 = ['Victory Day', "National Sovereignty and Children's Day", 'Eid al-Fitr', 'Republic Day', 'Democracy and National Unity Day', 'Festival of Sacrifice', 'Commemoration of Atatürk, Youth and Sports Day']; R9 = list(H); R9 = [R9[i] for i in (1, 6, 0, 4, 2, 5, 3)]; assert sorted(L9) == sorted(R9) and all(a != b for a, b in zip(L9, R9))
P.append(K.page(K.art('republic_day'), 'Special days', 'Look, read and match.', 'Resimdeki ipuçlarına bak, çizgiyle birleştir.', f'''<div class="ma">{"".join(f"{im(a)}<i></i><span></span><i></i><p>{b}<small>{H[b]}</small></p>" for a, b in zip(L9, R9))}</div>
<h2>Colour the flag. Write. <small>Bayrağı boya, en sevdiğin bayramı yaz.</small></h2><div class="fl"><img src="img/flag_boya.svg"><div class="say"><p>It’s</p>{LN}<p style="justify-content:flex-end">today. Hurray!</p></div></div>'''))
# 10
Q = ['S', ('library', 1), ('teacher', 1), ('Monday', 1), ('garden', 1), 'Say “Hello!” to a friend.', ('headmistress', 1), ('canteen', 1), ('Thursday', 1), ('sports hall', 1), 'Go forward 2!', ('librarian', 1), ('classroom', 1), ('headmaster', 1), 'Say the days of the week.', ('Sunday', 1), ("teacher's room", 1), 'Miss a turn!', ('school nurse', 1), ('Friday', 1), ('playground', 1), 'Go back 3!', ('lunch hall', 1), 'F']
ASK = {4, 9, 16, 11}
show = lambda x: im(x[0], 'p') + ('<span class="ask">?</span>' if Q.index(x) in ASK else '')
P.append(K.page(I['game-die'], 'School race', 'Roll the dice and speak!', 'Zar at, karedeki resmin cümlesini söyle.', f'''<div class="how"><span>{im('library')}It’s a library.</span><span>{im('teacher')}She’s a teacher.</span><span>{im('Monday')}It’s Monday today.</span></div>{race(Q, show)}<p style="margin:3mm 0 0;font-size:14pt"><b style="color:var(--blue)">?</b> = Ask a friend: “What’s this?” or “Who’s she?” <small style="font-size:12pt;color:var(--gri)">Arkadaşına sor.</small></p>''', who=False))
# 11
P.append(K.page(I['crayon'], 'My school', 'Draw your school. Write.', 'Okulunu çiz, yerleri ve kişileri yaz, anlat.', f'''<div class="draw">Write on your picture: <b>classroom, garden, canteen, library, teacher, friend …</b></div><div class="wr"><p>My name is {LN}.</p><p>This is my {LN}.</p><p>My teacher is in the {LN}.</p><p>It’s {LN} today.</p></div>
<h2>I can … <small>Kendine göre yıldızları boya.</small></h2>{stars(("say five places at school.", "say the days of the week.", "ask “What’s your name?” and answer."))}''', who=False))
# öğretmen
T = [('Who\'s this?', '10 dk', 'Önce kartlarla “Who’s this?” diye sorun, sonra yazsınlar. Hızlı bitiren, sözlü cümle kursun: She’s the librarian.'), ('Places at school', '15 dk', 'Kelimeler soldan sağa ve yukarıdan aşağıya gizli. Zorlananlara ilk harfleri gösterin.'), ('Where are they?', '20 dk', 'Makas ve yapıştırıcı ister. Yapıştırdıktan sonra ikili konuşma: Where is the girl? She’s in the library.'), ('Days of the week', '15 dk', 'Günleri şarkı ya da alkışla tekrar edin. Son bölümde “tomorrow” için takvim kartını gösterin.'), ('Listening', '15 dk', 'Aşağıdaki metni her bölüm için iki kez okuyun.'), ('Nice to meet you!', '15 dk', 'Tamamlayınca ikili canlandırma; kendi adlarını kullansınlar.'), ('My friends', '20 dk', 'Sınıfta dolaşarak. Sonunda üç arkadaşını “This is …” diye tanıtır.'), ('a or b?', '15 dk', 'Önce kelimeleri siz söyleyin. Ses simgesi göstermeyin; flag ve day kelimelerini uzatarak söyleyin.'), ('Special days', '15 dk', 'Resimlerdeki gün sayısı ipucudur. Uzun adları koro hâlinde okuyun.'), ('School race', '20 dk', '3-4 kişilik gruplar, bir zar, kişi başına bir silgi. Cümle yanlışsa eski karesine döner.'), ('My school', '25 dk', 'Ünite sonu görevi: çizim, kelimeler ve sınıfa anlatma. Panoda sergilenebilir.')]
SC1 = ['What’s this? It’s a library.', 'Look! This is the playground.', 'Where is she? She’s in the sports hall.', 'Come here, please. This is the lunch hall.', 'Where is he? He’s in the garden.', 'Good morning everybody! Welcome to the classroom.']
for w, x in zip(L1, SC1): assert w in x
art = {'girl': 'She', 'teacher': 'She', 'headmaster': 'He', 'boy': 'He'}
P.append(K.page(I['open-book'], 'Öğretmen sayfası', K.name, '2. sınıf, 1. ünite. Sayfalar ayrı ayrı da kullanılabilir.', f'''<table><tr><th>No</th><th>Sayfa</th><th>Süre</th><th>Derste nasıl kullanılır?</th></tr>{"".join(f'<tr><td>{i + 1}</td><td><b>{a}</b></td><td style="white-space:nowrap">{b}</td><td>{c}</td></tr>' for i, (a, b, c) in enumerate(T))}</table>
<h2>Dinleme metni (5. sayfa)</h2><div class="two"><div><p><b>1. Listen and number</b></p><ol>{"".join(f"<li>{x}</li>" for x in SC1)}</ol></div><div><p><b>2. Listen and match</b></p><ol>{"".join(f"<li>Where is the {a}? {art[a]}’s in the {b}.</li>" for a, b in L2)}</ol><p style="margin-top:2mm"><b>3. Listen and circle</b></p><ol>{"".join(f"<li>What day is it today? It’s {a} today.</li>" for _, a in L3)}</ol></div></div>''', who=False, cls='tr', t='Öğretmen sayfası'))
P.append(K.page(I['star'], 'Cevap anahtarı', K.name, '2. sınıf, 1. ünite', f'''<h2 style="margin-top:0">1. Who’s this?</h2><p>Soldan sağa: {", ".join(W1)}.</p><h2>2. Places at school</h2><div style="display:flex;gap:8mm;align-items:center">{ws(1)}<p>Resimler soldan sağa: library, playground, garden, classroom, school, canteen.</p></div>
<h2>3. Where are they?</h2><p>{", ".join(f"{p}: <b>{w}</b>" for w, _, p in S3)}.</p><h2>4. Days of the week</h2><p>{", ".join(D)}. Takvimler: {", ".join(cal)}. Yarın: Saturday, Monday.</p>
<h2>5. Listening</h2><p>1. Kutular soldan sağa: {", ".join(f"{w} <b>{L1.index(w) + 1}</b>" for w in L1b)}.</p><p>2. {", ".join(f"{a}: {b}" for a, b in L2)}.</p><p>3. {", ".join(a for _, a in L3)}.</p>
<h2>6. Nice to meet you!</h2><p>{" / ".join(x[1] for _, x in D6 if not isinstance(x, str))}</p>
<h2>8. a or b?</h2><p>{", ".join(w for w, _ in W8)}. flag: {", ".join(w for w, d in S8 if not d)}. day: {", ".join(w for w, d in S8 if d)}.</p>
<h2>9. Special days</h2><p>Resimler yukarıdan aşağıya: {", ".join(L9)}.</p><h2>7, 10, 11</h2><p>Cevaplar öğrenciye göre değişir.</p>''', who=False, cls='key', t='Cevap anahtarı'))
K.P = P; NOTE = ['Resme bakıp kelimeyi yazma', 'Kelime avı ve yazma', 'Okuyup kişiyi doğru yere yapıştırma', 'Günler treni ve takvim', 'Dinleyip numaralama ve eşleştirme', 'Tanışma diyaloğu', 'Sınıf anketi ve arkadaşını tanıtma', 'a ve b sesleri', 'Bayramları eşleştirme', 'Zarla konuşma oyunu', 'Okulunu çizip anlatma']
K.meta = [(a, b, c, n) for (a, b, c), n in zip(T, NOTE)]; finish(K)
print([(w, 'sağa' if c[0][1] == c[1][1] else 'aşağı') for w, c in A.items()])
