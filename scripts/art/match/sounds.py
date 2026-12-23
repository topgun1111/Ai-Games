"""Oyunun sesleri: kabarcık (Minnaert modeli), kabuk/ahşap/metal (modal sentez), telli çalgı (Karplus-Strong), müzik ve deniz sesi.
Kullanım: python sounds.py CIKTI   -> sfx.mp3 (arka arkaya klipler) + sounds.json + music.mp3 + sea.mp3. Hiçbir hazır kayıt kullanılmaz."""
import numpy as np, json, subprocess, sys, os
from scipy.signal import fftconvolve, butter, sosfilt, lfilter
SR = 44100; OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
T = lambda d: np.arange(int(d * SR)) / SR
def filt(x, f, kind='low', o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x, axis=0)
class Mix:
    def __init__(s, d): s.a = np.zeros((int(d * SR), 2))
    def add(s, x, at=0, vol=1, pan=0):
        if x.ndim == 1: x = np.stack([x * np.cos((pan + 1) * np.pi / 4), x * np.sin((pan + 1) * np.pi / 4)], 1) * 1.2
        i = int(at * SR); n = min(len(x), len(s.a) - i)
        if n > 0: s.a[i:i + n] += x[:n] * vol
        return s
def room(d=1.6, bright=5200, pre=.012, seed=1):
    r = np.random.default_rng(seed); t = T(d); n = r.normal(size=(len(t), 2)) * np.exp(-t * 5.2 / d)[:, None]
    lo, hi = filt(n, 900), filt(n, bright) * np.exp(-t * 4)[:, None]; h = lo * .9 + hi * .5; k = int(pre * SR); h = np.concatenate([np.zeros((k, 2)), h])
    for q in (.017, .029, .041): h[int(q * SR)] += r.uniform(-1, 1, 2) * 6
    return h / np.sqrt((h ** 2).sum(0))
ROOM, HALL = room(1.1), room(2.6, 4200, .02, 3)
def wet(x, h=ROOM, amt=.28):
    y = np.stack([fftconvolve(x[:, c], h[:, c]) for c in (0, 1)], 1); y[:len(x)] += x * (1 / amt - 1) * .9; return y * amt
def bubble(r, rise=.1, a=1):
    """Yarıçapı r (metre) olan hava kabarcığı."""
    f = 3.26 / r; d = .13 / r + .0072 * r ** -1.5; t = T(min(.5, 7 / d)); s = rise * d
    return a * np.sin(2 * np.pi * f * (t + s * t * t / 2)) * np.exp(-d * t) * np.minimum(1, t * f)
def bubbles(d, n, r0=.0015, r1=.007, shape=lambda u: 1, rise=.12):
    m = Mix(d + .5)
    for _ in range(n):
        u = rng.random(); r = np.exp(rng.uniform(np.log(r0), np.log(r1))); m.add(bubble(r, rng.uniform(.05, rise), rng.uniform(.3, 1) * (r / r1) ** .5), u * d, shape(u), rng.uniform(-.6, .6))
    return m.a
def modal(f, parts, d, a=1, click=.004):
    t = T(d); x = sum(g * np.sin(2 * np.pi * f * k * t + rng.uniform(0, .4)) * np.exp(-t * q) for k, g, q in parts); return a * x * np.minimum(1, t / click)
kalimba = lambda f, d=1.6, a=1: modal(f, [(1, 1, 3.6), (2.0, .16, 5), (5.42, .20, 16), (8.9, .07, 30)], d, a, .003)
marimba = lambda f, d=.9, a=1: modal(f, [(1, 1, 6.5), (3.93, .30, 17), (9.2, .10, 40)], d, a, .002)
vibes = lambda f, d=2.4, a=1: modal(f, [(1, 1, 2.1), (4, .28, 4.5), (10.1, .06, 14)], d, a, .003) * (1 + .18 * np.sin(2 * np.pi * 5.2 * T(d)))
glass = lambda f, d=1.8, a=1: modal(f, [(1, 1, 3.4), (2.76, .42, 5.6), (5.40, .20, 9), (8.93, .10, 15)], d, a, .001)
def pluck(f, d=1.2, a=1, bright=.5):
    n = int(SR / f); b = filt(rng.uniform(-1, 1, n + 200), 2000 + 7000 * bright)[200:]; x = np.zeros(int(d * SR)); x[:n] = b - b.mean()
    y = lfilter([1], np.concatenate([[1], np.zeros(n - 1), [-.4975 * .998, -.4975 * .998]]), x); return a * y / (np.abs(y).max() + 1e-9) * np.minimum(1, (len(y) - np.arange(len(y))) / 900)
def noise(d, lo, hi, env): t = T(d); return filt(filt(rng.normal(size=len(t)), hi), lo, 'high') * env(t / d)
def knock(f, d=.18, a=1, hard=1):
    return modal(f, [(1, 1, 38), (1.58, .7, 52), (2.41, .55, 60), (3.77, .35 * hard, 85), (5.3, .2 * hard, 120)], d, a, .0006) + noise(d, 900, 6000, lambda u: np.exp(-u * 60)) * .12 * hard
def creak(d, f0, f1, res, a=1):
    """Tutukluk-kayma sürtünmesi: düzensiz darbeler ahşap ya da kabuk rezonanslarından geçer."""
    n = int(d * SR); x = np.zeros(n); t = 0
    while t < d:
        u = t / d; f = (f0 + (f1 - f0) * u) * (1 + .22 * np.sin(u * 17)) * rng.uniform(.86, 1.16); x[int(t * SR)] = rng.uniform(.5, 1); t += 1 / f
    y = np.zeros(n)
    for f, q, g in res:
        w = 2 * np.pi * f / SR; r = np.exp(-np.pi * f / q / SR); y += g * lfilter([1 - r], [1, -2 * r * np.cos(w), r * r], x)
    u = np.arange(n) / n; return a * y / np.abs(y).max() * np.sin(np.pi * u ** .7) ** .6
def norm(x, peak=.8): return x * peak / (np.abs(x).max() + 1e-9)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
S = {}
SHELL = [(640, 9, 1), (1130, 11, .8), (1890, 14, .6), (3150, 14, .35)]; WOOD = [(210, 7, 1), (430, 9, .9), (780, 10, .7), (1350, 12, .4), (2300, 12, .2)]
def opening(k):
    m = Mix(.95); m.add(creak(.20, 60, 150 + 30 * k, SHELL), 0, .28).add(knock(760 + 90 * k, .12), .0, .20)
    m.add(bubbles(.42, 22, .0014, .0052, lambda u: 1 - .6 * u), .05, .75).add(bubble(.0068, .16), .13, 1).add(bubble(.0050 - .0004 * k, .2), .21, .7, .3); return m.a
for k in range(3): S[f'open{k + 1}'] = wet(opening(k), amt=.22)
m = Mix(.6); m.add(knock(520, .22), .05, .9).add(knock(830, .15), .062, .5).add(bubbles(.2, 7, .002, .005), .08, .45); S['close'] = wet(m.a, amt=.24)
m = Mix(.35); m.add(marimba(hz(79), .3), 0, .5).add(bubble(.0036, .2), .01, .7); S['tap'] = wet(m.a, amt=.15)
def chime(notes, gap, gold=False):
    m = Mix(1.9)
    for i, n in enumerate(notes):
        m.add(kalimba(hz(n)), i * gap, .55, -.3 + .2 * i).add(glass(hz(n + 12), 1.4), i * gap + .004, .20, .3 - .2 * i)
        if gold: m.add(vibes(hz(n - 12), 1.8), i * gap, .28)
    for i in range(26 if gold else 12): m.add(glass(hz(rng.choice([96, 98, 100, 103, 105, 108, 110])), .7), .16 + rng.random() * .8, .035 + .02 * gold, rng.uniform(-.9, .9))
    return m.add(bubbles(.6, 12, .0012, .003), .1, .30).a
S['match'] = wet(chime([77, 81, 84, 89], .075), HALL, .30); S['match2'] = wet(chime([79, 83, 86, 91], .07), HALL, .30); S['match3'] = wet(chime([81, 85, 88, 93, 97], .062), HALL, .30)
S['gold'] = wet(chime([77, 81, 84, 89, 93, 96], .085, True), HALL, .34)
m = Mix(.9); m.add(marimba(hz(60)), 0, .8).add(marimba(hz(56)), .16, .8).add(bubble(.012, .05), .02, .7).add(bubble(.014, .04), .19, .7); S['miss'] = wet(m.a, amt=.25)
m = Mix(2.6)
for i, (v, p) in enumerate(((1, 0), (.32, .5), (.13, -.5))):
    t = T(1.3); m.add((np.sin(2 * np.pi * 1180 * t) + .35 * np.sin(2 * np.pi * 1186 * t)) * np.exp(-t * 4.6) * np.minimum(1, t / .006), .02 + i * .52, .6 * v, p)
S['sonar'] = wet(m.a, HALL, .42)
def wobble(d, f0, f1, rate, depth):
    t = T(d); u = t / d; f = (f0 + (f1 - f0) * u) * (1 + depth * np.sin(2 * np.pi * rate * t)); p = np.cumsum(f) / SR * 2 * np.pi
    x = np.sin(p) + .45 * np.sin(2 * p) + .25 * np.sin(3 * p); return filt(x, 2200) * np.sin(np.pi * np.clip(u, 0, 1)) ** .5
m = Mix(1.5); m.add(bubbles(1.0, 26, .003, .012), 0, .8)
for i, (f, d) in enumerate(((210, .17), (260, .15), (230, .15), (300, .24))): m.add(wobble(d, f, f * 1.35, 15, .12), .10 + i * .19, .30, (-1) ** i * .25)
S['octo'] = wet(m.a, amt=.25)
swish = noise(.75, 200, 2400, lambda u: np.sin(np.pi * u) ** 2.2); m = Mix(1.0); m.add(swish, 0, .9, -.3).add(noise(.6, 500, 3800, lambda u: np.sin(np.pi * u) ** 3), .12, .5, .4).add(bubbles(.7, 24, .0014, .005), .05, .6); S['swap'] = wet(m.a, amt=.25)
def coin(at, m, v): f = rng.uniform(2300, 4300); m.add(modal(f, [(1, 1, 13), (1.47, .7, 17), (2.09, .6, 21), (2.56, .4, 26), (3.4, .25, 35)], .45, 1, .0004), at, v, rng.uniform(-.6, .6))
m = Mix(3.0); m.add(knock(300, .2, hard=.6), 0, .8).add(knock(1650, .1), .03, .35).add(creak(1.05, 24, 62, WOOD), .12, .75).add(knock(170, .3, hard=.4), 1.12, .8)
for i in range(30): coin(1.0 + rng.random() ** 1.6 * 1.3, m, rng.uniform(.03, .10))
m.add(chime([77, 81, 84, 89, 93], .09, True), 1.05, .55); S['chest'] = wet(m.a, HALL, .26)
m = Mix(.5); [coin(.0 + i * .045, m, .3 - .05 * i) for i in range(3)]; S['pearl'] = wet(m.add(bubble(.0032, .2), 0, .6).a, amt=.25)
m = Mix(.35); m.add(knock(620, .16, hard=.7), 0, .7).add(marimba(hz(84), .3), 0, .25); S['tile'] = wet(m.a, amt=.15)
m = Mix(.5); m.add(knock(210, .2, hard=.4), 0, .7).add(knock(190, .2, hard=.4), .11, .7); S['nope'] = wet(m.a, amt=.18)
m = Mix(1.2); m.add(vibes(hz(72), 1.0), 0, .5, -.3).add(vibes(hz(77), 1.1), .13, .55, .3); S['turn'] = wet(m.a, HALL, .25)
m = Mix(4.4); q = .165
for i, (n, at) in enumerate(((65, 0), (69, 1), (72, 2), (77, 3), (72, 4.5), (77, 5.25), (81, 6), (84, 8))):
    for k, v in ((0, .5), (12, .25)): m.add(marimba(hz(n + k), 1.2), at * q, v, -.3).add(kalimba(hz(n + k + 12), 1.6), at * q, v * .5, .3)
    m.add(pluck(hz(n - 12), 1.4), at * q, .28)
for n in (65, 69, 72, 77, 81): m.add(vibes(hz(n), 2.6), 8 * q, .26, (n - 72) / 14).add(pluck(hz(n), 2.0), 8 * q + (n - 65) * .003, .2)
for i in range(26): coin(8 * q + rng.random() * 1.2, m, .04)
S['win'] = wet(m.add(bubbles(2.2, 50, .0014, .005), .9, .35).a, HALL, .28)

# ---- Müzik: bu oyun için yazılmış 16 ölçülük sakin ada havası (Fa majör, 100 vuruş). Döngü ucu ucuna eklenir.
bpm = 100; b = 60 / bpm; bars = 16; L = bars * 4 * b; M = Mix(L + 5)
ch = {'F': (53, 57, 60, 65), 'Dm': (50, 57, 62, 65), 'Bb': (46, 58, 62, 65), 'C': (48, 55, 60, 64), 'Am': (45, 57, 60, 64), 'Gm': (43, 58, 62, 67)}
prog = 'F Dm Bb C F Dm Gm C Bb C Am Dm Gm C F C'.split()
mel = ['0:69 1.5:72 2:74 3:72', '0:69 .75:67 1.5:65 3:62', '0:65 1:67 1.5:70 2.5:69 3:67', '0:67 1.5:64 2:67', '0:69 1.5:72 2:77 3:74', '0:72 .75:74 1.5:72 2.5:69', '0:70 1:69 1.5:67 2.5:65 3:62', '0:64 1:67 1.5:72',
       '0:74 .5:74 1.5:77 2.5:74', '0:72 .5:72 1.5:76 2.5:72', '0:69 1:72 1.5:76 2.5:74 3:72', '0:69 1.5:65', '0:62 .5:65 1:67 1.5:70 2.5:74', '0:72 1:70 1.5:67 2.5:64', '0:65 1.5:69 2:72', '0:79 .5:76 1:72 1.5:70 2:67 3:64']
for i, (c, ml) in enumerate(zip(prog, mel)):
    t0 = i * 4 * b; root, *up = ch[c]
    for at, n, v in ((0, root, .42), (1.5, root, .26), (2.5, root + 7, .30)):
        t = T(.75); f = hz(n - 12 if n > 47 else n); M.add((np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 4.2) * np.minimum(1, t / .008), t0 + at * b, v)
    for at, v in ((.5, .10), (1, .07), (1.5, .11), (2.5, .10), (3, .07), (3.5, .11)):
        for k, n in enumerate(up): M.add(pluck(hz(n + 12), .55, bright=.25), t0 + at * b + k * .011 + rng.normal(0, .003), v, -.35)
    for tok in ml.split():
        at, n = tok.split(':'); at, n = float(at), int(n); v = rng.uniform(.30, .38)
        M.add(kalimba(hz(n), 1.8), t0 + at * b, v, .22)
        if i >= 8: M.add(marimba(hz(n - 12), .9), t0 + at * b, .16, -.1)
    for n in up: M.add(vibes(hz(n), 2.6), t0, .045, .1)
    for s in range(8): M.add(noise(.07, 5200, 11000, lambda u: np.sin(np.pi * u ** .5)), t0 + s * b / 2 + (.02 if s % 2 else 0), .035 if s % 2 else .018, .5)
mu = wet(M.a, HALL, .20); n = int(L * SR); loop = mu[:n].copy(); tail = mu[n:2 * n]; loop[:len(tail)] += tail
# ---- Deniz: alçak uğultu + seyrek kabarcık, 16 sn döngü
d = 16; n2 = int(d * SR); X = np.fft.rfftfreq(n2, 1 / SR); sea = np.zeros((n2, 2))
for c in (0, 1):
    a = 1 / (1 + (X / 160) ** 1.7) * (X > 30); sea[:, c] = np.fft.irfft(a * np.exp(1j * rng.uniform(0, 2 * np.pi, len(X))) * np.sqrt(n2), n2)
t = np.arange(n2) / n2; sea *= (1 + .35 * np.sin(2 * np.pi * 2 * t) + .2 * np.sin(2 * np.pi * 5 * t + 1))[:, None]; sea = norm(sea, .35); bb = np.zeros((n2, 2))
for _ in range(9):
    g = bubbles(rng.uniform(.4, 1.1), rng.integers(4, 14), .0018, .006); at = rng.integers(0, n2); v = rng.uniform(.1, .28); idx = (at + np.arange(len(g))) % n2; np.add.at(bb, idx, g * v)
bw = np.stack([np.fft.irfft(np.fft.rfft(bb[:, c]) * np.fft.rfft(np.pad(HALL[:, c], (0, n2 - len(HALL)))), n2) for c in (0, 1)], 1); sea += bb * .6 + bw * .5

def mp3(x, name, q, pad=0):
    """Döngülerde başa ve sona pay eklenir; oyun yalnız ortadaki döngüyü çalar (mp3 gecikmesi duyulmaz)."""
    if pad: p = int(pad * SR); x = np.concatenate([x[-p:], x, x[:p]])
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', '-c:a', 'libmp3lame', '-b:a', q, f'{OUT}/{name}'], input=x.astype('<f4').tobytes(), check=True)
    return open(f'{OUT}/{name}', 'rb').read()
VOL = {'tap': .35, 'open1': .55, 'open2': .55, 'open3': .55, 'close': .5, 'miss': .55, 'sonar': .6, 'octo': .6, 'swap': .5, 'tile': .5, 'nope': .5, 'turn': .4, 'pearl': .4, 'match': .65, 'match2': .65, 'match3': .65}
clips, blob = {}, b''
for k, x in S.items():
    e = np.nonzero(np.abs(x).max(1) > .002 * np.abs(x).max())[0][-1]; x = x[:e + 1].copy(); f = min(len(x), 1500); x[-f:] *= np.linspace(1, 0, f)[:, None]
    by = mp3(norm(x, VOL.get(k, .75)), '_t.mp3', '96k'); clips[k] = [len(blob), len(by)]; blob += by
os.remove(f'{OUT}/_t.mp3'); open(f'{OUT}/sfx.mp3', 'wb').write(blob)
mp3(norm(loop, .75), 'music.mp3', '96k', .5); mp3(norm(sea, .6), 'sea.mp3', '64k', .5)
json.dump({'clips': clips, 'loops': {'music': [.5, L], 'sea': [.5, d]}}, open(f'{OUT}/sounds.json', 'w'), separators=(',', ':'))
if len(sys.argv) > 2:
    np.savez(sys.argv[2], music=loop, sea=sea, **S)
