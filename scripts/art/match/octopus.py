"""Ahtapot Octo: yüzme döngüsü (12 kare) ve üç yüz ifadesi: normal, gülen, şaşkın."""
from kit import *
W = H = 420
FR = 12
skin = None

def tentacle(k, ph, m, ms, reach):
    base = k / 8 * 2 * math.pi + math.pi / 8
    n, L = 13, reach[k]
    pts, rad = [], []
    for i in range(n):
        s = i / (n - 1)
        r = .30 + L * s ** .9
        w = .30 * s * math.sin(s * 4.2 - ph + k * 1.7)
        curl = .55 * max(0, s - .55) ** 1.1
        an = base + w * .55 + curl * (1 if k % 2 else -1) * 1.9
        z = -.10 - .62 * math.sin(s * 1.9) + .95 * max(0, s - .5) ** 1.5 + .13 * s * math.sin(s * 3.5 - ph + k)
        pts.append((math.cos(an) * r, math.sin(an) * r, z))
        rad.append(.185 * (1 - s) ** .8 + .028)
    o = tube(pts, rad, m, 9)
    # Vantuzlar kolun alt ve ön yüzünde.
    for i in range(2, n - 1):
        p, q = Vector(pts[i]), Vector(pts[i + 1])
        d = (q - p).normalized()
        side = d.cross(Vector((0, 0, 1))).normalized()
        dn = d.cross(side).normalized()
        if dn.z > 0: dn = -dn
        face = (dn * .55 + Vector((0, -1, 0)) * .8).normalized()
        c = p + face * rad[i] * .93
        t = torus(c, rad[i] * .36, rad[i] * .16, ms)
        t.rotation_euler = face.to_track_quat('Z', 'Y').to_euler()
        t.data.polygons.foreach_set('use_smooth', [True] * len(t.data.polygons))
    return o

def build(ph, face):
    reset(W, H, 64)
    key_lights()
    m = noise_mix(mat('skin', (.6, .1, .4), .33, coat=.45, sss=.35, sss_color=(.8, .2, .3)), (.52, .05, .30), (.90, .20, .32), 2.6, 4, .38, .66, .12, 26)
    ms = mat('suck', (1.0, .62, .62), .35, coat=.4, sss=.3)
    spot = mat('spot', (1.0, .52, .34), .35, coat=.4)
    white, black = mat('white', (.95, .95, .93), .12, coat=1), mat('black', (.006, .006, .012), .06, coat=1)
    iris = mat('iris', (.98, .62, .05), .2, coat=1)
    brass = mat('brass', (.95, .60, .18), .22, metal=1)
    strap = mat('strap', (.16, .06, .03), .6)
    glass = mat('glass', (.55, .95, 1.0), .05, coat=1, spec=1)
    mouth = mat('mouth', (.16, .01, .05), .5)
    sq = 1 + .035 * math.sin(ph)
    # Kafa: metaball yumuşak geçiş verir.
    mb = bpy.data.metaballs.new('head'); mb.resolution = .05; mb.render_resolution = .035
    ho = bpy.data.objects.new('head', mb); bpy.context.collection.objects.link(ho)
    for (x, y, z), r, sc in [((0, .06, .98 * sq), 1.42, (1, 1, 1.08)), ((0, .14, 1.5 * sq), .98, (1, 1, 1)), ((0, 0, .32), .92, (1, 1, 1)), ((.38, -.32, .62), .50, (1, 1, 1)), ((-.38, -.32, .62), .50, (1, 1, 1)), ((0, 0, 0), .74, (1.2, 1.2, 1))]:
        e = mb.elements.new(); e.co, e.radius = (x, y, z), r
        e.type = 'ELLIPSOID'; e.size_x, e.size_y, e.size_z = sc
    mb.materials.append(m)
    reach = [1.12, 1.0, 1.05, 1.12, 1.18, 1.02, 1.02, 1.18]
    for k in range(8): tentacle(k, ph, m, ms, reach)
    dep = bpy.context.evaluated_depsgraph_get()
    def on(x, z):  # kafa yüzeyinde önden görünen nokta
        ok, p, nrm, *_ = bpy.context.scene.ray_cast(dep, Vector((x, -5, z)), Vector((0, 1, 0)))
        return (p, nrm) if ok else (Vector((x, 3, z)), Vector((0, -1, 0)))
    def ring(z, n=28):
        q = []
        for i in range(n):
            u = Vector((math.cos(i / n * 2 * math.pi), math.sin(i / n * 2 * math.pi), 0))
            ok, p, *_ = bpy.context.scene.ray_cast(dep, Vector((0, .05, z)) + u * 5, -u)
            q.append(p + u * .012 if ok else Vector((0, 0, z)) + u * .8)
        return q
    for x, z, r in [(-.52, 1.42, .085), (-.36, 1.66, .06), (.55, 1.30, .075), (.46, 1.58, .05), (-.62, 1.14, .05)]:
        p, nr = on(x, z)
        b = ball(p, r, spot, (1, 1, .25)); b.rotation_euler = nr.to_track_quat('Z', 'Y').to_euler()
    big = {'normal': 1, 'happy': 1, 'oops': 1.16}[face]
    for s in (-1, 1):
        c = Vector((s * .30, on(s * .30, .84)[0].y + .10, .84))
        ball(c, .245 * big, white, (1, .82, 1.1))
        px, pz = {'normal': (.03, -.01), 'happy': (0, .03), 'oops': (0, 0)}[face]
        k = .8 if face == 'oops' else 1
        ball(c + Vector((px - s * .03, -.135 * big ** 1.6, pz)), .150 * k, iris, (1, .55, 1.08))
        ball(c + Vector((px - s * .03, -.170 * big ** 1.7, pz)), .098 * k, black, (1, .55, 1.12))
        ball(c + Vector((px - s * .03 - .045, -.222 * big ** 1.5, pz + .055)), .034, white)
        if face == 'happy':  # gülünce alt göz kapağı kalkar
            ball(c + Vector((0, -.02, -.20)), .25, m, (1.05, .92, .62))
        if face != 'oops':
            br = tube([c + Vector((-s * .17, -.12, .27 if face == 'happy' else .23)), c + Vector((0, -.15, .335)), c + Vector((s * .19, -.05, .27))], [.03, .045, .02], strap, 6)
    p, _ = on(0, .47)
    y = p.y
    if face == 'normal':
        tube([(-.15, y + .02, .50), (-.05, y - .015, .455), (.07, y - .015, .455), (.17, y + .02, .53)], [.012, .026, .026, .012], mouth, 6)
    elif face == 'happy':
        ball((0, y + .03, .46), .17, mouth, (1.15, .42, .82))
        ball((0, y - .015, .40), .10, mat('tongue', (.95, .22, .25), .3, coat=.5), (1.1, .45, .55))
    else:
        ball((0, y + .03, .43), .095, mouth, (1, .5, 1.25))
    # Pirinç dalış gözlüğü alnında durur.
    for s in (-1, 1):
        p, nr = on(s * .27, 1.36)
        q = (nr + Vector((0, -.4, .1))).normalized()
        rot = q.to_track_quat('Z', 'Y').to_euler()
        c = p + q * .05
        t = torus(c, .20, .052, brass); t.rotation_euler = rot
        g = ball(c, .185, glass, (1, 1, .38)); g.rotation_euler = rot
    p, _ = on(0, 1.36)
    box((0, p.y - .04, 1.37), (.16, .07, .07), brass, bevel=.02)
    q = ring(1.36, 40)
    tube([q[(33 + i) % 40] for i in range(35)], [.05] * 35, strap, 6)
    t = Vector((0, 0, .52))
    camera(t + Vector((0, -9, 1.6)), t, ortho=3.75)

for face, frames in (('normal', range(FR)), ('happy', (0,)), ('oops', (0,))):
    if ONLY and face not in ONLY: continue
    for i in (frames if not FAST else (0,)):
        build(i / FR * 2 * math.pi, face)
        render(f'octo-{face}-{i:02d}.png')
