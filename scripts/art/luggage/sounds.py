"""Lost Luggage efektleri ve havaalanı ezgisi (özgün; hepsi koddan): python sounds.py CIKTI_KLASORU. Yardımcılar Clock Town'ın sounds.py dosyasındandır."""
import os, json
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../clock/sounds.py'), encoding='utf8').read().split('# --- efektler')[0]; exec(src.replace("p = f'/tmp/{name}.wav'", "p = f'{out}/{name}.wav'"))
from scipy.signal import lfilter
def fade(y, a=.004, b=.03): y = y.copy(); n, m = int(a * SR), int(b * SR); y[:n] *= np.linspace(0, 1, n); y[-m:] *= np.linspace(1, 0, m); return y
def pluck(f, d=1.2, v=1.0, soft=.5):
    n = int(SR * d); N = SR / f; k = int(N - .5); frac = N - .5 - k; x = np.zeros(n); b = rng.uniform(-1, 1, k); b = lfilter([1 - soft], [1, -soft], b); b -= b.mean(); p = max(1, int(k * .22)); x[:k] = b - .7 * np.roll(b, p)
    a = np.zeros(k + 3); g = .5 * .5 ** (1 / (f * .42)); a[0] = 1; a[k] -= g * (1 - frac); a[k + 1] -= g; a[k + 2] -= g * frac; y = lp(lfilter([1], a, x), 4200); y /= np.abs(y).max() + 1e-9; return fade(y, .001, .05) * v
def vibe(f, d=1.6, v=1.0): t = T(d); return fade((np.sin(2 * np.pi * f * t) * np.exp(-t * 3.2) + .3 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-t * 9)) * (1 + .12 * np.sin(2 * np.pi * 5.2 * t)), .002, .05) * v
def bass(f, d=.5, v=1.0): t = T(d); return fade((np.sin(2 * np.pi * f * t) + .35 * np.sin(4 * np.pi * f * t) * np.exp(-t * 8)) * np.exp(-t * 3.5), .005, .06) * v
def noise(d): return rng.normal(size=len(T(d)))
def sweep(f0, f1, d, p=1): t = T(d); return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * (t / d) ** p) / SR)
# --- efektler
t = T(.24); save('lift', fade(sweep(260, 820, .24, .6) * np.exp(-t * 11) + .25 * bp(noise(.24), 900, 3200) * np.exp(-t * 26)), .5, '64k')
t = T(.4); save('drop', room(np.sin(2 * np.pi * np.cumsum(140 - 60 * np.minimum(1, t / .06)) / SR) * np.exp(-t * 20) + .4 * bp(noise(.4), 200, 1300) * np.exp(-t * 38), .4, .12), .7, '64k')
b = np.zeros((int(.9 * SR), 2)); [put(b, np.sin(2 * np.pi * 95 * T(.2)) * np.exp(-T(.2) * 26) + .5 * bp(noise(.2), 180, 900) * np.exp(-T(.2) * 40), a, v) for a, v in ((0, 1), (.13, .6), (.24, .35))]; save('tumble', room(b, .4, .12), .5, '64k')
t = T(.62); w = 210 + 130 * np.exp(-t * 3) + 70 * np.sin(2 * np.pi * (15 - 8 * t) * t) * np.exp(-t * 2.2); save('boing', room((np.sin(2 * np.pi * np.cumsum(w) / SR) + .35 * np.sin(4 * np.pi * np.cumsum(w) / SR)) * np.exp(-t * 5), .4, .1), .5, '64k')
t = T(.09); save('tap', fade(vibe(990, .09), .001, .03), .4, '64k')
t = T(.1); save('step', fade(bp(noise(.1), 260, 1000) * np.exp(-t * 80) + .4 * np.sin(2 * np.pi * 170 * t) * np.exp(-t * 60), .001, .02), .32, '64k')
b = np.zeros((int(1.0 * SR), 2)); put(b, fade(sweep(300, 1500, .09, .5) * np.exp(-T(.09) * 12)), 0, .8); put(b, bp(noise(.12), 1500, 6000) * np.exp(-T(.12) * 45), .02, .7); [put(b, fade(sweep(520, 420, .14) * np.sign(np.sin(2 * np.pi * 470 * T(.14))) * .5 * np.exp(-T(.14) * 10), .01, .04), a, .5, p) for a, p in ((.24, -.3), (.44, .3))]; save('pop', room(b, .5, .14), .6, '64k')
b = np.zeros((int(1.8 * SR), 2)); [put(b, vibe(midi(n), 1.3) + .5 * pluck(midi(n), 1.3), i * .09, .9, p) for i, (n, p) in enumerate(((67, -.3), (72, 0), (76, .2), (79, .3), (84, 0)))]; save('right', room(b, .9, .2), .85)
b = np.zeros((int(2.2 * SR), 2)); [put(b, vibe(midi(n), 1.6), a, .9, p) for n, a, p in ((76, 0, -.2), (72, .34, .2), (79, .68, 0))]; save('chime', room(b, 1.4, .3), .6, '64k')
b = np.zeros((int(5 * SR), 2)); [put(b, vibe(midi(n), 1.9) + .7 * pluck(midi(n), 1.9), a, .65, p) for n, a, p in ((72, 0, -.3), (76, .13, 0), (79, .26, .3), (83, .4, 0), (81, .62, -.2), (84, .78, .2), (88, 1.0, 0), (76, 1.0, -.4), (79, 1.0, .4), (91, 1.36, .2), (88, 1.5, -.2), (96, 1.7, 0), (84, 1.7, .3), (60, 1.7, 0), (67, 1.7, 0))]; save('win', room(b, 1.5, .28), .85)
d = 5.0; t = T(d); e = np.sin(np.pi * np.minimum(1, t / d)) ** 2; n1 = bp(noise(d), 120, 700); n2 = bp(noise(d), 700, 2600); save('jet', fade((n1 * .9 + n2 * .35 * (t / d) + .06 * np.sin(2 * np.pi * np.cumsum(420 + 260 * t / d) / SR)) * e, .05, .3), .5, '64k')
# bant uğultusu: iki yarısı üst üste bindirilir, dikişsiz döner
d = 4.0; n = int(d * SR); z = bp(rng.normal(size=int((d + 1) * SR)), 60, 420) + .18 * bp(rng.normal(size=int((d + 1) * SR)), 420, 1600); m = int(1.0 * SR); y = z[:n].copy(); y[:m] = z[:m] * np.sqrt(np.linspace(0, 1, m)) + z[n:n + m] * np.sqrt(np.linspace(1, 0, m)); tt = np.arange(n) / SR; y *= 1 + .25 * np.sin(2 * np.pi * 2 * tt); k = int(.5 * SR); save('belt', np.concatenate([y[-k:], y, y[:k]]), .4, '64k')
# --- müzik: hafif bossa nova, Re majör, 16 ölçü; naylon gitar, bas, vibrafon ezgi, shaker. Ezgi özgündür.
bpm = 126; q = 60 / bpm; bars = 16; L = bars * 4 * q
C = dict(D=(50, 57, 61, 66), B=(47, 57, 62, 66), G=(43, 59, 62, 66), A=(45, 55, 61, 64), Em=(40, 55, 59, 62), Fs=(42, 57, 61, 64))      # bas, üç ses
chords = ['D', 'B', 'Em', 'A', 'D', 'Fs', 'G', 'A', 'G', 'A', 'Fs', 'B', 'Em', 'A', 'D', 'A']
mel = [[(0, 78), (1.5, 81), (2.5, 78)], [(0, 74), (1, 76), (2, 78)], [(.5, 79), (1.5, 78), (2.5, 76), (3.5, 74)], [(0, 73), (2, 76)], [(0, 78), (1.5, 81), (2.5, 86)], [(0, 85), (1.5, 81), (3, 78)], [(0, 79), (.5, 78), (1.5, 74), (2.5, 71)], [(0, 73), (1, 74), (2, 76)],
       [(.5, 83), (1.5, 81), (2.5, 79)], [(0, 81), (1.5, 76), (3, 73)], [(.5, 81), (1.5, 78), (2.5, 76)], [(0, 78), (1.5, 74), (3, 71)], [(0, 71), (.5, 74), (1.5, 79), (3, 78)], [(0, 76), (1, 73), (2, 69)], [(0, 74), (1.5, 78), (2, 81), (3, 86)], [(0, 85), (1.5, 81), (3, 76)]]
b = np.zeros((int((2 * L + 4) * SR), 2)); clave = (0, 1.5, 3), (1, 2.5)
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 4 * q; c = C[chords[i]]
        for x, v in ((0, 1), (1.5, .6), (2, .9), (3.5, .6)): put(b, bass(midi(c[0] + (0 if x in (0, 3.5) else 7 if c[0] < 45 else -5)), .55, v), t0 + x * q, .34)
        for x in clave[i % 2] + ((2.5,) if i % 2 == 0 else (0, 3.5)):
            for j, nn in enumerate(c[1:]): put(b, pluck(midi(nn), .62, 1, .66), t0 + x * q + j * .006, .12, -.3)
        for x, nn in mel[i]: put(b, vibe(midi(nn), 1.3), t0 + x * q + rng.uniform(0, .008), .2, .28)
        for k8 in range(8): d8 = T(.06); put(b, bp(rng.normal(size=len(d8)), 4500, 9500) * np.exp(-d8 * 70), t0 + k8 * q / 2, .05 if k8 % 2 else .028, .15)
        for x in ((0, 1.5, 3) if i % 2 == 0 else (1, 2)): d8 = T(.05); put(b, np.sin(2 * np.pi * 1750 * d8) * np.exp(-d8 * 90), t0 + x * q, .06, -.45)
y0 = room(b, 1.3, .18, 4); y = y0[int(L * SR):int(2 * L * SR) + int(.6 * SR)]; pre = y0[int((L - .5) * SR):int(L * SR)]; save('music', np.concatenate([pre, y]), .8, '96k'); json.dump({'music': [.5, round(.5 + L, 5)], 'belt': [.5, 4.5]}, open(out + '/loops.json', 'w'))
import glob; [os.remove(f) for f in glob.glob(out + '/*.wav')]
