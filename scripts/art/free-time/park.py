"""Free Time Club parkı (bpy 5.x): python park.py CIKTI wide|tall GENISLIK ORNEK      logo: TITAN=titan.ttf python park.py CIKTI logo 1600 ORNEK
Çocuk ahşap sahnede durur; geniş ekranda sağ taraf sakin bırakılır, oyun tahtası oradadır. Manzara parçaları Sentence Train'indir."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../achoo', HERE + '/../train']
import land; from land import *
from bpy_extras.object_utils import world_to_camera_view as wcv
land.KY = 0
EL, DIST = 13, 46
VIEW = dict(wide=dict(w=17.6, h=9.9, cz=3.4), tall=dict(w=8.4, h=18.2, cz=.6))
def slab(R):
    lathe([(0, 0), (R + .1, 0), (R + .14, .06), (R + .1, .26), (R, .32), (0, .32)], c_('#D98B4A'), seg=128); torus((0, 0, .17), R + .12, .045, c_('#FFF3DA')); lathe([(0, .32), (R - .16, .32), (R - .16, .35), (0, .355)], M('#FFF0CF', .6, coat=.3), seg=96)
def tent(x, y, s=1, rot=0):
    with G(x, y, 0, rot, s):
        m, d = M('#FF9F3A', .8), M('#4B3B78', .9); prism([(-1.25, 0), (1.25, 0), (0, 1.75)], 2.3, m, loc=(0, 1.15, 0), b=.05); prism([(-.62, 0), (.62, 0), (0, 1.25)], .04, d, loc=(0, -.02, 0), b=.01)
        for q in (-1, 1): prism([(q * .62, 0), (q * .95, 0), (0, 1.38), (0, 1.22)], .05, M('#FFD08A', .8), loc=(0, -.06, 0), b=.01); line([(q * 1.2, -.05, .06), (q * 1.7, -.5, 0)], .02, '#FFF3DA', 2)
        cyl((0, -.05, 1.85), .035, .3, '#7A5230')
def ball_(x, y, r=.36): ball((x, y, r), r, M('#FFFFFF', .45, coat=.4)); [ball((x + r * .84 * u, y - r * .84 * math.sqrt(max(0, 1 - u * u - v * v)), r + r * .84 * v), r * .3, M('#2F6FC4', .5), seg=18) for u, v in ((0, .1), (.72, .35), (-.72, .35), (.45, -.62), (-.45, -.62), (0, .85))]
def kite(x, y, z, s=1):
    with G(x, y, z, 0, s):
        P4 = dict(t=(0, 1.1), r=(.75, .1), b=(0, -1.2), l=(-.75, .1)); C = (0, .1); rt = (0, math.radians(24), 0)
        for a, b_, c in (('t', 'r', '#F2607A'), ('r', 'b', '#FFC93C'), ('b', 'l', '#4FB4F0'), ('l', 't', '#5FC96B')): prism([C, P4[a], P4[b_]], .05, M(c, .6), b=.004).rotation_euler = rt
        T = [(-.5 - .3 * math.sin(k * .9) - k * .12, 0, -1.1 - k * .33) for k in range(8)]; line(T, .025, '#FFFFFF', 4); [ball(T[k], .11, M(c, .6), (1.7, .5, .8), seg=14) for k, c in ((2, '#F2607A'), (4, '#FFC93C'), (6, '#4FB4F0'))]
def cloud(x, y, z, s=1): [ball((x + a * s, y, z + b * s), r * s, glow('#FFFFFF', .85, 'street'), (1, .5, .9), seg=30) for a, b, r in ((-1, 0, .5), (-.4, .22, .7), (.35, .12, .62), (.95, -.05, .42), (0, -.12, .6))]
def swing(x, y, s=1):
    with G(x, y, 0, 0, s):
        w = c_('#E8604C'); [line([(q * 1.5, d, 0), (q * 1.35, .5, 2.6)], .08, w, 2) for q in (-1, 1) for d in (-.3, 1.3)]; cyl((0, .5, 2.6), .08, 3.0, w, (0, 90, 0))
        for q in (-.62, .62): [line([(q + e, .5, 2.6), (q + e, .4, .75)], .022, '#FFF3DA', 2) for e in (-.25, .25)]; box((q, .4, .72), (.66, .32, .07), c_('#FFC93C'), b=.03)
def deck(x, y, rot=0, s=1):
    with G(x, y, .16, rot, s): box((0, 0, .06), (1.5, .42, .07), M('#7A5BD0', .5, coat=.4), b=.03); [cyl((q * .5, e, -.04), .1, .09, M('#F2607A', .4), (90, 0, 0)) for q in (-1, 1) for e in (-.17, .17)]
def books(x, y): [box((x + d, y, .09 + i * .17), (.95, .66, .15), M(c, .6), (0, 0, 0), .03) for i, (c, d) in enumerate((('#4FB4F0', 0), ('#F2607A', .06), ('#FFC93C', -.05)))]
def flower(x, y, c, k=1):
    [ball((x + math.cos(a) * .1 * k, y + math.sin(a) * .1 * k, .1), .07 * k, M(c, .6), (1, 1, .6), seg=10) for a in (0, 1.257, 2.513, 3.77, 5.03)]; ball((x, y - .01, .14), .055 * k, M('#F2A900', .6), seg=10)
P_ = {}
def pt(n, *p): P_[n] = p
def park(v):
    wide = v == 'wide'; r = random.Random(5); ground('#7CC55C', '#6BB84F', '#94D26A', '#56A345', seed=2, n=0); F = ('#FFC93C', '#F2607A', '#5FC96B', '#4FB4F0', '#FF8A3C', '#B07AF0')
    hills(('#8CC8B4', '#84C98A', '#74BF60'), seed=4)
    if wide:
        with G(-5.0, 0): slab(1.95)
        pt('feet', -5.0, 0, .35); pt('unit', -4.0, 0, .35)
        for X, y, s, k in ((-9.6, 7, 1.5, 0), (-7.6, 9, 1.25, 1), (9.2, 6.5, 1.6, 0), (7.4, 10, 1.2, 2), (-2.6, 11.5, 1.05, 0), (4.6, 12.5, 1.0, 1)): toytree(X, y, 0, s, r.choice(WOODS), k)
        tent(6.3, 7.6, .95, -14); swing(.6, 9.6, .85); fence(-11, 11, 13.4, s=.9); [bush(X, y, s, seed=i) for i, (X, y, s) in enumerate(((-8.9, 3.4, .9), (9.0, 3.2, .95), (3.4, 11.4, .7), (-3.6, 9.2, .7)))]
        kite(2.9, 9, 5.1, .8); cloud(-1.6, 26, 2.4, 1.3); cloud(8.2, 26, 1.9, 1.1); cloud(-9.6, 26, 2.2, 1.1)
        ball_(-2.25, -1.2, .42); deck(-7.6, -1.4, 16, .9); books(8.05, -3.3); flags((-9.4, 3, 7.7), (9.4, 3, 7.7), 1.0, 26, F)
        for i in range(30):
            x, y = r.uniform(-9, 9), r.uniform(-5, 5); c = r.choice(('#FFFFFF', '#FFD35A', '#F58BA0')); (x + 5) ** 2 + y * y > 7 and flower(x, y, c, r.uniform(1, 1.4))
    else:
        slab(1.95); pt('feet', 0, 0, .35); pt('unit', 1, 0, .35)
        for X, y, s, k in ((-4.6, 7, 1.5, 0), (4.7, 6.5, 1.5, 0), (-2.9, 10, 1.1, 1), (3.0, 11, 1.1, 2)): toytree(X, y, 0, s, r.choice(WOODS), k)
        tent(2.7, 6.6, .7, -14); fence(-7, 7, 13.4, s=.9); bush(-3.7, 3.4, .8, seed=1); bush(3.9, 2.8, .8, seed=2); kite(2.4, 9, 7.6, .75); cloud(-2.2, 26, 2.8, 1.1); cloud(1.0, 26, 5.6, .9); flags((-5, 3, 7.9), (5, 3, 7.9), .8, 14, F); ball_(2.7, -1.3, .4); deck(-2.7, -1.5, 16, .8)
        for i in range(34):
            x, y = r.uniform(-4.4, 4.4), r.uniform(-24, 4); c = r.choice(('#FFFFFF', '#FFD35A', '#F58BA0')); x * x + y * y > 7 and flower(x, y, c, r.uniform(1, 1.4))
def logo():
    f = bpy.data.fonts.load(os.environ['TITAN']); K = ('#FFC93C', '#F2607A', '#5FC96B', '#4FB4F0', '#FF8A3C', '#B07AF0'); dark = wood('#23415C', .4, .5); n = 0
    for row, z0, size in (('Free Time', 1.05, 2.0), ('Club', -1.15, 2.3)):
        L = []
        for ch in row:
            if ch == ' ': L.append((None, .55)); continue
            o = text(ch, (0, 0, 0), size, wood(K[n % 6], .2, .9, .03), d=.13); o.data.font = f; o.data.bevel_depth = .06; o.data.bevel_resolution = 4; bpy.context.view_layer.update(); L.append((o, o.dimensions.x)); n += 1
        x = -sum(w + .1 for _, w in L) / 2
        for i, (o, w) in enumerate(L):
            if o:
                o.location = (x + w / 2, 0, z0 + .09 * math.sin(i * 1.9)); o.rotation_euler = (pi / 2, math.radians((-6, 4, -3, 5, -5, 6)[i % 6]), 0)
                b = text(o.data.body, (0, 0, 0), size, dark, d=.16); b.data.font = f; b.data.bevel_depth = .06; b.data.offset = .1; b.location = o.location + Vector((0, .24, 0)); b.rotation_euler = o.rotation_euler
            x += w + .1
    ball((3.35, 0, -1.2), .0001, '#FFFFFF')
    for q, c in ((-1, '#E8344E'), (1, '#E8344E')):
        P = [(16 * math.sin(t) ** 3 / 17 * .75, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 17 * .75) for t in np.linspace(0, 2 * pi, 60, endpoint=False)]
        prism(P, .3, M(c, .35, coat=.6), loc=(q * 3.6, 0, -1.05), b=.12).rotation_euler = (0, math.radians(q * 12), 0)
if __name__ == '__main__':
    out, v, w, n = os.path.abspath(sys.argv[1]), sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); os.makedirs(out, exist_ok=True); s = scene(w, n); s.view_settings.view_transform = 'Khronos PBR Neutral'; s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .06; random.seed(1)
    if v == 'logo':
        q = dict(w=11.4, h=5.6); logo(); s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = w, round(w * q['h'] / q['w'])
        sky((.92, .95, 1), (.98, .86, .78), .72); sun((math.radians(46), math.radians(-14), math.radians(-24)), 2.7, .3, (1, .95, .87))
        d = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', d); bpy.context.collection.objects.link(c); c.location, c.rotation_euler = (0, -20, .1), (pi / 2, 0, 0); d.type = 'ORTHO'; d.ortho_scale = q['w']; s.camera = c
    else:
        q = VIEW[v]; park(v); s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = w, round(w * q['h'] / q['w'])
        for m, p in GLOW.get('street', []): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = p
        daylight(s=.95, sp=3.0); e = math.radians(EL); t = Vector((0, 0, q['cz'])); c = kit.camera(tuple(t + Vector((0, -math.cos(e), math.sin(e))) * DIST), tuple(t), lens=36 * DIST / max(q['w'], q['h'])); c.data.sensor_fit = 'AUTO'; c.data.clip_end = 300; s.camera = c
        bpy.context.view_layer.update(); H = s.render.resolution_y; f = lambda p: [round(p.x * w), round((1 - p.y) * H)]; a, b = (f(wcv(s, c, Vector(P_[k]))) for k in ('feet', 'unit')); json.dump(dict(w=w, h=H, feet=a, u=b[0] - a[0]), open(f'{out}/{v}.json', 'w'))
    s.render.filepath = f'{out}/{v}.png'; bpy.ops.render.render(write_still=True); print('bitti', v, flush=True)
