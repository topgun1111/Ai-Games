"""Weather Switch hava sesleri (özgün; koddan): python sounds.py ../../../games/weather-switch/sound. Yağmur ve yaz kuşları döngüdür; gök gürültüsü ve damla efekttir. Kalan sesler crazy-weather, achoo ve wheel klasörlerinden gelir."""
import os, json
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(HERE + '/../clock/sounds.py', encoding='utf8').read().split('# --- efektler')[0]; exec(src)
rng = np.random.default_rng(11); LOOPS = {}
def loop(name, y, L, br, peak):
    """y: L saniyelik, sonu başına bağlanan ses. Başa ve sona pay eklenir ki mp3 döngüsü eklemsiz olsun."""
    n = int(L * SR); y = np.concatenate([y[-int(.5 * SR):], y, y[:int(.6 * SR)]]); save(name, y, peak, br); LOOPS[name] = [.5, round(.5 + n / SR, 5)]
def wrap(L, f):
    """Olayları halkaya yazar: sondan taşan başa eklenir."""
    n = int(L * SR); b = np.zeros((n + 2 * SR, 2)); f(b); b[:2 * SR] += b[n:]; return b[:n]
def hiss(L, lo, hi):
    n = int(L * SR); F = np.fft.rfftfreq(n, 1 / SR); w = 1 / (1 + (lo / np.maximum(F, 1)) ** 4) / (1 + (F / hi) ** 4); return np.stack([np.fft.irfft(np.fft.rfft(rng.normal(size=n)) * w, n) for _ in (0, 1)], 1)
def plop(f): t = T(.05); return np.sin(2 * np.pi * np.cumsum(f * (1 + 1.4 * t / .05)) / SR) * np.exp(-t * 90) * np.minimum(1, t / .002)
L = 8.0
def rain(b):
    for _ in range(620): put(b, plop(rng.uniform(900, 3200)), rng.uniform(0, L), rng.uniform(.05, .3) ** 1.3, rng.uniform(-.8, .8))
    for _ in range(420): n = int(.012 * SR); put(b, bp(rng.normal(size=n), 2500, 9000) * np.exp(-np.arange(n) / SR * 420), rng.uniform(0, L), rng.uniform(.05, .25), rng.uniform(-.8, .8))
h = hiss(L, 700, 6500); h2 = hiss(L, 180, 700); loop('rain', wrap(L, rain) + h / np.abs(h).max() * .55 + h2 / np.abs(h2).max() * .25, L, '64k', .6)
def chirp(f0, f1, d, tr=0): t = T(d); return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * t / d + tr * np.sin(2 * np.pi * 28 * t)) / SR) * np.sin(np.pi * t / d) ** 1.5
def birds(b):
    for a, p, k in ((.4, -.5, 0), (1.9, .5, 1), (3.3, -.2, 0), (4.6, .6, 2), (6.0, -.6, 1), (7.4, .2, 0), (8.8, -.4, 2)):
        if k == 0: [put(b, chirp(3500 + 300 * j, 4300 - 200 * j, .09), a + j * .13, .5, p) for j in range(4)]
        if k == 1: put(b, chirp(2700, 3300, .16), a, .5, p); put(b, chirp(3300, 2500, .22), a + .2, .5, p)
        if k == 2: put(b, chirp(4100, 4500, .5, 420), a, .3, p)
s = hiss(10.0, 200, 900); loop('birds', wrap(10.0, birds) + s / np.abs(s).max() * .05, 10.0, '64k', .5)
# gök gürültüsü: kısa çatırtı, uzun yuvarlanan uğultu
d = 3.4; t = T(d); n = len(t); y = lp(rng.normal(size=n), 160) * 6 * np.exp(-t * 1.25) * (.55 + .45 * np.sin(2 * np.pi * (2.2 * t + .5 * np.sin(3 * t))) ** 2) + lp(rng.normal(size=n), 420) * 2.2 * np.exp(-t * 3) + bp(rng.normal(size=n), 500, 3800) * (np.exp(-t * 14) + .5 * np.exp(-np.abs(t - .16) * 40)) * .9; y *= np.minimum(1, t / .004) * np.minimum(1, (d - t) / .4); save('thunder', room(y, 1.2, .25), .85, '64k')
b = np.zeros((int(.7 * SR), 2)); [put(b, bp(rng.normal(size=int(.2 * SR)), 500, 4200) * np.exp(-T(.2) * 22), a, g) for a, g in ((0, .7), (.03, .4))]; [put(b, plop(rng.uniform(500, 1500)), rng.uniform(.04, .4), .5, rng.uniform(-.6, .6)) for _ in range(9)]; save('splash', room(b, .4, .12), .6, '64k')
json.dump(LOOPS, open(out + '/loops.json', 'w')); print(LOOPS)
