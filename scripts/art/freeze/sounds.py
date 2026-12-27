"""Freeze! efektleri ve ezgisi (özgün, hepsi koddan): python sounds.py CIKTI. Yardımcılar Moving Day'in sounds.py dosyasından."""
import os, json
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../moving/sounds.py'), encoding='utf8').read().split('\n# --- efektler')[0])
def bell(f, d=1.6, v=1.0): t = T(d); y = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, a, k in ((1, 1, 3.2), (2.76, .35, 6), (5.4, .12, 12))); y[:60] *= np.linspace(0, 1, 60); return y * v
save('tap', marimba(880, .25), .4, '64k')
b = np.zeros((int(1.7 * SR), 2)); [put(b, bell(midi(n), 1.2), i * .045, .5, p) for i, (n, p) in enumerate(((98, -.5), (95, .4), (91, -.2), (88, .3), (86, 0)))]; t = T(.5); put(b, bp(rng.normal(size=len(t)), 3500, 9000) * np.exp(-t * 11), 0, .35); save('freeze', room(b, 1.2, .35), .8)
b = np.zeros((int(1.4 * SR), 2)); [put(b, bell(midi(n), .9), i * .06, .4, p) for i, (n, p) in enumerate(((74, -.3), (78, 0), (81, .3), (86, 0)))]; save('alive', room(b, 1.0, .35), .5, '64k')
b = np.zeros((int(.7 * SR), 2)); [put(b, marimba(midi(n), .35), a, .7) for n, a in ((55, 0), (51, .14))]; save('wrong', room(b, .7, .2), .6, '64k')
t = T(.12); save('step', bp(rng.normal(size=len(t)), 90, 520) * np.exp(-t * 42), .5, '64k')
t = T(.09); save('click', bp(rng.normal(size=len(t)), 900, 3200) * np.exp(-t * 90), .45, '64k')
b = np.zeros((int(4.5 * SR), 2)); [put(b, bell(midi(n), 1.6) + .8 * marimba(midi(n), 1.6), a, .6, p) for n, a, p in ((72, 0, -.3), (76, .16, 0), (79, .32, .3), (84, .5, 0), (79, .72, -.2), (84, .9, .2), (88, 1.1, 0), (91, 1.1, .3))]; save('win', room(b, 1.5, .3), .85)
# müzik: do minör sinsi yürüyüş, 16 ölçü, 104 vuruş; çekme bas ve marimba
bpm = 104; q = 60 / bpm; bars = 16; L = bars * 4 * q; b = np.zeros((int((2 * L + 5) * SR), 2)); BASS = [(48, 55), (48, 55), (53, 48), (55, 50)] * 4
MEL = [[(0, 72), (.5, 75), (1, 79), (2, 78), (3, 79)], [(0, 75), (1, 72)], [(0, 77), (.5, 80), (1, 84), (2, 80), (3, 77)], [(0, 79), (1, 74), (2, 71)], [(0, 72), (.5, 75), (1, 79), (2, 82), (3, 79)], [(1, 75), (1.5, 74), (2, 72)], [(0, 80), (1, 77), (2, 74), (3, 77)], [(0, 71), (.5, 74), (1, 79)]] * 2
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 4 * q; lo, hi = BASS[i]
        for k in range(4): put(b, pluck(midi((lo, hi)[k % 2] - (12 if k == 0 else 0)), .9, 1, .7), t0 + k * q, .42)
        for x, n in MEL[i]: put(b, marimba(midi(n), .6), t0 + x * q, .24, .2); i >= 8 and put(b, bell(midi(n + 12), .9), t0 + x * q, .07, -.4)
        for k in (.5, 1.5, 2.5, 3.5): n_ = T(.05); put(b, bp(rng.normal(size=len(n_)), 5000, 11000) * np.exp(-n_ * 90), t0 + k * q, .07, .4)
y0 = room(b, 1.3, .2, 4); y = y0[int(L * SR):int(2 * L * SR) + int(.6 * SR)]; pre = y0[int((L - .5) * SR):int(L * SR)]; save('music', np.concatenate([pre, y]), .8, '80k'); json.dump({'music': [.5, round(.5 + L, 5)]}, open(os.path.join(out, 'loops.json'), 'w'))
