"""Sentence Train efektleri ve ezgisi (özgün; hepsi koddan): python sounds.py CIKTI. Yardımcılar Clock Town ve Moving Day'dendir."""
import os
D = os.path.dirname(os.path.abspath(__file__)); src = open(D + '/../clock/sounds.py', encoding='utf8').read().split('# --- efektler')[0]; exec(src)
exec('from scipy.signal import lfilter' + open(D + '/../moving/sounds.py', encoding='utf8').read().split('from scipy.signal import lfilter')[1].split('# --- efektler')[0])
import json
N = lambda d: rng.normal(size=int(d * SR))
env = lambda t, a, r: np.minimum(1, t / a) * np.exp(-np.maximum(0, t - a) * r)
def iron(f, d=.5, v=1): return bellp(f, d, [(1, 1, 16), (1.52, .7, 22), (2.31, .55, 26), (3.17, .4, 34), (4.4, .3, 46), (5.9, .2, 60)], v)
# --- efektler
b = np.zeros((int(.75 * SR), 2)); t = T(.12); put(b, np.sin(2 * np.pi * 130 * t) * np.exp(-t * 40), 0, 1.0); put(b, iron(620, .5), 0, .5, -.2); put(b, iron(840, .45), .055, .45, .2); put(b, bp(N(.05), 1800, 6000) * np.exp(-T(.05) * 120), 0, .4); save('clank', room(b, .5, .14), .8, '64k')
b = np.zeros((int(.5 * SR), 2)); put(b, iron(980, .3), 0, .5); put(b, iron(700, .3), .07, .4); save('unhook', room(b, .4, .1), .5, '64k')
t = T(.95); y = bp(N(.95), 90, 520) * np.sin(np.pi * t / .95) ** .7; k = np.zeros(len(t)); [k.__setitem__(slice(int(a * SR), int(a * SR) + 1200), k[int(a * SR):int(a * SR) + 1200] + bp(N(1200 / SR), 900, 3000)[:1200] * np.exp(-np.arange(1200) / 200)) for a in (.08, .2, .34, .46, .6, .72)]; save('roll', room(y + .5 * k, .4, .1), .5, '64k')
b = np.zeros((int(1.3 * SR), 2)); [(put(b, np.sin(2 * np.pi * np.cumsum(170 - 80 * np.minimum(1, T(.25) / .07)) / SR) * np.exp(-T(.25) * 20), a, .8, p), put(b, iron(f, .35), a, .35, p), put(b, bp(N(.12), 300, 1800) * np.exp(-T(.12) * 40), a, .4, p)) for a, f, p in ((0, 520, -.3), (.13, 610, -.1), (.25, 480, .1), (.36, 690, .3))]; save('bump', room(b, .5, .12), .8, '64k')
t = T(.62); w = 230 + 140 * np.exp(-t * 3) + 75 * np.sin(2 * np.pi * (15 - 8 * t) * t) * np.exp(-t * 2.2); save('boing', room((np.sin(2 * np.pi * np.cumsum(w) / SR) + .35 * np.sin(4 * np.pi * np.cumsum(w) / SR)) * np.exp(-t * 5), .4, .1), .5, '64k')
def pipe(d, bend=0):
    """Buhar düdüğü: üç boru, nefes sesi ve hafif titreme."""
    t = T(d); g = np.minimum(1, t / .05) * np.minimum(1, (d - t) / .16); y = 0
    for f, a in ((523.25, 1), (659.25, .8), (783.99, .7)): ph = 2 * np.pi * np.cumsum(f * (1 + .004 * np.sin(2 * np.pi * 5.2 * t) - .05 * np.exp(-t * 22) - bend * np.maximum(0, t - d + .16))) / SR; y = y + a * (np.sin(ph) + .28 * np.sin(2 * ph) + .1 * np.sin(3 * ph))
    return (y / 2.5 + .22 * bp(N(d)[:len(t)], 900, 4200)) * g
b = np.zeros((int(2.2 * SR), 2)); put(b, pipe(.26), 0, .8); put(b, pipe(1.0, .5), .38, .9); save('whistle', room(b, 1.4, .3), .62)
t = T(.36); save('chuff', room(bp(N(.36), 180, 1500) * env(t, .02, 11) + .5 * bp(N(.36), 2000, 6000) * env(t, .015, 16), .4, .1), .5, '64k')
t = T(1.2); sq = sum(np.sin(2 * np.pi * np.cumsum(f * (1 - .12 * t)) / SR + i) for i, f in enumerate((1450, 1880, 2310))) * .06 * np.minimum(1, t / .2) * np.minimum(1, (1.2 - t) / .4); save('brake', room(sq + .8 * bp(N(1.2), 1500, 6500) * env(np.maximum(0, t - .35), .04, 4) * (t > .35), .6, .14), .4, '64k')
t = T(1.1); save('steam', room(bp(N(1.1), 1200, 7000) * env(t, .05, 3.4), .5, .1), .4, '64k')
t = T(.2); save('hop', np.sin(2 * np.pi * np.cumsum(340 + 420 * np.minimum(1, t / .1)) / SR) * np.exp(-t * 20), .45, '64k')
t = T(.35); save('pop', np.sin(2 * np.pi * np.cumsum(300 + 900 * np.minimum(1, t / .09)) / SR) * np.exp(-t * 16) + .1 * bp(N(.35), 800, 3000) * np.exp(-t * 60), .5, '64k')
save('tap', marimba(784, .25), .4, '64k')
b = np.zeros((int(1.7 * SR), 2)); [put(b, marimba(midi(n), 1.0) + .5 * pluck(midi(n), 1.0), i * .09, .9, p) for i, (n, p) in enumerate(((67, -.3), (71, -.1), (74, .1), (79, .3), (83, 0)))]; save('right', room(b, .8, .18), .8)
b = np.zeros((int(5 * SR), 2)); [put(b, marimba(midi(n), 1.5) + .8 * pluck(midi(n), 1.5), a, .7, p) for n, a, p in ((67, 0, -.3), (67, .16, 0), (71, .32, .3), (74, .48, 0), (71, .68, -.2), (74, .82, .2), (79, 1.0, 0), (67, 1.0, -.4), (71, 1.0, .4), (81, 1.3, .2), (83, 1.46, -.2), (86, 1.62, 0), (91, 1.84, 0), (79, 1.84, .3), (55, 1.84, 0))]; put(b, pipe(.7, .3), 2.3, .28); save('win', room(b, 1.4, .26), .85)
# --- tekerlek sesi: dört vuruşlu takırtı, dikişsiz döngü
L = 1.92; b = np.zeros((int((3 * L) * SR), 2))
for r in range(3):
    for i in range(4):
        a = r * L + i * L / 4
        for d, g in ((0, 1), (.11, .75)): t = T(.09); put(b, (bp(rng.normal(size=len(t)), 160, 900) * np.exp(-t * 55) + .35 * iron(410 + 60 * (i % 2), .09) + .5 * np.sin(2 * np.pi * 95 * t) * np.exp(-t * 45)), a + d, g * .6, -.1 + .2 * (i % 2))
        t = T(.34); put(b, bp(rng.normal(size=len(t)), 350, 2200) * env(t, .05, 9), a + .24, .30)
y = b[int((L - .3) * SR):int((2 * L + .4) * SR)]; save('wheels', y, .6, '64k'); loops = {'wheels': [.3, round(.3 + L, 5)]}
# --- müzik: 2/4 tren vuruşu, Sol majör, 24 ölçü; banjo, marimba ve bas. Ezgi özgündür.
bpm = 104; q = 60 / bpm; e = q / 2; bars = 24; L = bars * 2 * q
C = dict(G=(55, 59, 62, 67, 71), C=(55, 60, 64, 67, 72), D=(57, 62, 66, 69, 74), Em=(55, 59, 64, 67, 71), Am=(57, 60, 64, 69, 72)); root = dict(G=43, C=48, D=50, Em=40, Am=45)
ch = ['G', 'G', 'C', 'G', 'G', 'Em', 'Am', 'D', 'G', 'G', 'C', 'G', 'C', 'D', 'G', 'G', 'Em', 'Em', 'C', 'G', 'Am', 'C', 'D', 'D']
# (sekizlik, nota): ezgi, tepeyi aşan küçük bir tren gibi çıkar ve iner
mel = [[(0, 71), (1, 74), (2, 79)], [(0, 76), (1, 74), (2, 71), (3, 69)], [(0, 72), (2, 76)], [(0, 74), (1, 71), (2, 67)], [(0, 71), (1, 74), (2, 79), (3, 81)], [(0, 83), (2, 79)], [(0, 81), (1, 79), (2, 76), (3, 72)], [(0, 74), (2, 69)],
       [(0, 71), (1, 74), (2, 79)], [(0, 83), (1, 81), (2, 79), (3, 76)], [(0, 76), (1, 79), (2, 84)], [(0, 83), (2, 79)], [(0, 76), (1, 72), (2, 76), (3, 79)], [(0, 78), (1, 81), (2, 74)], [(0, 79), (2, 74)], [(0, 71), (1, 67)],
       [(0, 64), (1, 67), (2, 71)], [(0, 76), (1, 74), (2, 71)], [(0, 72), (1, 76), (2, 79)], [(0, 74), (2, 71)], [(0, 69), (1, 72), (2, 76)], [(0, 79), (1, 76), (2, 72)], [(0, 74), (1, 76), (2, 78)], [(0, 81), (1, 78), (2, 74), (3, 72)]]
b = np.zeros((int((2 * L + 4) * SR), 2)); roll = (0, 2, 3, 1, 4, 2, 3, 1)
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 2 * q; c = C[ch[i]]; r = root[ch[i]]
        for j, k in enumerate(roll): put(b, pluck(midi(c[k]), .5, .9 if j % 4 == 0 else .6, .38), t0 + j * e / 2 + rng.uniform(0, .004), .17, -.35)
        put(b, pluck(midi(r), .7, 1, .85), t0, .42); put(b, pluck(midi(r + 7), .6, 1, .85), t0 + q, .32)
        for x, n in mel[i]: put(b, marimba(midi(n), .9), t0 + x * e + rng.uniform(0, .006), .34, .25); put(b, pluck(midi(n), .8, .5, .7), t0 + x * e, .16, .25)
        for j in range(8): t = T(.06); put(b, bp(rng.normal(size=len(t)), 2200, 7000) * np.exp(-t * 95), t0 + j * e / 2, (.10 if j % 4 == 2 else .035), .1)
y0 = room(b, 1.2, .18, 4); y = np.concatenate([y0[int((L - .5) * SR):int(L * SR)], y0[int(L * SR):int((2 * L + .6) * SR)]]); save('music', y, .8, '96k'); loops['music'] = [.5, round(.5 + L, 5)]
json.dump(loops, open(out + '/loops.json', 'w'))
