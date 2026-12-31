"""Secret Friend çizimleri (bpy 5.x): TITAN=titan.ttf python draw.py CIKTI [örnek] [ad,ad]
Apartman parça parçadır; oyun onu ekrana göre dizer. Birim: pencere boşluğu 1,75 x 2,15; kapının tabanı z=0."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../crazy-weather', HERE + '/../achoo', HERE + '/../clock']
import kids
from kids import *
WW, WH = 1.75, 2.15
def bx(x, y, z, w, d, h, m, b=.04): return box((x, y, z), (w, d, h), m, b=b)
def trim(): return vinyl('#FFF6E2', .45, .3)
def plank(): return wood('#C98B4E', .5, .3, .12)
def dark_(): return vinyl('#23415C', .4, .4)
def window():
    t, teal = trim(), vinyl('#2C9C93', .45, .3)
    for s in (-1, 1): bx(s * (WW / 2 + .05), -.03, 0, .17, .2, WH + .1, t)
    bx(0, -.03, WH / 2 + .05, WW + .27, .24, .17, t); bx(0, -.12, WH / 2 + .19, WW + .38, .3, .12, teal); bx(0, -.18, -WH / 2 - .05, WW + .36, .5, .15, t)
    bx(0, -.06, -WH / 2 - .6, WW + .3, .16, .9, plank(), .07); bx(0, -.13, -WH / 2 - .6, WW + .14, .12, .74, vinyl('#FFFAF0', .6, .1), .06)
def curtain():
    c = cloth('#7E63C9', .8, 70, .25, .2, .4); A = np.array([[(-.9 + .93 * u, -.05 - .07 * math.sin(u * 16 * pi) - .02 * math.sin(v * 5 + u * 9), 1.12 - 2.24 * v) for v in np.linspace(0, 1, 24)] for u in np.linspace(0, 1, 110)]); skin_grid(A, c, False).modifiers.new('t', 'SOLIDIFY').thickness = .02
def rail(): line([(-.92, -.06, 0), (.92, -.06, 0)], .045, brass(), 8)
def arch(hole=True):
    P = [(-1.5, 0)] + [(math.cos(a) * 1.5, 3.55 + math.sin(a) * 1.5) for a in np.linspace(pi, 0, 30)] + [(1.5, 0)]; H = [(math.cos(a) * .86, 3.45 + math.sin(a) * .86) for a in np.linspace(0, 2 * pi, 48, endpoint=False)]; return [P, H] if hole else [P]
def flat(polys, m, d, y):
    c = bpy.data.curves.new('d', 'CURVE'); c.dimensions, c.fill_mode, c.extrude, c.bevel_depth = '2D', 'BOTH', d, .03
    for Q in polys: s = c.splines.new('POLY'); s.points.add(len(Q) - 1); s.use_cyclic_u = True; [setattr(s.points[i], 'co', (p[0], p[1], 0, 1)) for i, p in enumerate(Q)]
    o = bpy.data.objects.new('d', c); bpy.context.collection.objects.link(o); o.location = (0, y, 0); o.rotation_euler = (pi / 2, 0, 0); c.materials.append(m); return o
def leaf():
    flat(arch(), vinyl('#D9465F', .35, .5), .1, -.14); torus((0, -.27, 3.45), .93, .11, brass(), (90, 0, 0)); [bx(q * .62, -.27, 1.3, .86, .08, 1.5, vinyl('#C23A52', .4, .4), .05) for q in (-1, 1)]; ball((1.12, -.42, 2.25), .13, brass())
def frame():
    g = random.Random(4); line([(-1.62, -.2, 0)] + [(math.cos(a) * 1.62, -.2, 3.55 + math.sin(a) * 1.62) for a in np.linspace(pi, 0, 30)] + [(1.62, -.2, 0)], .17, trim(), 10); bx(0, -.6, 0, 4.0, 1.3, .26, vinyl('#E9DCC4', .8), .05)
    for q in (-1, 1):
        line([(q * 2.0, 0, 4.7), (q * 2.0, -.45, 4.9), (q * 2.0, -.5, 4.65)], .05, dark_(), 6); ball((q * 2.0, -.5, 4.42), .2, M('#FFE7A6', .3, emit=1.2)); lathe([(0, 0), (.3, 0), (.4, .55), (.34, .55), (0, .5)], vinyl('#2C9C93', .4, .4), loc=(q * 2.12, -.75, .02))
        [ball((q * 2.12 + g.uniform(-.32, .32), -.75 + g.uniform(-.2, .2), .8 + g.uniform(-.05, .5)), g.uniform(.17, .26), vinyl(('#4DA657', '#3C9150', '#63B96A')[i % 3], .6, .1), seg=20) for i in range(14)]; [ball((q * 2.12 + g.uniform(-.34, .34), -1.0, .8 + g.uniform(0, .5)), .08, vinyl(('#FF7FA0', '#FFD84D')[i % 2], .5), seg=14) for i in range(6)]
def sign(): bx(0, 0, 0, 2.9, .16, .62, plank(), .08)
def roof():
    bx(0, -.35, -.2, 30, 1.0, .2, trim())
    for r_ in range(5):
        for i in range(-24, 25): ball((i * .64 + (r_ % 2) * .32, -.62 + r_ * .2, r_ * .3), .34, vinyl(('#D9553F', '#C94A38', '#E2654B')[(i + r_) % 3], .5, .25), (1, .5, .78))
def street():
    bx(0, -1, 0, 30, 3, 2.4, vinyl('#CFC6B8', .95, 0), .05); [bx(i * 1.6, -2.45, .1, 1.5, .12, 2.1, vinyl(('#DDD4C6', '#D3C9BA')[i % 2], .95, 0), .04) for i in range(-9, 10)]
def bricks(): [bx(i * .7 - .7, 0, 0, .52, .09, .22, vinyl(c, .85, .05), .04) for i, c in enumerate(('#EDB765', '#FFDFA6', '#F0A968'))]
def logo():
    f = bpy.data.fonts.load(os.environ['TITAN'])
    def row(w, z0, size, K):
        L = []
        for i, ch in enumerate(w): o = text(ch, (0, 0, 0), size, vinyl(K[i % len(K)], .22, .8), d=.13); o.data.font = f; o.data.bevel_depth = .06; o.data.bevel_resolution = 4; bpy.context.view_layer.update(); L.append((o, o.dimensions.x))
        x = -sum(q + .08 for _, q in L) / 2
        for i, (o, q) in enumerate(L):
            o.location = (x + q / 2, 0, z0 + .1 * math.sin(i * 2.1)); o.rotation_euler = (pi / 2, math.radians((-6, 5, -3, 6, -5, 4)[i % 6]), 0); b = text(o.data.body, (0, 0, 0), size, dark_(), d=.16); b.data.font = f; b.data.bevel_depth = .06; b.data.offset = .1; b.location = o.location + Vector((0, .24, 0)); b.rotation_euler = o.rotation_euler; x += q + .08
    row('Secret', 1.25, 2.2, ('#F2607A', '#FFC93C', '#5FC96B', '#4FB4F0', '#B07AF0', '#FF8A3C')); row('Friend', -1.05, 2.2, ('#4FB4F0', '#FF8A3C', '#F2607A', '#FFC93C', '#5FC96B', '#B07AF0'))
A = 240
S = kids.S; S.clear()
S.update(window=(window, A, -1.12, 1.12, -2.2, 1.4), curtain=(curtain, A, -.95, .08, -1.12, 1.12), rail=(rail, A, -.96, .96, -.08, .08), leaf=(leaf, 150, -1.6, 1.6, -.1, 5.15), frame=(frame, 150, -2.65, 2.65, -.2, 5.45), sign=(sign, 170, -1.55, 1.55, -.42, .42), roof=(roof, 150, 0, 3.84, -.32, 1.2), street=(street, 150, -.8, 2.4, -1.0, 1.25), bricks=(bricks, 150, -1.05, 1.05, -.18, .18), logo=(logo, 170, -4.6, 4.6, -2.3, 3.0))
if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1]); n = int(sys.argv[2]) if len(sys.argv) > 2 else 48; only = sys.argv[3].split(',') if len(sys.argv) > 3 else S; os.makedirs(out, exist_ok=True)
    for name in only: t = time.time(); shoot(out, name, 1, n); print(name, round(time.time() - t, 1), flush=True)
