"""Little Detective efektleri ve iki özgün ezgi (hepsi koddan): python sounds.py CIKTI_KLASORU. Yardımcılar Clock Town ve Moving Day'in sounds.py dosyalarındandır.
music: parmak ucunda yürüyen meraklı ezgi (la minör, pizzicato ve klarnet). party: sondaki dans (sol majör, akordeon ve bas)."""
import os, json
HERE = os.path.dirname(os.path.abspath(__file__)); exec(open(HERE + '/../clock/sounds.py', encoding='utf8').read().split('# --- efektler')[0])
_s = open(HERE + '/../moving/sounds.py', encoding='utf8').read(); exec(_s[_s.index('from scipy.signal import lfilter'):_s.rindex('# --- efektler')])
def sweep(fs, d, k=10, harm=.0): t = T(d); f = np.interp(t, np.linspace(0, d, len(fs)), fs); ph = 2 * np.pi * np.cumsum(f) / SR; y = (np.sin(ph) + harm * np.sin(2 * ph)) * np.exp(-t * k) * np.minimum(1, t / .012); y[-300:] *= np.linspace(1, 0, 300); return y
def reed(f, d, v=1, bright=.5):
    """Klarnet benzeri yumuşak üfleme: tek sayılı üst sesler, hafif titreşim."""
    t = T(d); vib = 1 + .004 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t / .25); ph = 2 * np.pi * np.cumsum(f * vib) / SR; y = np.sin(ph) + .33 * bright * np.sin(3 * ph) + .16 * bright * np.sin(5 * ph) + .06 * np.sin(2 * ph); e = np.minimum(1, t / .03) * np.minimum(1, (d - t) / .06) * (1 - .25 * t / d); return y * e * v
def squeeze(f, d, v=1):
    t = T(d); y = sum(np.sin(2 * np.pi * f * k * t * (1 + dt) + k) / k ** 1.15 for k in range(1, 9) for dt in (0, .0035) if f * k < 9000); e = np.minimum(1, t / .02) * np.minimum(1, (d - t) / .05); return lp(y * e, 4200) * v * .4
def snap(d=.12): t = T(d); return bp(rng.normal(size=len(t)), 1300, 4200) * np.exp(-t * 75) + .5 * np.sin(2 * np.pi * 1500 * t) * np.exp(-t * 90)
noise = lambda d, lo, hi, k: bp(rng.normal(size=int(d * SR)), lo, hi) * np.exp(-T(d) * k)
# --- efektler
b = np.zeros((int(.7 * SR), 2)); put(b, sweep([900, 1500, 1250], .22, 7, .12), 0, .8); put(b, sweep([1250, 1900], .2, 8, .12), .2, .8); save('bye', room(b, .5, .14), .5, '64k')
save('pop', sweep([280, 950, 1100], .22, 17), .5, '64k'); save('tap', marimba(880, .25), .4, '64k'); save('step', noise(.12, 260, 1200, 62), .28, '64k')
t = T(.62); w = 210 + 130 * np.exp(-t * 3) + 70 * np.sin(2 * np.pi * (15 - 8 * t) * t) * np.exp(-t * 2.2); save('boing', room((np.sin(2 * np.pi * np.cumsum(w) / SR) + .35 * np.sin(4 * np.pi * np.cumsum(w) / SR)) * np.exp(-t * 5), .4, .1), .5, '64k')
b = np.zeros((int(.5 * SR), 2)); [put(b, noise(.09, 1800, 7000, 34), a, g, p) for a, g, p in ((0, .7, -.3), (.07, 1, .1), (.15, .6, .3))]; save('paper', b, .42, '64k')
b = np.zeros((int(1.1 * SR), 2)); [put(b, tine(midi(n), .9, .8), a, .8, p) for n, a, p in ((88, 0, -.2), (95, .07, .2))]; save('glass', room(b, .8, .2), .4, '64k')
b = np.zeros((int(1.4 * SR), 2)); [put(b, marimba(midi(n), 1.0) + .5 * pluck(midi(n), 1.0), i * .08, .9, p) for i, (n, p) in enumerate(((69, -.3), (76, 0), (81, .3)))]; save('right', room(b, .8, .18), .75)
b = np.zeros((int(1.0 * SR), 2)); [put(b, reed(midi(n), .22, .7, .8), a, .9) for n, a in ((58, 0), (55, .2))]; save('wrong', room(b, .5, .12), .5, '64k')
b = np.zeros((int(1.0 * SR), 2)); put(b, sweep([170, 80], .3, 16), 0, 1.1); put(b, noise(.2, 200, 1800, 30), 0, .7); put(b, tine(midi(91), .8), .02, .5); save('stamp', room(b, .5, .14), .8)
b = np.zeros((int(1.4 * SR), 2)); [put(b, noise(.07, 160, 900, 45), i * .045, .25 + .75 * i / 18, (-1) ** i * .15) for i in range(18)]; put(b, noise(.7, 3500, 11000, 6), .82, .5); put(b, marimba(midi(57), .6), .82, 1); save('reveal', room(b, .6, .15), .6)
b = np.zeros((int(4.6 * SR), 2)); [put(b, marimba(midi(n), 1.5) + .8 * pluck(midi(n), 1.5), a, .7, p) for n, a, p in ((69, 0, -.3), (71, .12, 0), (72, .24, .3), (76, .36, 0), (74, .6, -.2), (79, .74, .2), (83, .9, 0), (79, 1.14, -.3), (84, 1.3, .3), (88, 1.44, 0), (91, 1.62, -.2), (72, 1.62, .2), (60, 1.62, 0), (96, 1.86, 0))]; save('win', room(b, 1.4, .26), .85)
def loop(name, b, L, br='96k'):
    y0 = room(b, 1.2, .18, 4); y = y0[int(L * SR):int(2 * L * SR) + int(.6 * SR)]; pre = y0[int((L - .5) * SR):int(L * SR)]; save(name, np.concatenate([pre, y]), .8, br); return [.5, round(.5 + L, 5)]
# --- merak ezgisi: 4/4, la minör, 16 ölçü, parmak ucunda
bpm = 100; q = 60 / bpm; bars = 16; sw = .64; at = lambda x: (int(x) + (sw if x % 1 else 0)) * q; L = bars * 4 * q; b = np.zeros((int((2 * L + 4) * SR), 2))
C = dict(Am=(45, 52, 57, 60, 64), Dm=(50, 45, 57, 62, 65), E=(40, 47, 56, 59, 64), F=(41, 48, 57, 60, 65), C=(48, 43, 55, 60, 64), G=(43, 50, 55, 59, 62))
ch = ['Am', 'Am', 'Dm', 'E', 'Am', 'F', 'E', 'Am', 'C', 'G', 'F', 'C', 'Dm', 'Am', 'E', 'Am']
mel = [[(0, 69), (.5, 71), (1, 72), (2, 76)], [(.5, 76), (1, 75), (1.5, 76), (2, 72)], [(0, 74), (.5, 76), (1, 77), (2, 81), (3, 77)], [(0, 76), (1.5, 71), (2, 68)], [(0, 69), (.5, 71), (1, 72), (2, 76), (3, 79)], [(0, 77), (1, 76), (1.5, 74), (2, 72)], [(0, 71), (.5, 72), (1, 74), (2, 76), (3, 68)], [(0, 69), (2, 57)],
       [(0, 79), (.5, 76), (1, 79), (2, 84)], [(0, 83), (1, 81), (1.5, 79), (2, 74)], [(0, 77), (.5, 76), (1, 77), (2, 81), (3, 77)], [(0, 76), (1.5, 74), (2, 72)], [(0, 74), (.5, 77), (1, 81), (2, 77)], [(0, 76), (.5, 72), (1, 76), (2, 72), (3, 69)], [(0, 68), (.5, 71), (1, 76), (1.5, 75), (2, 76), (3, 80)], [(0, 81), (1, 76), (2, 69)]]
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 4 * q; c = C[ch[i]]
        for x, n in ((0, c[0]), (1, c[1]), (2, c[0]), (3, c[1])): put(b, pluck(midi(n), .5, 1, .8), t0 + x * q, .5, 0)
        for x in (1, 3): [put(b, pluck(midi(n), .3, .8, .55), t0 + at(x + .5), .13, -.35) for n in c[2:]]; put(b, snap(), t0 + x * q, .055, .3)
        for k, (x, n) in enumerate(mel[i]):
            e = mel[i][k + 1][0] if k + 1 < len(mel[i]) else min(4, x + 1.4); d = max(.12, (at(e) - at(x)) * .8 if e % 4 else (4 * q - at(x)) * .6)
            if i % 8 < 4 or i >= 12: put(b, reed(midi(n - (0 if i < 8 else 0)), min(d, .9), .55), t0 + at(x), .20, .2)
            else: put(b, marimba(midi(n), .9), t0 + at(x), .30, .25); put(b, pluck(midi(n - 12), .5, .8), t0 + at(x), .12, .1)
J = {'music': loop('music', b, L, '80k')}
# --- dans: 2/4 polka, sol majör, 16 ölçü
bpm = 126; q = 60 / bpm; L = 16 * 4 * q; b = np.zeros((int((2 * L + 4) * SR), 2)); C = dict(G=(43, 50, 59, 62, 67), D=(38, 45, 57, 60, 66), C=(48, 43, 60, 64, 67), Em=(40, 47, 59, 64, 67), Am=(45, 40, 57, 60, 64))
ch = ['G', 'G', 'D', 'D', 'D', 'D', 'G', 'G', 'C', 'G', 'D', 'G', 'C', 'G', 'D', 'G']
mel = [[(0, 74), (.5, 71), (1, 74), (1.5, 79), (2, 78), (2.5, 79), (3, 83)], [(0, 86), (1, 83), (2, 79)], [(0, 72), (.5, 69), (1, 72), (1.5, 78), (2, 76), (2.5, 78), (3, 81)], [(0, 84), (1, 81), (2, 78)], [(0, 81), (.5, 80), (1, 81), (1.5, 84), (2, 81), (3, 78)], [(0, 76), (.5, 78), (1, 81), (2, 74)], [(0, 79), (.5, 78), (1, 79), (1.5, 83), (2, 79), (3, 74)], [(0, 71), (1, 74), (2, 67)],
       [(0, 76), (.5, 79), (1, 84), (2, 79), (2.5, 76), (3, 79)], [(0, 74), (.5, 79), (1, 83), (2, 79)], [(0, 78), (.5, 81), (1, 84), (2, 81), (2.5, 78), (3, 74)], [(0, 83), (.5, 81), (1, 79), (2, 74)], [(0, 76), (.5, 79), (1, 84), (1.5, 88), (2, 84), (3, 79)], [(0, 83), (.5, 86), (1, 83), (2, 79)], [(0, 78), (.5, 79), (1, 81), (1.5, 84), (2, 78), (3, 74)], [(0, 79), (1, 83), (2, 79)]]
for rep in range(2):
    for i in range(16):
        t0 = (rep * 16 + i) * 4 * q; c = C[ch[i]]
        for x in range(4): put(b, pluck(midi(c[x % 2]), .5, 1, .85), t0 + x * q, .5); [put(b, squeeze(midi(n), .15), t0 + (x + .5) * q, .10, -.3) for n in c[2:]]; put(b, noise(.05, 4000, 11000, 70), t0 + (x + .5) * q, .05, .3)
        for x in (1, 3): put(b, snap(), t0 + x * q, .10, .2)
        for k, (x, n) in enumerate(mel[i]): e = mel[i][k + 1][0] if k + 1 < len(mel[i]) else 3.6; put(b, squeeze(midi(n), (e - x) * q * .85), t0 + x * q, .26, .15); put(b, marimba(midi(n + 12), .5), t0 + x * q, .10, .3)
J['party'] = loop('party', b, L, '80k'); json.dump(J, open(out + '/loops.json', 'w'))
