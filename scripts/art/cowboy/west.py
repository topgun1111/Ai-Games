"""Kovboy oyununun Blender takımı (bpy 5.x, Cycles CPU): eskimiş tahta, kum, kaya, kaktüs, fıçı, sandık, bina...
Bütün şekil ve dokular koddan üretilir; hazır model kullanılmaz. Birim metre, z yukarı, kamera +Y yönüne bakar."""
import bpy, math, random, sys, os
import numpy as np
from mathutils import Vector, Matrix, Euler, noise as mn
pi = math.pi
R = random.Random(5); np.seterr(over="ignore")

def lin(h):
    h = h.lstrip('#'); v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)

def reset(w, h, samples=48, transparent=False, exposure=0., view='AgX', lookname='AgX - Medium High Contrast'):
    bpy.ops.wm.read_factory_settings(use_empty=True); _m.clear(); R.seed(5)
    s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples
    c.use_adaptive_sampling, c.adaptive_threshold = True, .03; c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transparent_max_bounces = 5, 3, 3, 8
    c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 4
    s.render.film_transparent = transparent; s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.render.image_settings.file_format, s.render.image_settings.color_mode = 'PNG', 'RGBA'; s.render.threads_mode = 'AUTO'
    s.view_settings.view_transform = view; s.view_settings.exposure = exposure
    try: s.view_settings.look = lookname
    except Exception as e: print(e)
    return s

# ---- malzemeler ---------------------------------------------------------
_m = {}
def _new(key):
    m = bpy.data.materials.new(str(key)[:50]); m.use_nodes = True; t = m.node_tree; _m[key] = m
    return m, t.nodes, t.links, t.nodes['Principled BSDF']
def _ramp(n, l, src, stops):
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for x, (p, c) in zip(e, stops): x.position = p; x.color = (*(c if isinstance(c, tuple) else (c,) * 3), 1)
    l.new(src, r.inputs['Fac']); return r.outputs['Color']
def _noise(n, l, vec, scale=(1, 1, 1), s=1., detail=6, rough=.6, dist=0.):
    if scale != (1, 1, 1): v = n.new('ShaderNodeMapping'); v.inputs['Scale'].default_value = scale; l.new(vec, v.inputs['Vector']); vec = v.outputs['Vector']
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value, t.inputs['Detail'].default_value, t.inputs['Roughness'].default_value, t.inputs['Distortion'].default_value = s, detail, rough, dist
    l.new(vec, t.inputs['Vector']); return t.outputs['Fac']
def _mix(n, l, a, b, f, mode='MIX'):
    x = n.new('ShaderNodeMix'); x.data_type, x.blend_type = 'RGBA', mode
    for i, v in ((6, a), (7, b), (0, f)):
        if isinstance(v, bpy.types.NodeSocket): l.new(v, x.inputs[i])
        else: x.inputs[i].default_value = (*v, 1) if isinstance(v, tuple) else v
    return x.outputs[2]
def _bump(n, l, p, h, k=.5, d=.02):
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = k, d; l.new(h, b.inputs['Height'])
    l.new(b.outputs['Normal'], p.inputs['Normal'])
def _attr(n, name, out='Vector'): a = n.new('ShaderNodeAttribute'); a.attribute_name = name; return a.outputs[out]

def wood(dark='#4a2f1c', light='#a9794c', paint=None, chips=.5, rough=.72):
    """Tahta. Lif yönü ve renk farkı her tahtanın kendi 'gr' ve 'tint' özelliğinden gelir. paint: boyalı; chips: dökülme oranı."""
    k = ('wood', dark, light, paint, chips)
    if k in _m: return _m[k]
    m, n, l, p = _new(k); g = _attr(n, 'gr')
    fib = _noise(n, l, g, (1.1, 16, 16), 1.6, 8, .65, .35); ring = _noise(n, l, g, (.5, 5, 5), 1.3, 3, .5, 1.2)
    c = _ramp(n, l, fib, [(.28, lin(dark)), (.52, tuple((a + b) / 2 for a, b in zip(lin(dark), lin(light)))), (.74, lin(light))])
    c = _mix(n, l, c, _ramp(n, l, ring, [(.35, .62), (.6, 1.05)]), .8, 'MULTIPLY'); c = _mix(n, l, c, _attr(n, 'tint', 'Color'), 1., 'MULTIPLY')
    h = fib
    if paint:
        wear = _noise(n, l, g, (1.6, 9, 9), 1.5, 9, .72); mask = _ramp(n, l, wear, [(max(0, chips - .035), 0.), (chips + .035, 1.)])
        col = _mix(n, l, lin(paint), _attr(n, 'tint', 'Color'), .55, 'MULTIPLY'); col = _mix(n, l, col, _ramp(n, l, ring, [(.3, .72), (.7, 1.08)]), .5, 'MULTIPLY')
        c = _mix(n, l, c, col, mask); q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; l.new(mask, q.inputs[0]); q.inputs[1].default_value = .5; l.new(fib, q.inputs[2]); h = q.outputs[0]
    crack = _ramp(n, l, _noise(n, l, g, (.7, 26, 26), 1.1, 3, .5, .2), [(.30, 0.), (.36, 1.)]); c = _mix(n, l, c, crack, .55, 'MULTIPLY')
    l.new(c, p.inputs['Base Color']); p.inputs['Roughness'].default_value = rough; p.inputs['Specular IOR Level'].default_value = .3; _bump(n, l, p, h, .55, .012); return m

def plain(c, rough=.5, metal=0., emit=0., noise_=.18, scale=9, bump=.12, coat=0., trans=0.):
    """Düz renk + hafif kir."""
    k = ('plain', c, rough, metal, emit, noise_, scale, bump, coat, trans)
    if k in _m: return _m[k]
    m, n, l, p = _new(k); tc = n.new('ShaderNodeTexCoord').outputs['Object']; f = _noise(n, l, tc, s=scale, detail=7)
    l.new(_mix(n, l, lin(c), _ramp(n, l, f, [(.3, 1 - noise_ * 2), (.65, 1 + noise_ * .4)]), 1., 'MULTIPLY'), p.inputs['Base Color'])
    rr = n.new('ShaderNodeMapRange'); rr.inputs[3].default_value, rr.inputs[4].default_value = min(1, rough + .15), max(.05, rough - .12); l.new(f, rr.inputs[0]); l.new(rr.outputs[0], p.inputs['Roughness'])
    p.inputs['Metallic'].default_value = metal; p.inputs['Coat Weight'].default_value = coat; p.inputs['Transmission Weight'].default_value = trans
    if emit: p.inputs['Emission Color'].default_value = (*lin(c), 1); p.inputs['Emission Strength'].default_value = emit
    if bump: _bump(n, l, p, f, bump, .02)
    return m

def rock(a='#7a3c22', b='#c9793f', c='#e2a468', strata=1.6, scale=.9):
    k = ('rock', a, b, c, strata, scale)
    if k in _m: return _m[k]
    m, n, l, p = _new(k); geo = n.new('ShaderNodeNewGeometry').outputs['Position']
    warp = _noise(n, l, geo, s=scale * .35, detail=4); sep = n.new('ShaderNodeSeparateXYZ'); l.new(geo, sep.inputs[0])
    z = n.new('ShaderNodeMath'); z.operation = 'MULTIPLY_ADD'; l.new(warp, z.inputs[0]); z.inputs[1].default_value = 1.6 / strata; l.new(sep.outputs['Z'], z.inputs[2])
    cv = n.new('ShaderNodeCombineXYZ'); l.new(z.outputs[0], cv.inputs[2]); band = _noise(n, l, cv.outputs[0], s=strata, detail=5, rough=.7)
    col = _ramp(n, l, band, [(.32, lin(a)), (.5, lin(b)), (.66, lin(c))]); fine = _noise(n, l, geo, s=scale * 7, detail=10, rough=.68)
    col = _mix(n, l, col, _ramp(n, l, fine, [(.3, .5), (.62, 1.1)]), .85, 'MULTIPLY'); l.new(col, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .88; p.inputs['Specular IOR Level'].default_value = .2
    q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; l.new(band, q.inputs[0]); q.inputs[1].default_value = .8; l.new(fine, q.inputs[2]); _bump(n, l, p, q.outputs[0], .8, .12 / scale); return m

def sand(a='#a8683c', b='#dba66a', dark=.55):
    k = ('sand', a, b)
    if k in _m: return _m[k]
    m, n, l, p = _new(k); geo = n.new('ShaderNodeNewGeometry').outputs['Position']; big = _noise(n, l, geo, s=.22, detail=5); mid = _noise(n, l, geo, s=2.4, detail=8, rough=.7); fine = _noise(n, l, geo, s=38, detail=6, rough=.75)
    c = _ramp(n, l, big, [(.33, lin(a)), (.66, lin(b))]); c = _mix(n, l, c, _ramp(n, l, mid, [(.3, .66), (.62, 1.08)]), .8, 'MULTIPLY'); c = _mix(n, l, c, _ramp(n, l, fine, [(.32, .6), (.6, 1.06)]), .7, 'MULTIPLY'); c = _mix(n, l, c, _attr(n, 'wet', 'Color'), 1., 'MULTIPLY')
    l.new(c, p.inputs['Base Color']); p.inputs['Roughness'].default_value = .95; p.inputs['Specular IOR Level'].default_value = .15
    q = n.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; l.new(mid, q.inputs[0]); q.inputs[1].default_value = 1.5; l.new(fine, q.inputs[2]); _bump(n, l, p, q.outputs[0], .7, .02); return m

IRON = lambda: plain('#3a3633', .5, .85, noise_=.35, scale=14, bump=.25)
RUST = lambda: plain('#7a4326', .75, .5, noise_=.45, scale=11, bump=.35)
BRASS = lambda: plain('#d39a3a', .28, 1., noise_=.12, scale=7, bump=.05)

# ---- ağ ----------------------------------------------------------------
def mesh(name, v, f, m, smooth=False, attrs=None, bevel=0):
    me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(v, float).tolist(), [], [list(map(int, x)) for x in f]); me.materials.append(m)
    for a, d in (attrs or {}).items():
        d = np.asarray(d, 'f4')
        if a == 'gr': me.attributes.new(a, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', d.ravel())
        else: me.attributes.new(a, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.concatenate([d, np.ones((len(d), 1), 'f4')], 1).ravel())
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments, b.limit_method = bevel, 2, 'ANGLE'
    return o

class Planks:
    """Bir malzemenin bütün tahtaları tek ağda; her tahtanın lif yönü, tonu ve ufak eğriliği ayrıdır."""
    B = np.array([[x, y, z] for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)]); F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
    def __init__(s, m, bevel=.008, wild=1.): s.m, s.bevel, s.wild, s.v, s.f, s.g, s.t, s.T = m, bevel, wild, [], [], [], [], Matrix()
    def add(s, loc, size, rot=(0, 0, 0), grain=None, tint=None, jig=1.):
        size = np.array(size, float); grain = int(size.argmax()) if grain is None else grain; j = s.wild * jig
        rot = [math.radians(a + R.uniform(-.5, .5) * j) for a in rot]; loc = [a + R.uniform(-.004, .004) * j for a in loc]
        M4 = s.T @ Matrix.Translation(loc) @ Euler(rot).to_matrix().to_4x4(); local = s.B * size; order = [grain, (grain + 1) % 3, (grain + 2) % 3]
        o = len(s.v) * 8; s.v.append(np.array([M4 @ Vector(p) for p in local])); s.f += [tuple(i + o for i in q) for q in s.F]
        s.g.append(local[:, order] + np.array([R.uniform(0, 90), R.uniform(0, 90), R.uniform(0, 90)])); t = R.uniform(.68, 1.12) if tint is None else tint; w = R.uniform(-.05, .05); s.t.append(np.tile([t * (1 + w), t, t * (1 - w)], (8, 1))); return s
    def at(s, x=0, y=0, z=0, rot=0, k=1): s.T = Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(rot), 4, 'Z') @ Matrix.Scale(k, 4); return s
    def done(s, name='planks'): return mesh(name, np.concatenate(s.v), s.f, s.m, attrs={'gr': np.concatenate(s.g), 'tint': np.concatenate(s.t)}, bevel=s.bevel) if s.v else None

def lathe(prof, m, loc=(0, 0, 0), seg=48, smooth=True, rot=(0, 0, 0), attrs=False, wob=None):
    a = np.linspace(0, 2 * pi, seg, endpoint=False); P = np.array([[(r * math.cos(t), r * math.sin(t), z) for r, z in prof] for t in a]); n = len(prof)
    if wob is not None: P = wob(P, a)
    f = [(i * n + j, ((i + 1) % seg) * n + j, ((i + 1) % seg) * n + j + 1, i * n + j + 1) for i in range(seg) for j in range(n - 1)]
    o = mesh('lathe', P.reshape(-1, 3), f, m, smooth, None if not attrs else attrs(P, a)); o.location = loc; o.rotation_euler = [math.radians(x) for x in rot]; return o
def cyl(loc, r, h, m, rot=(0, 0, 0), seg=32, r2=None, bevel=.01):
    b = min(bevel, r * .3, h * .3); r2 = r if r2 is None else r2
    return lathe([(1e-4, -h / 2), (r - b, -h / 2), (r, -h / 2 + b), (r2, h / 2 - b), (r2 - b, h / 2), (1e-4, h / 2)], m, loc, seg, False, rot) if seg < 14 else _sm(lathe([(1e-4, -h / 2), (r - b, -h / 2), (r, -h / 2 + b), (r2, h / 2 - b), (r2 - b, h / 2), (1e-4, h / 2)], m, loc, seg, True, rot))
def _sm(o, a=.7):
    bpy.ops.object.select_all(action='DESELECT'); bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=a); o.select_set(False); return o
def ball(loc, r, m, s=(1, 1, 1), seg=32):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc); o = bpy.context.object; o.scale = s; o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
def torus(loc, r, t, m, rot=(0, 0, 0), seg=48):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, major_segments=seg, minor_segments=12, location=loc, rotation=[math.radians(a) for a in rot]); o = bpy.context.object; o.data.materials.append(m); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
def box(loc, size, m, rot=(0, 0, 0), bevel=.01):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=[math.radians(a) for a in rot]); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments = min(bevel, min(size) * .4), 3
    return o
def tube(pts, r, m, res=6, cyclic=False):
    cu = bpy.data.curves.new('t', 'CURVE'); cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.resolution_u, cu.use_fill_caps = '3D', 1, res, 5, True; s = cu.splines.new('NURBS'); s.points.add(len(pts) - 1)
    rs = r if hasattr(r, '__len__') else [r] * len(pts)
    for p, q, w in zip(s.points, pts, rs): p.co, p.radius = (*q, 1), w
    s.use_endpoint_u, s.order_u, s.use_cyclic_u = not cyclic, 4, cyclic; o = bpy.data.objects.new('t', cu); cu.materials.append(m); bpy.context.collection.objects.link(o); return o
def rope(a, b, r=.018, sag=0., m=None, turns=26):
    """Burgulu halat: üç kol."""
    m = m or plain('#b08d57', .9, noise_=.3, scale=40); a, b = Vector(a), Vector(b); d = (b - a); u = d.normalized().orthogonal().normalized(); w = d.normalized().cross(u); n = turns * 5
    for k in range(3):
        pts = []
        for i in range(n + 1):
            t = i / n; q = 2 * pi * (t * turns / 2 + k / 3); pts.append(a + d * t + Vector((0, 0, -sag * 4 * t * (1 - t))) + (u * math.cos(q) + w * math.sin(q)) * r * .55)
        tube(pts, r * .62, m, 2)
def text(s, loc, size, m, rot=(90, 0, 0), d=.015, font=None, sx=1.):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.extrude = d; cu.align_x, cu.align_y = 'CENTER', 'CENTER'; cu.materials.append(m)
    if font: cu.font = bpy.data.fonts.load(font, check_existing=True)
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = [math.radians(a) for a in rot]; o.scale[0] = sx; return o

class Group:
    """İçindekileri birlikte taşır/döndürür."""
    def __init__(s, x=0, y=0, z=0, rot=0, k=1, rx=0, ry=0): s.a = (x, y, z, rot, k, rx, ry)
    def __enter__(s): s.old = set(bpy.data.objects); return s
    def __exit__(s, *_):
        x, y, z, rot, k, rx, ry = s.a; e = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(e); s.objs = [o for o in bpy.data.objects if o not in s.old and o is not e]
        for o in s.objs:
            if o.parent is None: o.parent = e
        e.location, e.rotation_euler, e.scale = (x, y, z), (math.radians(rx), math.radians(ry), math.radians(rot)), (k,) * 3; s.e = e

def fbm(P, s, oct_=5, seed=0.):
    """Hızlı değer gürültüsü (numpy); P: (...,2) ya da (...,3)."""
    P = np.asarray(P, float) * s + seed * 17.13; out = 0; amp = 1; tot = 0
    for o in range(oct_):
        i = np.floor(P).astype(np.int64); f = P - i; f = f * f * (3 - 2 * f); acc = 0
        for c in range(2 ** P.shape[-1]):
            w = 1; h = np.zeros(P.shape[:-1], np.int64) + o * 1013
            for k in range(P.shape[-1]): b = c >> k & 1; w = w * (f[..., k] if b else 1 - f[..., k]); h = h * 374761393 + (i[..., k] + b) * (668265263 + k * 1274126177)
            h = (h ^ (h >> 13)) * 1274126177 & 0x7fffffff; acc = acc + w * ((h ^ (h >> 16)) & 0xffff) / 65535
        out = out + acc * amp; tot += amp; amp *= .5; P = P * 2.03 + 7.7
    return out / tot
def gridmesh(X, Y, Z, m, smooth=True, attrs=None):
    U, V = X.shape; i = np.arange((U - 1) * V).reshape(U - 1, V)[:, :-1].ravel(); f = np.stack([i, i + V, i + V + 1, i + 1], 1)
    return mesh('grid', np.stack([X, Y, Z], -1).reshape(-1, 3), f, m, smooth, attrs)

# ---- eşyalar -----------------------------------------------------------
def stone(loc, r, m, sq=(1, 1, .7), seed=0, sub=4):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub, radius=1); o = bpy.context.object; v = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', v); v = v.reshape(-1, 3)
    d = 1 + .75 * (fbm(v, 1.1, 2, seed) - .5) + .35 * (np.abs(fbm(v, 2.4, 4, seed + 3) - .5) * 2 - .3); q = v * d[:, None]
    for k in range(7):  # kırık yüzler
        nrm = np.array([R.gauss(0, 1) for _ in 'xyz']); nrm /= np.linalg.norm(nrm); c = R.uniform(.62, .85); over = np.maximum(0, q @ nrm - c); q -= over[:, None] * nrm * .85
    q *= np.array(sq) * r; o.data.vertices.foreach_set('co', q.ravel()); o.location = loc; o.data.materials.append(m); o.rotation_euler[2] = R.uniform(0, 6); _sm(o, .6); return o

def barrel(x, y, z=0, r=.36, h=.98, paint=None, lying=0, rot=0):
    n = 16; m = wood('#4b2d18', '#a06a3c', paint, .47); seg = n * 6
    def wob(P, a):
        k = np.arange(seg) % 6; g = np.where((k == 0), .975, 1.); P[..., :2] *= g[:, None, None]; return P
    def at(P, a):
        i = np.arange(seg) // 6; rn = np.array([R.uniform(0, 50) for _ in range(n)])[i]; t = np.array([R.uniform(.7, 1.1) for _ in range(n)])[i]; th = (a[:, None] * r + rn[:, None]) * np.ones(P.shape[:2])
        return {'gr': np.stack([P[..., 2] + rn[:, None], th, 0 * th], -1).reshape(-1, 3), 'tint': np.repeat(t, P.shape[1])[:, None] * np.ones(3)}
    pr = [(r * (.84 + .16 * math.sin(pi * t)), h * t) for t in np.linspace(0, 1, 15)]; top = r * .84
    with Group(x, y, z + (r if lying else 0), rot, rx=90 if lying else 0) as g:
        o = lathe([(top * .9, .03)] + pr + [(top * .9, h), (top * .9, h - .04)], m, seg=seg, wob=wob, attrs=at)
        p = Planks(m, .004)
        for zz in (.035, h - .045):
            for i in range(6):
                w = top * 1.8 / 6; u = -top * .9 + w * (i + .5); L = 2 * math.sqrt(max(.01, (top * .92) ** 2 - u * u)); p.add((u, 0, zz), (w * .985, L, .03))
        p.done()
        for t in (.05, .23, .77, .95): rr = r * (.84 + .16 * math.sin(pi * t)); lathe([(rr * .99, -.028), (rr + .012, -.028), (rr + .012 , .028), (rr * .99, .028)], IRON(), (0, 0, h * t), 64, False)
    return g.objs
def crate(x, y, z=0, s=.95, rot=0, dark='#5b3c22', light='#b98a55', h=None):
    h = h or s; p = Planks(wood(dark, light), .006).at(x, y, z, rot); n = 5; t = .03
    for i in range(n):
        zz = h * (i + .5) / n; w = h / n * .95
        for d in (-1, 1): p.add((0, d * (s / 2 - t), zz), (s * .96, t, w)); p.add((d * (s / 2 - t), 0, zz), (t, s * .96, w))
        p.add((-s / 2 + s * (i + .5) / n, 0, h - t / 2), (s / n * .95, s * .97, t))
    for d in (-1, 1):
        for e in (-1, 1):
            p.add((e * (s / 2 - .05), d * (s / 2), h / 2), (.1, .035, h)); p.add((d * (s / 2), e * (s / 2 - .05), h / 2), (.035, .1, h))
        for zz in (.05, h - .05): p.add((0, d * (s / 2 + .004), zz), (s * .8, .035, .1)); p.add((d * (s / 2 + .004), 0, zz), (.035, s * .8, .1))
        L = math.hypot(s - .2, h - .2); p.add((0, d * (s / 2), h / 2), (L, .03, .09), (0, math.degrees(math.atan2(h - .2, s - .2)), 0)); p.add((d * (s / 2), 0, h / 2), (.03, L, .09), (math.degrees(math.atan2(h - .2, s - .2)), 0, 0))
    o = p.done(); q = plain('#2c2826', .5, .8)
    with Group(x, y, z, rot):
        for d in (-1, 1):
            for e in (-1, 1):
                for zz in (.05, h - .05): ball((e * (s / 2 - .05), d * (s / 2 + .02), zz), .013, q, seg=10)
    return o
def wheel(x, y, z, r=.6, rot=0, lean=0, m=None):
    m = m or wood('#4a2a17', '#96592f'); p = Planks(m, .006)
    with Group(x, y, z, rot, rx=lean) as g:
        n = 12
        for i in range(n):
            a = 2 * pi * i / n; p.add((math.cos(a) * r * .5, 0, math.sin(a) * r * .5), (r * .84, .05, .055), (0, -math.degrees(a), 0))
        for i in range(24):
            a = 2 * pi * (i + .5) / 24; p.add((math.cos(a) * r * .94, 0, math.sin(a) * r * .94), (.09, .075, 2 * pi * r * .94 / 24 * 1.02), (0, -math.degrees(a), 0))
        p.done(); torus((0, 0, 0), r, .022, IRON(), (90, 0, 0), 72); cyl((0, 0, 0), .1, .2, m, (90, 0, 0)) and None; cyl((0, -.1, 0), .055, .08, IRON(), (90, 0, 0))
    return g
def cactus(x, y, h=2.4, r=.2, arms=2, seed=1, rot=None, spines=True):
    rr = random.Random(seed); m = _m.get('cactus')
    if not m:
        m, n, l, p = _new('cactus'); g = _attr(n, 'gr', 'Vector'); s = n.new('ShaderNodeSeparateXYZ'); l.new(g, s.inputs[0]); c = _ramp(n, l, s.outputs['X'], [(0, lin('#2c4f28')), (.6, lin('#5d8a45')), (1, lin('#a6bd6c'))])
        f = _noise(n, l, n.new('ShaderNodeTexCoord').outputs['Object'], s=6, detail=6); l.new(_mix(n, l, c, _ramp(n, l, f, [(.3, .65), (.65, 1.1)]), .8, 'MULTIPLY'), p.inputs['Base Color']); p.inputs['Roughness'].default_value = .55; p.inputs['Subsurface Weight'].default_value = .08; _bump(n, l, p, f, .2, .02)
    sp = []
    def limb(pts, rad):
        """Oluklu gövde: eğri boyunca halkalar."""
        pts = [Vector(p) for p in pts]; n = 40; ribs = 13; seg = ribs * 6; line = []
        for i in range(n + 1):  # Catmull-Rom
            t = i / n * (len(pts) - 1); k = min(int(t), len(pts) - 2); u = t - k; a, b, c, d = pts[max(0, k - 1)], pts[k], pts[k + 1], pts[min(len(pts) - 1, k + 2)]
            line.append(.5 * ((2 * b) + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
        L = sum((q - p).length for p, q in zip(line, line[1:])); V, G = [], []; e = Vector((1, 0, 0)); s = 0
        for i, p in enumerate(line):
            if i: s += (p - line[i - 1]).length
            d = (line[min(n, i + 1)] - line[max(0, i - 1)]).normalized(); e = (e - d * e.dot(d)).normalized(); w = d.cross(e); left = L - s; k = rad * (min(1, math.sqrt(max(0, 1 - (max(0, rad * 1.3 - left) / (rad * 1.3)) ** 2))) if left < rad * 1.3 else 1) * (1 + .05 * math.sin(s * 5))
            for j in range(seg):
                a = 2 * pi * j / seg; q = .5 + .5 * math.cos(a * ribs); rn = k * (.84 + .16 * q); V.append(p + (e * math.cos(a) + w * math.sin(a)) * rn); G.append((q, s, 0))
                if spines and j % 6 == 0 and i % 2 == 0 and k > rad * .3:
                    o = (e * math.cos(a) + w * math.sin(a))
                    for _ in range(4): sp.append((V[-1], (o + Vector((rr.uniform(-.7, .7), rr.uniform(-.7, .7), rr.uniform(-.7, .7)))).normalized() * rr.uniform(.03, .065)))
        f = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n) for j in range(seg)]; mesh('cactus', V, f, m, True, {'gr': G})
    with Group(x, y, 0, rr.uniform(0, 360) if rot is None else rot) as g:
        limb([(0, 0, -.1), (0, 0, h * .5), (.02, 0, h)], r)
        for i in range(arms):
            s = -1 if i % 2 else 1; z = h * rr.uniform(.34, .55); up = h * rr.uniform(.22, .42); out = r * rr.uniform(2.1, 2.9); limb([(s * r * .5, 0, z), (s * out * .75, 0, z + .02), (s * out, 0, z + r * 1.3), (s * out, 0, z + up)], r * .66)
        if sp:
            V, F = [], []
            for a, d in sp:
                u = d.orthogonal().normalized() * .0022; o = len(V); V += [a - u, a + u, a + d]; F.append((o, o + 1, o + 2))
            mesh('spines', V, F, plain('#e9dcae', .5, noise_=0, bump=0))
    return g
def tuft(places, m, h=.35, n=26, spread=.12, seed=2):
    """Kuru ot kümeleri: (x, y, z, k)."""
    rr = random.Random(seed); V, F = [], []
    for x, y, z, k in places:
        for _ in range(n):
            a = rr.uniform(0, 2 * pi); r = spread * k * math.sqrt(rr.random()); bx, by = x + r * math.cos(a), y + r * math.sin(a); H = h * k * rr.uniform(.45, 1); lean = rr.uniform(.15, .75) * H; w = .006 * k * rr.uniform(.7, 1.6); ux, uy = -math.sin(a) * w, math.cos(a) * w; o = len(V)
            for t in (0, .4, .75, 1):
                q = (1 - t) + .05; px, py, pz = bx + math.cos(a) * lean * t * t, by + math.sin(a) * lean * t * t, z + H * t * (1 - .15 * t); V += [(px - ux * q, py - uy * q, pz), (px + ux * q, py + uy * q, pz)]
            F += [(o + i, o + i + 1, o + i + 3, o + i + 2) for i in (0, 2, 4)]
    return mesh('tuft', V, F, m, True)
def hay(x, y, z=0, size=(1.15, .6, .62), rot=0, n=5200, seed=3):
    """Saman balyası: düzgün kutu + binlerce saman çöpü."""
    rr = np.random.default_rng(seed); s = np.array(size); m = _m.get('hay')
    if not m:
        m, nn, l, p = _new('hay'); l.new(_mix(nn, l, lin('#d9ab4c'), _attr(nn, 'tint', 'Color'), 1., 'MULTIPLY'), p.inputs['Base Color']); p.inputs['Roughness'].default_value = .7
    with Group(x, y, z, rot) as g:
        box((0, 0, s[2] / 2), s * .97, plain('#a97a2c', .9, noise_=.5, scale=25, bump=.8), bevel=.05)
        ax = rr.integers(0, 3, n); sd = rr.choice([-1, 1], n); P = rr.uniform(-.5, .5, (n, 3)); P[np.arange(n), ax] = sd * .492; P = P * s; d = rr.normal(0, 1, (n, 3)); d[:, 0] *= 2.2; d[np.arange(n), ax] *= .22; d /= np.linalg.norm(d, axis=1)[:, None]
        L = rr.uniform(.03, .11, n)[:, None]; nr = np.zeros((n, 3)); nr[np.arange(n), ax] = sd; u = np.cross(d, nr); u /= np.linalg.norm(u, axis=1)[:, None] + 1e-6; w = rr.uniform(.002, .0042, n)[:, None]; P += nr * rr.uniform(0, .022, n)[:, None]
        V = np.stack([P - d * L - u * w, P - d * L + u * w, P + d * L + u * w, P + d * L - u * w], 1).reshape(-1, 3) + [0, 0, s[2] / 2]; F = np.arange(4 * n).reshape(n, 4); t = np.repeat(rr.uniform(.5, 1.25, n), 4)[:, None] * [1, .98, .9]; mesh('straw', V, F, m, attrs={'tint': t})
        for u in (-.27, .27): tw = plain('#8a4b2c', .8); e = s / 2 + .012; q = u * s[0]; tube([(q, -e[1], 0), (q, -e[1], s[2] * .5), (q, -e[1], s[2]), (q, 0, s[2] + .012), (q, e[1], s[2]), (q, e[1], 0)], .007, tw, 2)
    return g
def lantern(x, y, z, on=0., k=1.):
    i = IRON() if on < 1 else plain('#2b2523', .5, .8)
    with Group(x, y, z, 0, k) as g:
        lathe([(1e-3, 0), (.075, 0), (.08, .02), (.07, .05), (.045, .06)], i, seg=24); lathe([(.045, .27), (.07, .275), (.05, .31), (.03, .33), (1e-3, .335)], i, seg=24)
        gl = plain('#fff2d8', .05, noise_=0, bump=0, trans=.95); lathe([(.045, .06), (.066, .11), (.062, .2), (.042, .27)], gl, seg=24)
        ball((0, 0, .14), .02, plain('#ffb14a', .5, emit=on or .5, noise_=0, bump=0), (1, 1, 2.2), 12)
        for s in (-1, 1): tube([(s * .07, 0, .03), (s * .088, 0, .15), (s * .07, 0, .28)], .005, i, 2)
        tube([(-.07, 0, .28), (-.05, 0, .4), (0, 0, .43), (.05, 0, .4), (.07, 0, .28)], .004, i, 2)
    if on: L = bpy.data.objects.new('L', bpy.data.lights.new('L', 'POINT')); bpy.context.collection.objects.link(L); L.location = (x, y - .02, z + .16 * k); L.data.energy, L.data.color, L.data.shadow_soft_size = on * 6, (1, .55, .2), .05
    return g
def fence(x0, x1, y, h=1.05, rails=3, m=None, posts=2.0, rot=0, x=0, z=0):
    p = Planks(m or wood('#5a4432', '#b59a78'), .012, 2.).at(x, y, z, rot); n = max(1, round((x1 - x0) / posts))
    for i in range(n + 1): p.add((x0 + (x1 - x0) * i / n, 0, h * .54), (.14, .14, h * 1.12), (R.uniform(-2, 2), R.uniform(-2, 2), R.uniform(-5, 5)), 2)
    for j in range(rails):
        for i in range(n): a = (x1 - x0) / n; p.add((x0 + a * (i + .5), -.09, h * (.22 + .72 * j / max(1, rails - 1))), (a * 1.04, .045, .15), (0, R.uniform(-1.1, 1.1), 0))
    return p.done('fence')
def window(p, frame, x, y, z, w=.8, h=1.2, glow=0., curtain='#c9d3c4'):
    """Pencere; p: çerçeve tahtaları. Önü -Y."""
    gl = plain('#ffbf62', .3, emit=glow, noise_=.25, scale=3, bump=0) if glow else plain('#1b2530', .08, noise_=.1, bump=0, coat=1.)
    with Group(*frame):
        box((x, y + .03, z), (w, .02, h), gl, bevel=0)
        if not glow:
            c = plain(curtain, .9, noise_=.1)
            for s in (-1, 1):
                a = np.linspace(0, 1, 24); X = np.array([[x + s * (w * .5 - w * .36 * t * (1 - .45 * v * (1 - v) * 0)) for t in a] for v in np.linspace(0, 1, 8)]); Z = np.array([[z + h * (.5 - v) for t in a] for v in np.linspace(0, 1, 8)]); Y = np.array([[y + .012 - .008 * math.sin(t * 30) for t in a] for _ in range(8)]); gridmesh(X, Y, Z, c)
    for s in (-1, 1): p.add((x + s * w * .54, y, z), (.1, .09, h * 1.1)); p.add((x, y - .01, z + s * h * .54), (w * 1.25, .11, .1))
    p.add((x, y, z), (w, .05, .045)); p.add((x, y, z), (.045, .05, h))

def building(x, y, w, h, side, body='#b7502e', trim='#e9dcc0', sign='STORE', signc='#2f4a3f', porch=True, depth=6, font=None, glow=0., floors=2, roof='#4b3a30', top='step', chips=.44):
    """Kasaba binası. side=-1: soldaki sıra (önü +X), 1: sağdaki sıra (önü -X), 0: karşıda. Kendi ekseninde önü -Y."""
    rot = {-1: 90, 1: -90, 0: 0}[side]; F = (x, y, 0, rot); wb = Planks(wood('#4f3a2b', '#a58565', body, chips), .006).at(*F); wt = Planks(wood('#6b543e', '#b89c78', trim, chips - .03), .007).at(*F); wr = Planks(wood('#4a3729', '#8f7457'), .008, 2.).at(*F)
    n = round(h / .2)
    for i in range(n):  # ön cephe tahtaları: parça parça
        z = .25 + h * (i + .5) / n; cut = R.uniform(-.3, .3) * w; a, b = -w / 2, w / 2
        for q0, q1 in ((a, cut), (cut, b)): wb.add(((q0 + q1) / 2, 0, z), (q1 - q0 - .006, .035, h / n * 1.05), (-5, 0, 0))
        for s in (-1, 1): wb.add((s * w / 2, depth / 2, z), (.035, depth, h / n * 1.05), (0, 0, 0))
    for s in (-1, 1): wt.add((s * (w / 2 - .05), -.03, .25 + h / 2), (.16, .08, h))
    H = .25 + h
    if top == 'step':
        for i in range(4): wb.add((0, 0, H + .1 + i * .2), (w * (1 if i < 2 else .56), .05, .21))
        for s in (-1, 1): wt.add((s * w * .39, -.05, H + .43), (w * .24, .18, .07)); wt.add((s * w * .28, -.05, H + .62), (.09, .16, .42))
        wt.add((0, -.05, H + .85), (w * .62, .22, .09)); wt.add((0, -.07, H + .92), (w * .66, .28, .05))
    elif top == 'gable':
        for i in range(9): k = 1 - i / 9; wb.add((0, 0, H + .1 + i * .19), (w * k, .05, .2))
        L = math.hypot(w / 2, 1.75)
        for s in (-1, 1): wt.add((s * w / 4, -.06, H + .93), (L * 1.08, .2, .12), (0, s * math.degrees(math.atan2(1.75, w / 2)), 0))
    else:
        for i in range(4): wb.add((0, 0, H + .1 + i * .2), (w, .05, .21))
        wt.add((0, -.06, H + .84), (w * 1.05, .26, .1)); wt.add((0, -.04, H + .05), (w * 1.02, .14, .08))
        for i in range(int(w / .4)): wt.add((-w / 2 + .2 + i * w / int(w / .4), -.08, H + .72), (.08, .16, .16))
    box_ = Planks(wood('#3a2c22', '#6f5946'), .01).at(*F); box_.add((0, depth / 2 + .1, H + .15), (w, depth, .12)); box_.done()
    fz = .25 + min(h, 3.) - .12; pd = 1.7
    for i in range(int(w / .17)): wr.add((-w / 2 + .085 + i * .17, -pd / 2, .2), (.16, pd, .05), jig=2)
    for i in range(3): wr.add((0, -pd - .1 - .22 * i, .12 - .07 * i), (1.6, .26, .06))
    wr.add((0, -pd, .1), (w, .06, .2))
    if porch:
        nr = int(w / .2)
        for i in range(nr): wr.add((-w / 2 + .1 + i * w / nr, -pd / 2 - .05, fz + .12), (w / nr * .97, pd * 1.12, .035), (9, 0, 0), jig=2.2)
        k = max(2, round(w / 1.7))
        for i in range(k + 1):
            px = -w / 2 + .1 + (w - .2) * i / k; wt.add((px, -pd + .08, .22 + (fz - .22) / 2), (.11, .11, fz - .22), grain=2)
            for s in (-1, 1):
                if abs(px + s * .2) < w / 2: wt.add((px + s * .15, -pd + .08, fz - .2), (.38, .05, .06), (0, s * 45, 0))
            if i < k and abs(px + (w - .2) / k / 2) > .7:
                q = (w - .2) / k; wt.add((px + q / 2, -pd + .08, 1.12), (q, .07, .06))
                for j in range(1, 6): wt.add((px + q * j / 6, -pd + .08, .68), (.045, .045, .86), grain=2)
        wt.add((0, -pd + .08, fz), (w, .1, .14))
    dw = .62  # çift kanatlı kapı
    with Group(*F): box((0, .0, 1.38), (1.3, .03, 2.2), plain('#ffb35a', .4, emit=glow, noise_=.3, scale=2, bump=0) if glow else plain('#15100d', .9), bevel=0)
    for s in (-1, 1):
        wt.add((s * .72, -.03, 1.38), (.13, .1, 2.35)); q = Planks(wood('#4f2f1b', '#8f5a34', signc, .4), .006).at(*F)
        for i in range(5): q.add((s * .31, -.045, .75 + i * .28), (.56, .03, .2), (32, 0, 0))
        for e in (-1, 1): q.add((s * (.31 + e * .26), -.05, 1.35), (.08, .06, 1.6), grain=2)
        q.done()
    wt.add((0, -.03, 2.55), (1.6, .12, .14))
    if w > 3.4:
        for s in (-1, 1): window(wt, F, s * (w * .5 + .72) / 2, -.03, 1.55, min(1.05, w * .5 - 1.1), 1.3, glow)
    if floors > 1:
        k = 2 if w < 4 else 3
        for i in range(k): window(wt, F, (i - (k - 1) / 2) * w / k, -.03, fz + (H - fz) * .5 + .02, .72, min(1.25, (H - fz) * .6), glow * (R.random() > .4) if glow else 0)
    if sign:
        sz = H + .36 if top != 'gable' else fz + .1; sw = w * (.6 if top == 'step' else .8); sb = Planks(wood('#4a3322', '#8a6846', signc, .3), .01).at(*F)
        for i in range(3): sb.add((0, -.1, sz - .17 + i * .17), (sw, .045, .172))
        sb.done()
        with Group(*F):
            t = text(sign, (0, -.135, sz), .42, plain('#f4e3b6', .6, noise_=.2, scale=20), font=font, d=.008); bpy.context.view_layer.update(); t.scale = [min(1, sw * .88 / max(.01, t.dimensions.x))] * 2 + [1]
            for s in (-1, 1): wt.add((s * sw / 2, -.12, sz), (.07, .08, .62), grain=2)
            for s in (-1, 1): wt.add((0, -.12, sz + s * .29), (sw + .1, .08, .07))
    for p in (wb, wt, wr): p.done()

# ---- ışık ve kamera -----------------------------------------------------
def sky(elev, azim, strength=.35, dust=2.5, air=1.2, sun=1., view=None, gain=1.):
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; t = n.new('ShaderNodeTexSky')
    for k in ('MULTIPLE_SCATTERING', 'NISHITA'):
        try: t.sky_type = k; break
        except TypeError: pass
    t.sun_elevation, t.sun_rotation, t.sun_disc = math.radians(elev), math.radians(azim), False; t.air_density = air
    for a in ('dust_density', 'aerosol_density'):
        if hasattr(t, a): setattr(t, a, dust)
    l.new(t.outputs[0], n['Background'].inputs[0]); n['Background'].inputs[1].default_value = strength
    if view:  # ışığı gerçek gök verir, kamera elle seçilmiş renk geçişini görür
        sp = n.new('ShaderNodeSeparateXYZ'); l.new(n.new('ShaderNodeTexCoord').outputs['Generated'], sp.inputs[0]); c = _ramp(n, l, sp.outputs['Z'], [(p, lin(h)) for p, h in view]); b = n.new('ShaderNodeBackground'); l.new(c, b.inputs[0]); b.inputs[1].default_value = gain
        mx = n.new('ShaderNodeMixShader'); l.new(n.new('ShaderNodeLightPath').outputs['Is Camera Ray'], mx.inputs[0]); l.new(n['Background'].outputs[0], mx.inputs[1]); l.new(b.outputs[0], mx.inputs[2]); l.new(mx.outputs[0], n['World Output'].inputs[0])
    return w
def sun(elev, azim, e=4., col=(1, .8, .58), soft=.8):
    """azim: 0 = +Y (karşı), 90 = +X (sağ)."""
    o = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); bpy.context.collection.objects.link(o); a, b = math.radians(azim), math.radians(elev); d = Vector((math.sin(a) * math.cos(b), math.cos(a) * math.cos(b), math.sin(b)))
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); o.data.energy, o.data.color, o.data.angle = e, col, math.radians(soft); return o
CAM = dict(z=1.7, tx=.81, ty=.70)  # yarım açıların tanjantı; oyundaki kamera (view.ts) ile aynı olmalı
def camera(pitch=2.):
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(c); c.location = (0, 0, CAM['z']); c.rotation_euler = (math.radians(90 + pitch), 0, 0)
    c.data.sensor_fit, c.data.sensor_width, c.data.lens, c.data.clip_end = 'HORIZONTAL', 36, 18 / CAM['tx'], 3000; bpy.context.scene.camera = c; return c
