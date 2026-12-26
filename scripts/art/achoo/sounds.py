"""Achoo! efektleri ve ezgisi (özgün; koddan): python sounds.py CIKTI SES_KLASORU. SES_KLASORU: achoo_main.wav, achoo_second.wav (scripts/voices, "Achoo!").
Yardımcılar Clock Town ve Monster Lab'in sounds.py dosyalarındandır."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(HERE + '/../clock/sounds.py', encoding='utf8').read().split('# --- efektler')[0]; exec(src)
src = open(HERE + '/../monster/sounds.py', encoding='utf8').read(); exec(src[src.index('def marimba'):src.index("save('tap'")])
from scipy.io import wavfile
import soundfile as sf
from scipy.signal import resample
save('tap', marimba(880, .25), .4, '64k')
t = T(.2); save('pop', sweep(280 + 900 * np.minimum(1, t / .05) ** 1.4) * np.exp(-t * 24) + .35 * bp(noise(len(t)), 900, 3500) * np.exp(-t * 90), .6, '64k')
t = T(.24); save('off', sweep(760 - 520 * np.minimum(1, t / .12)) * np.exp(-t * 17) + .25 * bp(noise(len(t)), 500, 2500) * np.exp(-t * 70), .5, '64k')
t = T(.3); save('whoosh', bp(noise(len(t)), 500, 2600) * np.sin(np.pi * t / .3) ** 2, .28, '64k')
t = T(.62); w = 230 + 140 * np.exp(-t * 3) + 80 * np.sin(2 * np.pi * (15 - 8 * t) * t) * np.exp(-t * 2.2); save('boing', room((sweep(w) + .35 * np.sin(4 * np.pi * np.cumsum(w) / SR)) * np.exp(-t * 5), .4, .1), .5, '64k')
# korna: iki kısa, komik ses
b = np.zeros((int(.8 * SR), 2))
for a, f, d in ((0, 311, .14), (.2, 233, .3)): t = T(d); y = sum(np.sin(2 * np.pi * f * n * t) / n ** .8 for n in range(1, 9)); put(b, edge(bp(y, 300, 2600) * np.minimum(1, t / .015), .006, .05), a, .5)
save('honk', room(b, .3, .1), .5, '64k')
b = np.zeros((int(.95 * SR), 2)); [put(b, clar(f, .12) * np.hanning(len(T(.12))), i * .1, 1) for i, f in enumerate((620, 760, 640, 790, 660, 820, 900))]; save('giggle', room(b, .3, .1), .45, '64k')
b = np.zeros((int(1.7 * SR), 2)); [put(b, marimba(midi(n), 1.0) + .4 * tine(midi(n + 12), 1.0), i * .08, .9, p) for i, (n, p) in enumerate(((67, -.3), (71, 0), (74, .2), (79, .3), (83, 0)))]; save('right', room(b, .8, .18), .8)
b = np.zeros((int(4.4 * SR), 2)); [put(b, marimba(midi(n), 1.5) + .5 * tine(midi(n + 12), 1.5), a, .7, p) for n, a, p in ((67, 0, -.3), (67, .14, 0), (67, .28, .3), (72, .42, 0), (76, .7, -.2), (74, .84, .2), (76, .98, 0), (79, 1.26, -.4), (84, 1.54, .2), (76, 1.54, -.2), (72, 1.54, 0), (48, 1.54, .3))]; save('win', room(b, 1.4, .26), .85)
# hapşırık: içine çekilen iki nefes, sonra "Achoo!" ve püskürme
for v, k in (('main', 1.2), ('second', 1.14)):
    b = np.zeros((int(2.9 * SR), 2))
    for a, d, f, g in ((0, .34, 420, .3), (.5, .42, 520, .42)): t = T(d); e = np.sin(np.pi * t / d) ** 1.2; put(b, (bp(noise(len(t)), 900, 3600) * .5 + .8 * sweep(f * k * (1 + .55 * t / d)) * .5) * e, a, g)
    x, sr = sf.read(f'{sys.argv[2]}/achoo_{v}.wav'); x = resample(x, int(len(x) * SR / sr / k)); x /= np.abs(x).max(); put(b, x, 1.08, 1.0); t = T(.5); put(b, bp(noise(len(t)), 700, 6500) * np.minimum(1, t / .02) * np.exp(-t * 9), 1.08 + len(x) / SR * .38, .5); put(b, sweep(170 - 90 * np.minimum(1, t / .1)) * np.exp(-t * 14), 1.08 + len(x) / SR * .38, .5); save('sneeze_' + v, room(b, .4, .08), .85, '80k')
LOOPS = {}
def loop(name, b, L, br, peak, wet=.16, sec=1.1): y0 = room(b, sec, wet, 4); y = y0[int(L * SR):int(2 * L * SR) + int(.6 * SR)]; pre = y0[int((L - .5) * SR):int(L * SR)]; save(name, np.concatenate([pre, y]), peak, br); LOOPS[name] = [.5, round(.5 + L, 5)]
# --- ezgi: Do majör, zıplayan oyuncak orkestrası. Ezgi özgündür.
q = 60 / 116; bars = 16; L = bars * 4 * q; b = np.zeros((int((2 * L + 4) * SR), 2)); C = dict(C=(48, 60, 64, 67), F=(53, 60, 65, 69), G=(43, 59, 62, 67), Am=(45, 60, 64, 69), Dm=(50, 62, 65, 69)); ch = ['C', 'C', 'F', 'G', 'C', 'Am', 'Dm', 'G', 'F', 'G', 'C', 'Am', 'F', 'G', 'C', 'C']
mel = [[(0, 76), (.5, 79), (1.5, 76), (2, 72), (3, 74)], [(0, 76), (1, 79), (2, 84)], [(0, 81), (.5, 84), (1.5, 81), (2, 77), (3, 79)], [(0, 74), (1, 71), (2, 67)], [(0, 76), (.5, 79), (1.5, 76), (2, 72), (3, 76)], [(0, 81), (1, 79), (2, 76)], [(0, 77), (.5, 76), (1, 74), (2, 69), (3, 72)], [(0, 71), (1, 74), (2, 79)],
       [(0, 81), (1, 77), (1.5, 81), (2, 84)], [(0, 83), (1, 79), (1.5, 83), (2, 86)], [(0, 88), (.5, 86), (1, 84), (2, 79)], [(0, 76), (1, 81), (2, 84)], [(0, 81), (.5, 79), (1, 77), (2, 74), (3, 77)], [(0, 79), (.5, 77), (1, 74), (2, 71), (3, 74)], [(0, 72), (.5, 76), (1, 79), (2, 84)], [(0, 84), (1, 84)]]
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 4 * q; c = C[ch[i]]
        for x, n in ((0, c[0]), (2, c[0] + 7 if c[0] < 50 else c[0] - 5)): put(b, pizz(midi(n), .5), t0 + x * q, .5); put(b, clar(midi(n), .2), t0 + x * q, .18, -.2)
        for x in (1, 3): [put(b, pizz(midi(n), .28), t0 + x * q, .13, .35) for n in c[1:]]
        for x, n in mel[i]: put(b, marimba(midi(n), .8), t0 + x * q, .32, .15); (i % 8 > 3) and put(b, tine(midi(n + 12), .7), t0 + x * q, .06, -.4)
        for x in (.5, 1.5, 2.5, 3.5): n = int(.05 * SR); put(b, bp(noise(n), 5200, 9500) * np.exp(-np.arange(n) / SR * 120), t0 + x * q, .04, .5)
loop('music', b, L, '80k', .8); json.dump(LOOPS, open(out + '/loops.json', 'w'))
