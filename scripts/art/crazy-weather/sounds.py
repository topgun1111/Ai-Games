"""Crazy Weather efektleri ve ezgisi (özgün; koddan): python sounds.py ../../../games/crazy-weather/sound. tap, pop, whoosh, boing, right, win games/achoo/sound ile ortaktır."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(HERE + '/../clock/sounds.py', encoding='utf8').read().split('# --- efektler')[0]; exec(src)
src = open(HERE + '/../monster/sounds.py', encoding='utf8').read(); exec(src[src.index('def marimba'):src.index("save('tap'")])
rng = np.random.default_rng(5)
# horoz: "ü-ürü-üüü": burundan gelen harmonikli ses, tiz ve çatlak
b = np.zeros((int(2.5 * SR), 2))
for a, d, f0, f1, g in ((0, .2, 430, 560, .6), (.24, .16, 640, 700, .75), (.42, .3, 760, 690, .85), (.76, 1.15, 820, 560, 1)):
    t = T(d); u = t / d; f = f0 + (f1 - f0) * u ** 1.6 + 60 * np.sin(np.pi * u); f *= 1 + .02 * np.sin(2 * np.pi * 27 * t) * u; ph = 2 * np.pi * np.cumsum(f) / SR; y = sum(np.sin(n * ph) / n ** .75 for n in range(1, 12)); y = .7 * bp(y, 900, 3400) + .3 * y + .12 * bp(noise(len(t)), 1500, 5000); e = np.minimum(1, t / .025) * np.minimum(1, (d - t) / .07); put(b, y * e, a, .4 * g)
save('crow', room(b, .7, .16), .6, '64k')
# donma: aşağı inen cam tınıları ve çıtırtı
b = np.zeros((int(1.6 * SR), 2)); [put(b, tine(midi(n), .9), i * .055, .5, (-1) ** i * .4) for i, n in enumerate((103, 100, 98, 96, 93, 91, 88, 86, 84))]; [put(b, bp(noise(int(.02 * SR)), 3000, 9000) * np.exp(-np.arange(int(.02 * SR)) / SR * 220), rng.uniform(0, .7), rng.uniform(.1, .4), rng.uniform(-.6, .6)) for _ in range(38)]; save('freeze', room(b, .9, .25), .6, '64k')
b = np.zeros((int(1.2 * SR), 2)); [put(b, bp(noise(int(d * SR)), 700, 7500) * np.exp(-np.arange(int(d * SR)) / SR * 38), a, g, p) for a, d, g, p in ((0, .18, 1, 0), (.07, .12, .7, -.4), (.13, .14, .8, .4), (.22, .1, .4, .1))]; [put(b, tine(midi(rng.integers(90, 106)), .5), rng.uniform(.03, .5), .16, rng.uniform(-.6, .6)) for _ in range(14)]; save('crack', room(b, .5, .16), .7, '64k')
b = np.zeros((int(.95 * SR), 2)); [put(b, bp(noise(int(.022 * SR)), 1700, 5200) * np.exp(-np.arange(int(.022 * SR)) / SR * 260), .02 + i * .068 + rng.uniform(-.006, .006), .8 if i % 2 else 1, .1) for i in range(13)]; save('teeth', room(b, .2, .05), .4, '64k')
b = np.zeros((int(.5 * SR), 2)); [put(b, bp(noise(int(.05 * SR)), 1200, 8000) * np.exp(-np.arange(int(.05 * SR)) / SR * k), a, 1) for a, k in ((0, 130), (.11, 90))]; t = T(.3); put(b, sweep(2300 + 2600 * t / .3) * np.exp(-t * 9), .14, .1); save('photo', room(b, .3, .1), .5, '64k')
t = T(2.6); b = bp(noise(len(t)), 40, 260) * np.exp(-t * 1.5) * (.6 + .4 * np.sin(2 * np.pi * 7 * t + 3 * np.sin(5 * t))) * np.minimum(1, t / .04) + .5 * bp(noise(len(t)), 200, 1800) * np.exp(-t * 9); save('thunder', room(b, 1.2, .3), .7, '64k')
b = np.zeros((int(1.0 * SR), 2)); t = T(.5); put(b, bp(noise(len(t)), 500, 5200) * np.minimum(1, t / .02) * np.exp(-t * 9), 0, 1); [put(b, sweep((500 + 900 * T(.09) / .09) * rng.uniform(.8, 1.7)) * np.exp(-T(.09) * 38), rng.uniform(.12, .7), rng.uniform(.12, .35), rng.uniform(-.7, .7)) for _ in range(12)]; save('splash', room(b, .4, .12), .6, '64k')
t = T(1.2); save('steam', bp(noise(len(t)), 2600, 9500) * np.minimum(1, t / .12) * np.exp(-t * 2.6), .3, '64k')
save('tick', marimba(1250, .12), .35, '64k')
LOOPS = {}
def loop(name, b, L, br, peak, wet=.16, sec=1.1): y0 = room(b, sec, wet, 4); y = y0[int(L * SR):int(2 * L * SR) + int(.6 * SR)]; pre = y0[int((L - .5) * SR):int(L * SR)]; save(name, np.concatenate([pre, y]), peak, br); LOOPS[name] = [.5, round(.5 + L, 5)]
# rüzgâr: yavaşça kabaran uğultu; iki tur aynı olduğundan döngü eklemsizdir
L = 9.0; n = int(L * SR); F = np.fft.rfftfreq(n, 1 / SR); y = np.zeros((n, 2)); t = np.arange(n) / SR
for c, w, k, p in ((330, 90, 1, 0), (560, 110, 2, 1.7), (900, 160, 3, 3.1), (210, 120, 1, 4)):
    for ch in (0, 1): x = np.fft.irfft(np.fft.rfft(rng.normal(size=n)) * np.exp(-((F - c) / w) ** 2), n); x /= np.abs(x).max(); y[:, ch] += x * (.35 + .65 * np.sin(np.pi * k * t / L + p + ch * .4) ** 2) / (1 + c / 700)
loop('wind', np.concatenate([y, y, y[:int(.8 * SR)]]), L, '64k', .5, .05, .4)
# yağmur: sık damla hışırtısı ve seyrek tıpırtı
L = 6.0; n = int(L * SR); F = np.fft.rfftfreq(n, 1 / SR); y = np.zeros((n, 2))
for ch in (0, 1): x = np.fft.irfft(np.fft.rfft(rng.normal(size=n)) * (np.exp(-((F - 2600) / 2400) ** 2) + .5 * np.exp(-((F - 700) / 500) ** 2)), n); y[:, ch] = x / np.abs(x).max()
for _ in range(260):
    d = int(.03 * SR); s0 = rng.integers(0, n); e = bp(noise(d), 900, 6000) * np.exp(-np.arange(d) / SR * 190) * rng.uniform(.2, .8); ch = rng.integers(0, 2); y[(s0 + np.arange(d)) % n, ch] += e
loop('rain', np.concatenate([y, y, y[:int(.8 * SR)]]), L, '64k', .4, .04, .3)
# Re majör, karda zıplayan vals: çelesta ezgi, pizzicato, çıngırak
q = 60 / 152; bars = 24; L = bars * 3 * q; b = np.zeros((int((2 * L + 4) * SR), 2)); C = dict(D=(50, 62, 66, 69), G=(43, 62, 67, 71), A=(45, 61, 64, 69), Bm=(47, 62, 66, 71), Em=(52, 64, 67, 71), Fs=(42, 61, 66, 69))
ch = ['D', 'D', 'G', 'A', 'D', 'Bm', 'Em', 'A', 'G', 'A', 'D', 'Bm', 'Em', 'A', 'D', 'D', 'G', 'G', 'D', 'Bm', 'Em', 'G', 'A', 'A']
mel = [[(0, 81), (1, 78), (2, 81)], [(0, 86), (2, 81)], [(0, 83), (1, 79), (2, 83)], [(0, 88), (2, 85)], [(0, 86), (1, 85), (2, 81)], [(0, 78), (1, 83), (2, 86)], [(0, 83), (1, 81), (2, 79)], [(0, 76), (2, 73)], [(0, 79), (.5, 83), (1, 86), (2, 91)], [(0, 88), (1, 85), (2, 81)], [(0, 90), (1, 86), (2, 81)], [(0, 83), (2, 78)], [(0, 79), (1, 83), (2, 88)], [(0, 85), (1, 81), (2, 76)], [(0, 74), (1, 78), (2, 81)], [(0, 86)], [(0, 83), (2, 86)], [(0, 91), (1, 90), (2, 86)], [(0, 81), (2, 86)], [(0, 90), (1, 88), (2, 83)], [(0, 79), (1, 81), (2, 83)], [(0, 86), (1, 83), (2, 79)], [(0, 81), (1, 85), (2, 88)], [(0, 85), (2, 81)]]
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 3 * q; c = C[ch[i]]; put(b, pizz(midi(c[0]), .7), t0, .5); [put(b, pizz(midi(n), .3), t0 + x * q, .12, .3) for x in (1, 2) for n in c[1:]]
        for x, n in mel[i]: put(b, tine(midi(n), 1.0), t0 + x * q, .2, .12); put(b, marimba(midi(n - 12), .7), t0 + x * q, .16, -.15)
        for x in (0, 1, 1.5, 2): n = int(.06 * SR); put(b, bp(noise(n), 6000, 12000) * np.exp(-np.arange(n) / SR * 80), t0 + x * q, .05 if x else .07, .45)
loop('music', b, L, '80k', .8); json.dump(LOOPS, open(out + '/loops.json', 'w'))
