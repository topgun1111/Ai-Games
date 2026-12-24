"""Word Snake sesleri: efektler, orman ve müzik koddan üretilir. python sounds.py ../../../games/snake/sound"""
import sys, os, json, subprocess, tempfile, wave
import numpy as np
from scipy.signal import fftconvolve, butter, sosfilt

OUT = sys.argv[1]
SR = 44100
rng = np.random.default_rng(3)
TAU = 2 * np.pi
T = lambda s: np.arange(int(s * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def band(x, lo=None, hi=None, order=2):
    if lo and hi:
        s = butter(order, [lo, hi], 'band', fs=SR, output='sos')
    elif lo:
        s = butter(order, lo, 'high', fs=SR, output='sos')
    else:
        s = butter(order, hi, 'low', fs=SR, output='sos')
    return sosfilt(s, x)


def noise(s):
    return rng.standard_normal(int(s * SR))


def room(length, bright, seed):
    r = np.random.default_rng(seed)
    t = T(length)
    ir = r.standard_normal((2, len(t))) * np.exp(-t * 6.9 / length)
    ir = np.stack([band(c, 180, bright) for c in ir])
    ir[:, :int(.012 * SR)] = 0
    for d, g in ((.013, .5), (.021, .4), (.034, .3), (.047, .24)):
        ir[0, int(d * SR)] += g * 6; ir[1, int(d * 1.13 * SR)] += g * 6
    return ir / np.sqrt((ir ** 2).sum(1, keepdims=True))


ROOM, HALL = room(.5, 5500, 1), room(1.9, 4800, 2)


def wet(x, ir, amount):
    x = np.atleast_2d(x)
    x = np.repeat(x, 2, 0) if x.shape[0] == 1 else x
    y = np.stack([fftconvolve(x[i], ir[i]) for i in (0, 1)])
    y[:, :x.shape[1]] += 0
    out = y * amount
    out[:, :x.shape[1]] += x
    return out


def modal(f, partials, dur, vel=1.):
    """Vurulan tahta ya da metal: (oran, güç, sönüm süresi) toplamı."""
    t = T(dur)
    y = np.zeros(len(t))
    for r, a, d in partials:
        if f * r < SR * .45:
            y += a * np.sin(TAU * f * r * t + rng.uniform(0, .4)) * np.exp(-t / d)
    return y * vel * np.minimum(t / .0012, 1)


def marimba(m, vel=1., dur=1.3):
    f = hz(m); k = (220 / f) ** .45
    y = modal(f, [(1, 1, .42 * k), (3.93, .22 * vel, .09 * k), (9.4, .10 * vel, .035), (1.003, .3, .5 * k)], dur, vel)
    n = band(noise(.03), 500, 3800) * np.exp(-T(.03) / .005) * .16 * vel
    y[:len(n)] += n
    return y


def kalimba(m, vel=1., dur=1.8):
    f = hz(m)
    y = modal(f, [(1, 1, .75), (2.003, .12, .35), (5.4, .10 * vel, .10), (6.3, .05, .06)], dur, vel)
    n = band(noise(.02), 1800, 7000) * np.exp(-T(.02) / .003) * .12 * vel
    y[:len(n)] += n
    return y


def flute(m, dur, vel=1., slide=0.):
    t = T(dur + .12)
    f0 = hz(m)
    vib = .0055 * np.sin(TAU * 5.1 * t) * np.clip((t - .22) / .3, 0, 1)
    f = f0 * (1 + vib) * 2 ** (slide * np.exp(-t / .05) / 12)
    ph = TAU * np.cumsum(f) / SR
    env = np.minimum(t / .055, 1) * np.minimum(np.maximum(dur + .12 - t, 0) / .12, 1)
    y = np.sin(ph) + .16 * np.sin(2 * ph) * (1 + .3 * np.sin(TAU * 5.1 * t)) + .09 * np.sin(3 * ph) + .02 * np.sin(4 * ph)
    b = band(noise(len(t) / SR)[:len(t)], f0 * .9, min(f0 * 3.2, 9000))
    b2 = b * (.22 * np.exp(-t / .05) + .055)
    return (y * .8 + b2) * env * vel * (.92 + .08 * np.sin(TAU * 4.4 * t + 1))


def conga(m, vel=1., slap=False):
    d = .16 if slap else .34
    t = T(.6)
    f = hz(m) * (1 + .22 * np.exp(-t / .018))
    y = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / (d * .42)) + .35 * np.sin(TAU * np.cumsum(f * 1.59) / SR) * np.exp(-t / .05)
    n = band(noise(.6), 900 if slap else 300, 5000 if slap else 1800) * np.exp(-t / (.018 if slap else .008)) * (.5 if slap else .22)
    return (y + n) * vel


def shaker(vel=1.):
    t = T(.11)
    return band(noise(.11), 4500, 12000) * (np.minimum(t / .02, 1) * np.exp(-np.maximum(t - .02, 0) / .022)) * vel * .35


def bass(m, dur, vel=1.):
    f = hz(m); t = T(dur + .2)
    y = sum(a * np.sin(TAU * f * k * t) * np.exp(-t / (d)) for k, a, d in ((1, 1, .55), (2, .4, .28), (3, .16, .15), (4, .06, .1)))
    return y * np.minimum(t / .004, 1) * np.minimum(np.maximum(dur + .2 - t, 0) / .1, 1) * vel


def save(name, x, peak, kbps=112):
    x = np.atleast_2d(x)
    x = x / np.abs(x).max() * peak
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        p = f.name
    with wave.open(p, 'wb') as w:
        w.setnchannels(x.shape[0]); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x.T, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-b:a', f'{kbps}k', f'{OUT}/{name}.mp3'], check=True)
    os.unlink(p)


def put(buf, x, at, gain=1., pan=0.):
    i = int(at * SR)
    x = np.atleast_2d(x)
    l, r = np.cos((pan + 1) * np.pi / 4) * 1.414, np.sin((pan + 1) * np.pi / 4) * 1.414
    n = min(x.shape[1], buf.shape[1] - i)
    if n > 0:
        buf[0, i:i + n] += x[0, :n] * gain * l; buf[1, i:i + n] += x[-1, :n] * gain * r


def mixdown(length, items):
    b = np.zeros((2, int(length * SR)))
    for it in items:
        put(b, *it)
    return b


os.makedirs(OUT, exist_ok=True)


# ---- Efektler ----
def pop(f0, f1, d=.075):
    t = T(.2)
    f = f0 + (f1 - f0) * np.minimum(t / d, 1) ** .6
    y = np.sin(TAU * np.cumsum(f) / SR) * np.minimum(t / .003, 1) * np.exp(-t / (d * .55))
    n = band(noise(.2), 1200, 6000) * np.exp(-t / .006) * .25
    return y + n


for i, (a, b) in enumerate(((330, 980), (350, 1080), (310, 900))):
    save(f'berry{i + 1}', wet(pop(a, b), ROOM, .18), .62, 96)
save('worm', wet(mixdown(.4, [(pop(240, 620, .1), 0, 1), (pop(360, 1100, .07), .085, .9)]), ROOM, .2), .7, 96)


def bite(s, seed, lo=500, hi=6500):
    """Isırık: birbirine yakın çok sayıda küçük çıtırtı."""
    r = np.random.default_rng(seed)
    y = np.zeros(int(.28 * SR))
    for _ in range(70):
        at = int(abs(r.normal(0, .045)) * SR)
        d = r.uniform(.001, .006)
        n = int(d * 7 * SR)
        g = r.standard_normal(n) * np.exp(-np.arange(n) / SR / d) * r.uniform(.2, 1) * np.exp(-at / SR / .06)
        y[at:at + n] += g[:len(y) - at] if at + n > len(y) else g
    return band(y, lo, hi) * s


gulp = lambda: np.sin(TAU * np.cumsum(170 + 190 * np.sin(np.pi * np.minimum(T(.24) / .24, 1)) ** 2) / SR) * np.sin(np.pi * np.minimum(T(.24) / .24, 1)) ** 1.5
save('crunch', wet(mixdown(.75, [(bite(1, 4), 0, 1.), (bite(.8, 9), .12, .7), (gulp(), .30, 1.1), (band(noise(.25), 200, 900) * np.sin(np.pi * T(.25) / .25), .02, .25)]), ROOM, .15), .85)
save('right', wet(mixdown(1.6, [(marimba(m, .9), i * .075, .8, p) for i, (m, p) in enumerate(((72, -.3), (76, 0), (79, .2), (84, .35)))] + [(kalimba(m), .225 + i * .05, .4, -p) for i, (m, p) in enumerate(((88, .5), (91, -.5)))]), HALL, .22), .72)
save('wrong', wet(mixdown(1.2, [(marimba(55, 1.), 0, .9), (marimba(54, .9), .16, .9), (conga(43, .9), .34, .9), (np.sin(TAU * np.cumsum(300 * 2 ** (-T(.55) * 1.6) * (1 + .06 * np.sin(TAU * 9 * T(.55)))) / SR) * np.exp(-T(.55) / .3), .30, .35)]), ROOM, .25), .75)
t = T(1.1)
hum = sum(np.sin(TAU * np.cumsum(f * (1 + .9 * np.minimum(t / .5, 1) ** 2)) / SR + p) / (i + 1) for i, (f, p) in enumerate(((180, 0), (271, 1), (362, 2), (543, .5))))
save('magnet', wet(mixdown(1.3, [(hum * (np.minimum(t / .2, 1) * np.exp(-np.maximum(t - .5, 0) / .18)) * (.7 + .3 * np.sin(TAU * 26 * t)), 0, .6), (kalimba(86), .5, .5, -.3), (kalimba(93), .58, .5, .3)]), HALL, .25), .7)
t = T(.42)
save('dash', wet(np.stack([band(noise(.42), 500, 3800), band(noise(.42), 500, 3800)]) * np.sin(np.pi * np.minimum(t / .42, 1) ** .6) ** 2, ROOM, .2), .4, 96)
save('bump', wet(mixdown(.5, [(conga(38, 1.), 0, 1.), (band(noise(.12), 300, 1500) * np.exp(-T(.12) / .02), 0, .5)]), ROOM, .25), .7, 96)
wood = lambda f: modal(f, [(1, 1, .03), (2.7, .5, .018), (5.1, .25, .01)], .2)
save('tick', wet(wood(880), ROOM, .15), .5, 96)
save('count', wet(marimba(67, 1.), HALL, .18), .7, 96)
save('go', wet(mixdown(1.4, [(marimba(79, 1.), 0, .9), (marimba(84, 1.), .07, .8), (conga(50, 1., True), 0, .5), (flute(91, .4, .5, -3), .05, .3)]), HALL, .22), .8)
save('tap', wet(wood(620), ROOM, .12), .5, 96)
save('pop', wet(pop(180, 520, .12), ROOM, .2), .6, 96)
seq = [(67, 0), (72, .15), (76, .3), (79, .45), (84, .66)]
save('win', wet(mixdown(3.2, [(marimba(m, 1.), s, .8, (i - 2) * .2) for i, (m, s) in enumerate(seq)] + [(flute(m, d, .8, -2), s, .5) for m, s, d in ((79, .0, .4), (84, .66, 1.1))] + [(marimba(m, .8), .66, .5) for m in (60, 64, 67)] + [(conga(45, 1.), s, .6) for s in (0, .3, .66)] + [(shaker(1.), s * .15, .4) for s in range(8)]), HALL, .28), .85)

# ---- Orman: kuşlar, böcekler, yaprak hışırtısı (dikişsiz 24 sn) ----
L = 24.
n = int(L * SR)


def loopnoise(lo, hi, seed):
    """Dikişsiz tekrar eden gürültü (frekansta üretilir)."""
    r = np.random.default_rng(seed)
    f = np.fft.rfftfreq(n, 1 / SR)
    a = np.where((f > lo) & (f < hi), 1 / np.maximum(f, 40) ** .5, 0) * np.exp(1j * r.uniform(0, TAU, len(f)))
    x = np.fft.irfft(a, n)
    return x / x.std()


tt = np.arange(n) / SR
wind = .5 + .28 * np.sin(TAU * 2 * tt / L) + .16 * np.sin(TAU * 5 * tt / L + 1)
amb = np.stack([loopnoise(250, 5200, s) for s in (1, 2)]) * wind * .05
cric = np.stack([loopnoise(4300, 4900, 3), loopnoise(4400, 5000, 4)]) * (np.maximum(0, np.sin(TAU * round(17 * L) / L * tt)) ** 3) * (.5 + .5 * np.sin(TAU * 3 * tt / L)) * .018
amb = amb + cric


def bird(kind, r):
    if kind == 0:   # ötüş: hızlı titreşimli
        d = r.uniform(.35, .7); t = T(d); f = r.uniform(2600, 3600)
        fr = f * (1 + .16 * np.sin(TAU * r.uniform(11, 17) * t) + .1 * np.sin(np.pi * t / d))
        return np.sin(TAU * np.cumsum(fr) / SR) * np.sin(np.pi * t / d) ** .7
    if kind == 1:   # iki nota ıslık
        y = []
        for f, d in ((r.uniform(1900, 2300), .22), (r.uniform(1450, 1700), .38)):
            t = T(d); y.append(np.sin(TAU * np.cumsum(f * (1 + .02 * np.sin(np.pi * t / d))) / SR) * np.sin(np.pi * t / d) ** .5); y.append(np.zeros(int(.05 * SR)))
        return np.concatenate(y)
    y = []          # damla gibi kısa kısa
    f = r.uniform(1300, 1700)
    for i in range(r.integers(4, 7)):
        t = T(.07); y.append(np.sin(TAU * np.cumsum(f * (1.0 + i * .06) * (1 + .8 * (t / .07) ** 2)) / SR) * np.sin(np.pi * t / .07)); y.append(np.zeros(int(.07 * SR)))
    return np.concatenate(y)


r = np.random.default_rng(12)
birds = np.zeros((2, n + SR * 4))
for i in range(17):
    put(birds, bird(int(r.integers(3)), r), r.uniform(0, L), r.uniform(.05, .22), r.uniform(-.9, .9))
birds = wet(birds, HALL, .9)
wrap = np.zeros((2, n))
for o in range(0, birds.shape[1], n):
    s = birds[:, o:o + n]; wrap[:, :s.shape[1]] += s
amb = amb + wrap
pad = .5
long = np.concatenate([amb[:, -int(pad * SR):], amb, amb[:, :int(pad * SR)]], 1)
save('jungle', long, .5, 112)

# ---- Müzik: marimba, kalimba, pan flüt, konga, bas. 116 bpm, 24 ölçü ----
BPM = 116.
beat = 60 / BPM
BARS = 24
ML = BARS * 4 * beat
mb = np.zeros((2, int((ML + 4) * SR)))
dry = np.zeros_like(mb)
CH = [[53, 57, 60, 65], [58, 62, 65, 70], [55, 58, 62, 67], [60, 64, 67, 72]]           # F  Bb  Gm  C
CH2 = [[62, 65, 69, 74], [58, 62, 65, 70], [53, 57, 60, 65], [60, 64, 67, 70]]          # Dm Bb F C7
FORM = [CH, CH, CH2, CH, CH2, CH]
r = np.random.default_rng(5)
RIFF = [(0, 0), (.75, 2), (1.5, 1), (2, 3), (2.75, 2), (3.5, 1)]
MEL = {1: [[(0, 72, .7), (1, 74, .4), (1.5, 77, 1.4)], [(0, 74, .7), (1, 72, .4), (1.5, 70, 1.6)], [(0, 70, .5), (.75, 72, .5), (1.5, 74, 1.4), (3.25, 72, .5)], [(0, 72, 2.4)]],
       2: [[(0, 77, .9), (1.5, 76, .4), (2, 74, 1.4)], [(0, 74, .7), (1, 77, .4), (1.5, 82, 1.6)], [(0, 81, .5), (.75, 79, .5), (1.5, 77, 1.6)], [(0, 76, .7), (1, 74, .4), (1.5, 72, 1.8)]],
       3: [[(0, 72, .7), (1, 74, .4), (1.5, 77, .8), (2.75, 81, .9)], [(0, 82, .7), (1, 81, .4), (1.5, 77, 1.6)], [(0, 79, .5), (.75, 77, .5), (1.5, 74, 1.4), (3.25, 76, .5)], [(0, 77, 2.6)]],
       5: [[(0, 84, .7), (1, 82, .4), (1.5, 81, 1.4)], [(0, 77, .7), (1, 74, .4), (1.5, 77, 1.6)], [(0, 74, .5), (.75, 77, .5), (1.5, 79, 1.4), (3.25, 77, .5)], [(0, 76, 1.2), (2, 72, 1.4)]]}
for sec, chords in enumerate(FORM):
    for b, c in enumerate(chords):
        at = (sec * 4 + b) * 4 * beat
        for s, k in RIFF:
            v = .62 + .2 * (s in (0, 2)) + r.uniform(-.06, .06)
            put(mb, marimba(c[k] + 12, v), at + s * beat + r.uniform(0, .006), .42, -.35)
        for s, k in ((.5, 1), (1.25, 3), (2.5, 0), (3.25, 2)):
            put(mb, marimba(c[k], .5), at + s * beat + r.uniform(0, .006), .34, .3)
        if sec in (0, 2, 4):
            for s in range(8):
                if r.random() < .62:
                    put(mb, kalimba(c[(s * 3 + b) % 4] + 24, .5 + .2 * r.random()), at + s * .5 * beat, .17, .55 - .15 * (s % 3))
        root = c[0] - (24 if c[0] >= 58 else 12)
        for s, d, q in ((0, .9, 0), (1.5, .4, 0), (2, .8, 7 if root + 7 < 48 else -5), (3.5, .4, 0)):
            put(dry, bass(root + q, d * beat, .8), at + s * beat, .52)
        for s, m, v, sl in ((0, 45, .9, 0), (.75, 52, .5, 0), (1, 52, .7, 1), (1.75, 52, .4, 0), (2, 45, .8, 0), (2.5, 45, .5, 0), (3, 52, .75, 1), (3.5, 52, .6, 0), (3.75, 50, .45, 0)):
            if sec or b > 1:
                put(dry, conga(m, v * r.uniform(.9, 1.05), bool(sl)), at + s * beat + r.uniform(0, .005), .30, .22 if m > 48 else -.15)
        for s in range(8):
            put(dry, shaker((.55 if s % 2 else 1) * r.uniform(.85, 1.1)), at + s * .5 * beat + (.012 if s % 2 else 0), .30, .45)
        for s, m, d in MEL.get(sec, [[]] * 4)[b]:
            put(mb, flute(m, d * beat, .75, -1.2 if r.random() < .4 else 0), at + s * beat, .20, .08)
mix = wet(mb, HALL, .24)[:, :mb.shape[1]] + wet(dry, ROOM, .12)[:, :mb.shape[1]]
m = int(round(ML * SR))
loop = mix[:, :m].copy()
tail = mix[:, m:]; loop[:, :tail.shape[1]] += tail
loop = np.tanh(loop / np.abs(loop).max() * 1.5)
long = np.concatenate([loop[:, -int(pad * SR):], loop, loop[:, :int(pad * SR)]], 1)
save('music', long, .8, 128)
json.dump({'music': [pad, m / SR], 'jungle': [pad, L]}, open(f'{OUT}/loops.json', 'w'))
for f in sorted(os.listdir(OUT)):
    print(f, os.path.getsize(f'{OUT}/{f}') // 1024, end=' KB | ')
