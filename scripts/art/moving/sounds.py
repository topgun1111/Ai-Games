"""Moving Day efektleri ve ukulele ezgisi (özgün; hepsi koddan): python sounds.py CIKTI_KLASORU. Yardımcılar Clock Town'ın sounds.py dosyasındandır."""
import os
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../clock/sounds.py'), encoding='utf8').read().split('# --- efektler')[0]; exec(src)
from scipy.signal import lfilter
def pluck(f, d=1.4, v=1.0, soft=.5):
    """Naylon tel (Karplus-Strong): kısa gürültü, geri beslemeli süzgeç."""
    n = int(SR * d); N = SR / f; k = int(N - .5); frac = N - .5 - k; x = np.zeros(n); b = rng.uniform(-1, 1, k); b = lfilter([1 - soft], [1, -soft], b); b -= b.mean(); p = max(1, int(k * .22)); b = b - .7 * np.roll(b, p); x[:k] = b
    a = np.zeros(k + 3); g = .5 * .5 ** (1 / (f * .42)); a[0] = 1; a[k] -= g * (1 - frac); a[k + 1] -= g * (1 - frac) + g * frac; a[k + 2] -= g * frac
    y = lfilter([1], a, x); y = lp(y, 5200); y /= np.abs(y).max() + 1e-9; y[-800:] *= np.linspace(1, 0, 800); return y * v
def marimba(f, d=.9, v=1.0): t = T(d); y = np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + .25 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t * 26) + .06 * np.sin(2 * np.pi * 9.4 * f * t) * np.exp(-t * 60); y[:50] *= np.linspace(0, 1, 50); return y * v
# --- efektler
t = T(.3); save('lift', np.sin(2 * np.pi * np.cumsum(280 + 620 * np.minimum(1, t / .11)) / SR) * np.exp(-t * 15) + .15 * bp(rng.normal(size=len(t)), 900, 3000) * np.exp(-t * 60), .5, '64k')
t = T(.42); y = np.sin(2 * np.pi * np.cumsum(150 - 60 * np.minimum(1, t / .06)) / SR) * np.exp(-t * 22) + .35 * bp(rng.normal(size=len(t)), 250, 1400) * np.exp(-t * 45) + .2 * np.sin(2 * np.pi * 420 * t) * np.exp(-t * 60); save('drop', room(y, .4, .12), .7, '64k')
t = T(.62); w = 210 + 130 * np.exp(-t * 3) + 70 * np.sin(2 * np.pi * (15 - 8 * t) * t) * np.exp(-t * 2.2); save('boing', room((np.sin(2 * np.pi * np.cumsum(w) / SR) + .35 * np.sin(4 * np.pi * np.cumsum(w) / SR)) * np.exp(-t * 5), .4, .1), .55, '64k')
t = T(.09); save('tap', marimba(880, .25) , .4, '64k')
t = T(.16); save('step', bp(rng.normal(size=len(t)), 300, 1300) * np.exp(-t * 70), .3, '64k')
b = np.zeros((int(1.6 * SR), 2)); [put(b, marimba(midi(n), 1.0) + .5 * pluck(midi(n), 1.0), i * .085, .9, p) for i, (n, p) in enumerate(((72, -.3), (76, 0), (79, .2), (84, .3)))]; save('right', room(b, .8, .18), .85)
b = np.zeros((int(1.1 * SR), 2)); [put(b, marimba(midi(n), .5), a, .9) for n, a in ((64, 0), (60, .16))]; save('wrong', room(b, .5, .12), .6, '64k')
b = np.zeros((int(4.6 * SR), 2)); [put(b, marimba(midi(n), 1.5) + .8 * pluck(midi(n), 1.5), a, .7, p) for n, a, p in ((67, 0, -.3), (72, .14, 0), (76, .28, .3), (79, .42, 0), (76, .62, -.2), (79, .76, .2), (84, .96, 0), (72, .96, -.4), (76, .96, .4), (88, 1.3, .2), (91, 1.44, -.2), (96, 1.6, 0), (84, 1.6, .3), (60, 1.6, 0))]; save('win', room(b, 1.4, .26), .85)
# --- müzik: 4/4, Do majör, 16 ölçü, salınımlı ukulele, marimba ezgi, hafif el çırpma. Ezgi özgündür.
bpm = 112; q = 60 / bpm; bars = 16; sw = .62
C = dict(C=(67, 60, 64, 72), Am=(67, 60, 64, 69), F=(69, 60, 65, 69), G=(67, 62, 67, 71), Em=(67, 64, 67, 71), Dm=(69, 62, 65, 69)); root = dict(C=48, Am=45, F=41, G=43, Em=40, Dm=50)
chords = ['C', 'Am', 'F', 'G', 'C', 'Em', 'F', 'G', 'Am', 'F', 'C', 'G', 'Dm', 'F', 'G', 'C']
mel = [[(0, 76), (1, 79), (1.5, 76), (2, 72)], [(.5, 72), (1, 74), (1.5, 76), (2.5, 69)], [(0, 77), (1, 81), (1.5, 77), (2, 72), (3, 74)], [(0, 71), (1, 74), (2, 79)], [(0, 76), (1, 79), (1.5, 84), (2.5, 79)], [(0, 83), (1, 79), (2, 76), (3, 74)], [(0, 72), (.5, 74), (1, 77), (2, 81), (3, 77)], [(0, 74), (1.5, 71), (2, 67)],
       [(0, 72), (.5, 76), (1, 81), (2.5, 79)], [(0, 77), (1, 72), (1.5, 74), (2, 69)], [(0, 76), (.5, 77), (1, 79), (2, 84), (3, 79)], [(0, 74), (1, 79), (2, 83)], [(0, 81), (1, 77), (1.5, 74), (2, 69)], [(0, 72), (1, 77), (2, 81), (3, 84)], [(0, 83), (.5, 81), (1, 79), (2, 74), (3, 71)], [(0, 72), (1.5, 76), (2, 72)]]
at = lambda x: (int(x) + (sw if x % 1 else 0)) * q; L = bars * 4 * q; b = np.zeros((int((2 * L + 4) * SR), 2)); strum = [(0, 1, .9), (1, 1, .6), (1.5, -1, .5), (2.5, -1, .55), (3, 1, .7), (3.5, -1, .45)]
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 4 * q; c = C[chords[i]]; r = root[chords[i]]
        for x, way, v in strum:
            for j, n in enumerate(c[::way]): put(b, pluck(midi(n), .55 if x % 1 else .9, v, .62), t0 + at(x) + j * .011, .13, -.3)
        put(b, pluck(midi(r), 1.1, 1, .85), t0, .4); put(b, pluck(midi(r + 7), .9, 1, .85), t0 + 2 * q, .3)
        for x, n in mel[i]: put(b, marimba(midi(n), 1.0), t0 + at(x) + rng.uniform(0, .008), .34, .25)
        for x in (1, 3): t = T(.09); put(b, bp(rng.normal(size=len(t)), 1100, 3600) * np.exp(-t * 75), t0 + x * q, .10, .1)
y0 = room(b, 1.4, .2, 4); y = y0[int(L * SR):int(2 * L * SR) + int(.6 * SR)]; pre = y0[int((L - .5) * SR):int(L * SR)]; save('music', np.concatenate([pre, y]), .8, '96k'); import json; json.dump({'music': [.5, round(.5 + L, 5)]}, open(out + '/loops.json', 'w'))
