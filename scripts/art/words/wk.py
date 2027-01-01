"""Kelime resimleri için ortak Blender takımı (bpy 5.x, Cycles CPU).
Bütün resimler aynı ışığı, aynı kamera açısını ve aynı oyuncak insan modelini kullanır.
Hazır modeller (hepsi CC0): MODELS ortam değişkenindeki klasör, bkz. README.md."""
import bpy, math, os, sys, glob, random
import numpy as np
from mathutils import Vector, Matrix
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'match'))
_a, sys.argv = sys.argv, sys.argv[:1]
import kit
from kit import reset, mat, noise_mix, tube, look, area, sun, sky
sys.argv = _a
MODELS = os.environ.get('MODELS', '/tmp/m')
pi = math.pi
P = {}
for f in sorted(glob.glob(MODELS + '/**/*.gl[tb]*', recursive=True)):
    if f.endswith(('.gltf', '.glb')): P.setdefault(os.path.basename(f).rsplit('.', 1)[0], f)
_m = {}

def lin(h):
    h = h.lstrip('#'); v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)

def M(c, rough=.5, metal=0, glass=False, emit=0, coat=0):
    k = (c, rough, metal, glass, emit, coat)
    if k not in _m:
        col = lin(c)
        _m[k] = mat('m%d' % len(_m), col, rough, metal, coat, emit=col if emit else None, emit_strength=emit)
        if glass:
            b = _m[k].node_tree.nodes['Principled BSDF'].inputs
            b['Alpha'].default_value = glass if glass is not True else .32
    return _m[k]

def mm(c): return M(c) if isinstance(c, str) else c

def start(res=512, samples=26):
    _m.clear(); s = reset(res, res, samples); s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .08
    sky((.85, .93, 1), (.75, .72, .7), .8)
    sun((math.radians(36), math.radians(16), math.radians(18)), 2.9, .35, (1, .95, .87))
    return s

class G:
    """İçinde oluşturulan her şeyi tek parça yapar: with G(x, y, z, rot, s): ..."""
    def __init__(s, x=0, y=0, z=0, rot=0, s_=1, rx=0, ry=0, rz=None): s.t = (x, y, z); s.r = (math.radians(rx), math.radians(ry), math.radians(rot)); s.s = s_
    def __enter__(s): s.old = set(bpy.data.objects); return s
    def __exit__(s, *a):
        e = bpy.data.objects.new('g', None); bpy.context.collection.objects.link(e)
        for o in list(bpy.data.objects):
            if o not in s.old and o is not e and o.parent is None: o.parent = e
        e.location, e.rotation_euler = s.t, s.r; e.scale = (s.s,) * 3 if not isinstance(s.s, tuple) else s.s
        s.e = e

def R(*d): return tuple(math.radians(v) for v in d)
def box(loc, size, c, rot=(0, 0, 0), b=.03): return kit.box(loc, size, mm(c), R(*rot), min(b, min(size) * .45))
def cyl(loc, r, h, c, rot=(0, 0, 0), b=.02, r2=None, seg=40): return kit.cyl(loc, r, h, mm(c), R(*rot), min(b, h * .4), seg, r2)
def ball(loc, r, c, s=(1, 1, 1), rot=(0, 0, 0), seg=32): return kit.ball(loc, r, mm(c), s, R(*rot), seg)
def torus(loc, r, t, c, rot=(0, 0, 0)): return kit.torus(loc, r, t, mm(c), R(*rot))
def line(pts, r, c, res=5): return tube([Vector(p) for p in pts], r if isinstance(r, (list, tuple)) else [r] * len(pts), mm(c), res)
def poly(pts, r, c):
    """Köşeli çizgi."""
    for p, q in zip(pts, pts[1:]): line([p, tuple((a + b) / 2 for a, b in zip(p, q)), q], r, c, 3)

def prism(pts, d, c, axis='y', loc=(0, 0, 0), b=.02):
    """2B şekli kalınlaştırır. axis=y: şekil xz düzleminde."""
    n = len(pts); f = (lambda u, v, w: (u, w, v)) if axis == 'y' else (lambda u, v, w: (u, v, w)) if axis == 'z' else (lambda u, v, w: (w, u, v))
    v = [f(u, w, -d / 2) for u, w in pts] + [f(u, w, d / 2) for u, w in pts]
    fc = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)]
    me = bpy.data.meshes.new('p'); me.from_pydata(v, [], fc); me.materials.append(mm(c)); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); o.location = loc
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT')
    if b: m = o.modifiers.new('b', 'BEVEL'); m.width, m.segments, m.limit_method = b, 3, 'ANGLE'
    return o

def lathe(prof, c, loc=(0, 0, 0), seg=48, sm=True):
    """(r, z) profilini döndürür: bardak, tabak, şişe, kavanoz."""
    A = np.array([[(r * math.cos(a), r * math.sin(a), z) for r, z in prof] for a in np.linspace(0, 2 * pi, seg, endpoint=False)])
    o = kit.grid('l', A, mm(c), close_u=True, smooth=sm); o.location = loc
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
    try: bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=.8); o.select_set(False)
    except Exception: pass
    return o

def text(s, loc, size, c, rot=(90, 0, 0), d=.01, align='CENTER'):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.extrude = d; cu.align_x, cu.align_y = align, 'CENTER'; cu.materials.append(mm(c))
    o = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(o); o.location, o.rotation_euler = loc, R(*rot); return o

def put(name, x=0, y=0, z=0, rot=0, s=1, bevel=.012):
    with G(x, y, z, rot, s) as g:
        old = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=P[name])
        for o in set(bpy.data.objects) - old:
            if o.type == 'MESH' and bevel: b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments, b.limit_method = bevel, 2, 'ANGLE'
            if o.type == 'ARMATURE': o.data.pose_position = 'REST'
    return g.e

# ---- çekim -------------------------------------------------------------
def _verts():
    dg = bpy.context.evaluated_depsgraph_get(); out = []
    for o in bpy.context.scene.objects:
        if o.type not in ('MESH', 'CURVE', 'FONT') or o.is_shadow_catcher or o.hide_render: continue
        e = o.evaluated_get(dg); me = e.to_mesh()
        if me and len(me.vertices):
            a = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', a); a = a.reshape(-1, 3); W = np.array(o.matrix_world)
            out.append(a @ W[:3, :3].T + W[:3, 3])
        e.to_mesh_clear()
    return np.concatenate(out)

def shoot(path, view=(3.2, -10, 4.2), shadow=True, pad=1.07):
    """Kamerayı sahneye kendisi oturtur."""
    bpy.context.view_layer.update(); v = _verts(); c0 = (v.min(0) + v.max(0)) / 2; d = Vector(view).normalized()
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam)
    cam.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update(); Rm = np.array(cam.matrix_world)[:3, :3]
    q = (v - c0) @ Rm; lo, hi = q.min(0), q.max(0); mid = (lo + hi) / 2
    cam.location = Vector(c0 + Rm @ np.array([mid[0], mid[1], 0])) + d * 60
    cam.data.type, cam.data.ortho_scale, cam.data.clip_end = 'ORTHO', float(max(hi[0] - lo[0], hi[1] - lo[1]) * pad), 200
    bpy.context.scene.camera = cam
    if shadow: kit.catcher(float(v[:, 2].min()) - .001, 200)
    bpy.context.scene.render.filepath = path; bpy.ops.render.render(write_still=True)

ROOM, ITEM, FRONT, TOP = (9, -11, 7.2), (3.2, -10, 4.2), (1.2, -10, 2.2), (2, -7, 8)

# ---- insan -------------------------------------------------------------
SKIN = dict(a='#F6C9A0', b='#E9AE7E', c='#C98652', d='#8D5A36')
HAIR = dict(brown='#5B351C', black='#221A18', blond='#F0C24B', grey='#C9CBD0', red='#B4502A', white='#F1F1F1', light='#9A6437')

def _cap(r, c, front=.13, low=-.12, back=-.3, thick=.05, side=0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=32, radius=r); o = bpy.context.object; me = o.data
    import bmesh; b = bmesh.new(); b.from_mesh(me)
    def cut(v):
        x, y, z = v.co / r
        lim = front if y < -.35 else (low if y < .05 else back); 
        if -.35 <= y < .05: lim = front + (low - front) * (y + .35) / .4
        return z < lim - side * abs(x)
    bmesh.ops.delete(b, geom=[v for v in b.verts if cut(v)], context='VERTS'); b.to_mesh(me); b.free()
    s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness, s.offset = thick, 1
    v = o.modifiers.new('b', 'BEVEL'); v.width, v.segments, v.limit_method = .018, 3, 'ANGLE'
    return kit.done(o, mm(c))

def head(hair='short', hc='brown', skin='a', face='smile', glasses=False, beard=None, brow=None, shape=(1, .95, .96), girl=False, old=False, look_=0, eyes=None):
    """Merkezi (0,0,0), yarıçapı 0.5 olan baş; yüz -Y yönüne bakar."""
    sk, h = SKIN[skin], HAIR.get(hc, hc); sx, sy, sz = shape
    ball((0, 0, 0), .5, sk, shape, seg=48)
    for s in (-1, 1): ball((s * .49 * sx, .02, -.04), .1, sk, (.6, .9, 1.1))
    ey = -.43 * sy; ink = '#2A1C18'
    for s in (-1, 1):
        x = s * .175
        if face in ('sleep', 'laugh', 'yum'): line([(x - .07, ey - .02, .0), (x, ey - .045, .04 if face != 'sleep' else -.04), (x + .07, ey - .02, .0)], .016, ink)
        else:
            ball((x, ey - .005, .02), .062, ink, (.85, .5, 1.2)); ball((x + .018, ey - .035, .052), .018, '#FFFFFF')
            if eyes and face not in ('sleep', 'laugh', 'yum'): ball((x, ey - .0, .02), .088, '#FFFFFF', (.85, .5, 1.15)); ball((x, ey - .022, .02), .066, eyes, (.85, .5, 1.1)); ball((x, ey - .045, .02), .034, ink, (.85, .5, 1.1)); ball((x + .018, ey - .06, .045), .014, '#FFFFFF')
        tilt = {'angry': -.05, 'sad': .05, 'weak': .05}.get(face, 0)
        if not old or 1: up = .03 if girl else 0; line([(x - s * .07, ey - .012, .17 + tilt + up), (x, ey - .03, .19 + up), (x + s * .07, ey + .0, .165 - tilt * .3 + up)], .017 if not brow else brow, h if hc not in ('blond', 'white') else '#B98A2E' if hc == 'blond' else '#BBBBBB')
        if girl: 
            for k in (0, 1): line([(x + s * .045, ey - .02, .06 + k * -.02), (x + s * .068, ey - .035, .07 - k * .024), (x + s * .088, ey - .03, .078 - k * .03)], .008, ink, 3)
        if face not in ('sick',): ball((s * .27, -.385 * sy, -.12), .06, '#F29A86', (1, .35, .7), (0, 0, s * 28))
    ball((0, -.49 * sy, -.06), .045, sk, (1, .8, .8))
    ml = '#9C2F2A'; my = -.455 * sy
    if face in ('smile', 'weak'): line([(-.12, my + .01, -.17), (-.06, my - .005, -.21), (0, my - .008, -.222), (.06, my - .005, -.21), (.12, my + .01, -.17)], .016, ml)
    elif face in ('laugh', 'happy', 'teeth'):
        o = prism([(-.14, .05), (.14, .05), (.12, -.02), (.07, -.08), (0, -.1), (-.07, -.08), (-.12, -.02)], .05, '#7E1F22', loc=(0, my + .015, -.2), b=.01); box((0, my - .012, -.165), (.23, .03, .045 if face != 'teeth' else .1), '#FFFFFF', b=.008)
    elif face in ('open', 'shout', 'hungry'): ball((0, my + .02, -.22), .1 if face != 'open' else .06, '#7E1F22', (1, .4, 1.1)); 
    elif face == 'yum': line([(-.12, my + .01, -.17), (0, my - .008, -.215), (.12, my + .01, -.17)], .016, ml); ball((.07, my - .02, -.225), .05, '#EE6B6E', (1, .5, 1.1))
    elif face == 'sleep': ball((0, my + .02, -.2), .04, '#7E1F22', (1, .4, 1))
    else: line([(-.1, my + .01, -.225), (0, my - .005, -.19), (.1, my + .01, -.225)], .016, ml)
    if beard == 'moustache': 
        for s in (-1, 1): line([(0, my - .035, -.115), (s * .09, my - .03, -.13), (s * .19, my + .03, -.1)], [.045, .042, .012], h)
    if beard == 'beard': o = _cap(.5, h, -9, -9, -9); bpy.data.objects.remove(o); ball((0, -.1, -.24), .4, h, (1.02, .95, .75))
    if glasses:
        for s in (-1, 1): torus((s * .175, ey - .065, .02), .115, .016, '#2B3A55', (90, 0, 0)); line([(s * .28, ey - .06, .03), (s * .45, -.25, .04), (s * .5, 0, .03)], .013, '#2B3A55')
        line([(-.06, ey - .07, .03), (0, ey - .085, .045), (.06, ey - .07, .03)], .014, '#2B3A55')
    if hair == 'bald': 
        for s in (-1, 1): ball((s * .43, .12, .0), .16, h, (.55, 1.3, .9))
        return
    if hair in ('none', None): return
    with G(0, 0, 0, 0, (sx * 1.0, sy, sz * 1.0)):
        if hair in ('short', 'side'): _cap(.505, h, .42, -.05, -.45); line([(-.3, -.36, .27), (-.05, -.46, .3), (.2, -.42, .25), (.36, -.28, .17)], [.05, .1, .09, .03], h)
        elif hair == 'spiky':
            _cap(.505, h, .45, .0, -.4)
            for a in range(-3, 4): line([(a * .11, -.3, .36), (a * .13, -.4, .46), (a * .15, -.42, .6)], [.09, .07, .012], h)
            for a in range(-2, 3): line([(a * .15, -.02, .45), (a * .17, -.06, .58), (a * .19, -.08, .7)], [.12, .08, .012], h)
        elif hair == 'curly':
            random.seed(5)
            for i in range(120):
                u, t = random.random() * 2 * pi, random.random(); z = -.35 + 1.35 * t; r = math.sqrt(max(0, 1 - z * z)) if z < 1 else 0
                x, y = r * math.cos(u), r * math.sin(u)
                if y < -.3 and z < .45: continue
                if y < 0 and z < -.05: continue
                ball((x * .5, y * .5, z * .5), .125, h, seg=12)
        else:
            _cap(.505, h, .4, -.15, -.55); line([(-.38, -.27, .2), (-.2, -.4, .32), (.1, -.44, .31), (.36, -.3, .16)], [.03, .08, .09, .04], h)
            if hair in ('long', 'straight', 'wavy', 'longcurly'):
                n = 13
                for i in range(n):
                    a = pi * (-.06 + 1.12 * i / (n - 1)); x, y = math.cos(a) * .47, math.sin(a) * .42 + .03; w = .1 if hair == 'wavy' else 0; L = .62
                    pts = [(x, y, .12)] + [(x * (1.0 + .08 * k) + w * math.sin(k * 2.2 + (0 if hair == 'straight' else 0)), y * (1 + .05 * k), .12 - L * k / 5 * 1.25) for k in range(1, 6)]
                    line(pts, [.09, .1, .1, .1, .09, .045 if hair != 'straight' else .08], h)
            if hair == 'bob':
                for i in range(11):
                    a = pi * (-.08 + 1.16 * i / 10); x, y = math.cos(a) * .47, math.sin(a) * .43 + .03; line([(x, y, .1), (x * 1.06, y * 1.05, -.15), (x * .98, y, -.36)], [.09, .1, .06], h)
            if hair == 'pony': torus((0, .5, .2), .06, .035, '#E8416F', (80, 0, 0)); line([(0, .47, .2), (0, .72, .22), (0, .82, -.05), (0, .74, -.4)], [.07, .15, .15, .03], h)
            if hair == 'pigtails':
                for s in (-1, 1): ball((s * .5, .05, .05), .06, '#E8416F'); line([(s * .5, .06, .05), (s * .68, .08, .02), (s * .7, .06, -.2), (s * .66, .04, -.42)], [.05, .12, .12, .02], h)
            if hair == 'bun': ball((0, .2, .55), .19, h)

def person(x=0, y=0, z=0, rot=0, s=1, shirt='#E5484D', pants='#2F5DA8', shoes='#FFFFFF', skin='a', L=None, Rr=None, feet=None, sit=False, dress=None, skirt=None,
           sleeve=.55, lean=0, turn=0, tilt=0, nod=0, build=1, h=1, collar=None, tie=None, coat=None, apron=None, hat=None, belt=None, hands=None, lie=False, reach=.74, **hd):
    """Boy ~2.5 birim (h=1). L / Rr: sol ve sağ elin yeri (gövdeye göre; karakterin -Y önü, +X kendi solu değil ekran sağı).
    feet=((x,y,z),(x,y,z)). sit: oturur (kalça z=.62)."""
    sk = SKIN[skin]; leg = .72 * h; hip = .62 if sit else leg + .02; T = .74 * (.75 + .25 * h); bw = build
    with G(x, y, z, rot, s, rx=0) as g:
        if feet is None: feet = ((-.2, -.95, .06), (.2, -.95, .06)) if sit else ((-.19, 0, .06), (.19, 0, .06))
        for sd, f in zip((-1, 1), feet):
            a = Vector((sd * .17 * bw, 0, hip)); b = Vector(f) + Vector((0, 0, .08)); ln = leg * 1.02; m = (a + b) / 2; dd = (b - a).length
            k = math.sqrt(max(0, (ln / 2) ** 2 - (dd / 2) ** 2)); bend = Vector((0, -1, .35)).normalized() * k
            if sit: m = Vector((sd * .2, -.62, .62)); bend = Vector((0, 0, 0))
            line([a, (a + m + bend) / 2, m + bend, (b + m + bend) / 2, b], [.17 * bw, .165 * bw, .15, .14, .13], pants if not dress and not skirt else (sk if pants == '#2F5DA8' else pants))
            ball((f[0], f[1] - .08, f[2] + .05), .16, shoes, (.85, 1.4, .72))
        with G(0, 0, hip - .05, turn, 1, rx=lean):
            c = dress or shirt; cc = coat or c
            lathe([(0, 0), (.24 * bw, .0), (.33 * bw, .06), (.335 * bw, .25), (.3 * bw, .55 * T / .74), (.2, T - .03), (.12, T + .04), (0, T + .06)], cc)
            if dress or skirt: lathe([(.29 * bw, .3), (.36 * bw, .1), (.5 * bw, -.28), (.47 * bw, -.3), (.2, -.1)], dress or skirt)
            if coat: prism([(-.09, 0), (.09, 0), (.12, .7), (-.12, .7)], .05, c, loc=(0, -.3 * bw, .02)) if False else line([(0, -.335 * bw, .04), (0, -.34 * bw, .3), (0, -.25, T - .1)], [.05, .06, .05], c)
            if collar:
                for sd in (-1, 1): prism([(0, 0), (sd * .17, .05), (sd * .13, -.1)], .04, collar, loc=(0, -.2, T - .02), b=.008)
            if tie: prism([(-.04, 0), (.04, 0), (.06, -.3), (0, -.38), (-.06, -.3)], .03, tie, loc=(0, -.345 * bw + .02, T - .13), b=.008).rotation_euler = (math.radians(-9), 0, 0)
            if belt: torus((0, 0, .1), .335 * bw, .035, belt)
            if apron: lathe([(.345 * bw, .0), (.35 * bw, .25), (.315 * bw, .5)], apron, seg=48); 
            for sd, tgt in ((-1, L), (1, Rr)):
                sh = Vector((sd * .29 * bw, 0, T - .13)); t = Vector(tgt) if tgt else Vector((sd * .43 * bw, -.06, .02)); d = t - sh
                if d.length > reach: t = sh + d.normalized() * reach; d = t - sh
                kx = math.sqrt(max(0, (reach / 2) ** 2 - (d.length / 2) ** 2)); ax = d.normalized(); out = Vector((sd * .8, .35, -.75)); out = (out - ax * out.dot(ax)).normalized(); el = (sh + t) / 2 + out * kx
                pts = [sh + (0, 0, 0)[0] * Vector((0, 0, 0)), (sh + el) / 2, el, (el + t) / 2, t]
                line(pts, [.125, .12, .105, .095, .085], sk if sleeve < 1 else cc)
                if sleeve < 1: line([sh, (sh + el) / 2, sh + (el - sh) * min(1, sleeve * 1.6)], [.15, .145, .14], cc)
                ball(sh, .15, cc); ball(t, .115, hands or sk)
            with G(0, 0, T + .42, 0, 1, rx=nod, ry=tilt) as hh:
                head(skin=skin, **hd)
                if hat: hat()
    if lie: g.e.rotation_euler = (math.radians(-90), 0, math.radians(rot))
    return g.e

KID = dict(h=.78)
def boy(**k): return person(**{**dict(h=.78, hair='short', shirt='#E5484D', pants='#2F5DA8'), **k})
def girl(**k): return person(**{**dict(h=.78, hair='pigtails', girl=True, shirt='#F7B32B', skirt='#7A4FC9', shoes='#E8416F'), **k})
def man(**k): return person(**{**dict(h=1.25, hair='short', shirt='#3C8D5A', pants='#3A3F58', shoes='#4A2C1A', build=1.1), **k})
def woman(**k): return person(**{**dict(h=1.2, hair='long', girl=True, dress='#D9486E', shoes='#8E2445'), **k})

def arrow(x, y, z, c='#FF3B30', s=1, rot=0, ry=0):
    """Ucu verilen noktada, aşağı bakan ok."""
    with G(x, y, z, rot, s, ry=ry): prism([(0, 0), (.24, .3), (.1, .3), (.1, .72), (-.1, .72), (-.1, .3), (-.24, .3)], .14, M(c, .35), b=.03)

# ---- oda ---------------------------------------------------------------
def room(w=6, d=5, h=3.6, wall='#BFE0F5', floor='#C98F55', planks=True, tiles=None, base=True, left=True):
    t = .18; W, F = M(wall, .8), M(floor, .55)
    box((-t / 2 if left else 0, d / 2 + t / 2, h / 2 - t / 2), (w + (t if left else 0), t, h + t), W)
    if left: box((-w / 2 - t / 2, 0, h / 2 - t / 2), (t, d, h + t), W)
    box((0, 0, -t / 2), (w, d, t), F)
    if tiles:
        nx, ny = round(w), round(d)
        for i in range(nx):
            for j in range(ny): box((-w / 2 + (i + .5) * w / nx, -d / 2 + (j + .5) * d / ny, .01), (w / nx - .03, d / ny - .03, .04), M(tiles[(i + j) % 2], .3), b=.012)
    elif planks:
        r = random.Random(1); n = int(d / .5); L = lin(floor)
        for i in range(n): c = r.uniform(.88, 1.12); box((0, -d / 2 + (i + .5) * d / n, .01), (w - .02, d / n - .015, .04), mat('p', tuple(min(1, v * c) for v in L), .5), b=.01)
    if base:
        box((0, d / 2 - .03, .1), (w, .06, .2), '#F5F4F0', b=.015)
        if left: box((-w / 2 + .03, 0, .1), (.06, d, .2), '#F5F4F0', b=.015)

def window(x, y, z, w=1.4, h=1.2, side=False):
    def bx(u, v, a, b, t, m): box((x + (0 if side else u), y + (u if side else 0), z + v), ((t, a, b) if side else (a, t, b)), m, b=.012)
    bx(0, 0, w, h, .06, M('#A9DCF8', .1, emit=.5))
    for u in (-w / 2, 0, w / 2): bx(u, 0, .1, h + .1, .14, '#FBFBF8')
    for v in (-h / 2, 0, h / 2): bx(0, v, w + .13, .11, .17, '#FBFBF8')

def door(x, y, w=1.1, h=2.3, c='#B8703A', side=False):
    with G(x, y, 0, 90 if side else 0): box((0, 0, h / 2), (w + .2, .1, h + .1), '#FBFBF8'); box((0, -.04, h / 2 - .02), (w, .1, h - .04), c); ball((w * .38, -.14, h * .48), .06, M('#E9C35A', .25, .8))

BOOKS = ['#E0433F', '#2F6FC4', '#F5B02E', '#3C9A5F', '#8B55B8', '#F4DDB0', '#2AA6A6', '#EE7FA0']
def bookcase(x, y, w=2.3, h=3.5, rows=5, rot=0, depth=.55, z=0, seed=4, fill=1, wood='#A5673A'):
    r = random.Random(seed); wd, back = M(wood, .45), M('#7D4A28', .6)
    with G(x, y, z, rot):
        for sx in (-1, 1): box((sx * (w / 2 - .05), 0, h / 2), (.1, depth + .02, h + .02), wd, b=.015)
        box((0, depth / 2 - .03, h / 2), (w - .12, .05, h - .02), back, b=.01); rh = (h - .1) / rows
        for k in range(rows + 1): box((0, 0, .05 + k * rh), (w - .12, depth, .08), wd, b=.015)
        for k in range(rows):
            u = -w / 2 + .13
            while u < w / 2 - .25:
                t = r.uniform(.1, .17); bh = rh * r.uniform(.66, .84)
                if r.random() < fill: box((u + t / 2, -.03, .09 + k * rh + bh / 2), (t - .008, depth * .72, bh), r.choice(BOOKS), b=.012)
                u += t + (r.uniform(.15, .3) if r.random() < .05 else 0)

def book(x, y, z, rot=0, c='#E0433F', s=1, open_=False, rx=0):
    with G(x, y, z, rot, s, rx=rx):
        if open_:
            for k in (-1, 1): box((k * .27, 0, .02), (.56, .74, .03), c, (0, k * -5, 0), .01); box((k * .26, 0, .06), (.5, .68, .06), '#FBF8EC', (0, k * -5, 0), .02); [box((k * .26, .2 - i * .13, .1 - .0), (.36, .025, .008), '#A9B4C4', (0, k * -5, 0), .001) for i in range(4)]
        else: box((0, 0, .02), (.56, .76, .03), c, b=.01); box((.015, 0, .08), (.51, .7, .1), '#FBF8EC', b=.01); box((0, 0, .145), (.56, .76, .03), c, b=.01); box((-.27, 0, .08), (.03, .76, .15), c, b=.012)

def tree(x=0, y=0, s=1, c='#4FA845', z=0):
    with G(x, y, z, 0, s):
        line([(0, 0, -.02), (.02, 0, .6), (0, 0, 1.3)], [.17, .12, .1], '#8A5A35')
        for p, r in (((0, 0, 1.8), .72), ((-.45, -.05, 1.45), .5), ((.45, .05, 1.5), .52), ((.1, -.3, 1.5), .5), ((0, .1, 2.25), .48)): ball(p, r, M(c, .8))

def grass(w, d, z=0, c='#7CC257', h=.25, seed=1, tufts=40):
    box((0, 0, z - h / 2), (w, d, h), M(c, .9), b=.08); r = random.Random(seed)
    for i in range(tufts):
        x, y = r.uniform(-w / 2 + .15, w / 2 - .15), r.uniform(-d / 2 + .15, d / 2 - .15)
        for k in (-1, 0, 1): line([(x + k * .03, y, z - .02), (x + k * .05, y, z + .07), (x + k * .09, y, z + .15)], [.022, .018, .004], '#5DA83F', 2)

def cloud(x, y, z, s=1, c='#FFFFFF'):
    with G(x, y, z, 0, s): [ball(p, r, M(c, .9)) for p, r in (((0, 0, 0), .4), ((-.42, 0, -.08), .3), ((.42, 0, -.06), .32), ((.15, 0, .2), .32))]

def sunny(x, y, z, r=.4):
    ball((x, y, z), r, M('#FFC928', .5, emit=.6))
    for a in range(10): t = a * pi / 5; line([(x + math.cos(t) * r * k, y, z + math.sin(t) * r * k) for k in (1.25, 1.45, 1.65)], [.06 * r / .4, .05 * r / .4, .015], M('#FFC928', .5, emit=.6), 3)

# ---- çalıştırma --------------------------------------------------------
W = {}
def pic(*names, view=ITEM, shadow=True, pad=1.07):
    def d(f):
        W[names[0] if names else f.__name__] = (f, view, shadow, pad); return f
    return d

def main():
    out = sys.argv[1]; fast = 'fast' in sys.argv; only = [a[5:].split(',') for a in sys.argv if a.startswith('only=')]; only = only[0] if only else None; os.makedirs(out, exist_ok=True)
    for n, (f, v, sh, pad) in list(W.items()):
        if only and n not in only: continue
        p = os.path.join(out, n + '.png')
        if not only and os.path.exists(p): continue
        random.seed(3); start(200 if fast else 440, 10 if fast else 22)
        try: f(); shoot(p, v, sh, pad); print('OK', n, flush=True)
        except Exception as e: import traceback; print('HATA', n, e, traceback.extract_tb(e.__traceback__)[-2:], flush=True)
