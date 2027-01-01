"""Balloon Battle'ın iki dünyası (bpy 5.x): python worlds.py CIKTI meadow|desert day|sunset|night GENISLIK ORNEK
Solda kirpinin çayırı, sağda kaktüsün çölü; her bölümde ışık değişir (gündüz, gün batımı, gece). Yalnız yer çizilir, gökyüzünü oyun boyar.
Görüntü iki yarı ekran için kırpılır: önemli şey ortada ve altta durur, ön taraf kahramana boştur. Parçalar: ../crazy-weather/hill.py"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../crazy-weather']
import hill as H; from hill import *
W, HT, CZ = 13.6, 9.6, 3.45
def mushroom(x, y, s=1, c='#D8392E'):
    with G(x, y, 0, 0, s): lathe([(0, 0), (.24, 0), (.2, .3), (.17, .62), (0, .62)], M('#FFF3DC', .7)); lathe([(0, .5), (.55, .52), (.6, .6), (.5, .86), (.28, 1.04), (0, 1.1)], M(c, .35, coat=.6)); [ball((math.sin(a) * r_, -math.cos(a) * r_, z), .085, M('#FFFFFF', .6), (1, 1, .5), seg=14) for a, r_, z in ((0, .47, .8), (.9, .44, .86), (-.9, .44, .86), (.4, .2, 1.06), (-.5, .27, 1.02), (1.8, .47, .8), (-1.8, .47, .8))]
def meadow():
    g = noise_mix(mat('cim', lin('#7CC55C'), .95, sheen=.3), lin('#68B24B'), lin('#96D46C'), .5, 5, .3, .72, .4, 30); terrain(g, -26, 26, -26, 26); [hill(y, z0, a, c, 3 + i * 4, .8) for i, (y, z0, a, c) in enumerate(((34, 2.3, 1.0, '#8CC5D6'), (27, 1.6, .8, '#8FD09A'), (21, .9, .6, '#74C064')))]
    F = ('#F0902E', '#E8643A', '#F2B541'); E_ = ('#57AE4E', '#6BBF55', '#489B47')
    for a in ((-5.4, 6.4, 1.35, F, 1), (5.6, 7.0, 1.4, E_, 2), (-2.8, 11, 1.0, E_, 3), (3.0, 11.5, .95, F, 4)): leafy(*a)
    for a in ((-6.6, 10, 1.25, False, 1), (6.8, 11, 1.3, False, 2), (.3, 15, .9, False, 3)): fir(*a)
    house(1.0, 13.5, 2.2, 2.0, 1.5, '#F2D0B0', '#C0432F', lit=1.5, seed=2); fence(-7.5, -3.4, 5.2, s=.8); fence(3.6, 7.5, 5.2, s=.8); [bush(x, y, s, seed=i) for i, (x, y, s) in enumerate(((-4.2, 4.4, .75), (4.6, 4.2, .8), (-1.4, 6.8, .6)))]
    [mushroom(*a) for a in ((-5.6, 2.6, .95), (-5.0, 2.0, .6), (5.5, 2.2, 1.1), (4.9, 1.4, .6, '#F2A93B'), (6.1, 1.0, .7), (-6.1, .6, .75, '#F2A93B'))]; r = random.Random(4)
    for i in range(70):
        x, y = r.uniform(-7, 7), r.uniform(-7, 6); c = r.choice(('#FFFFFF', '#FFD35A', '#F58BA0', '#B79BF0')); k = r.uniform(.9, 1.4); [ball((x + math.cos(a) * .1 * k, y + math.sin(a) * .1 * k, .1), .07 * k, M(c, .6), (1, 1, .6), seg=10) for a in (0, 1.257, 2.513, 3.77, 5.03)]; ball((x, y - .01, .14), .055 * k, M('#F2A900', .6), seg=10)
def saguaro(x, y, s=1, seed=0):
    r = random.Random(seed); m = M(r.choice(('#4F9E5B', '#5BAA62', '#458F55')), .7); rb = lambda a: 1 + .1 * abs(math.cos(a * 5))
    def col(pts, w):
        for p, q in zip(pts, pts[1:]): line([p, tuple((a + b) / 2 for a, b in zip(p, q)), q], w, m, 8)
        [ball(p, w, m, seg=20) for p in pts]
    with G(x, y, 0, r.uniform(-20, 20), s): col([(0, 0, 0), (0, 0, 1.4), (0, 0, 2.6)], .3); col([(0, 0, 1.1), (.7, 0, 1.15), (.75, 0, 1.9)], .19); col([(0, 0, .8), (-.65, 0, .85), (-.7, 0, 1.45)], .17); ball((0, -.05, 2.95), .13, M('#F0569A', .6), (1.3, 1.3, .8))
def mesa(x, y, w, h, seed=1):
    r = random.Random(seed); C = ('#C9683C', '#D98650', '#B95A36', '#E39A62', '#C9683C'); z = 0
    for i in range(5):
        H_ = h * (.3, .16, .22, .12, .2)[i]; k = 1.25 - i * .1; n = 40; ph = r.uniform(0, 6); P = [(math.cos(a) * w * k * (1 + .07 * math.sin(3 * a + ph) + .035 * math.sin(11 * a)), math.sin(a) * w * k * .7 * (1 + .07 * math.cos(4 * a + ph))) for a in np.linspace(0, 2 * pi, n, endpoint=False)]; prism(P, H_ + .05, wood(C[i], .95, 0, .12, .5, 'x'), 'z', (x, y, z + H_ / 2), .1); z += H_
def rock(x, y, s, seed=0): r = random.Random(seed); [ball((x + r.uniform(-.4, .4) * s, y + r.uniform(-.2, .2) * s, .14 * s), r.uniform(.24, .42) * s, M(r.choice(('#C98A5E', '#B87850', '#D79C70')), .95), (1.2, .9, .75), (r.uniform(-20, 20), r.uniform(-20, 20), 0), 9) for _ in range(4)]
def palm(x, y, s=1):
    with G(x, y, 0, 0, s):
        line([(0, 0, 0), (.12, 0, 1.2), (.5, 0, 2.5)], [.17, .13, .1], raw('#A5744A', 'z'), 8); m = M('#4FA357', .6)
        for i in range(9): a = i * .698; A = np.array([[(.5 + math.cos(a) * u * 1.35 - math.sin(a) * v * .17 * math.sin(pi * min(1, u + .08)), math.sin(a) * u * 1.35 + math.cos(a) * v * .17 * math.sin(pi * min(1, u + .08)), 2.55 + .42 * math.sin(u * 2.2) - .75 * u * u - .05 * abs(v)) for v in (-1, 0, 1)] for u in np.linspace(0, 1, 12)]); kit.grid('yaprak', A, m).modifiers.new('t', 'SOLIDIFY').thickness = .02
        [ball((.5 + math.cos(a) * .12, -.1, 2.45), .1, M('#8A4A22', .6), seg=14) for a in (0, 2, 4)]
def desert():
    m = noise_mix(mat('kum', lin('#F0C07A'), .95, sheen=.2), lin('#E9B268'), lin('#F6CF90'), .6, 5, .3, .7, .25, 22); n, l, p = kit.nodes(m); tc = n.new('ShaderNodeTexCoord'); w = n.new('ShaderNodeTexWave'); w.inputs['Scale'].default_value, w.inputs['Distortion'].default_value, w.inputs['Detail'].default_value = 1.3, 6, 2; mp = n.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value = (0, 0, 1.3); b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = .35, .08; l.new(tc.outputs['Object'], mp.inputs['Vector']); l.new(mp.outputs[0], w.inputs['Vector']); l.new(w.outputs['Fac'], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal'])
    terrain(m, -26, 26, -26, 26); [hill(y, z0, a, c, 9 + i * 4, .9) for i, (y, z0, a, c) in enumerate(((34, 1.9, .9, '#D9A88C'), (27, 1.2, .8, '#E8B478'), (21, .7, .6, '#F0C07A')))]
    mesa(-6.4, 24, 2.7, 2.5, 1); mesa(6.2, 27, 3.2, 3.0, 2); mesa(.9, 33, 1.6, 2.2, 3)
    [saguaro(*a) for a in ((-5.4, 6.0, 1.15, 1), (5.8, 6.4, 1.3, 2), (-2.9, 11.5, .9, 3), (3.4, 12, .85, 4), (6.9, 11, 1.0, 5))]; palm(-6.4, 3.8, 1.05); palm(-5.6, 9.5, .95)
    prism([(math.cos(a) * 1.7, math.sin(a) * .75) for a in np.linspace(0, 2 * pi, 40, endpoint=False)], .03, mat('su', lin('#4FB4E0'), .05, coat=1), 'z', (-5.3, 3.0, .04), .01); [rock(*a) for a in ((-3.6, 2.7, .9, 1), (5.4, 2.4, 1.3, 2), (6.4, 1.0, .9, 3), (-6.3, .8, .9, 4), (2.6, 7.6, .8, 5))]
    for x, y, s in ((5.0, 1.1, .55), (-4.9, .9, .5), (6.1, 3.4, .6)): ball((x, y, .4 * s), .5 * s, M('#5BAA62', .7), (1, 1, 1.05), seg=24); [line([(x + math.sin(a) * .44 * s, y - math.cos(a) * .44 * s, z * s), (x + math.sin(a) * .62 * s, y - math.cos(a) * .62 * s, z * s + .05)], [.012, .004], M('#FFF8E2', .6), 2) for a in (-1.2, -.6, 0, .6, 1.2) for z in (.25, .5, .72)]; ball((x, y, .95 * s), .12 * s, M('#F0569A', .6), (1.2, 1.2, .8))
LT = dict(day=((.36, .6, 1), (.95, .93, .86), .85, 3.3, (1, .93, .82)), sunset=((.62, .5, .74), (1, .7, .5), .72, 2.9, (1, .62, .36)), night=((.13, .18, .46), (.26, .27, .5), .72, 1.1, (.6, .72, 1)))
if __name__ == '__main__':
    out, k, t, w, n = os.path.abspath(sys.argv[1]), sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]); os.makedirs(out, exist_ok=True); s = scene(w, n); s.view_settings.view_transform = 'Khronos PBR Neutral'; s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .06; s.render.film_transparent = True; random.seed(1)
    globals()[k](); s.render.resolution_x, s.render.resolution_y = w, round(w * HT / W)
    for m, p in GLOW.get('street', []): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = p * (.3, 1.6, 3)[('day', 'sunset', 'night').index(t)]
    daylight(*LT[t]); e = math.radians(EL); q = Vector((0, 0, CZ)); c = kit.camera(tuple(q + Vector((0, -math.cos(e), math.sin(e))) * DIST), tuple(q), lens=36 * DIST / W); c.data.clip_end = 300; s.camera = c
    s.render.filepath = f'{out}/{k}-{t}.png'; bpy.ops.render.render(write_still=True); print('bitti', k, t, flush=True)
