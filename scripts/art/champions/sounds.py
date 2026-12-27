"""Animal Champions efektleri ve marşı (özgün, hepsi koddan): python sounds.py CIKTI. Yardımcılar Moving Day'in sounds.py dosyasından."""
import os, json
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../moving/sounds.py'), encoding='utf8').read().split('\n# --- efektler')[0])
def horn(f, d, v=1.): t = T(d); e = np.minimum(1, t / .03) * np.minimum(1, (d - t) / .06); return v * e * sum(np.sin(2 * np.pi * f * k * t + .3 * k) / k ** 1.25 for k in range(1, 8)) * .5
def crowd(d, seed=0): t = T(d); y = sum(bp(rng.normal(size=len(t)), lo, hi) * a * (1 + .35 * np.sin(2 * np.pi * r * t + r)) for lo, hi, a, r in ((350, 900, 1, 2.3), (900, 1900, .8, 3.1), (2000, 3600, .35, 4.7))); return y * np.minimum(1, t / .25) * np.minimum(1, (d - t) / 1.1) ** 1.4
save('tap', marimba(880, .25), .4, '64k'); save('cheer', room(crowd(3.0), 1.2, .25), .6, '64k')
t = T(.5); save('whistle', np.sin(2 * np.pi * np.cumsum(2350 + 90 * np.sign(np.sin(2 * np.pi * 26 * t))) / SR) * np.minimum(1, t / .02) * np.minimum(1, (.5 - t) / .06) * .6, .4, '64k')
t = T(.1); save('step', bp(rng.normal(size=len(t)), 90, 480) * np.exp(-t * 45), .5, '64k')
t = T(.55); save('boing', np.sin(2 * np.pi * np.cumsum(190 + 260 * t + 60 * np.sin(2 * np.pi * 11 * t)) / SR) * np.exp(-t * 6), .55, '64k')
t = T(.7); save('splash', (bp(rng.normal(size=len(t)), 300, 2600) * np.exp(-t * 7) + .7 * np.sin(2 * np.pi * np.cumsum(150 * np.exp(-t * 5) + 60) / SR) * np.exp(-t * 9)), .6, '64k')
t = T(1.1); y = np.zeros(len(t)); [y.__setitem__(slice(i, i + 900), y[i:i + 900] + (rng.normal(size=900) * np.exp(-np.arange(900) / 170) * (.3 + .7 * i / len(t)))[:len(y[i:i + 900])]) for i in range(0, len(t) - 900, int(SR * .045))]; save('roll', bp(y, 160, 3800), .4, '64k')
b = np.zeros((int(1.5 * SR), 2)); [put(b, horn(midi(n), d), a, .4) for n, a, d in ((67, 0, .14), (72, .16, .14), (76, .32, .14), (79, .48, .6), (72, .48, .6), (64, .48, .6))]; save('right', room(b, 1.0, .25), .7)
b = np.zeros((int(1.1 * SR), 2)); [put(b, horn(midi(n), d), a, .4) for n, a, d in ((67, 0, .2), (63, .24, .2), (60, .48, .4))]; save('wrong', room(b, .8, .2), .5, '64k')
b = np.zeros((int(4.6 * SR), 2)); [put(b, horn(midi(n), d), a, .32, p) for n, a, d, p in ((60, 0, .2, 0), (64, .22, .2, 0), (67, .44, .2, 0), (72, .66, .5, 0), (67, 1.2, .2, 0), (72, 1.42, 1.3, 0), (76, 1.42, 1.3, .3), (79, 1.42, 1.3, -.3), (48, 1.42, 1.3, 0))]; put(b, crowd(3.2), 1.2, .5); save('win', room(b, 1.4, .28), .85)
# müzik: do majör neşeli marş, 16 ölçü, 116 vuruş
bpm = 116; q = 60 / bpm; bars = 16; L = bars * 4 * q; b = np.zeros((int((2 * L + 5) * SR), 2)); CH = [(48, 55, 64, 67), (48, 55, 64, 67), (53, 60, 65, 69), (55, 62, 65, 71), (48, 55, 64, 67), (57, 64, 60, 69), (50, 57, 65, 69), (55, 62, 65, 71)] * 2
MEL = [[(0, 72), (1, 76), (1.5, 74), (2, 72), (3, 67)], [(0, 76), (1, 79), (2, 76)], [(0, 77), (.5, 76), (1, 77), (2, 81)], [(0, 79), (1, 77), (2, 74)], [(0, 72), (1, 76), (1.5, 74), (2, 72), (3, 79)], [(0, 81), (1, 79), (2, 76)], [(0, 77), (1, 74), (2, 77), (3, 76)], [(0, 74), (1, 71), (2, 67)]] * 2; MEL[-1] = [(0, 74), (1, 71), (2, 72)]
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 4 * q; c = CH[i]
        for k in range(4): put(b, pluck(midi((c[0], c[1])[k % 2] - 12), .5, 1, .75), t0 + k * q, .42) if k % 2 == 0 else [put(b, pluck(midi(n), .3, .7, .7), t0 + k * q, .16, p) for n, p in ((c[2], -.3), (c[3], .3))]
        for x, n in MEL[i]: put(b, marimba(midi(n), .5), t0 + x * q, .22, .15); i >= 8 and put(b, horn(midi(n), .32, .5), t0 + x * q, .06, -.3)
        for k in (0, 1, 1.5, 2, 3, 3.5): n_ = T(.07); put(b, bp(rng.normal(size=len(n_)), 1800, 7000) * np.exp(-n_ * 60), t0 + k * q, .07, .2)
y0 = room(b, 1.2, .2, 4); y = y0[int(L * SR):int(2 * L * SR) + int(.6 * SR)]; pre = y0[int((L - .5) * SR):int(L * SR)]; save('music', np.concatenate([pre, y]), .8, '80k'); json.dump({'music': [.5, round(.5 + L, 5)]}, open(os.path.join(out, 'loops.json'), 'w'))
