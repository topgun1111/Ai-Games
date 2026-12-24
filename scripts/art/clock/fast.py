"""Ortak takımın yavaş bpy.ops çağrılarının yerine doğrudan ağ kuran sürümleri (aynı görünüm, çok daha hızlı)."""
import bpy, bmesh, math
import numpy as np
import wk, kit
pi = math.pi
def _obj(name, bm, m, loc=(0, 0, 0), rot=(0, 0, 0), angle=None):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); me.materials.append(m)
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if angle: me.set_sharp_from_angle(angle=angle)
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.location, o.rotation_euler = loc, rot; return o
def _bev(o, w, seg=3, ang=None):
    if w <= 0: return
    b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments = w, seg
    if ang: b.limit_method, b.angle_limit = 'ANGLE', ang
def box(loc, size, m, rot=(0, 0, 0), bevel=.04):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=size, verts=bm.verts); o = _obj('b', bm, m, loc, rot); _bev(o, bevel, 3); 
    o.modifiers and setattr(o.modifiers[0], 'harden_normals', False); return o
def cyl(loc, r, h, m, rot=(0, 0, 0), bevel=.02, seg=48, r2=None):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r if r2 is None else r2, depth=h); o = _obj('c', bm, m, loc, rot, .7); _bev(o, bevel, 3, .6); return o
def ball(loc, r, m, scale=(1, 1, 1), rot=(0, 0, 0), seg=48):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=r); o = _obj('s', bm, m, loc, rot); o.scale = scale; return o
def torus(loc, r, t, m, rot=(0, 0, 0)):
    A = np.array([[((r + t * math.cos(b)) * math.cos(a), (r + t * math.cos(b)) * math.sin(a), t * math.sin(b)) for b in np.linspace(0, 2 * pi, 17)] for a in np.linspace(0, 2 * pi, 72, endpoint=False)])
    o = kit.grid('t', A, m, close_u=True); o.location, o.rotation_euler = loc, rot; return o
def prism(pts, d, c, axis='y', loc=(0, 0, 0), b=.02):
    n = len(pts); f = (lambda u, v, w: (u, w, v)) if axis == 'y' else (lambda u, v, w: (u, v, w)) if axis == 'z' else (lambda u, v, w: (w, u, v))
    bm = bmesh.new(); vs = [bm.verts.new(f(u, w, k * d / 2)) for k in (-1, 1) for u, w in pts]
    bm.faces.new(vs[:n]); bm.faces.new(vs[:n - 1:-1]); [bm.faces.new((vs[i], vs[i + n], vs[(i + 1) % n + n], vs[(i + 1) % n])) for i in range(n)]
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = _obj('p', bm, wk.mm(c), loc); o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons)); _bev(o, b, 3, .5); return o
def lathe(prof, c, loc=(0, 0, 0), seg=48, sm=True):
    bm = bmesh.new(); R = [[bm.verts.new((r * math.cos(a), r * math.sin(a), z)) for a in np.linspace(0, 2 * pi, seg, endpoint=False)] if r > 1e-6 else [bm.verts.new((0, 0, z))] for r, z in prof]
    for p, q in zip(R, R[1:]):
        for i in range(seg):
            j = (i + 1) % seg; f = [p[i % len(p)], p[j % len(p)], q[j % len(q)], q[i % len(q)]]; f = list(dict.fromkeys(f))
            if len(f) > 2: bm.faces.new(f)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = _obj('l', bm, wk.mm(c), loc, angle=.8 if sm else None)
    if not sm: o.data.polygons.foreach_set('use_smooth', [False] * len(o.data.polygons))
    return o
kit.box, kit.cyl, kit.ball, kit.torus = box, cyl, ball, torus
wk.prism, wk.lathe = prism, lathe
