"""Crane Master efektleri, liman sesi, vinç motoru ve denizci ezgisi (özgün; hepsi koddan): python sounds.py CIKTI_KLASORU. Yardımcılar Clock Town'ın sounds.py dosyasındandır."""
import os, json
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../clock/sounds.py'), encoding='utf8').read().split('# --- efektler')[0]; exec(src)
def env(y, a=80, b=900): y = y.copy(); y[:a] *= np.linspace(0, 1, a); y[-b:] *= np.linspace(1, 0, b); return y
def noise(d): return rng.normal(size=len(T(d)))
def marimba(f, d=.9, v=1.0): t = T(d); return env((np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + .25 * np.sin(2 * np.pi * 3.93 * f * t) * np.exp(-t * 26)) * v, 50)
def reed(f, d, v=1.0):
    """Akordeon: birbirine yakın iki dil, yumuşak körük."""
    t = T(d); y = 0
    for k, g in ((1, 1), (2, .55), (3, .42), (4, .22), (5, .16), (6, .08), (7, .06)): y = y + g * (np.sin(2 * np.pi * f * .9975 * k * t) + np.sin(2 * np.pi * f * 1.0035 * k * t + k))
    e = np.minimum(1, t / .035) * np.minimum(1, np.maximum(0, (d - t) / .07)); return lp(y * e, 3400) * v * .3
def mix(d, l): b = np.zeros((int(d * SR), 2)); [put(b, y, a, v, p) for y, a, v, p in l]; return b
# --- efektler
t = T(.9); ring = sum(g * np.sin(2 * np.pi * f * t) * np.exp(-t * k) for f, g, k in ((740, 1, 9), (1183, .7, 12), (1761, .5, 16), (2630, .35, 22), (3890, .2, 30))); save('clank', room(env(ring * .6 + 1.1 * bp(noise(.9), 500, 3500) * np.exp(-t * 70) + np.sin(2 * np.pi * 130 * t) * np.exp(-t * 28), 20), .5, .14), .55, '64k')
t = T(.55); y = np.sin(2 * np.pi * np.cumsum(118 - 58 * np.minimum(1, t / .07)) / SR) * np.exp(-t * 15) * 1.4 + .5 * bp(noise(.55), 160, 900) * np.exp(-t * 34) + .22 * np.sin(2 * np.pi * 330 * t) * np.exp(-t * 45) + .12 * bp(noise(.55), 1200, 3500) * np.exp(-t * 90); save('thud', room(env(y, 20), .45, .12), .85, '64k')
save('tap', marimba(784, .25), .4, '64k'); t = T(.16); save('step', env(bp(noise(.16), 400, 1500) * np.exp(-t * 70) + .3 * np.sin(2 * np.pi * 520 * t) * np.exp(-t * 60), 20, 200), .3, '64k')
t = T(.2); save('pop', env(np.sin(2 * np.pi * np.cumsum(330 + 520 * np.minimum(1, t / .06)) / SR) * np.exp(-t * 24), 40, 300), .5, '64k')
t = T(.6); w = 190 + 120 * np.exp(-t * 3) + 60 * np.sin(2 * np.pi * (14 - 8 * t) * t) * np.exp(-t * 2.2); save('boing', env((np.sin(2 * np.pi * np.cumsum(w) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(w) / SR)) * np.exp(-t * 5)), .5, '64k')
save('right', room(mix(1.6, [(marimba(midi(n), 1.0), i * .08, .9, p) for i, (n, p) in enumerate(((74, -.3), (78, 0), (81, .2), (86, .3)))]), .8, .18), .85)
save('wrong', room(mix(1.1, [(marimba(midi(n), .5), a, .9, 0) for n, a in ((64, 0), (59, .17))]), .5, .12), .6, '64k')
def ship(d): t = T(d); y = sum(g * np.tanh(1.5 * np.sin(2 * np.pi * f * t + .3 * np.sin(2 * np.pi * f * t))) for f, g in ((110, 1), (146.8, .8), (220, .35))); e = np.minimum(1, t / .12) * np.minimum(1, np.maximum(0, (d - t) / .3)); return lp(y * e, 1500) + .05 * lp(noise(d), 900) * e
save('horn', room(mix(2.6, [(ship(.55), 0, 1, 0), (ship(1.3), .75, 1, 0)]), 1.6, .3), .6)
def whistle(d): t = T(d); bend = 1 - .05 * np.exp(-t * 14); e = np.minimum(1, t / .05) * np.minimum(1, np.maximum(0, (d - t) / .12)); return (sum(g * np.sin(2 * np.pi * np.cumsum(f * bend) / SR) for f, g in ((523, 1), (622, .8), (740, .7), (1046, .2))) + .35 * bp(noise(d), 700, 2600)) * e
save('toot', room(mix(1.7, [(whistle(.22), 0, 1, 0), (whistle(.62), .34, 1, 0)]), .9, .2), .5, '64k')
def beep(d): t = T(d); return env(lp(sum(np.tanh(1.6 * np.sin(2 * np.pi * f * t)) for f in (330, 415)), 2400), 250, 900)
save('truck', room(mix(.8, [(beep(.12), 0, 1, 0), (beep(.22), .2, 1, 0)]), .5, .1), .5, '64k')
save('win', room(mix(4.8, [(marimba(midi(n), 1.5), a, .7, p) for n, a, p in ((69, 0, -.3), (74, .15, 0), (78, .3, .3), (81, .45, 0), (78, .66, -.2), (81, .81, .2), (86, 1.02, 0), (74, 1.02, -.4), (78, 1.02, .4), (90, 1.4, .2), (93, 1.55, -.2), (98, 1.7, 0))] + [(reed(midi(n), 1.5, .6), 1.7, .5, p) for n, p in ((62, -.3), (69, 0), (74, .2), (78, .3))]), 1.4, .26), .85)
LOOP = {}
def loop(name, y, L, vol, rate='64k'):
    """y: en az L+1 sn; başı sonuyla karıştırılır, döngünün iki yanında yarımşar saniye pay kalır."""
    n = int(SR); w = np.linspace(0, 1, n)[:, None]; m = int(L * SR); c = y[:m].copy(); c[:n] = y[:n] * np.sqrt(w) + y[m:m + n] * np.sqrt(1 - w); save(name, np.concatenate([c[-int(.5 * SR):], c, c[:int(.6 * SR)]]), vol, rate); LOOP[name] = [.5, round(.5 + L, 5)]
# vinç motoru: yumuşak uğultu ve tıkırtı
t = T(4.2); f = 62; ph = (t * 11) % 1; y = .5 * np.sin(2 * np.pi * f * t) + .35 * np.sin(2 * np.pi * f * 2 * t + .4 * np.sin(2 * np.pi * 5.5 * t)) + .2 * np.sin(2 * np.pi * f * 5 * t) + .55 * np.exp(-ph * 14) * np.sin(2 * np.pi * 620 * ph / 11) + .05 * bp(noise(4.2), 300, 1800); loop('winch', np.stack([lp(y, 1700)] * 2, 1), 3.0, .5)
# liman: dalga ve uzak martılar
d = 21.2; t = T(d); wv = sum(bp(noise(d), a, b) * (.5 + .5 * np.sin(2 * np.pi * t / p + q)) ** 2 * g for a, b, p, q, g in ((180, 700, 5, 0, 1), (400, 1800, 4, 2, .55), (900, 3600, 6.67, 4, .22))); b = np.stack([wv, np.roll(wv, 900)], 1) * .5
def gull(f0, d=.42): t = T(d); k = t / d; w = f0 * (1 + .32 * np.sin(np.pi * np.minimum(1, k * 1.5)) - .28 * k); y = np.sin(2 * np.pi * np.cumsum(w) / SR + 1.1 * np.sin(2 * np.pi * np.cumsum(w) / SR)); return env(y * np.sin(np.pi * k) ** .6, 200, 600)
for a, p, g in ((2.2, -.5, .05), (11.4, .6, .06), (15.6, -.2, .035)): [put(b, gull(1150 - i * 45, .40 - i * .03), a + i * .46, g * (1 - i * .16), p) for i in range(4 if g > .04 else 3)]
loop('harbour', room(b, 1.6, .2), 20.0, .6, '64k')
# --- müzik: 6/8 denizci havası, Re majör, 16 ölçü, iki kez (ikincide akordeon ezgiye katılır). Ezgi özgündür.
e8 = 60 / 104 / 3 * 1.0; bar = 6 * e8; prog = 'D D G A D Bm Em A D F#m G D G A A D'.split()
CH = dict(D=(38, 57, 62, 66), G=(43, 59, 62, 67), A=(45, 57, 61, 64), Bm=(47, 59, 62, 66), Em=(40, 59, 64, 67), **{'F#m': (42, 57, 61, 66)})
MEL = ['74 - 78 81 - 78', '76 - 74 69 - -', '71 - 74 79 - 78', '76 - - 73 - 69', '74 - 78 81 - 86', '83 - 81 78 - -', '79 78 76 74 - 76', '73 - - 69 - 73', '86 - 85 86 - 81', '78 - 81 78 73 -', '79 - 81 83 - 79', '78 - 76 74 - -', '71 74 79 78 - 76', '73 76 81 79 - 76', '78 - 76 73 - 76', '74 - - - - -']
def bass(n, d=.55): t = T(d); return env((np.sin(2 * np.pi * midi(n) * t) + .4 * np.sin(4 * np.pi * midi(n) * t)) * np.exp(-t * 5.5), 90)
def shaker(v): t = T(.09); return env(bp(noise(.09), 4000, 11000) * np.exp(-t * 55) * v, 20, 200)
N = len(prog); L = 2 * N * bar; b = np.zeros((int((2 * L + 3) * SR), 2))
for rep in range(4):
    for i, c in enumerate(prog):
        t0 = (rep * N + i) * bar; r, *up = CH[c]; put(b, bass(r), t0, .5); put(b, bass(r + 7 if c not in ('A',) else r - 5), t0 + 3 * e8, .4)
        for k in (2, 5): [put(b, reed(midi(n), e8 * .8, .5), t0 + k * e8, .16, -.3 + j * .15) for j, n in enumerate(up)]
        for k in range(6): put(b, shaker(.07 if k % 3 == 0 else .035), t0 + k * e8, 1, .3)
        m = MEL[i].split()
        for k, n in enumerate(m):
            if n == '-': continue
            ln = 1
            while k + ln < 6 and m[k + ln] == '-': ln += 1
            put(b, marimba(midi(int(n)), 1.0), t0 + k * e8, .4, .18)
            if rep % 2: put(b, reed(midi(int(n)), max(.12, ln * e8 * .92), .55), t0 + k * e8, .17, -.12)
y = room(b, 1.2, .18, 4); save('music', np.concatenate([y[int((L - .5) * SR):int(L * SR)], y[int(L * SR):int((2 * L + .6) * SR)]]), .8, '96k'); LOOP['music'] = [.5, round(.5 + L, 5)]
json.dump(LOOP, open(out + '/loops.json', 'w')); print(LOOP)
