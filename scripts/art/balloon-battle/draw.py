"""Balloon Battle çizimleri (bpy 5.x): TITAN=titan.ttf python draw.py CIKTI [örnek] [ad,ad]
Her puanın balonu ayrı bir canlandırma tarzındadır: 10 lastik (3B, tek kare), 20 kâğıt (6 kare, kendi çevresinde döner), 30 oyun hamuru (4 kare, yüzeyi titrer),
50 altın folyo yıldız (5 kare). 40 mürekkep ve 50 piksel balonları oyun kendisi çizer (stage.ts). Kirpi ve kaktüs: dörder duruş.
Birim: balonun yarıçapı 1, ortası (0,0); kahramanların ayağı z=0. Ortak takım: ../crazy-weather/kids.py"""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../crazy-weather', HERE + '/../achoo', HERE + '/../clock']
import kids
from kids import *
from mathutils import noise

# ---- balonlar --------------------------------------------------------------
def shape(t, low=1.22):
    """Balon profili; t: tepeden aşağı 0..pi. (yarıçap, yükseklik)"""
    z = math.cos(t); s = math.sin(t); d = max(0, -z); return s * (1 - .16 * d * d), z if z > 0 else z * (1 + (low - 1) * d ** .7)
def surface(m, f=None, n=160, k=110, low=1.22):
    A = np.zeros((n, k, 3)); T = np.linspace(.0005, pi - .0005, k)
    for j, t in enumerate(T):
        r_, z = shape(t, low)
        for i, a in enumerate(np.linspace(0, 2 * pi, n, endpoint=False)):
            q = 1 + (f(math.sin(a) * r_, -math.cos(a) * r_, z) if f else 0); A[i, j] = (math.sin(a) * r_ * q, -math.cos(a) * r_ * q, z * q)
    return kit.grid('b', A, m, close_u=True)
def rubber():
    m = mat('rubber', lin('#E3262E'), .16, 0, 1, sss=.35, sss_color=(.6, .08, .05)); surface(m); lathe([(.05, 0), (.075, -.05), (.09, -.1), (.16, -.2), (.13, -.215), (0, -.17)], m, loc=(0, 0, -1.16)); torus((0, 0, -1.24), .075, .035, m)
def paper(i):
    """On iki dilimli kâğıt balon; her karede bir dilimin altıda biri kadar döner, katlar hafifçe oynar."""
    g = random.Random(i * 7 + 1); C = [cloth('#2B8BE0', .95, 150, .18, .12, .1), cloth('#EAF6FF', .95, 150, .18, .12, .1)]; N = 12; V = 11; ph = i * 2 * pi / 6 / 6
    ring = [[(shape(t)[0] * (1 + g.uniform(-.012, .012)), shape(t)[1] + g.uniform(-.008, .008)) for t in np.linspace(.12, pi - .16, V)] for _ in range(2 * N)]
    for q in range(N):
        v = []; f = []
        for s in range(3):
            a = (q + s / 2) * 2 * pi / N + ph; R_ = ring[(2 * q + s) % (2 * N)]; k = 1.02 if s != 1 else .93
            v += [(math.sin(a) * r_ * k, -math.cos(a) * r_ * k, z) for r_, z in R_]
        for s in range(2):
            for j in range(V - 1): f.append((s * V + j, s * V + j + 1, (s + 1) * V + j + 1, (s + 1) * V + j))
        me = bpy.data.meshes.new('p'); me.from_pydata(v, [], f); me.materials.append(C[q % 2]); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); t = o.modifiers.new('t', 'SOLIDIFY'); t.thickness = .018
    y = cloth('#FFC93C', .9, 150, .18, .12, .1); cyl((0, 0, 1.0), .2, .07, y, b=.01, seg=12); cyl((0, 0, -1.2), .22, .14, y, b=.01, seg=12); torus((0, 0, 1.1), .07, .018, y, (90, 0, 0))
def clay(i):
    """Oyun hamuru: parmak izleri ve ezikler her karede başka yerdedir."""
    g = random.Random(40 + i); m = mat('clay', lin('#46B84A'), .62, 0, .12, sss=.18, sss_color=(.2, .5, .1)); n, l, b = kit.nodes(m); tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Location'].default_value = (i * 3.1, i * 1.7, i); w = n.new('ShaderNodeTexWave'); w.wave_type = 'RINGS'; w.inputs['Scale'].default_value, w.inputs['Distortion'].default_value, w.inputs['Detail'].default_value = 7, 9, 1
    no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 3.2; b1, b2 = n.new('ShaderNodeBump'), n.new('ShaderNodeBump'); b1.inputs['Strength'].default_value, b1.inputs['Distance'].default_value = .16, .02; b2.inputs['Strength'].default_value, b2.inputs['Distance'].default_value = .5, .11
    l.new(tc.outputs['Object'], mp.inputs['Vector']); [l.new(mp.outputs[0], t.inputs['Vector']) for t in (w, no)]; l.new(w.outputs['Fac'], b1.inputs['Height']); l.new(no.outputs['Fac'], b2.inputs['Height']); l.new(b2.outputs['Normal'], b1.inputs['Normal']); l.new(b1.outputs['Normal'], b.inputs['Normal'])
    D = []
    for _ in range(9): a, z = g.uniform(-1.5, 1.5), g.uniform(-.85, .9); D.append((math.sin(a) * math.sqrt(1 - z * z), -math.cos(a) * math.sqrt(1 - z * z), z, g.uniform(.2, .34), g.uniform(.045, .085)))
    def f(x, y, z): return .035 * noise.noise((x * 1.7 + i * 5, y * 1.7, z * 1.7)) - sum(d * math.exp(-((x - a) ** 2 + (y - b_) ** 2 + (z - c) ** 2) / (s * s)) for a, b_, c, s, d in D)
    surface(m, f, 110, 80, 1.14); [ball((math.sin(a) * .13, -math.cos(a) * .13, -1.2), .1, m, (1, 1, .8), seg=20) for a in np.arange(5) * 1.257 + i * .3]; torus((0, 0, -1.1), .12, .055, mat('ring', lin('#2F8F36'), .65, 0, .1))
def star(i):
    """Altın folyo yıldız: kenarı büzgülü yastık; beş karede sağa sola döner."""
    m = mat('foil', lin('#FFC21F'), .24, .55, .8); n = 400; k = 40; A = np.zeros((n, 2 * k, 3))
    def R_(a): q = (a / (2 * pi / 5)) % 1; q = abs(q - .5) * 2; return 1 / (((1 - q) * 1.42) ** 3 + (q * .84 + .06) ** 3) ** .333 * .0 + (.74 + .53 * q ** 1.6 * (1 - .12 * q ** 6))
    for u, a in enumerate(np.linspace(0, 2 * pi, n, endpoint=False)):
        e = R_(a)
        for v in range(2 * k):
            s = 1 - abs(v / (2 * k - 1) * 2 - 1); s = math.sin(s * pi / 2); side = -1 if v < k else 1; th = .46 * (1 - s ** 2.6) ** .6 + .02; w = 1 + .008 * math.sin(a * 60) * s ** 9; A[u, v] = (math.sin(a) * e * s * w, side * (th + .011 * math.sin(a * 30 + side) * s ** 6), math.cos(a) * e * s * w)
    o = kit.grid('star', A, m, close_u=True); o.rotation_euler = (0, 0, math.radians((-26, -13, 0, 13, 26)[i])); [kit.area((x, -5, z), (0, 0, 0), p, s_, c) for x, z, p, s_, c in ((-4, 4, 260, 2.4, (1, .97, .9)), (4.5, 0, 150, 1.6, (1, .8, .5)), (0, -4, 60, 3, (1, .6, .25)))]
def cloud(): a = [ball(p, r_, '#FFFFFF', seg=36) for p, r_ in (((-1.2, .1, -.25), .5), ((-.55, 0, .2), .66), ((.25, 0, .38), .72), ((.3, -.1, -.3), .6), ((-.5, -.05, -.32), .56), ((1.05, 0, -.18), .52))]; ap(); fuse(a, vinyl('#FFFFFF', .9, 0), .04, 12)
def wind():
    """Rüzgâr bulutu: rakibe esen, yanakları şiş bulut. Sağa üfler."""
    c = '#8FA6C9'; a = [ball(p, r_, c, seg=36) for p, r_ in (((-1.1, .1, -.1), .62), ((-.5, 0, .4), .72), ((.25, 0, .42), .7), ((.1, -.1, -.3), .72), ((-.65, -.05, -.35), .66), ((.8, 0, .02), .6))]; ap(); fuse(a, vinyl(c, .75, .1), .04, 10); d = M('#25304A', .3, coat=.6)
    for x in (.22, .78): ball((x, -.86, .32), .13, d, (.8, .5, 1.15)); ball((x + .04, -.93, .39), .04, '#FFFFFF'); line([(x - .17 * (1 if x < .5 else -1), -.86, .62), (x + .16 * (1 if x < .5 else -1), -.9, .48)], .05, d)
    ball((.05, -.72, -.1), .2, M('#C97F9E', .7), (1.1, .4, .8)); ball((1.0, -.52, -.05), .16, M('#C97F9E', .7), (.8, .6, .8)); torus((.62, -.84, -.14), .13, .06, vinyl('#7C93B8'), (90, 0, 18)); ball((.62, -.8, -.14), .13, M('#3A2742', .8), (1, .3, 1))

# ---- kahramanlar -----------------------------------------------------------
def eyes(x, y, z, r_, mood):
    d = M('#1C1A22', .15, coat=1); w = M('#FFFFFF', .2, coat=.8)
    for q in (-1, 1):
        if mood == 'win': line([(q * x - r_ * .8, y - .05, z - .04), (q * x - r_ * .4, y - .08, z + r_ * .55), (q * x, y - .09, z + r_ * .75), (q * x + r_ * .4, y - .08, z + r_ * .55), (q * x + r_ * .8, y - .05, z - .04)], .045, d); continue
        ball((q * x, y, z), r_, w, (.9, .5, 1.08)); up = {'idle': 0, 'shoot': .28, 'sad': -.3}[mood]; ball((q * x - q * .03, y - r_ * .36, z + up * r_), r_ * .62, d, (.95, .5, 1.05)); ball((q * x - q * .03 - .05, y - r_ * .62, z + up * r_ + r_ * .26), r_ * .19, w)
        if mood == 'shoot': line([(q * (x - r_ * .75), y - .08, z + r_ * .95), (q * (x + r_ * .7), y - .02, z + r_ * 1.35)], .05, d)
        if mood == 'sad': line([(q * (x - r_ * .7), y - .08, z + r_ * 1.4), (q * (x + r_ * .8), y - .02, z + r_ * 1.0)], .042, d)
def lips(y, z, s, mood):
    d = M('#5A1019', .6)
    if mood == 'idle': line([(-.17 * s, y + .03, z + .05 * s), (0, y, z - .05 * s), (.17 * s, y + .03, z + .05 * s)], .032 * s, d)
    elif mood == 'shoot': line([(-.15 * s, y + .02, z), (0, y, z - .015), (.15 * s, y + .02, z)], .04 * s, d)
    elif mood == 'sad': line([(-.15 * s, y + .03, z - .06 * s), (0, y, z + .03 * s), (.15 * s, y + .03, z - .06 * s)], .034 * s, d)
    else: prism([(math.cos(a) * .24 * s, math.sin(a) * .26 * s) for a in np.linspace(pi, 2 * pi, 24)], .08, d, loc=(0, y + .03, z + .1), b=.02); ball((0, y - .02, z - .06 * s), .12 * s, M('#F0808C', .4), (1.1, .3, .7))
def band(c, r_, z, sy, dk, x=1):
    """Yarışmacı bandı: alında kuşak, yanda uçuşan iki uç."""
    m = cloth(c, .7, 90, .2, .3, .3); turn([(r_, z - .11), (r_ + .035, z - .08), (r_ + .035, z + .08), (r_, z + .11)], m, sy, None, 120, .02); k = r_ * x; ball((k, .12, z), .11, m, (1, 1, .9))
    for a, b in ((.62, .1), (.5, -.26)): P = np.array([[(k + u * a + .05 * math.sin(v), .14 + .06 * math.sin(u * 7), z + b * u + .09 * math.sin(u * 6) + (v - .5) * (.1 + .12 * u)) for v in (0, .5, 1)] for u in np.linspace(0, 1, 14)]); kit.grid('uc', P, m).modifiers.new('t', 'SOLIDIFY').thickness = .025
def spike():
    if 'spk' in bpy.data.meshes: return bpy.data.meshes['spk']
    o = lathe([(.0, 0), (.075, .0), (.06, .2), (.036, .36), (0, .52)], vinyl('#5B3A26', .5, .2)); o.data.name = 'spk'; o.data.materials.append(vinyl('#F0DFC0', .5, .2))
    for p in o.data.polygons: p.material_index = 1 if p.center.z > .27 else 0
    me = o.data; bpy.data.objects.remove(o); return me
def hedgehog(mood):
    fur, tan, dk = vinyl('#6B452C', .8, 0), vinyl('#F3CFA0', .5, .2), M('#1C1A22', .12, coat=1); up = mood in ('win', 'shoot')
    ball((0, .12, 1.12), .98, fur, (1, .86, 1.02)); a = [ball((0, -.3, 1.18), .74, '#FFFFFF', (1.02, .8, .86)), ball((0, -.36, .72), .6, '#FFFFFF', (1.04, .76, .86)), ball((0, -.86, 1.02), .27, '#FFFFFF', (1.05, 1, .85))]; ap(); fuse(a, tan, .025, 9)
    me = spike(); g = random.Random(5); n = 430; ga = pi * (3 - math.sqrt(5))
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; r_ = math.sqrt(1 - z * z); t = i * ga; v = Vector((math.cos(t) * r_, math.sin(t) * r_, z))
        if v.y < -.1 and v.z < .62 or v.y < -.42 or v.z < -.8: continue
        o = bpy.data.objects.new('s', me); bpy.context.collection.objects.link(o); o.location = (v.x * .9, .12 + v.y * .78, 1.12 + v.z * .92); e = (v + Vector((g.uniform(-.16, .16), .25, g.uniform(-.1, .22) + .1))).normalized(); o.rotation_euler = e.to_track_quat('Z', 'Y').to_euler(); k = g.uniform(.85, 1.2) * (1.12 if up else .8 if mood == 'sad' else 1); o.scale = (1, 1, k)
    [(ball((q * .74, -.36, 1.72), .19, vinyl('#6B452C', .7), (1, .55, 1)), ball((q * .73, -.45, 1.71), .12, vinyl('#E9A98A', .6), (1, .5, 1))) for q in (-1, 1)]
    ball((0, -1.13, 1.1), .125, dk, (1.2, .9, .9)); eyes(.3, -.86, 1.36, .19, mood); lips(-1.05, .82, 1, mood); [ball((q * .53, -.79, 1.0), .12, M('#F08F86', .8), (1.1, .4, .8)) for q in (-1, 1)]
    band('#E3262E', .81, 1.66, .98, None, -1)
    for q in (-1, 1):
        p = {'idle': [(q * .6, -.55, .86), (q * .8, -.72, .66), (q * .72, -.9, .52)], 'shoot': [(q * .62, -.55, .9), (q * .95, -.75, 1.1), (q * 1.0, -.9, 1.42)] if q > 0 else [(q * .6, -.55, .86), (q * .86, -.75, .75), (q * .62, -.95, .74)], 'win': [(q * .66, -.5, .95), (q * 1.05, -.6, 1.3), (q * 1.12, -.68, 1.75)], 'sad': [(q * .6, -.55, .8), (q * .7, -.7, .5), (q * .66, -.76, .28)]}[mood]
        a = pill(p, [.15, .13, .15]); ap(); fuse(a, tan, .016, 5); a = [ball((q * .4, -.42, .12), .22, '#FFFFFF', (1, 1.35, .62))]; ap(); fuse(a, vinyl('#D9A877', .55), .016, 4)
def cactus(mood):
    g1, g2 = vinyl('#4FB45C', .5, .3), vinyl('#3E9C4E', .5, .3); up = mood in ('win', 'shoot'); pot = vinyl('#2B6FD0', .25, .9)
    lathe([(0, 0), (.5, 0), (.66, .5), (.7, .52), (.74, .55), (.74, .74), (.68, .77), (.6, .74), (0, .7)], pot); torus((0, 0, .3), .575, .03, M('#FFFFFF', .3, coat=.6)); cyl((0, 0, .71), .62, .06, '#6B4630', b=.02)
    N = 12; rb = lambda a, z: .045 * abs(math.cos(a * N / 2)) ** .7 * min(1, (2.62 - z) * 1.6)
    turn([(.001, .7), *soft([(.5, .7), (.63, 1.1), (.68, 1.6), (.62, 2.1), (.42, 2.46), (.2, 2.6)], 60), (.001, 2.63)], g1, .92, rb, 240, 0)
    w = M('#FFF8E2', .5); g = random.Random(3)
    for k in range(N):
        a = (k + .0) * 2 * pi / N; 
        for z in np.arange(.95, 2.45, .24):
            z += .12 * (k % 2); R_ = float(np.interp(z, [.7, 1.1, 1.6, 2.1, 2.46], [.5, .63, .68, .62, .42])) + .045
            if math.cos(a) > .5 and 1.1 < z < 2.05: continue
            for t in (-.5, 0, .5): v = Vector((math.sin(a + t * .5), -math.cos(a + t * .5) * .92, .35 * (t == 0))); p = Vector((math.sin(a) * R_, -math.cos(a) * R_ * .92, z)); line([p, p + v * .08, p + v * (.2 if up else .15)], [.014, .011, .003], w, 3)
    for q in (-1, 1):   # kollar
        P = {'idle': [(.5, 0, 1.25), (.95, -.05, 1.25), (1.08, -.08, 1.45), (1.08, -.08, 1.8)], 'shoot': [(.5, 0, 1.3), (.98, -.1, 1.45), (1.12, -.16, 1.75), (1.12, -.16, 2.2)] if q < 0 else [(.5, 0, 1.25), (.95, -.1, 1.15), (1.1, -.16, 1.3), (1.05, -.3, 1.55)], 'win': [(.5, 0, 1.4), (.92, -.05, 1.62), (1.1, -.08, 1.95), (1.22, -.08, 2.4)], 'sad': [(.5, 0, 1.3), (.9, -.05, 1.3), (1.06, -.08, 1.08), (1.06, -.08, .84)]}[mood]
        a = pill([(q * x, y, z) for x, y, z in soft(P, 14)], [.2] * len(soft(P, 14))); ap(); fuse(a, g2, .018, 5); e = P[-1]; d = 1 if e[2] > P[-2][2] else -1; [line([(q * e[0] + math.sin(t) * .15, e[1] - .08, e[2] + d * (.1 + .06 * math.cos(t))), (q * e[0] + math.sin(t) * .3, e[1] - .1, e[2] + d * (.16 + .14 * math.cos(t)))], [.014, .004], w, 3) for t in (-1.1, -.4, .4, 1.1)]
    for k in range(7): a = k * 2 * pi / 7; ball((math.sin(a) * .15, -math.cos(a) * .13 - .02, 2.68), .12, vinyl('#F0569A', .5), (1, .8, .55), (0, math.degrees(a) % 1, 0), 20)
    ball((0, -.05, 2.75), .085, vinyl('#FFD23F', .5)); eyes(.25, -.66, 1.62, .18, mood); lips(-.7, 1.24, 1, mood); [ball((q * .43, -.56, 1.36), .1, M('#F58FA0', .8), (1.1, .4, .8)) for q in (-1, 1)]; band('#2B6FD0', .665, 1.98, .93, None, 1)

# ---- logo ------------------------------------------------------------------
def logo():
    f = bpy.data.fonts.load(os.environ['TITAN']); dark = vinyl('#23315C', .4, .4)
    def row(w, z0, size, K):
        L = []
        for i, ch in enumerate(w):
            if ch == '*': L.append((None, size * .63)); continue
            o = text(ch, (0, 0, 0), size, vinyl(K[i], .2, .9), d=.13); o.data.font = f; o.data.bevel_depth = .06; o.data.bevel_resolution = 4; bpy.context.view_layer.update(); L.append((o, o.dimensions.x))
        x = -sum(q + .1 for _, q in L) / 2
        for i, (o, q) in enumerate(L):
            z = z0 + .1 * math.sin(i * 2.1); X = x + q / 2; x += q + .1
            if o is None:
                m = mat('lb', lin(K[i]), .14, 0, 1, sss=.3, sss_color=(.5, .2, .2)); z += -.02 if i % 2 else .16
                with G(X, -.1, z, 0, size * .325): surface(m); lathe([(.08, 0), (.2, -.18), (.16, -.2), (0, -.14)], m, loc=(0, 0, -1.17)); ball((-.42, -.72, .45), .17, M('#FFFFFF', .3), (.75, .35, 1.25), (0, 32, 0))
                with G(X, .16, z, 0, size * .325 + .085): surface(dark)
                continue
            o.location = (X, 0, z); o.rotation_euler = (pi / 2, math.radians((-6, 5, -3, 6, -5, 4, -4)[i % 7]), 0); b = text(o.data.body, (0, 0, 0), size, dark, d=.16); b.data.font = f; b.data.bevel_depth = .06; b.data.offset = .1; b.location = o.location + Vector((0, .24, 0)); b.rotation_euler = o.rotation_euler
    row('Ball**n', 1.2, 2.3, ('#FFD23F', '#FF8A3C', '#5FC96B', '#4FB4F0', '#E3262E', '#2B7FE0', '#FFD23F')); row('Battle', -1.15, 2.5, ('#FF5A5F', '#FF5A5F', '#FF8A5F', '#6FB2FF', '#4F98F5', '#4F98F5'))
S = kids.S; S.clear(); B = (230, -1.16, 1.16, -1.5, 1.2)
S['rubber'] = (rubber, *B)
for i in range(6): S[f'paper{i}'] = (lambda i=i: paper(i), *B)
for i in range(4): S[f'clay{i}'] = (lambda i=i: clay(i), *B)
for i in range(5): S[f'star{i}'] = (lambda i=i: star(i), 230, -1.36, 1.36, -1.3, 1.36)
S['cloud'] = (cloud, 160, -1.8, 1.7, -1.0, 1.2); S['wind'] = (wind, 220, -1.8, 1.5, -1.1, 1.2)
for q in ('idle', 'shoot', 'win', 'sad'): S['hedgehog_' + q] = (lambda q=q: hedgehog(q), 200, -1.75, 1.6, -.1, 2.75); S['cactus_' + q] = (lambda q=q: cactus(q), 200, -1.6, 1.75, -.1, 3.05)
S['logo'] = (logo, 170, -5.0, 5.0, -2.5, 2.6)
if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1]); n = int(sys.argv[2]) if len(sys.argv) > 2 else 48; only = sys.argv[3].split(',') if len(sys.argv) > 3 else S; os.makedirs(out, exist_ok=True)
    for name in only: t = time.time(); shoot(out, name, 1, n); print(name, round(time.time() - t, 1), flush=True)
