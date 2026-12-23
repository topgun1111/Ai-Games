"""Word Wheel sesleri: python sounds.py CIKTI. Çark sesleri (tick, spin, win...) öğretmenin eski oyunundandır (sentez).
Buradakiler koddan üretilir; hazır kayıt yoktur. Çalgılar ../match/sounds.py içindeki modellerdir."""
import os, sys
here = os.path.dirname(os.path.abspath(__file__))
exec(compile(open(os.path.join(here, '..', 'match', 'sounds.py')).read().split('\nS = {}')[0], 'kit', 'exec'))
def out(x, name, peak, q='112k'):
    e = np.nonzero(np.abs(x).max(1) > .002 * np.abs(x).max())[0][-1]; x = x[:e + 1].copy(); f = min(len(x), 2000); x[-f:] *= np.linspace(1, 0, f)[:, None]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', q, f'{OUT}/{name}.mp3'], input=norm(x, peak).astype('<f4').tobytes(), check=True)
m = Mix(.5); m.add(knock(330, .14), 0, .8).add(knock(720, .08), .0, .3); out(wet(m.a, ROOM, .15), 'tap', .35)
m = Mix(2.2)
for i, n in enumerate((72, 76, 79, 84)): m.add(vibes(hz(n), 1.8), i * .085, .5, -.3 + i * .2).add(glass(hz(n + 12), 1.0), i * .085, .12, .3)
out(wet(m.a, HALL, .25), 'right', .62)
m = Mix(1.4)
for i, n in enumerate((58, 53)): m.add(marimba(hz(n), .9), i * .19, .8).add(knock(170, .2), i * .19, .3)
out(wet(m.a, ROOM, .22), 'wrong', .55)
m = Mix(1.6)
for i, n in enumerate((67, 74)): m.add(vibes(hz(n), 1.4), i * .12, .5)
out(wet(m.a, HALL, .22), 'turn', .4)
m = Mix(1.0)
for i in range(3): f = 2500 + 420 * i; m.add(modal(f, [(1, 1, 11), (1.47, .7, 15), (2.09, .6, 19), (2.56, .4, 24)], .5, 1, .0004), i * .05, .4, rng.uniform(-.4, .4))
out(wet(m.a, ROOM, .2), 'coin', .35)
# Müzik: bu oyun için yazılmış 16 ölçülük neşeli panayır havası (Do majör, 116 vuruş, yaylanan sekizlikler).
bpm = 116; b = 60 / bpm; L = 64 * b; M = Mix(L + 5); sw = lambda x: np.floor(x) + (.62 if x % 1 >= .5 else 0) if x % .5 == 0 else x
ch = dict(C=(48, 60, 64, 67), A7=(45, 61, 64, 67), Dm=(50, 62, 65, 69), G=(43, 59, 62, 65), F=(41, 60, 65, 69), Em=(40, 59, 64, 67), C7=(48, 58, 64, 67), Fm=(41, 60, 65, 68))
prog = 'C A7 Dm G C A7 Dm G C7 F Fm C Dm G C G'.split()
mel = ['0:76 1:79 1.5:76 2:72 3:74', '0:73 1:76 1.5:79 2:81', '0:77 1:81 1.5:77 2:74 3:77', '0:79 .5:77 1:74 2:71', '0:76 1:79 1.5:76 2:84 3:83', '0:81 1:79 1.5:76 2:73', '0:74 .5:77 1:81 2:84 3:81', '0:79 1.5:83 2:86',
       '0:84 .5:82 1:79 2:76 3:79', '0:81 1:84 1.5:81 2:77', '0:80 1:84 1.5:80 2:77 3:80', '0:79 1:76 2:72', '0:74 .5:77 1:81 1.5:77 2:74', '0:71 .5:74 1:79 1.5:83 2:86 3:83', '0:84 1:79 1.5:76 2:72', '0:79 1:77 2:74 3:71']
for i, (c, ml) in enumerate(zip(prog, mel)):
    t0 = i * 4 * b; root, *up = ch[c]
    for at, n in ((0, root), (2, root - 5 if root - 5 >= 38 else root + 7)): M.add(pluck(hz(n), .8, bright=.12), t0 + at * b, .46)
    for at in (1, 3):
        for k, n in enumerate(up): M.add(pluck(hz(n + (12 if n < 60 else 0)), .32, bright=.35), t0 + at * b + k * .008, .15, -.35)
        M.add(noise(.09, 1800, 7000, lambda u: np.exp(-u * 7)), t0 + at * b, .07, .1)
    for tok in ml.split(): at, n = tok.split(':'); at = float(at); n = int(n); v = rng.uniform(.26, .33); M.add(marimba(hz(n), 1.0), t0 + sw(at) * b, v, .2); i >= 8 and M.add(kalimba(hz(n + 12), 1.2), t0 + sw(at) * b, .07, -.2)
    for s in range(8): M.add(noise(.05, 6000, 12000, lambda u: np.exp(-u * 6)), t0 + sw(s / 2) * b, .03 if s % 2 else .02, .45)
mu = wet(M.a, HALL, .17); n = int(L * SR); loop = mu[:n].copy(); tail = mu[n:2 * n]; loop[:len(tail)] += tail; p = int(.5 * SR)
x = np.concatenate([loop[-p:], loop, loop[:p]]); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-map_metadata', '-1', '-write_xing', '0', '-c:a', 'libmp3lame', '-b:a', '112k', f'{OUT}/music.mp3'], input=norm(x, .72).astype('<f4').tobytes(), check=True)
print('müzik döngüsü', .5, L)
