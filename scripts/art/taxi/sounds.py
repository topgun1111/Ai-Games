"""Taxi Town efektleri ve müziği (özgün; hepsi koddan): python sounds.py ../../../games/taxi/sound"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); exec(open(os.path.join(HERE, '..', 'clock', 'sounds.py')).read().split('# --- efektler')[0])   # aynı çalgı takımı
def ramp(y, a=60, b=600): y = y.copy(); y[:a] *= np.linspace(0, 1, a); y[-b:] *= np.linspace(1, 0, b); return y
def seq(notes, step, d=1.6, v=.9): b = np.zeros((int((len(notes) * step + d) * SR), 2)); [put(b, tine(midi(n), d, v), i * step, 1, (-1) ** i * .25) for i, n in enumerate(notes) if n]; return b
def horn(d, v=1): t = T(d); y = sum(np.tanh(1.6 * np.sin(2 * np.pi * f * t + .4 * np.sin(2 * np.pi * f * t))) for f in (392, 494)); return ramp(lp(y, 2600), 300, 1200) * v
b = np.zeros((int(.75 * SR), 2)); put(b, horn(.13), 0); put(b, horn(.24), .2); save('horn', room(b, .5, .1), .55, '64k')
save('ding', room(bellp(2093, 1.6, [(1, 1, 3), (2.76, .5, 6), (5.4, .28, 10), (1.005, .5, 2.6)]), .6, .12), .7)
b = np.zeros((int(1.8 * SR), 2)); put(b, bp(rng.normal(size=1800), 1500, 6000) * np.exp(-T(1800 / SR + 1e-9)[:1800] * 160), 0, .7); [put(b, bellp(f, 1.2, [(1, 1, 7), (2.4, .5, 10), (4.1, .3, 16)]), a, .6, p) for f, a, p in ((2637, .05, -.2), (3520, .13, .2), (3136, .2, 0))]; save('coin', room(b, .7, .15), .75)
save('right', room(seq([76, 79, 84], .08), .9, .2), .8)
t = T(.42); b = np.zeros((int(.6 * SR), 2)); put(b, ramp(np.sin(2 * np.pi * np.cumsum(230 - 110 * t / .42 + 16 * np.sin(2 * np.pi * 17 * t)) / SR) * np.exp(-t * 5)), 0); save('wrong', room(b, .5, .12), .7)
t = T(1.0); b = np.zeros((len(t), 2)); [put(b, ramp(np.sin(2 * np.pi * 1180 * T(.22)) + .2 * np.sin(2 * np.pi * 2360 * T(.22)), 200, 300), a) for a in (0,)]; save('beep', b[:int(.5 * SR)], .28, '64k')
t = T(.35); y = lp(rng.normal(size=len(t)), 700) * np.exp(-t * 30) * 3 + np.sin(2 * np.pi * (95 - 40 * t) * t) * np.exp(-t * 22) + .4 * bp(rng.normal(size=len(t)), 1500, 4000) * np.exp(-t * 90); save('door', ramp(y), .7, '64k')
t = T(.9); y = bp(rng.normal(size=len(t)), 700, 1500) * .3 + np.sin(2 * np.pi * np.cumsum(880 + 60 * np.sin(2 * np.pi * 31 * t) - 120 * t) / SR); save('brake', ramp(y * np.exp(-t * 6)), .25, '64k')
t = T(.14); save('tap', np.sin(2 * np.pi * (520 + 260 * t / .16) * t) * np.exp(-t * 32) + .25 * bp(rng.normal(size=len(t)), 1200, 3000) * np.exp(-t * 120), .5, '64k')
b = np.zeros((int(4 * SR), 2)); [put(b, tine(midi(n), 2.2), a, .8, p) for n, a, p in ((72, 0, -.3), (76, .11, 0), (79, .22, .3), (84, .33, 0), (81, .6, -.2), (84, .71, .2), (88, .82, 0), (91, 1.0, 0), (84, 1.0, -.3), (76, 1.0, .3))]; put(b, horn(.12, .3), 1.45); put(b, horn(.3, .3), 1.62); save('win', room(b, 1.6, .25), .85)
def loopit(x, f=.4): n = int(f * SR); w = np.linspace(0, 1, n)[:, None]; e = x[-n:]; x = x[:-n].copy(); x[:n] = x[:n] * np.sqrt(w) + e * np.sqrt(1 - w); return np.concatenate([x[-int(.5 * SR):], x, x[:int(.5 * SR)]])
# motor: yumuşak pıtırtı; oyunda hıza göre hızlanır (3 sn döngü)
t = T(3.4); f = 27; ph = (t * f) % 1; y = np.exp(-ph * 9) * np.sin(2 * np.pi * 2.1 * ph) + .45 * np.sin(2 * np.pi * f * 2 * t) + .25 * np.sin(2 * np.pi * f * 3 * t + .5); y = lp(y, 420) + .05 * bp(rng.normal(size=len(t)), 200, 900); save('engine', loopit(np.stack([y, y], 1)), .5, '64k')
# --- müzik: neşeli 2/4 gezinti, Do majör, 32 ölçü. Ezgi özgündür.
bpm = 116; q = 60 / bpm; prog = 'C C F C C A7 Dm G C C F C F C G C F F C C D7 D7 G G7 C E7 F C F C G C'.split()
CH = dict(C=(36, 60, 64, 67), F=(41, 60, 65, 69), G=(43, 59, 62, 67), G7=(43, 59, 65, 67), A7=(45, 61, 64, 67), Dm=(38, 62, 65, 69), D7=(38, 60, 66, 69), E7=(40, 59, 62, 68))
MEL = ['79 - 76 79', '84 - - 79', '81 84 81 77', '79 - - -', '76 - 79 76', '73 - 76 79', '77 - 81 77', '74 - - 71', '72 74 76 79', '84 - - 88', '86 84 81 77', '79 - 76 -', '81 - 84 81', '79 76 72 -', '74 76 77 71', '72 - - -',
       '81 - 81 84', '86 84 81 -', '79 - 79 84', '88 - 84 -', '86 - 86 84', '81 - 78 81', '83 - 79 -', '86 83 79 77', '76 79 84 88', '86 - 83 80', '81 84 89 84', '88 - 84 -', '86 84 81 84', '79 - 76 72', '74 77 76 71', '72 - 84 -']
def bass(n, d=.5): t = T(d); return ramp((np.sin(2 * np.pi * midi(n) * t) + .35 * np.sin(4 * np.pi * midi(n) * t)) * np.exp(-t * 6))
def wood_(n, d=.6, v=1): t = T(d); f = midi(n); return ramp((np.sin(2 * np.pi * f * t) * np.exp(-t * 9) + .3 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t * 26) + .1 * bp(rng.normal(size=len(t)), 900, 3500) * np.exp(-t * 200)) * v, 30)
def brush(v): t = T(.12); return ramp(bp(rng.normal(size=len(t)), 4000, 11000) * np.exp(-t * 42) * v)
bars = len(prog); L = bars * 2 * q; b = np.zeros((int((2 * L + 3) * SR), 2)); sw = .09 * q
for rep in range(2):
    for i, c in enumerate(prog):
        t0 = (rep * bars + i) * 2 * q; r_, *up = CH[c]; put(b, bass(r_), t0, .55); put(b, bass(r_ + (7 if i % 2 == 0 else -5) if c != 'C' or i % 2 else 43), t0 + q, .45)
        for k in (.5, 1.5): [put(b, wood_(n, .35), t0 + k * q + sw + j * .006, .13, -.35 + j * .2) for j, n in enumerate(up)]
        for k in range(4): put(b, brush(.09 if k % 2 else .05), t0 + k * q / 2 + (sw if k % 2 else 0), 1, .25)
        for k, n in enumerate(MEL[i].split()):
            if n != '-': put(b, wood_(int(n), .7), t0 + k * q / 2 + (sw if k % 2 else 0), .42, .15); (rep * bars + i) % 32 >= 16 and put(b, tine(midi(int(n) + 12), 1.2), t0 + k * q / 2 + (sw if k % 2 else 0), .10, .3)
y = room(b, 1.2, .2, 4); save('music', np.concatenate([y[int((L - .5) * SR):int(L * SR)], y[int(L * SR):int((2 * L + .6) * SR)]]), .8, '96k'); print('LOOP', .5, round(.5 + L, 5))
