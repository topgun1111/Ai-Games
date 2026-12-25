"""Food Truck efektleri, park ve akşam sesi, özgün ezgi (hepsi koddan): python sounds.py CIKTI. Yardımcılar Clock Town ve Moving Day'in sounds.py dosyalarındandır."""
import os, sys, json
here = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(here, '../moving/sounds.py'), encoding='utf8').read().split('\n# --- efektler')[0]
src = src.replace("os.path.dirname(os.path.abspath(__file__))", repr(os.path.join(here, '../moving'))); exec(src)
N = lambda t: rng.normal(size=len(t)); S = lambda f, t: np.sin(2 * np.pi * np.cumsum(f * np.ones(len(t))) / SR)
fade = lambda y, k=300: (y.__setitem__(slice(None, k), y[:k] * np.linspace(0, 1, k)), y.__setitem__(slice(-k, None), y[-k:] * np.linspace(1, 0, k)), y)[2]
t = T(.16); save('pop', S(300 + 700 * np.minimum(1, t / .05), t) * np.exp(-t * 34), .55, '64k')
t = T(.3); th = S(120 - 50 * np.minimum(1, t / .05), t) * np.exp(-t * 26); save('soft', room(th + .25 * bp(N(t), 200, 900) * np.exp(-t * 50), .3, .08), .6, '64k')
t = T(.34); cr = sum(np.where(t > a, bp(N(t), 1800, 6500) * np.exp(-np.maximum(0, t - a) * 95) * v, 0) for a, v in ((0, 1), (.018, .7), (.04, .8), (.07, .4))); save('crisp', room(.35 * cr + .8 * np.pad(th, (0, len(t) - len(th))), .3, .07), .6, '64k')
sq = S(420 - 240 * np.minimum(1, t / .09) + 60 * np.sin(t * 90), t) * np.exp(-t * 24); save('wet', room(.45 * sq + .7 * np.pad(th, (0, len(t) - len(th))) + .2 * bp(N(t), 500, 1500) * np.exp(-t * 34), .3, .08), .6, '64k')
t = T(.22); save('off', S(620 - 330 * np.minimum(1, t / .12), t) * np.exp(-t * 20), .42, '64k')
t = T(.5); save('bun', room(S(105 - 45 * np.minimum(1, t / .07), t) * np.exp(-t * 15) + .22 * bp(N(t), 150, 700) * np.exp(-t * 26), .4, .1), .8, '64k')
t = T(2.2); save('bell', sum(v * np.sin(2 * np.pi * f * t + p) * np.exp(-t * d) for f, v, d, p in ((2093, 1, 2.6, 0), (2101, .5, 2.9, 1), (4186 * 1.01, .4, 5, 0), (5650, .28, 7, 0), (7900, .16, 12, 0))) + .3 * bp(N(t), 3000, 9000) * np.exp(-t * 180), .55, '96k')
b = np.zeros(int(.34 * SR)); r = np.random.default_rng(4)
for i in range(16): a = r.uniform(0, .16); k = int(a * SR); q = T(.03); b[k:k + len(q)] += bp(r.normal(size=len(q)), 900, 5200) * np.exp(-q * 160) * r.uniform(.4, 1)
t = T(.34); save('bite', room(b + .5 * S(210 - 90 * np.minimum(1, t / .06), t) * np.exp(-t * 30), .2, .05), .6, '64k')
b = np.zeros((int(1.1 * SR), 2)); [put(b, sum(v * np.sin(2 * np.pi * f * T(.5)) * np.exp(-T(.5) * d) for f, v, d in ((3150 * k, 1, 11), (5230 * k, .7, 15), (7420 * k, .5, 20))), a, v) for a, v, k in ((0, .5, 1), (.075, .8, 1.06), (.17, .4, .98), (.24, .25, 1.03))]; save('coin', room(b, .3, .1), .5, '64k')
b = np.zeros((int(.95 * SR), 2)); [put(b, bp(N(T(.09)), 180, 900) * np.exp(-T(.09) * 55), i * .17, .8, (-.3, .3)[i % 2]) for i in range(5)]; save('step', b, .35, '64k')
t = T(.6); w = 190 + 120 * np.exp(-t * 3) + 55 * np.sin(2 * np.pi * (13 - 7 * t) * t) * np.exp(-t * 2.2); save('boing', room((np.sin(2 * np.pi * np.cumsum(w) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(w) / SR)) * np.exp(-t * 5), .4, .1), .5, '64k')
save('tap', marimba(988, .25), .4, '64k')
t = T(.42); save('slide', bp(N(t), 500, 2400) * np.sin(np.pi * np.minimum(1, t / .4)) ** 1.6 * (.6 + .4 * np.sin(t * 60)), .3, '64k')
t = T(.62); save('pour', room(sum(np.where((t > a), S(f + 500 * np.minimum(1, (t - a) / .05), t) * np.exp(-np.maximum(0, t - a) * 40), 0) for a, f in ((.0, 420), (.09, 520), (.17, 470), (.26, 640), (.36, 720))) * .7 + .12 * bp(N(t), 700, 2600) * np.sin(np.pi * t / .62), .3, .08), .5, '64k')
def horn(f, d=.5, v=1.): t = T(d); y = sum(np.sin(2 * np.pi * f * k * t + .02 * np.sin(2 * np.pi * 5.2 * t)) / k ** 1.5 for k in range(1, 8)); e = np.minimum(1, t / .03) * np.minimum(1, (d - t) / .06).clip(0) * (.75 + .25 * np.exp(-t * 7)); return lp(y * e, 3400) * v * .4
plus = lambda a, c: np.pad(a, (0, max(0, len(c) - len(a)))) + np.pad(c, (0, max(0, len(a) - len(c))))
b = np.zeros((int(1.7 * SR), 2)); [put(b, plus(marimba(midi(n), 1.0), .55 * horn(midi(n), .22 if i < 3 else .55)), i * .09, .8, p) for i, (n, p) in enumerate(((67, -.3), (71, 0), (74, .2), (79, .3)))]; save('right', room(b, .8, .18), .8)
b = np.zeros((int(4.4 * SR), 2)); [put(b, plus(marimba(midi(n), 1.4), .8 * horn(midi(n), d)), a, .55, p) for n, a, d, p in ((67, 0, .13, -.3), (67, .16, .13, .3), (71, .32, .13, 0), (74, .48, .28, .2), (71, .80, .13, -.2), (74, .96, .13, .2), (79, 1.12, .9, 0), (74, 1.12, .9, -.4), (71, 1.12, .9, .4), (83, 1.44, .16, .2), (86, 1.6, .7, -.2), (55, 1.12, .9, 0))]; save('win', room(b, 1.3, .24), .85)
# --- park: kuşlar, fıskiye, hafif rüzgâr (12 sn döngü) ve akşam: cırcır böcekleri
def loop(y, d): k = int(.5 * SR); n = int(d * SR); y = y[:n + k].copy(); y[n:n + k] = y[n:n + k] * np.linspace(1, 0, k)[:, None] + y[:k] * np.linspace(0, 1, k)[:, None]; return np.concatenate([y[n - int(.0 * SR):n][:0], y[k:n + k], y[k:k + int(.6 * SR)]])
D_ = 12; L_ = int((D_ + .6) * SR); r = np.random.default_rng(7); w = np.stack([bp(r.normal(size=L_), 900, 5200) for _ in range(2)], 1) * .035 + np.stack([lp(r.normal(size=L_), 420) for _ in range(2)], 1) * .05
def chirp(f, n, up): 
    y = []; 
    for i in range(n): t = T(.075); y += [S(f * (1 + up * np.sin(np.pi * t / .075)), t) * np.sin(np.pi * t / .075) ** 2, np.zeros(int(.045 * SR))]
    return np.concatenate(y)
for a, f, n, u, p, v in ((.8, 3100, 3, .22, -.6, .2), (2.7, 4100, 5, -.14, .5, .13), (4.6, 2700, 2, .3, .1, .2), (6.4, 3600, 4, .18, -.3, .14), (8.1, 3000, 3, .24, .7, .16), (10.2, 4300, 6, -.1, -.6, .1)): put(w, chirp(f, n, u), a, v, p)
y = loop(w, D_); save('park', y, .5, '80k')
w = np.stack([lp(r.normal(size=L_), 380) for _ in range(2)], 1) * .05; tt = np.arange(L_) / SR
for f, rate, p, v in ((4200, 2.25, -.5, .1), (4650, 1.75, .6, .08), (3900, 2.5, .1, .05)): e = np.clip(np.sin(2 * np.pi * rate * tt), 0, 1) ** 2 * (.5 + .5 * np.sin(2 * np.pi * 34 * tt)); s_ = np.sin(2 * np.pi * f * tt) * e * v; w[:, 0] += s_ * (1 - p) / 2; w[:, 1] += s_ * (1 + p) / 2
y = loop(w, D_); save('night', y, .45, '80k')
# --- müzik: neşeli sokak ezgisi, Sol majör, 16 ölçü 4/4; bas, ukulele "ska" vuruşu, marimba ve boru ezgisi, fırça davul. Ezgi özgündür.
bpm = 118; q = 60 / bpm; bars = 16; sw = .6; at = lambda x: (int(x) + (sw if x % 1 else 0)) * q
C = dict(G=(67, 71, 74), Em=(67, 71, 76), C=(67, 72, 76), D=(66, 69, 74), Am=(69, 72, 76), Bm=(66, 71, 74), D7=(66, 72, 74)); root = dict(G=43, Em=40, C=48, D=50, Am=45, Bm=47, D7=50); fifth = dict(G=50, Em=47, C=43, D=45, Am=52, Bm=54, D7=45)
ch = ['G', 'Em', 'C', 'D', 'G', 'Bm', 'C', 'D7', 'Em', 'C', 'G', 'D', 'Am', 'C', 'D7', 'G']
mel = [[(0, 74), (.5, 71), (1, 74), (2, 79), (3, 76)], [(0, 74), (1, 71), (2.5, 67)], [(0, 72), (.5, 76), (1, 79), (2, 76), (3, 72)], [(0, 74), (1.5, 69), (2, 66)], [(0, 67), (.5, 71), (1, 74), (2, 79), (2.5, 83)], [(0, 81), (1, 78), (2, 74)], [(0, 76), (.5, 79), (1, 84), (2, 81), (3, 79)], [(0, 78), (1.5, 74), (2.5, 72)],
       [(0, 71), (.5, 76), (1, 79), (2, 83), (3, 79)], [(0, 84), (1, 79), (2, 76)], [(0, 74), (.5, 79), (1, 83), (2, 79), (3, 74)], [(0, 78), (1, 81), (2, 74)], [(0, 76), (.5, 72), (1, 76), (2, 81), (3, 79)], [(0, 76), (1, 79), (2, 84), (3, 83)], [(0, 81), (.5, 78), (1, 74), (2, 72), (3, 69)], [(0, 71), (1.5, 74), (2, 79)]]
L = bars * 4 * q; b = np.zeros((int((2 * L + 4) * SR), 2))
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 4 * q; c = C[ch[i]]
        for x in range(4): put(b, pluck(midi(root[ch[i]] if x % 2 == 0 else fifth[ch[i]]), .5, 1, .9), t0 + x * q, .42)
        for x in range(4):
            for j, n in enumerate(c): put(b, pluck(midi(n), .2, 1, .5), t0 + at(x + .5) + j * .008, .13, -.35)
        for x, n in mel[i]: put(b, marimba(midi(n), .9), t0 + at(x) + rng.uniform(0, .006), .32, .2); i >= 8 and put(b, horn(midi(n - 12), .24), t0 + at(x), .16, -.1)
        for x in (0, 1, 2, 3): t = T(.08); put(b, bp(rng.normal(size=len(t)), 4500, 9500) * np.exp(-t * 60), t0 + at(x + .5), .05, .3)
        for x in (1, 3): t = T(.12); put(b, bp(rng.normal(size=len(t)), 900, 4200) * np.exp(-t * 42), t0 + x * q, .11, .1)
y0 = room(b, 1.0, .14, 4); y = y0[int(L * SR):int(2 * L * SR) + int(.6 * SR)]; pre = y0[int((L - .5) * SR):int(L * SR)]; save('music', np.concatenate([pre, y]), .8, '96k')
json.dump({'music': [.5, round(.5 + L, 5)], 'park': [.02, D_ + .02], 'night': [.02, D_ + .02]}, open(out + '/loops.json', 'w'))
