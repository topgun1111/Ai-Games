"""toys.py içindeki modelleri tek dosyaya yazar: python pack.py ../../../games/crane/art/models.bin
Doku yoktur: köşe başına konum, yön, malzeme sırası ve kapalılık (AO). Işığı oyun kendi hesaplar (games/crane/stage.ts); böylece sallanan ve dönen eşyada da ışık doğru kalır.
Dosya: 'CR1\\0', u32 başlık boyu, JSON başlık ({mats, models: {ad: [köşe, üçgen, başlangıç, en küçük xyz, boy xyz]}}), sonra model başına u16×3 konum, i8×3 yön, u8 malzeme, u8 AO, (2'ye tamam) u16 üçgenler."""
import sys
OUT = sys.argv[1]; ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None; sys.argv = sys.argv[:1]
from toys import *
from mathutils.bvhtree import BVHTree
import struct, time
MATS = list(S['mats'])
def rays(n=40):
    r = np.random.default_rng(3); u, v = (np.arange(n) + .5) / n, (np.arange(n) * .618034) % 1; a = 2 * pi * v; s = np.sqrt(u); return np.column_stack([s * np.cos(a), s * np.sin(a), np.sqrt(1 - u)])
RAYS = rays()
def take(nm):
    kit.reset(64, 64, 1); fresh(); fast.wk._m.clear(); TINT['body'] = None; MODELS[nm]()
    for o in bpy.context.scene.objects:
        bev = [m for m in o.modifiers if m.type == 'BEVEL']
        for m in bev: m.segments = 1 if m.width < .035 else 2
        if bev and o.type == 'MESH': w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp, w.weight = True, 90
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); V, N, M_, F, tris, polys = [], [], [], [], [], []; off = 0
    for o in list(bpy.context.scene.objects):
        if o.type not in ('MESH', 'CURVE'): continue
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); n = len(me.vertices)
        if not n: continue
        W = np.array(o.matrix_world); co = np.empty(n * 3, 'f'); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]
        k = len(me.loops); vi = np.empty(k, 'i'); me.loops.foreach_get('vertex_index', vi); no = np.empty(k * 3, 'f'); me.corner_normals.foreach_get('vector', no); no = no.reshape(-1, 3) @ np.linalg.inv(W[:3, :3]); no /= np.maximum(np.linalg.norm(no, axis=1, keepdims=True), 1e-9)
        T_ = len(me.loop_triangles); li = np.empty(T_ * 3, 'i'); me.loop_triangles.foreach_get('loops', li); li = li.reshape(-1, 3)
        if np.linalg.det(W[:3, :3]) < 0: li = li[:, ::-1]
        ms = [MATS.index(m.get('n', 'dark')) if m else 0 for m in me.materials] or [0]; mi = np.empty(T_, 'i'); me.loop_triangles.foreach_get('material_index', mi)
        P = co[vi[li]]; c = P.mean(1, keepdims=True); V.append(P.reshape(-1, 3)); N.append(no[li].reshape(-1, 3)); F.append((P + (c - P) * .1).reshape(-1, 3)); M_.append(np.repeat(np.array(ms)[np.minimum(mi, len(ms) - 1)], 3))
        tris.append(vi[li] + off); polys.append(co); off += n; e.to_mesh_clear()
    V, N, F, M_ = np.concatenate(V), np.concatenate(N), np.concatenate(F), np.concatenate(M_); C, T3 = np.concatenate(polys), np.concatenate(tris)
    size = float((V.max(0) - V.min(0)).max()); far = min(1.6, size * .45); tree = BVHTree.FromPolygons([Vector(p) for p in C], [tuple(map(int, t)) for t in T3])
    lo, sz = V.min(0), np.maximum(V.max(0) - V.min(0), 1e-6); key = np.column_stack([np.round((V - lo) / sz * 65535).astype('i8'), np.round(N * 127).astype('i8'), M_]); uq, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel()
    ao = np.zeros(len(uq)); cnt = np.zeros(len(uq)); seen = {}
    order = np.random.default_rng(1).permutation(len(V))
    for i in order:   # köşe başına en çok üç örnek: aynı köşeyi paylaşan yüzlerin ortalaması
        g = inv[i]
        if cnt[g] >= 3: continue
        n = Vector(N[i]); t = n.orthogonal().normalized(); b = n.cross(t); p = Vector(F[i]) + n * .006 * size ** .5; h = 0
        for a in RAYS:
            q = tree.ray_cast(p, t * a[0] + b * a[1] + n * a[2], far)
            if q[0] is not None: h += 1 - (q[3] / far) ** 2 * .8
        ao[g] += 1 - h / len(RAYS); cnt[g] += 1
    ao = ao / np.maximum(cnt, 1); tri = inv.reshape(-1, 3); ok = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2]); tri = tri[ok]
    od, fi = np.unique(tri.ravel(), return_index=True); rk = od[np.argsort(fi)]; ren = np.empty(len(uq), 'i8'); ren[rk] = np.arange(len(rk)); uq, ao, tri = uq[rk], ao[rk], ren[tri]
    assert len(uq) < 65536, nm; n = len(uq); b = uq[:, :3].astype('<u2').tobytes() + uq[:, 3:6].astype('i1').tobytes() + uq[:, 6].astype('u1').tobytes() + np.round(np.clip(ao, 0, 1) * 255).astype('u1').tobytes(); b += b'\0' * (len(b) % 2) + tri.astype('<u2').tobytes()
    return [n, len(tri), 0, *[round(float(v), 5) for v in (*lo, *sz)]], b + b'\0' * (-len(b) % 4)
head, data = {}, b''
for nm in ONLY or MODELS:
    t = time.time(); h, b = take(nm); h[2] = len(data); head[nm] = h; data += b; print('MODEL', nm, h[0], h[1], len(b), round(time.time() - t, 1), flush=True)
j = json.dumps({'mats': MATS, 'models': head}, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
os.makedirs(os.path.dirname(OUT), exist_ok=True); open(OUT, 'wb').write(b'CR1\0' + struct.pack('<I', len(j)) + j + data); print('TOPLAM', os.path.getsize(OUT))
