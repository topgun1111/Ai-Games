"""Yolcular (oyuncak hayvanlar ve bir robot), bulutlar, balonlar, tünel, köprü, ray, biletler, başlık."""
from land import *
# ---- yolcular: ayakları (0,0,0)'da, yaklaşık 1.3 birim boyunda, yüzü -y -------
def toy(body, belly, head_=None, ears=None, arms=True, feet=None, up=False, look_=0):
    """Ortak oyuncak gövdesi."""
    b, w = M(body, .75, coat=.15), M(belly, .8); hd = M(head_ or body, .75, coat=.15); ft = M(feet or body, .7)
    ball((0, 0, .42), .34, b, (1, .9, 1.12)); ball((0, -.13, .40), .26, w, (.9, .75, 1.05)); ball((0, -.02, .98), .33, hd, (1.05, .95, .95), seg=36)
    for s in (-1, 1):
        ball((s * .16, -.1, .08), .13, ft, (.9, 1.3, .7), seg=18)
        if arms: line([(s * .28, -.02, .58), (s * .42, -.1, .56 if not up else .74), (s * (.44 if up else .4), -.16, .40 if not up else .98)], [.09, .085, .09], b)
    if ears: ears(hd, w)
def eyes(z=1.02, dx=.12, y=-.315, r=.042):
    for s in (-1, 1): ball((s * dx, y, z), r, '#221814', (.85, .5, 1.15), seg=14); ball((s * dx + .014, y - .02, z + .02), r * .32, '#FFFFFF', seg=8)
def smile(z=.86, y=-.33, w=.08): line([(-w, y + .01, z + .025), (0, y - .015, z - .012), (w, y + .01, z + .025)], .012, '#7A2E28', 4)
def scarf(c, z=.70): torus((0, 0, z), .25, .07, M(c, .85)); line([(.1, -.27, z), (.16, -.34, z - .14), (.17, -.35, z - .28)], [.06, .065, .055], M(c, .85))
def bear():
    toy('#B9743A', '#EBC796', ears=lambda h, w: [(ball((s * .24, .02, 1.24), .12, h, (1, .6, 1), seg=18), ball((s * .24, -.05, 1.24), .07, w, (1, .5, 1), seg=14)) for s in (-1, 1)]); ball((0, -.29, .92), .13, M('#EBC796', .8), (1.1, .8, .85), seg=20); ball((0, -.4, .96), .045, '#2A1C18', (1.2, .8, .8), seg=12); eyes(1.05); smile(.87, -.39, .05); scarf('#D8413A')
def bunny():
    toy('#F4EDE6', '#FFFFFF', ears=lambda h, w: [line([(s * .11, .02, 1.2), (s * .15, .02, 1.5), (s * (.17 + .05 * (s > 0)), -.02, 1.78)], [.085, .1, .06], h) for s in (-1, 1)]); [line([(s * .115, -.07, 1.28), (s * .152, -.08, 1.5), (s * .17, -.09, 1.66)], [.03, .045, .02], M('#F4A9B8', .8)) for s in (-1, 1)]; eyes(1.0); ball((0, -.335, .93), .035, '#EE7FA6', (1.2, .8, .8), seg=10); smile(.86); [ball((s * .2, -.27, .9), .05, '#F7B6BF', (1, .4, .7), seg=12) for s in (-1, 1)]; scarf('#2F7FD6')
def duck():
    b = M('#FFD12E', .5, coat=.3); ball((0, 0, .40), .36, b, (1, 1.05, 1)); ball((0, -.02, .95), .32, b, seg=36); ball((0, -.36, .90), .13, M('#F47B20', .4), (1.25, 1, .5), seg=18); eyes(1.03, .13, -.29); [ball((s * .33, 0, .46), .2, M('#F6BE1E', .5), (.4, 1, .8), (0, s * -18, 0), 20) for s in (-1, 1)]; [ball((s * .14, -.14, .05), .12, M('#F47B20', .4), (1, 1.4, .45), seg=16) for s in (-1, 1)]; line([(0, .0, 1.24), (.02, 0, 1.36), (.1, 0, 1.42)], [.05, .04, .015], b)
    lathe([(0, 1.18), (.34, 1.17), (.35, 1.20), (.2, 1.22), (.19, 1.38), (0, 1.40)], c_('#3FA557')); torus((0, 0, 1.24), .2, .025, c_('#FFF3DA'))
def fox():
    toy('#EE7B2F', '#FFF3E0', ears=lambda h, w: [prism([(-.11, 0), (.11, 0), (s * .05, .26)], .09, h, loc=(s * .2, 0, 1.20), b=.03) for s in (-1, 1)], feet='#5A3324'); [ball((s * .13, -.2, .90), .17, M('#FFF3E0', .8), (1, .8, .75), seg=18) for s in (-1, 1)]; ball((0, -.34, .93), .1, M('#FFF3E0', .8), (1, 1, .8), seg=16); ball((0, -.43, .96), .04, '#2A1C18', seg=12); eyes(1.06, .13, -.30); smile(.86, -.41, .04); line([(.2, .25, .25), (.5, .25, .3), (.66, .2, .56)], [.1, .16, .06], M('#EE7B2F', .75)); ball((.665, .195, .60), .09, M('#FFF3E0', .8), seg=14); scarf('#3FA557')
def penguin():
    b = M('#2B3A5C', .55, coat=.2); ball((0, 0, .48), .37, b, (1, .92, 1.25)); ball((0, -.12, .45), .29, M('#FFFFFF', .7), (.95, .8, 1.2)); ball((0, -.01, .98), .31, b, seg=36); [ball((s * .11, -.15, .97), .17, M('#FFFFFF', .7), (.9, .9, 1.1), seg=20) for s in (-1, 1)]; ball((0, -.35, .92), .08, M('#F0922E', .4), (1, 1.2, .6), seg=14); eyes(1.02, .11, -.315); [ball((s * .37, -.02, .52), .2, b, (.35, .7, 1.25), (0, s * -16, 0), 18) for s in (-1, 1)]; [ball((s * .14, -.16, .05), .12, M('#F0922E', .4), (1, 1.4, .45), seg=16) for s in (-1, 1)]; scarf('#F06A7A', .74)
    ball((0, .02, 1.27), .05, M('#F06A7A', .85), seg=12); lathe([(.27, 1.12), (.28, 1.18), (.2, 1.30), (.06, 1.38), (0, 1.39)], M('#F06A7A', .85)); torus((0, .0, 1.14), .27, .05, M('#FFFFFF', .85)); ball((0, 0, 1.42), .075, M('#FFFFFF', .85), seg=14)
def frog():
    toy('#5DB64A', '#D5EFA8', feet='#4A9E3C'); [(ball((s * .17, -.08, 1.26), .13, M('#5DB64A', .7, coat=.15), seg=20), ball((s * .17, -.17, 1.27), .085, '#FFFFFF', (1, .6, 1), seg=16), ball((s * .165, -.225, 1.27), .045, '#221814', (1, .5, 1.1), seg=12)) for s in (-1, 1)]; line([(-.2, -.27, .97), (-.1, -.34, .89), (0, -.355, .87), (.1, -.34, .89), (.2, -.27, .97)], .016, '#2F6A28', 4); [ball((s * .24, -.24, .93), .05, '#F7A6A0', (1, .4, .7), seg=12) for s in (-1, 1)]; [prism([(0, 0), (s * .17, .1), (s * .17, -.1)], .06, c_('#D8413A'), loc=(0, -.33, .66), b=.02) for s in (-1, 1)]; ball((0, -.35, .66), .045, c_('#D8413A'), seg=12)
def robot():
    b, g, y_ = M('#4E9FD8', .35, .35, coat=.3), STEEL(), c_('#F6BE2C'); box((0, 0, .46), (.6, .46, .5), b, b=.08); box((0, -.24, .47), (.38, .04, .28), M('#FFF6E2', .5), b=.03); [ball((-.1 + k * .1, -.27, .47), .032, M(c, .3, emit=.4), seg=10) for k, c in enumerate(('#E0433F', '#F6BE2C', '#3FA557'))]
    box((0, 0, .98), (.66, .48, .42), b, b=.09); box((0, -.24, .98), (.52, .04, .28), M('#22344F', .2, coat=.5), b=.04); [ball((s * .12, -.265, 1.01), .055, M('#BFF4FF', .3, emit=1.4), (1, .4, 1), seg=16) for s in (-1, 1)]; line([(-.09, -.275, .91), (0, -.28, .885), (.09, -.275, .91)], .012, M('#BFF4FF', .3, emit=1.4), 4); cyl((0, 0, 1.27), .02, .18, g); ball((0, 0, 1.39), .065, M('#E0433F', .3, emit=.5), seg=16); [cyl((s * .36, 0, .98), .09, .08, y_, (0, 90, 0)) for s in (-1, 1)]
    [(line([(s * .32, 0, .6), (s * .44, -.08, .5), (s * .42, -.18, .38)], .05, g), ball((s * .42, -.2, .36), .08, y_, seg=16), cyl((s * .15, 0, .14), .06, .2, g), box((s * .15, -.05, .06), (.2, .32, .12), y_, b=.03)) for s in (-1, 1)]
def owl():
    b = M('#8A5BC4', .75); ball((0, 0, .52), .4, b, (1, .9, 1.22)); ball((0, -.13, .42), .29, M('#E6D3F7', .8), (.95, .75, 1.05)); ball((0, -.01, .98), .35, b, (1.08, .92, .88), seg=36); [prism([(-.09, 0), (.09, 0), (s * .1, .2)], .1, b, loc=(s * .24, -.02, 1.18), b=.03) for s in (-1, 1)]; [(cyl((s * .145, -.29, 1.02), .15, .05, M('#FFF6E2', .7), (90, 0, 0), .02), ball((s * .14, -.33, 1.02), .07, '#221814', (1, .5, 1), seg=16), ball((s * .14 + .02, -.365, 1.045), .022, '#FFFFFF', seg=8)) for s in (-1, 1)]; ball((0, -.36, .92), .06, M('#F0922E', .4), (.8, .8, 1.2), seg=12); [ball((s * .4, 0, .55), .24, M('#7547B0', .75), (.35, .8, 1.25), (0, s * -10, 0), 18) for s in (-1, 1)]; [ball((s * .13, -.2, .06), .09, M('#F0922E', .4), (1.1, 1.2, .6), seg=14) for s in (-1, 1)]; [ball((x, -.36, z), .03, M('#B896DC', .8), (1.3, .4, .8), seg=8) for x, z in ((-.1, .5), (.1, .5), (0, .42), (-.1, .34), (.1, .34))]
def cat_():
    toy('#F3A23C', '#FFF1DA', ears=lambda h, w: [prism([(-.1, 0), (.1, 0), (s * .05, .2)], .08, h, loc=(s * .2, 0, 1.22), b=.03) for s in (-1, 1)]); [line([(x, -.16, 1.27), (x * 1.05, -.24, 1.2), (x * 1.1, -.28, 1.13)], [.02, .024, .01], '#C8742A') for x in (-.08, 0, .08)]; eyes(1.0); ball((0, -.34, .93), .03, '#E86A7A', seg=10); smile(.88, -.335, .05); [line([(s * .1, -.33, .9 + k * .03), (s * .3, -.28, .9 + k * .06), (s * .42, -.2, .91 + k * .08)], .007, '#FFFFFF', 2) for s in (-1, 1) for k in (0, 1)]; line([(.1, .28, .2), (.42, .3, .22), (.52, .28, .5), (.44, .26, .7)], [.07, .075, .07, .05], M('#F3A23C', .75)); scarf('#8A5BC4')
def elephant():
    toy('#8FA6C4', '#C9D6E8', ears=lambda h, w: [(ball((s * .4, .04, 1.02), .24, h, (1, .3, 1.1), (0, 0, s * 18), 22), ball((s * .4, -.03, 1.02), .16, M('#F2B9C4', .8), (1, .25, 1.1), (0, 0, s * 18), 18)) for s in (-1, 1)]); line([(0, -.3, .96), (0, -.44, .84), (0, -.48, .68), (.02, -.56, .58), (.05, -.66, .60)], [.1, .09, .075, .065, .06], M('#8FA6C4', .75)); eyes(1.05, .14, -.30); lathe([(.0, 1.26), (.2, 1.27), (.19, 1.31), (.04, 1.56), (0, 1.57)], c_('#D8413A')); ball((0, 0, 1.58), .06, c_('#F6BE2C'), seg=14); [ball((math.cos(a) * .145, math.sin(a) * .145, 1.38), .03, '#FFFFFF', seg=8) for a in (3.6, 4.7, 5.8)]
TOYS = dict(bear=bear, bunny=bunny, duck=duck, fox=fox, penguin=penguin, frog=frog, robot=robot, owl=owl, cat=cat_, elephant=elephant)

# ---- ray: 4 birimde bir yinelenir -------------------------------------------
def track(x0=-10, x1=14):
    r = random.Random(4); st = [(r.uniform(0, 4), r.uniform(-1.15, 1.15), r.uniform(.06, .13), r.choice(('#A79C8C', '#B8AE9C', '#968C7E', '#C4BAA8'))) for _ in range(210)]
    for k in range(int(x0 // 4), int(x1 // 4) + 1):
        for x, y, q, c in st: ball((x + k * 4, y, -.05), q, M(c, .9), (1.2, 1, .7), seg=8)
    sl = [raw(c, 'y', .7) for c in ('#8A5A38', '#7D5030', '#946240')]; n = 5
    for i in range(int(x0 / .8), int(x1 / .8) + 1): box((i * .8 + .4, 0, -.05), (.34, 2.0, .12), sl[(i % n) % 3], b=.03)
    for y in (-.62, .5): box(((x0 + x1) / 2, y, .015), (x1 - x0, .1, .05), M('#8C98A6', .3, .85), b=.02); box(((x0 + x1) / 2, y, -.02), (x1 - x0, .2, .04), M('#5F6A78', .5, .6), b=.01)
def buffer_():
    """Yan hattın sonundaki tampon. Sağ uç; sol uç aynalanmaz, ayrı çekilir."""
    rd, w = c_('#D8413A'), c_('#FFF3DA'); [box((0, y, .34), (.16, .16, .7), raw('#7D5030', 'z'), b=.02) for y in (-.55, .55)]; box((0, 0, .72), (.18, 1.5, .26), rd, b=.04); [box((0, y, .72), (.2, .22, .27), w, b=.02) for y in (-.42, 0, .42)]
# ---- gökyüzü ----------------------------------------------------------------
def cloud_(k):
    w = M('#FFFFFF', .95); P_ = (((0, 0, 0), .8), ((-.85, 0, -.16), .58), ((.9, 0, -.12), .62), ((.35, 0, .42), .62), ((-.4, 0, .36), .5), ((1.5, 0, -.3), .36), ((-1.45, 0, -.32), .34)) if k == 0 else (((0, 0, 0), .6), ((-.7, 0, -.1), .44), ((.72, 0, -.08), .48), ((.2, 0, .34), .44), ((-1.15, 0, -.2), .26), ((1.2, 0, -.2), .3)); [ball(p, r, w, (1, .7, .9)) for p, r in P_]
def puff(): w = M('#FFFFFF', .95); [ball(p, r, w) for p, r in (((0, 0, 0), .42), ((-.34, -.05, -.06), .3), ((.34, -.02, -.02), .32), ((.12, -.1, .28), .3), ((-.14, -.08, .24), .27), ((0, -.2, -.2), .28))]
# ---- tünel ve köprü: trenin önüne ve arkasına çizilen iki parça ---------------------
def tunnel(front):
    st = [wood(c, .8, .05, .14) for c in ('#A59C93', '#978E86', '#B3AAA0', '#8B837B')]; W2 = 5.2; r = random.Random(3); gr = M('#57A04A', .95)
    def ring(x, lo, hi):
        for a in np.linspace(0, pi, 13):
            y, z = -math.cos(a) * 1.72, 1.9 + math.sin(a) * 1.75
            if lo <= y <= hi: box((x, y, z), (.7, .52, .44), r.choice(st), (math.degrees(a) - 90, 0, 0), .06)
        for y in (-1.72, 1.72):
            if lo <= y <= hi: [box((x, y, .3 + i * .5), (.7, .5, .46), r.choice(st), b=.06) for i in range(4)]
    if not front:
        ring(-W2, .3, 3); box((0, 1.9, 1.8), (2 * W2, .3, 3.6), M('#2A2622', .9), b=0); return
    ring(-W2, -3, .29); m = wood('#8F8A80', .9, 0, .16, .8); 
    # kaya gövde
    for i in range(74):
        x = r.uniform(-W2 + .7, W2 + .2); k = 1 - abs(x) / (W2 + 1.6); y = r.uniform(-2.7, -1.9); z = r.uniform(.2, 1.4 + 2.2 * k); q = r.uniform(.75, 1.25); o = ball((x, y, z), q, r.choice(st), (1.15, .7, .95), (r.uniform(-20, 20), r.uniform(-20, 20), r.uniform(0, 40)), 7); o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons)); b_ = o.modifiers.new('b', 'BEVEL'); b_.width, b_.segments = .06, 2
    A = np.array([[(x, y, 3.45 + 1.7 * max(0, 1 - (x / (W2 + .6)) ** 2) * math.exp(-((y - .6) / 3.2) ** 2) - max(0, -y - 1.0) * .75 + .12 * math.sin(x * 2.1 + y)) for y in np.linspace(-2.9, 2.6, 16)] for x in np.linspace(-W2 - .25, W2 + .5, 40)]); g = kit.grid('cim', A, gr); q = g.modifiers.new('s', 'SOLIDIFY'); q.thickness = .5; q.offset = -1
    for X, y, s in ((-3.6, .2, .75), (-1.9, .9, .95), (.3, .2, 1.05), (2.2, .9, .85), (3.8, .1, .7)): toytree(X, y, 4.0 + 1.0 * (1 - (X / 5.6) ** 2), s, r.choice(('#2E7D55', '#3F9159')), 1)
    for x in np.linspace(-4.4, 4.8, 9): bush(x, -2.9 + r.uniform(-.2, .3), .75, '#4B9A4A', seed=int(x * 10))
def bridge(front):
    rd, W2 = c_('#C8433A'), 5.0; arch = lambda x: .55 + 2.75 * (1 - (x / W2) ** 2) + .0; n = 10
    def girder(y):
        P_ = [(x, y, arch(x) + .3) for x in np.linspace(-W2, W2, 25)]; [box(((a[0] + b[0]) / 2, y, (a[2] + b[2]) / 2), (math.hypot(b[0] - a[0], b[2] - a[2]) + .04, .2, .24), rd, (0, -math.degrees(math.atan2(b[2] - a[2], b[0] - a[0])), 0), .03) for a, b in zip(P_, P_[1:])]
        box((0, y, .05), (2 * W2 + .5, .22, .36), rd, b=.03); xs = np.linspace(-W2, W2, n + 1)
        for i, x in enumerate(xs[1:-1]): h = arch(x) + .2; box((x, y, h / 2), (.12, .12, h), rd, b=.02)
        [ball((x, y - .13 * (1 if y < 0 else -1), .05), .05, brass(), seg=8) for x in np.linspace(-W2, W2, 21)]
        for s in (-1, 1): box((s * (W2 + .3), y, .3), (.7, .55, 1.5), wood('#CDB994', .75, .05, .12), b=.06); box((s * (W2 + .3), y, 1.1), (.85, .7, .16), c_('#FFF3DA'), b=.03); ball((s * (W2 + .3), y, 1.42), .2, glow('#FFE0A0', .8, 'street'), seg=18)
    if front: girder(-1.15); return
    # dere: yatağı ve kıyısı
    wob = lambda y: .55 * math.sin(y * .38 + .6)
    def band(w, z, m):
        ys = np.linspace(-20, 7.5, 60); t = lambda y: w * math.sqrt(max(0, min(1, (7.6 - y) / 2.2))); prism([(KY * y + wob(y) - t(y), y) for y in ys] + [(KY * y + wob(y) + t(y), y) for y in ys[::-1]], .06, m, 'z', (0, 0, z), 0)
    band(4.7, .0, wood('#C9A877', .9, 0, .1)); band(4.25, .03, noise_mix(mat('su', lin('#3E9BD0'), .12, coat=.6), lin('#3E9BD0'), lin('#7CCBE8'), .5, 3, .35, .75, .25, 3))
    r = random.Random(4)
    for i in range(46): y = r.uniform(-18, 5.5); x = KY * y + wob(y) + r.uniform(-3.2, 3.2); L = r.uniform(.3, .7); line([(x + k * L / 4, y, .08 + .03 * math.sin(k * pi / 2)) for k in range(5)], [.008, .03, .035, .03, .008], M('#E8F8FF', .5), 3)
    for i in range(16):
        y = r.uniform(-17, 5); s = r.choice((-1, 1)); x = KY * y + wob(y) + s * r.uniform(4.2, 4.7); ball((x, y, .1), r.uniform(.16, .34), wood('#A59C93', .85, 0, .15), (1.2, 1, .7), seg=10)
    girder(1.15); box((0, 0, -.12), (2 * W2 + 1, 2.3, .14), raw('#8A5A38', 'y'), b=.02)
def ticket(c):
    m = M(c, .28, .85); pr = [(-.62, -.36), (.62, -.36)] + [(.62 - math.cos(a) * .13, math.sin(a) * .13) for a in np.linspace(-pi / 2, pi / 2, 7)] + [(.62, .36), (-.62, .36)] + [(-.62 + math.cos(a) * .13, -math.sin(a) * .13) for a in np.linspace(-pi / 2, pi / 2, 7)]
    with G(0, 0, 0, 0, 1, ry=-12): prism(pr, .12, m, b=.035); prism([(math.cos(a) * r_, math.sin(a) * r_) for a, r_ in ((pi / 2 + i * pi / 5, .25 if i % 2 == 0 else .11) for i in range(10))], .06, M('#FFFFFF' if c != '#F2B233' else '#FFF3C4', .3, .3), loc=(0, -.08, -.01), b=.02); [box((s * .43, -.07, 0), (.03, .03, .48), M('#B9862A' if c == '#F2B233' else '#8C98A6', .4, .6), b=.005) for s in (-1, 1)]
def logo():
    f = bpy.data.fonts.load(os.environ.get('BEVAN', '/tmp/tr/font/bevan.ttf'))
    def t(s, x, z, sz, c, y, off, ex):
        o = text(s, (x, y, z), sz, c, d=ex); o.data.font = f; o.data.offset = off; o.data.bevel_depth = .035; o.data.bevel_resolution = 3; o.data.space_character = 1.06; return o
    dk, cr = c_('#143F36'), c_('#FFF1CF'); 
    for y, off, ex in ((.22, .10, .16), (0, 0, .13)): t('Sentence', 0, 1.18, 2.05, dk if y else cr, y, off, ex); t('Train', .85, -.72, 2.35, dk if y else c_('#FFC93C'), y, off, ex)
    # emaye istasyon levhası: yazı her manzaranın önünde okunsun
    def plate(w, z0, z1, r, arch):
        q = [(-w + r - math.cos(k) * r, z0 + r - math.sin(k) * r) for k in np.linspace(0, pi / 2, 7)] + [(w - r + math.sin(k) * r, z0 + r - math.cos(k) * r) for k in np.linspace(0, pi / 2, 7)]
        return q + [(w - r + math.cos(k) * r, z1 - r + math.sin(k) * r) for k in np.linspace(0, pi / 2, 7)] + [(x, z1 + arch * math.cos(x / (w - r) * pi / 2)) for x in np.linspace(w - r, r - w, 17)[1:-1]] + [(-w + r - math.sin(k) * r, z1 - r + math.cos(k) * r) for k in np.linspace(0, pi / 2, 7)]
    prism(plate(4.62, -1.66, 2.02, .5, .42), .2, brass(), loc=(.2, .62, 0), b=.05); prism(plate(4.48, -1.52, 1.88, .42, .42), .16, M('#1B6A57', .3, .9), loc=(.2, .52, 0), b=.03); prism(plate(4.30, -1.34, 1.70, .34, .42), .04, c_('#FFF1CF'), loc=(.2, .43, 0), b=.01); prism(plate(4.24, -1.28, 1.64, .3, .42), .05, M('#1B6A57', .3, .9), loc=(.2, .415, 0), b=.01)
    # yazının altında tekerlekli taban
    box((.2, .1, -1.78), (9.0, .7, .26), c_('#D8413A'), b=.06); box((.2, -.27, -1.78), (9.0, .05, .1), brass(), b=.01)
    for x in (-3.4, -2.2, 1.3, 2.5, 3.7):
        with G(x, -.3, -2.12): wheel(.4, '#D8413A')
    with G(-3.05, 0, -1.62, 0, .62): # küçük baca ve kazan
        cyl((0, 0, .75), .62, 2.0, c_('#1F8A6E'), (0, 90, 0), .05); [torus((x, 0, .75), .63, .035, brass(), (0, 90, 0)) for x in (-.6, .1, .8)]; cyl((-1.05, 0, .75), .66, .3, IRON(), (0, 90, 0), .05); lathe([(.0, 0), (.22, 0), (.17, .4), (.28, .7), (.32, .76), (.32, .88), (0, .84)], IRON(), loc=(-.75, 0, 1.3)); lathe([(0, 0), (.28, 0), (.24, .26), (.1, .4), (0, .42)], brass(), loc=(.25, 0, 1.32))
