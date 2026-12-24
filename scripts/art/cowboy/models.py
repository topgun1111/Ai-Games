"""Oyunda gerçek zamanlı çizilen parçalar: tabanca + eldiven, çalı topu; hedef yüzü, tabela, yazı ve küçük dokular.
  python models.py CIKTI gun|face|board|logo|small       -> CIKTI/*.npz, *.png   (sonra pack.py)"""
import os, sys
from west import *
import west
OUT, WHAT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True); RYE = os.environ.get('RYE', '/home/claude/r/f/rye.ttf')

def export(name, objs, ao=True, dist=.25):
    """Seçilen nesneleri tek dosyaya yazar: malzeme başına konum, normal, uv (m), gölgelik (AO, köşe rengi)."""
    s = bpy.context.scene; dg = bpy.context.evaluated_depsgraph_get(); out = {}; made = []
    for o in objs:
        e = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(e, preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world); q = bpy.data.objects.new('x', me); bpy.context.collection.objects.link(q); q['mat'] = o.data.materials[0].name; made.append(q); o.hide_render = True
    bpy.context.view_layer.update()
    for q in made:
        me = q.data; c = me.color_attributes.new('ao', 'FLOAT_COLOR', 'CORNER'); me.color_attributes.active_color = c
    if ao:
        s.cycles.samples = 48; s.world = s.world or bpy.data.worlds.new('w'); s.world.light_settings.distance = dist
        bpy.ops.object.select_all(action='DESELECT')
        for q in made: q.select_set(True); bpy.context.view_layer.objects.active = q
        bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    for q in made:
        me = q.data; me.calc_loop_triangles(); L = np.empty(len(me.loop_triangles) * 3, 'i4'); me.loop_triangles.foreach_get('loops', L); vi = np.empty(len(me.loops), 'i4'); me.loops.foreach_get('vertex_index', vi)
        co = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); nr = np.empty(len(me.loops) * 3, 'f4'); me.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3)
        col = np.empty(len(me.loops) * 4, 'f4'); me.color_attributes['ao'].data.foreach_get('color', col); col = col.reshape(-1, 4)[:, 0] if ao else np.ones(len(me.loops), 'f4'); P, N = co[vi[L]], nr[L]
        ax = np.abs(N).argmax(1); uv = np.stack([np.where(ax == 0, P[:, 1], P[:, 0]), np.where(ax == 2, P[:, 1], P[:, 2])], 1); out.setdefault(q['mat'], []).append(np.concatenate([P, N, uv, col[L][:, None]], 1).astype('f4'))
    np.savez(f'{OUT}/{name}.npz', **{k: np.concatenate(v) for k, v in out.items()}); print(name, {k: sum(len(x) for x in v) // 3 for k, v in out.items()})
    for q in made: bpy.data.objects.remove(q)

if WHAT == 'gun':
    # Namlu +Y yönüne bakar; başlangıç noktası topun (silindirin) ortası. Ölçüler metre.
    reset(64, 64, 32); M = {n: bpy.data.materials.new(n) for n in ('steel', 'brass', 'wood', 'tip', 'glove', 'cloth', 'dark')}
    cm = .01; Y = (90, 0, 0); obs = {}
    def part(n, f): old = set(bpy.data.objects); f(); bpy.context.view_layer.update(); obs[n] = [o for o in bpy.data.objects if o not in old and o.type in ('MESH', 'CURVE')]
    def bx(l, z, m, r=(0, 0, 0), b=.15): return box([a * cm for a in l], [a * cm for a in z], M[m], r, b * cm)
    def cy(l, r, h, m, rot=Y, seg=48, r2=None): return cyl([a * cm for a in l], r * cm, h * cm, M[m], rot, seg, None if r2 is None else r2 * cm, .06 * cm)
    def pris(pts, w, m, x=0, b=.12):
        """yz düzleminde şekil, x boyunca kalınlık."""
        n = len(pts); V = [(x - w / 2, y, z) for y, z in pts] + [(x + w / 2, y, z) for y, z in pts]; F = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
        o = mesh('p', np.array(V) * cm, F, M[m], False, None, b * cm); o.modifiers['b'].segments = 3; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); _sm = west._sm(o, .7); return o
    def spline(pts, k=8):
        out = []; n = len(pts)
        for i in range(n):
            a, b, c, d = [np.array(pts[(i + j) % n], float) for j in (-1, 0, 1, 2)]
            for t in np.linspace(0, 1, k, endpoint=False): out.append(tuple(.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
        return out
    def body():
        cy((0, 11.5, 1.35), 1.02, 17, 'steel'); cy((0, 19.6, 1.35), 1.2, 1.6, 'tip'); cy((0, 18.55, 1.35), 1.16, .4, 'brass'); cy((0, 3.55, 1.35), 1.25, 1.2, 'steel'); cy((0, 20.42, 1.35), .56, .05, 'dark')
        cy((-.55, 9.5, .0), .42, 11, 'steel'); cy((-.55, 15.2, 0), .5, .8, 'brass'); bx((0, 19.4, 2.75), (.32, 1.3, .7), 'steel', (0, 0, 0), .1)
        pris([(3.2, 2.9), (3.2, 2.15), (-3.0, 2.15), (-3.0, -.4), (-3.9, -1.6), (-5.0, -1.8), (-5.4, .4), (-4.5, 2.2), (-3.4, 2.9)], 1.7, 'steel')
        pris([(3.3, -1.35), (3.3, 2.6), (2.75, 2.6), (2.75, -1.35)], 2.3, 'steel'); pris([(3.3, -1.75), (-3.2, -1.95), (-4.2, -1.3), (-3.2, -1.2), (3.3, -1.2)], 1.7, 'steel'); pris([(-2.75, 2.5), (-2.75, -1.5), (-3.25, -1.6), (-3.25, 2.6)], 3.3, 'steel', b=.2)
        for q in (-.42, .42): bx((q, -3.0, 3.0), (.36, .7, .5), 'steel', b=.08)
        tube([(0, 2.2 * cm, -1.7 * cm), (0, 2.0 * cm, -3.6 * cm), (0, .2 * cm, -4.5 * cm), (0, -2.0 * cm, -4.0 * cm), (0, -2.9 * cm, -1.8 * cm)], .26 * cm, M['brass'], 5)
        tube([(0, -.4 * cm, -1.8 * cm), (0, -.2 * cm, -2.8 * cm), (0, .5 * cm, -3.6 * cm)], [.3 * cm, .26 * cm, .16 * cm], M['steel'], 5)
        g = spline([(-3.4, -.9), (-5.2, .3), (-6.6, -1.6), (-8.0, -5.2), (-9.6, -8.7), (-8.4, -10.2), (-6.0, -9.5), (-5.2, -6.6), (-4.2, -3.6)]); pris(g, 2.7, 'wood', b=.75); pris([(y * 1.015 - .02, z * 1.015) for y, z in g], .5, 'brass', b=.1)
        for q in (-1, 1): cy((q * 1.36, -6.6, -4.2), .62, .16, 'brass', (0, 90, 0)); cy((q * .92, -3.9, .2), .28, .14, 'brass', (0, 90, 0)); cy((q * .9, 1.6, -1.55), .22, .12, 'brass', (0, 90, 0))
    def drum():
        n, m_ = 120, 14; ys = [-2.45, -2.45, -2.3, -1.9, -1.2, -.2, .6, 1.2, 1.7, 2.1, 2.35, 2.45, 2.45]; A = []
        for i in range(n):
            a = 2 * pi * i / n; fl = max(0, math.cos(6 * a)) ** 2; row = [(0, ys[0], 0)]
            for y in ys[1:-1]: k = np.clip((y + .7) / 1.2, 0, 1); r = 2.05 * (.95 if abs(y) > 2.4 else 1) - .42 * fl * k; row.append((r * math.sin(a), y, r * math.cos(a)))
            row.append((0, ys[-1], 0)); A.append(row)
        A = np.array(A) * cm; f = [(i * 13 + j, ((i + 1) % n) * 13 + j, ((i + 1) % n) * 13 + j + 1, i * 13 + j + 1) for i in range(n) for j in range(12)]; west._sm(mesh('drum', A.reshape(-1, 3), f, M['steel'], True), .6)
        for i in range(6): a = 2 * pi * (i + .5) / 6; cy((1.25 * math.sin(a), -2.5, 1.25 * math.cos(a)), .56, .16, 'brass'); cy((1.25 * math.sin(a), -2.6, 1.25 * math.cos(a)), .2, .05, 'dark')
        cy((0, -2.55, 0), .32, .2, 'steel')
    def ham(): pris(spline([(-3.6, .2), (-3.3, 2.4), (-3.7, 3.4), (-5.6, 4.5), (-6.1, 4.1), (-4.9, 3.0), (-4.5, 1.2), (-4.4, 0)], 5), .75, 'steel', b=.12); [bx((0, -5.35 - i * .22, 4.42 - i * .12), (.8, .08, .12), 'dark', (30, 0, 0), .02) for i in range(4)]
    def hand():
        """Deri eldiven: borulardan kurulan el, tek ve yumuşak bir yüzeye dönüştürülür."""
        old = set(bpy.data.objects); T = lambda p, r: tube([tuple(a * cm for a in q) for q in p], [x * cm for x in r], M['glove'], 8)
        T([(1.6, -9.8, -7.8), (1.9, -8.3, -4.6), (1.7, -6.6, -2.2)], [2.6, 2.75, 2.0]); T([(0, -10.6, -7.8), (.2, -9.3, -4.6), (.3, -7.2, -1.9)], [2.5, 2.6, 1.7]); T([(1.4, -10.5, -8), (1.2, -13.5, -11), (1.4, -17, -14)], [2.9, 2.75, 2.7])
        for i, (y, z, r) in enumerate(((-4.4, -3.1, 1.02), (-5.2, -5.15, 1.05), (-6.2, -7.1, 1.0), (-7.3, -8.9, .88))): T([(2.7, y - 3.2, z), (2.9, y - .4, z + .1), (1.7, y + 1.55, z + .1), (-.4, y + 1.75, z), (-1.75, y + .7, z - .1), (-1.95, y - .9, z - .2)], [r * 1.06, r * 1.1, r * 1.05, r, r * .97, r * .85])
        T([(2.2, -6.4, -1.9), (2.35, -3.0, -1.4), (2.0, .6, -1.35), (1.45, 1.6, -1.5)], [1.05, .98, .92, .8])  # işaret parmağı gövde boyunca
        T([(-.6, -8.8, -2.6), (-1.9, -7.0, -.6), (-1.75, -4.6, .5), (-1.35, -3.2, .8)], [1.35, 1.25, 1.1, .9])
        new = [o for o in bpy.data.objects if o not in old]; bpy.ops.object.select_all(action='DESELECT')
        for o in new: o.select_set(True); bpy.context.view_layer.objects.active = o
        bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.object; r = o.modifiers.new('r', 'REMESH'); r.mode, r.voxel_size, r.use_smooth_shade = 'VOXEL', .2 * cm, True; sm = o.modifiers.new('s', 'SMOOTH'); sm.iterations, sm.factor = 9, .55; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = .3; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
        for i, (y, z) in enumerate(((-4.4, -3.1), (-5.2, -5.15), (-6.2, -7.1))): pass
        with Group(1.35 * cm, -15.6 * cm, -12.8 * cm, 0, 1, 131, 0): west._sm(lathe([(2.7 * cm, -1.2 * cm), (3.5 * cm, -1.2 * cm), (3.7 * cm, -.9 * cm), (3.7 * cm, 1.3 * cm), (3.45 * cm, 1.6 * cm), (2.7 * cm, 1.6 * cm)], M['glove'], seg=48)); west._sm(lathe([(3.3 * cm, 1.2 * cm), (4.2 * cm, 1.4 * cm), (4.6 * cm, 4 * cm), (4.9 * cm, 14 * cm), (4.9 * cm, 22 * cm)], M['cloth'], seg=48, wob=lambda P, a: P * np.stack([1 + .03 * np.sin(a[:, None] * 5 + P[..., 2] * 90), 1 + .03 * np.cos(a[:, None] * 4 + P[..., 2] * 70), np.ones(P.shape[:2])], -1)))
    part('body', body); part('drum', drum); part('hammer', ham); part('hand', hand)
    allo = sum(obs.values(), [])
    for n, l in obs.items():
        for o in allo: o.hide_render = False
        export('gun_' + n, l, True, .035)
    if 'view' in sys.argv:
        for o in allo: o.hide_render = False
        for n, c, r, m in (('steel', '#39414d', .28, 1), ('brass', '#d79a35', .25, 1), ('wood', '#7a3a1c', .4, 0), ('tip', '#ff6a1c', .4, 0), ('glove', '#a5642f', .6, 0), ('cloth', '#efe3c8', .9, 0), ('dark', '#0c0c0e', .7, 0)):
            M[n].use_nodes = True; p = M[n].node_tree.nodes['Principled BSDF'].inputs; p['Base Color'].default_value = (*lin(c), 1); p['Roughness'].default_value = r; p['Metallic'].default_value = m
        s = bpy.context.scene; s.render.resolution_x = s.render.resolution_y = 700; sky(30, 200, .5); sun(35, 215, 4); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(c); s.camera = c; c.data.lens = 40
        for i, l in enumerate(((-.13, -.36, .13), (.32, -.05, .1))): c.location = l; c.rotation_euler = (Vector((0, .02, -.01)) - c.location).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = f'{OUT}/gun_view{i}.png'; bpy.ops.render.render(write_still=True)
elif WHAT == 'face':
    # Hedefin ön yüzü: boyalı, eskimiş tahta daire. Işıksız renk ve normal katmanları ayrı alınır.
    s = reset(1024, 1024, 48, True); r = .78; w = 2 * r / 7
    def paint_wood():
        m, n, l, p = west._new('face'); g = west._attr(n, 'gr'); pos = n.new('ShaderNodeNewGeometry').outputs['Position']; sp = n.new('ShaderNodeSeparateXYZ'); l.new(pos, sp.inputs[0]); cv = n.new('ShaderNodeCombineXYZ'); l.new(sp.outputs['X'], cv.inputs[0]); l.new(sp.outputs['Z'], cv.inputs[1]); ln = n.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; l.new(cv.outputs[0], ln.inputs[0]); d = n.new('ShaderNodeMath'); d.operation = 'DIVIDE'; d.inputs[1].default_value = r; l.new(ln.outputs['Value'], d.inputs[0]); wob = west._noise(n, l, pos, s=9, detail=3); q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; l.new(wob, q.inputs[0]); q.inputs[1].default_value = .012; l.new(d.outputs[0], q.inputs[2])
        cream, red = lin('#f7ead0'), lin('#c4301f'); rp = n.new('ShaderNodeValToRGB'); rp.color_ramp.interpolation = 'CONSTANT'; e = rp.color_ramp.elements; e[0].position, e[0].color = 0, (*cream, 1); e[1].position, e[1].color = .735, (*red, 1); x = e.new(.875); x.color = (*cream, 1); x = e.new(.925); x.color = (*red, 1); l.new(q.outputs[0], rp.inputs[0])
        fib = west._noise(n, l, g, (1.1, 16, 16), 1.6, 8, .65, .35); bare = west._ramp(n, l, fib, [(.3, lin('#5a3820')), (.7, lin('#b08152'))]); wear = west._noise(n, l, g, (1.6, 8, 8), 2.2, 9, .72); ed = west._ramp(n, l, q.outputs[0], [(.0, .0), (.7, .04), (.97, .2)]); a = n.new('ShaderNodeMath'); a.operation = 'SUBTRACT'; l.new(wear, a.inputs[0]); l.new(ed, a.inputs[1]); mk = west._ramp(n, l, a.outputs[0], [(.295, 0.), (.33, 1.)])
        col = west._mix(n, l, rp.outputs['Color'], west._ramp(n, l, fib, [(.25, .84), (.6, 1.02)]), .8, 'MULTIPLY'); col = west._mix(n, l, col, west._attr(n, 'tint', 'Color'), .22, 'MULTIPLY'); l.new(west._mix(n, l, bare, col, mk), p.inputs['Base Color']); p.inputs['Roughness'].default_value = .6
        h = n.new('ShaderNodeMath'); h.operation = 'MULTIPLY_ADD'; l.new(mk, h.inputs[0]); h.inputs[1].default_value = .7; l.new(fib, h.inputs[2]); west._bump(n, l, p, h.outputs[0], .5, .006); return m
    p = Planks(paint_wood(), .006, .4)
    for i in range(7): p.add((0, 0, -r + w * (i + .5)), (2 * r + .04, .06, w * .982), tint=R.uniform(.85, 1.08))
    p.done(); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(c); c.location = (0, -5, 0); c.rotation_euler = (pi / 2, 0, 0); c.data.type, c.data.ortho_scale = 'ORTHO', 2 * r; s.camera = c
    for q in (-1, 1):
        for i in range(7):
            z = -r + w * (i + .5); x = math.sqrt(max(0, (r * .9) ** 2 - z * z)); x > .1 and ball((q * x, -.034, z), .017, plain('#4a4038', .4, .8), (1, .5, 1), 16)
    sky(60, 200, 1.); vl = s.view_layers[0]; vl.use_pass_diffuse_color = vl.use_pass_normal = True; s.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'; s.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'
    s.cycles.use_denoising = False; s.cycles.samples = 64; s.render.filepath = f'{OUT}/face.exr'; bpy.ops.render.render(write_still=True)
elif WHAT == 'board':
    # Soru tabelası: tahta, demir köşebent, ortası sade (border-image ile esner).
    s = reset(1500, 520, 48, True, -.1, 'Khronos PBR Neutral', 'None'); W2, H2 = 7.5, 2.6; p = Planks(wood('#3f2210', '#8a5527'), .02, .6)
    for i in range(4): p.add((0, 0, -H2 / 2 + .18 + (H2 - .36) * (i + .5) / 4), (W2 - .3, .16, (H2 - .36) / 4 * .985), tint=1.0 - .05 * (i % 2))
    for q in (-1, 1): p.add((0, -.06, q * (H2 / 2 - .16)), (W2 - .12, .22, .26), tint=.8); p.add((q * (W2 / 2 - .19), -.08, 0), (.28, .24, H2 - .1), tint=.75)
    p.add((0, .12, 0), (W2 - .4, .05, H2 - .4), tint=.45); p.done(); iron = plain('#3a3532', .45, .85, noise_=.3, scale=6, bump=.2)
    for a in (-1, 1):
        for b in (-1, 1):
            box((a * (W2 / 2 - .38), -.21, b * (H2 / 2 - .16)), (.7, .03, .24), iron, bevel=.012); box((a * (W2 / 2 - .19), -.215, b * (H2 / 2 - .38)), (.24, .03, .7), iron, bevel=.012); [ball((a * (W2 / 2 - x), -.235, b * (H2 / 2 - z)), .05, BRASS(), (1, .6, 1), 20) for x, z in ((.19, .16), (.62, .16), (.19, .62))]
    sky(35, 200, .22); sun(48, 215, 2.4, (1, .87, .68), 3); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(c); c.location = (0, -20, 0); c.rotation_euler = (pi / 2, 0, 0); c.data.type, c.data.ortho_scale = 'ORTHO', W2; s.camera = c; s.render.filepath = f'{OUT}/board.png'; bpy.ops.render.render(write_still=True)
elif WHAT == 'logo':
    s = reset(1500, 760, 48, True, 0, 'Khronos PBR Neutral', 'None'); font = bpy.data.fonts.load(RYE)
    def word(t, z, size, arc, m, back, dy=0):
        cu = bpy.data.curves.new('t', 'FONT'); cu.font = font; cu.body = t; cu.size = size; cu.align_x = 'CENTER'; cu.extrude = .16; cu.bevel_depth = .035; cu.bevel_resolution = 4; cu.resolution_u = 10; cu.space_character = 1.03; cu.materials.append(m); o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); o.rotation_euler = (pi / 2, 0, 0)
        cu2 = cu.copy(); cu2.materials.clear(); cu2.materials.append(back); cu2.offset = 0; cu2.extrude = .06; cu2.bevel_depth = .085; cu2.bevel_resolution = 3; o2 = bpy.data.objects.new('t2', cu2); bpy.context.collection.objects.link(o2); o2.rotation_euler = (pi / 2, 0, 0); o2.location = (0, .16, 0)
        bpy.ops.object.select_all(action='DESELECT')
        for q in (o, o2): q.select_set(True); bpy.context.view_layer.objects.active = q
        bpy.ops.object.convert(target='MESH')
        for q in (o, o2):
            v = np.empty(len(q.data.vertices) * 3); q.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3); x = v[:, 0].copy(); lo, hi = np.percentile(v[:, 1], (2, 98)); v[:, 1] = np.clip(v[:, 1], lo - .03, hi + .03)  # harf köşelerinde taşan sivri uçlar kırpılır
            v[:, 1] = v[:, 1] * (1 + .035 * x * x * abs(arc)) + arc * (x * x) * -.045; q.data.vertices.foreach_set('co', v.ravel()); q.location[2] = z; q.data.update()
    gold = plain('#f5a315', .3, .35, noise_=.12, scale=5, bump=.06, coat=.5); cream = plain('#fff0cf', .4, noise_=.08, scale=5, bump=.05, coat=.3); dk = plain('#5a1a0e', .5, noise_=.2, scale=6)
    word('COWBOY', .35, 1.75, 1, gold, dk); word('NUMBERS', -1.32, 1.22, 0, cream, dk); st = plain('#f2b632', .22, .9)
    for q in (-1, 1): mesh('s', [(q * 3.62 + math.cos(pi / 2 + i * pi / 5) * (.34 if i % 2 == 0 else .16), d, -.88 + math.sin(pi / 2 + i * pi / 5) * (.34 if i % 2 == 0 else .16)) for d in (-.12, .06) for i in range(10)], [tuple(range(10)), tuple(range(19, 9, -1))] + [(i, i + 10, (i + 1) % 10 + 10, (i + 1) % 10) for i in range(10)], st, bevel=.03)
    sky(35, 200, .25); sun(46, 212, 2.1, (1, .9, .74), 2); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(c); c.location = (0, -20, .1); c.rotation_euler = (pi / 2, 0, 0); c.data.type, c.data.ortho_scale = 'ORTHO', 8.3; s.camera = c; s.render.filepath = f'{OUT}/logo.png'; bpy.ops.render.render(write_still=True)
elif WHAT == 'small':
    # tekrar eden dokular ve parçacıklar (çekim yerine doğrudan sayılardan)
    from PIL import Image, ImageFilter
    def tile(f, n=512, k=8): u = np.linspace(0, 1, n, endpoint=False); X, Y = np.meshgrid(u, u); w = lambda t: .5 - .5 * np.cos(np.pi * np.clip(t, 0, 1)); a, b = w(X), w(Y); g = lambda dx, dy: f(X + dx, Y + dy); return (g(0, 0) * a + g(1, 0) * (1 - a)) * b + (g(0, 1) * a + g(1, 1) * (1 - a)) * (1 - b)
    fib = tile(lambda x, y: fbm(np.stack([x * 46, y * 3.2], -1), 1, 6, 3)); ring = tile(lambda x, y: fbm(np.stack([x * 9, y * 1.2], -1), 1, 3, 8)); t = np.clip((fib - .28) / .46, 0, 1)[..., None]; c = (1 - t) * np.array([84, 50, 28]) + t * np.array([186, 134, 84]); c = c * (.68 + .5 * ring[..., None]); Image.fromarray(np.clip(c, 0, 255).astype('u1')).save(f'{OUT}/wood.png')
    lt = tile(lambda x, y: np.abs(fbm(np.stack([x * 26, y * 26], -1), 1, 4, 5) - .5) * 2); gy, gx = np.gradient(lt * 9); nn = np.stack([-gx, -gy, np.ones_like(gx)], -1); nn /= np.linalg.norm(nn, axis=-1)[..., None]; Image.fromarray(((nn * .5 + .5) * 255).astype('u1')).resize((256, 256), Image.LANCZOS).save(f'{OUT}/leather_n.png')
    n = 256; y, x = np.mgrid[0:n, 0:n] / (n / 2) - 1; r = np.hypot(x, y); a = np.arctan2(y, x)
    def spr(name, rgb, al): im = np.zeros((n, n, 4)); im[..., :3] = rgb; im[..., 3] = np.clip(al, 0, 1) * 255; Image.fromarray(np.clip(im, 0, 255).astype('u1'), 'RGBA').save(f'{OUT}/{name}.png')
    P = np.stack([x * 2.2 + 5, y * 2.2 + 5], -1); f = fbm(P, 1.3, 5, 4); spr('puff', np.repeat((205 + 80 * (f - .5) - 30 * y)[..., None], 3, 2), np.clip(1.25 - r * 1.3 + (f - .5) * 1.5, 0, 1) ** 1.3 * np.clip((1 - r) * 5, 0, 1))
    ray = (np.abs(np.cos(a * 4 + .4)) ** 10 * .55 + np.abs(np.cos(a * 2.5 + 1)) ** 22 * .7 + .33) * (.85 + .5 * (f - .5)); q = np.clip(1.05 - r / np.clip(ray, .05, 1), 0, 1) ** .8 + np.clip(1 - r * 2.4, 0, 1); spr('flash', np.stack([np.full_like(q, 255), 170 + 85 * np.clip(q * 1.1, 0, 1), 60 + 190 * np.clip(q * 1.4 - .5, 0, 1)], -1), q)
    spr('glow', np.full((n, n, 3), 255.), np.clip(1 - r, 0, 1) ** 2.4)
    cr = np.clip(1 - np.abs(r - (.40 + .1 * np.abs(np.sin(a * 3.5 + .6)) + .16 * np.abs(np.sin(a * 5.5)) ** 8 + .05 * f)) / .05, 0, 1); hole = np.clip((.36 + .1 * (f - .5) * 2 + .05 * np.sin(a * 7) - r) / .05, 0, 1); jag = np.clip((.36 + .30 * np.abs(np.sin(a * 4.5 + 1)) ** 7 + .22 * np.abs(np.sin(a * 6.5)) ** 9 - r) / .05, 0, 1); col = np.where(hole[..., None] > .5, np.array([22, 13, 8]), np.array([196, 150, 98]) * (.75 + .5 * f[..., None])); spr('hole', col, np.maximum(hole, jag * .95))
    st = np.cos(((a + pi / 2 + pi) % (2 * pi / 5)) - pi / 5); rs = np.where(True, .0, 0); aa = (np.arctan2(-y, x) - pi / 2) % (2 * pi / 5); aa = np.minimum(aa, 2 * pi / 5 - aa); R1, R2 = .95, .46; px, py = r * np.cos(aa), r * np.sin(aa); e = np.array([R2 * math.cos(pi / 5) - R1, R2 * math.sin(pi / 5)]); d = (px - R1) * e[1] - py * e[0]; al = np.clip(-d / np.hypot(*e) / .03, 0, 1); sh = np.clip(-d / np.hypot(*e) * 3, 0, 1); spr('star', np.stack([255 - 40 * (1 - sh), 190 + 40 * sh - 25 * y, 50 + 70 * sh * (y < 0)], -1), al)
    rp = np.zeros((128, 32, 3)); yy, xx = np.mgrid[0:128, 0:32]; tw = np.abs(np.sin((xx / 32 + yy / 32) * pi * 2)); rp[:] = np.array([190, 150, 95]); rp *= (.45 + .65 * tw ** .7)[..., None]; Image.fromarray(np.clip(rp, 0, 255).astype('u1')).save(f'{OUT}/rope.png')
    ch = tile(lambda x, y: fbm(np.stack([x * 30, y * 9], -1), 1, 6, 11)); al = np.clip((ch - .60) / .05, 0, 1); im = np.zeros((512, 512, 4), 'u1'); im[..., 3] = (al * 255).astype('u1'); Image.fromarray(im, 'RGBA').save(f'{OUT}/chips.png'); print('ok')
