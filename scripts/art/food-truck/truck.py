"""Food Truck sahneleri (bpy 5.x): kamyonun içinden park (land, port) ve kamyonun dışı (outl, outp); gündüz ve akşam.
  python truck.py CIKTI görünüş ışık [genişlik örnek]     görünüş: land|port|outl|outp   ışık: day|eve|mask
x sağa, y uzağa, z yukarı; tezgâhın üstü z=0, kesme tahtası (0,0,0). Kameralar games/food-truck/view.json'dan okunur; oyun aynı dosyayı kullanır."""
import sys, os, json, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'clock'))
from town import *
import town
VIEW = json.load(open(os.path.join(HERE, '../../../games/food-truck/view.json')))
CORAL, TEAL, MINT, YEL, CR = '#EC5A4A', '#1F9A94', '#A9DDD0', '#F8C74A', '#FFF3DA'
GZ = -2.2           # dışarıda yer
AIR = []            # iç mekân (maske için)
c_ = lambda c, ax='x': wood(c, .4, .4, .08, 1, ax)
class Tag:
    def __init__(s, l): s.l = l
    def __enter__(s): s.old = set(bpy.data.objects); return s
    def __exit__(s, *a): s.l += [o for o in bpy.data.objects if o not in s.old]
def camera(v):
    c = VIEW[v]; hw = c['w'] / 2; o = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(o); d = o.data; d.sensor_fit = 'HORIZONTAL'; d.sensor_width = 36; d.lens = 36 / c['w']; d.shift_y = (c['t'] + c['b']) / 2 / c['w']; d.clip_end = 400
    o.location = (0, c['y'], c['z']); o.rotation_euler = (math.radians(90 - c['pitch']), 0, 0); bpy.context.scene.camera = o
def rope(p, q, sag, n=24): return [(p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - sag * 4 * t * (1 - t)) for t in np.linspace(0, 1, n)]
def bulbs(p, q, sag, n, r=.075, power=9, light=0):
    """Işıklı ip: ampuller 'street' grubundadır, akşam yanar."""
    P_ = rope(p, q, sag, n * 2 + 1); line(P_, .014, '#3A3F4A', 3)
    for i in range(n): x, y, z = P_[2 * i + 1]; cyl((x, y, z - .035), .03, .07, M('#3A3F4A', .5), b=.004, seg=10); ball((x, y, z - .12), r, glow('#FFD58A', power, 'street'), (1, 1, 1.15), seg=16)
    if light:
        for t in np.linspace(.15, .85, light): i = int(t * (len(P_) - 1)); lamp((P_[i][0], P_[i][1] - .25, P_[i][2] - .3), 14, 'street', .3)
def flags(p, q, sag, n, off=0, s=1):
    cs = ['#F2B53A', TEAL, '#F06A7A', CR, '#3F6FC0']; P_ = rope(p, q, sag, n * 2 + 1); line(P_, .02, CR, 3)
    for i in range(n): a, b_ = Vector(P_[2 * i]), Vector(P_[2 * i + 2]); c = (a + b_) / 2; o = prism([(-.2 * s, 0), (.2 * s, 0), (0, -.44 * s)], .02, M(cs[(i + off) % 5], .7), loc=c, b=.003); o.rotation_euler = (0, -math.atan2(b_[2] - a[2], b_[0] - a[0]), 0)
def awning(x0, x1, y0, z0, y1, z1, n, c1=TEAL, c2=CR, lip=.42):
    """Çizgili tente; ucunda yuvarlak dilimler."""
    w = (x1 - x0) / n
    for i in range(n):
        m = M((c1, c2)[i % 2], .8); u = np.linspace(-.5, .5, 7); t = np.linspace(0, 1, 9)
        A = np.array([[(x0 + (i + .5 + a) * w, y0 + (y1 - y0) * b, z0 + (z1 - z0) * b - .10 * math.sin(b * pi) + .05 * math.cos(a * pi)) for b in t] for a in u]); o = kit.grid('a', A, m); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .035
        x = x0 + (i + .5) * w; prism([(-w / 2, 0)] + [(math.cos(a) * w / 2, -lip * .45 + math.sin(a) * lip * .55) for a in np.linspace(pi, 2 * pi, 12)] + [(w / 2, 0)], .035, m, loc=(x, y1, z1 + .03), b=.006)
    line([(x0, y1, z1 + .04), ((x0 + x1) / 2, y1, z1 + .04), (x1, y1, z1 + .04)], .045, c_(CR))

# ---- park --------------------------------------------------------------
def bench(x, y, rot=0):
    with G(x, y, GZ, rot):
        w = raw('#C98B4E'); [box((0, -.16 + i * .17, .62), (2.0, .14, .07), w, b=.02) for i in range(3)]; [box((0, .24 + i * .05, .86 + i * .2), (2.0, .06, .15), w, (-14, 0, 0), .02) for i in range(2)]; [line([(s * .8, -.22, 0), (s * .8, -.2, .56), (s * .8, .2, .58), (s * .8, .34, 1.2)], .05, c_(NAVY)) for s in (-1, 1)]
def fountain(x, y, s=1):
    with G(x, y, GZ, 0, s):
        st = wood('#E9DCC3', .5, .3, .06); lathe([(0, 0), (2.1, 0), (2.15, .12), (2.0, .2), (2.0, .62), (2.12, .66), (2.12, .78), (1.86, .78), (1.84, .3), (0, .3)], st); cyl((0, 0, .6), 1.86, .04, M('#7CCBEF', .06, coat=1), b=.002, seg=64); lathe([(.3, .3), (.2, .6), (.18, 1.3), (.9, 1.55), (.98, 1.72), (.86, 1.74), (.2, 1.6), (.12, 2.2), (.42, 2.35), (.46, 2.46), (0, 2.46)], st)
        r = random.Random(2)
        for i in range(12):
            a = i * pi / 6; [ball((math.cos(a) * (.9 + .42 * t), math.sin(a) * (.9 + .42 * t), 1.74 + .12 * math.sin(t * pi) - 1.05 * t * t), .055 + .02 * r.random(), M('#CFF1FF', .05, coat=1), (1, 1, 1.3), seg=10) for t in np.linspace(.05, 1, 11)]
        [ball((math.cos(a) * .16 * t * 2, math.sin(a) * .16 * t * 2, 2.5 + .55 * math.sin(t * pi * .95)), .05, M('#CFF1FF', .05, coat=1), seg=10) for a in np.arange(6) * 1.047 for t in np.linspace(.1, 1, 7)]
def shop(x, y, w, h, c, rc, seed=0, kind=0):
    """Meydanın karşısındaki renkli oyuncak dükkânlar."""
    r = random.Random(seed)
    with G(x, y, GZ):
        box((0, 0, h / 2), (w, 2, h), wood(c, .5, .3, .06), b=.05); box((0, -1.02, h - .08), (w + .25, .3, .24), c_(CR), b=.05)
        if kind == 0: prism([(-w / 2 - .25, 0), (w / 2 + .25, 0), (0, w * .52)], 2.2, wood(rc, .45, .3), loc=(0, 0, h), b=.06)
        elif kind == 1: box((0, 0, h + .3), (w - .1, 1.7, .5), wood(rc, .45, .3), b=.12); ball((0, -.2, h + .75), .2, brass())
        else: lathe([(w * .56, 0), (w * .5, .25), (w * .3, 1.0), (.1, 1.7), (0, 1.75)], wood(rc, .45, .3), loc=(0, 0, h), seg=8, sm=False)
        n = max(2, int(w / 1.1))
        for i in range(n):
            u = -w / 2 + (i + .5) * w / n
            for z in np.arange(2.35, h - .5, 1.25): box((u, -1.0, z), (.62, .08, .82), c_(CR), b=.02); box((u, -1.05, z), (.48, .04, .68), glow('#BFE6F5' if False else '#FFDF9E', 2.2, 'house'), b=.01); box((u, -1.1, z), (.05, .03, .68), c_(CR), b=.005)
        box((-w * .2, -1.02, .85), (.8, .1, 1.7), wood(rc, .4, .4), b=.03); box((w * .22, -1.02, 1.0), (w * .42, .08, 1.0), glow('#FFDF9E', 1.6, 'house'), b=.02)
        awning(-w / 2 + .1, w / 2 - .1, -1.0, 2.1, -1.7, 1.78, 2 * int(w * 1.1) + 1, rc, CR, .22)
def bush(x, y, s=1, seed=0, fl=('#FFFFFF', '#F06A7A', '#FFD35A')):
    r = random.Random(seed + int(x * 7))
    for k in range(5): a = k * 1.256; ball((x + math.cos(a) * .42 * s, y + math.sin(a) * .32 * s, GZ + (.3 + (k % 2) * .16) * s), .46 * s, M(('#4FA357', '#3F9150')[k % 2], .9), (1, 1, .85), seg=18)
    for k in range(9): a = r.uniform(3.3, 6.1); ball((x + math.cos(a) * .72 * s, y + math.sin(a) * .55 * s, GZ + (.35 + r.uniform(-.15, .35)) * s), .1 * s, M(r.choice(fl), .6), seg=12)
def park(ev, far=1):
    g = noise_mix(mat('grass', lin('#58A03F'), .95, sheen=.2), lin('#57A63F'), lin('#86CC55'), .55, 5, .3, .7, .5, 40); box((0, 60, GZ - .15), (240, 160, .3), g, b=.001)
    r = random.Random(5); cs = [wood(c, .55, .2, .12) for c in ('#E6D3B1', '#D9C3A0', '#F0E0C2', '#CFB890')]
    # taş döşeli meydan: kamyonun önünde geniş, fıskiyenin çevresinde yuvarlak
    for j in range(13):
        y = 1.4 + j * .82 * far; x = -26 + (.5 if j % 2 else 0)
        while x < 26:
            w = r.uniform(.9, 1.5); box((x + w / 2, y, GZ + .02), (w - .06, .76, .1), r.choice(cs), b=.045); x += w
def town_view():
    fountain(-4.6, 9.6, .95)
    for x, y, s, k, c in ((-10.5, 11, 1.5, 0, '#3E9E5A'), (-13.6, 13.5, 1.8, 1, '#2E8A66'), (8.2, 13.0, 1.55, 0, '#57AE4E'), (12.2, 12.2, 1.8, 1, '#2E8A66'), (15.5, 14, 1.8, 2, '#E88B3A'), (-17.5, 13, 1.7, 2, '#E88B3A'), (.4, 17.5, 1.3, 2, '#3E9E5A'), (-7.6, 17, 1.4, 1, '#2E8A66'), (5.6, 17.8, 1.35, 1, '#4B9C6B')): toytree(x, y, GZ, s, c, k)
    bench(3.2, 11.4, 0); bench(-9.0, 9.0, 30); [bush(x, y, s, i) for i, (x, y, s) in enumerate(((6.2, 12.0, 1.1), (-1.2, 13.4, 1), (10.4, 10.6, 1.2), (-12.2, 10.0, 1.2), (.9, 13.0, .8)))]
    for x, y in ((-1.75, 11.2), (-8.0, 7.4), (6.2, 8.6)): 
        with G(0, 0, GZ): lamppost(x, y)
    y = 24
    for i, (x, w, h, c, rc, k) in enumerate(((-19, 4.2, 5.2, '#F6D9B0', '#C4583F', 0), (-14, 4.4, 4.4, '#F3B8A8', '#3F6FC0', 1), (-9.3, 4.0, 5.8, '#FBE7B9', '#1F9A94', 0), (-4.7, 4.2, 4.6, '#BFE0EA', '#E8574B', 1), (0, 4.0, 5.6, '#F7C98B', '#7A4FC9', 0), (4.6, 4.2, 4.6, '#F9E3C3', '#1F9A94', 1), (9.3, 4.2, 5.8, '#F3B8C6', '#3F6FC0', 0), (14, 4.4, 4.6, '#D5E6B8', '#E8574B', 1), (19, 4.2, 5.4, '#FBE7B9', '#C4583F', 0))): shop(x, y + (i % 2) * .5, w, h, c, rc, i, k)
    def hill(y, z0, amp, c, seed): r = random.Random(seed); ph = [r.uniform(0, 6.3) for _ in range(3)]; f = lambda x: z0 + amp * (math.sin(x * .12 + ph[0]) + .5 * math.sin(x * .27 + ph[1])); prism([(-60, -4), (60, -4)] + [(x, f(x)) for x in np.linspace(60, -60, 90)], .3, wood(c, .6, .15, .1, .6), loc=(0, y, 0), b=.05); return f
    f = hill(40, 4.6, 1.5, '#58A67E', 3); hill(52, 8.0, 2.0, '#5E9FB0', 9)
    for i in range(18): x = -34 + i * 4 + r_(i); toytree(x, 39.4, f(x) - .4, 1.3 + .3 * r_(i + 7), ('#2E8A66', '#3E9E5A', '#E88B3A')[i % 3], (1, 0, 2)[i % 3])
    flags((-8.0, 7.4, .7), (-1.75, 11.2, .7), .7, 11); flags((-1.75, 11.2, .7), (6.2, 8.6, .7), .7, 12, 1)
r_ = lambda i: random.Random(i * 31).uniform(-1, 1)
def skydome(ev, z=0):
    """Boyalı gökyüzü, bulutlar ve sıcak hava balonu."""
    m = mat('sky', (1, 1, 1), 1); n, l, p = kit.nodes(m); e = n.new('ShaderNodeEmission'); q = n.new('ShaderNodeSeparateXYZ'); t = n.new('ShaderNodeNewGeometry'); rp = n.new('ShaderNodeValToRGB'); mp = n.new('ShaderNodeMapRange'); mp.inputs['From Min'].default_value, mp.inputs['From Max'].default_value = -2, 62
    l.new(t.outputs['Position'], q.inputs[0]); l.new(q.outputs['Z'], mp.inputs[0]); l.new(mp.outputs[0], rp.inputs[0]); el = rp.color_ramp.elements; st = [(0, '#FFC27A'), (.16, '#FF9E7A'), (.34, '#C9739F'), (.6, '#5B57A6'), (1, '#28306E')] if ev else [(0, '#DDF3FB'), (.25, '#A9DDF6'), (.6, '#6CBDEE'), (1, '#3F98DE')]
    el[0].position, el[0].color = st[0][0], (*lin(st[0][1]), 1); el[1].position, el[1].color = st[-1][0], (*lin(st[-1][1]), 1)
    for a, c in st[1:-1]: x = el.new(a); x.color = (*lin(c), 1)
    l.new(rp.outputs[0], e.inputs[0]); e.inputs[1].default_value = 1; l.new(e.outputs[0], n['Material Output'].inputs[0]); o = box((0, 95, 28), (300, .2, 70), m, b=0); o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    for x, y, zz, s in ((-15, 60, 15, 3.6), (12, 62, 19, 4.2), (30, 60, 13, 3.4), (-34, 60, 20, 4.4), (-3, 64, 27, 4), (20, 64, 34, 4.6), (-20, 64, 37, 5)): 
        with G(x, y, zz, 0, (s, s * .5, s)): [ball(q, a, mat('cl', lin('#FFD9C9' if ev else '#FFFFFF'), .9, emit=lin('#FFB59B' if ev else '#EAF6FF'), emit_strength=.32 if ev else .5), seg=28) for q, a in (((0, 0, 0), .4), ((-.42, 0, -.08), .3), ((.42, 0, -.06), .32), ((.15, 0, .2), .32), ((-.2, 0, .14), .26))]
    with G(9.5, 44, 13.5, 0, 1.5):
        for i in range(12):
            a0, a1 = i * pi / 6, (i + 1) * pi / 6; A = np.array([[(math.cos(a) * r, math.sin(a) * r, h) for r, h in ((.32, -1.7), (.8, -1.05), (1.35, -.1), (1.5, .7), (1.2, 1.5), (.6, 1.95), (0, 2.05))] for a in np.linspace(a0, a1, 5)]); o = kit.grid('b', A, M(('#E8574B', '#FFD35A')[i % 2], .5)); u = o.modifiers.new('u', 'SUBSURF'); u.levels = u.render_levels = 1
        box((0, 0, -2.6), (.55, .55, .42), raw('#A66A38'), b=.06); [line([(a * .25, b * .25, -2.4), (a * .28, b * .28, -2.0), (a * .3, b * .3, -1.7)], .02, '#5A3A20', 2) for a in (-1, 1) for b in (-1, 1)]

# ---- kamyonun içi ------------------------------------------------------
def bottle(x, y, z, c, cap, h=.62, r=.13): lathe([(0, 0), (r, 0), (r, h * .62), (r * .45, h * .84), (r * .4, h), (0, h)], M(c, .25, coat=.7), loc=(x, y, z), seg=28); cyl((x, y, z + h + .03), r * .42, .1, M(cap, .4), b=.02, seg=18)
def jar_(x, y, z, c, lid, h=.42, r=.19): lathe([(0, 0), (r, 0), (r * 1.04, .05), (r * 1.04, h * .8), (r * .85, h), (0, h)], M(c, .22, coat=.8), loc=(x, y, z), seg=30); cyl((x, y, z + h + .04), r * .9, .1, M(lid, .4, coat=.4), b=.02, seg=26)
def inside(tall):
    """Tezgâh, servis penceresi ve yan raflar. tall: telefonda pencere daha yüksek."""
    top = 5.55 if tall else 3.75; HX = 3.35
    m = noise_mix(mat('top', lin(MINT), .28, 0, .5), lin('#7CC6B8'), lin('#8CD0C2'), .8, 3, .35, .65); box((0, -3.2, -.3), (18, 8.5, .6), m, b=.05)
    # tezgâhın arka eşiği ve dıştaki servis rafı
    box((0, 1.42, -.02), (2 * HX + .1, 1.15, .3), c_(CR), b=.07); box((0, 1.04, .1), (2 * HX, .1, .16), c_(CORAL), b=.03); box((0, .88, .05), (18, .1, .1), M('#8FCBBD', .3), b=.03)
    wl = [wood(c, .5, .25, .06, 1, 'z') for c in ('#FFF1D3', '#FBE8C4')]; n = 9; w = .42
    for s in (-1, 1):
        for i in range(n): box((s * (HX + .32 + (i + .5) * w), 1.12, 3), (w - .02, .3, 6.4), wl[i % 2], b=.02)
        box((s * (HX + .16), 1.06, top / 2), (.34, .5, top + .3), c_(CORAL, 'z'), b=.07); [cyl((s * (HX + .16), .8, z), .06, .05, brass(), (90, 0, 0), .015, seg=20) for z in np.arange(.5, top, 1.05)]
        # raf, baharatlar, asılı kepçeler
        x = s * (HX + 1.75)
        for z in (1.5, 3.0): box((x, .66, z), (2.5, .66, .1), raw('#D79A5B'), b=.03); [prism([(0, 0), (.34, 0), (0, -.34)], .07, c_(TEAL), 'x', (x + q * 1.0, .97, z - .05), .015).scale.__setitem__(1, -1) for q in (-1, 1)]
        if s < 0: [f() for f in (lambda: bottle(x - .75, .62, 1.55, '#D9382B', '#FFFFFF', .72, .15), lambda: bottle(x - .32, .66, 1.55, '#F5B921', '#FFFFFF', .72, .15), lambda: jar_(x + .16, .64, 1.55, '#7FB843', CORAL), lambda: jar_(x + .68, .62, 1.55, '#E98A2C', TEAL, .5), lambda: jar_(x - .6, .64, 3.05, '#C23B4E', YEL, .5), lambda: jar_(x - .05, .64, 3.05, '#F0C35A', CORAL, .4), lambda: bottle(x + .5, .64, 3.05, '#4F9E57', YEL, .7))]
        else:
            with G(x + .62, .62, 1.55, 0, .62): lathe([(0, 0), (.3, 0), (.42, .5), (.46, .52), (.44, .6), (.36, .58), (0, .5)], wood('#E8745A', .4, .5)); [line([(0, 0, .5), (math.cos(a) * .16, math.sin(a) * .16, 1.0), (math.cos(a) * .55, math.sin(a) * .5, 1.05 + .3 * math.sin(a * 3))], [.05, .11, .02], M('#4FAE4A', .6)) for a in np.arange(11) * .571]
            for k in range(4): lathe([(0, 0), (.16, 0), (.3, .05), (.31, .08), (0, .06)], M(('#FFFFFF', '#FFE3A0')[k % 2], .2, coat=.6), loc=(x - .45, .62, 1.56 + k * .06), seg=36)
            [lathe([(0, 0), (.13, 0), (.17, .3), (.15, .31), (.12, .05), (0, .04)], M(c, .25, coat=.7), loc=(x + d, .62, 3.05), seg=30) for d, c in ((-.7, '#4A90D9'), (-.28, '#F2B53A'), (.14, '#E8574B'))]; jar_(x + .66, .64, 3.05, '#F7EBD0', TEAL, .5)
        line([(x - 1.2, .8, 1.28), (x, .8, 1.28), (x + 1.2, .8, 1.28)], .025, brass())
        for q, k in ((-.8, 0), (-.25, 1), (.3, 0), (.85, 1)):
            st = M('#D7DEE4', .22, .9); line([(x + q, .77, 1.28), (x + q, .74, 1.05), (x + q, .74, .7)], .025, wood('#C4583F' if k else '#1F9A94')); line([(x + q, .74, .72), (x + q, .74, .5), (x + q, .74, .42)], .02, st)
            if k: box((x + q, .74, .3), (.2, .02, .28), st, b=.008)
            else: ball((x + q, .72, .32), .12, st, (1, .6, 1), seg=24)
    # pencerenin üstü: kiriş, sipariş fişleri, ampuller
    box((0, 1.06, top + .2), (2 * HX + .7, .5, .42), c_(CORAL), b=.07); [cyl((x, .8, top + .2), .06, .05, brass(), (90, 0, 0), .015, seg=20) for x in np.linspace(-3.2, 3.2, 9)]
    box((0, 1.12, top + 2.4), (18, .3, 4.1), wl[0], b=.02); [box((-8.8 + i * .55, .965, top + 2.4), (.5, .03, 4.05), wl[i % 2], b=.012) for i in range(33)]
    bulbs((-3.3, .72, top + .02), (3.3, .72, top + .02), .24, 11, .085, 8, 3)
    if tall:   # telefonda üst panonun arkasında görünen duvar
        box((0, .82, top + 1.0), (6.6, .16, .1), raw('#C98B4E'), b=.03); r = random.Random(3)
        for i, c in enumerate(('#FFFFFF', '#FFE9A8', '#FFFFFF', '#CFEFE8', '#FFFFFF', '#FFD9CF', '#FFFFFF')): x = -2.7 + i * .9; box((x, .74, top + .72), (.46, .015, .55), M(c, .8), (0, r.uniform(-4, 4), 0), .003)
    awning(-HX - .5, HX + .5, 1.35, top + .12, 3.5, top - .5, 17)
    # yuvarlak kesme tahtası (sapı arkada) ve altındaki gölge
    with G(0, 0, 0): cyl((0, 0, .035), .98, .07, wood('#D08F4F', .4, .35, .26, 1.3), b=.025, seg=80); 
    torus((0, 0, .068), .87, .018, wood('#A9672F', .5, .2)) 
    lamp((0, -2.6, 6.3), 0, 'other')
def table(x, y, seed=0, foods=True):
    """Yuvarlak piknik masası, tabaklar ve bardaklar."""
    sys.path.insert(0, HERE); r = random.Random(seed)
    with G(x, y, GZ):
        cyl((0, 0, 1.42), 1.32, .12, wood('#F3E2C4', .4, .4, .08), b=.05, seg=72); torus((0, 0, 1.42), 1.32, .05, c_(CORAL if seed % 2 else TEAL)); lathe([(0, 0), (.55, 0), (.55, .08), (.16, .2), (.11, .5), (.11, 1.4), (0, 1.4)], c_(CR))
        if foods: tablefood(seed)
def tablefood(seed):
    import food; food._k.clear() if not food._k or not _alive(food) else None
    f = [lambda: (food.bun_bottom(), lay3(food.patty, .19), lay3(food.tomato, .36), lay3(food.lettuce, .45), lay3(food.bun_top, .5)), lambda: (food.pancakes(), lay3(food.honey, food.PANZ), [lay3(food.cherry, food.PANZ + .02, a, b) for a, b in ((-.2, 0), (.18, .1), (.05, -.22))]), lambda: (food.bread(), lay3(food.cheese, .13), lay3(food.cucumber, .2), lay3(food.bread, .3))]
    dr = [food.d_juice, food.d_milkshake, food.d_lemonade, food.d_tea, food.d_water, food.d_milk]
    for i, s in enumerate((-1, 1)):
        with G(s * .66, -.25 - .12 * i, 1.49, 0, .56): food.plate(); lay3(f[(seed + i) % 3], .04)
        with G(s * .22, .28 - .7 * i, 1.49, 0, .72): dr[(seed * 2 + i) % 6]()
def _alive(food):
    try: next(iter(food._k.values())).name; return True
    except Exception: return False
def lay3(f, z, x=0, y=0):
    with G(x, y, z): f()

# ---- kamyonun dışı -----------------------------------------------------
TABLES = dict(outl=((-4.6, -4.2), (4.6, -4.2), (-2.7, -7.2), (2.7, -7.2), (0, -5.2)), outp=((-1.7, -3.9), (1.7, -3.9), (-1.5, -8.4), (1.5, -8.4), (0, -6.2)))
def truck():
    """Ağzı açık, yuvarlak hatlı yemek kamyonu. Tabanı GZ'de, önü -y."""
    L, D_, H = 7.6, 3.0, 4.3; z0 = GZ + .75; body = wood(CORAL, .3, .8, .05); cr = c_(CR); hx0, hx1, hz0, hz1 = -2.75, 1.75, z0 + 1.35, z0 + 3.35
    with G(-.35, 1.5, 0):
        # gövde: pencere boşluklu yan yüz, arka ve yanlar, tavan
        wall_hole(-L / 2 + .35, L / 2 - .3, z0, z0 + H - .35, -D_ / 2, .16, body, [((hx0 + hx1) / 2, (hz0 + hz1) / 2, hx1 - hx0, hz1 - hz0)])
        for s in (-1, 1): cyl((s * (L / 2 - .33), -D_ / 2 + .27, z0 + H / 2 - .17), .35, H - .36, body, b=.02, seg=40); box((s * (L / 2 - .1), .3, z0 + H / 2 - .17), (.2, D_ - .6, H - .36), body, b=.02)
        box((0, D_ / 2, z0 + H / 2), (L, .16, H), M('#FBE8C4', .7), b=.02); box((0, 0, z0 + .02), (L - .4, D_, .12), M('#C9A06A', .6), b=.01); box((0, .02, z0 + H - .18), (L + .12, D_ + .3, .36), cr, b=.16)
        box((0, -D_ / 2 - .09, z0 + .62), (L - .55, .05, .5), cr, b=.02); box((0, -D_ / 2 - .1, z0 + .62), (L - .55, .06, .12), c_(TEAL), b=.02)
        for a, b, w, h in (((hx0 + hx1) / 2, hz1 + .06, hx1 - hx0 + .3, .14), ((hx0 + hx1) / 2, hz0 - .06, hx1 - hx0 + .3, .14)): box((a, -D_ / 2 - .08, b), (w, .14, h), cr, b=.03)
        for a in (hx0 - .06, hx1 + .06): box((a, -D_ / 2 - .08, (hz0 + hz1) / 2), (.14, .14, hz1 - hz0 + .2), cr, b=.03)
        # içerisi: raflar, küçük tezgâh, sıcak ışık
        box(((hx0 + hx1) / 2, -D_ / 2 - .3, hz0 - .02), (hx1 - hx0 + .2, .75, .1), raw('#D79A5B'), b=.03); box((-.5, .2, hz0 - .3), (4.4, 1.2, .1), M(MINT, .3), b=.02)
        for z in (hz0 + .75, hz0 + 1.45): box((-.5, 1.2, z), (4.2, .4, .07), raw('#C98B4E'), b=.02); [jar_(-2.3 + i * .42, 1.15, z + .03, c, l, .3, .13) if i % 3 else bottle(-2.3 + i * .42, 1.15, z + .03, c, l, .42, .1) for i, (c, l) in enumerate((('#D9382B', '#FFFFFF'), ('#7FB843', CORAL), ('#F0C35A', TEAL), ('#F5B921', '#FFFFFF'), ('#E98A2C', YEL), ('#C23B4E', TEAL), ('#4F9E57', YEL), ('#F7EBD0', CORAL), ('#4A90D9', YEL), ('#D9382B', '#FFFFFF')))]
        lamp((-1.6, -.4, hz1 - .1), 26, 'other', .3); lamp((.8, -.4, hz1 - .1), 26, 'other', .3); [ball((x, -.6, hz1 - .05), .13, glow('#FFE0A0', 7, 'other'), seg=16) for x in (-1.6, .8)]
        man_ = dict(x=-.9, y=-.55, z=hz0 - 1.1, s=1.0, h=1.05, hair='short', hc='brown', shirt='#FFFFFF', pants='#3A3F58', apron=TEAL, face='laugh', L=(-.8, -.2, 1.25), Rr=(.5, -.4, .3), reach=1.0, tilt=4)
        person(**man_, hat=lambda: chef_hat())
        awning(hx0 - .25, hx1 + .25, -D_ / 2 - .05, hz1 + .52, -D_ / 2 - 1.55, hz1 + .02, 13)
        # servis tarafında küçük şeyler
        for x, c in ((-2.4, '#D9382B'), (-2.12, '#F5B921')): bottle(x, -D_ / 2 - .32, hz0 + .03, c, '#FFFFFF', .36, .08)
        # ön kabin
        with G(L / 2 + .72, 0, 0):
            box((0, 0, z0 + 1.02), (1.75, D_ - .12, 1.95), body, b=.32); box((-.25, 0, z0 + 2.45), (1.3, D_ - .3, 1.35), body, b=.3); gl = M('#BFE9F7', .05, coat=1); box((-.2, -D_ / 2 + .14, z0 + 2.45), (.86, .06, .86), cr, b=.12); box((-.2, -D_ / 2 + .11, z0 + 2.45), (.7, .06, .7), gl, b=.1)
            o = box((.42, 0, z0 + 2.45), (.12, D_ - .8, .92), gl, (0, -14, 0), .08); box((-.12, -D_ / 2 - .0, z0 + 1.35), (.34, .1, .09), brass(), b=.03); ball((.8, -D_ / 2 + .42, z0 + 1.0), .24, glow('#FFF0C0', 5, 'street'), (.55, 1, 1), seg=26); torus((.86, -D_ / 2 + .42, z0 + 1.0), .24, .05, brass(), (0, 90, 0)); box((.72, 0, z0 + .2), (.4, D_ + .1, .3), cr, b=.12)
        # tekerlekler
        for x in (-2.35, 2.2, 4.3):
            with G(x, -D_ / 2 - .02, GZ + .62): cyl((0, 0, 0), .64, .42, M('#2C2B33', .7), (90, 0, 0), .1, seg=56); cyl((0, -.2, 0), .4, .08, cr, (90, 0, 0), .03, seg=48); cyl((0, -.25, 0), .2, .08, c_(TEAL), (90, 0, 0), .03, seg=32); [ball((math.cos(a) * .3, -.25, math.sin(a) * .3), .035, brass(), seg=10) for a in np.arange(6) * 1.047]
        # menü tahtası (yazısız, resimli) ve bayraklar
        with G(2.75, -D_ / 2 - .12, (hz0 + hz1) / 2 + .1): box((0, 0, 0), (1.25, .08, 1.75), c_(YEL), b=.05); box((0, -.05, 0), (1.05, .04, 1.55), M('#23423F', .8), b=.02); menu_pics()
        # tavandaki büyük hamburger
        with G(-.5, 0, z0 + H + .02, 0, 2.05):
            import food; food._k.clear(); cyl((0, 0, .03), .72, .1, c_(TEAL), b=.03, seg=60); lay3(food.bun_bottom, .07); lay3(food.patty, .25); lay3(food.cheese, .41); lay3(food.tomato, .47); lay3(food.lettuce, .56); lay3(food.bun_top, .62)
def chef_hat(): lathe([(0, .3), (.42, .3), (.43, .5), (.4, .52)], M('#FFFFFF', .8)); [ball((math.cos(a) * .24, math.sin(a) * .24, .62), .24, M('#FFFFFF', .85), seg=20) for a in np.arange(6) * 1.047]; ball((0, 0, .7), .26, M('#FFFFFF', .85), seg=20)
def menu_pics():
    w = M('#FFF6E0', .9)
    def bur(): prism([(math.cos(a) * .24, math.sin(a) * .16) for a in np.linspace(0, pi, 14)], .02, M('#F2A54A', .9), loc=(0, 0, .04), b=.004); box((0, 0, 0), (.5, .02, .045), M('#7CC63B', .9), b=.004); box((0, 0, -.05), (.48, .02, .05), M('#8E4B22', .9), b=.004); box((0, 0, -.11), (.46, .02, .06), M('#F2A54A', .9), b=.004)
    def pan(): [box((0, 0, -.1 + i * .06), (.5, .02, .05), M('#EBAB55', .9), b=.01) for i in range(3)]; ball((0, 0, .1), .06, M('#E3202A', .9), (1, .2, 1), seg=14)
    def cup(): prism([(-.1, -.14), (.1, -.14), (.14, .12), (-.14, .12)], .02, M('#F58FB2', .9), b=.004); line([(0, 0, .1), (.05, 0, .2), (.07, 0, .28)], .015, w, 2)
    for f, z in ((bur, .5), (pan, .02), (cup, -.46)):
        with G(-.2, -.08, z): f()
        for k in range(3): prism([(math.cos(pi / 2 + i * pi / 5) * (.055 if i % 2 == 0 else .025), math.sin(pi / 2 + i * pi / 5) * (.055 if i % 2 == 0 else .025)) for i in range(10)], .012, M('#FFD35A', .8), loc=(.2 + (k - 1) * .13, -.08, z), b=0)
def outside(v, rows):
    """Kamyon parkın içinde; önünde çim, taş yol ve masalar."""
    truck(); T = TABLES[v]; ys = sorted({y for _, y in T}, reverse=True)
    for i, (x, y) in enumerate(T):
        with Tag(rows.setdefault(ys.index(y), [])): table(x, y, i)
    P_ = (-5.6, 4.9) if v == 'outl' else (-3.9, 3.9)
    for x in (-7.4, 7.4) if v == 'outl' else (-4.1, 4.1):
        with G(0, 0, GZ): lamppost(x, -2.6)
    a = 7.4 if v == 'outl' else 4.1; q = GZ + 3.2
    bulbs((-a, -2.6, q), (-2.6, .05, GZ + 5.0), .45, 9, .095, 11, 2); bulbs((a, -2.6, q), (2.6, .05, GZ + 5.0), .45, 9, .095, 11, 2); 
    if v == 'outl': 
        for x in (-8.6, 8.6): 
            with G(0, 0, GZ): lamppost(x, -7.2)
        bulbs((-7.4, -2.6, q), (-8.6, -7.2, q), .5, 8, .095, 11, 1); bulbs((7.4, -2.6, q), (8.6, -7.2, q), .5, 8, .095, 11, 1)
    for i, (x, y, s) in enumerate(((-9.6, -1.4, 1.3), (9.8, -1.2, 1.3), (-6.4, .6, 1.2), (6.9, .8, 1.2), (-11.5, -5.5, 1.5), (11.6, -5.8, 1.5), (-5.4, -10.4, 1.1), (5.6, -10.6, 1.1), (-4.9, 1.6, 1), (5.4, 2.4, 1))): bush(x, y, s, i)
    for x, y, s, k, c in ((-8.8, 4.2, 1.9, 0, '#3E9E5A'), (9.2, 4.6, 1.95, 1, '#2E8A66'), (-12.2, 1.2, 1.9, 1, '#2E8A66'), (12.6, 1.4, 1.8, 2, '#E88B3A'), (-5.9, 6.4, 1.9, 2, '#E88B3A'), (6.0, 7.0, 1.8, 0, '#57AE4E'), (-14.6, -3.6, 1.7, 0, '#57AE4E'), (15.0, -3.4, 1.8, 0, '#3E9E5A')): toytree(x, y, GZ, s, c, k)
    r = random.Random(9)
    for i in range(110):
        x, y = r.uniform(-14, 14), r.uniform(-13, -1.6); c = r.choice(('#FFFFFF', '#FFD35A', '#F06A7A', '#B79BF0'))
        if any(math.hypot(x - a, y - b) < 1.9 for a, b in T) or -3.4 < y < -1.4: continue
        for k in range(r.randint(2, 4)): a, d = r.uniform(0, 6.28), r.uniform(.1, .35); ball((x + math.cos(a) * d, y + math.sin(a) * d, GZ + .07), .075, M(c, .6), (1, 1, .7), seg=10); ball((x + math.cos(a) * d, y + math.sin(a) * d, GZ + .12), .03, M('#F2A900', .6), seg=8)
def meadow():
    g = noise_mix(mat('grass', lin('#58A03F'), .95, sheen=.2), lin('#57A63F'), lin('#86CC55'), .55, 5, .3, .7, .5, 40); box((0, 60, GZ - .15), (240, 160, .3), g, b=.001); r = random.Random(5); cs = [wood(c, .55, .2, .12) for c in ('#E6D3B1', '#D9C3A0', '#F0E0C2', '#CFB890')]
    for j in range(4):
        x = -26 + (.5 if j % 2 else 0)
        while x < 26: w = r.uniform(.8, 1.3); box((x + w / 2, -1.5 - j * .62, GZ + .02), (w - .06, .56, .1), r.choice(cs), b=.045); x += w
def light(ev, out):
    st = dict(house=1.0, other=1.0, street=1.0) if ev else dict(house=.05, other=1.1 if out else 0, street=.12)
    for g in LAMPS:
        for o, p in LAMPS[g]: o.hide_render = st[g] < .2; o.data.energy = p * st[g] * ((3.4 if out and g == 'street' else 1.6) if ev else 1)
        for m, p in GLOW[g]: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = p * st[g]
    if ev:
        sky((.20, .20, .50), (.95, .52, .42), .55); sun((math.radians(66), math.radians(0), math.radians(-52)), 1.15, .1, (1, .55, .34))
        if not out: kit.area((0, -4.2, 6.5), (0, .5, 0), 330, 3.2, (1, .78, .5))
    else:
        sky((.16, .46, .96), (.80, .90, .98), .95); sun((math.radians(44), math.radians(0), math.radians(-30)), 3.0, .06, (1, .93, .80))
        if not out: kit.area((1.4, -5, 7.5), (0, 0, 0), 210, 5, (1, .95, .88))
def make(v, what, w, n, path):
    town._m.clear(); wk_clear(); c = VIEW[v]; out = v.startswith('out'); s = reset(w, round(w * (c['t'] - c['b']) / c['w']), n, what == 'mask'); s.cycles.max_bounces = 5; s.cycles.adaptive_threshold = .045; random.seed(1); camera(v); rows = {}
    if out: outside(v, rows); meadow() if what != 'mask' else None
    else:
        with Tag(rows.setdefault(0, [])): inside(v == 'port')
    if what.startswith('env'):   # yansıma küresi: tahtanın durduğu yerden
        ev = what == 'env_eve'; park(ev); town_view_(v); skydome(ev); light(ev, out); o = bpy.context.scene.camera; o.location = (0, -.6, .7); o.rotation_euler = (pi / 2, 0, 0); o.data.type = 'PANO'
        for h in (o, o.data):
            if hasattr(h, 'panorama_type'): h.panorama_type = 'EQUIRECTANGULAR'
        s.render.resolution_x, s.render.resolution_y = 512, 256; s.cycles.samples = 48; s.render.image_settings.file_format = 'HDR'; s.render.filepath = os.path.abspath(f"{os.path.dirname(path)}/{'eve' if ev else 'day'}_env.hdr"); bpy.ops.render.render(write_still=True); return
    if what == 'mask':
        s.cycles.samples = 24; s.cycles.use_denoising = False; s.cycles.max_bounces = 0
        for k, l in rows.items():
            for o in bpy.data.objects: o.hide_render = o.type != 'CAMERA' and o not in l
            s.render.filepath = os.path.abspath(f'{path}_{k}.png'); bpy.ops.render.render(write_still=True)
        return
    if not out: park(what == 'eve')
    town_view_(v); skydome(what == 'eve'); light(what == 'eve', out); s.render.filepath = os.path.abspath(path + '.png'); bpy.ops.render.render(write_still=True)
def town_view_(v):
    if v.startswith('out'):
        with G(0, 6, 0): town_view()
    else: town_view()
def wk_clear():
    import wk; wk._m.clear(); town._w.clear(); [x.clear() for x in (*LAMPS.values(), *GLOW.values())]
    try: import food; food._k.clear()
    except ImportError: pass
sys.path.insert(0, HERE)
if __name__ == '__main__':
    out, v, what = sys.argv[1:4]; w = int(sys.argv[4]) if len(sys.argv) > 4 else 2560; n = int(sys.argv[5]) if len(sys.argv) > 5 else 40; os.makedirs(out, exist_ok=True); t = time.time(); f = f'{out}/{v}_{what}'
    if os.path.exists(f + '.png') and w > 1200: sys.exit()
    make(v, what, w, n, f); print(v, what, round(time.time() - t), 'sn', flush=True)
