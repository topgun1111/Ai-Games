"""Binaları oyuna hazırlar: tek parça geometri + ışığı üzerine işlenmiş tek resim. python bake.py KLASÖR [ad,ad] [boy] [örnek]
Işık hep binanın önünden ve yukarıdan gelir; bina şehirde hangi yöne bakarsa baksın ön yüzü aydınlık kalır.
.bin: 'TX1\\0', u32 köşe, u32 üçgen, f32×6 (en küçük, boy), i16×3 konum, u16×2 uv (köşe başına 10 bayt), sonra u16/u32 sıra. Babylon ekseni: x, z yukarı → y."""
import sys
ARGS = sys.argv[1:]; sys.argv = sys.argv[:1]
from places import *
from street import PROPS, lot
SMALL = {'taxi': 1024, 'driver': 512, 'wheel': 128, 'lamp': 128, 'hedge': 128, 'barrier': 256, 'corner': 64, 'tree-1': 128, 'tree-2': 128, 'tree-3': 128}   # ötekilerin boyu: evler ve yolcular 512
import struct, io, time
from PIL import Image, ImageFilter
OUT = ARGS[0]; NAMES = ARGS[1].split(',') if len(ARGS) > 1 and ARGS[1] else list(PROPS) + list(PLACES); BIG = int(ARGS[2]) if len(ARGS) > 2 else 1024; SPP = int(ARGS[3]) if len(ARGS) > 3 else 48
os.makedirs(OUT, exist_ok=True)

def join():
    obs = [o for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVE', 'FONT')]
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.hide_set(False); o.select_set(True)
    bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM')
    bpy.context.view_layer.objects.active = obs[0]; bpy.ops.object.convert(target='MESH')
    obs = [o for o in bpy.context.selected_objects if o.type == 'MESH' and len(o.data.polygons)]; bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in obs]
    bpy.context.view_layer.objects.active = obs[0]
    # Boyalar kendi yerel konumunu kullanır; birleşince de bozulmasın diye önce konumları köşelere işle.
    for o in obs:
        a = o.data.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); c = np.empty(len(o.data.vertices) * 3, 'f'); o.data.vertices.foreach_get('co', c); a.data.foreach_set('vector', c)
    seen = set()
    for o in obs:
        for m in o.data.materials:
            if not m or m.name in seen or not m.node_tree: continue
            seen.add(m.name); nt = m.node_tree
            for n in [n for n in nt.nodes if n.type == 'TEX_COORD']:
                for k in ('Object', 'Generated'):
                    for l in list(n.outputs[k].links): at = nt.nodes.new('ShaderNodeAttribute'); at.attribute_name = 'rest'; nt.links.new(at.outputs['Vector'], l.to_socket)
    bpy.ops.object.join(); o = bpy.context.object; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); return o

def shell(o):
    """Hiçbir yerden görünmeyen yüzleri siler: yüzün üstündeki noktalardan sokağa ve göğe ışın atılır, hiçbiri çıkamazsa yüz gizlidir."""
    import bmesh
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table(); tree = BVHTree.FromBMesh(bm); r = random.Random(1); gone = []; lay = bm.faces.layers.float.new('vis')
    dirs = [Vector((math.cos(a) * math.cos(e), math.sin(a) * math.cos(e), math.sin(e))) for e in (-.06, .08, .3, .7, 1.2) for a in np.linspace(0, 2 * pi, 20, endpoint=False) + e]
    for f in bm.faces:
        n = f.normal
        if n.length < .5: gone.append(f); continue
        good = [d for d in dirs if d.dot(n) > .04]; vs = [v.co for v in f.verts]; c = f.calc_center_median(); pts = [c] + [c.lerp(v, .9) for v in vs[:8]]
        for _ in range(min(60, int(f.calc_area() * 12))): w = [r.random() for _ in vs]; t = sum(w); pts.append(sum((v * (k / t) for v, k in zip(vs, w)), Vector()))
        big = len(pts) > 14; hit = 0
        for q in pts:
            q = q + n * .004
            if q.z < .02: continue
            if any(tree.ray_cast(q, d)[0] is None for d in good):
                hit += 1
                if not big: break
        if not hit: gone.append(f)
        f[lay] = hit / len(pts) if big else 1.0
    a = len(bm.faces); bmesh.ops.delete(bm, geom=gone, context='FACES'); bm.to_mesh(o.data); bm.free(); o.data.update(); print('SHELL', a, a - len(gone), flush=True)

def unwrap(o):
    while o.data.uv_layers: o.data.uv_layers.remove(o.data.uv_layers[0])
    uv = o.data.uv_layers.new(name='bake'); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0, area_weight=0)
    bpy.ops.object.mode_set(mode='OBJECT'); me = o.data; uv = me.uv_layers['bake']; n = len(me.loops); u = np.empty(n * 2, 'f'); uv.data.foreach_get('uv', u); u = u.reshape(-1, 2)
    # Görünmeyen yüzlere (arka, çatı düzü) az, ön yüze çok yer ver.
    np_ = len(me.polygons); nor = np.empty(np_ * 3, 'f'); me.polygons.foreach_get('normal', nor); nor = nor.reshape(-1, 3); tot = np.empty(np_, 'i'); me.polygons.foreach_get('loop_total', tot); k = np.where(nor[:, 1] > .6, .28, np.where(nor[:, 1] < -.5, 1.0, .6)); k = np.where(nor[:, 2] < -.7, .2, k)
    vis = np.empty(np_, 'f'); me.attributes['vis'].data.foreach_get('value', vis); k = k * np.clip(vis * 1.6, .12, 1); k = np.repeat(k, tot)
    # ada başına tek ölçek: aynı uv noktasını paylaşan köşeler ayrılmasın diye adanın ortancası alınır
    isl = islands(me, u, tot); g = np.zeros(isl.max() + 1); 
    np.maximum.at(g, isl, k); u *= g[isl][:, None]; uv.data.foreach_set('uv', u.ravel().astype('f'))
    pack = lambda: (bpy.ops.object.mode_set(mode='EDIT'), bpy.ops.mesh.select_all(action='SELECT'), bpy.ops.uv.select_all(action='SELECT'), bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=1.3 / SIZE, shape_method='AABB'), bpy.ops.object.mode_set(mode='OBJECT'))
    pack()
    # Bir pikselden küçük parçalar ışıksız (siyah nokta) kalır: her parça iki yönde de en az 2,4 piksel olsun.
    for _ in range(2):
        uv = me.uv_layers['bake']; uv.data.foreach_get('uv', w := np.empty(n * 2, 'f')); w = w.reshape(-1, 2); m = isl.max() + 1; lo = np.full((m, 2), 9.); hi = np.full((m, 2), -9.); np.minimum.at(lo, isl, w); np.maximum.at(hi, isl, w)
        d = np.maximum(hi - lo, 1e-7); f = np.minimum(np.maximum(1, 2.4 / SIZE / d), 1e4); w = lo[isl] + (w - lo[isl]) * f[isl]; uv.data.foreach_set('uv', w.ravel().astype('f')); pack()

def islands(me, u, tot):
    vi = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', vi); key = np.column_stack([vi, np.round(u * 1e5).astype('i')]); _, pt = np.unique(key, axis=0, return_inverse=True); pt = pt.ravel()
    par = np.arange(pt.max() + 1)
    st = np.concatenate([[0], np.cumsum(tot)[:-1]]); first = np.repeat(pt[st], tot)
    while True:   # birleşik parçalar: her turda komşunun en küçüğünü al
        a, b = par[first], par[pt]; m = np.minimum(a, b); new = par.copy(); np.minimum.at(new, first, m); np.minimum.at(new, pt, m); new = new[new]
        if (new == par).all(): break
        par = new
    _, r = np.unique(par[pt], return_inverse=True); return r.ravel()

def bake(o, nm):
    img = bpy.data.images.new('bake', SIZE, SIZE, float_buffer=True); s = bpy.context.scene; s.cycles.samples = SPP; s.cycles.use_denoising = False
    for m in o.data.materials:
        if not m.node_tree: m.use_nodes = True
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; m.node_tree.nodes.active = n
    s.render.bake.margin = 6; s.render.bake.use_pass_glossy = False; s.render.bake.use_pass_transmission = False if hasattr(s.render.bake, 'use_pass_transmission') else False
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='COMBINED', pass_filter={'DIRECT', 'INDIRECT', 'DIFFUSE', 'EMIT'}, margin=6)
    a = np.empty(SIZE * SIZE * 4, 'f'); img.pixels.foreach_get(a); return a.reshape(SIZE, SIZE, 4)[::-1, :, :3]

def save(o, nm, a):
    a = np.clip(a * EXPO, 0, None); a = a / (1 + np.maximum(a - .75, 0) * .55); s = np.where(a <= .0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-6), 1 / 2.4) - .055)
    im = Image.fromarray((np.clip(s, 0, 1) * 255 + .5).astype('u1')); im = im.filter(ImageFilter.MedianFilter(3)) if SPP < 32 else im; im.save(f'{OUT}/{nm}.webp', quality=82, method=6)
    me = o.data; me.calc_loop_triangles(); T = len(me.loop_triangles); li = np.empty(T * 3, 'i'); me.loop_triangles.foreach_get('loops', li); vi = np.empty(len(me.loops), 'i'); me.loops.foreach_get('vertex_index', vi)
    co = np.empty(len(me.vertices) * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)[:, [0, 2, 1]]; u = np.empty(len(me.loops) * 2, 'f'); me.uv_layers['bake'].data.foreach_get('uv', u); u = u.reshape(-1, 2)
    lo = co.min(0); sz = co.max(0) - lo; P = np.round((co[vi[li]] - lo) / sz * 65535).astype('u2'); U = np.round(np.clip(u[li], 0, 1) * 65535).astype('u2'); V, idx = np.unique(np.column_stack([P, U]), axis=0, return_inverse=True)
    tri = idx.reshape(-1, 3); ok = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2]); tri = tri[ok]
    # çizilme sırasına göre yeniden numarala: hem ekran kartı hem sıkıştırma için iyi
    order, first = np.unique(tri.ravel(), return_index=True); ren = np.empty(len(V), 'i'); rk = order[np.argsort(first)]; ren[rk] = np.arange(len(rk)); V = V[rk]; tri = ren[tri]
    with open(f'{OUT}/{nm}.bin', 'wb') as f: f.write(b'TX1\0' + struct.pack('<II6f', len(V), len(tri), *lo, *sz)); f.write(V.astype('<u2').tobytes()); f.write(tri.astype('<u2' if len(V) < 65536 else '<u4').tobytes())
    print('PLACE', nm, len(V), len(tri), os.path.getsize(f'{OUT}/{nm}.bin'), os.path.getsize(f'{OUT}/{nm}.webp'), flush=True)
EXPO = 1.0
if __name__ == '__main__':
    for nm in NAMES:
        t = time.time(); scene(64, 1); SIZE = SMALL.get(nm, 512) if nm in PROPS else BIG; PROPS[nm]() if nm in PROPS else (lot(), PLACES[nm]()); bpy.context.view_layer.update()
        for g in GLOW.values(): [setattr(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value', p) for m, p in g]
        for l in LAMPS.values(): [setattr(x, 'hide_render', True) for x, _ in l]
        o = join(); shell(o); t1 = time.time(); unwrap(o); t2 = time.time()
        if nm in ('driver', 'wheel') or nm in list(PROPS)[list(PROPS).index('elif'):]: pass   # taksinin içindekiler havada durur, altlarında yer yok
        else: box((0, 3, -.02), (30, 30, .04), M('#CFC8B8', .95), b=.001)   # yer: alttan yansıyan ışık için
        sky((.30, .48, .86), (.62, .76, .95), .85); sun((math.radians(14 if nm in ('taxi', 'wheel', 'driver') or nm in list(PROPS)[list(PROPS).index('elif'):] else 42), math.radians(-14), math.radians(-24)), 3.0 if nm in list(PROPS)[list(PROPS).index('taxi'):] else 3.6, .05, (1, .92, .78))   # taksi her yöne döner: ışık tepeden
        a = bake(o, nm); save(o, nm, a); print('TIME', nm, round(t1 - t), round(t2 - t1), round(time.time() - t2), flush=True)
