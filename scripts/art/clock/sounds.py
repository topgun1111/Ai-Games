"""Clock Town efektleri ve müzik kutusu ezgisi (özgün; hepsi koddan): python sounds.py CIKTI"""
import numpy as np, subprocess, sys, os
from scipy.signal import fftconvolve, butter, sosfilt
SR = 44100; out = sys.argv[1]; os.makedirs(out, exist_ok=True); rng = np.random.default_rng(3)
T = lambda d: np.arange(int(d * SR)) / SR
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f): return sosfilt(butter(2, f, 'low', fs=SR, output='sos'), x)
def room(x, sec=1.1, wet=.22, seed=1):
    r = np.random.default_rng(seed); n = int(sec * SR); t = np.arange(n) / SR; L = []
    for k in range(2): ir = r.normal(size=n) * np.exp(-t * 5.2 / sec); ir = lp(ir, 5200); ir[:int(.008 * SR)] = 0; L.append(ir / np.sqrt((ir ** 2).sum()))
    x = x if x.ndim == 2 else np.stack([x, x], 1); y = np.zeros((len(x) + n - 1, 2)); y[:len(x)] = x
    for k in range(2): y[:, k] += wet * fftconvolve(x[:, k], L[k])
    return y
def tine(f, d=2.2, v=1.0):
    """Müzik kutusu dişi: temel ses, zayıf üst sesler ve küçük tıkırtı."""
    t = T(d); a = np.exp(-t * (2.1 + f / 900)); y = np.sin(2 * np.pi * f * t) * a + .28 * np.sin(2 * np.pi * 2.003 * f * t) * np.exp(-t * (4 + f / 500)) + .16 * np.sin(2 * np.pi * 5.4 * f * t) * np.exp(-t * 16) * (f < 2400) + .06 * np.sin(2 * np.pi * 9.1 * f * t) * np.exp(-t * 40) * (f < 1400)
    c = bp(rng.normal(size=len(t)), 2500, 7000) * np.exp(-t * 260) * .12; y = (y + c) * v; y[:60] *= np.linspace(0, 1, 60); y[-400:] *= np.linspace(1, 0, 400); return y
def bellp(f, d, parts, v=1):
    t = T(d); y = sum(a * np.sin(2 * np.pi * f * r * t + i) * np.exp(-t * k) for i, (r, a, k) in enumerate(parts)); y[:40] *= np.linspace(0, 1, 40); return y * v
def save(name, x, peak=.85, br='96k', loop=None):
    x = x if x.ndim == 2 else np.stack([x, x], 1); x = x / np.abs(x).max() * peak; p = f'/tmp/{name}.wav'
    from scipy.io import wavfile; wavfile.write(p, SR, (x * 32767).astype('<i2')); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-c:a', 'libmp3lame', '-b:a', br, f'{out}/{name}.mp3'], check=True)
def put(buf, x, at, g=1, pan=0):
    i = int(at * SR); n = min(len(x), len(buf) - i)
    if n > 0: buf[i:i + n, 0] += x[:n] * g * (1 - max(0, pan)); buf[i:i + n, 1] += x[:n] * g * (1 + min(0, pan))
midi = lambda m: 440 * 2 ** ((m - 69) / 12)
# --- efektler
for i, f in enumerate((1900, 2250, 2600)):
    t = T(.09); y = bp(rng.normal(size=len(t)), f * .7, f * 1.5) * np.exp(-t * 170) + .5 * np.sin(2 * np.pi * f * .42 * t) * np.exp(-t * 120); y += .4 * np.roll(y, int(.012 * SR)) * (t > .012); save(f'tick{i + 1}', y, .55, '64k')
save('ding', room(bellp(2093, 2.4, [(1, 1, 2.6), (2.76, .5, 5), (5.4, .28, 9), (1.005, .5, 2.2), (8.9, .1, 20)]), .7, .12), .8)
b = np.zeros((int(4.2 * SR), 2)); put(b, bellp(392, 4, [(.5, .5, 1), (1, 1, 1.2), (1.19, .4, 1.6), (1.5, .35, 2), (2, .6, 1.9), (2.74, .3, 3), (3.76, .14, 5), (5.4, .08, 9)]), 0); save('chime', room(b, 1.8, .3), .8)
def seq(notes, step, d=1.6, v=.9): b = np.zeros((int((len(notes) * step + d) * SR), 2)); [put(b, tine(midi(n), d, v), i * step, 1, (-1) ** i * .25) for i, n in enumerate(notes) if n]; return b
save('right', room(seq([79, 83, 86, 91], .085), 1.0, .2), .85)
b = np.zeros((int(.7 * SR), 2)); [put(b, (np.sin(2 * np.pi * f * T(.22) * (1 - .12 * T(.22))) + .3 * bp(rng.normal(size=len(T(.22))), 500, 1500)) * np.exp(-T(.22) * 24), a) for f, a in ((330, 0), (247, .17))]; save('wrong', room(b, .5, .15), .7)
b = np.zeros((int(5 * SR), 2)); [put(b, tine(midi(n), 2.4), a, .8, p) for n, a, p in ((67, 0, -.3), (71, .12, 0), (74, .24, .3), (79, .36, 0), (79, .66, 0), (83, .78, .2), (86, .9, -.2), (91, 1.1, 0), (83, 1.1, .3), (86, 1.1, -.3), (79, 1.1, 0), (55, 1.1, 0), (95, 1.45, .2), (98, 1.6, -.2), (103, 1.75, 0))]; save('win', room(b, 1.8, .3), .85)
t = T(1.0); w = bp(rng.normal(size=len(t)), 300, 2600) * np.sin(np.pi * np.clip(t / 1.0, 0, 1)) ** 2; k = np.zeros((len(t), 2)); put(k, w, 0, .5); [put(k, bp(rng.normal(size=2000), 1500, 4500) * np.exp(-np.arange(2000) / 180), .03 + i * .045, .8) for i in range(20)]; save('wind', room(k, .5, .1), .6)
t = T(.16); save('tap', np.sin(2 * np.pi * (520 + 260 * t / .16) * t) * np.exp(-t * 32) + .25 * bp(rng.normal(size=len(t)), 1200, 3000) * np.exp(-t * 120), .5, '64k')
t = T(.35); save('pop', np.sin(2 * np.pi * np.cumsum(300 + 900 * np.minimum(1, t / .09)) / SR) * np.exp(-t * 16), .5, '64k')
# --- müzik: 3/4, Sol majör, 24 ölçü. Ezgi özgündür.
bpm = 104; q = 60 / bpm; bars = 24
chords = ['G', 'Em', 'C', 'D', 'G', 'Bm', 'C', 'D', 'G', 'Em', 'Am', 'D', 'G', 'C', 'D', 'G', 'C', 'G', 'Am', 'Em', 'C', 'G', 'D', 'G']
C = dict(G=(43, 59, 62), Em=(40, 59, 64), C=(48, 60, 64), D=(50, 57, 66), Bm=(47, 59, 66), Am=(45, 60, 64))
mel = [[(0, 83), (1, 86), (2, 83)], [(0, 79), (1.5, 81), (2, 83)], [(0, 84), (1, 83), (2, 79)], [(0, 81)], [(0, 83), (1, 86), (2, 91)], [(0, 90), (1.5, 88), (2, 86)], [(0, 88), (1, 86), (2, 84)], [(0, 86), (2, 81)],
       [(0, 83), (.5, 84), (1, 86), (2, 83)], [(0, 79), (1, 83), (2, 88)], [(0, 84), (1, 88), (2, 84)], [(0, 81), (1, 84), (2, 78)], [(0, 79), (1, 83), (2, 86)], [(0, 88), (1.5, 86), (2, 84)], [(0, 81), (1, 83), (2, 78)], [(0, 79)],
       [(0, 88), (.5, 91), (1, 88), (2, 84)], [(0, 86), (.5, 91), (1, 86), (2, 83)], [(0, 84), (.5, 88), (1, 84), (2, 81)], [(0, 83), (1, 79), (2, 76)], [(0, 84), (1, 86), (2, 88)], [(0, 91), (1.5, 90), (2, 86)], [(0, 81), (.5, 83), (1, 84), (1.5, 81), (2, 78)], [(0, 79), (1, 83), (2, 79)]]
L = bars * 3 * q; b = np.zeros((int((2 * L + 4) * SR), 2))
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 3 * q; a, c, d = C[chords[i]]; put(b, tine(midi(a + 12), 2.4), t0, .34, -.2); put(b, tine(midi(c + 12), 1.6), t0 + q, .16, -.35); put(b, tine(midi(d + 12), 1.6), t0 + q + .012, .15, .1); put(b, tine(midi(c + 12), 1.6), t0 + 2 * q, .14, -.35); put(b, tine(midi(d + 12), 1.6), t0 + 2 * q + .01, .13, .1)
        for at, n in mel[i]: put(b, tine(midi(n), 2.6), t0 + at * q + rng.uniform(0, .008), .5 if at == 0 else .4, .22)
y = room(b, 2.0, .3, 4); y = y[int(L * SR):int((2 * L) * SR) + int(.6 * SR)]; pre = room(b, 2.0, .3, 4)[int((L - .5) * SR):int(L * SR)]; save('music', np.concatenate([pre, y]), .8, '96k'); print('LOOP', .5, .5 + L)
# --- ortam: gündüz kuşları, gece cırcır böceği (12 sn döngü, uçlar birleştirilir)
def loopit(x, f=1.0): n = int(f * SR); w = np.linspace(0, 1, n)[:, None]; e = x[-n:]; x = x[:-n].copy(); x[:n] = x[:n] * np.sqrt(w) + e * np.sqrt(1 - w); return np.concatenate([x[-int(.5 * SR):], x, x[:int(.5 * SR)]])
b = np.zeros((13 * SR, 2)); b += lp(rng.normal(size=(13 * SR, 2)).T, 500).T * .012
def chirp(f0, f1, d, tr=0): t = T(d); return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * t / d + tr * np.sin(2 * np.pi * 28 * t)) / SR) * np.sin(np.pi * t / d) ** 1.5
for a, p, kind in ((.6, -.5, 0), (2.3, .4, 1), (3.9, -.2, 2), (5.2, .6, 0), (6.9, -.6, 1), (8.4, .1, 2), (9.9, .5, 0), (11.2, -.3, 1)):
    if kind == 0: [put(b, chirp(3600 + 300 * j, 4300 - 200 * j, .09), a + j * .13, .10, p) for j in range(4)]
    if kind == 1: put(b, chirp(2700, 3300, .16), a, .10, p); put(b, chirp(3300, 2500, .22), a + .2, .10, p)
    if kind == 2: put(b, chirp(4200, 4500, .55, 420), a, .06, p)
save('day', loopit(room(b, 1.4, .5, 7)[:13 * SR]), .5, '64k')
t = np.arange(13 * SR) / SR; g = np.zeros((13 * SR, 2))
for f, p, r, ph in ((4300, -.5, 1.0, 0), (4650, .5, .8, .4), (3900, 0, .62, .1)): m = (np.sin(2 * np.pi * 32 * t) > -.2) * (((t * r + ph) % 1) < .42); m = lp(m.astype(float), 90); y = np.sin(2 * np.pi * f * t) * m * .05; g[:, 0] += y * (1 - max(0, p)); g[:, 1] += y * (1 + min(0, p))
g += lp(rng.normal(size=(13 * SR, 2)).T, 350).T * .02; save('night', loopit(g), .4, '64k')
