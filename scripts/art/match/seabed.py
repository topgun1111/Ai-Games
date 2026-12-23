"""Deniz dibi sahnesi: yatay 1920x1080 ve dikey 1080x1920. Orta alan istiridyeler için boş bırakılır."""
from kit import *
import mathutils
rng = np.random.default_rng(11)

def height(x, y):
    n = lambda f, s: np.vectorize(lambda a, b: mathutils.noise.noise((a * f, b * f, s)))(x, y)
    w = n(.12, 3) * 1.6
    ripple = np.sin(y * 4.6 + n(.35, 1) * 3.2 + x * .5) * .085 * (.55 + .8 * n(.2, 9))
    return .30 * n(.10, 5) + .10 * n(.5, 2) + ripple + .016 * w

def materials():
    M = {}
    M['sand'] = noise_mix(mat('sand', (.8, .7, .5), .85, sheen=.1), (.46, .33, .19), (.72, .56, .36), .6, 10, .3, .7, .22, 34)
    M['rock'] = noise_mix(mat('rock', (.2, .2, .2), .8), (.055, .085, .10), (.20, .23, .22), 1.6, 9, .32, .68, .6, 5)
    M['moss'] = noise_mix(mat('moss', (.2, .2, .2), .8), (.05, .13, .08), (.18, .24, .18), 2.2, 9, .35, .65, .6, 6)
    for k, a, b in (('red', (.80, .05, .05), (1, .22, .12)), ('pink', (.85, .12, .35), (1, .40, .55)), ('orange', (.95, .26, .02), (1, .52, .10)), ('violet', (.26, .06, .60), (.56, .25, .90)), ('yellow', (.92, .52, .02), (1, .78, .18)), ('teal', (.0, .35, .38), (.10, .62, .55))):
        M[k] = noise_mix(mat(k, a, .5, coat=.15, sss=.2), a, b, 5, 5, .35, .65, .35, 22)
    M['weed'] = noise_mix(mat('weed', (.1, .4, .1), .45, coat=.3, sss=.25), (.02, .17, .05), (.16, .42, .06), 1.2, 3)
    M['weed2'] = noise_mix(mat('weed2', (.1, .4, .1), .45, coat=.3, sss=.25), (.24, .10, .02), (.48, .28, .05), 1.2, 3)
    M['stone'] = noise_mix(mat('stone', (.6, .6, .5), .75), (.30, .35, .32), (.62, .62, .52), 1.1, 9, .3, .7, .4, 7)
    return M

def rock(p, s, m, seed, flat=.7):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1, location=p)
    o = bpy.context.object
    c = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', c); c = c.reshape(-1, 3)
    d = np.array([mathutils.noise.fractal(Vector(v * .9 + seed * 7.3), 1, 2, 5) for v in c])
    c *= (1 + .42 * d)[:, None]; o.data.vertices.foreach_set('co', c.ravel()); o.data.update()
    o.scale = (s, s * rng.uniform(.8, 1.2), s * flat); o.rotation_euler = (0, 0, rng.uniform(0, 6)); return done(o, m)

def branch(p, s, m, n=7):
    """Dallı mercan."""
    def grow(q, d, L, r, lv):
        pts, rad = [q], [r]
        for i in range(4):
            d = (d + Vector(rng.normal(0, .16, 3)) + Vector((0, 0, .05))).normalized(); q = q + d * L / 4; pts.append(q); rad.append(r * (1 - .10 * (i + 1)))
        tube(pts, rad, m, 5); ball(q, rad[-1] * 1.12, m, seg=16)
        if lv:
            for _ in range(2 + (rng.random() < .55)): grow(q, (d + Vector(rng.normal(0, .52, 3))).normalized(), L * .74, r * .70, lv - 1)
    for _ in range(n):
        a = rng.uniform(0, 6.28); grow(Vector(p), Vector((math.cos(a) * .55, math.sin(a) * .55, 1)).normalized(), s * .55, s * .095, 2)

def brain(p, s, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=220, ring_count=110, radius=1, location=p); o = bpy.context.object
    c = np.empty(len(o.data.vertices) * 3, 'f4'); o.data.vertices.foreach_get('co', c); c = c.reshape(-1, 3)
    sd = rng.uniform(0, 50)
    d = np.array([abs(math.sin(9 * mathutils.noise.noise(Vector(v * 1.9 + sd)))) for v in c]); c *= (1 - .085 * (1 - d) ** 2)[:, None]
    o.data.vertices.foreach_set('co', c.ravel()); o.data.update(); o.scale = (s, s, s * .72); return done(o, m)

def tubes(p, s, m, n=7):
    dk = mat('dk', (.03, .01, .03), .8)
    for i in range(n):
        a, r = rng.uniform(0, 6.28), rng.uniform(.1, .5) * s; h = s * rng.uniform(.7, 1.6); w = s * rng.uniform(.15, .22)
        q = Vector(p) + Vector((math.cos(a) * r, math.sin(a) * r, 0)); d = Vector((math.cos(a) * .22, math.sin(a) * .22, 1)).normalized()
        tube([q, q + d * h * .35, q + d * h * .7, q + d * h], [w * .7, w * .85, w, w * 1.08], m, 8)
        e = q + d * h; t = torus(e, w * .92, w * .22, m); t.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); b = ball(e, w * .86, dk, (1, 1, .12)); b.rotation_euler = t.rotation_euler

def fan(p, s, m, rz=0):
    """Yelpaze mercan: aynı düzlemde ince dallar."""
    def grow(x, z, a, L, r, lv):
        x2, z2 = x + math.sin(a) * L, z + math.cos(a) * L
        w = lambda x, z: Vector(p) + Vector((math.cos(rz) * x, math.sin(rz) * x + .06 * math.sin(x * 4) * s, z))
        tube([w(x, z), w((x + x2) / 2 + rng.normal(0, L * .06), (z + z2) / 2), w(x2, z2)], [r, r * .9, r * .8], m, 4)
        if lv:
            for da in (-.42, .02, .42) if lv > 2 else (-.36, .36): grow(x2, z2, a + da + rng.normal(0, .07), L * .80, r * .74, lv - 1)
    grow(0, 0, 0, s * .42, s * .07, 5)

def weed(p, s, m, n=8):
    for i in range(n):
        a, r = rng.uniform(0, 6.28), rng.uniform(0, .45) * s; x0, y0 = p[0] + math.cos(a) * r, p[1] + math.sin(a) * r
        h, ph, L = s * rng.uniform(1.3, 2.6), rng.uniform(0, 6), 26; w = s * rng.uniform(.09, .15); rz = rng.uniform(0, 3.1)
        P = np.zeros((L, 3, 3))
        for j in range(L):
            t = j / (L - 1); cx = x0 + .22 * s * t * math.sin(t * 5 + ph) + .25 * s * t; cy = y0 + .12 * s * t * math.cos(t * 4 + ph); ww = w * math.sin(math.pi * (.10 + .88 * t)) ** .6 * (1 + .2 * math.sin(t * 30))
            for k in range(3): P[j, k] = (cx + math.cos(rz + t) * ww * (k - 1), cy + math.sin(rz + t) * ww * (k - 1), p[2] + h * t + (.02 if k == 1 else 0))
        o = grid('wd', P, m); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .02 * s

def column(p, s, h, m, tilt=(0, 0, 0), broken=False):
    U, V = 96, 24; a = np.linspace(0, 2 * math.pi, U, endpoint=False)[:, None] * np.ones((1, V)); t = np.linspace(0, 1, V)[None] * np.ones((U, 1))
    r = s * (1 - .12 * t) * (1 - .05 * np.abs(np.cos(a * 9))); z = t * h
    if broken: z = np.minimum(z, h * (.86 + .10 * np.sin(a * 2) + .05 * np.sin(a * 7)))
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e); e.location = p; e.rotation_euler = tilt
    P = np.stack([np.cos(a) * r, np.sin(a) * r, z], -1)
    if broken: P = np.concatenate([P, (P[:, -1:] * [0, 0, 1])], 1)
    L = [grid('col', P, m, close_u=True), box((0, 0, .12 * s), (2.7 * s, 2.7 * s, .3 * s), m, bevel=.05 * s), torus((0, 0, .38 * s), s * 1.02, s * .16, m)]
    if not broken: L += [torus((0, 0, h), s * .95, s * .16, m), box((0, 0, h + .30 * s), (2.6 * s, 2.6 * s, .34 * s), m, bevel=.05 * s)]
    for o in L: o.parent = e

def scene(name, W, H, deco, cam_loc, cam_t, lens):
    s = reset(W, H, 40, transparent=False); s.cycles.max_bounces = 4
    sky((.20, .72, .88), (.01, .12, .22), .85); sun((math.radians(46), math.radians(-30), 0), 4.2, .10, (1, .95, .80))
    area((9, 4, 7), (0, 2, 0), 700, 6, (.3, .85, 1))
    M = materials(); c = camera(cam_loc, cam_t, lens=lens); bpy.context.view_layer.update()
    n = 900 if not FAST else 420; x = np.linspace(-34, 34, n)[:, None] * np.ones((1, n)); y = (-14 + 74 * np.linspace(0, 1, n) ** 1.5)[None] * np.ones((n, 1))
    grid('sand', np.stack([x, y, height(x, y)], -1), M['sand'])
    fr = [c.matrix_world @ v for v in c.data.view_frame(scene=s)]  # sağ üst, sağ alt, sol alt, sol üst
    def at(u, v):  # ekran oranı (0,0 sol üst) -> kum üzerindeki nokta
        q = fr[3].lerp(fr[0], u).lerp(fr[2].lerp(fr[1], u), v); d = q - c.location; k = -c.location.z / d.z if d.z < -1e-4 else 60
        g = c.location + d * k; return Vector((g.x, g.y, float(height(np.array([[g.x]]), np.array([[g.y]]))[0, 0])))
    for kind, u, v, sz, m in deco:
        p = at(u, v); p.z -= .06 * sz
        if kind == 'rock': rock(p, sz, M[m], rng.integers(99))
        elif kind == 'branch': branch(p, sz, M[m])
        elif kind == 'brain': brain(p, sz, M[m])
        elif kind == 'tubes': tubes(p, sz, M[m])
        elif kind == 'fan': fan(p, sz, M[m], rng.uniform(-.4, .4))
        elif kind == 'weed': weed(p, sz, M[m])
        elif kind == 'col': column(p, sz, sz * 6.5, M[m], (rng.normal(0, .03), rng.normal(0, .04), .3))
        elif kind == 'stump': column(p, sz, sz * 3.2, M[m], (rng.normal(0, .05), rng.normal(0, .06), .5), True)
        elif kind == 'lying': column(p, sz, sz * 6, M[m], (math.radians(86), .1, math.radians(62)))
    # Çakıllar ve küçük kabuklar
    peb = [M['rock'], M['stone'], M['orange'], M['pink']]
    for i in range(150 if not FAST else 40):
        u, v = rng.uniform(0, 1), rng.uniform(.12, 1); p = at(u, v)
        r = rng.uniform(.03, .10) * (1 if min(u, 1 - u) < .16 else .55); ball(p, r, peb[rng.choice(4, p=[.35, .45, .1, .1])], (1.2, 1, .6), (0, 0, rng.uniform(0, 3)), 14)
    vl = s.view_layers[0]; vl.use_pass_z = True
    render(name + '-c.png')
    # Derinlik ayrı ve gürültüsüz alınır (sis sonradan eklenir).
    dm = mat('z', (0, 0, 0)); nn, l, pp = nodes(dm); cd = nn.new('ShaderNodeCameraData'); em = nn.new('ShaderNodeEmission'); mm = nn.new('ShaderNodeMath'); mm.operation = 'DIVIDE'; mm.inputs[1].default_value = 80
    l.new(cd.outputs['View Distance'], mm.inputs[0]); l.new(mm.outputs[0], em.inputs['Color']); l.new(em.outputs[0], [q for q in nn if q.type == 'OUTPUT_MATERIAL'][0].inputs['Surface'])
    vl.material_override = dm; s.cycles.samples = 4; s.cycles.use_denoising = False; s.view_settings.view_transform = 'Raw'; s.view_settings.exposure = 0
    s.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0; s.render.image_settings.color_depth = '16'; render(name + '-z.png')

LAND = [('col', .19, .215, .50, 'stone'), ('col', .285, .185, .54, 'stone'), ('col', .375, .17, .56, 'stone'), ('stump', .455, .16, .72, 'stone'), ('col', .70, .175, .56, 'stone'), ('stump', .80, .20, .66, 'stone'), ('lying', .58, .17, .62, 'stone'),
  ('rock', .02, .30, 2.4, 'rock'), ('rock', .115, .20, 1.7, 'moss'), ('rock', .985, .34, 2.5, 'rock'), ('rock', .93, .20, 1.6, 'moss'), ('rock', .0, .98, 1.7, 'moss'), ('rock', 1.0, .97, 1.8, 'rock'), ('rock', .53, .12, 2.2, 'rock'), ('rock', .10, .12, 3.0, 'rock'), ('rock', .90, .10, 3.4, 'rock'),
  ('branch', .055, .44, 1.5, 'red'), ('branch', .965, .54, 1.5, 'orange'), ('branch', .245, .25, 1.0, 'pink'), ('fan', .025, .66, 1.5, 'violet'), ('fan', .90, .28, 1.5, 'pink'), ('fan', .50, .20, 1.1, 'violet'),
  ('brain', .085, .90, .95, 'teal'), ('brain', .93, .70, .75, 'yellow'), ('brain', .155, .27, .75, 'orange'), ('tubes', .015, .84, 1.2, 'yellow'), ('tubes', .985, .78, 1.25, 'violet'), ('tubes', .76, .235, .8, 'yellow'),
  ('weed', .035, .20, 1.7, 'weed'), ('weed', .965, .24, 1.7, 'weed2'), ('weed', .115, .99, 1.0, 'weed'), ('weed', .90, .985, 1.05, 'weed2'), ('weed', .415, .20, 1.2, 'weed'), ('weed', .645, .205, 1.2, 'weed'), ('branch', .92, .93, .8, 'red'), ('branch', .16, .93, .5, 'pink')]
PORT = [('col', .16, .10, .8, 'stone'), ('col', .36, .07, .8, 'stone'), ('stump', .56, .06, .8, 'stone'), ('col', .84, .085, .9, 'stone'), ('lying', .66, .12, .6, 'stone'), ('rock', .02, .16, 2.2, 'rock'), ('rock', .97, .17, 2.2, 'moss'), ('rock', .48, .08, 1.5, 'rock'),
  ('branch', .10, .20, 1.3, 'red'), ('branch', .90, .215, 1.2, 'orange'), ('fan', .27, .14, 1.2, 'violet'), ('fan', .77, .145, 1.2, 'pink'), ('weed', .03, .23, 1.4, 'weed'), ('weed', .98, .25, 1.4, 'weed2'), ('tubes', .60, .135, .8, 'yellow'), ('brain', .19, .205, .5, 'teal'), ('brain', .80, .205, .5, 'yellow'), ('weed', .44, .125, 1.1, 'weed'),
  ('rock', -.03, .55, 1.0, 'moss'), ('rock', 1.04, .60, 1.0, 'rock'), ('branch', .0, .47, .55, 'pink'), ('tubes', 1.0, .50, .55, 'violet'), ('brain', .0, .72, .42, 'orange'), ('weed', 1.0, .72, .55, 'weed'),
  ('rock', .02, .985, .8, 'rock'), ('rock', .99, .985, .85, 'moss'), ('branch', .10, .975, .55, 'red'), ('tubes', .90, .975, .5, 'yellow'), ('weed', .24, .995, .45, 'weed'), ('fan', .76, 1.0, .5, 'violet'), ('brain', .50, 1.0, .32, 'teal')]
if not ONLY or 'land' in ONLY: scene('land', 1920, 1080, LAND, (0, -16, 11), (0, 3.4, 0), 35)
if not ONLY or 'port' in ONLY: scene('port', 1080, 1920, PORT, (0, -15, 11), (0, 1, 0), 35)
