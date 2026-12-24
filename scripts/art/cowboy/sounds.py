"""Kovboy oyununun sesleri ve müziği (özgün; hepsi koddan): python sounds.py CIKTI   -> *.mp3 ve loops.json"""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt
from scipy.io import wavfile
SR = 44100; out = sys.argv[1]; os.makedirs(out, exist_ok=True); rng = np.random.default_rng(7)
T = lambda d: np.arange(int(d * SR)) / SR; noise = lambda n: rng.normal(size=n); midi = lambda m: 440 * 2 ** ((m - 69) / 12)
def flt(x, f, kind, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x, axis=0)
bp = lambda x, lo, hi, o=2: flt(x, [lo, hi], 'band', o); lp = lambda x, f, o=2: flt(x, f, 'low', o); hp = lambda x, f, o=2: flt(x, f, 'high', o)
def room(x, sec=1., wet=.2, seed=1, damp=5200):
    r = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR; x = x if x.ndim == 2 else np.stack([x, x], 1); y = np.zeros((len(x) + n - 1, 2)); y[:len(x)] = x
    for k in range(2): ir = lp(r.normal(size=n) * np.exp(-t * 5.2 / sec), damp); ir[:int(.01 * SR)] = 0; y[:, k] += wet * fftconvolve(x[:, k], ir / np.sqrt((ir ** 2).sum()))
    return y
def save(name, x, peak=.85, br='96k'):
    x = x if x.ndim == 2 else np.stack([x, x], 1); x = x / np.abs(x).max() * peak; p = f'/tmp/{name}.wav'; wavfile.write(p, SR, (x * 32767).astype('<i2')); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-c:a', 'libmp3lame', '-b:a', br, f'{out}/{name}.mp3'], check=True)
def put(buf, x, at, g=1., pan=0.):
    i = int(at * SR); n = min(len(x), len(buf) - i)
    if n > 0:
        x = x if x.ndim == 2 else np.stack([x, x], 1); buf[i:i + n, 0] += x[:n, 0] * g * (1 - max(0, pan)); buf[i:i + n, 1] += x[:n, 1] * g * (1 + min(0, pan))
def modes(d, parts, v=1): t = T(d); return v * sum(a * np.sin(2 * np.pi * f * t + i) * np.exp(-t * k) for i, (f, a, k) in enumerate(parts))
def pluck(f, d=1.2, bright=.5, damp=.996, body=(), snap=.2):
    """Telli çalgı (Karplus-Strong), ayarlı gecikmeyle."""
    n = int(d * SR); N = SR / f - (.5 if bright < .8 else .32); k = int(N); fr = N - k; b = noise(k + 2); b = lp(b, 1500 + 9000 * bright, 1); b -= b.mean(); y = np.zeros(n + k + 2); y[:k + 2] = b / np.abs(b).max(); m = k + 2
    while m < len(y):  # blok blok: bir periyot ileri
        e = min(len(y), m + k); i = np.arange(m, e); p = y[i - k - 1] * (1 - fr) + y[np.maximum(0, i - k - 2)] * fr; q = y[i - k] * (1 - fr) + y[i - k - 1] * fr; y[m:e] = damp * (.5 * p + .5 * q) if bright < .8 else damp * (.32 * p + .68 * q); m = e
    y = y[:n]
    for f0, w, g in body: y = y + g * bp(y, f0 * (1 - w), f0 * (1 + w))
    y = y + snap * hp(noise(n), 3000) * np.exp(-T(d)[:n] * 300); y[-600:] *= np.linspace(1, 0, 600); return y / np.abs(y).max()
banjo = lambda m, d=.9, v=1.: v * hp(pluck(midi(m), d, .95, .9935, ((620, .35, .9), (1500, .3, .7)), .35) * np.exp(-T(d) * 2.4), 170)
guitar = lambda m, d=2., v=1.: v * pluck(midi(m), d, .42, .9975, ((110, .3, .5), (220, .3, .4)), .1)
bass = lambda m, d=.7, v=1.: v * (pluck(midi(m), d, .1, .996, (), .03) + .5 * np.sin(2 * np.pi * midi(m) * T(d)) * np.exp(-T(d) * 5)) * np.minimum(1, (d - T(d)) * 20)
def whistle(m, d, v=1., slide=0):
    t = T(d + .08); f = midi(m) * 2 ** ((slide * np.exp(-t * 26) + .16 * np.sin(2 * np.pi * 5.4 * t) * np.clip((t - .16) * 5, 0, 1)) / 12); e = np.clip(t / .05, 0, 1) * np.clip((d + .08 - t) / .09, 0, 1); ph = 2 * np.pi * np.cumsum(f) / SR; return v * e * (np.sin(ph) + .05 * np.sin(2 * ph) + .06 * bp(noise(len(t)), midi(m) * .8, midi(m) * 1.3))

# ---- efektler
t = T(.9); crack = hp(noise(len(t)), 900) * np.exp(-t * 75) * 1.1 + bp(noise(len(t)), 250, 2400) * np.exp(-t * 26) * .9; boom = np.sin(2 * np.pi * np.cumsum(58 + 150 * np.exp(-t * 34)) / SR) * np.exp(-t * 13) * 1.2; x = np.tanh((crack + boom) * 1.5); b = np.zeros((int(1.5 * SR), 2)); put(b, x, 0); put(b, lp(x, 1800), .16, .16, -.6); put(b, lp(x, 1200), .29, .11, .6); save('shot', room(b, 1.2, .2, 3, 3000), .9)
b = np.zeros((int(1.4 * SR), 2)); put(b, modes(.3, [(210, 1, 26), (390, .7, 32), (640, .5, 45), (1250, .3, 70)]), 0, .8); put(b, bp(noise(int(.16 * SR)), 700, 5200) * np.exp(-T(.16) * 34), 0, .9)
for i in range(15): f = rng.uniform(420, 1500); put(b, modes(.12, [(f, 1, 60), (f * 1.62, .6, 80), (f * 2.4, .3, 110)]), .03 + rng.exponential(.16), rng.uniform(.15, .5), rng.uniform(-.7, .7))
save('smash', room(b, .7, .15), .85)
save('clang', room(modes(1.1, [(523, .5, 7), (831, .8, 6), (1393, .7, 8), (2217, .45, 11), (3480, .25, 16)]) + np.pad(bp(noise(2500), 1500, 7000) * np.exp(-np.arange(2500) / 240), (0, int(1.1 * SR) - 2500)) * .8, .8, .15), .7)
t = T(.75); f = 2500 * np.exp(-t * 1.9) + 500; save('miss', room((np.sin(2 * np.pi * np.cumsum(f) / SR) * (.6 + .4 * np.sin(2 * np.pi * 31 * t)) * np.exp(-t * 5) * np.clip(t / .02, 0, 1) * .5 + bp(noise(len(t)), 500, 2500) * np.exp(-t * 55)), 1., .25), .6)
b = np.zeros((int(.7 * SR), 2)); t = T(.16); put(b, bp(noise(len(t)), 300, 1500) * np.sin(np.pi * t / .16) ** 2, 0, .35); put(b, modes(.25, [(180, 1, 30), (330, .8, 34), (720, .4, 60)]), .12, 1); put(b, modes(.16, [(240, 1, 40), (520, .5, 60)]), .23, .35); save('up', room(b, .4, .12), .6, '64k')
b = np.zeros((int(1. * SR), 2)); [put(b, bp(noise(int(.07 * SR)), 350, 1300 + 300 * i % 3) * np.sin(np.pi * T(.07) / .07) ** 2, .02 + i * .085 * (1 + i * .05), .8 - i * .07, (-1) ** i * .4) for i in range(8)]; save('spin', b, .5, '64k')
def bell(m, d=1.4, v=1.): f = midi(m); return modes(d, [(f, 1, 4), (f * 2.0, .4, 6), (f * 2.76, .3, 9), (f * 5.4, .12, 18)], v)
b = np.zeros((int(1.9 * SR), 2)); [put(b, bell(n), i * .07, .8, (-1) ** i * .25) for i, n in enumerate((79, 83, 86, 91))]; [put(b, banjo(n - 12, .7), i * .07, .5) for i, n in enumerate((79, 83, 86, 91))]; save('star', room(b, 1., .2), .8)
b = np.zeros((int(1.4 * SR), 2)); [put(b, bell(n, 1.1), i * .1, .7) for i, n in enumerate((79, 83))]; [put(b, banjo(n - 12, .6), i * .1, .45) for i, n in enumerate((79, 83))]; save('silver', room(b, .9, .2), .7)
b = np.zeros((int(1.1 * SR), 2)); [put(b, bass(n, .4), a, .9) for n, a in ((50, 0), (45, .2))]; [put(b, banjo(n, .35), a, .4) for n, a in ((62, 0), (57, .2))]; save('wrong', room(b, .6, .12), .65)
b = np.zeros((int(5 * SR), 2))
for i, (n, a) in enumerate(((67, 0), (71, .13), (74, .26), (79, .39), (74, .52), (79, .65), (83, .78), (86, .91), (91, 1.1))): put(b, banjo(n, .9), a, .6, (-1) ** i * .3); put(b, whistle(n, .16 if i < 8 else 1.6, .5, -2 if i == 8 else 0), a, .5)
[put(b, guitar(n, 2.6), 1.1 + i * .02, .5, .2) for i, n in enumerate((43, 50, 55, 59, 62, 67))]; [put(b, bell(n, 2.2), 1.1 + i * .06, .35, (-1) ** i * .4) for i, n in enumerate((79, 83, 86, 91))]; save('win', room(b, 1.6, .22), .85)
save('tap', modes(.14, [(420, 1, 45), (760, .6, 60), (1500, .25, 90)]) + bp(noise(int(.14 * SR)), 1200, 4000) * np.exp(-T(.14) * 180) * .5, .5, '64k')
b = np.zeros((int(.5 * SR), 2)); [put(b, bp(noise(1300), 1800, 7500) * np.exp(-np.arange(1300) / g) + modes(1300 / SR, [(2300, .5, 160), (3900, .4, 200)]), a, v) for a, g, v in ((0, 120, .6), (.07, 170, 1.), (.2, 110, .45))]; save('cock', room(b, .3, .08), .55, '64k')
b = np.zeros((int(3.4 * SR), 2)); [put(b, guitar(n, 2.6), i * .03, .6, -.2 + i * .08) for i, n in enumerate((38, 45, 50, 54, 57, 62))]; [put(b, whistle(n, d, .7, s), a, .55) for n, a, d, s in ((74, .15, .16, 0), (78, .32, .16, 0), (81, .49, .16, 0), (86, .68, .9, -1.5))]; save('stop', room(b, 1.7, .28), .75)

# ---- müzik: 4/4, Re majör, 16 ölçü, iki kez farklı düzenle. Ezgi özgündür.
bpm = 108; q = 60 / bpm; C = dict(D=(38, 45, [62, 66, 69, 74]), G=(43, 38, [62, 67, 71, 74]), A=(45, 40, [61, 64, 69, 73]), Bm=(47, 42, [62, 66, 71, 74]), Em=(40, 47, [64, 67, 71, 76]))
ch = 'D D G D Bm G A A D D G D Bm A D D'.split()
mel = {0: [(0, 74, 1.4), (1.5, 78, .4), (2, 81, 1.8)], 1: [(0, 78, .9), (1, 76, .4), (1.5, 74, 2)], 2: [(0, 79, 1.4), (1.5, 81, .4), (2, 83, 1.4), (3.5, 81, .4)], 3: [(0, 78, 3.2)], 4: [(0, 83, 1.4), (1.5, 81, .4), (2, 78, 1.8)], 5: [(0, 79, .9), (1, 78, .4), (1.5, 76, 1.9)], 6: [(0, 76, 1.4), (1.5, 78, .4), (2, 76, .9), (3, 73, .9)], 7: [(0, 69, 3.2)],
       8: [(0, 74, 1.4), (1.5, 78, .4), (2, 81, 1.8)], 9: [(0, 86, 1.4), (1.5, 85, .4), (2, 81, 1.8)], 10: [(0, 83, .9), (1, 81, .4), (1.5, 79, .9), (2.5, 81, 1.2)], 11: [(0, 78, 3)], 12: [(0, 83, .9), (1, 85, .9), (2, 86, 1.8)], 13: [(0, 85, .9), (1, 81, .9), (2, 76, 1.4), (3.5, 78, .4)], 14: [(0, 74, 3.4)], 15: []}
roll = [0, 2, 3, 1, 2, 3, 1, 3]; bars = 32; L = bars * 4 * q; one = np.zeros((int((L + 5) * SR), 2)); sw = .045
brush = lambda v, hi=5200: hp(noise(int(.12 * SR)), hi) * np.exp(-T(.12) * 42) * v; clop = lambda f: modes(.1, [(f, 1, 60), (f * 1.9, .5, 90)]) + .3 * bp(noise(int(.1 * SR)), 600, 2500) * np.exp(-T(.1) * 90)
for i in range(bars):
    t0 = i * 4 * q; r, five, n = C[ch[i % 16]]; second = i >= 16
    put(one, bass(r, q * 1.6), t0, .55); put(one, bass(five, q * 1.6), t0 + 2 * q, .45)
    for b_ in (1, 3): [put(one, guitar(x - 12, .55), t0 + b_ * q + j * .008, .16, -.35) for j, x in enumerate(n[:3])]
    for e in range(8): put(one, banjo(n[roll[(e + i) % 8]] + (0 if e % 4 else 0), .55), t0 + e * q / 2 + (sw if e % 2 else 0) + rng.uniform(0, .006), (.26 if e % 2 == 0 else .2) * (1.15 if second else .9), .38)
    for e in range(4): put(one, brush(.10 if e % 2 else .05), t0 + e * q, 1, .1); put(one, clop(620 if e % 2 else 480), t0 + e * q, .10, -.1); put(one, clop(560), t0 + (e + .5) * q + sw, .05, .2)
    for a, m, d in mel[i % 16]:
        if not second: put(one, whistle(m, d * q, .34, -1 if a == 0 else 0), t0 + a * q, 1, -.08)
        else: put(one, guitar(m - 12, max(.8, d * q + .5)), t0 + a * q, .42, -.12); put(one, guitar(m - 24, max(.8, d * q + .4)), t0 + a * q, .2, -.12)
y = room(one, 1.7, .2, 4); n = int(L * SR); y[:len(y) - n] += y[n:]; y = y[:n]; p = int(.5 * SR); save('music', np.concatenate([y[-p:], y, y[:p]]), .8); LOOP = {'music': [.5, round(.5 + n / SR, 5)]}
# ---- ortam: 12 sn döngü
def loopit(name, x, peak): m = SR; w = np.linspace(0, 1, m)[:, None]; e = x[-m:]; x = x[:-m].copy(); x[:m] = x[:m] * np.sqrt(w) + e * np.sqrt(1 - w); LOOP[name] = [.5, round(.5 + len(x) / SR, 5)]; save(name, np.concatenate([x[-SR // 2:], x, x[:SR // 2]]), peak, '64k')
t = T(13); w = np.stack([lp(noise(len(t)), 420) * (.5 + .5 * np.sin(2 * np.pi * t / 6.5 + k)) + bp(noise(len(t)), 500, 760, 3) * .8 * np.clip(np.sin(2 * np.pi * t / 13 * 2 + 1 + k * .4), 0, 1) ** 2 for k in (0, .6)], 1); b = w * .5
def eagle(): u = T(.75); f = 2700 * np.exp(-u * .75) + 60 * np.sin(2 * np.pi * 22 * u); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * u / .75) ** .8 * .06
put(b, eagle(), 4.2, 1, -.5); put(b, eagle(), 5.05, .7, -.4); loopit('day', room(b, 2., .35, 8)[:13 * SR], .45)
b = lp(noise(len(t) * 2).reshape(-1, 2), 300) * .05
for k, (f, rate, pan) in enumerate(((4300, 3.1, -.6), (4750, 2.7, .6), (3900, 2.2, .1))):
    a = k * .13
    while a < 12.6: [put(b, np.sin(2 * np.pi * f * T(.028)) * np.sin(np.pi * T(.028) / .028) ** 2, a + j * .04, .05, pan) for j in range(3)]; a += 1 / rate
def howl(d, f0, f1): u = T(d); f = f0 + (f1 - f0) * np.sin(np.pi * np.clip(u / d * 1.1, 0, 1)) ** .7 + 6 * np.sin(2 * np.pi * 5 * u); ph = 2 * np.pi * np.cumsum(f) / SR; return (np.sin(ph) + .3 * np.sin(2 * ph) + .1 * np.sin(3 * ph)) * np.sin(np.pi * u / d) ** .7
put(b, lp(howl(1.9, 420, 760), 1400), 5.4, .035, .5); put(b, lp(howl(1.4, 470, 700), 1400), 7.5, .025, .6); loopit('night', room(b, 2.2, .4, 9)[:13 * SR], .45)
json.dump(LOOP, open(f'{out}/loops.json', 'w')); print(LOOP)
