"""Freeze!: müze salonu. python hall.py CIKTI wide|tall day|night [genişlik örnek salon]   ·   python hall.py CIKTI meta
day: ışıklar açık (fenerin gösterdiği), night: ay ışığı."""
import sys, os, math, random, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'words'))
from wk import *
from folk import gold
SPOT = {'wide': [(-5.3, -1, 1.0), (-1.77, -1, 1.0), (1.77, -1, 1.0), (5.3, -1, 1.0)], 'tall': [(-1.8, 1.6, 6.3), (1.8, 1.6, 6.3), (-1.8, -3.4, 1.0), (1.8, -3.4, 1.0)]}
# Salonlar: duvar (iki ton), halı (üç ton), koyu karo, süs renkleri
THEME = {1: (('#2F8C8A', '#2A7F80', '#38A09B'), ('#B3203A', '#A01A33', '#C62C48'), '#B4574A', ()),
         2: (('#7A5BC0', '#6B4DB0', '#8E70D2'), ('#2F6FC4', '#2860AE', '#3D82DB'), '#E0A33C', ('#E5484D', '#F7C933', '#3D8BFF', '#4FA845', '#FF8FC0')),
         3: (('#D9703A', '#C9612E', '#E88550'), ('#1F6E54', '#195E47', '#288367'), '#4A6FA5', ('#FFFFFF', '#3D8BFF', '#F7C933', '#E5484D')),
         4: (('#4C8F4F', '#417F45', '#5FA562'), ('#8A5A2E', '#7A4D25', '#9C6A3A'), '#7FA36B', ('#FFE27A', '#FFB86B', '#FF8FC0', '#9FE3FF'))}
SIZE = {'wide': (1920, 1080), 'tall': (1080, 2160)}
def cam(s, k):
    w, h = SIZE[k]; s.render.resolution_x, s.render.resolution_y = w, h
    if k == 'wide': kit.camera((0, -30, 5.2), (0, 0, 3.15), lens=50); s.camera.data.lens = 36 * 29 / 15.2
    else: kit.camera((0, -34, 8.2), (0, 0, 5.6), lens=50); s.camera.data.lens = 36 * 32 / 7.7
    s.camera.data.sensor_fit = 'HORIZONTAL'
def pedestal(x, y, z, c):
    m = noise_mix(M('#F3EDE2', .35), lin('#D9D0C0'), lin('#FFFBF2'), 1.6, 6, .35, .7); t = z; b = z - 1.0
    box((x, y, b + .11), (2.05, 1.5, .22), m, b=.05); box((x, y, b + .5), (1.7, 1.2, .62), m, b=.04); box((x, y, t - .1), (2.0, 1.45, .2), m, b=.06); box((x, y - .61, b + .5), (.95, .04, .3), gold(), b=.03); [ball((x + q * .4, y - .64, b + .5), .025, M('#8C6A22', .4, .8), seg=10) for q in (-1, 1)]
    torus((x, y, t + .0), .001, .001, gold())
def frame(x, y, z, w, h, seed):
    random.seed(seed); g = gold(); box((x, y, z), (w + .36, .14, h + .36), g, b=.07); box((x, y - .06, z), (w + .1, .06, h + .1), M('#7A5520', .5, .6), b=.02); sk, hl, hl2 = random.choice([('#8FD0EE', '#6BB36A', '#3F8F5A'), ('#F6C08A', '#B5637A', '#6D3F6E'), ('#BFE3D8', '#E9C46A', '#D98B4A')])
    box((x, y - .1, z), (w, .03, h), M(sk, .8), b=.005); prism([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, -h * .05), (w * .2, h * .12), (-w * .1, -h * .08), (-w * .3, h * .16), (-w / 2, h * .02)], .03, M(hl, .8), loc=(x, y - .125, z), b=.004); prism([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, -h * .3), (w * .1, -h * .14), (-w / 2, -h * .28)], .03, M(hl2, .8), loc=(x, y - .15, z), b=.004); cyl((x + w * .24, y - .125, z + h * .27), h * .1, .03, M('#FFF3C9', .7), (90, 0, 0), b=.004)
def window(x, y, z, w, h, night):
    """Yüksek kemerli pencere; geceleyin gökyüzü ve ay görünür."""
    st = M('#EFE7D8', .6); arch = [(-w / 2, -h / 2), (w / 2, -h / 2)] + [(math.cos(a) * w / 2, h / 2 - w / 2 + math.sin(a) * w / 2) for a in np.linspace(0, pi, 22)]
    prism([(p * 1.16, q * 1.06 + .02) for p, q in arch], .3, st, loc=(x, y, z), b=.05); prism(arch, .1, M('#22357F' if night else '#6C86C9', .3, 0, False, 1.0 if night else .5), loc=(x, y - .16, z), b=.004)
    random.seed(int(x * 7)); [ball((x + random.uniform(-w * .42, w * .42), y - .22, z + random.uniform(-h * .4, h * .3)), random.uniform(.015, .04), M('#FFFBE0', .5, 0, False, 5), seg=8) for _ in range(16)]
    for q in (-w / 6, w / 6): box((x + q, y - .24, z - w * .06), (.07, .07, h - w * .16), st, b=.01)
    for q in (-.28, .02, .28): box((x, y - .24, z + q * h), (w, .07, .07), st, b=.01)
    box((x, y - .3, z - h / 2 - .1), (w * 1.35, .5, .18), st, b=.05)
def column(x, y, z0, z1):
    m = noise_mix(M('#F1E7D6', .4), lin('#DCCDB4'), lin('#FFF7E8'), 1.2, 5, .35, .7); h = z1 - z0; N_ = 14
    U = np.linspace(0, 2 * pi, 113); pr = [(.46, .5), (.46, h * .4), (.41, h - .7)]; kit.grid('col', np.array([[((r_ - .035 * abs(math.sin(u * N_ / 2)) ** 3) * math.cos(u), (r_ - .035 * abs(math.sin(u * N_ / 2)) ** 3) * math.sin(u), v) for r_, v in pr] for u in U[:-1]]), m, close_u=True).location = (x, y, z0)
    for a, b_, r_ in ((0, .25, .66), (.25, .5, .56), (h - .7, h - .5, .52), (h - .5, h - .25, .62), (h - .25, h, .72)): cyl((x, y, z0 + (a + b_) / 2), r_, b_ - a, m, b=.05)
def rope(a, b):
    a, b = Vector(a), Vector(b); P = [a.lerp(b, t) - Vector((0, 0, .42 * math.sin(pi * t))) for t in np.linspace(0, 1, 13)]; line([tuple(p) for p in P], .055, M('#C2213F', .8))
def post(x, y, z=0): cyl((x, y, z + .05), .26, .1, gold(), b=.03); cyl((x, y, z + .55), .045, 1.0, gold()); ball((x, y, z + 1.12), .1, gold(), seg=20)
def trophy(x, y, z, s=1):
    with G(x, y, z, 0, s): box((0, 0, .5), (.9, .8, 1.0), '#5D6C8C', b=.05); g = gold(); lathe([(0, 1.0), (.3, 1.0), (.3, 1.12), (.08, 1.2), (.07, 1.5), (.3, 1.7), (.44, 2.2), (.46, 2.5), (.4, 2.5), (.36, 2.2), (0, 1.8)], g); [torus((q * .5, 0, 2.18), .19, .045, g, (90, 0, 0)) for q in (-1, 1)]
def blocks(x, y, z, s=1):
    with G(x, y, z, 0, s):
        for bx, bz, c, t, r_ in ((-.42, .4, '#E5484D', 'A', 6), (.44, .4, '#3D8BFF', 'B', -8), (.02, 1.18, '#F7C933', 'C', 10)):
            with G(bx, 0, bz, r_, 1): box((0, 0, 0), (.78, .78, .78), M(c, .5), b=.07); box((0, -.37, 0), (.6, .06, .6), '#FFF8E8', b=.03); text(t, (0, -.42, 0), .55, M(c, .5), d=.02)
def bush(x, y, z, s=1):
    with G(x, y, z, 0, s):
        lathe([(0, 0), (.36, 0), (.48, .62), (.54, .62), (.54, .74), (.4, .74), (.38, .6), (0, .6)], M('#C8643A', .7), (0, 0, 0), 36); [ball(p, q, M('#3F9A45', .85), seg=24) for p, q in (((0, 0, 1.15), .52), ((-.36, -.1, .98), .36), ((.36, -.08, 1.0), .38), ((.05, -.1, 1.62), .4))]
        for i, (a, h) in enumerate(((-.38, 1.1), (.3, 1.2), (-.02, 1.5), (.12, .95), (-.18, 1.75))): [ball((a + math.cos(t) * .07, -.5 + .1 * abs(a), h + math.sin(t) * .07), .05, ('#FF8FC0', '#FFFFFF', '#FFD35A')[i % 3], seg=10) for t in np.linspace(0, 2 * pi, 5, endpoint=False)]; ball((a, -.55 + .1 * abs(a), h), .045, '#F2A21B', seg=10)
def garland(z, X, y, n, cols, lamps=False):
    """Duvar boyunca flama ya da fener dizisi."""
    w = 2 * X / n
    for i in range(n):
        a = -X + i * w; f = lambda t: z - .5 * math.sin(pi * t); line([(a + w * t, y, f(t)) for t in np.linspace(0, 1, 11)], .025, '#FFF6E4')
        for j in range(5):
            t = (j + .5) / 5; c = cols[(i * 5 + j) % len(cols)]
            if lamps: ball((a + w * t, y - .02, f(t) - .2), .15, M(c, .4, 0, False, 1.6), (1, 1, 1.15), seg=18)
            else: prism([(-.2, 0), (.2, 0), (0, -.44)], .03, M(c, .8), loc=(a + w * t, y - .02, f(t)), b=.004)
def hall(k, night, w=None, n=24, no=1):
    s = start(64, n); [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; s.render.film_transparent = False; s.cycles.max_bounces = 5; s.cycles.adaptive_threshold = .06; cam(s, k); w and setattr(s.render, 'resolution_percentage', round(100 * w / SIZE[k][0]))
    th = THEME[no]; tall = k == 'tall'; Y = 5.0; top = 16.5 if tall else 9.6; X = 6 if tall else 11
    wall = noise_mix(M(th[0][0], .85), lin(th[0][1]), lin(th[0][2]), .8, 4, .35, .7); wood = noise_mix(M('#8A4F2B', .5), lin('#7A4324'), lin('#A3623A'), 1.4, 6, .35, .7); trim = M('#F1E7D6', .5); m1, m2 = M('#F4ECDD', .12, 0, False, 0, .5), M(th[2], .14, 0, False, 0, .5)
    box((0, Y + .5, top / 2), (2 * X + 6, .6, top + 4), wall, b=0)
    def floor(y0, y1, z, q=1.55):
        i = 0
        for a in np.arange(-X - 3, X + 3, q):
            for j, b in enumerate(np.arange(y0, y1, q)): box((a + q / 2, b + q / 2, z - .1), (q - .012, q - .012, .2), m1 if (i + j) % 2 else m2, b=.008)
            i += 1
    def wains(y, z, h):
        box((0, y, z + h / 2), (2 * X + 5, .14, h), wood, b=0); box((0, y - .08, z + h), (2 * X + 5, .3, .16), wood, b=.05); box((0, y - .08, z + .14), (2 * X + 5, .24, .28), wood, b=.04)
        for a in np.arange(-X - 1.2, X + 1.3, 1.6): box((a, y - .08, z + h / 2 + .04), (1.2, .08, h - .8), noise_mix(M('#9A5A33', .5), lin('#8A4F2B'), lin('#B06C40'), 1.4, 6, .35, .7), b=.05)
    floor(-19 if tall else -11, 5, 0)
    if tall:   # üst salon: iki heykel yüksekte durur
        G0 = 5.3; box((0, 2.8, G0 / 2 - .1), (2 * X + 4, 6.4 - 1.0, G0 - .2), wood, b=0); floor(-.0, 5, G0); box((0, .02, G0 - .16), (2 * X + 4, .5, .34), trim, b=.06); wains(.0, 0, G0 - .3)
        for x in (-1.95, 1.95): frame(x, -.12, 3.0, 1.9, 1.35, 3 if x < 0 else 9)
        column(0, -.62, 0, G0 - .3); wains(Y + .1, G0, 1.7); window(0, Y + .15, 11.7, 2.7, 6.0, night); [frame(x, Y + .1, 10.6, 1.35, 1.9, 5 if x < 0 else 8) for x in (-3.1, 3.1)]; [post(x, .75, G0) for x in (-.0,)]
    else:
        wains(Y + .1, 0, 2.0); [window(x, Y + .15, 5.6, 2.7, 5.4, night) for x in (-3.55, 3.55)]; frame(0, Y + .1, 5.5, 2.5, 2.7, 3); [frame(x, Y + .1, 5.3, 1.7, 2.4, 5 if x < 0 else 9) for x in (-7.2, 7.2)]; [column(x, Y - .5, 0, top) for x in (-1.98 * 2.8, 1.98 * 2.8, -9.6, 9.6)]
    box((0, Y + .0, top - .2), (2 * X + 6, 1.0, .5), trim, b=.1); box((0, Y + .1, top - .62), (2 * X + 6, .6, .3), gold(), b=.06)
    fy = -6.2 if tall else -3.6; ry = -13 if tall else -8.0
    box((0, (fy - .3 + ry) / 2, .02), (2 * X + 6, abs(ry - fy) - (0 if tall else .4), .05), noise_mix(M(th[1][0], .95), lin(th[1][1]), lin(th[1][2]), 5, 4, .35, .7), b=.01); [box((0, q, .03), (2 * X + 6, .22, .06), M('#F2C65A', .7), b=.01) for q in (fy - .55, ry + .45)]
    ps = (-3.55, 0, 3.55) if tall else (-7.4, -3.55, 0, 3.55, 7.4); [post(x, fy + .35) for x in ps]; [rope((a, fy + .35, 1.02), (b, fy + .35, 1.02)) for a, b in zip(ps, ps[1:])]
    [pedestal(*p, 0) for p in SPOT[k]]
    if no > 1:
        thing = {2: blocks, 3: trophy, 4: bush}[no]
        if tall: thing(0, 3.6, 5.3, 1.05); [thing(x, -1.3, 0, .8) for x in (-3.3, 0, 3.3)]; garland(15.4, X, Y - .2, 3, th[3], no == 4); garland(5.0, X, -.35, 4, th[3], no == 4)
        else: [thing(x, 2.6, 0, 1.12) for x in (-3.55, 0, 3.55)]; [thing(x, 2.4, 0, 1.12) for x in (-7.6, 7.6)]; garland(7.75, X, Y - .42, 6, th[3], no == 4)
    if night:
        sky((.10, .15, .38), (.05, .07, .2), .5)
        def beam(x, z):
            a = area((x * 1.0, Y - .5, z + 1.0), (x - 1.4, -3.5, 0 if not tall else 2), 620, 2.4, (.45, .62, 1)); a.visible_camera = False
        [beam(x, 6) for x in ((-3.55, 3.55) if not tall else ())]; tall and beam(0, 12); area((-5, -16, top), (0, 0, 3), 330, 8, (.4, .5, 1))
    else:
        sky((1, .95, .86), (.8, .72, .62), .55); kit.sun((math.radians(40), math.radians(8), math.radians(24)), 1.7, .3, (1, .94, .84)); area((-6, -13, top - 1), (0, 0, 3.2), 1100, 5, (1, .88, .7)); area((7, -12, 6), (0, 0, 4), 420, 6, (.9, .93, 1))
    for o in bpy.data.objects:
        if o.type == 'LIGHT': o.visible_glossy = False
    return s
if __name__ == '__main__':
    out, k = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
    if k == 'meta':
        from bpy_extras.object_utils import world_to_camera_view as wcv; r = {}
        for k in SPOT:
            s = start(64, 1); [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; cam(s, k); bpy.context.view_layer.update(); f = lambda *p: (lambda v: (v.x, 1 - v.y))(wcv(s, s.camera, Vector(p)))
            r[k] = [[round(f(x, y, z)[0], 4), round(f(x, y, z)[1], 4), round(f(x + .5, y, z)[0] - f(x - .5, y, z)[0], 5)] for x, y, z in SPOT[k]]   # ayak noktası ve bir birimin eni
        json.dump(r, open(f'{out}/meta.json', 'w')); print(r)
    else:
        t = sys.argv[3]; s = hall(k, t == 'night', int(sys.argv[4]) if len(sys.argv) > 4 else None, int(sys.argv[5]) if len(sys.argv) > 5 else 24, no := int(sys.argv[6]) if len(sys.argv) > 6 else 1); s.render.filepath = os.path.abspath(f'{out}/{k}-{t}' + (f'-{no}' if no > 1 else '') + '.png'); bpy.ops.render.render(write_still=True)
