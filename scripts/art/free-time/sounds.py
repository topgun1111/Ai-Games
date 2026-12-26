"""Free Time Club ezgisi (özgün; koddan): python sounds.py ../../../games/free-time/sound. Efektler games/achoo/sound ile ortaktır. Yardımcılar Clock Town ve Monster Lab'indir."""
import os, sys, json
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(HERE + '/../clock/sounds.py', encoding='utf8').read().split('# --- efektler')[0]; exec(src)
src = open(HERE + '/../monster/sounds.py', encoding='utf8').read(); exec(src[src.index('def marimba'):src.index("save('tap'")])
LOOPS = {}
def loop(name, b, L, br, peak, wet=.16, sec=1.1): y0 = room(b, sec, wet, 4); y = y0[int(L * SR):int(2 * L * SR) + int(.6 * SR)]; pre = y0[int((L - .5) * SR):int(L * SR)]; save(name, np.concatenate([pre, y]), peak, br); LOOPS[name] = [.5, round(.5 + L, 5)]
# Sol majör, parkta yürüyüş: pizzicato bas, sekizlik gitar kırması, marimba ezgi.
q = 60 / 104; bars = 16; L = bars * 4 * q; b = np.zeros((int((2 * L + 4) * SR), 2)); C = dict(G=(43, 59, 62, 67), C=(48, 60, 64, 67), D=(50, 57, 62, 66), Em=(40, 59, 64, 67), Am=(45, 60, 64, 69))
ch = ['G', 'C', 'G', 'D', 'G', 'Em', 'C', 'D', 'C', 'D', 'G', 'Em', 'Am', 'D', 'G', 'G']
mel = [[(0, 74), (1, 71), (1.5, 74), (2.5, 79)], [(0, 76), (1, 72), (2, 76)], [(0, 74), (.5, 71), (1, 67), (2, 71), (3, 74)], [(0, 69), (1.5, 71), (2, 69)], [(0, 74), (1, 71), (1.5, 74), (2.5, 83)], [(0, 79), (1, 76), (2, 71)], [(0, 72), (.5, 76), (1, 79), (2, 76), (3, 72)], [(0, 74), (1, 78), (2, 81)],
       [(0, 84), (1.5, 83), (2, 79), (3, 76)], [(0, 81), (1.5, 79), (2, 78), (3, 74)], [(0, 83), (.5, 81), (1, 79), (2, 74)], [(0, 76), (1, 79), (2, 83)], [(0, 81), (1, 76), (1.5, 72), (2, 76)], [(0, 78), (1, 74), (2, 69), (3, 74)], [(0, 71), (.5, 74), (1, 79), (2, 83)], [(0, 79)]]
for rep in range(2):
    for i in range(bars):
        t0 = (rep * bars + i) * 4 * q; c = C[ch[i]]
        for x, n in ((0, c[0]), (2, c[0] + 7)): put(b, pizz(midi(n), .6), t0 + x * q, .5)
        for j, x in enumerate((.5, 1, 1.5, 2.5, 3, 3.5)): put(b, pizz(midi(c[1 + j % 3]), .4), t0 + x * q, .15, -.35 + .14 * j)
        for x, n in mel[i]: put(b, marimba(midi(n), .9), t0 + x * q, .3, .15); (i > 7) and put(b, tine(midi(n + 12), .7), t0 + x * q, .06, -.4)
        for x in (1, 3): n = int(.05 * SR); put(b, bp(noise(n), 5200, 9500) * np.exp(-np.arange(n) / SR * 110), t0 + x * q, .045, .5)
loop('music', b, L, '80k', .8); json.dump(LOOPS, open(out + '/loops.json', 'w'))
