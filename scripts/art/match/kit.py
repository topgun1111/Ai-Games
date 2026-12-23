"""Ortak Blender yardımcıları (bpy 5.x, Cycles CPU). Çalıştırma: python <dosya>.py CIKTI_KLASORU [hızlı]"""
import bpy, math, sys, os
import numpy as np
from mathutils import Vector

OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/r'
FAST = 'fast' in sys.argv
ONLY = [a[5:] for a in sys.argv if a.startswith('only=')]
os.makedirs(OUT, exist_ok=True)


def reset(w, h, samples=96, transparent=True, exposure=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    c = s.cycles
    c.device = 'CPU'
    c.samples = 16 if FAST else samples
    c.use_adaptive_sampling = True
    c.adaptive_threshold = .05
    c.use_denoising = True
    c.denoiser = 'OPENIMAGEDENOISE'
    c.max_bounces = 5
    c.transparent_max_bounces = 12
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 4
    s.render.film_transparent = transparent
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = 50 if FAST else 100
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.color_mode = 'RGBA'
    s.render.use_persistent_data = True
    s.view_settings.view_transform = 'Khronos PBR Neutral'
    s.view_settings.exposure = exposure
    return s


def mat(name, color, rough=.45, metal=0, coat=0, sss=0, sss_color=None, emit=None, emit_strength=0, sheen=0, film=0, trans=0, ior=1.45, spec=.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    I = b.inputs
    I['Base Color'].default_value = (*color, 1)
    I['Roughness'].default_value = rough
    I['Metallic'].default_value = metal
    I['Coat Weight'].default_value = coat
    I['Coat Roughness'].default_value = .12
    I['Specular IOR Level'].default_value = spec
    I['IOR'].default_value = ior
    if sss:
        I['Subsurface Weight'].default_value = sss
        I['Subsurface Radius'].default_value = sss_color or (.4, .15, .1)
        I['Subsurface Scale'].default_value = .25
    if emit:
        I['Emission Color'].default_value = (*emit, 1)
        I['Emission Strength'].default_value = emit_strength
    I['Sheen Weight'].default_value = sheen
    I['Transmission Weight'].default_value = trans
    if film:
        I['Thin Film Thickness'].default_value = film
        I['Thin Film IOR'].default_value = 1.7
    return m


def nodes(m):
    t = m.node_tree
    return t.nodes, t.links, t.nodes['Principled BSDF']


def noise_mix(m, a, b, scale=4, detail=6, lo=.35, hi=.65, bump=0, bump_scale=30, coord='Object', rough=None):
    """Taban rengini iki renk arasında gürültüyle karıştırır, istenirse yüzeye ince pürüz ekler."""
    n, l, p = nodes(m)
    tc = n.new('ShaderNodeTexCoord')
    t = n.new('ShaderNodeTexNoise')
    t.inputs['Scale'].default_value, t.inputs['Detail'].default_value = scale, detail
    l.new(tc.outputs[coord], t.inputs['Vector'])
    r = n.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = lo, hi
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*a, 1), (*b, 1)
    l.new(t.outputs['Fac'], r.inputs['Fac'])
    l.new(r.outputs['Color'], p.inputs['Base Color'])
    if bump:
        t2 = n.new('ShaderNodeTexNoise')
        t2.inputs['Scale'].default_value, t2.inputs['Detail'].default_value = bump_scale, 8
        l.new(tc.outputs[coord], t2.inputs['Vector'])
        bp = n.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = .05
        l.new(t2.outputs['Fac'], bp.inputs['Height'])
        l.new(bp.outputs['Normal'], p.inputs['Normal'])
    return m


def vcol(m, attr='Col', coat=True):
    n, l, p = nodes(m)
    a = n.new('ShaderNodeVertexColor')
    a.layer_name = attr
    l.new(a.outputs['Color'], p.inputs['Base Color'])
    return m


def grid(name, P, m, colors=None, close_u=False, smooth=True):
    """P: (U,V,3) noktalarından yüzey."""
    U, V, _ = P.shape
    f = []
    for i in range(U if close_u else U - 1):
        for j in range(V - 1):
            a, b = i * V + j, ((i + 1) % U) * V + j
            f.append((a, b, b + 1, a + 1))
    me = bpy.data.meshes.new(name)
    me.from_pydata(P.reshape(-1, 3).tolist(), [], f)
    if colors is not None:
        c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        c.data.foreach_set('color', np.concatenate([colors.reshape(-1, 3), np.ones((U * V, 1))], 1).astype('f4').ravel())
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(f))
    me.materials.append(m)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def done(o, m=None, smooth=True, sub=0):
    if m:
        o.data.materials.clear()
        o.data.materials.append(m)
    if smooth and o.type == 'MESH':
        o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    if sub:
        s = o.modifiers.new('sub', 'SUBSURF')
        s.levels = s.render_levels = sub
    return o


def ball(loc, r, m, scale=(1, 1, 1), rot=(0, 0, 0), seg=48):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=seg, ring_count=seg // 2, radius=r, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = scale
    return done(o, m)


def cyl(loc, r, h, m, rot=(0, 0, 0), bevel=.02, seg=48, r2=None):
    if r2 is None:
        bpy.ops.mesh.primitive_cylinder_add(vertices=seg, radius=r, depth=h, location=loc, rotation=rot)
    else:
        bpy.ops.mesh.primitive_cone_add(vertices=seg, radius1=r, radius2=r2, depth=h, location=loc, rotation=rot)
    o = bpy.context.object
    if bevel:
        b = o.modifiers.new('b', 'BEVEL')
        b.width, b.segments, b.limit_method, b.angle_limit = bevel, 4, 'ANGLE', .6
    done(o, m)
    try:
        bpy.ops.object.shade_smooth_by_angle(angle=.7)
    except Exception:
        pass
    return o


def box(loc, size, m, rot=(0, 0, 0), bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    b = o.modifiers.new('b', 'BEVEL')
    b.width, b.segments = bevel, 4
    return done(o, m)


def torus(loc, r, t, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=t, major_segments=72, minor_segments=20, location=loc, rotation=rot)
    return done(bpy.context.object, m)


def tube(points, radii, m, res=10, cyclic=False):
    """Kalınlığı değişen yumuşak boru (kol, yosun, halat)."""
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions, cu.bevel_depth, cu.bevel_resolution, cu.resolution_u, cu.use_fill_caps = '3D', 1, res, 6, True
    s = cu.splines.new('NURBS')
    s.points.add(len(points) - 1)
    for p, q, r in zip(s.points, points, radii):
        p.co, p.radius = (*q, 1), r
    s.use_endpoint_u, s.order_u, s.use_cyclic_u = not cyclic, 4, cyclic
    o = bpy.data.objects.new('tube', cu)
    o.data.materials.append(m)
    bpy.context.collection.objects.link(o)
    return o


def look(o, target):
    o.rotation_euler = (Vector(target) - o.location).to_track_quat('-Z', 'Y').to_euler()


def camera(loc, target, ortho=None, lens=50):
    c = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    bpy.context.collection.objects.link(c)
    c.location = loc
    look(c, target)
    if ortho:
        c.data.type, c.data.ortho_scale = 'ORTHO', ortho
    else:
        c.data.lens = lens
    bpy.context.scene.camera = c
    return c


def area(loc, target, power, size, color=(1, 1, 1)):
    d = bpy.data.lights.new('a', 'AREA')
    d.energy, d.size, d.color = power, size, color
    o = bpy.data.objects.new('a', d)
    bpy.context.collection.objects.link(o)
    o.location = loc
    look(o, target)
    return o


def sun(rot, power, angle=.05, color=(1, 1, 1)):
    d = bpy.data.lights.new('s', 'SUN')
    d.energy, d.angle, d.color = power, angle, color
    o = bpy.data.objects.new('s', d)
    bpy.context.collection.objects.link(o)
    o.rotation_euler = rot
    return o


def sky(top=(.35, .8, 1), bottom=(.02, .12, .2), strength=1.0):
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    tc, sep, r = n.new('ShaderNodeTexCoord'), n.new('ShaderNodeSeparateXYZ'), n.new('ShaderNodeValToRGB')
    l.new(tc.outputs['Generated'], sep.inputs[0])
    m = n.new('ShaderNodeMath')
    m.operation = 'MULTIPLY_ADD'
    m.inputs[1].default_value = m.inputs[2].default_value = .5
    l.new(sep.outputs['Z'], m.inputs[0])
    l.new(m.outputs[0], r.inputs['Fac'])
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*bottom, 1), (*top, 1)
    r.color_ramp.elements[0].position = .3
    l.new(r.outputs['Color'], n['Background'].inputs['Color'])
    n['Background'].inputs['Strength'].default_value = strength


def catcher(z=0, size=30):
    bpy.ops.mesh.primitive_plane_add(size=size, location=(0, 0, z))
    o = bpy.context.object
    o.is_shadow_catcher = True
    return o


def key_lights():
    """Oyundaki bütün parçalar aynı ışığı alır: sol üstten güneş, sağdan camgöbeği yansıma."""
    sky((.55, .9, 1), (.03, .2, .3), .75)
    sun((math.radians(38), math.radians(-24), 0), 2.7, .12, (1, .94, .82))
    area((5, 2.5, 3), (0, 0, .4), 260, 3, (.35, .9, 1))
    area((-4, -5, 4), (0, 0, .5), 110, 4, (1, .93, .85))


def render(name):
    bpy.context.scene.render.filepath = os.path.join(OUT, name)
    bpy.ops.render.render(write_still=True)
