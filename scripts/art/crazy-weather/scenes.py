"""Crazy Weather'ın öteki yerleri; hill.py çeker: python hill.py CIKTI school|rain|windy|beach|party|night wide|tall GENISLIK ORNEK
Kamera, çocukların yeri ve ölçü tepeyle aynıdır (P_['feet'], P_['unit'], P_['cock']). Geniş ekranda sağ taraf askınındır: önünde büyük şey durmaz."""
def build(k, wide, H):
    G_ = globals(); [G_.setdefault(n, v) for n, v in H.items() if not n.startswith('__')]; global r; r = random.Random(11)
    P_['feet'] = (-4.85, 0, 0) if wide else (0, 0, 0); P_['unit'] = (P_['feet'][0] + 1, 0, 0); {'school': school_, 'rain': rain_, 'windy': windy_, 'beach': beach_, 'party': party_, 'night': night_}[k](wide)
def grass(a='#7CC55C', b='#6BB84F', c='#94D26A', y0=-26): terrain(noise_mix(mat('cim', lin(a), .95, sheen=.3), lin(b), lin(c), .5, 5, .3, .72, .4, 30), -26, 26, y0, 26)
def far(cs, peaks=None, snow=.35):
    for i, (y, z0, a, c) in enumerate(((34, 2.2, 1.0, cs[0]), (27, 1.5, .8, cs[1]), (21, .9, .6, cs[2]))): hill(y, z0, a, c, 5 + i * 4, .8)
    for i, (x, h, R_) in enumerate(peaks or ()): peak(x, 40, 0, R_, h, '#8AA0B4', snow, i + 2)
def pole_(x, y, z, r_=.09, c='#F3D9A6'): cyl((x, y, z / 2), r_, z, wood(c, .5, .3)); P_['cock'] = (x, y, z)
def blossom(x, y, s, seed=0): leafy(x, y, s, ('#F7B6CE', '#F9CBDB', '#F39DBE', '#FCE3EB'), seed)
def posy(x, y, c, k=1): [ball((x + math.cos(a) * .1 * k, y + math.sin(a) * .1 * k, .1), .07 * k, M(c, .6), (1, 1, .6), seg=10) for a in (0, 1.257, 2.513, 3.77, 5.03)]; ball((x, y - .01, .14), .055 * k, M('#F2A900', .6), seg=10)
def posies(n, wide, cs, y0=-6, y1=5, x1=None):
    X = x1 or (9 if wide else 4.4)
    for i in range(n):
        x, y = r.uniform(-X, X), r.uniform(y0 if wide else -26, y1)
        if (x - P_['feet'][0]) ** 2 / 9 + y * y > 1: posy(x, y, r.choice(cs), r.uniform(1, 1.5))
def path(x0, w0, x1, w1, y1, m): prism([(x0 - w0, -2.2), (x0 - w0 * .5, -2.5), (x0 + w0 * .5, -2.5), (x0 + w0, -2.2), (x1 + w1, y1), (x1 - w1, y1)], .08, m, 'z', b=.02)
def bus_(x, y, s=1, c='#F7B32B'):
    with G(x, y, 0, 0, s):
        m, d, w = c_(c), M('#2B3346', .5), M('#BFE3F5', .1, coat=.6); box((0, 0, 1.25), (4.4, 1.7, 1.6), m, b=.22); box((0, 0, 1.95), (4.1, 1.72, .5), m, b=.2); box((0, -.02, .62), (4.46, 1.76, .16), d, b=.05); box((0, -.88, 1.02), (4.3, .04, .08), d, b=.01)
        [box((-1.45 + i * .8, -.86, 1.62), (.62, .06, .52), w, b=.04) for i in range(4)]; box((1.75, -.86, 1.3), (.56, .06, 1.15), w, b=.04); [(cyl((q, -.78, .42), .42, .26, d, (90, 0, 0), .06), cyl((q, -.92, .42), .2, .06, M('#D8DEE6', .3, .8), (90, 0, 0), .02)) for q in (-1.4, 1.3)]; ball((2.2, -.5, .85), .12, glow('#FFF2C0', .8, 'street')); ball((-2.2, -.5, .85), .1, M('#E2463A', .3))
def school_(wide):
    """İlkbahar sabahı: okulun önü, çiçek açmış ağaçlar, servis."""
    grass('#7FCB5E', '#6DBD50', '#9ADB72'); far(('#9CC9DF', '#9BD0A4', '#86C76C'), ((-12, 3, 6), (9, 3.4, 6.5)) if wide else ((-4, 6, 5.5), (4.2, 7, 6))); cx, y, s = (2.4, 6.4, 1.0) if wide else (.2, 8.2, .98); path(cx - (1.4 if wide else 0), 1.35 if wide else 1.3, cx, .85, y - .5, wood('#E3C79A', .8, 0, .12))
    school(cx, y, s, False, 6.0 if wide else 6.6); [box((cx - .2 * s, y - 1.35 * s - i * .26, .22 - i * .08), (2.0 * s + i * .3, .34, .18), wood('#E9DCC4', .7, .1), b=.03) for i in range(3)]
    if wide:
        fence(-11.5, -2.2, 5.6, s=.85); fence(6.6, 12, 5.6, s=.85); bus_(-7.2, 7.6, .82); [blossom(*a) for a in ((-10.2, 4.8, 1.05, 1), (-3.0, 8.8, .95, 2), (9.0, 5.0, 1.2, 3), (6.9, 9.4, 1.0, 4))]; [fir(*a) for a in ((-12.6, 11, 1.2, False, 1), (12, 10, 1.3, False, 2), (-4.8, 14, .9, False, 3))]; [bush(x, y_, s_, seed=i) for i, (x, y_, s_) in enumerate(((-9.4, 2.6, .8), (8.9, 2.2, .85), (-.9, 4.8, .65), (5.9, 4.6, .65)))]
        lampost(-1.5, 3.9, False, .9)
    else: fence(-6, -1.6, 6.6, s=.8); fence(2.1, 6, 6.6, s=.8); [blossom(*a) for a in ((-3.7, 5.6, 1.15, 1), (3.9, 5.2, 1.2, 3))]; bus_(-3.8, 12, .62); bush(-3.4, 3.0, .7, seed=1); bush(3.6, 2.8, .75, seed=2)
    posies(42 if wide else 60, wide, ('#FFFFFF', '#FFD35A', '#F58BA0', '#C99BF0'))
def rain_(wide):
    """Sonbahar yağmuru: ıslak yol, su birikintileri, durak ve ışıklı evler."""
    grass('#6F9A57', '#5F8A4C', '#8AA65C', 5.4); far(('#7E93AC', '#7A9A93', '#6E935F')); wet = mat('yol', lin('#59677D'), .16, coat=.7); n, l, p = kit.nodes(wet); tc = n.new('ShaderNodeTexCoord'); no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value, no.inputs['Detail'].default_value = 14, 5; bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = .25, .03; l.new(tc.outputs['Object'], no.inputs['Vector']); l.new(no.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], p.inputs['Normal'])
    box((0, -10.8, .0), (60, 27, .12), wet, b=.01); box((0, 2.95, .1), (60, .34, .24), wood('#C9CED6', .5, .3), b=.05); box((0, 4.3, .06), (60, 2.4, .16), wood('#A9AFBB', .4, .4), b=.02); [box((x, 4.3, .15), (.03, 2.4, .02), '#7F8796', b=0) for x in np.arange(-14, 14, 1.1)]
    pud = mat('su', lin('#8FB2D6'), .03, coat=1, spec=1); [prism([(math.cos(a) * w * (1 + .16 * math.sin(3 * a + i)), math.sin(a) * d * (1 + .14 * math.cos(2 * a + i))) for a in np.linspace(0, 2 * pi, 40, endpoint=False)], .02, pud, 'z', (x, y, .07), b=.006) for i, (x, y, w, d) in enumerate(((-8.0, -2.0, 1.3, .7), (-1.4, -1.4, 1.4, .6), (3.4, -3.0, 1.9, .9), (7.6, .6, 1.4, .6), (-4.9, 1.9, 1.2, .4), (2.2, 1.7, .9, .35)) if wide else ((-2.6, -2.4, 1.2, .9), (2.4, -5, 1.4, 1.2), (-1.5, -11, 1.8, 1.8), (2.6, -17, 1.5, 1.8), (-2.6, -21, 1.4, 1.6), (3.0, 1.6, .9, .5)))]
    F = ('#D98A34', '#C9652F', '#B84A2C', '#D9AE3C'); L = ((-9.6, 9.2, 3.0, '#C7D8EA', '#3F6FA8', 1), (-5.4, 9.8, 2.8, '#EBC9A6', '#A8483C', 2), (-1.2, 9.2, 3.0, '#E3B7BF', '#6A5AA0', 3), (3.6, 9.6, 3.2, '#CFE0C4', '#4E7A5B', 4), (8.6, 9.2, 3.2, '#EFD9A0', '#8A4A3A', 5)) if wide else ((-3.1, 9.6, 2.9, '#EBC9A6', '#A8483C', 2), (3.2, 9.8, 2.9, '#C7D8EA', '#3F6FA8', 1))
    for x, y, w, a, b, sd in L: house(x, y, w, 2.4, 2.6, a, b, lit=2.4, floors=2, rh=1.35, seed=sd)
    [lampost(x, 4.7, True, 1.05) for x in ((-7.5, -.9, 5.9) if wide else (-3.3, 3.4))]
    [o.is_holdout for o in ()]; [leafy(x, y, s, F, sd) for x, y, s, sd in (((-11.0, 6.0, 1.1, 1), (-3.3, 7.0, .85, 2), (10.8, 6.2, 1.2, 3)) if wide else ((-4.6, 6.2, 1.05, 1), (4.7, 6.4, 1.05, 2)))]
    if wide:   # durak
        with G(8.2, 4.9, .1, 0, .95): g = M('#BFE0F2', .08, coat=.6, glass=.4); [cyl((q * 1.25, .3, 1.1), .05, 2.2, M('#E2463A', .4, .3)) for q in (-1, 1)]; box((0, .35, 1.25), (2.4, .04, 1.6), g, b=.01); box((0, 0, 2.25), (2.9, 1.3, .12), c_('#E2463A'), b=.05); [box((0, .1 + i * .13, .55), (1.9, .1, .06), raw('#B97A42'), b=.02) for i in range(3)]; [box((q * .8, .2, .28), (.07, .36, .5), M('#3B4658', .5), b=.01) for q in (-1, 1)]
        pole_(1.2, 5.9, 5.3)
    else: pole_(0, 6.8, 6.4)
    for i in range(110 if wide else 130): x, y = r.uniform(-10, 10) if wide else r.uniform(-4.6, 4.6), r.uniform(-7, 5) if wide else r.uniform(-27, 5); o = prism([(math.cos(a) * .15 * (1 + .35 * math.cos(3 * a)), math.sin(a) * .11 * (1 + .35 * math.cos(3 * a))) for a in np.linspace(0, 2 * pi, 18, endpoint=False)], .012, M(r.choice(F), .4, coat=.4), 'z', b=0); o.location = (x, y, .1 if y < 2.8 else .18); o.rotation_euler = (0, 0, r.uniform(0, 6))
def flag(x, y, h, c, s=1):
    line([(x, y, 0), (x + .05, y, h * .6), (x + .16, y, h)], [.05, .045, .035], '#FFFFFF', 5); A = np.array([[(x + .15 + u * 1.5 * s, y + .16 * math.sin(u * 7 + v), h - .12 - v * .85 * s * (1 - .25 * u) + .16 * math.sin(u * 5.5) * u - .06 * u) for v in np.linspace(0, 1, 8)] for u in np.linspace(0, 1, 26)]); kit.grid('bayrak', A, M(c, .75)).modifiers.new('t', 'SOLIDIFY').thickness = .025
def lean(x, y, s, cs, seed=0):
    """Rüzgârda yana yatan ağaç."""
    g = random.Random(seed); line([(x, y, 0), (x + .12 * s, y, 1.0 * s), (x + .5 * s, y, 2.0 * s)], [.2 * s, .16 * s, .1 * s], raw('#7A4F2C', 'z'), 8); [ball((x + (.95 + g.uniform(-.75, 1.05)) * s, y + g.uniform(-.4, .4) * s, (2.4 + g.uniform(-.55, .55)) * s), g.uniform(.24, .42) * s, M(g.choice(cs), .9), (1.35, .9, .72), (0, -12, 0), 18) for _ in range(44)]
def slide_(x, y, s=1, rot=0):
    with G(x, y, 0, rot, s):
        b, w = M('#F2B23A', .3, coat=.6), M('#2F7FD6', .4, coat=.4); [cyl((q * .45, e, 1.05), .06, 2.1, w) for q in (-1, 1) for e in (.2, 1.0)]; box((0, .6, 1.72), (1.1, 1.0, .1), M('#E2463A', .4, coat=.4), b=.03); [box((0, 1.12, .3 + i * .34), (.8, .08, .07), w, b=.02) for i in range(4)]; prism([(-.8, 0), (.8, 0), (0, .75)], 1.15, M('#E2463A', .4, coat=.4), loc=(0, .6, 2.15), b=.05); [cyl((q * .5, e, 1.95), .045, .55, w) for q in (-1, 1) for e in (.15, 1.05)]
        A = np.array([[(u * .42, .1 - t * 2.4, 1.76 * (1 - t) ** 1.25 + .1 + .16 * abs(u) ** 3 + .05) for t in np.linspace(0, 1, 26)] for u in np.linspace(-1.05, 1.05, 14)]); kit.grid('kay', A, b).modifiers.new('t', 'SOLIDIFY').thickness = .05
def swings(x, y, s=1):
    with G(x, y, 0, 0, s):
        w = M('#7A5BD0', .4, coat=.5); [line([(q * 1.7, d, 0), (q * 1.5, .5, 2.7)], .08, w, 3) for q in (-1, 1) for d in (-.35, 1.35)]; cyl((0, .5, 2.7), .08, 3.3, w, (0, 90, 0))
        for q in (-.7, .7): [line([(q + e, .5, 2.7), (q + e + .55, .45, .95)], .022, '#FFF3DA', 2) for e in (-.25, .25)]; box((q + .56, .45, .93), (.68, .34, .08), M('#FFC93C', .5), (0, -18, 0), .03)
def windy_(wide):
    """Rüzgârlı okul bahçesi: her şey sağa yatar."""
    grass('#A3BF58', '#93B04C', '#C3C866'); far(('#9FB4C2', '#A9BE8C', '#A9B65A'), ((-11, 2.8, 6), (8, 3.6, 6.8)) if wide else ((-4, 6, 5.5), (4.4, 6.8, 6))); F = ('#EFA63A', '#E8893A', '#E0C045', '#C9B94A'); FL = ('#E2463A', '#2F7FD6', '#FFC93C', '#5FC96B')
    if wide:
        school(2.6, 11.5, .8, False, 5.0); [lean(*a) for a in ((-10.3, 5.6, 1.15, F, 1), (-2.6, 9.0, .95, F, 2), (8.6, 7.2, 1.2, F, 3))]; swings(-6.4, 7.6, .82); slide_(-.6, 6.2, .86, -24); [flag(x, 8.6, h, c) for x, h, c in ((4.9, 4.2, FL[0]), (6.5, 4.6, FL[1]))]; fence(-12, 12, 13.2, s=.9); [bush(x, y, s, seed=i, fl=('#FFFFFF', '#FFC93C')) for i, (x, y, s) in enumerate(((-9.2, 2.4, .8), (9.2, 2.4, .9)))]
        box((5.2, 4.6, .12), (3.0, 1.9, .24), raw('#C98B4E'), b=.04); box((5.2, 4.6, .2), (2.7, 1.6, .14), M('#F0D9A2', .95), b=.03); lathe([(0, 0), (.22, 0), (.3, .46), (0, .46)], M('#E2463A', .4), loc=(5.9, 4.3, .26)); ball((4.5, 4.4, .42), .24, M('#4FB4F0', .4, coat=.4))
    else: school(.2, 11.5, .86, False, 5.9); lean(-4.4, 5.8, 1.15, F, 1); lean(3.2, 6.6, 1.0, F, 3); swings(-2.6, 7.8, .66); slide_(2.7, 5.4, .66, -20); fence(-6, 6, 13.2, s=.9); bush(-3.6, 2.6, .7, seed=1)
    for i in range(150 if wide else 180): x, y = r.uniform(-10, 10) if wide else r.uniform(-4.6, 4.6), r.uniform(-7, 7) if wide else r.uniform(-27, 6); o = prism([(math.cos(a) * .15 * (1 + .35 * math.cos(3 * a)), math.sin(a) * .11 * (1 + .35 * math.cos(3 * a))) for a in np.linspace(0, 2 * pi, 18, endpoint=False)], .012, M(r.choice(F), .8), 'z', b=0); o.location = (x, y, .05); o.rotation_euler = (r.uniform(-.5, .5), r.uniform(-.5, .5), r.uniform(0, 6))
def parasol(x, y, cs, s=1, tilt=9):
    with G(x, y, 0, 0, s, ry=tilt):
        cyl((0, 0, 1.4), .05, 2.8, c_('#FFFFFF')); [kit.grid('sem', np.array([[(math.cos(t) * q * 1.6, math.sin(t) * q * 1.6, 3.0 - q * q * .75 - .05 * abs(math.sin(t * 4)) * q) for q in np.linspace(0, 1, 10)] for t in np.linspace(k * pi / 4, (k + 1) * pi / 4, 7)]), M(cs[k % 2], .7)).modifiers.new('s', 'SOLIDIFY') for k in range(8)]; ball((0, 0, 3.04), .1, c_(cs[0]))
def castle(x, y, s=1):
    with G(x, y, 0, 0, s):
        m = noise_mix(mat('kale', lin('#E3BE7E'), .95), lin('#DDB673'), lin('#EFCF95'), 5, 5, .3, .7, .5, 40); [(cyl((a, b, .5), .3, 1.0, m, seg=28), cyl((a, b, 1.18), .34, .4, m, r2=.02, seg=28)) for a in (-.75, .75) for b in (-.3, .5)]; box((0, .1, .36), (1.5, .8, .72), m, b=.04); [box((-.5 + i * .33, -.3, .8), (.18, .16, .18), m, b=.02) for i in range(4)]; prism([(-.2, 0), (.2, 0), (.2, .3), (0, .46), (-.2, .3)], .1, M('#A8793E', .9), loc=(0, -.32, 0), b=.01); line([(.75, -.3, 1.35), (.75, -.3, 1.85)], .02, '#FFFFFF', 3); prism([(0, 0), (.36, -.11), (0, -.24)], .02, M('#E2463A', .7), loc=(.76, -.3, 1.84), b=0)
def beach_(wide):
    """Yaz: kumsal, deniz, fener."""
    sand = noise_mix(mat('kum', lin('#F0D69E'), .95), lin('#E8CA8C'), lin('#F8E3B4'), .7, 6, .3, .7, .45, 34); terrain(sand, -26, 26, -26, 9.2, amp=.32); water(8.6, 60, '#1F9FCB', '#4FC4DA', .05, False, 3); water(8.6, 24, '#1F9FCB', '#63D2DE', .06, True, 3); [(lambda i: (setattr(i['Coat Weight'], 'default_value', .15), setattr(i['Roughness'], 'default_value', .45)))(m.node_tree.nodes['Principled BSDF'].inputs) for m in bpy.data.materials if m.name.startswith('su')]; [box((0, 8.55 - i * .42, .06 - i * .012), (90, .16, .05), M('#FFFFFF', .7), b=.02) for i in range(2)]
    [(ball((x, 44, -1), 5 * s, wood('#7CC08A', .8, 0, .1), (1.7, .6, .55))) for x, s in (((-13, 1), (4, .8), (15, 1.1)) if wide else ((-5, .8), (6, 1)))]
    lx, ly, lz, ls = (2.9, 14, -.1, 1.15) if wide else (.3, 14, -.1, 1.3)
    with G(lx, ly, lz, 0, ls):
        ball((0, 0, -.1), 2.0, wood('#A99C8E', .85, 0, .15), (1.4, 1, .5)); z = .7; [lathe([(.78 - i * .07, i * .7), (.78 - (i + 1) * .07, (i + 1) * .7)], c_('#E0433F' if i % 2 == 0 else '#FFFFFF', 'z'), loc=(0, 0, z)) for i in range(5)]
        cyl((0, 0, z + 3.56), .62, .14, c_('#FFF3DA')); cyl((0, 0, z + 3.92), .3, .6, glow('#FFE9A8', 1.4, 'street')); lathe([(.5, 0), (.12, .45), (0, .5)], c_('#E0433F'), loc=(0, 0, z + 4.2)); 
    P_['cock'] = (lx, ly, lz + ls * 5.35)
    if wide:
        sail(-7.2, 17, 0, 1.3, '#E0433F'); sail(-1.0, 22, 0, 1.2, '#F0822E', '#FFE9B8'); sail(8.6, 18, 0, 1.4, '#7A5BB0'); palm(-9.6, 4.2, 1.35, .7); palm(9.2, 4.6, 1.4, -.6); palm(-2.2, 7.4, 1.0, .5); parasol(7.0, 5.6, ('#2F7FD6', '#FFFFFF'), .95); box((8.3, 4.6, .1), (1.9, .9, .06), M('#FFC93C', .9), (0, 0, 8), .02); castle(.1, 4.4, .82)
        for i, c in enumerate(('#F06A7A', '#FFD35A', '#5BB8E8')):
            with G(-8.2 + i * 1.55, 7.6, 0, 0, 1.15): box((0, .5, .85), (1.15, 1.0, 1.5), c_(c, 'z'), b=.03); [box((-.38 + k * .25, -.02, .85), (.1, .03, 1.45), c_('#FFFFFF', 'z'), b=.005) for k in range(4)]; prism([(-.75, 0), (.75, 0), (0, .6)], 1.2, c_('#FFFFFF'), loc=(0, .5, 1.6), b=.03); door(0, -.03, .1, .42, 1.0, '#FFFFFF', c)
        ball((-8.2, -1.8, .4), .4, M('#FFFFFF', .4, coat=.4)); [ball((-8.2 + a, -1.8 - .24, .4 + b), .22, M(c, .4), (1, .7, 1), seg=20) for a, b, c in ((-.14, .13, '#E0433F'), (.16, -.06, '#2F7FD6'))]
    else: sail(-3.0, 18, 0, 1.2, '#E0433F'); sail(3.4, 20, 0, 1.2, '#F0822E', '#FFE9B8'); palm(-4.1, 4.6, 1.4, .5); palm(4.2, 5.0, 1.4, -.5); parasol(3.2, 6.4, ('#2F7FD6', '#FFFFFF'), .8); castle(-2.7, 5.2, .62)
    for i in range(26 if wide else 34): x, y = r.uniform(-9, 9) if wide else r.uniform(-4.4, 4.4), r.uniform(-6, 5) if wide else r.uniform(-26, 5); c = r.choice(('#F08A6A', '#F7B7C8', '#FFFFFF')); (i % 2 and [ball((x + math.cos(a) * .11, y + math.sin(a) * .11, .06), .075, M(c, .7), (1, 1, .5), seg=8) for a in np.linspace(0, 2 * pi, 5, endpoint=False)]) or ball((x, y, .05), .11, M(c, .5), (1.2, .9, .5), seg=12)
def balloons(x, y, z, cs, s=1): 
    for i, c in enumerate(cs): a = (i - (len(cs) - 1) / 2) * .5; p = (x + a * s, y + .1 * (i % 2), z + (.35 if i % 2 else 0) * s); ball(p, .42 * s, M(c, .12, coat=1), (1, 1, 1.18), seg=36); lathe([(.07 * s, 0), (0, .09 * s)], M(c, .3), loc=(p[0], p[1], p[2] - .56 * s)); line([(p[0], p[1], p[2] - .54 * s), (x + a * .5 * s, y, z - 1.3 * s), (x, y, max(.3, z - 2.4 * s))], .014, '#FFFFFF', 3)
def table(x, y, s=1, lit=False):
    with G(x, y, 0, 0, s):
        box((0, 0, .98), (3.2, 1.2, .1), M('#FFFFFF', .85), b=.03); A = np.array([[(-1.62 + u * 3.24, -.62 - .05 * math.sin(u * 40) * v, 1.0 - v * .6 - .08 * abs(math.sin(u * pi * 5)) * v) for v in np.linspace(0, 1, 8)] for u in np.linspace(0, 1, 120)]); kit.grid('ortu', A, M('#F58BB0', .85)); [cyl((q * 1.4, .3, .5), .06, 1.0, raw('#A66A38')) for q in (-1, 1)]
        for i, (R0, z, c) in enumerate(((.55, 1.04, '#FFF3E0'), (.38, 1.36, '#F9B6CC'), (.23, 1.64, '#FFF3E0'))): lathe([(0, 0), (R0, 0), (R0 + .02, .05), (R0, .3), (0, .32)], M(c, .5, coat=.3), loc=(0, 0, z)); torus((0, 0, z + .3), R0 - .02, .05, M('#FFFFFF', .5)); [ball((math.cos(a) * R0, math.sin(a) * R0, z + .1), .05, M('#E2463A', .3, coat=.6), seg=12) for a in np.linspace(0, 2 * pi, 9, endpoint=False)]
        [(cyl((a, -.02, 2.08), .025, .24, M(c, .5)), ball((a, -.02, 2.26), .05, glow('#FFD27A', 5 if lit else 2.4, 'street'), (1, 1, 1.5), seg=12)) for a, c in ((-.1, '#4FB4F0'), (.02, '#FFC93C'), (.13, '#5FC96B'))]
        for q, c in ((-1.15, '#4FB4F0'), (1.12, '#FFC93C')): box((q, .1, 1.24), (.5, .5, .44), M(c, .5), b=.03); box((q, .1, 1.25), (.52, .1, .46), M('#E2463A', .5), b=.01); [ball((q + e * .1, .1, 1.53), .1, M('#E2463A', .5), (1.3, .6, .8), (0, e * 20, 0), 16) for e in (-1, 1)]
def tent_(x, y, s=1, lit=0):
    with G(x, y, 0, 0, s):
        c, d = M('#5FA8E8', .8), M('#FFF3DA', .85); prism([(-1.7, 0), (1.7, 0), (0, 2.3)], 2.4, c, loc=(0, 1.2, 0), b=.06); prism([(-.95, 0), (.95, 0), (0, 1.75)], .05, glow('#FFCF87', lit, 'street') if lit else M('#36507A', .9), loc=(0, -.02, 0), b=.01); [prism([(q * .95, 0), (q * 1.4, 0), (0, 1.95), (0, 1.75)], .07, d, loc=(0, -.07, 0), b=.01) for q in (-1, 1)]; flags((-1.7, -.1, .05), (0, -.12, 2.36), .12, 5, ('#E2463A', '#FFC93C')); flags((0, -.12, 2.36), (1.7, -.1, .05), .12, 5, ('#5FC96B', '#FFFFFF'))
def garden(wide, lit):
    """Şenlik bahçesi; lit: gece ışıkları."""
    grass(*(('#3E7A5A', '#356C50', '#4B8A62') if lit else ('#7CC95E', '#6BBC50', '#98DB72'))); far(('#3A4A86', '#335A78', '#2F6A5E') if lit else ('#9CC9DF', '#9FD2B0', '#86C76C')); cs = ('#F2607A', '#FFC93C', '#5FC96B', '#4FB4F0', '#B07AF0', '#FF8A3C'); L = 9 if lit else 0
    if wide:
        school(1.9, 13, .85, False, 5.3); tent_(-8.4, 6.8, 1.05, 2.2 if lit else 0); table(6.3, 5.6, 1.0, lit); garland((-10.5, 3.8, 5.2), (-.6, 5.5, 5.6), .9, 13, cs, L, .15); garland((-.6, 5.5, 5.6), (10.5, 3.8, 5.2), .9, 14, cs, L, .15); cyl((-.6, 5.5, 2.8), .07, 5.6, raw('#A66A38', 'z')); [blossom(*a) if not lit else leafy(*a[:3], ('#2F6A58', '#2A5E50', '#3B7A62'), a[3]) for a in ((-4.4, 9.6, 1.05, 2), (9.6, 7.6, 1.2, 3), (-11.4, 9, 1.2, 1))]
        balloons(-1.4, 4.4, 3.0, cs[:3], .8); balloons(9.2, 4.2, 3.1, cs[3:], .85); fence(-12, 12, 11.4, s=.9); [bush(x, y, s, '#4FA357' if not lit else '#2F6F54', seed=i) for i, (x, y, s) in enumerate(((-9.6, 1.8, .7), (3.0, 7.4, .7)))]
    else:
        school(.1, 13, .95, False, 6.6); tent_(-3.0, 7.2, .8, 2.2 if lit else 0); table(2.9, 6.6, .72, lit); garland((-5, 4.6, 6.4), (5, 4.6, 6.4), 1.0, 15, cs, L, .14); balloons(-3.7, 4.2, 3.4, cs[:2], .8); balloons(3.8, 4.2, 3.4, cs[3:5], .8); fence(-6, 6, 11.4, s=.9)
    if not lit: posies(40 if wide else 60, wide, ('#FFFFFF', '#FFD35A', '#F58BA0', '#C99BF0')); [ball((r.uniform(-9, 9) if wide else r.uniform(-4.4, 4.4), r.uniform(-6, 4) if wide else r.uniform(-26, 4), .03), .07, M(r.choice(cs), .6), (1.4, .9, .3), seg=8) for _ in range(90)]
    else:
        for x, y in (((-7.4, 3.0), (-2.4, 3.4), (3.6, 4.0), (9.0, 2.6)) if wide else ((-3.4, 2.8), (3.5, 2.8))): cyl((x, y, .3), .2, .5, glow('#FFC96A', 3.4, 'street'), b=.04); [cyl((x, y, z), .24, .06, raw('#7A4F2C'), b=.02) for z in (.04, .58)]; lamp((x, y - .3, .6), 26, 'street', .2)
def party_(wide): garden(wide, False)
def night_(wide): garden(wide, True); lamp((1.9 if wide else 0, 1.5, 7), 260, 'street', 1.5, (1, .8, .55)); lamp((P_['feet'][0], -6, 6), 240, 'street', 2, (.7, .78, 1))
