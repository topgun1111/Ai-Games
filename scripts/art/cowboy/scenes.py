"""Üç mekân: town (kasaba, akşamüstü), canyon (kanyon ve tren, öğle), ranch (çiftlik, gece).
Kullanım: python scenes.py CIKTI town|canyon|ranch [genişlik] [örnek]   -> <ad>.png (görüntü), <ad>_z.npy (uzaklık), <ad>_cover.png (öndeki siper maskesi), <ad>_env.png (yansıma)
Hedefler oyunda gerçek zamanlı çizilir: siperin arkasından (y=8.75) çıkar ya da kirişe (y=8.9, z=4.55) asılı durur."""
import sys, time
from west import *
OUT, NAME = sys.argv[1], sys.argv[2]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 768; S = int(sys.argv[4]) if len(sys.argv) > 4 else 24
RYE = os.environ.get('RYE', '/home/claude/r/f/rye.ttf'); os.makedirs(OUT, exist_ok=True)
H = round(W * CAM['ty'] / CAM['tx'] / 2) * 2
s = reset(W, H, S); cover = []
class Cover(Group):
    """Siper: önünde kalan her şey hedefi örter."""
    def __exit__(q, *a): Group.__exit__(q, *a); cover.extend(o for o in q.objs)

def ground(m, f, xr=60, yr=90, wet=None):
    """Kameraya yakın yerde sık, uzakta seyrek zemin."""
    a = np.linspace(-1, 1, 420); b = np.linspace(0, 1, 520); X, Y = np.meshgrid(np.sign(a) * np.abs(a) ** 2.1 * xr, 1.2 + b ** 2.3 * yr, indexing='ij'); Z = f(X, Y); w = np.ones(X.shape) if wet is None else wet(X, Y)
    return gridmesh(X, Y, Z, m, attrs={'wet': np.repeat(w.reshape(-1, 1), 3, 1)})
def pebbles(m, n, f, xr=7, y0=3, y1=16, seed=4):
    rr = np.random.default_rng(seed); base = stone((0, 0, -50), 1, m, (1, 1, .7), 9, 2); me = base.data
    for i in range(n):
        o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); x = rr.uniform(-xr, xr); y = y0 + (y1 - y0) * rr.random() ** 1.3; k = .012 + .05 * rr.random() ** 5; o.location = (x, y, f(np.array(x), np.array(y)) + k * .2); o.scale = (k,) * 3; o.rotation_euler = rr.uniform(0, 6, 3)
def clouds(n, y=420, z=(90, 230), col='#fff1dc', seed=3, emit=.0, xs=330):
    """Yumuşak, katmanlı bulut: kamera önünde saydam yüzeyler."""
    m, nn, l, p = __import__('west')._new(('cloud', col)); tc = nn.new('ShaderNodeTexCoord').outputs['Object']; oi = nn.new('ShaderNodeObjectInfo').outputs['Random']; add = nn.new('ShaderNodeVectorMath'); add.operation = 'ADD'; cb = nn.new('ShaderNodeCombineXYZ'); mul = nn.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'; mul.inputs[1].default_value = 90; l.new(oi, mul.inputs[0]); l.new(mul.outputs[0], cb.inputs[0]); l.new(tc, add.inputs[0]); l.new(cb.outputs[0], add.inputs[1])
    from west import _noise, _ramp
    f = _noise(nn, l, add.outputs[0], (1, 1, 2.6), 1.5, 9, .58, .3); sep = nn.new('ShaderNodeSeparateXYZ'); l.new(tc, sep.inputs[0])
    d = nn.new('ShaderNodeVectorMath'); d.operation = 'LENGTH'; sc = nn.new('ShaderNodeMapping'); sc.inputs['Scale'].default_value = (1, 1, 2.1); l.new(tc, sc.inputs[0]); l.new(sc.outputs[0], d.inputs[0])
    e = nn.new('ShaderNodeMath'); e.operation = 'MULTIPLY_ADD'; l.new(d.outputs['Value'], e.inputs[0]); e.inputs[1].default_value = -.62 if 'eskibulut' in sys.argv else -.8; l.new(f, e.inputs[2]); al = _ramp(nn, l, e.outputs[0], [(.0, 0.), (.34, .85)]); l.new(al, p.inputs['Alpha'])
    g = nn.new('ShaderNodeMath'); g.operation = 'MULTIPLY_ADD'; l.new(sep.outputs['Z'], g.inputs[0]); g.inputs[1].default_value = .9; l.new(f, g.inputs[2]); shade = _ramp(nn, l, g.outputs[0], [(.12, tuple(v * .62 for v in lin(col))), (.6, lin(col))])
    p.inputs['Base Color'].default_value = (0, 0, 0, 1); p.inputs['Specular IOR Level'].default_value = 0; l.new(shade, p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = emit
    rr = random.Random(seed)
    for i in range(n):
        x, zz = (-1 + 2 * (i + .5) / n) * xs + rr.uniform(-30, 30), rr.uniform(*z); k = rr.uniform(40, 95) * (.6 + zz / 300)
        me = bpy.data.meshes.new('c'); me.from_pydata([(-1, 0, -.5), (1, 0, -.5), (1, 0, .5), (-1, 0, .5)], [], [(0, 1, 2, 3)]); me.materials.append(m); o = bpy.data.objects.new('c', me); bpy.context.collection.objects.link(o); o.location, o.scale = (x, y + i, zz), (k, 1, k); o.visible_shadow = o.visible_diffuse = False
def mesa(x, y, w, d, h, m, seed=0, n=260, steps=3, talus=.45, spire=0):
    """Basamaklı kaya masası: yükseklik haritası."""
    a = np.linspace(-1, 1, n); X, Y = np.meshgrid(a * w * .75, a * d * .75, indexing='ij'); P = np.stack([X, Y], -1)
    r = np.sqrt((X / (w / 2)) ** 2 + (Y / (d / 2)) ** 2) if spire else np.maximum(np.abs(X) / (w / 2), np.abs(Y) / (d / 2)) * .55 + .45 * np.sqrt((X / (w / 2)) ** 2 + (Y / (d / 2)) ** 2)
    r = r + (fbm(P, 2.6 / w, 5, seed) - .5) * .85 + (np.abs(fbm(P, 9 / w, 4, seed + 5) - .5) - .12) * .5; t = 1 - r; z = np.zeros_like(t)
    for i in range(steps):
        e = .12 + .2 * i; q = np.clip((t - e) / (.035 + .02 * i), 0, 1); z += q * q * (3 - 2 * q) * (1 - talus) / steps
    z += np.clip(t / .5, 0, 1) ** 1.2 * talus; z = z * h + (fbm(P, 30 / w, 4, seed + 9) - .5) * h * .035; z[t < -.05] -= h * .04
    o = gridmesh(X + x + (fbm(P, 22 / w, 3, seed + 2) - .5) * w * .03, Y + y, z - .3, m); return o
def bunting(pts, cols, n, sag=.35, k=.2):
    a, b = Vector(pts[0]), Vector(pts[1]); f = lambda t: a + (b - a) * t + Vector((0, 0, -sag * 4 * t * (1 - t))); tube([f(i / 20) for i in range(21)], .008, plain('#d8c39a', .9), 2)
    for i in range(n):
        p, q = f((i + .12) / n), f((i + .88) / n); c = plain(cols[i % len(cols)], .85, noise_=.12, scale=6); mid = (p + q) / 2 + Vector((0, 0, -k * 1.25)); y = R.uniform(-.05, .05)
        mesh('flag', [p, q, mid + Vector((0, y, 0))], [(0, 1, 2)], c)
def sack(x, y, z, rot=0, k=1., lie=False):
    m = plain('#c3a87a', .95, noise_=.25, scale=30, bump=.4)
    with Group(x, y, z, rot, k, rx=80 if lie else 0):
        def wob(P, a): P[..., 0] *= 1 + .06 * np.sin(a * 3)[:, None]; P[..., 1] *= .72; P[..., :2] *= (1 + .035 * np.sin(a[:, None] * 9 + P[..., 2] * 14))[..., None]; return P
        lathe([(1e-3, 0), (.2, .0), (.29, .07), (.31, .25), (.27, .43), (.13, .56), (.065, .6), (.11, .68), (.14, .72), (1e-3, .69)], m, seg=60, wob=wob); torus((0, 0, .6), .062, .016, plain('#7d5a33', .9))

def p2_done():
    q = Planks(wood('#4a3020', '#96683f'), .015)
    for sx in (-1, 1): q.add((sx * 2.3, 9.07, 5.45), (.14, .12, 1.45), grain=2)
    q.done()

if NAME == 'town':
    sky(17, 205, .2, 1.6, 1.1, view=[(0, '#ffcf80'), (.08, '#ffbd74'), (.2, '#f0bd98'), (.4, '#86bcd6'), (.8, '#2f80bd')], gain=1.5); sun(25, 222, 6.6, (1, .72, .43), 1.); s.view_settings.exposure = .12
    gm = sand('#9c6238', '#d29a62')
    def gz(X, Y):  # tekerlek izleri ve hafif kamburluk
        P = np.stack([X, Y], -1); z = (fbm(P, .5, 4) - .5) * .14 + (fbm(P, 3.5, 4, 2) - .5) * .045
        for c in (-1.6, -.1, 1.9): u = X - c - .35 * np.sin(Y * .13 + c); z -= .032 * np.exp(-(u / .09) ** 2) - .014 * (np.exp(-((u - .19) / .08) ** 2) + np.exp(-((u + .19) / .08) ** 2))
        return z - .02
    ground(gm, gz, 40, 160); pebbles(rock('#6b4630', '#a0764f', '#c9a178', 4, 4), 420, gz)
    B = [(-6.6, 13.2, 5.4, 4.7, -1, '#b0482c', '#ecdfc3', 'GENERAL STORE', '#28483f', 'step'), (-6.7, 19.4, 5.6, 5.5, -1, '#5f7f86', '#efe6d0', 'HOTEL', '#7a2a20', 'flat'), (-6.6, 25.4, 5., 4.2, -1, '#d7a94a', '#6d3b24', 'BAKERY', '#5b2d1c', 'gable'), (-6.8, 32, 6., 5.4, -1, '#8c4a3a', '#e5d6b6', 'THEATER', '#283f55', 'step'), (-7, 39, 6., 4.4, -1, '#7d8a63', '#eadfc6', 'POST OFFICE', '#4a2b1c', 'flat'),
         (6.6, 13., 5.2, 4.3, 1, '#d2b88a', '#7a3d26', 'SHERIFF', '#1f3a52', 'flat'), (6.7, 19., 5.4, 5.4, 1, '#3f6f63', '#ecdfc3', 'BANK', '#2a2623', 'step'), (6.6, 25.2, 5.4, 4.4, 1, '#c26a3c', '#efe2c4', 'BARBER', '#28483f', 'gable'), (6.8, 31.6, 6, 5.4, 1, '#6a5a80', '#e9dcc0', 'MUSIC HALL', '#7a2a20', 'step'), (7, 38.5, 6, 4.3, 1, '#b5a585', '#4e6b74', 'SCHOOL', '#7a2a20', 'gable')]
    for x, y, w, h, side, body, trim, sg, sc, top in B: building(x, y, w, h, side, body, trim, sg, sc, font=RYE, top=top, floors=2 if h > 4.5 else 1, glow=1.1)
    with Group(0, 58):  # caddenin sonundaki saat kulesi
        building(0, 0, 9, 5.5, 0, '#e8e0cc', '#8d3b28', 'TOWN HALL', '#28483f', font=RYE, top='gable', glow=.8, chips=.4); q = Planks(wood('#6b543e', '#cdb591', '#e8e0cc', .4), .01)
        for i in range(18): q.add((0, 1.6, 6.2 + i * .24), (2.7, 2.7, .25))
        for sx in (-1, 1): q.add((sx * 1.3, .28, 8.4), (.24, .2, 4.6))
        q.done(); rf = Planks(wood('#4b2a20', '#8a4a38', '#7a3426', .4), .01)
        for i in range(12): k = 1 - i / 12; rf.add((0, 1.6, 10.55 + i * .22), (3.4 * k + .1, 3.4 * k + .1, .23))
        rf.done(); cyl((0, .2, 8.9), .92, .1, plain('#f6edd6', .5), (90, 0, 0), 48); torus((0, .15, 8.9), .95, .08, BRASS(), (90, 0, 0))
        for i in range(12): a = pi * i / 6; box((math.sin(a) * .74, .12, 8.9 + math.cos(a) * .74), (.05, .03, .18), plain('#2b2523', .5), (0, 30 * i, 0), 0)
        box((0.02, .1, 9.16), (.07, .03, .6), plain('#2b2523', .5), bevel=0); box((-.2, .09, 8.78), (.5, .03, .08), plain('#2b2523', .5), (0, 30, 0), 0); tube([(0, 1.6, 13), (0, 1.6, 14.4)], .04, IRON(), 3)
    mr = rock('#7d4226', '#bd7747', '#dba06c', .5, .12)
    for x, y, w, d, h, sd in ((-95, 330, 120, 90, 62, 1), (30, 420, 150, 90, 80, 4), (150, 340, 110, 80, 52, 7), (-215, 380, 120, 90, 70, 11), (250, 420, 120, 90, 74, 13)): mesa(x, y, w, d, h, mr, sd)
    clouds(10, 700, (110, 360), '#fff0d6', 5, 2.0, 560)
    # kasaba kapısının kirişi: hedefler buna asılır
    p = Planks(wood('#4a3020', '#96683f'), .02, 1.4)
    for sx in (-1, 1): p.add((sx * 5.0, 9.05, 2.6), (.32, .32, 5.3), (0, 0, R.uniform(-3, 3)), 2); p.add((sx * 4.4, 9.05, 4.15), (1.5, .16, .16), (0, sx * 45, 0))
    p.add((0, 9.05, 4.68), (11.2, .3, .3), (0, 0, 0)); p.done(); sb = Planks(wood('#4a3322', '#8a6846', '#7a2a20', .36), .012)
    for i in range(3): sb.add((0, 8.98, 5.55 + i * .24), (5.6, .08, .235))
    p2_done(); sb.done(); text('WILD WEST', (0, 8.92, 5.79), .66, plain('#f4dfae', .6, noise_=.2, scale=15), font=RYE)
    for x in (-3.4, -1.15, 1.15, 3.4): torus((x, 8.92, 4.5), .055, .014, IRON(), (0, 90, 0))
    bunting([(-5.2, 14, 5.0), (5.2, 14.4, 5.0)], ['#c8452f', '#f0dfb8', '#2f6b78', '#e0a63a'], 22, .7, .3); bunting([(-5.2, 24, 5.0), (5.2, 24.4, 5.2)], ['#e0a63a', '#c8452f', '#f0dfb8', '#2f6b78'], 22, .7, .3)
    for x, y in ((-3.7, 16.5), (3.9, 15.4), (3.8, 23)): barrel(x, y)
    crate(-3.9, 10.9, 0, .8, 12); crate(4.0, 11.5, 0, .85, -8); crate(3.95, 11.6, .85, .6, 20); wheel(-4.1, 11.9, .62, .62, 80, -14); wheel(4.35, 10.6, .6, .6, 86, 12); hay(4.1, 17.8, .0, rot=80); sack(-3.8, 15.2, 0); sack(-3.6, 14.7, 0, 40)
    for sx, y0 in ((-1, 10.44), (1, 10.34)):  # ilk binaların yan duvarı
        q = Planks(wood('#6b543e', '#b89c78', '#ecdfc3' if sx < 0 else '#7a3d26', .4), .007).at(sx * 8.4, y0); window(q, (sx * 8.4, y0, 0, 0), 0, 0, 1.7, 1., 1.3); window(q.at(sx * 10.6, y0), (sx * 10.6, y0, 0, 0), 0, 0, 1.7, 1., 1.3); q.done()
        barrel(sx * 7.1, y0 - .5); crate(sx * 9.6, y0 - .6, 0, .9, 9 * sx); crate(sx * 9.5, y0 - .6, .9, .6, 25); wheel(sx * 11.5, y0 - .25, .65, .65, 4, 12)
    for x, y, z in ((-4.35, 10.4, 2.9), (4.35, 10.2, 2.9)): lantern(x, y - .2, z, 1.2, 1.3)
    tuft([(-4.6, 10.2, 0, 1), (4.9, 9.9, 0, 1.2), (-3.3, 12.6, 0, .7), (4.5, 13.7, 0, .8), (-3.4, 17.9, 0, .8), (3.4, 19.3, 0, .8), (-5.3, 7.4, 0, 1.1), (5.4, 7.2, 0, 1.2)], plain('#b89a55', .8, noise_=.3))
    with Cover():
        barrel(-4.55, 8.1, paint='#2f6b78'); barrel(-3.75, 8.25); crate(-2.75, 8.2, 0, 1.0, 4); barrel(-1.8, 8.12, h=1.02, paint='#b0482c'); barrel(-1.02, 8.2); crate(0, 8.22, 0, 1.0, -3, '#533521', '#a87a48'); barrel(1.0, 8.15, h=1.02); barrel(1.78, 8.22, paint='#d2a23c'); crate(2.75, 8.2, 0, 1.02, -5); barrel(3.72, 8.2, h=1.0); barrel(4.5, 8.1, paint='#3f6f63')
        p = Planks(wood('#4f3826', '#a37a52'), .01, 2.)
        for i in range(4):
            for k in range(3): p.add((-4.2 + i * 2.8, 8.62 + .015 * k, .2 + .27 * k), (2.78, .04, .25), (0, R.uniform(-.7, .7), 0))
        p.done(); sack(-2.3, 7.55, 0, 20, .95); sack(3.3, 7.5, 0, -30, .9); sack(3.0, 7.35, .1, 100, .85, True); hay(-.55, 7.35, 0, (1.05, .5, .5), 7, 4200)
        lantern(2.75, 8.0, 1.02, .8, 1.1); tuft([(-3.2, 7.6, 0, .9), (1.4, 7.7, 0, .8), (4.1, 7.6, 0, 1), (-1.5, 7.7, 0, .7)], plain('#b89a55', .8, noise_=.3))
        cactus(-4.2, 7.0, 1.0, .13, 2, 5); stone((4.75, 7.1, .1), .3, rock('#6b4630', '#a0764f', '#c9a178', 3, 3), seed=3); stone((-1.6, 7.0, .05), .16, rock('#6b4630', '#a0764f', '#c9a178', 3, 3), seed=5)

elif NAME == 'canyon':
    sky(48, 150, .17, .6, 1., view=[(0, '#dff0f2'), (.1, '#b5dcea'), (.3, '#62aede'), (.75, '#1f6cba')], gain=1.6); sun(42, 236, 6.2, (1, .9, .74), .6); s.view_settings.exposure = .08
    gm = sand('#a4532e', '#d98a50'); mr = rock('#7e2f1b', '#c2602f', '#eaa868', 1.1, .35); far = rock('#8b3a22', '#c8683a', '#e8a878', .35, .08)
    def gz(X, Y): P = np.stack([X, Y], -1); return (fbm(P, .35, 5) - .5) * .3 + (fbm(P, 3, 4, 2) - .5) * .06 + np.clip((np.abs(X) - 7) / 10, 0, 1) ** 1.5 * 3.2 - .06
    ground(gm, gz, 60, 190); pebbles(mr, 620, gz)
    # duvarlar: yanlarda büyük kaya blokları
    for x, y, w, d, h, sd in ((-17, 17, 17, 18, 13, 2), (-21, 36, 22, 22, 19, 6), (18, 20, 18, 20, 11, 9), (23, 41, 24, 24, 21, 12), (-30, 66, 30, 34, 24, 15), (34, 74, 34, 34, 26, 21)): mesa(x, y, w, d, h, mr, sd, 420, 4, .22)
    for x, y, w, d, h, sd in ((-60, 230, 60, 50, 58, 3), (24, 300, 54, 46, 78, 5), (95, 260, 80, 50, 50, 8), (-150, 320, 100, 60, 66, 14), (190, 350, 110, 60, 72, 17), (-14, 420, 50, 40, 70, 19)): mesa(x, y, w, d, h, far, sd, 300, 4, .3)
    clouds(9, 800, (170, 440), '#ffffff', 8, 2.3, 640)
    # raylar ve tren: sağ arkadan geçer
    p = Planks(wood('#3b2a20', '#7a5c43'), .02, 2.); y0 = 15.5
    for i in range(46): p.add((-15 + i * .66, y0 + .0, .1), (.24, 2.5, .16), (0, 0, R.uniform(-2, 2)))
    p.done()
    for e in (-.72, .72): box((0, y0 + e, .25), (60, .08, .13), plain('#6d5a50', .4, .9, noise_=.3), bevel=.01)
    with Group(3.4, y0, .3, 0, 1.12):  # lokomotif, önü sola
        blk, red, gold = plain('#26282c', .35, .7, noise_=.25), plain('#a8281c', .35, .1, noise_=.18, coat=.4), BRASS(); grn = plain('#1f4a3e', .35, .1, noise_=.18, coat=.4)
        cyl((-.6, 0, 1.55), .62, 3.5, grn, (0, 90, 0), 48); cyl((-2.42, 0, 1.55), .64, .2, blk, (0, 90, 0), 48); cyl((-2.54, 0, 1.55), .5, .08, gold, (0, 90, 0), 48)
        for x in (-1.9, -1.0, -.1, .8): torus((x, 0, 1.55), .63, .022, gold, (0, 90, 0))
        lathe([(.17, 0), (.17, .6), (.2, .7), (.44, 1.12), (.47, 1.2), (.4, 1.27), (.3, 1.2)], blk, (-1.95, 0, 2.05)); torus((-1.95, 0, 3.25), .46, .03, gold)
        lathe([(.24, 0), (.25, .3), (.2, .46), (.08, .55), (1e-3, .57)], gold, (-.75, 0, 2.1)); lathe([(.27, 0), (.28, .34), (.2, .5), (1e-3, .56)], red, (.3, 0, 2.1)); box((-2.35, 0, 2.5), (.4, .4, .46), red, bevel=.03); cyl((-2.58, 0, 2.5), .17, .1, gold, (0, 90, 0)); cyl((-2.64, 0, 2.5), .14, .02, plain('#fff0c4', .2, emit=2.5, noise_=0, bump=0), (0, 90, 0))
        box((1.85, 0, 1.75), (1.5, 1.7, 1.5), grn, bevel=.04); box((1.85, 0, 3.05), (2.0, 2.1, .12), red, bevel=.04)
        for sy in (-1, 1):
            for sx in (1.2, 2.5): box((sx, sy * .8, 2.75), (.12, .1, .6), grn)
            box((-.4, sy * .8, .95), (3.9, .34, .09), red)
            for x, r in ((-1.9, .38), (-1.1, .38)): wheel(x, sy * .78, r + .02, r, 0, 0, plain('#a8281c', .4, .2))
            for x in (.1, 1.45): wheel(x, sy * .78, .64, .62, 0, 0, plain('#a8281c', .4, .2))
            box((.4, sy * .92, .62), (1.9, .06, .1), plain('#c9c4ba', .3, 1.)); cyl((-1.55, sy * .8, .95), .2, .7, blk, (0, 90, 0))
        q = Planks(plain('#a8281c', .4), .01)
        for i in range(9): q.add((-2.95 + abs(i - 4) * .06, -.8 + i * .2, .5), (.06, .07, 1.0), (0, 38, 0), 2)
        q.done(); box((-2.6, 0, .85), (.2, 1.8, .22), red); box((4.2, 0, 1.3), (2.6, 1.7, 1.2), grn, bevel=.04); box((4.2, 0, 1.95), (2.7, 1.8, .1), red)
        for k in range(26): stone((3.3 + R.random() * 1.9, R.uniform(-.6, .6), 2.02 + R.random() * .18), .16, plain('#1b1a1c', .4), seed=k, sub=2)
        for x in (3.4, 5.0):
            for sy in (-1, 1): wheel(x, sy * .78, .42, .4, 0, 0, plain('#a8281c', .4, .2))
        steam = plain('#ffffff', 1.)
    # ahşap köprü kirişi
    p = Planks(wood('#43301f', '#94704c'), .02, 1.6)
    for sx in (-1, 1): p.add((sx * 5.0, 9.05, 2.6), (.34, .34, 5.4), (0, 0, 2), 2); p.add((sx * 4.35, 9.05, 4.1), (1.6, .17, .17), (0, sx * 45, 0)); p.add((sx * 5.0, 10.4, 2.3), (.3, .3, 5.2), (-14, 0, 0), 2)
    p.add((0, 9.05, 4.7), (11.6, .32, .32)); p.add((0, 9.35, 4.95), (12.4, .8, .1)); p.done()
    for x in (-3.4, -1.15, 1.15, 3.4): torus((x, 8.9, 4.5), .055, .014, IRON(), (0, 90, 0))
    for x, y, h, a, sd in ((-6.2, 13, 3.4, 3, 2), (-9.5, 22, 4., 2, 7), (7.6, 12.2, 2.9, 2, 11), (-3.6, 26, 3.3, 2, 4), (9.8, 27, 4.2, 3, 9), (-5.4, 19, 1.7, 1, 13)): cactus(x, y, h, .11 * h ** .7, a, sd, spines=y < 15)
    for x, y, r, sd in ((-5.6, 10.8, .7, 1), (5.9, 10.6, .85, 2), (-7.6, 15, 1.2, 5), (6.6, 9.5, .4, 8)): stone((x, y, .2), r, mr, seed=sd, sub=5)
    tuft([(R.uniform(-6, 6), R.uniform(9.4, 14), .0, R.uniform(.6, 1.2)) for _ in range(22)], plain('#c2a25c', .8, noise_=.3))
    with Cover():
        for x, z, w in ((-3.35, 0, 2.4), (-3.3, .24, 2.3), (-3.4, .48, 2.35), (-3.3, .72, 2.2)):  # travers yığını
            q = Planks(wood('#38281d', '#84654a'), .02, 3.)
            for k in range(3): q.add((x, 7.95 + k * .27, z + .13), (w, .25, .225))
            q.done()
        with Group(.15, 8.25, 0, 3):  # maden arabası
            q = Planks(wood('#4a3120', '#96683f'), .01); w2 = 1.9
            for i in range(5):
                for d in (-1, 1): q.add((0, d * .5, .34 + i * .145), (w2, .05, .14)); q.add((d * w2 / 2, 0, .34 + i * .145), (.05, 1.0, .14))
            q.add((0, 0, .3), (w2, 1., .06)); q.done()
            for d in (-1, 1):
                for x in (-.93, 0, .93): box((x, d * .535, .66), (.09, .02, .82), RUST(), bevel=.004)
                for x in (-.6, .6): cyl((x, d * .42, .2), .2, .09, IRON(), (90, 0, 0), 32); cyl((x, d * .48, .2), .06, .08, IRON(), (90, 0, 0))
            for k in range(42): stone((R.uniform(-.8, .8), R.uniform(-.36, .36), .9 + R.random() * .1), R.uniform(.1, .17), mr if k % 5 else plain('#e2ab3c', .25, 1., noise_=.2), seed=k, sub=3)
        for e in (-.42, .42): box((.1, 8.25 + e, .02), (3.4, .06, .08), RUST())
        stone((1.85, 8.15, .3), .62, mr, (1, .8, .95), 21, 5); stone((2.75, 8.2, .32), .72, mr, (1.05, .8, .85), 23, 5); stone((3.75, 8.1, .3), .7, mr, (1, .8, .9), 26, 5); stone((4.7, 8.1, .3), .75, mr, (1, .8, .9), 28, 5); stone((-1.65, 8.2, .3), .6, mr, (.85, .8, 1.0), 33, 5); stone((-4.95, 8.1, .3), .72, mr, (.8, .8, .95), 35, 5); stone((2.2, 7.55, .1), .3, mr, seed=38); stone((-1.2, 7.5, .05), .22, mr, seed=39); stone((3.3, 7.45, .05), .24, mr, seed=41)
        cactus(4.1, 7.3, .95, .13, 2, 8); barrel(-2.0, 7.45, 0, .27, .7, None); lantern(-3.1, 8.0, .955, .3, 1.1); wheel(-4.2, 7.55, .5, .5, 8, -14)
        tuft([(-2.6, 7.5, 0, .9), (1.3, 7.6, 0, .9), (4.6, 7.4, 0, 1), (-.5, 7.55, 0, .6), (2.8, 7.4, 0, .7)], plain('#c2a25c', .8, noise_=.3))

else:  # ranch
    w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links  # gece göğü: ufka doğru açılan mavi, yıldızlar
    from west import _ramp, _noise, _mix
    d = n.new('ShaderNodeTexCoord').outputs['Generated']; sp = n.new('ShaderNodeSeparateXYZ'); l.new(d, sp.inputs[0]); c = _ramp(n, l, sp.outputs['Z'], [(0, lin('#e08a5a')), (.06, lin('#8a5f8e')), (.2, lin('#33498c')), (.6, lin('#101d4a'))])
    vo = n.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = 130; l.new(d, vo.inputs['Vector']); st = _ramp(n, l, vo.outputs['Distance'], [(.0, 1.), (.07, 0.)]); hs = _ramp(n, l, vo.outputs['Color'], [(.55, 0.), (.95, 1.)]); c2 = _mix(n, l, st, hs, 1., 'MULTIPLY'); up = _ramp(n, l, sp.outputs['Z'], [(.04, 0.), (.2, 1.)]); c2 = _mix(n, l, c2, up, 1., 'MULTIPLY')
    big = n.new('ShaderNodeVectorMath'); big.operation = 'SCALE'; big.inputs[3].default_value = 7; l.new(c2, big.inputs[0]); ad = n.new('ShaderNodeVectorMath'); l.new(c, ad.inputs[0]); l.new(big.outputs[0], ad.inputs[1])
    milk = _noise(n, l, d, (1.2, 1, 2.2), 2.2, 9, .62, .6); mk = n.new('ShaderNodeVectorMath'); mk.operation = 'SCALE'; mk.inputs[0].default_value = lin('#7d8fd8'); mr_ = n.new('ShaderNodeMapRange'); mr_.inputs[1].default_value, mr_.inputs[2].default_value, mr_.inputs[4].default_value = .52, .8, .5; l.new(milk, mr_.inputs[0]); l.new(mr_.outputs[0], mk.inputs[3]); a2 = n.new('ShaderNodeVectorMath'); l.new(ad.outputs[0], a2.inputs[0]); l.new(mk.outputs[0], a2.inputs[1])
    l.new(a2.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = .62
    sun(34, 28, .75, (.62, .74, 1), 1.); sun(24, 215, .55, (.6, .7, 1), 3.); s.view_settings.exposure = .8
    gm = sand('#7c5a3c', '#a98457')
    def gz(X, Y): P = np.stack([X, Y], -1); return (fbm(P, .4, 5) - .5) * .2 + (fbm(P, 3, 4, 2) - .5) * .05 - .03
    ground(gm, gz, 60, 200); pebbles(rock('#5a4636', '#8a7058', '#b09676', 4, 4), 360, gz)
    me = bpy.data.meshes.new('moon'); bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32, radius=21, location=(-236, 480, 190)); o = bpy.context.object; mm, nn, ll, pp = __import__('west')._new('moon'); f = _noise(nn, ll, nn.new('ShaderNodeTexCoord').outputs['Object'], s=.09, detail=7); ll.new(_ramp(nn, ll, f, [(.38, lin('#c9c0a4')), (.6, lin('#fff6da'))]), pp.inputs['Emission Color']); pp.inputs['Emission Strength'].default_value = 2.4; pp.inputs['Base Color'].default_value = (0, 0, 0, 1); o.data.materials.append(mm); o.visible_diffuse = o.visible_shadow = False
    hl = rock('#3a3a55', '#565470', '#77718a', .4, .06)
    for x, y, w_, d_, h, sd in ((-160, 330, 170, 80, 46, 1), (20, 420, 220, 90, 54, 4), (190, 350, 170, 80, 48, 7)): mesa(x, y, w_, d_, h, hl, sd, 240, 3, .5)
    # ahır
    with Group(6.6, 25, 0, -24, 1.0):
        rb = Planks(wood('#3d2519', '#8a5a40', '#a8321f', .42), .008); wt = Planks(wood('#6b543e', '#cdb591', '#efe6d2', .38), .01); Wd, Hh = 9., 4.2
        n_ = 46
        for i in range(n_):
            x = -Wd / 2 + Wd * (i + .5) / n_; t = abs(x) / (Wd / 2); top = Hh + (2.6 * (1 - (t - .55) / .45 * .62) if t > .55 else 2.6 + .9 * (1 - t / .55)) * 1.0 if True else 0; top = Hh + (3.5 - t / .55 * .9 if t < .55 else 2.6 * (1 - (t - .55) / .45))
            if abs(x) < 1.55: rb.add((x, 0, 3.05 + (top - 3.05) / 2), (Wd / n_ * .97, .05, top - 3.05), grain=2)
            else: rb.add((x, 0, top / 2), (Wd / n_ * .97, .05, top), grain=2)
        for i in range(24): rb.add((-Wd / 2, .3 + i * .42, Hh / 2), (.05, .41, Hh), grain=2); rb.add((Wd / 2, .3 + i * .42, Hh / 2), (.05, .41, Hh), grain=2)
        pr = [(-Wd / 2 - .35, Hh - .3), (-Wd * .275, Hh + 2.65), (0, Hh + 3.6), (Wd * .275, Hh + 2.65), (Wd / 2 + .35, Hh - .3)]
        rf = Planks(wood('#2f2622', '#6a5a50'), .01, 2.)
        for (x0, z0), (x1, z1) in zip(pr, pr[1:]):
            L = math.hypot(x1 - x0, z1 - z0); a = -math.degrees(math.atan2(z1 - z0, x1 - x0)); wt.add(((x0 + x1) / 2, -.12, (z0 + z1) / 2), (L + .12, .16, .24), (0, a, 0))
            for k in range(7): u = (k + .5) / 7; rf.add((x0 + (x1 - x0) * u, 5, z0 + (z1 - z0) * u + .1), (L / 7 * 1.08, 10.6, .05), (0, a, 0), 1)
        rf.done(); box((0, .6, 1.5), (3.05, .05, 3.0), plain('#e8923a', .6, emit=.95, noise_=.6, scale=1.6, bump=0), bevel=0); L_ = bpy.data.objects.new('L', bpy.data.lights.new('L', 'AREA')); bpy.context.collection.objects.link(L_); L_.location = (0, -.3, 1.9); L_.rotation_euler = (math.radians(-68), 0, 0); L_.data.energy, L_.data.color, L_.data.size = 420, (1, .6, .26), 2.6
        for sx in (-1, 1):
            for i in range(7): rb.add((sx * (2.35 + .0) + (i - 3) * .22, -.22, 1.5), (.21, .05, 2.95), grain=2)
            for z in (.2, 1.5, 2.8): wt.add((sx * 2.35, -.27, z), (1.56, .05, .17))
            wt.add((sx * 2.35, -.28, .85), (1.75, .04, .15), (0, sx * 40, 0)); wt.add((sx * 2.35, -.28, 2.15), (1.75, .04, .15), (0, -sx * 40, 0)); wt.add((sx * 1.58, -.05, 1.5), (.18, .12, 3.1))
        wt.add((0, -.05, 3.1), (3.5, .14, .2)); box((0, -.04, 5.35), (1.3, .04, 1.3), plain('#ffb050', .6, emit=1.6, noise_=.3, scale=1.5, bump=0), bevel=0)
        for sx in (-1, 1): wt.add((sx * .68, -.07, 5.35), (.15, .08, 1.5)); wt.add((0, -.07, 5.35 + sx * .68), (1.5, .08, .15))
        rb.done(); wt.done(); [hay(x, -.9 - .1 * i, z, rot=8 * i, seed=20 + i) for i, (x, z) in enumerate(((-.8, 0), (.45, 0), (-.15, .62)))]
    # yel değirmeni ve ev
    with Group(-9.2, 27):
        p = Planks(wood('#4a3b2e', '#8c755a'), .01, 2.); K = 9.5
        for sx in (-1, 1):
            for sy in (-1, 1): a, b = Vector((sx * 1.25, sy * 1.25, 0)), Vector((sx * .2, sy * .2, K)); d_ = b - a; p.add(((a + b) / 2), (.13, .13, d_.length), (math.degrees(math.atan2(-d_.y, d_.z)), math.degrees(math.atan2(d_.x, d_.z)), 0), 2)
        for i in range(5):
            z = 1.2 + i * 1.7; q = 1.25 - 1.05 * z / K
            for sy in (-1, 1): p.add((0, sy * q, z), (q * 2, .07, .1)); p.add((sy * q, 0, z), (.07, q * 2, .1)); p.add((0, sy * q, z + .85), (math.hypot(2 * q, 1.7), .05, .08), (0, 40 * sy, 0))
        p.done(); mt = plain('#a9adb2', .45, .7, noise_=.3)
        with Group(0, -.5, K + .25, 0, 1, 0, 9):
            for i in range(18): a = 2 * pi * i / 18; box((math.cos(a) * .95, 0, math.sin(a) * .95), (1.15, .03, .27), mt, (28, -math.degrees(a), 0), .004)
            torus((0, .02, 0), 1.0, .02, mt, (90, 0, 0)); cyl((0, -.03, 0), .14, .2, IRON(), (90, 0, 0))
        box((0, 1.1, K + .25), (.04, 1.3, .8), plain('#a8321f', .5, noise_=.25)); box((0, .3, K + .25), (.06, 1.4, .06), IRON())
    building(-7.2, 17.5, 6.4, 3.1, -1, '#9c7a55', '#e9dcc0', None, None, font=RYE, top='gable', floors=1, glow=3.2)
    # çiftlik kapısı
    p = Planks(wood('#4a3223', '#94704c'), .02, 1.6)
    for sx in (-1, 1): p.add((sx * 5.0, 9.05, 2.6), (.34, .34, 5.4), (0, 0, 2), 2); p.add((sx * 4.4, 9.05, 4.15), (1.5, .16, .16), (0, sx * 45, 0))
    p.add((0, 9.05, 4.7), (11.6, .32, .32)); p.done(); sb = Planks(wood('#4a3322', '#8a6846', '#24405a', .36), .012)
    for i in range(3): sb.add((0, 8.98, 5.3 + i * .22), (5.2, .08, .215))
    p2_done(); sb.done(); text('STARLIGHT RANCH', (0, 8.92, 5.52), .47, plain('#f4dfae', .6, noise_=.2, scale=15), font=RYE)
    for x in (-3.4, -1.15, 1.15, 3.4): torus((x, 8.92, 4.5), .055, .014, IRON(), (0, 90, 0))
    a, b = Vector((-5, 8.8, 4.35)), Vector((5, 8.8, 4.35))
    for (a, b, k, sg) in ((Vector((-5, 8.95, 4.4)), Vector((-11, 16, 3.6)), 7, .5), (Vector((5, 8.95, 4.4)), Vector((9.5, 22, 4.6)), 9, .9), (Vector((-5, 12.5, 4.2)), Vector((5.5, 13.5, 4.4)), 13, .7)):  # ışık zinciri
        f = lambda t: a + (b - a) * t + Vector((0, 0, -sg * 4 * t * (1 - t))); tube([f(i / 16) for i in range(17)], .009, plain('#1f1a18', .8), 2)
        for i in range(k):
            q = f((i + .5) / k); ball(q + Vector((0, 0, -.09)), .062, plain('#ffce7a', .4, emit=9, noise_=0, bump=0), (1, 1, 1.25), 14); L = bpy.data.objects.new('L', bpy.data.lights.new('L', 'POINT')); bpy.context.collection.objects.link(L); L.location = q + Vector((0, 0, -.2)); L.data.energy, L.data.color, L.data.shadow_soft_size = 9, (1, .62, .28), .09
    for x0, x1, y in ((-16, -5.6, 12), (5.6, 18, 13)): fence(x0, x1, y, 1.2)
    hay(1.2, 13.6, 0, rot=20); hay(2.6, 12.9, 0, rot=-35); hay(1.9, 13.5, .62, rot=5); barrel(-5.7, 11); wheel(5.3, 10.5, .62, .62, 84, 12); cactus(-6.4, 10.4, 2.6, .2, 2, 4); cactus(8.3, 15, 3.1, .22, 3, 6)
    tuft([(R.uniform(-7, 7), R.uniform(9.4, 15), .0, R.uniform(.6, 1.2)) for _ in range(24)], plain('#a89560', .8, noise_=.3))
    with Cover():
        hay(-4.6, 8.2, 0, (1.15, .62, .52), 4, seed=1); hay(-4.55, 8.25, .5, (1.15, .62, .5), -6, seed=2); hay(-3.35, 8.2, 0, (1.15, .62, .52), -3, seed=3); hay(-3.4, 8.22, .5, (1.15, .62, .5), 5, seed=4)
        fence(-2.75, 2.75, 8.2, 1.0, 4, wood('#57402d', '#ad8961'), 1.83); hay(3.35, 8.2, 0, (1.15, .62, .52), 5, seed=5); hay(3.4, 8.22, .5, (1.15, .62, .5), -4, seed=6); hay(4.55, 8.2, 0, (1.15, .62, .52), -4, seed=7); hay(4.6, 8.25, .5, (1.15, .62, .5), 7, seed=8)
        barrel(-1.95, 7.6, paint='#24405a'); crate(1.85, 7.65, 0, .78, 12); lantern(1.85, 7.62, .79, 5.5, 1.25); lantern(-1.95, 7.6, .985, 4.5, 1.15); sack(2.55, 7.45, 0, 30, .8); wheel(0.0, 7.95, .55, .55, 0, -8)
        with Group(-3.0, 7.45, 0, 20): torus((0, 0, .04), .24, .022, plain('#b08d57', .9, noise_=.3, scale=40)); torus((.02, .01, .08), .22, .022, plain('#b08d57', .9, noise_=.3, scale=40)); torus((0, -.01, .12), .23, .022, plain('#b08d57', .9, noise_=.3, scale=40))
        tuft([(-2.4, 7.6, 0, .9), (.9, 7.7, 0, .8), (4.0, 7.5, 0, 1), (-.8, 7.7, 0, .7), (3.1, 7.5, 0, .7)], plain('#a89560', .8, noise_=.3))
        L = bpy.data.objects.new('L', bpy.data.lights.new('L', 'AREA')); bpy.context.collection.objects.link(L); L.location = (0, 1.5, 4.5); L.rotation_euler = (math.radians(52), 0, 0); L.data.energy, L.data.color, L.data.size = 110, (1, .75, .5), 3

cam = camera(2.); t0 = time.time()
kids = lambda o: [o] + [c for q in o.children for c in kids(q)]
covers = {q for o in cover for q in kids(o)}
if 'env' in sys.argv:  # yansıma küresi: hedeflerin durduğu yerden
    c = bpy.data.objects.new('env', bpy.data.cameras.new('env')); bpy.context.collection.objects.link(c); c.location = (0, 6.2, 2.2); c.rotation_euler = (pi / 2, 0, 0); c.data.type = 'PANO'
    try: c.data.panorama_type = 'EQUIRECTANGULAR'
    except Exception: c.data.cycles.panorama_type = 'EQUIRECTANGULAR'
    s.camera = c; s.render.resolution_x, s.render.resolution_y = 1024, 512; s.cycles.samples = 48; s.render.image_settings.file_format = 'HDR'; s.render.filepath = f'{OUT}/{NAME}_env.hdr'; bpy.ops.render.render(write_still=True); print('env', time.time() - t0); sys.exit()
vl = s.view_layers[0]; vl.use_pass_z = True; s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER' if 0 else 'PNG'
# uzaklık: ayrı, tek örnekli EXR
if 'sky' in sys.argv or 'solid' in sys.argv:  # yalnız gök ve bulutlar ya da onların dışında kalan her şeyin maskesi
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE', 'FONT') and (o.data.name.startswith('c.') or o.data.name == 'c') == ('solid' in sys.argv): o.hide_render = True
    s.render.film_transparent = 'solid' in sys.argv; s.cycles.use_denoising = False; s.cycles.samples = 24; s.cycles.max_bounces = 0; s.render.filepath = f"{OUT}/{NAME}_{'solid' if 'solid' in sys.argv else 'sky_old' if 'eskibulut' in sys.argv else 'sky'}.png"; s.render.image_settings.color_depth = '16'; bpy.ops.render.render(write_still=True); sys.exit()
if 'beauty' in sys.argv or len(sys.argv) < 6:
    s.render.filepath = f'{OUT}/{NAME}.png'; s.render.image_settings.color_depth = '16'; bpy.ops.render.render(write_still=True); print('görüntü', round(time.time() - t0))
s.cycles.use_denoising = False; s.cycles.samples = 32; s.cycles.use_adaptive_sampling = False; s.cycles.max_bounces = 0; s.render.film_transparent = True; s.render.image_settings.color_depth = '8'
hid = [o for o in bpy.data.objects if o not in covers and o.type in ('MESH', 'CURVE', 'FONT')]
for o in hid: o.hide_render = True
s.render.filepath = f'{OUT}/{NAME}_cover.png'; bpy.ops.render.render(write_still=True); print('siper', round(time.time() - t0))
for o in hid: o.hide_render = False
fog = bpy.data.materials.new('z'); fog.use_nodes = True; nt = fog.node_tree; nt.nodes.clear(); e = nt.nodes.new('ShaderNodeEmission'); cd = nt.nodes.new('ShaderNodeCameraData'); mt = nt.nodes.new('ShaderNodeMath'); mt.operation = 'DIVIDE'; mt.inputs[1].default_value = 1000.; nt.links.new(cd.outputs['View Z Depth'], mt.inputs[0]); nt.links.new(mt.outputs[0], e.inputs[0]); o_ = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(e.outputs[0], o_.inputs[0])
vl.material_override = fog; s.cycles.samples = 8; s.view_settings.view_transform = 'Raw' if 'Raw' in [v.identifier for v in s.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = 0
s.render.image_settings.file_format = 'OPEN_EXR'; s.render.image_settings.color_depth = '32'; s.render.filepath = f'{OUT}/{NAME}_z.exr'; bpy.ops.render.render(write_still=True); print('uzaklık', round(time.time() - t0))
