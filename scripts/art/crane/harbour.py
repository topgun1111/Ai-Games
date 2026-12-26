"""Oyunun arka planı (levha): güneşli oyuncak liman, bir de akşamı. Kamera, güneş ve ölçüler games/crane/scene.json içindedir; oyun gerçek zamanlı modelleri aynı kamerayla üstüne çizer.
python harbour.py KLASÖR wide|tall day|dusk|water [genişlik] [örnek] [dilim]: dilimler ayrı dosyaya yazılır, biten atlanır; sonra: python harbour.py KLASÖR pack ../../../games/crane/art"""
import sys, os
A = sys.argv[1:]; sys.argv = sys.argv[:1]
from toys import *
from PIL import Image
OUT = A[0]; os.makedirs(OUT, exist_ok=True); r = random.Random(7)
def tint(h, k): c = [int(h[i:i + 2], 16) for i in (1, 3, 5)]; return '#%02X%02X%02X' % tuple(max(0, min(255, round(v * k))) for v in c)
STONE = '#C9B999'
def slab(x, y, w, d, c, z=0, h=.3): box((x, y, z - h / 2), (w - .05, d - .05, h), M(c, .88), b=.035)
def quay(L):
    e, lane = S['edge'], S['lane']; cx, cy = L['crane']; far = 30
    box((0, -4, -.42), (far * 2, 26, .3), M('#8C867B', .95), b=0)
    ys = [-17.24 + 3.2 * k for k in range(7)]
    for j, y in enumerate(ys):
        for i in range(-9, 10): slab(i * 3.2 + (1.6 if j % 2 else 0), y + 1.0, 3.2, 3.2, tint(STONE, r.uniform(.955, 1.045)))
    # yol: raylı koyu şerit
    y0, y1 = 5.2 - .0, 6.6; w = 3.2
    for i in range(-14, 15): slab(i * 2.4, lane, 2.4, 2.62, tint('#9C958C', r.uniform(.97, 1.03)))
    g = .52 * L['car']
    for s in (-1, 1): box((0, lane + s * g, .0), (far * 2, .17, .03), M('#55575C', .8), b=0); box((0, lane + s * g + .02, .012), (far * 2, .07, .035), M('#C9CED3', .25, .9), b=.01)
    for i in range(-20, 21): slab(i * 1.6 + .4, 7.76, 1.6, 1.05, tint(STONE, r.uniform(.98, 1.07)))
    # kenar taşı: sarı siyah uyarı çizgisi
    for i in range(-24, 25):
        x = i * 1.2; box((x, e - .3, -.12), (1.17, .62, .36), M('#E9E2D2', .7, coat=.2), b=.06)
        prism([(x - .5, e - .42), (x - .1, e - .42), (x + .2, e - .14), (x - .2, e - .14)], .012, M('#F4B400', .6), 'z', loc=(0, 0, .062), b=.002)
    box((0, e - 1.2, -1.4), (far * 2, 2.3, 2.3), M('#7E776B', .9), b=.02)
    cyl((cx, cy, -.9), 2.1, 1.7, M('#7E776B', .9), seg=64); cyl((cx, cy, -.13), 2.16, .3, M('#E9E2D2', .7, coat=.2), b=.06, seg=64); cyl((cx, cy, -.11), 1.95, .3, M(STONE, .88), b=.02, seg=64)
    # boya çizgileri: güvenlik çizgisi ve yükleme alanı
    wl = M('#F7F2E4', .75)
    X = 7.9 if L is S['wide'] else 5.0; a, b = (-2.7, 3.15) if L is S['wide'] else (-3.75, 3.35)
    P(rrect2(X * 2, b - a, .7), .012, 'white', 'z', loc=(0, (a + b) / 2, .004), b=0) if 0 else ring_line(X, a, b, .7, .1, wl)
    for i in range(-24, 25):   # sahnenin önü: sarı siyah şerit
        y = a - 1.25; prism([(i * 1.2 - .42, y - .16), (i * 1.2 + .18, y - .16), (i * 1.2 + .42, y + .16), (i * 1.2 - .18, y + .16)], .012, M('#F4B400', .7), 'z', loc=(0, 0, .004), b=0)
def ring_line(X, a, b, rad, t, m):
    pts = []
    for cx, cy, s in ((X - rad, b - rad, 0), (-X + rad, b - rad, 90), (-X + rad, a + rad, 180), (X - rad, a + rad, 270)): pts += [(cx + rad * math.cos(math.radians(s + q)), cy + rad * math.sin(math.radians(s + q))) for q in range(0, 91, 9)]
    Pn = [Vector((*p, .006)) for p in pts]; n = len(Pn); v, f = [], []
    for i in range(n): d = (Pn[(i + 1) % n] - Pn[i - 1]).normalized(); o = Vector((-d.y, d.x, 0)) * t / 2; v += [tuple(Pn[i] + o), tuple(Pn[i] - o)]
    f = [(2 * i, 2 * i + 1, 2 * ((i + 1) % n) + 1, 2 * ((i + 1) % n)) for i in range(n)]; me = bpy.data.meshes.new('l'); me.from_pydata(v, [], f); me.materials.append(m); o = bpy.data.objects.new('l', me); bpy.context.collection.objects.link(o)
def container(x, y, z, c, rot=0, l=4.2):
    with G(x, y, z, rot):
        m = M(c, .5, coat=.25); box((0, 0, .8), (l, 1.6, 1.6), m, b=.05); d = M(tint(c, .86), .55)
        n = int(l / .3); [box((-l / 2 + (i + .5) * l / n, -.8, .8), (.12, .07, 1.3), m, b=.02) for i in range(n)]
        for z_ in (.07, 1.53): box((0, -.8, z_), (l, .1, .14), d, b=.02)
        for s in (-1, 1): box((s * (l / 2 - .06), -.8, .8), (.14, .1, 1.6), d, b=.02)
def barrel(x, y, c): lathe([(0, 0), (.36, 0), (.4, .1), (.42, .5), (.4, .9), (.36, 1), (0, 1)], M(c, .4, coat=.4), loc=(x, y, 0), seg=32); [torus((x, y, z), .41, .025, M(tint(c, .8), .4)) for z in (.25, .75)]
def sacks(x, y): box((x, y, .1), (1.7, 1.1, .16), wood('#B98650'), b=.03); [ball((x + a, y + b, z), .42, M('#D9C6A0', .95), (1.1, .8, .5), seg=20) for a, b, z in ((-.38, -.2, .36), (.4, -.2, .36), (-.38, .25, .36), (.4, .25, .36), (0, 0, .7))]
LIT = []
def lampm(c='#FFE6A8', p=6): m = mat('isik%d' % len(LIT), lin(c), .4, emit=lin(c), emit_strength=0); LIT.append((m, p)); return m
def post(x, y, h=4.2):
    n = M('#22395E', .45, coat=.4); cyl((x, y, .15), .24, .3, n, b=.05); cyl((x, y, h / 2), .075, h, n); cyl((x, y, h + .02), .17, .1, n, b=.02); ball((x, y, h + .3), .27, lampm(p=9), seg=24); cyl((x, y, h + .56), .22, .07, n, b=.02, r2=.1)
def house(x, y, w, h, c, rc, z=0, d=3):
    box((x, y, z + h / 2), (w, d, h), M(c, .75), b=.05); prism([(x - w / 2 - .25, z + h), (x + w / 2 + .25, z + h), (x, z + h + w * .52)], d + .5, M(rc, .7), loc=(0, y, 0), b=.05); nx = max(2, int(w / 1.25)); nz = max(1, int(h / 1.7))
    for i in range(nx):
        for j in range(nz):
            wx, wz = x - w / 2 + (i + .5) * w / nx, z + (j + .55) * h / nz; box((wx, y - d / 2 - .02, wz), (.72, .08, .95), M('#FFFFFF', .6), b=.02); box((wx, y - d / 2 - .06, wz), (.52, .06, .75), M('#5C8FB0', .15, coat=1) if r.random() < .35 else lampm('#FFD27A', 3.2) if DUSK else M('#5C8FB0', .15, coat=1), b=.01)
    if r.random() < .6: box((x + w * .25, y, z + h + w * .42), (.45, .45, 1.0), M(tint(rc, .9), .8), b=.03)
def treeb(x, y, z, s, c): cyl((x, y, z + .5 * s), .13 * s, s, M('#8A5C38', .8)); ball((x, y, z + 1.65 * s), .95 * s, M(c, .9), (1, 1, 1.12), seg=24)
def town(y0, x0, x1):
    pal = ['#F3D9A6', '#EFB9A0', '#A9D3D6', '#F6EBD3', '#D8B8CC', '#B9D3A4', '#F0C87E', '#C6D6EA']; roofs = ['#C2603F', '#A94B38', '#3F6F86', '#8F5136', '#5C7F63']; x = x0
    for i in range(-40, 41): box((i * 3, y0 - 4.2, -.4), (2.96, 1.4, 2.2), M(tint('#D8CFBC', r.uniform(.95, 1.05)), .85), b=.08)
    box((0, y0 + 196, -.2), (900, 400, 1.6), M('#A7C77E', .95), b=.1); box((0, y0 - 2.0, .56), (260, 3.4, .1), M('#D9CDB4', .9), b=.01)
    while x < x1:
        w = r.uniform(3.2, 5.2); h = r.uniform(3.6, 7.2); house(x + w / 2, y0 + 1.6, w, h, r.choice(pal), r.choice(roofs), .6); x += w + (r.uniform(.1, .5) if r.random() < .75 else r.uniform(2.4, 4.0))
        if r.random() < .5: treeb(x + .2, y0 - .9, .6, r.uniform(1.1, 1.5), r.choice(('#5FA653', '#4E9450', '#7DB35A')))
    x = x0 - 6
    while x < x1 + 8:
        w = r.uniform(3.4, 5.4); house(x, y0 + 9 + r.uniform(-1, 1), w, r.uniform(5, 8), r.choice(pal), r.choice(roofs), 2.2); x += w + r.uniform(1.5, 5); treeb(x - 1.6, y0 + 7, 2, r.uniform(1.4, 2.2), r.choice(('#5FA653', '#4E9450')))
    # saat kulesi
    tx = x0 * .42; box((tx, y0 + 1, 7), (3.2, 3.2, 14), M('#F6EBD3', .7), b=.08); box((tx, y0 + 1, 11.2), (3.7, 3.7, .4), M('#C2603F', .7), b=.05); cyl((tx, y0 + 1, 16.2), 2.6, 4.6, M('#3F6F86', .6), r2=.05, seg=4, rot=(0, 0, 45)); cyl((tx, y0 - .65, 12.7), 1.05, .15, M('#FFFFFF', .4), (90, 0, 0)); box((tx, y0 - .76, 13.05), (.13, .05, .75), M('#22395E'), b=.01); box((tx + .25, y0 - .76, 12.72), (.55, .05, .13), M('#22395E'), b=.01)
    for i, (x, y, s, c) in enumerate(((-70, 70, 26, '#7FB56A'), (-28, 84, 30, '#8FC07A'), (22, 78, 25, '#74AD66'), (64, 74, 30, '#86BA72'), (110, 90, 40, '#7FB56A'), (-120, 95, 44, '#8FC07A'))): ball((x, y + y0 - 45, -3), s, M(c, .95), (1.5, .8, .42 + .08 * (i % 3)), seg=48)
    for x, q, c in ((-150, 60, '#9CCB88'), (-40, 72, '#A6D193'), (70, 62, '#9CCB88'), (180, 78, '#A6D193')): ball((x, y0 + 190, -6), q, M(c, .95), (1.7, .8, .5), seg=48)
    for _ in range(46): x = r.uniform(-90, 90); treeb(x, y0 + r.uniform(14, 20), 2.2, r.uniform(1.8, 3), r.choice(('#5FA653', '#4E9450', '#6BA45A')))
def lighthouse(x, y):
    for i in range(30): ball((x + r.uniform(-4.6, 4.6), y + r.uniform(-2.4, 2.4), -1.2 + r.uniform(-.2, .5)), r.uniform(.7, 1.3), M(tint('#A79F92', r.uniform(.9, 1.1)), .9), (1.1, 1, .7), seg=10)
    cyl((x, y, -.2), 3.2, 1.6, M('#D8CFBC', .85), b=.1); n = 5; R0, R1, H = 1.45, .92, 7.6
    for i in range(n): a, b = i / n, (i + 1) / n; cyl((x, y, .6 + H * (a + b) / 2), R0 + (R1 - R0) * a, H / n, M('#D8412F' if i % 2 == 0 else '#FBF6EA', .45, coat=.4), b=.0, r2=R0 + (R1 - R0) * b)
    cyl((x, y, 8.35), 1.35, .24, M('#22395E', .5), b=.04); cyl((x, y, 9.1), .68, 1.3, lampm('#FFE9A6', 14) if DUSK else M('#CFE9F2', .1, coat=1)); [cyl((x + .72 * math.cos(a), y + .72 * math.sin(a), 9.1), .045, 1.3, M('#22395E')) for a in np.linspace(0, 2 * pi, 9)[:-1]]; cyl((x, y, 10.1), .95, .75, M('#D8412F', .45, coat=.4), r2=.12); ball((x, y, 10.6), .16, M('#EBB03A', .3, .8)); torus((x, y, 8.95), 1.3, .035, M('#FBF6EA')); torus((x, y, 8.7), 1.3, .03, M('#FBF6EA')); [cyl((x + 1.3 * math.cos(a), y + 1.3 * math.sin(a), 8.7), .03, .6, M('#FBF6EA')) for a in np.linspace(0, 2 * pi, 15)[:-1]]
    house(x - 3.0 if x > 0 else x + 3.0, y + .6, 2.4, 1.7, '#FBF6EA', '#C2603F', .5, 2.2)
def sail(x, y, s, c, rot=0):
    with G(x, y, S['water'], rot, s):
        loft([hull_ring(-.3, .5, -1.6, 1.4, 1.4), hull_ring(.15, .68, -1.75, 1.75, 1.6), hull_ring(.62, .76, -1.85, 2.0, 1.7)], 'white'); loft([hull_ring(.6, .7, -1.8, 1.9, 1.7), hull_ring(.64, .7, -1.8, 1.9, 1.7)], 'wood')
        cyl((.1, 0, 2.6), .055, 4.2, M('#8A5C38', .5)); prism([(-.02, .95), (-1.75, 1.05), (-.02, 4.5)], .05, M(c, .8), b=.01); prism([(.24, .95), (1.7, 1.0), (.24, 3.9)], .05, M('#FFFDF4', .8), b=.01); prism([(.1, 4.7), (.1, 5.0), (.6, 4.85)], .03, M(c, .7), b=.002)
def buoy(x, y, c):
    with G(x, y, S['water'], 12): lathe([(0, -.1), (.55, 0), (.6, .3), (.3, .5), (.18, 1.3), (0, 1.35)], M(c, .4, coat=.4)); torus((0, 0, .3), .6, .07, M('#FFFFFF')); ball((0, 0, 1.5), .16, lampm('#FFE9A6', 6), seg=14)
def sea(mask=False):
    me = bpy.data.meshes.new('su'); z = S['water']; me.from_pydata([(-600, S['edge'] - 1, z), (600, S['edge'] - 1, z), (600, 900, z), (-600, 900, z)], [], [(0, 1, 2, 3)]); o = bpy.data.objects.new('su', me); bpy.context.collection.objects.link(o)
    m = mat('su', lin('#0E93B5'), .12, 0, 0, spec=.5); n, l, p = kit.nodes(m); tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.55, 1.25, 1); l.new(tc.outputs['Object'], mp.inputs[0])
    a, b = n.new('ShaderNodeTexNoise'), n.new('ShaderNodeTexNoise'); a.inputs['Scale'].default_value, a.inputs['Detail'].default_value = .9, 3; b.inputs['Scale'].default_value, b.inputs['Detail'].default_value = .07, 2; l.new(mp.outputs[0], a.inputs['Vector']); l.new(tc.outputs['Object'], b.inputs['Vector'])
    ra = n.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position, ra.color_ramp.elements[1].position = .35, .68; ra.color_ramp.elements[0].color, ra.color_ramp.elements[1].color = (*lin('#0B86AE'), 1), (*lin('#27B7C6'), 1); l.new(b.outputs['Fac'], ra.inputs['Fac'])
    # köpüklü oyuncak dalgalar
    v = n.new('ShaderNodeTexNoise'); v.inputs['Scale'].default_value, v.inputs['Detail'].default_value, v.inputs['Distortion'].default_value = 1.1, 1.5, .4; l.new(mp.outputs[0], v.inputs['Vector']); rv = n.new('ShaderNodeValToRGB'); e = rv.color_ramp.elements; e[0].position, e[1].position = .66, .7; e[0].color, e[1].color = (0, 0, 0, 1), (.42, .42, .42, 1); l.new(v.outputs['Fac'], rv.inputs['Fac'])
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; l.new(rv.outputs[0], mx.inputs[0]); l.new(ra.outputs[0], mx.inputs[6]); mx.inputs[7].default_value = (*lin('#A8ECEB'), 1); l.new(mx.outputs[2], p.inputs['Base Color'])
    bp = n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value, bp.inputs['Distance'].default_value = .35, .3; l.new(a.outputs['Fac'], bp.inputs['Height']); l.new(bp.outputs['Normal'], p.inputs['Normal']); me.materials.append(m); return o
def clouds():
    old = set(bpy.data.objects)
    for x, y, z, s in ((-52, 150, 44, 7), (18, 170, 56, 9), (72, 150, 40, 7), (-108, 165, 58, 9), (112, 170, 62, 8), (-14, 190, 84, 9), (48, 190, 92, 8), (-70, 190, 96, 9), (-26, 170, 31, 6), (24, 185, 37, 7), (3, 230, 46, 5)):
        for a, b, q in ((-1.1, -.12, .62), (-.35, .22, .85), (.5, .1, .75), (1.2, -.14, .52), (0, -.2, .8)): ball((x + a * s, y + b, z + b * s), q * s, mat('blt', (1, 1, 1), 1, emit=(1, .95, .9) if not DUSK else (1, .55, .4), emit_strength=.35 if not DUSK else .25), (1.15, .7, .8), seg=24)
    for o in bpy.data.objects:
        if o not in old: o.visible_shadow = False
def gok(low, top):
    """Kameranın gördüğü gök; ışığı veren gök ayrıdır (sky)."""
    w = bpy.context.scene.world; n, l = w.node_tree.nodes, w.node_tree.links; tc, sp, r = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeValToRGB'); l.new(tc.outputs['Generated'], sp.inputs[0]); l.new(sp.outputs['Z'], r.inputs['Fac']); e = r.color_ramp.elements; e[0].position, e[1].position = .0, .24; e[0].color, e[1].color = (*low, 1), (*top, 1)
    b = n.new('ShaderNodeBackground'); l.new(r.outputs['Color'], b.inputs['Color']); m, lp_ = n.new('ShaderNodeMixShader'), n.new('ShaderNodeLightPath'); o = next(x for x in n if x.type == 'OUTPUT_WORLD'); a = o.inputs['Surface'].links[0].from_socket; l.new(lp_.outputs['Is Camera Ray'], m.inputs[0]); l.new(a, m.inputs[1]); l.new(b.outputs[0], m.inputs[2]); l.new(m.outputs[0], o.inputs['Surface'])
def build(name):
    L = S[name]; wide = name == 'wide'; quay(L); sea(); town(62, -84, 84); lighthouse(*((15.5, 39) if wide else (-9.5, 41))); clouds()
    sail(-15, 30, 1.0, '#E77B4C', 8); sail(4.5, 43, 1.1, '#3E8E96', -12); sail(-33, 46, 1.2, '#EDC35A', 10); sail(38, 48, 1.25, '#D85C5C', -10); sail(24, 27, .95, '#EDE3CE', 6); buoy(-9, 21, '#D8412F'); buoy(9.5, 24, '#3F9A5B')
    if wide:
        for x, z, c in ((-13.7, 0, '#4F8F8C'), (-13.1, 1.62, '#D9C08F'), (-18.4, 0, '#C98A5C'), (-18, 1.62, '#7F9C74'), (-13.9, 3.24, '#A6604A')): container(x, 7.85 if z < 1 else 7.9, z, c)
        for x, y, c in ((-10.3, 7.85, '#3E7F7A'), (-9.4, 8.05, '#C98A5C')): barrel(x, y, c)
        sacks(14.6, 7.7); barrel(16.2, 7.8, '#3E7F7A'); container(19.4, 7.9, 0, '#7F9C74'); container(19, 7.9, 1.62, '#D9C08F'); post(-7.7, 8.0); post(7.35, 8.0); post(-20.8, 7.9)
    else:
        for x, z, c in ((-9.4, 0, '#4F8F8C'), (-9.2, 1.62, '#D9C08F')): container(x, 7.85, z, c)
        barrel(-6.6, 7.85, '#3E7F7A'); post(-5.75, 8.05, 3.9); barrel(8.6, 7.4, '#C98A5C')
def shoot(name, kind, width, spp, part):
    global DUSK; DUSK = kind == 'dusk'; L = S[name]; tw, t0, t1 = L['tan']; w = width or L['px'][0]; h = round(w * (t1 - t0) / (2 * tw)); s = kit.reset(w, h, spp, False); s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .06; build(name)
    if DUSK: sky((.30, .30, .74), (1.0, .56, .30), .72); gok((1.0, .52, .24), (.42, .30, .62)); a, b = 70, 200; power, c = 2.9, (1, .60, .34)
    else: sky((.10, .40, 1), (.86, .93, .98), .95); gok((.66, .88, .98), (.13, .46, .92)); a, b = S['sun']; power, c = 3.3, (1, .94, .84)
    d = Vector((math.sin(math.radians(a)) * math.cos(math.radians(b)), math.sin(math.radians(a)) * math.sin(math.radians(b)), math.cos(math.radians(a)))); sun(tuple(d.to_track_quat('Z', 'Y').to_euler()), power, .05, c)
    for m, p in LIT: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = p if DUSK else .15
    if DUSK:
        for o in list(bpy.data.objects):
            if o.type == 'MESH' and o.data.materials and o.data.materials[0] in [m for m, p in LIT if p == 9]: lamp(tuple(o.matrix_world.translation - Vector((0, .5, .2))) if o.matrix_world.translation.length else tuple(o.location), 160, 'street', .3)
        lamp((0, -7, 9), 700, 'other', 3, (1, .8, .6))   # saha lambası: eşyalar akşam da görünsün
    if kind == 'water':
        e = lambda v: (lambda m: (setattr(m, 'use_nodes', True), m.node_tree.nodes.clear(), m)[2])(bpy.data.materials.new('x'))
        def flat(v): m = e(v); n = m.node_tree.nodes; q = n.new('ShaderNodeEmission'); q.inputs[0].default_value = (v, v, v, 1); m.node_tree.links.new(q.outputs[0], n.new('ShaderNodeOutputMaterial').inputs[0]); return m
        B0, W1 = flat(0), flat(1)
        for o in bpy.data.objects:
            if o.type in ('MESH', 'CURVE'): o.data.materials.clear(); o.data.materials.append(W1 if o.name == 'su' else B0)
        s.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0; s.cycles.use_denoising = False; s.view_settings.view_transform = 'Raw'
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(c); c.location = L['cam']; c.rotation_euler = (math.radians(90 - L['pitch']), 0, 0); c.data.sensor_fit = 'HORIZONTAL'; c.data.sensor_width = 36; c.data.lens = 18 / tw; c.data.clip_end = 2000; s.camera = c
    # Kamera tan aralığı simetrik değildir: kaydırma (shift) resmin enine göre verilir.
    c.data.shift_y = (t1 + t0) / 2 / (2 * tw); n = max(1, part)
    for i in range(n):
        f = f'{OUT}/{name}_{kind}_{w}_{i}of{n}.png'
        if os.path.exists(f): continue
        s.render.use_border = s.render.use_crop_to_border = n > 1; s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = max(0, i / n - .01), min(1, (i + 1) / n + .01), 0, 1
        s.render.filepath = f; t = __import__('time').time(); bpy.ops.render.render(write_still=True); print('LEVHA', f, round(__import__('time').time() - t), flush=True)
def whole(name, kind):
    import glob
    fs = sorted(glob.glob(f'{OUT}/{name}_{kind}_*of*.png'), key=lambda f: (-int(f.split('_')[-2]), int(f.split('_')[-1].split('of')[0]))); w = int(fs[0].split('_')[-2]); fs = [f for f in fs if int(f.split('_')[-2]) == w]; ims = [np.asarray(Image.open(f).convert('RGB')).astype('f') for f in fs]; h = ims[0].shape[0]; out = np.zeros((h, w, 3), 'f'); wt = np.zeros((1, w, 1), 'f'); n = len(ims)
    for i, im in enumerate(ims):
        a = round(max(0, i / n - .01) * w); k = im.shape[1]; k = min(k, w - a); g = np.ones(k, 'f'); m = round(.02 * w)
        if i: g[:m] = np.linspace(.001, 1, m)
        if i < n - 1: g[-m:] = np.linspace(1, .001, m)
        out[:, a:a + k] += im[:, :k] * g[None, :, None]; wt[:, a:a + k] += g[None, :, None]
    return Image.fromarray(np.clip(out / wt + .5, 0, 255).astype('u1'))
if __name__ == '__main__' and A[1] != 'pack': shoot(A[1], A[2], int(A[3]) if len(A) > 3 else 0, int(A[4]) if len(A) > 4 else 32, int(A[5]) if len(A) > 5 else 1)
if __name__ == '__main__' and A[1] == 'pack':
    for n in ('wide', 'tall'):
        d = whole(n, 'day'); half = (d.width // 2, d.height // 2); d.save(f'{A[2]}/{n}.webp', quality=84, method=6); d.resize(half, Image.LANCZOS).save(f'{A[2]}/{n}_s.webp', quality=82, method=6); whole(n, 'dusk').resize(half, Image.LANCZOS).save(f'{A[2]}/{n}_dusk.webp', quality=82, method=6); whole(n, 'water').convert('L').resize((half[0] // 2, half[1] // 2), Image.LANCZOS).save(f'{A[2]}/{n}_water.webp', quality=70, method=6)
