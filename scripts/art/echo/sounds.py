"""Echo Cave efektleri ve ezgisi (özgün, hepsi koddan): python sounds.py CIKTI. Yardımcılar Moving Day'in sounds.py dosyasından."""
import os
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../moving/sounds.py'), encoding='utf8').read().split('\n# --- efektler')[0])
def bell(f, d=1.6, v=1.0): t = T(d); y = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-t * k) for r, a, k in ((1, 1, 3.2), (2.76, .35, 6), (5.4, .12, 12))); y[:60] *= np.linspace(0, 1, 60); return y * v
def drop(f): t = T(.22); return np.sin(2 * np.pi * np.cumsum(f * (1 + .9 * np.minimum(1, t / .09))) / SR) * np.exp(-t * 26)
t = T(.16); save('flap', bp(rng.normal(size=len(t)), 160, 900) * np.sin(np.pi * np.minimum(1, t / .16)) ** 2, .28, '64k')
t = T(.95); n = rng.normal(size=len(t)); y = sum(bp(n, lo, lo * 2.2) * np.exp(-((t - c) / .16) ** 2) for lo, c in ((300, .2), (600, .36), (1200, .52), (2200, .68))); save('whoosh', room(y, .9, .3), .55, '64k')
save('tap', marimba(880, .25), .4, '64k')
b = np.zeros((int(1.9 * SR), 2)); [put(b, bell(midi(n), 1.3), i * .075, .55, p) for i, (n, p) in enumerate(((76, -.4), (79, -.1), (83, .2), (88, .4), (91, 0)))]; save('gem', room(b, 1.3, .35), .75)
b = np.zeros((int(.9 * SR), 2)); [put(b, bell(midi(n), .6), a, .5) for n, a in ((69, 0), (74, .09))]; save('sign', room(b, .9, .3), .4, '64k')
b = np.zeros((int(5 * SR), 2)); [put(b, bell(midi(n), 1.8) + .8 * marimba(midi(n), 1.8), a, .6, p) for n, a, p in ((69, 0, -.3), (74, .15, 0), (78, .3, .3), (81, .45, 0), (78, .66, -.2), (81, .8, .2), (86, 1.0, 0), (90, 1.2, .3), (93, 1.2, -.3), (86, 1.2, 0))]; save('win', room(b, 1.6, .3), .85)
# müzik: re dorian, 16 ölçü, 88 vuruş; damla sesleri ve cam çan
bpm = 88; q = 60 / bpm; bars = 16; L = bars * 4 * q; b = np.zeros((int((2 * L + 5) * SR), 2))
ch = [(50, 57, 62, 65), (55, 59, 62, 67), (48, 55, 60, 64), (50, 57, 62, 66)] ; order = [0, 1, 0, 1, 2, 1, 0, 0, 2, 1, 0, 1, 2, 1, 0, 0]
mel = [[(0, 74), (1.5, 77), (2, 81)], [(0, 79), (2, 74)], [(.5, 72), (1, 74), (2.5, 69)], [(0, 71), (2, 74)], [(0, 76), (1, 79), (2, 84)], [(0, 83), (1.5, 79)], [(0, 81), (1, 77), (2, 74)], [], [(0, 84), (1, 83), (2, 79)], [(0, 81), (2, 79)], [(.5, 77), (1.5, 74), (2.5, 77)], [(0, 74)], [(0, 72), (1, 76), (2, 79)], [(0, 79), (1, 74), (2, 71)], [(0, 74), (2, 69)], []]
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 4 * q; c = ch[order[i]]
        put(b, pluck(midi(c[0]), 2.2, 1, .9), t0, .42); put(b, pluck(midi(c[1]), 1.4, 1, .88), t0 + 2.5 * q, .26)
        for j, n in enumerate((1, 2, 3, 2, 1, 2, 3, 2)): put(b, pluck(midi(c[n]), .8, .8, .72), t0 + j * .5 * q, .15, -.35 + .1 * j)
        for x, n in mel[i]: put(b, bell(midi(n), 1.8), t0 + x * q, .17, .25)
        if i % 2: put(b, drop(900 + 260 * (i % 5)), t0 + 3.3 * q, .16, .6 if i % 4 == 1 else -.6)
y0 = room(b, 2.2, .3, 4); y = y0[int(L * SR):int(2 * L * SR) + int(.6 * SR)]; pre = y0[int((L - .5) * SR):int(L * SR)]; save('music', np.concatenate([pre, y]), .8, '80k'); import json; json.dump({'music': [.5, round(.5 + L, 5)]}, open(os.path.join(out, 'loops.json'), 'w'))
