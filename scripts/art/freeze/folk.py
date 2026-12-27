"""Freeze!: canlanan heykeller ve bekçi. Bütün modeller özgün ve koddandır.
python folk.py CIKTI [genişlik örnek ad,ad]   ad: knight-dancing-0 ... ; knight-stone, knight-caught ; guard-walk-0"""
import sys, os, math, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'words'))
from wk import *
import free_time as ft
ACTIONS = ('dancing', 'reading', 'eating', 'sleeping', 'jumping', 'singing', 'painting', 'cooking'); WHO = ('knight', 'queen', 'mummy', 'dinosaur', 'pirate', 'robot'); N = 6
INK = '#2B2038'
def limb(a, b, l1, l2, bend, r, m, m2=None, joint=None):
    """İki kemikli kol ya da bacak: a'dan b'ye, dirsek bend yönünde."""
    a, b = Vector(a), Vector(b); d = b - a; L = min(d.length, (l1 + l2) * .995); d = d.normalized(); b = a + d * L; x = (l1 * l1 - l2 * l2 + L * L) / (2 * L); h = math.sqrt(max(0, l1 * l1 - x * x)); n = Vector(bend); n = (n - d * n.dot(d)); n = n.normalized() if n.length > 1e-4 else Vector((0, 0, 1)); e = a + d * x + n * h
    P = [a, a.lerp(e, .5), e, e.lerp(b, .5), b]; line([tuple(p) for p in P[:3]], r, m); line([tuple(p) for p in P[2:]], r * .94, m2 or m); ball(tuple(e), r * (1.22 if joint else 1.0), joint or m, seg=20); ball(tuple(a), r * 1.04, m, seg=20); return b
WEAR = {}
def eyes(z, y, dx, mode, s=1., lid=INK):
    WEAR.get('gog') and ft.goggles(z, y, dx)
    for q in (-1, 1):
        x = q * dx
        if mode == 'shut': line([(x + math.cos(t) * .1 * s, y - .055 + .02 * abs(math.cos(t)), z - math.sin(t) * .055 * s) for t in np.linspace(.1, pi - .1, 9)], .024 * s, M(lid, .4)); continue
        big = 1.25 if mode == 'wide' else 1; ball((x, y, z), .135 * s * big, M('#FFFFFF', .12, 0, False, .05, .8), (1, .42, 1.15), seg=36)
        dz = -.045 * s if mode == 'down' else 0; ball((x * .94, y - .046 * s * big, z + dz), (.072 if mode != 'wide' else .06) * s, M(INK, .1, 0, False, 0, 1), (1, .4, 1.12), seg=28); ball((x * .94 - .026 * s, y - .073 * s * big, z + dz + .032 * s), .021 * s, M('#FFFFFF', .2, 0, False, 1), (1, .4, 1), seg=12)
def mouth(z, y, mode, s=1.):
    d = M('#5A1F33', .6)
    if mode in ('open', 'big', 'o'):
        k = {'open': (.09, .06), 'big': (.11, .12), 'o': (.075, .1)}[mode]; ball((0, y, z), 1, d, (k[0] * s, .035, k[1] * s), seg=28)
        if mode != 'o': ball((0, y - .02, z - k[1] * .5 * s), 1, M('#FF7F8F', .5), (k[0] * .62 * s, .025, k[1] * .4 * s), seg=20)
    elif mode == 'flat': line([(-.05 * s, y - .01, z), (0, y - .015, z), (.05 * s, y - .01, z)], .018 * s, d)
    else: line([(math.sin(t) * .12 * s, y - .012 + .02 * abs(math.sin(t)), z + .07 * s - math.cos(t) * .085 * s) for t in np.linspace(-1.1, 1.1, 11)], .02 * s, d)
SKIN = '#F0B98D'
def gold(): return M('#F2B93B', .22, .9)
def book(p, tilt, col='#C8413B', open_=1):
    with G(p[0], p[1], p[2], 0, 1, rx=tilt):
        for q in (-1, 1):
            with G(0, 0, 0, 0, 1, ry=q * 14): box((q * .25, 0, 0), (.5, .05, .62), M(col, .6), b=.02); box((q * .235, .04, 0), (.45, .06, .56), M('#FFF8E8', .9), b=.015)
        ball((0, -.045, .0), .09, gold(), (1, .3, 1), seg=20)
def cake(p, bite):
    with G(*p, 0, 1): cyl((0, 0, .0), .16, .16, M('#B9713F', .8), b=.03); ball((0, 0, .1), .19, M('#FF9CC0', .5), (1, 1, .62 if not bite else .45), seg=28); ball((.02, -.02, .22 if not bite else .17), .06, M('#E0333B', .25), seg=16)
def mic(p, d):
    a = Vector(p); b = a + Vector(d); line([tuple(a), tuple(a.lerp(b, .5)), tuple(b)], .042, M('#39324F', .4)); ball(tuple(b), .1, M('#C9CEDA', .3, .8), seg=24)
def brush(p):
    line([(p[0] + .1, p[1] - .02, p[2] - .16), (p[0], p[1] - .05, p[2]), (p[0] - .1, p[1] - .08, p[2] + .2)], .026, M('#C98B4A', .5)); ball((p[0] - .125, p[1] - .09, p[2] + .25), .05, M('#FF5D73', .5), (1, 1, 1.6), seg=16)
def palette(p):
    ball(p, .27, M('#D9A566', .6), (1.15, .22, .85), seg=36); [ball((p[0] + math.cos(a) * .17, p[1] - .06, p[2] + math.sin(a) * .13), .05, M(c, .4), (1, .5, 1), seg=14) for a, c in ((.3, '#E5484D'), (1.4, '#F7C933'), (2.5, '#4FA845'), (3.7, '#3D8BFF'))]
def easel(q):
    """Heykelin yanında küçük tuval; yüzü örtmez."""
    w = M('#A5673A', .7); [line([(.82 + a, .1, .0), (.86 + a * .6, .02, .8), (.9, -.02, 1.75)], .035, w) for a in (-.3, .3)]; box((.9, -.1, 1.2), (.66, .06, .8), M('#FFFFFF', .9), b=.015); box((.9, -.16, .79), (.72, .14, .05), w, b=.01)
    cyl((.9, -.14, 1.32), .13, .02, M('#F7C933', .7), (90, 0, 0), b=.004); prism([(-.3, -.36), (.3, -.36), (.3, -.1), (.08, .0), (-.12, -.14), (-.3, -.04)], .02, M('#4FA845', .8), loc=(.9, -.14, 1.2), b=.003)
def pan(p, k, t):
    d = M('#3A3F52', .35, .6); lathe([(0, 0), (.27, 0), (.33, .09), (.3, .09), (.25, .035), (0, .035)], d, p, 36); line([(p[0] - .3, p[1] + .02, p[2] + .06), (p[0] - .4, p[1] + .02, p[2] + .05), (p[0] - .54, p[1] + .04, p[2] + .02)], .042, M('#7A4A2A', .6))
    with G(p[0], p[1], p[2] + .1 + .85 * k, 0, 1, rx=math.degrees(2 * pi * t) if k > 0 else 0): cyl((0, 0, 0), .23, .06, M('#E8A94F', .7), b=.025); ball((0, 0, .04), .06, M('#FFE27A', .4), (1.3, 1.3, .5), seg=14)
def note(x, z, c):
    m = M(c, .3, 0, False, .35); ball((x, -.3, z), .075, m, (1.25, .7, .9), seg=18); line([(x + .075, -.3, z), (x + .075, -.3, z + .16), (x + .075, -.3, z + .3)], .02, m); line([(x + .075, -.3, z + .3), (x + .13, -.3, z + .27), (x + .17, -.3, z + .2)], .024, m)
def letter(x, z, s, c):
    m = M(c, .3, 0, False, .5); line([(x - s, -.3, z + s), (x, -.3, z + s), (x + s, -.3, z + s)], s * .2, m); line([(x + s, -.3, z + s), (x, -.3, z), (x - s, -.3, z - s)], s * .2, m); line([(x - s, -.3, z - s), (x, -.3, z - s), (x + s, -.3, z - s)], s * .2, m)
def pose(act, t):
    """Duruş: eller (L ekranda solda), ayaklar, gövde yüksekliği, eğimler, göz, ağız, araç."""
    a = 2 * pi * t; s, c = math.sin(a), math.cos(a); p = dict(hl=(-.78, -.1, .78), hr=(.78, -.1, .78), fl=(-.25, 0, .1), fr=(.25, 0, .1), z=0, tilt=0, head=0, turn=0, eye='open', mouth='smile', extra=None, bend=(0, 0, -1))
    if act == 'dancing': p.update(hl=(-.8, -.2, 1.45 + .55 * s), hr=(.8, -.2, 1.45 - .55 * s), tilt=9 * s, head=-13 * s, z=.05 * abs(c), fl=(-.32, -.05, .1 + .24 * max(0, s)), fr=(.32, -.05, .1 + .24 * max(0, -s)), mouth='big', turn=9 * s)
    elif act == 'reading': p.update(hl=(-.36, -.72, 1.08), hr=(.36, -.72, 1.08), eye='down', head=5 * s, mouth='smile', extra=lambda: book((0, -.74, 1.17), -24), z=.012 * s)
    elif act == 'eating': k = .5 + .5 * c; q = (.16 + .2 * (1 - k), -.78, 1.2 + .3 * k); p.update(hl=(-.42, -.6, 1.02), hr=q, mouth='big' if k > .4 else 'flat', head=4 * s, extra=lambda: (cake((q[0] - .02, q[1] - .06, q[2] + .13), k < .4), cyl((-.42, -.72, 1.06), .3, .035, M('#F7F3FF', .25), b=.01), ball((-.42, -.74, 1.12), .1, M('#B9713F', .8), (1.6, 1, .5), seg=16)))
    elif act == 'sleeping': p.update(hl=(-.42, -.5, .92), hr=(.42, -.5, .92), eye='shut', mouth='o' if s > .2 else 'flat', head=17 + 3 * s, tilt=5 + 1.5 * s, z=.018 * s, extra=lambda: [letter(.66 + .2 * i + .04 * s, 2.28 + .28 * i + .08 * ((t * 2 + i * .3) % 1), .075 + .035 * i, '#9FE3FF') for i in range(3)])
    elif act == 'jumping': h = max(0, s); p.update(z=.62 * h - .1 * max(0, -s), hl=(-.86, -.1, 1.25 + .6 * h), hr=(.86, -.1, 1.25 + .6 * h), fl=(-.3 - .12 * h, -.1, .1 + .5 * h), fr=(.3 + .12 * h, -.1, .1 + .5 * h), mouth='big' if h > .3 else 'smile')
    elif act == 'singing': p.update(hr=(.26, -.72, 1.32), hl=(-.86, -.25, 1.5 + .16 * s), mouth='big' if s > -.3 else 'open', head=9 * s, tilt=3 * s, extra=lambda: (mic((.26, -.78, 1.36), (-.1, -.03, .2)), note(-.95 + .06 * c, 2.2 + .1 * s, '#FFD35A'), note(.92 - .06 * c, 2.35 - .1 * s, '#FF9EC2')))
    elif act == 'painting': q = (.42 + .2 * c, -.72, 1.34 + .2 * s); p.update(hl=(-.46, -.6, 1.0), hr=q, head=-4 + 5 * c, mouth='smile', extra=lambda: (easel(q), palette((-.5, -.74, 1.04)), brush(q)))
    elif act == 'cooking': k = max(0, s); p.update(hl=(-.7, -.3, .98), hr=(.52, -.5, .98 + .07 * k), head=7 * k, mouth='big' if k > .5 else 'smile', eye='open', extra=lambda: pan((.98, -.56, 1.0 + .07 * k), k, t))
    elif act == 'walk': p.update(fl=(-.2, -.42 * s, .1 + .16 * max(0, c)), fr=(.2, .42 * s, .1 + .16 * max(0, -c)), hl=(-.62, .3 * s, .86), hr=(.62, -.5, 1.05), z=.03 * abs(c))
    elif any(act in h for h in ft.HALLS.values()): p.update(ft.pose(act, t))
    elif act == 'caught': p.update(hl=(-.72, -.3, 1.85), hr=(.72, -.3, 1.85), eye='wide', mouth='o', fl=(-.32, 0, .1), fr=(.32, 0, .1))
    return p
def figure(who, act, t=0.):
    p = pose(act, t); z = p['z']; WEAR['gog'] = p.get('gog')
    with G(0, 0, 0, p['turn'], 1, ry=p['tilt']):
        sh = [(-.43, 0, 1.38 + z), (.43, 0, 1.38 + z)]; hp = [(-.2, 0, .74 + z), (.2, 0, .74 + z)]
        def limbs(arm, leg, hand, foot, r=.105, rl=.13, joint=None, hs=.135):
            for i, (h, f) in enumerate(((p['hl'], p['fl']), (p['hr'], p['fr']))):
                q = -1 if i == 0 else 1; h = Vector(h) + Vector((0, 0, z if act in ('dancing', 'reading', 'sleeping') else 0)); b = limb(sh[i], h, .44, .42, (q * .8, .3, -.6), r, arm, None, joint); ball(tuple(b), hs, hand, seg=24)
                f = Vector(f); limb(hp[i], (f.x, f.y, f.z + .06), .34, .36, (q * .25, -1, 0), rl, leg, None, joint); ball((f.x + q * .02, f.y - .08, f.z), .17, foot, (.86, 1.3, .62), seg=28)
        head = lambda: G(0, 0, 1.55 + z, 0, 1, ry=p['head'])
        if who == 'knight':
            st = noise_mix(M('#B9C4D6', .28, .75), lin('#8E9DB8'), lin('#DCE4F0'), 3, 3, .3, .7); dk = M('#5D6C8C', .35, .7); red = M('#D8443C', .7, sheen=.3) if False else M('#D8443C', .7)
            limbs(st, st, dk, dk, .115, .14, dk)
            lathe([(0, .62), (.34, .64), (.4, .8), (.43, 1.1), (.4, 1.36), (.24, 1.52), (0, 1.55)], st, (0, 0, z), 40); torus((0, 0, .8 + z), .405, .05, M('#7A4A2A', .6)); box((0, -.4, .8 + z), (.16, .06, .14), gold(), b=.02)
            prism([(-.24, .2), (.24, .2), (.24, -.08), (0, -.32), (-.24, -.08)], .05, red, loc=(0, -.415, 1.16 + z), b=.015); prism([(math.cos(a) * (.11 if i % 2 == 0 else .05), math.sin(a) * (.11 if i % 2 == 0 else .05)) for i, a in enumerate(np.linspace(pi / 2, 2.5 * pi, 10, endpoint=False))], .03, gold(), loc=(0, -.455, 1.16 + z), b=.006)
            for q in (-1, 1): ball((q * .46, 0, 1.41 + z), .2, st, (1, .95, .8), seg=28)
            with head():
                ball((0, 0, .42), .5, st, (1, .96, 1.02), seg=56); ball((0, -.16, .38), .4, M(SKIN, .6), (.98, .9, .86), seg=48); torus((0, -.33, .39), .36, .045, dk, (90, 0, 0)); [ball((q * .5, 0, .42), .1, gold(), (.5, 1, 1), seg=20) for q in (-1, 1)]
                eyes(.45, -.47, .15, p['eye'], .95); mouth(.22, -.505, p['mouth'], .95); ball((0, -.53, .345), .05, M('#E59A70', .6), seg=16)
                line([(0, -.1, .92), (0, .1, 1.18), (.02, .36, 1.2), (.04, .52, .98), (.05, .56, .78)], .13, red); ball((0, -.06, .94), .1, gold(), seg=20)
        elif who == 'queen':
            pur = M('#8E3FA8', .75); lite = M('#C27BDA', .7); skin = M(SKIN, .6); hair = M('#A8442B', .7)
            limbs(pur, M('#F6E9FF', .7), skin, M('#F2B93B', .4), .1, .1, None, .12)
            lathe([(0, .3), (.66, .3), (.68, .36), (.56, .7), (.36, 1.0), (.36, 1.2), (.34, 1.38), (.2, 1.5), (0, 1.53)], noise_mix(pur, lin('#7E349A'), lin('#A852C4'), 2, 3, .3, .7), (0, 0, z), 48); torus((0, 0, .36 + z), .66, .055, gold()); torus((0, 0, 1.0 + z), .365, .045, gold())
            for a in np.linspace(0, 2 * pi, 9, endpoint=False): ball((math.cos(a) * .6, math.sin(a) * .6, .62 + z), .055, gold(), seg=14)
            torus((0, 0, 1.47 + z), .24, .09, M('#FFFFFF', .9))
            with head():
                ball((0, .06, .42), .54, hair, (1, .96, 1.0), seg=48); [ball((q * .5, .02, .1), .2, hair, (.8, .8, 1.35), seg=28) for q in (-1, 1)]; ball((0, -.1, .38), .46, skin, (.98, .94, .95), seg=48); ball((0, -.28, .76), .3, hair, (1.35, .7, .42), seg=32)
                eyes(.4, -.5, .16, p['eye']); mouth(.17, -.515, p['mouth']); ball((0, -.55, .295), .045, M('#E59A70', .6), seg=16); [ball((q * .3, -.45, .22), .075, M('#FF8F8F', .8), (1, .4, .7), seg=16) for q in (-1, 1)]
                lathe([(.33, .84), (.35, .84), (.38, 1.02), (.35, 1.02)], gold(), seg=40)
                for i, a in enumerate(np.linspace(0, 2 * pi, 8, endpoint=False)): x, y = math.sin(a) * .365, -math.cos(a) * .365; lathe([(.09, 0), (.05, .12), (0, .22)], gold(), (x, y, 1.0), 16); ball((x, y, 1.23), .05, M('#FF4F6E' if i % 2 == 0 else '#4FC3F0', .15, 0, False, .15, 1), seg=16)
        elif who == 'mummy':
            wr = noise_mix(M('#EADFC0', .95), lin('#D8C79A'), lin('#F7F0DA'), 2.5, 4, .3, .7); sd = M('#C9B587', .95)
            limbs(wr, wr, wr, wr, .13, .15, None, .15)
            lathe([(0, .6), (.32, .62), (.4, .85), (.42, 1.1), (.4, 1.36), (.24, 1.52), (0, 1.55)], wr, (0, 0, z), 40)
            for k, h in enumerate((.76, .92, 1.08, 1.24, 1.38)): R = .425 if .8 < h < 1.3 else .4; line([(math.cos(a) * R, math.sin(a) * R, h + z + .05 * math.sin(a + k * 1.7)) for a in np.linspace(0, 2 * pi, 25)], .02, sd)
            line([(.3, .2, 1.3 + z), (.62, .3, 1.1 + z), (.7, .28, .8 + z + .1 * math.sin(6 * t)), (.86, .3, .62 + z)], .05, wr)
            with head():
                ball((0, 0, .42), .5, wr, (1, .96, 1.02), seg=56); ball((0, -.2, .43), .345, M('#5B4A78', .8), (1.12, .86, .52), seg=40); eyes(.43, -.475, .155, p['eye'], 1.05, '#F7F0DA'); mouth(.12, -.475, p['mouth'], .95)
                for k, h in enumerate((.72, .86, .02)): R = math.sqrt(max(.01, .5 ** 2 - (h - .42) ** 2)) + .012; line([(math.cos(a) * R, math.sin(a) * R * .96, h + .035 * math.sin(a * 1 + k * 2)) for a in np.linspace(0, 2 * pi, 25)], .02, sd)
                line([(.1, .1, .9), (.24, .12, 1.12), (.42, .14, 1.08), (.5, .14, .94)], .045, wr)
        elif who == 'dinosaur':
            gr = noise_mix(M('#5DBB63', .75), lin('#46A052'), lin('#86D67A'), 2.2, 4, .3, .7); be = M('#F4EBA8', .8); sp = M('#F2894B', .65)
            limbs(gr, gr, gr, gr, .11, .165, None, .13)
            ball((0, .02, 1.05 + z), .5, gr, (.96, .92, 1.12), seg=48); ball((0, -.13, 1.0 + z), .42, be, (.86, .86, 1.08), seg=48)
            T_ = [Vector((0, .3, .78 + z)), Vector((.36, .62, .5 + z)), Vector((.82, .6, .42 + z)), Vector((1.12, .5, .62 + z + .08 * math.sin(6.28 * t)))]
            for i in range(26): u = i / 25; q = (1 - u) ** 3 * T_[0] + 3 * u * (1 - u) ** 2 * T_[1] + 3 * u * u * (1 - u) * T_[2] + u ** 3 * T_[3]; ball(tuple(q), .29 * (1 - u) + .05, gr, seg=20)
            with head():
                ball((0, .02, .46), .5, gr, (1, .95, .95), seg=56); ball((0, -.36, .27), .36, gr, (1.08, .88, .72), seg=48); ball((0, -.38, .17), .33, be, (1.02, .86, .55), seg=40); [ball((q * .1, -.665, .36), .03, M('#2E6B3A', .6), seg=12) for q in (-1, 1)]
                eyes(.62, -.41, .18, p['eye'], 1.1); mouth(.2, -.68, p['mouth'], 1.1)
                for k, a in enumerate((20, 52, 84)): a = math.radians(a); lathe([(.12, 0), (.07, .13), (0, .24)], sp, (0, .02 + math.sin(a) * .44 - .05, .46 + math.cos(a) * .44), 18, )
        elif who == 'pirate':
            red, wh, skin, bk = M('#C8372F', .75), M('#FFF6E6', .85), M('#D99A6C', .6), M('#2A2A3C', .6)
            limbs(red, M('#3B5B8C', .8), skin, M('#5A3622', .5), .112, .135, None, .125)
            lathe([(0, .62), (.36, .64), (.42, .88), (.42, 1.12), (.38, 1.36), (.22, 1.52), (0, 1.54)], red, (0, 0, z), 40); prism([(-.13, -.42), (.13, -.42), (.2, .3), (-.2, .3)], .05, wh, loc=(0, -.385, 1.14 + z), b=.015)
            [line([(-.1, -.44, 1.08 + z + i * .14), (0, -.45, 1.08 + z + i * .14), (.1, -.44, 1.08 + z + i * .14)], .02, M('#3B5B8C', .7)) for i in range(3)]; torus((0, 0, .8 + z), .415, .055, bk); box((0, -.43, .8 + z), (.17, .05, .15), gold(), b=.02)
            with head():
                ball((0, 0, .4), .48, skin, (1, .95, 1), seg=48); eyes(.43, -.445, .16, p['eye']); mouth(.2, -.455, p['mouth'], .95); ball((0, -.49, .335), .065, M('#C4814F', .6), seg=18); [ball((q * .47, 0, .38), .1, skin, (.5, 1, 1.2), seg=20) for q in (-1, 1)]; torus((.5, -.03, .24), .06, .018, gold(), (0, 90, 0))
                for a in np.linspace(-1.15, 1.15, 9): ball((math.sin(a) * .4, -math.cos(a) * .34 - .02, .06 + .1 * abs(math.sin(a)) ** 2), .11, M('#7A3E22', .9), seg=18)
                prism([(-.68, .0), (.68, .0), (.62, .16), (.3, .42), (0, .5), (-.3, .42), (-.62, .16)], .2, bk, loc=(0, -.2, .68), b=.05); lathe([(0, .3), (.36, .26), (.46, .0)], bk, (0, .02, .7), 36); line([(-.64, -.31, .76), (0, -.33, .74), (.64, -.31, .76)], .03, gold())
                ball((0, -.32, .97), .1, wh, (1, .4, .95), seg=20); [ball((q * .037, -.36, .98), .025, bk, seg=10) for q in (-1, 1)]; [line([(-.13 * q, -.335, .82), (0, -.34, .86), (.13 * q, -.335, .9)], .02, wh) for q in (-1, 1)]
        elif who == 'robot':
            bl = M('#4FB3D9', .3, .35); wh, dk, og = M('#F2F6FA', .3, .1), M('#42506B', .4, .5), M('#FF9A3D', .4)
            limbs(dk, dk, og, og, .085, .1, wh, .14)
            box((0, 0, 1.1 + z), (.86, .66, .92), bl, b=.16); box((0, -.34, 1.16 + z), (.56, .04, .44), wh, b=.05); [ball((-.16 + .16 * i, -.37, 1.26 + z), .05, M(c, .3, 0, False, .8), seg=14) for i, c in enumerate(('#FF5D6C', '#FFD35A', '#5FD98A'))]; box((0, -.37, 1.06 + z), (.38, .03, .1), M('#2B3350', .3), b=.02); [ball((q * .43, 0, 1.4 + z), .15, og, seg=24) for q in (-1, 1)]; cyl((0, 0, 1.6 + z), .14, .14, dk)
            with head():
                box((0, 0, .46), (1.06, .82, .8), bl, b=.2); box((0, -.4, .45), (.84, .06, .56), M('#1F2A4A', .15, 0, False, 0, .8), b=.12); eyes(.52, -.45, .19, p['eye'], 1.05, '#7FF0FF')
                if p['mouth'] in ('big', 'open', 'o'): ball((0, -.45, .27), 1, M('#FF9A3D', .4, 0, False, .9), ({'big': .13, 'open': .1, 'o': .06}[p['mouth']], .03, .065), seg=24)
                else: line([(math.sin(t_) * .13, -.45, .33 - math.cos(t_) * .08) for t_ in np.linspace(-1.1, 1.1, 11)], .02, M('#7FF0FF', .3, 0, False, 1.4))
                [cyl((q * .56, 0, .46), .13, .1, og, (0, 90, 0), b=.03) for q in (-1, 1)]; line([(0, 0, .86), (0, 0, .98), (0, 0, 1.08)], .03, dk); ball((0, 0, 1.14), .085, M('#FF5D6C', .25, 0, False, 1.2), seg=20)
        elif who == 'guard':
            nv = M('#2F4E8C', .7); skin = M('#C98A5E', .6); dk = M('#23263F', .5)
            limbs(nv, M('#27375F', .7), skin, dk, .115, .135, None, .125)
            lathe([(0, .62), (.36, .64), (.44, .9), (.44, 1.15), (.38, 1.38), (.22, 1.52), (0, 1.54)], nv, (0, 0, z), 40); torus((0, 0, .8 + z), .425, .045, dk); box((0, -.43, .8 + z), (.15, .05, .12), gold(), b=.02); [ball((0, -.445 + .02 * i, 1.0 + z + i * .15), .035, gold(), seg=12) for i in range(3)]; ball((-.2, -.41, 1.24 + z), .07, gold(), (1, .4, 1.1), seg=16)
            with head():
                ball((0, 0, .4), .48, skin, (1, .95, 1), seg=48); eyes(.43, -.44, .15, 'open'); ball((0, -.49, .33), .075, M('#B87448', .6), seg=20); [ball((q * .13, -.47, .235), .12, M('#6B4A36', .9), (1.25, .5, .55), seg=24) for q in (-1, 1)]; [ball((q * .47, 0, .4), .1, skin, (.5, 1, 1.2), seg=20) for q in (-1, 1)]
                lathe([(0, .98), (.42, .96), (.54, .86), (.5, .74), (.47, .66), (0, .66)], nv, seg=44); torus((0, 0, .69), .475, .04, dk); ball((0, -.44, .66), .3, dk, (1.05, .8, .16), seg=32); ball((0, -.5, .82), .08, gold(), (1, .4, 1.1), seg=18)
            h = p['hr']; torus((h[0], h[1] - .02, h[2] - .1), .11, .022, dk, (90, 0, 0)); cyl((h[0], h[1] - .02, h[2] - .38), .15, .28, M('#FFE48A', .2, 0, False, 4), b=.02); [cyl((h[0], h[1] - .02, h[2] - k), .18, .05, dk, b=.015) for k in (.23, .54)]
        if p['extra']: 
            with G(0, 0, z, 0, 1): p['extra']()
        if p.get('phones'):
            with G(0, 0, 1.55 + z, 0, 1, ry=p['head']): ft.phones(-.36 if who == 'pirate' else 0)
def names():
    r = []
    for w in WHO: r += [f'{w}-stone', f'{w}-caught'] + [f'{w}-{a}-{i}' for a in (*ACTIONS, *sum(ft.HALLS.values(), ())) for i in range(N)]
    return r + [f'guard-walk-{i}' for i in range(N)]
W_, H_ = 2.96, 3.6   # karenin birim olarak eni ve boyu; ayak tabanı alttan .12
if __name__ == '__main__':
    out = sys.argv[1]; w = int(sys.argv[2]) if len(sys.argv) > 2 else 400; n = int(sys.argv[3]) if len(sys.argv) > 3 else 20; only = sys.argv[4].split(',') if len(sys.argv) > 4 else names(); os.makedirs(out, exist_ok=True)
    for name in only:
        if os.path.exists(f'{out}/{name}.png'): continue
        s = start(64, n); s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = w, round(w * H_ / W_); random.seed(3); who, act, *i = name.split('-')
        with G(0, 0, 0, 38 if who == 'guard' else 0, 1): figure(who, 'none' if act == 'stone' else act, int(i[0]) / N if i else 0)
        kit.camera((0, -30, 4.2), (0, 0, H_ / 2 - .12), W_ if W_ > H_ else H_); area((0, 8, 6), (0, 0, 1), 700, 4, (.65, .8, 1))
        s.render.filepath = os.path.abspath(f'{out}/{name}.png'); bpy.ops.render.render(write_still=True)
