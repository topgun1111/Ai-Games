"""Parçalar: inci, altın inci, deniz kabuğu (dinle), sonar, denizyıldızı, hazine sandığı, denizaltılar, balıklar, tahta levha."""
from kit import *

def want(n): return not ONLY or n in ONLY
def seq(n): return range(n) if not FAST else (0, n - 1)

def pearl(name, color, metal):
    reset(200, 200, 48); key_lights()
    m = mat('p', color, .16, metal=metal, coat=1, sss=0 if metal else .25, sss_color=(.6, .4, .4), film=0 if metal else 480, spec=.8)
    ball((0, 0, 0), 1, m, seg=96)
    camera((0, -8, 5), (0, 0, 0), ortho=2.12); render(name)

if want('pearl'):
    pearl('pearl.png', (.88, .82, .84), 0); pearl('pearl-gold.png', (1.0, .50, .06), .25)

if want('star'):
    for n, c in (('star', ((.95, .42, .05), (1, .74, .16))), ('star-off', ((.05, .22, .30), (.08, .30, .38)))):
        reset(256, 256, 64); key_lights()
        m = noise_mix(mat('s', c[0], .4, coat=.4, sss=.2), *c, 5, 4, .35, .65, .2, 24)
        dot = mat('d', tuple(min(1, x * 1.3 + .12) for x in c[1]), .4, coat=.3)
        U, V = 240, 40
        a = np.linspace(0, 2 * math.pi, U, endpoint=False)[:, None] * np.ones((1, V)); t = np.linspace(0, 1, V)[None] * np.ones((U, 1))
        r = (.62 + .38 * np.cos(5 * a) + .06 * np.cos(10 * a)) * t
        ridge = np.clip(np.cos(5 * a), 0, 1) ** 2
        z = (.30 * np.sqrt(np.clip(1 - t ** 2.2, 0, 1))) * (1 - .25 * t * (1 - ridge))
        P = np.stack([np.sin(a) * r, np.cos(a) * r, z], -1)
        o = grid('s', P, m, close_u=True); b = [o]
        for k in range(5):
            for j in range(1, 6):
                q, w = k * 2 * math.pi / 5, .15 * j
                b.append(ball((math.sin(q) * w, math.cos(q) * w, .30 * math.sqrt(1 - w ** 2.2) - .005), .045 * (1.15 - .5 * w), dot, (1, 1, .7)))
        camera((0, -2.6, 8), (0, 0, .05), ortho=2.15); render(n + '.png')

if want('conch'):
    reset(320, 320, 40); key_lights()
    U, V = 900, 36; T = 5.2
    s = np.linspace(0, 1, U)[:, None] * np.ones((1, V)); v = np.linspace(0, 2 * math.pi, V)[None] * np.ones((U, 1))
    g = np.exp(3.6 * (s - 1)); th = s * T * 2 * math.pi
    rr = g * .62; R0 = g * .72
    spike = 1 + .30 * np.clip(np.cos(th * 3.5), 0, 1) ** 6 * np.exp(-((v - 5.2) ** 2) * 2.2)
    x = (R0 + rr * np.cos(v) * spike) * np.cos(th); y = (R0 + rr * np.cos(v) * spike) * np.sin(th); z = -2.7 * g + rr * 1.35 * np.sin(-v) * spike
    P = np.stack([x, y, z], -1)
    c0, c1, c2 = map(np.array, ((1.0, .55, .30), (.98, .80, .58), (.85, .24, .16)))
    st = (.5 + .5 * np.sin(v * 7 + th * .5))[..., None]
    col = c1 * (1 - st * .55) + c0 * st * .55
    col = col * (1 - g[..., None] * .25) + c2 * g[..., None] * .25
    o = grid('c', P, vcol(mat('c', (1, 1, 1), .3, coat=.7, sss=.15)), col)
    q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .05; q.offset = 1
    lip = P[-1]; tube([tuple(p) for p in lip[:-1]], [.055] * (V - 1), mat('lip', (1, .56, .50), .25, coat=.8), cyclic=True)
    inner = mat('in', (.95, .32, .30), .35, coat=.4)
    c = lip[:-1].mean(0)
    f = bpy.data.meshes.new('f'); f.from_pydata([tuple(c + np.array([0, .30, 0]))] + [tuple(p) for p in lip[:-1]], [], [(0, i + 1, (i + 1) % (V - 1) + 1) for i in range(V - 1)])
    fo = bpy.data.objects.new('f', f); bpy.context.collection.objects.link(fo); done(fo, inner)
    e = bpy.data.objects.new('e', None); bpy.context.collection.objects.link(e)
    for ob in list(bpy.data.objects):
        if ob.type in ('MESH', 'CURVE'): ob.parent = e
    e.rotation_euler = (math.radians(100), math.radians(28), math.radians(-52))
    camera((0, -9, 3), (0, 0, 0), ortho=5.0); bpy.context.view_layer.update()
    pts = [e.matrix_world @ Vector(p) for p in P[::9, ::4].reshape(-1, 3)]
    cam = bpy.context.scene.camera; iv = cam.matrix_world.inverted(); L = [iv @ p for p in pts]
    x0, x1, y0, y1 = min(p.x for p in L), max(p.x for p in L), min(p.y for p in L), max(p.y for p in L)
    cam.location = cam.matrix_world @ Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0)); cam.data.ortho_scale = max(x1 - x0, y1 - y0) * 1.1
    render('conch.png')

if want('sonar'):
    reset(320, 320, 40); key_lights()
    brass = noise_mix(mat('b', (.95, .58, .18), .24, metal=1), (.95, .55, .16), (.80, .42, .12), 6, 5, .3, .7, .04, 60)
    dark = mat('k', (.02, .06, .08), .3, coat=.6)
    scr = mat('g', (.0, .16, .10), .2, coat=1); glow = mat('gl', (.1, 1, .55), .4, emit=(.10, 1, .50), emit_strength=2.6)
    cyl((0, 0, 0), 1.0, .42, brass, bevel=.10, seg=96); torus((0, 0, .22), .82, .085, brass)
    cyl((0, 0, .2), .78, .06, scr, bevel=.01, seg=96)
    for r in (.24, .46, .67): torus((0, 0, .235), r, .011, glow)
    for q in (0, math.pi / 2): cyl((0, 0, .235), .009, 1.36, glow, rot=(math.pi / 2, 0, q), bevel=0, seg=8)
    W_ = 60; a = np.linspace(.35, 1.25, W_)[:, None] * np.ones((1, 12)); t = np.linspace(0, .70, 12)[None] * np.ones((W_, 1))
    sw = grid('w', np.stack([np.cos(a) * t, np.sin(a) * t, 0 * a + .24], -1), mat('sw', (.0, .5, .3), .4, emit=(.05, .9, .45), emit_strength=.7))
    for x, y, r in ((.34, .40, .055), (-.38, .22, .045), (-.12, -.44, .04)): ball((x, y, .25), r, glow, (1, 1, .4))
    for k in range(8):
        q = k * math.pi / 4 + .39; ball((math.cos(q) * .95, math.sin(q) * .95, .19), .055, brass)
    camera((0, -4.2, 8), (0, 0, .05), ortho=2.3); render('sonar.png')

def chest(x):
    reset(560, 480, 32); key_lights(); catcher(0)
    wood = noise_mix(mat('w', (.4, .2, .1), .55, coat=.15), (.22, .085, .03), (.42, .19, .07), 3, 8, .3, .7, .35, 14)
    n, l, p = nodes(wood); tn = [q for q in n if q.type == 'TEX_NOISE']; tc = [q for q in n if q.type == 'TEX_COORD'][0]
    mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.35, 6, 6); l.new(tc.outputs['Object'], mp.inputs['Vector'])
    for q in tn: l.new(mp.outputs['Vector'], q.inputs['Vector'])
    brass = noise_mix(mat('b', (.95, .58, .18), .28, metal=1), (.98, .60, .18), (.72, .38, .12), 5, 6, .3, .7, .06, 40)
    gold = mat('g', (1, .66, .14), .2, metal=1); dark = mat('d', (.05, .02, .01), .8)
    pw = mat('p', (.9, .84, .84), .15, coat=1, film=480); ruby = mat('r', (.8, .01, .04), .05, coat=1, spec=1); em = mat('e', (.0, .55, .28), .05, coat=1, spec=1)
    for k in range(4): box((0, -.62, .14 + k * .235), (1.9, .10, .225), wood, bevel=.025)
    for s in (-1, 1): box((s * .92, 0, .49), (.10, 1.2, .94), wood, bevel=.03)
    box((0, .62, .49), (1.9, .10, .94), wood); box((0, 0, .05), (1.85, 1.25, .08), dark)
    for s in (-1, 0, 1):
        box((s * .80, -.675, .49), (.17, .05, .98), brass, bevel=.02)
        for z in (.12, .49, .86): ball((s * .80, -.70, z), .035, brass)
    box((0, -.67, .95), (1.94, .09, .09), brass, bevel=.02); box((0, -.67, .05), (1.94, .09, .09), brass, bevel=.02)
    piv = bpy.data.objects.new('lid', None); bpy.context.collection.objects.link(piv); piv.location = (0, .62, .98)
    parts = []; N = 9
    for k in range(N):
        q = math.pi * (k + .5) / N; o = box((0, -.62 + math.cos(q) * .62, math.sin(q) * .44), (1.9, .245, .07), wood, bevel=.02)
        o.rotation_euler = (math.atan2(math.cos(q) * .44, -math.sin(q) * .62), 0, 0); parts.append(o)
    for s in (-1, 1):
        c = cyl((s * .92, -.62, 0), .60, .07, wood, rot=(0, math.pi / 2, 0), bevel=.01, seg=64); c.scale = (.72, 1, 1); parts.append(c)
    for s in (-1, 0, 1):
        for k in range(13):
            q = math.pi * (k + .5) / 13; o = box((s * .80, -.62 + math.cos(q) * .665, math.sin(q) * .485), (.17, .185, .04), brass, bevel=.012)
            o.rotation_euler = (math.atan2(math.cos(q) * .485, -math.sin(q) * .665), 0, 0); parts.append(o)
    lk = box((0, -1.30, -.02), (.34, .08, .36), brass, bevel=.05); parts.append(lk); parts.append(cyl((0, -1.35, .02), .05, .02, dark, rot=(math.pi / 2, 0, 0), bevel=0)); parts.append(box((0, -1.35, -.06), (.035, .02, .12), dark, bevel=.005))
    for o in parts: o.parent = piv
    piv.rotation_euler = (-math.radians(112) * x, 0, 0)
    if x > 0:
        rng = np.random.default_rng(4)
        ball((0, 0, .45), 1, gold, (.84, .56, .36))
        for i in range(190):
            u, w = rng.uniform(-.80, .80), rng.uniform(-.52, .50); z = .45 + .36 * math.sqrt(max(0, 1 - (u / .86) ** 2 - (w / .60) ** 2)) + rng.uniform(0, .06)
            c = cyl((u, w, z), .092, .02, gold, rot=(rng.uniform(-.9, .6), rng.uniform(-.7, .7), 0), bevel=.006, seg=28)
        for u, w, r, mm in ((-.45, -.25, .13, pw), (.05, -.38, .15, pw), (.52, -.2, .12, pw), (-.15, .0, .13, pw), (.28, -.02, .10, ruby), (-.62, .05, .09, em), (.70, -.36, .085, em), (-.30, -.46, .085, ruby)):
            z = .45 + .36 * math.sqrt(max(0, 1 - (u / .86) ** 2 - (w / .60) ** 2)); ball((u, w, z + r * .8), r, mm)
        g = area((0, .1, 1.3), (0, 0, .4), 26 * x, 1.0, (1, .75, .3))
    e = math.radians(24); t = Vector((0, .1, 1.22)); camera(t + Vector((0, -math.cos(e) * 9, math.sin(e) * 9)), t, ortho=3.45)

if want('chest'):
    N = 10
    for i in (range(N) if not FAST else (0, 5, 9)):
        x = i / (N - 1); chest(0 if i == 0 else 1 - (1 - x) ** 2.2); render(f'chest-{i:02d}.png')

def sub(team, i, N):
    reset(420, 340, 32); key_lights()
    body = {'red': (.88, .06, .03), 'blue': (.02, .16, .80)}[team]
    m = noise_mix(mat('b', body, .25, coat=.8), body, tuple(min(1, x * 1.35 + .02) for x in body), 2, 3, .35, .65, .015, 40)
    cream = mat('c', (.92, .82, .62), .35, coat=.5); brass = mat('br', (.95, .58, .18), .22, metal=1); dark = mat('d', (.01, .05, .08), .1, coat=1)
    ball((0, 0, 0), 1, m, (1.32, .78, .78), seg=96)
    ball((0, 0, -.06), .985, cream, (1.325, .80, .745), seg=96)
    o = bpy.context.object  # krem karın: yalnız alt yarı
    bi = o.modifiers.new('c', 'BOOLEAN'); bpy.ops.mesh.primitive_cube_add(size=4, location=(0, 0, 1.80)); cb = bpy.context.object; cb.hide_render = True; bi.object = cb; bi.operation = 'DIFFERENCE'
    for x in (-.62, 0.02, .62):
        y = -.78 * math.sqrt(1 - (x / 1.32) ** 2 - .01)
        t = torus((x, y - .0, .02), .19, .055, brass, rot=(math.pi / 2, 0, x * .35)); ball((x, y + .03, .02), .185, mat('w', (.45, .92, 1), .05, coat=1, emit=(.25, .8, 1), emit_strength=.35), (1, .35, 1))
        for k in range(6): ball((x + math.cos(k * 1.047) * .19, y - .055, .02 + math.sin(k * 1.047) * .19), .018, brass)
    cyl((.12, 0, .74), .56, .16, brass, bevel=.05, seg=72)
    # Pilot
    if team == 'red':
        g = noise_mix(mat('fr', (.2, .6, .1), .4, coat=.5, sss=.2), (.16, .52, .06), (.36, .74, .12), 4); ball((.12, 0, 1.12), .36, g, (1.12, 1, .86))
        for s in (-1, 1):
            c = Vector((.12 + s * .20, -.08, 1.42)); ball(c, .145, g); ball(c + Vector((0, -.075, .015)), .105, mat('e', (.96, .96, .92), .1, coat=1)); ball(c + Vector((.012, -.155, .015)), .052, mat('k', (.01, .01, .01), .05, coat=1))
        tube([(-.10, -.315, 1.07), (.02, -.365, 1.01), (.22, -.365, 1.01), (.34, -.315, 1.07)], [.01, .02, .02, .01], mat('mo', (.05, .10, .02), .5), 5)
        for s in (-1, 1): ball((.12 + s * .29, -.24, 1.07), .055, mat('ck', (1, .42, .30), .5), (1, .5, .7))
    else:
        g = mat('pn', (.02, .035, .07), .4, coat=.3, sheen=.3); w = mat('wh', (.95, .94, .90), .5, sss=.2); ball((.12, 0, 1.16), .40, g, (1, .95, 1.04))
        for s in (-1, 1):
            ball((.12 + s * .125, -.16, 1.22), .225, w, (.85, 1.02, 1.0)); ball((.12 + s * .135, -.372, 1.27), .062, mat('k', (.01, .01, .01), .05, coat=1)); ball((.12 + s * .135 - .018, -.425, 1.295), .018, w)
            ball((.12 + s * .25, -.30, 1.09), .05, mat('ck', (1, .45, .40), .5), (1, .5, .7))
        b = cyl((.12, -.45, 1.13), .10, .22, mat('bk', (1, .48, .03), .3, coat=.5), rot=(math.pi / 2, 0, 0), bevel=0, r2=.012); b.scale = (1.15, .72, 1)
    gl = mat('gl', (.92, 1, 1), .0, trans=1, ior=1.03, spec=1, coat=1); d = ball((.12, 0, 1.05), .60, gl, seg=96)
    d.visible_shadow = False
    # Kuyruk, kanat, periskop, pervane
    for s in (-1, 1): box((-1.18, s * .34, .0), (.42, .50, .07), m, rot=(0, 0, s * .45), bevel=.03)
    for s in (-1, 1): box((-1.20, 0, s * .36), (.42, .07, .52), m, rot=(0, s * -.45, 0), bevel=.03)
    cyl((-1.38, 0, 0), .15, .22, brass, rot=(0, math.pi / 2, 0), bevel=.03)
    pv = bpy.data.objects.new('p', None); bpy.context.collection.objects.link(pv); pv.location = (-1.56, 0, 0)
    ball((-1.58, 0, 0), .10, brass)
    for k in range(3):
        b = ball((0, 0, .26), .24, brass, (.16, .48, 1)); b.rotation_euler = (0, 0, .7)
        e = bpy.data.objects.new('q', None); bpy.context.collection.objects.link(e); e.parent = pv; e.rotation_euler = (k * 2 * math.pi / 3, 0, 0); b.parent = e
    pv.rotation_euler = (i / N * 2 * math.pi / 3, 0, 0)
    tube([(-.62, 0, .55), (-.62, 0, 1.0), (-.62, 0, 1.18), (-.50, -.10, 1.22), (-.36, -.22, 1.22)], [.055] * 5, brass, 8); ball((-.34, -.24, 1.22), .075, dark)
    # Fener
    cyl((1.20, -.18, -.05), .13, .20, brass, rot=(0, math.pi / 2, -.3), bevel=.03); ball((1.29, -.21, -.05), .11, mat('lt', (1, .9, .5), .2, emit=(1, .85, .45), emit_strength=3))
    t = Vector((-.12, 0, .44)); camera(t + Vector((1.6, -9, 2.0)), t, ortho=3.45)

if want('sub'):
    for team in ('red', 'blue'):
        for i in (range(6) if not FAST else (0,)): sub(team, i, 6); render(f'sub-{team}-{i:02d}.png')

def fish(kind, i, N):
    reset(240, 180, 28); key_lights(); ph = i / N * 2 * math.pi
    cols = {'clown': ((1, .28, .02), (1, .92, .85)), 'tang': ((.02, .20, .85), (1, .78, .03)), 'angel': ((1, .72, .05), (.10, .06, .30))}[kind]
    c0, c1 = map(np.array, cols); hgt = {'clown': .52, 'tang': .60, 'angel': .82}[kind]
    U, V = 90, 48; s = np.linspace(0, 1, U)[:, None] * np.ones((1, V)); v = np.linspace(0, 2 * math.pi, V)[None] * np.ones((U, 1))
    prof = np.sin(math.pi * s ** .78) ** .72 * (1 - .10 * s); prof[0] = 0; prof[-1] = .13
    prof = np.maximum(prof, .13 * (s > .9))
    sway = lambda x: .16 * x ** 2 * np.sin(ph - x * 2.4)
    x = 1 - 2 * s; P = np.stack([x, np.cos(v) * prof * .27 + sway(s), np.sin(v) * prof * hgt], -1)
    if kind == 'clown': k = sum(np.exp(-((s - q) / .055) ** 6) for q in (.27, .58, .92))
    elif kind == 'tang': k = np.clip((s - .80) / .03, 0, 1) + np.exp(-(((s - .45) / .13) ** 2 + ((np.sin(v) + .25) / .35) ** 2)) * .0
    else: k = sum(np.exp(-((s - q) / .05) ** 4) for q in (.14, .40, .68))
    k = np.clip(k, 0, 1)[..., None]; col = c0 * (1 - k) + c1 * k; col = col * (.82 + .18 * np.clip(np.sin(v) + .6, 0, 1))[..., None]
    grid('b', P, vcol(mat('f', (1, 1, 1), .28, coat=.7, sss=.12)), col, smooth=True)
    fm = mat('fin', tuple(c1 if kind == 'tang' else c0), .35, coat=.4, sss=.3)
    def fin(pts):
        A = np.array(pts); g = grid('fin', A, fm); q = g.modifiers.new('s', 'SOLIDIFY'); q.thickness = .035; q.offset = 0; w = g.modifiers.new('u', 'SUBSURF'); w.levels = w.render_levels = 2
    ty = lambda q: float(sway(np.array(q)))
    n = 9; h = hgt
    fin([[(-.92, ty(.96), z * .13), (-1.18, ty(1.10), z * (.34 + .1 * h)), (-1.42 + .10 * (1 - abs(z)), ty(1.24), z * (.40 + .25 * h))] for z in np.linspace(-1, 1, n)])
    top = {'clown': .20, 'tang': .22, 'angel': .55}[kind]
    for sgn in (1, -1):
        fin([[(1 - 2 * q, ty(q), sgn * h * float(np.sin(math.pi * q ** .78) ** .72) * .93), (1 - 2 * q - .12, ty(q) , sgn * (h * float(np.sin(math.pi * q ** .78) ** .72) + top * float(math.sin(math.pi * (q - .25) / .6)) ** .6))] for q in np.linspace(.27, .84, n)])
    a = .5 + .4 * math.sin(ph)
    fin([[(.28 - .03 * j, -.25, -.08 - .03 * j + .05), (.02 - .02 * j, -.32 - .16 * a, -.20 + .09 * j)] for j in range(5)])
    for s_ in (-1, 1): ball((.62, s_ * .150, .10), .135, mat('w', (.95, .95, .92), .1, coat=1), (1, .6, 1)); ball((.65, s_ * .215, .105), .080, mat('k', (.01, .01, .02), .05, coat=1), (1, .6, 1))
    camera((1.2, -9, 1.0), (-.18, 0, 0), ortho=2.75 if kind != 'angel' else 3.6)

if want('fish'):
    for kind in ('clown', 'tang', 'angel'):
        for i in (range(8) if not FAST else (0,)): fish(kind, i, 8); render(f'fish-{kind}-{i:02d}.png')

if want('sign'):
    reset(900, 640, 40); key_lights()
    rng = np.random.default_rng(2)
    for k in range(5):
        a = rng.uniform(.85, 1.15); c0, c1 = tuple(x * a for x in (.30, .145, .062)), tuple(x * a for x in (.52, .29, .14))
        wd = noise_mix(mat(f'w{k}', c0, .6, coat=.1), c0, c1, 2.2, 9, .3, .72, .45, 9); n, l, p = nodes(wd)
        tc = [q for q in n if q.type == 'TEX_COORD'][0]; mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.5, 7, 7); mp.inputs['Location'].default_value = (k * 3.1, k, 0); l.new(tc.outputs['Object'], mp.inputs['Vector'])
        for q in [q for q in n if q.type == 'TEX_NOISE']: l.new(mp.outputs['Vector'], q.inputs['Vector'])
        box((0, (k - 2) * .60, 0), (4.30, .585, .16), wd, bevel=.05)
    rope = noise_mix(mat('r', (.7, .5, .28), .8), (.52, .34, .15), (.86, .66, .38), 12, 4, .3, .7, .3, 50)
    hx, hy, rr = 2.12, 1.47, .22; path = []
    for cx, cy, a0 in ((hx - rr, hy - rr, 0), (-hx + rr, hy - rr, 90), (-hx + rr, -hy + rr, 180), (hx - rr, -hy + rr, 270)):
        for q in np.linspace(0, 90, 8): path.append((cx + rr * math.cos(math.radians(a0 + q)), cy + rr * math.sin(math.radians(a0 + q))))
    path = np.array(path + path[:1]); seg = np.linalg.norm(np.diff(path, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)]); L = cum[-1]; M = 900
    d = np.linspace(0, L, M, endpoint=False); X = np.interp(d, cum, path[:, 0]); Y = np.interp(d, cum, path[:, 1]); tx = np.roll(X, -1) - np.roll(X, 1); ty = np.roll(Y, -1) - np.roll(Y, 1); nn = np.hypot(tx, ty)
    for s in range(3):
        q = d / L * 2 * math.pi * 46 + s * 2 * math.pi / 3
        tube([(X[i] + (-ty[i] / nn[i]) * .042 * math.cos(q[i]), Y[i] + (tx[i] / nn[i]) * .042 * math.cos(q[i]), .13 + .042 * math.sin(q[i])) for i in range(M)], [.05] * M, rope, 5, cyclic=True)
    brass = noise_mix(mat('b', (.95, .58, .18), .28, metal=1), (.98, .60, .18), (.70, .38, .12), 5, 6, .3, .7, .06, 40)
    for sx in (-1, 1):
        for sy in (-1, 1): cyl((sx * 1.92, sy * 1.27, .13), .13, .10, brass, bevel=.04); ball((sx * 1.92, sy * 1.27, .17), .07, brass)
    camera((0, 0, 9), (0, 0, 0), ortho=4.5); bpy.context.scene.camera.rotation_euler = (0, 0, 0); render('sign.png')
