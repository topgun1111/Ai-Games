"""Yılan oyununun görselleri için ortak araçlar: gürültü, ağ (mesh) üretimi, Blender sahnesi."""
import math
import numpy as np

TAU = math.tau


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


def rgb(h):
    """'#rrggbb' -> doğrusal (linear) renk."""
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
    return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)


def to_srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055)


# ---- Gürültü ----
def _hash(ix, iy, iz, seed):
    h = (ix.astype(np.uint32) * 374761393 + iy.astype(np.uint32) * 668265263 + iz.astype(np.uint32) * 2147483647 + np.uint32(seed * 144665 & 0xffffffff))
    h = (h ^ (h >> 13)) * np.uint32(1274126177)
    return ((h ^ (h >> 16)) & 0xffff).astype(np.float32) / 65535


def noise(x, y, z=0., seed=0, wrap=None):
    """Değer gürültüsü, 0..1. wrap verilirse x ve y o adımda tekrar eder (dikişsiz doku)."""
    x, y, z = np.broadcast_arrays(np.asarray(x, np.float32), np.asarray(y, np.float32), np.asarray(z, np.float32))
    ix, iy, iz = np.floor(x), np.floor(y), np.floor(z)
    fx, fy, fz = x - ix, y - iy, z - iz
    ix, iy, iz = ix.astype(np.int64), iy.astype(np.int64), iz.astype(np.int64)
    fx, fy, fz = (f * f * f * (f * (f * 6 - 15) + 10) for f in (fx, fy, fz))
    w = (lambda i: np.mod(i, wrap)) if wrap else (lambda i: i)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                out = out + _hash(w(ix + dx), w(iy + dy), iz + dz, seed) * (fx if dx else 1 - fx) * (fy if dy else 1 - fy) * (fz if dz else 1 - fz)
    return out


def fbm(x, y, z=0., octaves=5, seed=0, wrap=None, gain=.5):
    s, a, n = 0, 1, 0
    for i in range(octaves):
        k = 2 ** i
        s = s + a * noise(np.asarray(x) * k, np.asarray(y) * k, np.asarray(z) * k + i * 7.3, seed + i * 31, wrap * k if wrap else None)
        n += a
        a *= gain
    return s / n


# ---- Ağ ----
class Mesh:
    """v: köşeler, f: üçgen ya da dörtgen indisleri, c: köşe rengi (doğrusal), uv: isteğe bağlı."""

    def __init__(self, v, f, c=None, uv=None):
        self.v = np.asarray(v, np.float32)
        f = np.asarray(f, np.int64)
        if f.shape[1] == 4:
            f = np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])
        self.f = f
        n = len(self.v)
        c = np.ones(3) if c is None else np.asarray(c, np.float32)
        self.c = np.broadcast_to(c, (n, 3)).astype(np.float32).copy()
        self.uv = np.zeros((n, 2), np.float32) if uv is None else np.asarray(uv, np.float32)

    def copy(self):
        m = Mesh(self.v.copy(), self.f.copy(), self.c.copy(), self.uv.copy())
        return m

    def move(self, x=0, y=0, z=0):
        self.v = self.v + np.array([x, y, z], np.float32)
        return self

    def scale(self, x, y=None, z=None):
        self.v = self.v * np.array([x, x if y is None else y, x if z is None else z], np.float32)
        return self

    def rot(self, axis, a):
        c, s = math.cos(a), math.sin(a)
        r = {'x': [[1, 0, 0], [0, c, -s], [0, s, c]], 'y': [[c, 0, s], [0, 1, 0], [-s, 0, c]], 'z': [[c, -s, 0], [s, c, 0], [0, 0, 1]]}[axis]
        self.v = self.v @ np.array(r, np.float32).T
        return self

    def normals(self):
        a, b, c = (self.v[self.f[:, i]] for i in range(3))
        n = np.cross(b - a, c - a)
        out = np.zeros_like(self.v)
        for i in range(3):
            np.add.at(out, self.f[:, i], n)
        return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-9)


def join(ms):
    o, v, f, c, uv = 0, [], [], [], []
    for m in ms:
        v.append(m.v); f.append(m.f + o); c.append(m.c); uv.append(m.uv)
        o += len(m.v)
    return Mesh(np.concatenate(v), np.concatenate(f), np.concatenate(c), np.concatenate(uv))


def grid(nu, nv, fn, wrap_u=False, c=None):
    """fn(u, v) -> (x, y, z); u ve v 0..1. Yüz sırası dışa bakacak biçimdedir (u saat yönünün tersine)."""
    u, v = np.meshgrid(np.linspace(0, 1, nu + 1), np.linspace(0, 1, nv + 1), indexing='ij')
    p = np.stack([np.broadcast_to(q, u.shape) for q in fn(u, v)], -1).reshape(-1, 3)
    i, j = np.meshgrid(np.arange(nu), np.arange(nv), indexing='ij')
    k = lambda a, b: (a * (nv + 1) + b).ravel()
    f = np.stack([k(i, j), k(i + 1, j), k(i + 1, j + 1), k(i, j + 1)], 1)
    return Mesh(p, f, c, np.stack([u, v], -1).reshape(-1, 2))


def tube(points, radii, sides=8, c=None, cap=True):
    """Noktalardan geçen boru; dal, kök, sarmaşık için."""
    p = np.asarray(points, float)
    r = np.broadcast_to(radii, (len(p),))
    t = np.gradient(p, axis=0)
    t /= np.linalg.norm(t, axis=1, keepdims=True)
    up = np.array([0, 0, 1.]) if abs(t[0][2]) < .9 else np.array([1., 0, 0])
    n = np.cross(up, t[0]); n /= np.linalg.norm(n)
    v, uv, length = [], [], 0
    for i in range(len(p)):
        n = n - t[i] * n.dot(t[i]); n /= np.linalg.norm(n)
        b = np.cross(t[i], n)
        length += np.linalg.norm(p[i] - p[i - 1]) if i else 0
        for k in range(sides + 1):
            a = TAU * k / sides
            v.append(p[i] + (n * math.cos(a) + b * math.sin(a)) * r[i])
            uv.append((k / sides, length))
    f = [(i * (sides + 1) + k, i * (sides + 1) + k + 1, (i + 1) * (sides + 1) + k + 1, (i + 1) * (sides + 1) + k) for i in range(len(p) - 1) for k in range(sides)]
    m = Mesh(v, f, c, uv)
    if cap:
        for e, o in ((0, 1), (len(p) - 1, 0)):
            ring = [e * (sides + 1) + k for k in range(sides)]
            q = len(m.v)
            m.v = np.vstack([m.v, p[e].astype(np.float32)]); m.c = np.vstack([m.c, m.c[ring[0]]]); m.uv = np.vstack([m.uv, m.uv[ring[0]]])
            m.f = np.vstack([m.f, [(q, ring[(k + 1) % sides], ring[k]) if o else (q, ring[k], ring[(k + 1) % sides]) for k in range(sides)]])
    return m


def ico(sub=2):
    t = (1 + 5 ** .5) / 2
    v = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]
    f = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]
    v = [np.array(p) / np.linalg.norm(p) for p in v]
    for _ in range(sub):
        cache, g = {}, []

        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in cache:
                m = v[a] + v[b]
                cache[k] = len(v)
                v.append(m / np.linalg.norm(m))
            return cache[k]
        for a, b, c in f:
            d, e, h = mid(a, b), mid(b, c), mid(c, a)
            g += [(a, d, h), (b, e, d), (c, h, e), (d, e, h)]
        f = g
    return Mesh(v, f)


def scatter(variants, x, y, z, turn, size, tilt=None, color=None, rng=None):
    """Aynı parçadan binlercesini tek ağa döşer. size: sayı ya da (n,3)."""
    rng = rng or np.random.default_rng(1)
    n = len(x)
    size = np.asarray(size, np.float32)
    size = np.repeat(size[:, None], 3, 1) if size.ndim == 1 else size
    which = rng.integers(len(variants), size=n)
    out = []
    for k, m in enumerate(variants):
        i = np.nonzero(which == k)[0]
        if not len(i):
            continue
        c, s = np.cos(turn[i]), np.sin(turn[i])
        p = m.v[None] * size[i][:, None]
        if tilt is not None:
            ct, st = np.cos(tilt[i])[:, None], np.sin(tilt[i])[:, None]
            p = np.stack([p[..., 0], p[..., 1] * ct - p[..., 2] * st, p[..., 1] * st + p[..., 2] * ct], -1)
        q = np.stack([p[..., 0] * c[:, None] - p[..., 1] * s[:, None] + x[i][:, None], p[..., 0] * s[:, None] + p[..., 1] * c[:, None] + y[i][:, None], p[..., 2] + z[i][:, None]], -1)
        col = np.broadcast_to(m.c[None], q.shape) * (1 if color is None else color[i][:, None])
        out.append(Mesh(q.reshape(-1, 3), (m.f[None] + (np.arange(len(i)) * len(m.v))[:, None, None]).reshape(-1, 3), col.reshape(-1, 3), np.broadcast_to(m.uv[None], (len(i),) + m.uv.shape).reshape(-1, 2)))
    return join(out)


# ---- Blender ----
def reset():
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.view_settings.view_transform = 'Standard'
    s.world = bpy.data.worlds.new('w')
    return s


def add(m, name, mat, flat=False):
    import bpy
    me = bpy.data.meshes.new(name)
    n, k = len(m.v), len(m.f)
    me.vertices.add(n)
    me.vertices.foreach_set('co', m.v.astype(np.float32).ravel())
    me.loops.add(k * 3)
    me.loops.foreach_set('vertex_index', m.f.astype(np.int32).ravel())
    me.polygons.add(k)
    me.polygons.foreach_set('loop_start', np.arange(0, k * 3, 3, dtype=np.int32))
    if not flat:
        me.polygons.foreach_set('use_smooth', np.ones(k, bool))
    a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    a.data.foreach_set('color', np.concatenate([m.c, np.ones((n, 1), np.float32)], 1).astype(np.float32).ravel())
    uv = me.uv_layers.new(name='UV')
    uv.data.foreach_set('uv', m.uv[m.f.ravel()].astype(np.float32).ravel())
    me.update()
    me.validate()
    me.materials.append(mat)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


class Nodes:
    """Kısa yazımla malzeme düğümleri."""

    def __init__(self, name):
        import bpy
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.t = self.mat.node_tree
        self.t.nodes.clear()

    def n(self, kind, inputs=None, **attrs):
        x = self.t.nodes.new('ShaderNode' + kind)
        for k, v in attrs.items():
            setattr(x, k, v)
        for k, v in (inputs or {}).items():
            i = x.inputs[k]
            if hasattr(v, 'is_output') or hasattr(v, 'links') and hasattr(v, 'node'):
                self.t.links.new(v, i)
            else:
                i.default_value = v
        return x

    def ramp(self, fac, stops):
        r = self.n('ValToRGB', {'Fac': fac})
        e = r.color_ramp.elements
        while len(e) < len(stops):
            e.new(.5)
        for x, (p, c) in zip(e, stops):
            x.position = p
            x.color = (*([c] * 3 if np.isscalar(c) else c), 1)
        return r.outputs[0]

    def mixc(self, fac, a, b, mode='MIX'):
        m = self.n('Mix', data_type='RGBA', blend_type=mode, clamp_factor=True)
        for i, v in ((0, fac), (6, a), (7, b)):
            if hasattr(v, 'node'):
                self.t.links.new(v, m.inputs[i])
            else:
                m.inputs[i].default_value = v if i == 0 else (*v, 1) if len(v) == 3 else v
        return m.outputs[2]

    def out(self, shader):
        o = self.n('OutputMaterial')
        self.t.links.new(shader, o.inputs[0])
        return self.mat
