"""Animal Champions: sporcu hayvanlar. Bütün modeller özgün ve koddandır.
python animals.py CIKTI [genişlik örnek ad,ad]   ad: lion-idle, lion-joy, lion-sad, lion-run-0..5"""
import sys, os, math, random
H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [os.path.join(H_, '..', 'words'), os.path.join(H_, '..', 'freeze')]
from wk import *
from folk import limb, eyes, mouth, INK
N = 6
FRAME = {'elephant': 4.1, 'giraffe': 4.6, 'lion': 2.9, 'kangaroo': 3.4, 'rabbit': 2.45, 'penguin': 1.95, 'turtle': 2.2, 'frog': 1.6}   # karenin bir kenarı (birim)
def nz(a, b, s=2.2, r=.8): return noise_mix(M(a, r), lin(a), lin(b), s, 4, .3, .7)
def legs(P, r, m, foot, h, act, t, amp, lift, l1, l2, fs=1.25, toes=None):
    """P: dört bacağın (x, y) yeri; çapraz bacaklar birlikte gider."""
    for i, (x, y) in enumerate(P):
        a = 2 * pi * (t + (0 if i in (0, 3) else .5)); fy, fz = y, 0
        if act == 'run': fy, fz = y - amp * math.sin(a), lift * max(0, math.cos(a))
        if act == 'joy' and i < 2: fy, fz = y - amp * 1.1, h * .62 + (.1 if i else 0)
        q = -1 if x < 0 else 1; limb((x, y, h), (x + .02 * q, fy, fz + r * .8), l1, l2, (0, -1 if i < 2 else 1, 0), r, m); ball((x + .02 * q, fy - r * .25, fz + r * .62), r * fs, foot, (1, 1.18, .62), seg=24)
        if toes: [ball((x + .02 * q + k * r * .55, fy - r * 1.35, fz + r * .4), r * .27, toes, (1, .6, 1), seg=12) for k in (-1, 0, 1)]
def face(act): return {'idle': ('open', 'smile'), 'run': ('open', 'open'), 'joy': ('shut', 'big'), 'sad': ('down', 'flat')}[act]
def tail(P, r0, r1, m, tuft=None):
    P = [Vector(p) for p in P]; n = 20
    for i in range(n + 1): u = i / n; q = (1 - u) ** 3 * P[0] + 3 * u * (1 - u) ** 2 * P[1] + 3 * u * u * (1 - u) * P[2] + u ** 3 * P[3]; ball(tuple(q), r0 + (r1 - r0) * u, m, seg=16)
    if tuft: ball(tuple(P[3]), r1 * 3.2, tuft, (1, 1, 1.3), seg=20)
def cheeks(z, y, dx, s=1): [ball((q * dx, y, z), .08 * s, M('#FF9AA5', .8), (1, .45, .7), seg=16) for q in (-1, 1)]
def band(z, r, c, y=0, sy=1.): torus((0, y, z), r, .045, M(c, .7)).scale = (1, sy, 1)
def elephant(act, t):
    g, d, pk = nz('#8FA3BF', '#B3C3D8'), M('#7488A6', .8), M('#F2A9B8', .8); e, mo = face(act); b = .05 * math.sin(4 * pi * t) if act == 'run' else 0; up = 14 if act == 'joy' else 0
    legs([(-.42, -.5), (.42, -.5), (-.42, .55), (.42, .55)], .24, g, g, .85, act, t, .3, .22, .4, .4, 1.12, M('#F5EFE2', .5))
    with G(0, .5, .85, 0, 1, rx=-up):
        with G(0, -.5, -.85, 0, 1):
            ball((0, .05, 1.3 + b), .85, g, (.93, 1.12, .9), seg=56); tail([(0, .95, 1.4 + b), (0, 1.15, 1.3), (.05, 1.2, 1.0), (.08, 1.12, .8)], .06, .035, g, d); band(1.32 + b, .8, '#E5484D', -.42, .3) if 0 else None
            with G(0, -.85, 1.72 + b, 0, 1, rx=-6 if act == 'sad' else 0):
                ball((0, 0, .1), .62, g, (1, .92, .96), seg=56); f = 8 * math.sin(4 * pi * t) if act == 'run' else 0
                for q in (-1, 1):
                    with G(q * .55, .1, .2, q * (26 + f), 1): ball((q * .36, 0, -.02), .52, g, (.88, .16, 1.05), seg=40); ball((q * .37, -.06, -.04), .4, pk, (.88, .12, 1.02), seg=36)
                    limb((q * .2, -.48, -.22), (q * .3, -.86, -.26), .22, .22, (0, 0, -1), .06, M('#FFF8E8', .35))
                T_ = {'idle': [(0, -.5, 0), (0, -.95, -.05), (0, -.92, -.75), (.05, -1.12, -.78)], 'run': [(0, -.5, 0), (0, -1.0, .0), (0, -1.1, -.5), (0, -1.35, -.45)], 'joy': [(0, -.5, 0), (0, -1.05, -.1), (0, -1.15, .5), (.1, -.95, .8)], 'sad': [(0, -.5, 0), (0, -.85, -.1), (0, -.8, -.75), (0, -.8, -1.05)]}[act]
                tail(T_, .2, .1, g); eyes(.2, -.5, .25, e, 1.15); cheeks(-.06, -.52, .42)
def giraffe(act, t):
    y, s, h = nz('#F6C453', '#FFDB85'), M('#C27A34', .8), M('#7A4A2A', .6); e, mo = face(act); b = .05 * math.sin(4 * pi * t) if act == 'run' else 0; up = 10 if act == 'joy' else 0
    legs([(-.27, -.42), (.27, -.42), (-.27, .45), (.27, .45)], .115, y, h, 1.3, act, t, .42, .28, .66, .62, 1.35)
    with G(0, .45, 1.3, 0, 1, rx=-up):
        with G(0, -.45, -1.3, 0, 1):
            ball((0, .02, 1.55 + b), .56, y, (.82, 1.28, .84), seg=52); tail([(0, .7, 1.7 + b), (0, .95, 1.6), (0, .95, 1.3), (.05, .9, 1.15)], .045, .03, y, h)
            nk = Vector((0, -.95 - (.12 if act == 'run' else 0) + (.0 if act != 'sad' else -.35), 3.05 + b - (.35 if act == 'sad' else 0))); a = Vector((0, -.45, 1.7 + b)); line([tuple(a), tuple(a.lerp(nk, .5) + Vector((0, .05, 0))), tuple(nk)], .2, y)
            random.seed(4)
            for i in range(26):
                u, v = random.uniform(-.62, .62), random.uniform(-.8, .8); x_ = math.sin(u) * .46; ball((x_ * 1.0, .02 + v * .62, 1.55 + b + math.cos(u) * .47 * math.sqrt(max(.1, 1 - (v * .86) ** 2))), random.uniform(.08, .12), s, (1, 1, .32), seg=14)
            for q in (-1, 1):
                for i in range(4): c = a.lerp(nk, .18 + .2 * i); ball((q * .17, c.y + .03 * (-1) ** i, c.z), .085, s, (.55, 1, 1.1), seg=16); ball((q * .42, -.35 + .3 * i, 1.45 + b + .12 * (-1) ** i), .13, s, (.4, 1, 1), seg=16)
            for i in range(7): c = a.lerp(nk, .1 + .14 * i); ball((0, c.y + .2, c.z + .04), .09, h, (.5, .8, 1.2), seg=14)
            with G(0, nk.y, nk.z, 0, 1, rx=10 if act == 'sad' else 0):
                ball((0, -.02, .22), .37, y, (.95, 1, .95), seg=48); ball((0, -.36, .08), .27, M('#FFE9BE', .8), (1.05, 1.1, .82), seg=40); [ball((q * .1, -.63, .15), .03, h, seg=10) for q in (-1, 1)]
                for q in (-1, 1): line([(q * .13, .02, .5), (q * .14, .03, .66), (q * .15, .03, .78)], .045, y); ball((q * .15, .03, .82), .075, h, seg=18); ball((q * .43, .04, .32), .17, y, (1.1, .4, .6), seg=24)
                eyes(.34, -.29, .185, e, .95); mouth(-.03, -.625, mo, .85); cheeks(.12, -.38, .28, .8)
def lion(act, t):
    f, mn_, cr = nz('#F2B04A', '#FFCB74'), nz('#B5562A', '#D9783B', 4), M('#FFE8C4', .8); e, mo = face(act); b = .05 * math.sin(4 * pi * t) if act == 'run' else 0; up = 16 if act == 'joy' else 0
    legs([(-.27, -.42), (.27, -.42), (-.27, .45), (.27, .45)], .14, f, f, .66, act, t, .42, .22, .36, .34, 1.3)
    with G(0, .45, .66, 0, 1, rx=-up):
        with G(0, -.45, -.66, 0, 1):
            ball((0, .05, .88 + b), .5, f, (.86, 1.25, .84), seg=48); s = math.sin(2 * pi * t); tail([(0, .62, .95 + b), (0, 1.0, .9), (.1 * s, 1.1, 1.3), (.2 * s + .1, .95, 1.55)], .06, .045, f, mn_)
            with G(0, -.6, 1.3 + b - (.12 if act == 'sad' else 0), 0, 1):
                for i, a in enumerate(np.linspace(0, 2 * pi, 13, endpoint=False)): ball((math.sin(a) * .47, .1, math.cos(a) * .45 + .04), .21, mn_, (1, .8, 1), seg=24)
                ball((0, .12, .04), .5, mn_, (1, .7, 1), seg=36); ball((0, -.08, .02), .43, f, (1.02, .92, .94), seg=48); [(ball((q * .36, -.02, .4), .14, f, (1, .6, 1), seg=24), ball((q * .36, -.09, .4), .08, M('#FFB3A7', .8), (1, .4, 1), seg=16)) for q in (-1, 1)]
                [ball((q * .11, -.42, -.13), .15, cr, (1, .7, .8), seg=28) for q in (-1, 1)]; ball((0, -.52, -.03), .075, M('#7A3B2A', .4), (1.25, .7, .8), seg=20); eyes(.13, -.42, .17, e, .95); mouth(-.235, -.5, mo, .85); cheeks(-.08, -.42, .31, .8)
def kangaroo(act, t):
    f, cr, d = nz('#C98A56', '#E0A974'), M('#F8E2C4', .8), M('#8C5A38', .7); e, mo = face(act); a = 2 * pi * t; h = .5 * max(0, math.sin(a)) if act == 'run' else .25 if act == 'joy' else 0; k = max(0, math.sin(a)) if act == 'run' else 0; ln = -14 if act == 'run' else 0
    for q in (-1, 1): limb((q * .3, .12, .74 + h), (q * .34, .05 + .42 * k, .1 + h * .82), .42, .4, (0, -1, .2), .17, f); ball((q * .34, -.16 + .5 * k, .08 + h * .8), .13, d, (.8, 2.3, .55), seg=28)
    tail([(0, .35, .7 + h), (0, .95, .45 + h * .8), (0, 1.15, .12 + h * .9), (0, 1.45, .2 + h * 1.1)], .19, .06, f)
    with G(0, .1, .7 + h, 0, 1, rx=-ln):
        ball((0, 0, .08), .43, f, (.95, .95, 1.1), seg=44); ball((0, -.04, .5), .33, f, (.92, .85, 1.2), seg=40); ball((0, -.16, .14), .32, cr, (.9, .92, 1.15), seg=36); line([(math.sin(v) * .25, -.44 + .06 * abs(math.sin(v)), .22 - .06 * math.cos(v)) for v in np.linspace(-1.2, 1.2, 9)], .025, d)
        for q in (-1, 1): hz = 1.25 if act == 'joy' else .42 if act != 'sad' else .3; limb((q * .27, -.1, .68), (q * (.55 if act == 'joy' else .3), -.42, hz), .26, .25, (q, 0, -.4), .075, f); ball((q * (.55 if act == 'joy' else .3), -.42, hz), .09, d, seg=20)
        with G(0, -.14, 1.12 - (.08 if act == 'sad' else 0), 0, 1, rx=ln * -.0):
            ball((0, 0, .05), .33, f, (.95, 1, .95), seg=44); ball((0, -.28, -.06), .2, cr, (1, 1.15, .8), seg=32); ball((0, -.49, .0), .065, INK_ := M(INK, .3), (1.2, .8, .85), seg=18); eyes(.13, -.26, .165, e, .85); mouth(-.13, -.46, mo, .7); cheeks(-.06, -.3, .25, .7)
            for q in (-1, 1): 
                with G(q * .17, .04, .28, 0, 1, ry=q * (16 if act != 'sad' else 55)): ball((0, 0, .26), .14, f, (.85, .5, 2.1), seg=28); ball((0, -.045, .27), .09, M('#FFB9A8', .8), (.8, .4, 2.3), seg=20)
def rabbit(act, t):
    f, cr = nz('#F4F1EE', '#FFFFFF'), M('#FFB9C6', .8); e, mo = face(act); a = 2 * pi * t; h = .42 * max(0, math.sin(a)) if act == 'run' else .18 if act == 'joy' else 0; k = max(0, math.sin(a)) if act == 'run' else 0
    ball((0, .06, .42 + h), .38, f, (.95, 1.0, 1.0), seg=44); ball((0, .42, .42 + h), .13, f, seg=20)
    for q in (-1, 1):
        ball((q * .24, -.14 + .5 * k, .1 + h * .85), .13, f, (.85, 1.9, .65), seg=26); ball((q * .27, .12, .3 + h), .2, f, (.7, 1.1, 1.05), seg=26); hz = .98 if act == 'joy' else .4; limb((q * .22, -.16, .58 + h), (q * (.45 if act == 'joy' else .18), -.42 - .1 * k, hz + h), .2, .2, (q, 0, -.4), .075, f); ball((q * (.45 if act == 'joy' else .18), -.42 - .1 * k, hz + h), .09, f, seg=18)
    with G(0, -.1, .86 + h - (.05 if act == 'sad' else 0), 0, 1):
        ball((0, 0, .08), .36, f, (1.03, .95, .95), seg=48); [ball((q * .08, -.32, -.03), .1, f, (1, .7, .8), seg=20) for q in (-1, 1)]; ball((0, -.39, .035), .045, cr, (1.3, .7, .9), seg=16); box((0, -.36, -.15), (.09, .03, .1), M('#FFFFFF', .3), b=.012); eyes(.15, -.3, .155, e, .92); mouth(-.09, -.38, mo if mo != 'flat' else 'flat', .6); cheeks(-.0, -.32, .26, .8)
        for q in (-1, 1):
            with G(q * .15, .02, .34, 0, 1, ry=q * (9 if act != 'sad' else 70), rx=22 * k): ball((0, 0, .3), .12, f, (.85, .5, 2.7), seg=28); ball((0, -.045, .3), .075, cr, (.8, .4, 3.1), seg=20)
def penguin(act, t):
    d, w, o = nz('#2F3E66', '#46588A'), M('#FFFFFF', .85), M('#FF9F2E', .6); e, mo = face(act); a = 2 * pi * t; s = math.sin(a) if act == 'run' else 0; hz = .14 if act == 'joy' else 0
    [ball((q * .2, -.12 - .1 * q * s, .07 + hz * .6 + .12 * max(0, q * math.cos(a) if act == 'run' else 0)), .13, o, (1.05, 1.5, .5), seg=26) for q in (-1, 1)]
    with G(0, 0, .06 + hz, 0, 1, ry=11 * s):
        ball((0, 0, .58), .47, d, (.95, .88, 1.15), seg=52); ball((0, -.1, .52), .42, w, (.86, .84, 1.08), seg=44); ball((0, .42, .2), .12, d, (1, 1.2, .6), seg=20)
        for q in (-1, 1):
            with G(q * .4, 0, .82, 0, 1, ry=q * -(112 if act == 'joy' else 38 + 12 * s if act == 'run' else 18)): ball((q * .04, 0, -.27), .12, d, (.55, 1.2, 2.5), seg=28)
        with G(0, 0, 1.12 - (.04 if act == 'sad' else 0), 0, 1): ball((0, 0, .04), .36, d, (1, .95, .92), seg=48); [ball((q * .14, -.13, .03), .22, w, (.95, .95, 1.05), seg=32) for q in (-1, 1)]; eyes(.1, -.33, .145, e, .85); lathe([(.1, 0), (.07, .09), (0, .2)], o, (0, -.31, -.07), 20).rotation_euler = (math.radians(98), 0, 0); cheeks(-.07, -.32, .22, .75); ball((0, -.36, -.135), .06, M('#C9543F', .6), (1.1, .6, .6), seg=14) if act in ('joy', 'run') else None
def turtle(act, t):
    g, sh, sd, cr = nz('#7CC36B', '#9EDB85'), nz('#9A6A3C', '#BD8A52', 3), M('#6F4A28', .7), M('#F3E3AE', .8); e, mo = face(act); s = .02 * math.sin(4 * pi * t) if act == 'run' else 0; up = 16 if act == 'joy' else 0
    legs([(-.36, -.34), (.36, -.34), (-.36, .36), (.36, .36)], .12, g, g, .3, act, t, .16, .1, .17, .16, 1.25)
    with G(0, .36, .3, 0, 1, rx=-up):
        with G(0, -.36, -.3, 0, 1):
            ball((0, .04, .3 + s), .5, cr, (1.02, 1.12, .42), seg=44); lathe([(0, .58), (.2, .55), (.38, .43), (.5, .24), (.54, .08), (.5, .02), (0, .02)], sh, (0, .04, .32 + s), 48).scale = (1.02, 1.12, 1); torus((0, .04, .37 + s), .53, .05, sd).scale = (1.02, 1.12, 1)
            for x, y, r in ((0, 0, .17), *[(math.cos(a) * .3, math.sin(a) * .33, .125) for a in np.linspace(.5, 2 * pi + .5, 6, endpoint=False)]): z = .27 + s + .575 * math.sqrt(max(0, 1 - (x * x + y * y) / .3)); ball((x, .04 + y, z), r, M('#7FA84C', .7), (1, 1, .28), seg=22)
            ball((0, .64, .26 + s), .07, g, (.8, 1.7, .7), seg=16)
            with G(0, -.66, .62 + s - (.16 if act == 'sad' else 0), 0, 1): line([(0, .3, -.3), (0, .16, -.18), (0, .03, -.02)], .14, g); ball((0, -.04, .14), .3, g, (1, .98, .95), seg=44); eyes(.23, -.28, .14, e, .88); mouth(.02, -.325, mo, .85); cheeks(.08, -.3, .22, .75)
def frog(act, t):
    g, cr, d = nz('#5CBF4A', '#86DB66'), M('#F3F3B4', .8), M('#3E9A38', .7); e, mo = face(act); a = 2 * pi * t; h = .42 * max(0, math.sin(a)) if act == 'run' else .15 if act == 'joy' else 0; k = max(0, math.sin(a)) if act == 'run' else 0
    ball((0, .05, .3 + h), .33, g, (1.05, 1.08, .88), seg=44); ball((0, -.1, .25 + h), .27, cr, (1, .9, .85), seg=36)
    for q in (-1, 1):
        ball((q * .3, .12 + .1 * k, .17 + h), .17, g, (.8, 1.25, .85), seg=26); ft = (q * .36, -.08 + .62 * k, .05 + h * .72); ball(ft, .09, d, (1.1, 2.0, .5), seg=22); k > .1 and limb((q * .3, .2, .17 + h), ft, .26, .24, (q, 0, .3), .06, g); hz = .75 if act == 'joy' else .06 + h; limb((q * .2, -.18, .28 + h), (q * (.45 if act == 'joy' else .2), -.32 - .12 * k, hz), .17, .16, (q, 0, 0), .05, g); ball((q * (.45 if act == 'joy' else .2), -.35 - .12 * k, hz), .075, d, (1.2, 1.2, .6), seg=16)
    with G(0, -.08, .56 + h - (.04 if act == 'sad' else 0), 0, 1):
        ball((0, 0, .02), .32, g, (1.15, .95, .78), seg=48); ball((0, -.05, -.06), .28, cr, (1.12, .92, .6), seg=36)
        for q in (-1, 1): ball((q * .19, -.06, .24), .15, g, seg=28)
        eyes(.26, -.17, .19, e, .9); mouth(-.05, -.315, mo, 1.25); cheeks(-.0, -.27, .27, .7)
        [ball((q * .04, -.31, .08), .014, d, seg=8) for q in (-1, 1)]
WHO = ('elephant', 'giraffe', 'lion', 'kangaroo', 'rabbit', 'penguin', 'turtle', 'frog')
def names(): return [f'{w}-{a}' for w in WHO for a in ('idle', 'joy', 'sad', *[f'run-{i}' for i in range(N)])]
if __name__ == '__main__':
    out = sys.argv[1]; w = int(sys.argv[2]) if len(sys.argv) > 2 else 440; n = int(sys.argv[3]) if len(sys.argv) > 3 else 20; only = sys.argv[4].split(',') if len(sys.argv) > 4 else names(); os.makedirs(out, exist_ok=True)
    for name in only:
        if os.path.exists(f'{out}/{name}.png'): continue
        s = start(64, n); s.render.film_transparent = True; s.render.resolution_x = s.render.resolution_y = w; random.seed(3); who, act, *i = name.split('-'); F = FRAME[who]
        with G(0, 0, 0, 72 if act == 'run' else 24, 1): globals()[who](act, int(i[0]) / N if i else 0)
        kit.camera((0, -30, 5.0 + F / 2), (0, 0, F / 2 - .05 * F), F); area((0, 8, 6), (0, 0, 1), 700, 4, (.75, .88, 1))
        s.render.filepath = os.path.abspath(f'{out}/{name}.png'); bpy.ops.render.render(write_still=True)
