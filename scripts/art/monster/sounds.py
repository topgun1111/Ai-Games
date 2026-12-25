"""Monster Lab efektleri ve iki ezgisi (özgün; hepsi koddan): python sounds.py CIKTI_KLASORU. Yardımcılar Clock Town'ın sounds.py dosyasındandır."""
import os, json
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../clock/sounds.py'), encoding='utf8').read().split('# --- efektler')[0]; exec(src)
def marimba(f, d=.9, v=1.0): t = T(d); y = np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + .25 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t * 26) + .06 * np.sin(2 * np.pi * 9.4 * f * t) * np.exp(-t * 60); y[:50] *= np.linspace(0, 1, 50); return y * v
def sweep(f): return np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(n): return rng.normal(size=n)
def edge(y, a=.004, r=.02):
    n, m = int(a * SR), int(r * SR); y = y.copy(); y[:n] *= np.linspace(0, 1, n); y[-m:] *= np.linspace(1, 0, m); return y
def clar(f, d, v=1.0):
    """Kamışlı, yuvarlak bir ses: tek sayılı üst sesler ve hafif titreme."""
    t = T(d); p = 2 * np.pi * np.cumsum(f * (1 + .004 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t * 4))) / SR; y = np.sin(p) + .34 * np.sin(3 * p) + .13 * np.sin(5 * p) + .05 * np.sin(2 * p); return edge(lp(y, 1900) * np.exp(-t * 1.1), .018, .05) * v
def pizz(f, d=.5, v=1.0): t = T(d); return edge((np.sin(2 * np.pi * f * t) + .5 * np.sin(4 * np.pi * f * t) * np.exp(-t * 9) + .2 * np.sin(6 * np.pi * f * t) * np.exp(-t * 18)) * np.exp(-t * 8.5), .003) * v
def blip(f0, d=.09): t = T(d); return sweep(f0 * (1 + 1.5 * (t / d) ** 1.6)) * np.sin(np.pi * t / d) ** .8
# --- efektler
save('tap', marimba(784, .25), .4, '64k')
t = T(.2); save('pop', sweep(260 + 900 * np.minimum(1, t / .05) ** 1.4) * np.exp(-t * 24) + .35 * bp(noise(len(t)), 900, 3500) * np.exp(-t * 90), .6, '64k')
t = T(.24); save('off', sweep(760 - 520 * np.minimum(1, t / .12)) * np.exp(-t * 17) + .25 * bp(noise(len(t)), 500, 2500) * np.exp(-t * 70), .5, '64k')
t = T(.3); save('whoosh', bp(noise(len(t)), 500, 2600) * np.sin(np.pi * t / .3) ** 2, .28, '64k')
b = np.zeros((int(.9 * SR), 2)); [put(b, bp(noise(int(.03 * SR)), 1500, 5000) * np.linspace(1, 0, int(.03 * SR)), i * .052, .35) for i in range(6)]; put(b, bellp(190, .5, ((1, 1, 14), (2.7, .5, 20), (5.1, .3, 28))), .34, .9); put(b, edge(bp(noise(int(.12 * SR)), 200, 1200)) * np.exp(-T(.12) * 40), .34, .8); save('lever', room(b, .4, .12), .75, '64k')
# makine: vızıltı, kıvılcım çıtırtısı ve yükselen ıslık
d = 1.35; t = T(d); h = edge(lp(np.sign(np.sin(2 * np.pi * np.cumsum(70 + 55 * t / d) / SR)), 700) * .35 + .22 * sweep(300 + 1000 * (t / d) ** 2) * (.6 + .4 * np.sin(2 * np.pi * 17 * t)), .05, .1); cr = np.zeros(len(t))
for i in range(46): k = int(rng.uniform(0, d - .05) * SR); n = int(rng.uniform(.004, .02) * SR); cr[k:k + n] += noise(n) * np.linspace(1, 0, n) * rng.uniform(.2, 1)
b = np.stack([h + .3 * bp(cr, 1200, 7000)] * 2, 1); [put(b, blip(rng.uniform(260, 620), .1), rng.uniform(0, d - .15), .3, rng.uniform(-.7, .7)) for _ in range(16)]; save('zap', room(b, .5, .14), .62, '80k')
t = T(.95); save('steam', edge(bp(noise(len(t)), 1300, 7500) * np.minimum(1, t / .03) * np.exp(-t * 4.2) + .3 * bp(noise(len(t)), 200, 900) * np.exp(-t * 8)), .42, '64k')
b = np.zeros((int(1.3 * SR), 2))
for a, f, v in ((0, 170, 1), (.23, 150, .8), (.52, 125, 1)): t = T(.24); put(b, edge((lp(np.sign(sweep(f - 160 * t)), 900) * .55 + .6 * bp(noise(len(t)), 300, 1500)) * np.exp(-t * 15) * np.minimum(1, t / .012)), a, v)
t = T(.5); put(b, sweep(330 - 230 * t / .5 + 14 * np.sin(2 * np.pi * 11 * t)) * np.exp(-t * 5), .72, .5); save('cough', room(b, .4, .12), .7, '64k')
t = T(.62); w = 210 + 130 * np.exp(-t * 3) + 70 * np.sin(2 * np.pi * (15 - 8 * t) * t) * np.exp(-t * 2.2); save('boing', room((sweep(w) + .35 * np.sin(4 * np.pi * np.cumsum(w) / SR)) * np.exp(-t * 5), .4, .1), .5, '64k')
t = T(.45); y = sweep(150 - 70 * np.minimum(1, t / .06)) * np.exp(-t * 17) + .3 * sweep(330 + 90 * np.sin(2 * np.pi * 13 * t)) * np.exp(-t * 11) + .25 * bp(noise(len(t)), 250, 1300) * np.exp(-t * 45); save('drop', room(y, .4, .12), .7, '64k')
b = np.zeros((int(.95 * SR), 2)); [put(b, clar(f, .12) * np.hanning(len(T(.12))), i * .1, 1) for i, f in enumerate((620, 760, 640, 790, 660, 820, 900))]; save('giggle', room(b, .3, .1), .45, '64k')
b = np.zeros((int(1.7 * SR), 2)); [put(b, marimba(midi(n), 1.0) + .4 * tine(midi(n + 12), 1.0), i * .08, .9, p) for i, (n, p) in enumerate(((65, -.3), (69, 0), (72, .2), (77, .3), (81, 0)))]; save('right', room(b, .8, .18), .8)
b = np.zeros((int(4.8 * SR), 2)); [put(b, marimba(midi(n), 1.5) + .5 * tine(midi(n + 12), 1.5), a, .7, p) for n, a, p in ((65, 0, -.3), (69, .13, 0), (72, .26, .3), (77, .4, 0), (74, .6, -.2), (77, .73, .2), (81, .92, 0), (69, .92, -.4), (84, 1.2, .2), (86, 1.33, -.2), (89, 1.5, 0), (77, 1.5, .3), (81, 1.5, -.3), (53, 1.5, 0))]; save('win', room(b, 1.4, .26), .85)
LOOPS = {}
def loop(name, b, L, br, peak, wet=.16, sec=1.1):
    """b iki tur içerir; ikinci turun başı önceki turun yankısını taşır, döngü duyulmaz."""
    y0 = room(b, sec, wet, 4); y = y0[int(L * SR):int(2 * L * SR) + int(.6 * SR)]; pre = y0[int((L - .5) * SR):int(L * SR)]; save(name, np.concatenate([pre, y]), peak, br); LOOPS[name] = [.5, round(.5 + L, 5)]
# --- laboratuvarın kendi sesi: kaynayan şişeler
L = 9.0; b = np.zeros((int((2 * L + 3) * SR), 2)); ev = [(rng.uniform(0, L), rng.uniform(170, 520), rng.uniform(.05, .13), rng.uniform(.2, 1), rng.uniform(-.8, .8)) for _ in range(62)]
for rep in range(2): [put(b, blip(f, d), rep * L + a, v, p) for a, f, d, v, p in ev]
b += .012 * np.stack([lp(noise(len(b)), 260)] * 2, 1) * 6; loop('lab', b, L, '64k', .5)
at = lambda x, q, sw: (int(x) + (sw if x % 1 == .5 else x % 1)) * q
# --- oyun ezgisi: Re minör ile Fa majör arasında, parmak ucunda yürüyen bas klarnet, marimba ve pizzicato. Ezgi özgündür.
q = 60 / 108; sw = .64; bars = 16; L = bars * 4 * q; b = np.zeros((int((2 * L + 4) * SR), 2))
bass = [(50, 57), (50, 57), (55, 50), (57, 52), (50, 57), (48, 55), (46, 53), (45, 57), (53, 48), (53, 48), (46, 53), (48, 55), (50, 57), (55, 50), (57, 45), (50, 50)]
chord = dict(zip(range(16), [(62, 65, 69)] * 2 + [(62, 67, 70), (61, 64, 69), (62, 65, 69), (60, 64, 67), (62, 65, 70), (61, 64, 69), (60, 65, 69), (60, 65, 69), (62, 65, 70), (60, 64, 67), (62, 65, 69), (62, 67, 70), (61, 64, 67), (62, 65, 69)]))
mel = [[(0, 74), (.5, 77), (1, 76), (1.5, 74), (2.5, 69)], [(.5, 69), (1, 74), (1.5, 76), (2, 77)], [(0, 79), (.5, 77), (1, 74), (2, 70), (2.5, 74)], [(0, 73), (1, 76), (1.5, 73), (2, 69)], [(0, 74), (.5, 77), (1, 81), (1.5, 79), (2.5, 77)], [(0, 76), (.5, 74), (1, 72), (2, 67), (3, 72)], [(0, 74), (1, 77), (1.5, 74), (2, 70), (3, 72)], [(0, 73), (.5, 76), (1, 79), (2, 76)],
       [(0, 77), (.5, 81), (1, 84), (2, 81), (2.5, 77)], [(.5, 77), (1, 79), (1.5, 81), (2, 77), (3, 72)], [(0, 74), (.5, 77), (1, 82), (2, 81), (3, 77)], [(0, 79), (1, 76), (1.5, 74), (2, 72)], [(0, 74), (.5, 77), (1, 76), (1.5, 74), (2.5, 69)], [(0, 70), (.5, 74), (1, 79), (2, 77), (2.5, 74)], [(0, 73), (.5, 76), (1, 81), (1.5, 79), (2, 76), (3, 73)], [(0, 74), (2, 86)]]
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 4 * q; lo, hi = bass[i]
        for x, n in ((0, lo), (2, hi)): put(b, clar(midi(n - 12), .34), t0 + x * q, .42, -.1); put(b, pizz(midi(n - 12), .4), t0 + x * q, .3)
        for x in (1, 3): [put(b, pizz(midi(n), .3), t0 + at(x, q, sw) + j * .006, .12, .35) for j, n in enumerate(chord[i])]
        for x, n in mel[i]: put(b, marimba(midi(n), .8), t0 + at(x, q, sw), .3, .2); (i >= 8) and put(b, clar(midi(n - 12), .24), t0 + at(x, q, sw), .09, -.4)
        for x in (0, 1, 1.5, 2, 3, 3.5): n = int(.05 * SR); put(b, bp(noise(n), 5200, 9500) * np.exp(-np.arange(n) / SR * 120), t0 + at(x, q, sw), .035 if x % 1 else .055, .5)
loop('music', b, L, '80k', .8)
# --- şenlik ezgisi: Fa majör, hızlı; oyuncak piyano, tuba gibi klarnet, el çırpma. Ezgi özgündür.
q = 60 / 132; bars = 16; L = bars * 4 * q; b = np.zeros((int((2 * L + 4) * SR), 2)); C = dict(F=(53, 60, 65, 69), Bb=(46, 62, 65, 70), C=(48, 60, 64, 67), Dm=(50, 62, 65, 69), Gm=(43, 62, 67, 70)); ch = ['F', 'F', 'Bb', 'C', 'F', 'Dm', 'Gm', 'C', 'Bb', 'C', 'F', 'Dm', 'Bb', 'C', 'F', 'F']
mel = [[(0, 81), (.5, 77), (1, 72), (1.5, 77), (2, 81), (3, 84)], [(0, 81), (1, 77), (2, 72)], [(0, 82), (.5, 77), (1, 74), (1.5, 77), (2, 82), (3, 86)], [(0, 84), (1, 79), (2, 76)], [(0, 81), (.5, 82), (1, 84), (2, 81), (2.5, 79), (3, 77)], [(0, 74), (.5, 77), (1, 81), (2, 77)], [(0, 79), (.5, 82), (1, 79), (1.5, 74), (2, 70), (3, 74)], [(0, 76), (1, 79), (2, 84)],
       [(0, 86), (.5, 82), (1, 86), (2, 82), (3, 77)], [(0, 84), (.5, 79), (1, 84), (2, 79), (3, 76)], [(0, 81), (.5, 84), (1, 89), (2, 84), (3, 81)], [(0, 77), (1, 81), (2, 74)], [(0, 82), (.5, 81), (1, 79), (1.5, 77), (2, 74), (3, 77)], [(0, 79), (.5, 77), (1, 76), (1.5, 74), (2, 72), (3, 76)], [(0, 77), (.5, 81), (1, 84), (1.5, 81), (2, 77)], [(0, 77), (1, 77), (2, 77)]]
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 4 * q; c = C[ch[i]]; r = c[0] - (12 if c[0] > 50 else 0)
        for x, n in ((0, r), (1, r + 7), (2, r), (3, r + 7)): put(b, clar(midi(n), .22), t0 + x * q, .4); t = T(.12); put(b, sweep(110 - 60 * t / .12) * np.exp(-t * 26), t0 + x * q, .45)
        for x in (.5, 1.5, 2.5, 3.5): [put(b, pizz(midi(n), .22), t0 + x * q, .13, .3) for n in c[1:]]
        for x, n in mel[i]: put(b, tine(midi(n), .9), t0 + x * q, .25, .15); put(b, marimba(midi(n), .6), t0 + x * q, .25, -.2)
        for x in (1, 3): t = T(.1); [put(b, bp(noise(len(t)), 1000, 3800) * np.exp(-t * 60), t0 + x * q + k, .16, p) for k, p in ((0, -.3), (.011, .3))]
loop('party', b, L, '80k', .85); json.dump(LOOPS, open(out + '/loops.json', 'w'))
