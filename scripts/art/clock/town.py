"""Clock Town: ahşap kurmalı oyuncak kasaba (bpy 5.x). Ortak takım: ../words/wk.py
Bütün sahne bir kez kurulur; ışıklar ayrı ayrı çekilir (render.py), oyun onları canlı karıştırır."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'words'))
import fast
from wk import *
from wk import _m
import kit

W_, H_ = 28.6, 28.6 * 9 / 16          # kameranın y=0 düzleminde gördüğü alan
CAM, TGT = (0, -60, 16.9), (0, 0, 6.25)
WARM = (1, .72, .42)
LAMPS = {'house': [], 'other': [], 'street': []}      # (ışık, güç)
GLOW = {'house': [], 'other': [], 'street': []}       # (malzeme, güç)

# ---- malzeme -----------------------------------------------------------
_w = {}
def wood(c, rough=.42, coat=.35, grain=.10, sc=1.0, axis='x'):
    """Boyalı ahşap: hafif damar ve vernik."""
    k = (c, rough, coat, grain, sc, axis)
    if k in _w: return _w[k]
    L = lin(c); m = mat('w%d' % len(_w), L, rough, 0, coat)
    n, l, p = kit.nodes(m); tc = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping')
    st = dict(x=(.5, 5, 5), y=(5, .5, 5), z=(5, 5, .5))[axis]; mp.inputs['Scale'].default_value = tuple(v * sc for v in st)
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value, t.inputs['Detail'].default_value = 1.6, 7
    l.new(tc.outputs['Object'], mp.inputs['Vector']); l.new(mp.outputs[0], t.inputs['Vector'])
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[1].position = .34, .66
    e[0].color = (*[v * (1 - grain * 1.6) for v in L], 1); e[1].color = (*[min(1, v * (1 + grain)) for v in L], 1)
    l.new(t.outputs['Fac'], r.inputs['Fac']); l.new(r.outputs['Color'], p.inputs['Base Color'])
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = .12, .03
    l.new(t.outputs['Fac'], b.inputs['Height']); l.new(b.outputs['Normal'], p.inputs['Normal'])
    _w[k] = m; return m
def raw(c='#C98B4E', axis='x', sc=1): return wood(c, .5, .25, .28, sc, axis)
def brass(r=.24): return M('#E3A83E', r, .95)
def glow(c, power, group):
    m = mat('glow', lin(c), .4, emit=lin(c), emit_strength=power); GLOW[group].append((m, power)); return m
def lamp(loc, power, group, r=.18, c=WARM):
    d = bpy.data.lights.new('l', 'POINT'); d.energy, d.shadow_soft_size, d.color = power, r, c
    o = bpy.data.objects.new('l', d); bpy.context.collection.objects.link(o); o.location = loc; LAMPS[group].append((o, power)); return o

CREAM, NAVY = '#FFF3DA', '#1F3557'

# ---- yapı parçaları ----------------------------------------------------
def wall_hole(x0, x1, z0, z1, y, t, m, holes=()):
    """xz duvarı; holes: (hx, hz, hw, hh) gerçek pencere boşlukları (arkadan gökyüzü görünür)."""
    xs = sorted({x0, x1, *[h[0] - h[2] / 2 for h in holes], *[h[0] + h[2] / 2 for h in holes]})
    for a, b in zip(xs, xs[1:]):
        c = (a + b) / 2; cuts = sorted([(h[1] - h[3] / 2, h[1] + h[3] / 2) for h in holes if abs(c - h[0]) < h[2] / 2]); z = z0
        for lo, hi in cuts + [(z1, z1)]:
            if lo - z > .001:
                o = box((c, y, (z + lo) / 2), (b - a, t, lo - z), m, b=.0); o.modifiers.clear()
            z = hi
def winframe(x, z, w, h, y, c=CREAM, bars=(1, 1)):
    m = wood(c); t = .1
    for s in (-1, 1): box((x + s * w / 2, y, z), (t, .16, h + t), m, b=.02); box((x, y, z + s * h / 2), (w + t, .16, t), m, b=.02)
    for i in range(bars[0]): box((x - w / 2 + (i + 1) * w / (bars[0] + 1), y, z), (.05, .08, h), m, b=.01)
    for i in range(bars[1]): box((x, y, z - h / 2 + (i + 1) * h / (bars[1] + 1)), (w, .08, .05), m, b=.01)
    box((x, y - .1, z - h / 2 - .06), (w + .34, .3, .09), m, b=.02)
def curtains(x, z, w, h, y, c):
    m = M(c, .85)
    for s in (-1, 1):
        A = np.array([[(x + s * (w / 2 + .14 - u * (.42 - .16 * math.sin(pi * min(1, v * 1.6)) * .6)), y - .1 - .035 * math.sin(u * 19), z + h / 2 + .12 - v * (h + .22)) for v in np.linspace(0, 1, 12)] for u in np.linspace(0, 1, 26)])
        kit.grid('c', A, m)
    line([(x - w / 2 - .25, y - .12, z + h / 2 + .14), (x, y - .12, z + h / 2 + .14), (x + w / 2 + .25, y - .12, z + h / 2 + .14)], .03, brass())
def shingles(x0, x1, z0, z1, y0, y1, c, rows=7, sw=.46, seed=1):
    """Öne eğimli çatı: yuvarlak uçlu ahşap kiremitler."""
    r = random.Random(seed); base = lin(c); sl = math.atan2(z1 - z0, y1 - y0); L = math.hypot(z1 - z0, y1 - y0); rh = L / rows
    box(((x0 + x1) / 2, (y0 + y1) / 2 + .1, (z0 + z1) / 2 - .08), (x1 - x0, L, .16), wood('#6B3A22'), (math.degrees(sl), 0, 0), .02)
    pr = [(-sw / 2 + .02, rh * 1.25), (-sw / 2 + .02, .16)] + [(-math.cos(a) * (sw / 2 - .02), .16 - math.sin(a) * .16) for a in np.linspace(.25, pi - .25, 7)] + [(sw / 2 - .02, .16), (sw / 2 - .02, rh * 1.25)]
    ms = [wood('#%02X%02X%02X' % tuple(int(255 * min(1, (v * k)) ** (1 / 2.2)) for v in base), .38, .45, .12, 1, 'z') for k in (.78, .92, 1.05, 1.22)]
    proto = {}
    for k in range(rows):
        n = round((x1 - x0) / sw) + (k % 2); s0 = k * rh
        for i in range(n):
            x = x0 + (i + (.5 if k % 2 == 0 else 0)) * (x1 - x0) / round((x1 - x0) / sw); mi = r.randrange(4)
            if mi not in proto:
                o = prism(pr, .09, ms[mi], 'z', b=.015); proto[mi] = o; oo = o
            else:
                oo = proto[mi].copy(); bpy.context.collection.objects.link(oo)
            q = s0 + r.uniform(-.015, .015); y = y0 + math.cos(sl) * q; z = z0 + math.sin(sl) * q
            oo.location = (x, y - math.sin(sl) * .06, z + math.cos(sl) * .06); oo.rotation_euler = (sl - .07, 0, r.uniform(-.025, .025))
def dentil(x0, x1, z, y, c, s=.34):
    n = int((x1 - x0) / s); m = wood(c)
    for i in range(n): box((x0 + (i + .5) * (x1 - x0) / n, y, z), (s * .5, .16, .16), m, b=.02)
def flowerbox(x, y, z, w, cols, seed=0):
    r = random.Random(seed); box((x, y, z), (w, .34, .3), wood('#B5563A'), b=.04)
    for i in range(int(w * 5)):
        fx = x - w / 2 + .1 + r.random() * (w - .2); fy = y + r.uniform(-.13, .1); h = r.uniform(.2, .36)
        ball((fx, fy, z + .16), .12, M('#4E9B47', .8), seg=12); ball((fx + r.uniform(-.05, .05), fy - .05, z + h), .085, M(r.choice(cols), .5), (1, 1, .8), seg=12)
def toytree(x, y, z, s=1, c='#3E9E5A', kind=0):
    """Tornadan çıkmış ahşap ağaç."""
    with G(x, y, z, 0, s):
        cyl((0, 0, .06), .34, .12, raw('#9A6233'), b=.03); cyl((0, 0, .55), .09, 1.0, raw('#A66A38', 'z'), b=.01)
        if kind == 0: lathe([(0, .8), (.62, .85), (.86, 1.15), (.9, 1.55), (.74, 2.1), (.42, 2.55), (.12, 2.75), (0, 2.77)], wood(c, .36, .5, .1, 1, 'z'))
        elif kind == 1:
            for k, (r0, zz) in enumerate(((.92, .75), (.74, 1.4), (.54, 2.02))): lathe([(0, zz), (r0 - .06, zz), (r0, zz + .07), (r0 * .62, zz + .5), (.13, zz + .92), (0, zz + .95)], wood(c, .36, .5, .1, 1, 'z'))
            ball((0, 0, 2.98), .11, brass())
        else:
            for p, r in (((0, 0, 1.35), .66), ((0, 0, 2.05), .5), ((0, 0, 2.6), .33)): ball(p, r, wood(c, .36, .5, .1, 1, 'z'), (1, 1, .82))
def gear(r, t, teeth, m, loc=(0, 0, 0), rot=(90, 0, 0), spokes=5, phase=0):
    n = teeth; pts = []
    for i in range(n):
        for a, rr in ((-.27, r * .9), (-.16, r), (.16, r), (.27, r * .9)): an = (i + a) / n * 2 * pi + phase; pts.append((math.cos(an) * rr, math.sin(an) * rr))
    with G(*loc, 0, 1) as g:
        import bmesh
        bm = bmesh.new(); hub = r * .2; rim = r * .72
        me = bpy.data.meshes.new('gear')
        # dolu dişli + delikler: dış halka, kollar ve göbek ayrı parçalar
        outer = pts; k = len(outer); inner = [(math.cos(math.atan2(y, x)) * rim, math.sin(math.atan2(y, x)) * rim) for x, y in outer]
        v = [(x, y, -t / 2) for x, y in outer + inner] + [(x, y, t / 2) for x, y in outer + inner]; f = []
        for i in range(k):
            j = (i + 1) % k; f += [(i, j, j + 2 * k, i + 2 * k), (k + j, k + i, k + i + 2 * k, k + j + 2 * k), (i, i + k, j + k, j), (2 * k + i, 2 * k + j, 3 * k + j, 3 * k + i)]
        me.from_pydata(v, [], f); me.materials.append(m); o = bpy.data.objects.new('gear', me); bpy.context.collection.objects.link(o)
        b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments, b.limit_method = min(.03, t * .25), 3, 'ANGLE'
        for i in range(spokes):
            a = i / spokes * 2 * pi; box((math.cos(a) * r * .46, math.sin(a) * r * .46, 0), (r * .62, r * .15, t * .7), m, (0, 0, math.degrees(a)), min(.03, t * .2))
        cyl((0, 0, 0), hub, t * 1.35, m, b=.03); cyl((0, 0, 0), hub * .45, t * 1.7, M('#8A2F2A', .3, .3), b=.02)
    g.e.rotation_euler = R(*rot); return g.e

# ---- oda ve binalar ----------------------------------------------------
RM = {}   # ad -> (x0, x1, z0, z1)
D = 3.5   # oda derinliği
def room_(name, x0, x1, z0, z1, wall, floor, hole=None, stripe=None, tiles=None, skirt=CREAM, curt=None):
    RM[name] = (x0, x1, z0, z1); w = x1 - x0; cx = (x0 + x1) / 2
    WM = wood(wall, .75, 0, .03)
    wall_hole(x0 - .05, x1 + .05, z0 - .1, z1 + .1, D + .1, .2, WM, [hole] if hole else [])
    for s, x in ((-1, x0), (1, x1)): box((x - s * .01, D / 2, (z0 + z1) / 2), (.02, D, z1 - z0), WM, b=.001)
    box((cx, D / 2, z1 - .01), (w, D, .02), wood(CREAM, .8, 0, .02), b=.001)
    if tiles:
        nx, ny = round(w / .55), 6
        for i in range(nx):
            for j in range(ny): box((x0 + (i + .5) * w / nx, (j + .5) * D / ny, z0 + .01), (w / nx - .015, D / ny - .015, .04), M(tiles[(i + j) % 2], .22, coat=.4), b=.01)
    else:
        r = random.Random(name); n = 8; L = lin(floor)
        ms = [wood('#%02X%02X%02X' % tuple(int(255 * min(1, v * k) ** (1 / 2.2)) for v in L), .45, .3, .22) for k in (.85, 1, 1.12)]
        for i in range(n): box((cx, (i + .5) * D / n, z0 + .01), (w, D / n - .012, .04), r.choice(ms), b=.008)
    if stripe:
        n = round(w / .44); m = wood(stripe, .75, 0, .03); hx0, hx1 = (hole[0] - hole[2] / 2, hole[0] + hole[2] / 2) if hole else (9e9, 9e9)
        for i in range(0, n):
            x = x0 + (i + .5) * w / n
            if i % 2: continue
            if hx0 - .1 < x < hx1 + .1:
                for a, b in ((z0, hole[1] - hole[3] / 2), (hole[1] + hole[3] / 2, z1)): box((x, D - .004, (a + b) / 2), (w / n, .012, b - a), m, b=.001)
            else: box((x, D - .004, (z0 + z1) / 2), (w / n, .012, z1 - z0), m, b=.001)
    lamp((cx, .2, z1 - .5), 66, 'house' if x0 < 0 else 'other', .28)
    box((cx, D - .04, z0 + .13), (w, .07, .22), wood(skirt), b=.02)
    if hole: winframe(*hole, D - .05); 
    if curt: curtains(*hole, D - .06, curt)

def pendant(x, y, z1, c, group, power, drop=.7):
    line([(x, y, z1), (x, y, z1 - drop / 2), (x, y, z1 - drop)], .018, '#3A2A20'); lathe([(.05, 0), (.12, -.03), (.32, -.22), (.33, -.25), (.29, -.23), (.05, -.05)], wood(c, .35, .5), loc=(x, y, z1 - drop))
    ball((x, y, z1 - drop - .2), .1, glow('#FFD79A', 9, group)); lamp((x, y, z1 - drop - .36), power, group)
def rug(x, y, z, rx, ry, cs):
    for i, c in enumerate(cs): k = 1 - i * .22; cyl((x, y, z + .035 + i * .008), 1, .02, M(c, .95), b=.004).scale = (rx * k, ry * k, 1)
def frame_pic(x, z, w, h, y, c, cc): box((x, y, z), (w, .06, h), wood(c), b=.02); box((x, y - .03, z), (w - .12, .03, h - .12), M(cc[0], .7), b=.004); ball((x - w * .12, y - .04, z - h * .02), min(w, h) * .18, M(cc[1], .7), (1, .1, 1)); box((x, y - .045, z - h * .28), (w - .14, .02, h * .26), M(cc[2], .7), b=.004)

def house():
    x0, x1 = -13.5, -3.8; body, trim = '#F2B53A', CREAM; z0, zf, zt = .35, 3.8, 7.25
    A, B, C_, D_ = (-13.2, -8.8), (-8.5, -4.1), (.35, 3.6), (3.95, 7.2)
    # gövde: dış duvarlar, döşemeler
    b = wood(body, .45, .3, .07, 1, 'z')
    for x in (x0 + .13, (A[1] + B[0]) / 2, x1 - .13): box((x, D / 2 - .06, 3.8), (.3, D + .45, 7.3), b, b=.05)
    for z in (.2, 3.775, 7.35): box(((x0 + x1) / 2, D / 2 - .05, z), (x1 - x0, D + .42, .34), b, b=.05)
    # ön çerçeve
    t = wood(trim, .4, .4)
    for x in (x0 + .13, (A[1] + B[0]) / 2, x1 - .13): box((x, -.24, 3.8), (.42, .1, 7.2), t, b=.03)
    for z in (.2, 3.775): box(((x0 + x1) / 2, -.25, z), (x1 - x0 + .12, .14, .4), t, b=.03)
    box(((x0 + x1) / 2, -.3, 7.45), (x1 - x0 + .5, .5, .36), t, b=.05); dentil(x0 - .1, x1 + .1, 7.2, -.33, trim)
    for x in (x0 + .13, (A[1] + B[0]) / 2, x1 - .13):
        for z in (.2, 3.775): cyl((x, -.35, z), .1, .08, brass(), (90, 0, 0), .02)
    # çatı
    shingles(x0 - .35, x1 + .35, 7.65, 10.0, -.45, 2.0, '#1F8A8C', 7, .46, 3)
    for s, x in ((-1, x0 - .3), (1, x1 + .3)): box((x, .8, 8.86), (.14, 3.6, .2), wood(trim), (43.8, 0, 0), .03)
    box(((x0 + x1) / 2, 2.1, 10.1), (x1 - x0 + .9, .4, .3), wood('#166466'), b=.06)
    for i in range(12): ball((x0 - .2 + i * (x1 - x0 + .4) / 11, 2.05, 10.32), .11, brass(), seg=16)
    # çatı penceresi
    dx = -10.9
    box((dx, .75, 8.85), (1.7, 1.5, 1.5), b, b=.04); prism([(-1.1, 0), (1.1, 0), (.98, .22), (0, 1.05), (-.98, .22)], 1.9, wood('#1F8A8C', .38, .45), loc=(dx, .7, 9.55), b=.04)
    prism([(-1.0, 0), (1.0, 0), (0, .92)], .12, t, loc=(dx, -.28, 9.62), b=.03)
    box((dx, -.02, 8.9), (.95, .1, 1.05), glow('#FFC877', 1.6, 'house'), b=.01); box((dx, -.03, 8.9), (.95, .1, 1.05), M('#4C7F9A', .12, .1), b=.01).hide_render = True; winframe(dx, 8.9, .95, 1.05, -.1)
    # baca
    cx = -5.9; box((cx, 1.5, 10.2), (.85, .85, 2.4), wood('#C4533C', .6, .1, .15), b=.04); box((cx, 1.5, 11.42), (1.08, 1.08, .2), t, b=.04)
    for s in (-1, 1): cyl((cx + s * .2, 1.5, 11.65), .15, .34, wood('#B0452F'), b=.03)
    # --- yatak odası (sol üst)
    a, bq = A; zb = D_[0]; room_('bedroom', a, bq, *D_, '#8E86D6', '#C98F55', (-10.05, 5.95, 1.15, 1.25), '#9C95E0', curt='#F7C948')
    rug(-10.6, 1.0, zb, 1.25, .8, ('#F06A7A', '#FFE3C2', '#F06A7A'))
    pendant(-11.0, 1.4, D_[1], '#F06A7A', 'house', 32)
    box((-9.2, 2.95, zb + .75), (.75, .95, 1.5), wood('#F4F0FF'), b=.05); [box((-9.2, 2.45, zb + .3 + i * .45), (.62, .06, .38), wood('#D9D2FF'), b=.03) for i in range(3)]; [ball((-9.2, 2.4, zb + .3 + i * .45), .045, brass(), seg=12) for i in range(3)]
    ball((-9.32, 2.9, zb + 1.68), .19, M('#C98A4B', .8)); ball((-9.32, 2.86, zb + 1.96), .15, M('#C98A4B', .8)); [ball((-9.32 + s * .1, 2.9, zb + 2.09), .055, M('#C98A4B', .8), seg=12) for s in (-1, 1)]
    bed(zb)
    frame_pic(-12.3, 6.05, .8, 1.0, D - .05, '#E3A83E', ('#BFE8FF', '#FFD54A', '#6DBE5B'))
    # --- banyo (sağ üst)
    a, bq = B; room_('bathroom', a, bq, *D_, '#7ED0C8', '#FFFFFF', (-5.1, 6.0, .95, 1.1), tiles=('#FFFFFF', '#58B8BE'))
    for i in range(10):
        for j in range(3): box((a + .22 + i * .44, D - .012, zb + .42 + j * .42), (.42, .03, .4), M('#F7FFFD' if (i + j) % 4 else '#58B8BE', .2, coat=.5), b=.012)
    pendant(-5.75, 2.2, D_[1], '#F06A7A', 'house', 32, .3)
    with G(-7.35, 2.75, zb):  # lavabo + ayna
        box((0, .1, .42), (1.3, .8, .8), wood('#2C8C93'), b=.05); [box((s * .31, -.32, .42), (.54, .05, .62), wood('#37A3A9'), b=.03) for s in (-1, 1)]; [ball((s * .08, -.37, .5), .04, brass(), seg=12) for s in (-1, 1)]
        box((0, .05, .87), (1.45, .95, .1), M('#FFFFFF', .15, coat=.6), b=.03); lathe([(0, .02), (.2, .0), (.36, .1), (.42, .2), (.38, .2), (.3, .1), (0, .06)], M('#FFFFFF', .12, coat=.7), loc=(0, -.05, .9))
        line([(0, .38, .9), (0, .38, 1.2), (0, .2, 1.3), (0, .06, 1.22)], .035, brass()); box((0, .68, 1.95), (1.05, .06, 1.2), wood('#F06A7A'), b=.05); box((0, .64, 1.95), (.86, .04, 1.0), M('#CFEFFF', .04, .9), b=.02)
    with G(-5.0, 2.45, zb):  # küvet
        lathe([(0, .12), (.55, .1), (.7, .25), (.78, .75), (.85, .82), (.78, .86), (.68, .75), (.6, .3), (0, .24)], M('#FFFFFF', .12, coat=.7)).scale = (.9, 1, 1); [ball((s * .4, -.45, .06), .09, brass(), seg=16) for s in (-1, 1)]
        cyl((0, 0, .66), .62, .04, M('#9FE3F2', .08, coat=.6), b=.005); [ball((math.cos(i * 2.4) * .16 * math.sqrt(i), math.sin(i * 2.4) * .16 * math.sqrt(i), .7 + (i % 3) * .05), .11 + .04 * (i % 2), M('#FFFFFF', .3), seg=14) for i in range(13)]
        with G(.25, -.5, .82): ball((0, 0, .1), .15, M('#FFD12E', .35), (1.2, 1, .85)); ball((-.1, 0, .27), .1, M('#FFD12E', .35)); ball((-.21, 0, .26), .045, M('#F47B20', .4), (1.4, 1, .5), seg=12)
    # --- mutfak (sol alt)
    a, bq = A; zb = C_[0]; room_('kitchen', a, bq, *C_, '#F7DC8B', '#FFFFFF', (-10.2, 2.35, 1.25, 1.0), tiles=('#FFF6E2', '#E8745A'), curt='#E8745A')
    box((-11.05, 3.05, zb + .45), (4.1, .8, .9), wood('#3F9A72'), b=.03); box((-11.05, 3.02, zb + .94), (4.25, .95, .1), raw('#E0B47C'), b=.03)
    for i in range(6): box((-12.75 + i * .67, 2.63, zb + .45), (.58, .05, .68), wood('#4DB085'), b=.03); ball((-12.55 + i * .67, 2.58, zb + .62), .04, brass(), seg=12)
    box((-12.55, 3.2, zb + 2.35), (1.1, .5, .9), wood('#3F9A72'), b=.03); [box((-12.55 + s * .27, 2.93, zb + 2.35), (.48, .05, .76), wood('#4DB085'), b=.03) for s in (-1, 1)]
    for i, c in enumerate(('#E8745A', '#FFFFFF', '#5AA9E6')): lathe([(0, 0), (.13, 0), (.15, .28), (.13, .3), (0, .3)], M(c, .25, coat=.5), loc=(-9.0 - i * .3 + .05, 3.1, zb + .99))
    lathe([(0, 0), (.24, .0), (.3, .12), (.24, .32), (.08, .42), (0, .43)], M('#E8433A', .2, coat=.6), loc=(-12.35, 3.0, zb + .99)); line([(-12.1, 3, zb + 1.15), (-11.98, 3, zb + 1.22), (-11.9, 3, zb + 1.36)], .04, M('#E8433A', .2, coat=.6)); torus((-12.35, 3, zb + 1.45), .13, .025, '#3A2A20', (90, 0, 0))
    pendant(-9.55, 1.9, C_[1], '#E8745A', 'house', 34, .3)
    # masa ve tabureler
    with G(-11.0, 1.15, zb):
        lathe([(0, .8), (1.18, .8), (1.22, .85), (1.18, .9), (0, .9)], raw('#D9A066'), seg=64); cyl((0, 0, .42), .13, .8, raw('#B97A42', 'z')); lathe([(0, .0), (.5, .0), (.5, .06), (.14, .16), (0, .16)], raw('#B97A42'))
    # --- oturma odası (sağ alt)
    a, bq = B; room_('living', a, bq, *C_, '#6FBF9B', '#B9783F', (-7.5, 2.4, 1.1, 1.05), '#7CCBA7', curt='#F2EEDC')
    rug(-6.3, 1.1, zb, 1.8, .95, ('#2F6FA8', '#F4DDB0', '#E8745A'))
    bookcase(-5.0, 3.1, 1.45, 2.7, 4, wood='#A5673A', z=zb, depth=.5)
    pendant(-6.3, 1.3, C_[1], '#2F6FA8', 'house', 34, .5)
    desk(-7.45, 2.0, zb); armchair(-5.0, 1.45, zb)

BED = (-12.15, 1.95)
def bed(z):
    x, y = BED; m = wood('#F7F2FF', .4, .4)
    for yy, h in ((3.32, 1.55), (.62, .82)):
        prism([(-.92, 0), (.92, 0), (.92, h * .78)] + [(math.cos(a) * .92, h * .78 + math.sin(a) * h * .24) for a in np.linspace(.2, pi - .2, 9)] + [(-.92, h * .78)], .13, m, loc=(x, yy, z), b=.04)
    prism([(0, .1), (-.2, .28), (-.16, .42), (0, .36), (.16, .42), (.2, .28)], .05, wood('#F06A7A'), loc=(x, .54, z + .16), b=.02)
    box((x, y, z + .36), (1.72, 2.6, .24), m, b=.03); box((x, y, z + .58), (1.62, 2.55, .26), M('#FFFFFF', .85), b=.1)
    box((x, 2.86, z + .82), (1.15, .62, .3), M('#FFFFFF', .85), (-24, 0, 0), .13)
    q = quilt(z); q.name = 'QUILT'
def quilt(z, y0=.72, y1=2.5, h=.2, puff=0, m='#5AA9E6'):
    """Yorgan: puff ortada altındaki bacakların kabarıklığı."""
    x = BED[0]; U, V = 40, 40; A = np.zeros((U, V, 3)); C = np.zeros((U, V, 3)); a, b_ = np.array(lin(m)), np.array(lin('#FFE3A3'))
    for i in range(U):
        for j in range(V):
            u, v = i / (U - 1) * 2 - 1, j / (V - 1); w = .9; ed = max(0, abs(u) - .86) / .14
            tk = max(0, 1 - v / .12); zz = z + .72 + (h + puff * .0) * (1 - ed ** 2) - tk * tk * (h + .12) + puff * min(1, v / .3) * math.exp(-(u / .5) ** 2) * (.55 + .45 * math.cos((v - .55) * 2.4)) + .022 * math.sin(u * 14) * math.sin(v * 15) - ed * .34
            A[i, j] = (x + u * w + math.copysign(ed * .03, u), y0 + (y1 - y0) * v, zz); C[i, j] = b_ if v > .84 or (int((u + 1) * 3) + int(v * 6)) % 2 == 0 else a
    mt = kit.vcol(mat('quilt', lin(m), .9, sheen=.3)); o = kit.grid('quilt', A, mt, C); s_ = o.modifiers.new('s', 'SOLIDIFY'); s_.thickness = .05; return o
def desk(x, y, z):
    with G(x, y, z):
        box((0, 0, .86), (1.6, .85, .09), raw('#E0B47C'), b=.03); [box((s * .7, .0, .42), (.1, .7, .8), wood('#E8745A'), b=.02) for s in (-1, 1)]; box((0, .3, .55), (1.3, .06, .4), wood('#E8745A'), b=.02)
        lathe([(0, 0), (.17, 0), (.17, .03), (.03, .06), (.03, .5), (0, .5)], brass(), loc=(-.58, .2, .9)); lathe([(.05, .2), (.22, 0), (.2, 0), (.03, .18)], wood('#F2B53A'), loc=(-.55, .15, 1.36)); ball((-.55, .15, 1.38), .075, glow('#FFE0A8', 6, 'house'), seg=14)
        for i, c in enumerate(('#2F6FC4', '#E0433F', '#3C9A5F')): box((.5, .2, .93 + i * .075), (.44, .3, .07), M(c, .5), (0, 0, i * 7 - 6), .015)
def armchair(x, y, z):
    m = M('#D9574A', .85, coat=0); 
    with G(x, y, z, -14):
        box((0, 0, .38), (1.15, 1.0, .42), m, b=.14); box((0, .42, .95), (1.15, .32, 1.25), m, (-8, 0, 0), .15); [box((s * .56, -.02, .62), (.28, 1.0, .5), m, b=.13) for s in (-1, 1)]; [cyl((s * .42, t * .36, .09), .06, .18, raw('#7D4A28', 'z')) for s in (-1, 1) for t in (-1, 1)]

def tower():
    b = wood('#D5483E', .42, .4, .08, 1, 'z'); t = wood(CREAM, .4, .4); dk = wood(NAVY, .4, .4)
    w = 6.9
    box((0, 1.7, 4.55), (w, 3.6, 8.6), b, b=.08)
    for s in (-1, 1): box((s * (w / 2 - .2), -.12, 4.55), (.62, .3, 8.6), t, b=.05); [box((s * (w / 2 - .2), -.29, z), (.36, .08, 1.5), wood('#E9775F'), b=.03) for z in (1.6, 3.6, 5.6, 7.6)]
    box((0, -.15, .3), (w + .5, .6, .6), dk, b=.06); box((0, -.2, 8.95), (w + .7, .8, .42), t, b=.06); dentil(-w / 2 - .1, w / 2 + .1, 8.62, -.3, CREAM); box((0, .6, 9.25), (w + .3, 2.6, .25), dk, b=.05)
    # kapı
    prism([(-1.0, 0), (1.0, 0), (1.0, 1.35)] + [(math.cos(a) * 1.0, 1.35 + math.sin(a) * .85) for a in np.linspace(.15, pi - .15, 12)] + [(-1.0, 1.35)], .2, t, loc=(0, -.12, .5), b=.04)
    for s in (-1, 1): prism([(0, 0), (s * .84, 0), (s * .84, 1.3)] + [(s * math.cos(a) * .84, 1.3 + math.sin(a) * .72) for a in np.linspace(.15, pi / 2, 7)], .12, wood('#1F8A8C', .4, .4, .1, 1, 'z'), loc=(s * .012, -.24, .5), b=.03); ball((s * .14, -.36, 1.4), .07, brass(), seg=16); box((s * .44, -.31, 1.15), (.5, .05, .8), wood('#2BA3A5'), b=.03)
    # kadran yuvası (oyun kadranı üstüne çizer)
    cyl((0, -.18, 5.35), 3.02, .3, dk, (90, 0, 0), .06, seg=96); torus((0, -.32, 5.35), 3.02, .13, brass(.2), (90, 0, 0))
    for sx in (-1, 1): [gear(.5, .12, 14, brass(.28), (sx * 2.62, -.2, z), phase=.1) for z in (2.35, 8.3)]
    # çan kulesi
    z = 9.35
    for sx in (-1, 1):
        for y in (-.35, 1.5): cyl((sx * 1.35, y, z + 1.0), .15, 2.0, t); ball((sx * 1.35, y, z + 2.0), .2, t, seg=20)
    box((0, .6, z + .1), (3.4, 2.6, .24), t, b=.05); box((0, .6, z + 2.12), (3.5, 2.7, .26), t, b=.05)
    lathe([(0, .95), (.12, .95), (.22, .86), (.42, .72), (.5, .4), (.58, .12), (.74, 0), (.68, 0), (.5, .15), (0, .7)], brass(.18), loc=(0, .3, z + .72)); ball((0, .3, z + .72), .13, brass(), seg=16); line([(0, .3, z + 1.6), (0, .3, z + 1.85), (0, .3, z + 2.05)], .05, dk)
    prof = [(0, 1.95), (.14, 1.9), (.34, 1.4), (.8, .84), (1.5, .4), (2.15, .06), (2.12, 0), (0, 0)]
    o = lathe(prof, wood('#1F8A8C', .36, .5, .12, 1, 'z'), loc=(0, .6, z + 2.25), seg=8, sm=False); o.rotation_euler = (0, 0, pi / 8); o.scale = (1.0, .8, 1)
    lathe([(0, 0), (.06, 0), (.06, .3), (.16, .38), (.06, .48), (.04, .9), (0, .95)], brass(), loc=(0, .6, z + 4.1))
    lamp((0, -.1, z + 1.7), 26, 'street', .3)

def school():
    x0, x1 = 3.8, 10.0; b = wood('#C4583F', .5, .25, .1); t = wood(CREAM, .4, .4)
    for x in (x0 + .13, x1 - .13): box((x, D / 2 - .06, 3.8), (.3, D + .45, 7.3), b, b=.05); box((x, -.24, 3.8), (.42, .1, 7.2), t, b=.03)
    for z in (.2, 3.775, 7.35): box(((x0 + x1) / 2, D / 2 - .05, z), (x1 - x0, D + .42, .34), b, b=.05)
    for z in (.2,): box(((x0 + x1) / 2, -.25, z), (x1 - x0 + .12, .14, .4), t, b=.03)
    cx = (x0 + x1) / 2
    box((cx, -.28, 3.79), (x1 - x0 + .12, .2, .62), wood(NAVY, .4, .4), b=.05); text('SCHOOL', (cx, -.41, 3.78), .5, wood('#FFD35A', .4, .4), d=.03).data.space_character = 1.35
    [ball((cx + s * 2.6, -.42, 3.79), .1, brass(), seg=16) for s in (-1, 1)]
    box((cx, -.3, 7.45), (x1 - x0 + .5, .5, .36), t, b=.05); dentil(x0 - .1, x1 + .1, 7.2, -.33, CREAM)
    shingles(x0 - .35, x1 + .35, 7.65, 9.5, -.45, 1.7, '#3F5FA8', 6, .46, 8); box((cx, 1.8, 9.6), (x1 - x0 + .9, .4, .3), wood('#2C4684'), b=.06)
    # alınlık
    prism([(-1.5, 0), (1.5, 0), (1.5, .35), (0, 1.55), (-1.5, .35)], .5, b, loc=(cx, -.25, 7.6), b=.04); prism([(-1.75, .22), (0, 1.62), (1.75, .22), (1.75, .45), (0, 1.9), (-1.75, .45)], .7, t, loc=(cx, -.3, 7.62), b=.04)
    cyl((cx, -.54, 8.15), .42, .08, t, (90, 0, 0)); ball((cx, -.6, 8.15), .22, M('#E8433A', .3, coat=.5), (1, .5, .95)); line([(cx, -.6, 8.33), (cx + .03, -.6, 8.42), (cx + .08, -.6, 8.47)], .02, '#5B351C'); ball((cx + .13, -.6, 8.43), .07, M('#4FA845'), (1.3, .4, .6), (0, -30, 0), 12)
    # --- sınıf (üst)
    zb = 3.95; room_('classroom', 4.1, 9.7, zb, 7.2, '#8CC7E8', '#C98F55', (8.75, 6.0, 1.0, 1.3), '#99D0EE')
    box((6.4, D - .08, zb + 1.75), (3.0, .1, 1.5), raw('#B97A42'), b=.03); box((6.4, D - .13, zb + 1.75), (2.8, .06, 1.3), M('#1F5C48', .7), b=.01); box((6.4, D - .2, zb + .98), (2.8, .16, .06), raw('#B97A42'), b=.01)
    text('A  B  C', (6.4, D - .175, zb + 1.95), .46, M('#F4F8F2', .9), d=.004); text('Good morning!', (6.4, D - .175, zb + 1.42), .27, M('#FFE58A', .9), d=.004)
    [pendant(x, 1.9, 7.2, '#F2B53A', 'other', 26, .15) for x in (4.75, 8.05)]
    ball((9.25, 2.7, zb + 1.42), .3, M('#3F8FD0', .25, coat=.5)); [ball((9.25 + a, 2.7 - .2, zb + 1.42 + b), .13, M('#57B05A', .4), (1.2, .7, .8), seg=14) for a, b in ((-.1, .1), (.1, -.06))]; torus((9.25, 2.7, zb + 1.42), .34, .025, brass(), (90, 0, 20)); lathe([(0, 0), (.2, 0), (.16, .06), (.03, .1), (.03, .2), (0, .2)], brass(), loc=(9.25, 2.7, zb + .92)); box((9.2, 2.85, zb + .46), (.9, .7, .9), wood('#F2B53A'), b=.04)
    for i in range(2): box((9.2, 2.47, zb + .26 + i * .42), (.74, .05, .34), wood('#FFD27A'), b=.02); ball((9.2, 2.43, zb + .26 + i * .42), .04, brass(), seg=12)
    # --- yemekhane (alt)
    zb = .35; room_('lunch', 4.1, 9.7, zb, 3.4, '#F6B79A', '#FFFFFF', (5.1, 2.35, 1.1, .95), tiles=('#FFF6E2', '#3F8FA8'))
    [pendant(x, 2.7, 3.4, '#E8433A', 'other', 28, .12) for x in (6.3, 8.95)]
    box((7.9, 3.05, zb + .5), (3.2, .7, 1.0), wood('#3F8FA8'), b=.04); box((7.9, 3.0, zb + 1.04), (3.35, .85, .09), M('#E8EEF2', .25, .6), b=.02)
    for i, c in enumerate(('#E8542F', '#F6C445', '#6FB04A', '#C9803F')): box((6.8 + i * .74, 2.95, zb + 1.1), (.62, .6, .1), M('#C9D3DA', .25, .8), b=.02); r = random.Random(i); [ball((6.8 + i * .74 + r.uniform(-.2, .2), 2.95 + r.uniform(-.18, .18), zb + 1.16), .09, M(c, .5), seg=10) for _ in range(14)]
    box((7.9, 3.38, zb + 1.72), (2.5, .1, .62), wood(NAVY), b=.03); text('LUNCH', (7.9, 3.31, zb + 1.72), .4, wood('#FFD35A'), d=.02)
    with G(6.9, 1.1, zb): box((0, 0, .8), (3.5, .95, .1), raw('#E0B47C'), b=.04); [box((s * 1.45, 0, .4), (.12, .8, .75), wood('#3F8FA8'), b=.03) for s in (-1, 1)]

def lamppost(x, y):
    m = wood(NAVY, .35, .5)
    with G(x, y, 0):
        lathe([(0, 0), (.24, 0), (.24, .1), (.12, .2), (.07, .4), (.06, 2.3), (.12, 2.36), (.06, 2.44), (0, 2.44)], m); lathe([(.12, 2.42), (.2, 2.5), (.26, 2.95), (.3, 2.98), (.1, 3.2), (.03, 3.3), (0, 3.32)], m) if False else None
        ball((0, 0, 2.72), .26, glow('#FFD79A', 7, 'street')); lathe([(.34, 0), (.3, .06), (.08, .22), (.04, .34), (0, .35)], m, loc=(0, 0, 2.9))
    lamp((x, y - .45, 2.7), 24, 'street', .25)

def ground():
    # taban: kesitinde dişliler görünen ahşap sandık
    wd = raw('#B87A44'); x = 17
    box((0, -4.2, -.17), (2 * x, .5, .34), wood('#7A4526', .4, .4, .2), b=.06); box((0, -4.12, -3.1), (2 * x, .3, 1.1), wd, b=.03)
    box((0, 2.5, -.25), (2 * x, 13.2, .3), M('#6FB54D', .95), b=.02); box((0, -3.0, -1.7), (2 * x, .1, 2.6), M('#2A1710', .8), b=.01)
    for i in range(9): box((-16 + i * 4, -4.14, -1.45), (.42, .3, 2.4), wd, b=.04); cyl((-16 + i * 4, -4.32, -1.35), .1, .08, brass(), (90, 0, 0))
    g = noise_mix(mat('grass', lin('#6FB54D'), .95, sheen=.5), lin('#5FA743'), lin('#8CCB5C'), 1.3, 5, .3, .7, .6, 40); box((0, 2.5, -.1), (2 * x, 13.2, .04), g, b=.001)
    # kaldırım taşları: meydan ve yol
    r = random.Random(5); cs = [wood(c, .55, .2, .12) for c in ('#D9C3A0', '#CDB18A', '#E3D0B0', '#C2A67F', '#D3B999')]
    y = -3.55; row = 0
    while y < -.35:
        x_ = -14.4 + (.3 if row % 2 else 0)
        while x_ < 14.4:
            wd_ = r.uniform(.5, .82); box((x_ + wd_ / 2, y + .2, -.06), (wd_ - .05, .37, .12), r.choice(cs), b=.045); x_ += wd_
        y += .4; row += 1
    # ray: oyuncakların kaydığı pirinç oluk
    for dy in (-.14, .14): box((0, -2.1 + dy, .012), (28.6, .05, .05), brass(.3), b=.015)
    box((0, -2.1, .004), (28.6, .24, .02), M('#3A2A20', .6), b=.002)

def scenery():
    toytree(11.5, .6, -.05, 1.35, '#3E9E5A', 0); toytree(13.1, -.6, -.05, 1.0, '#E88B3A', 2); toytree(12.6, 2.6, -.05, 1.5, '#2E8A66', 1); toytree(-15.2, 3.2, -.05, 1.5, '#2E8A66', 1); toytree(-14.35, -1.1, -.05, .72, '#57AE4E', 0)
    lamppost(10.75, -1.3); lamppost(-3.62, -1.3)
    for s, c in ((-1, ('#F06A7A', '#FFD35A', '#FFFFFF')), (1, ('#7A6BE0', '#FFD35A', '#FF8A5C'))): flowerbox(s * 2.45, -.75, .16, 1.7, c, 4 + s)
    # flamalar: kule - okul ağacı
    cs = ['#F2B53A', '#1F8A8C', '#F06A7A', '#FFF3DA', '#3F5FA8']
    def bunting(p, q, sag, n, off=0):
        P_ = [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, n * 2 + 1)]; line(P_, .02, '#FFF3DA', 3)
        for i in range(n):
            a, b_ = Vector(P_[2 * i]), Vector(P_[2 * i + 2]); c = (a + b_) / 2; pr = prism([(-.2, 0), (.2, 0), (0, -.42)], .02, M(cs[(i + off) % 5], .7), loc=c, b=.003); pr.rotation_euler = (0, -math.atan2(b_[2] - a[2], b_[0] - a[0]), 0)
    bunting((1.55, -.3, 11.35), (9.9, 1.4, 9.75), .55, 13); bunting((-1.55, -.3, 11.35), (-5.4, 1.3, 11.3), .5, 7, 2) 
    # arka tepeler: boyalı tahta levhalar
    def hill(y, z0, amp, c, seed, d=.3):
        r = random.Random(seed); ph = [r.uniform(0, 6.3) for _ in range(3)]; f = lambda x: z0 + amp * (math.sin(x * .21 + ph[0]) + .5 * math.sin(x * .47 + ph[1]) + .22 * math.sin(x * .9 + ph[2]))
        pts = [(-24, -4)] + [(24, -4)] + [(x, f(x)) for x in np.linspace(24, -24, 90)]; prism(pts, d, wood(c, .6, .15, .1, .6), loc=(0, y, 0), b=.05); return f
    f = hill(16, 4.6, 1.0, '#4C8FA0', 3); f2 = hill(12, 3.0, .9, '#58A67E', 9); f3 = hill(9, 1.6, .7, '#76BC5E', 21)
    r = random.Random(2)
    for i in range(16): x = -20 + i * 2.6 + r.uniform(-.8, .8); toytree(x, 11.6, f2(x) - .25, r.uniform(.45, .7), r.choice(('#2E8A66', '#3E9E5A', '#4B9C6B')), 1)
    for i in range(12): x = -18 + i * 3.2 + r.uniform(-.8, .8); toytree(x, 8.6, f3(x) - .2, r.uniform(.6, .9), r.choice(('#57AE4E', '#3E9E5A', '#E88B3A')), r.choice((0, 2)))
    for x, c, rc in ((-16.2, '#F6E7C8', '#C4583F'), (13.6, '#F6D9B0', '#1F8A8C'), (16.5, '#F0C9C0', '#3F5FA8')):
        z = f2(x) - .1; box((x, 11.4, z + .5), (1.3, .8, 1.1), wood(c), b=.03); prism([(-.85, 0), (.85, 0), (0, .8)], 1.0, wood(rc), loc=(x, 11.4, z + 1.05), b=.03); [box((x + s * .3, 10.98, z + .55), (.26, .05, .34), glow('#FFC877', 1.5, 'street'), b=.01) for s in (-1, 1)]
    cat(-7.2, 2.0, 10.25)

def cat(x, y, z, c='#F08A3C'):
    m = wood(c, .4, .4); 
    with G(x, y, z, 18, 1.0):
        lathe([(0, 0), (.34, 0), (.38, .12), (.32, .45), (.18, .72), (0, .78)], m); ball((0, -.08, .9), .28, m, (1.08, .9, .92))
        for s in (-1, 1): prism([(-.11, 0), (.11, 0), (s * .03, .2)], .08, m, loc=(s * .16, -.05, 1.09), b=.02); ball((s * .1, -.325, .93), .035, '#2A1C18', seg=12); line([(s * .06, -.33, .82), (s * .2, -.3, .84), (s * .34, -.24, .87)], .008, '#FFF3DA', 2)
        ball((0, -.34, .86), .03, '#E86A7A', seg=10); line([(.25, .1, .08), (.55, .05, .06), (.7, -.1, .2), (.62, -.12, .45)], [.09, .085, .075, .06], m); [ball((s * .14, -.3, .06), .09, M('#FFF3DA'), (1, 1.2, .7), seg=12) for s in (-1, 1)]

SUNS = dict(  # ad: (yatay açı, yükseklik, güç, renk, yumuşaklık)
    s1=(-58, 17, 3.4), s2=(-32, 44, 3.4), s3=(30, 47, 3.4), s4=(60, 15, 3.4))
def build():
    random.seed(1); ground(); house(); tower(); school(); scenery()
    w = bpy.data.worlds.new('w'); bpy.context.scene.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs['Color'].default_value = (1, 1, 1, 1)
    S = {}
    for k, (az, el, p) in SUNS.items():
        a, e = math.radians(az), math.radians(el); d = Vector((math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e))); o = sun((0, 0, 0), p, .035); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); S[k] = o
    # aynı genişliği gören kamera
    d = (Vector(CAM) - Vector(TGT)).length; kit.camera(CAM, TGT, lens=36 * d / W_).data.clip_end = 300
    bpy.context.scene.world.cycles.sample_map_resolution = 64 if hasattr(bpy.context.scene.world.cycles, 'sample_map_resolution') else 0
    return S

def lights(S, mix, sky_=(1, 1, 1)):
    """mix: {'sky':g,'s1':g|(r,g,b),...,'house':g,'other':g}. Verilmeyen ışık söner."""
    bg = bpy.context.scene.world.node_tree.nodes['Background'].inputs; bg['Strength'].default_value = 1 if 'sky' in mix else 0
    bg['Color'].default_value = (*(mix['sky'] if isinstance(mix.get('sky'), tuple) else (mix.get('sky', 1),) * 3), 1)
    for k, o in S.items():
        v = mix.get(k, 0); o.hide_render = not v if not isinstance(v, tuple) else max(v) <= 0
        if isinstance(v, tuple) and max(v) > 0: m = max(v); o.data.energy = SUNS[k][2] * m; o.data.color = tuple(c / m for c in v)
        elif v and not isinstance(v, tuple): o.data.energy = SUNS[k][2] * v; o.data.color = (1, 1, 1)
    for g in LAMPS:
        v = mix.get(g, 0)
        for o, p in LAMPS[g]: o.hide_render = v <= 0; o.data.energy = p * v
        for m, p in GLOW[g]: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = p * v

def scene(w=3200, samples=64):
    _m.clear(); _w.clear(); [v.clear() for v in (*LAMPS.values(), *GLOW.values())]
    s = reset(w, round(w * 9 / 16), samples); s.cycles.max_bounces = 5; s.cycles.adaptive_threshold = .04; s.view_settings.view_transform = 'Raw' if False else 'Standard'
    s.render.film_transparent = True; return s
