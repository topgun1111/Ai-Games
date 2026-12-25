"""Dört eşya: suitcase, backpack, bag (yolcu çantası), box. Ön yüz -Y'ye bakar, taban z=0. Desenler ayrı çekilir (marks)."""
from air import *
INK = '#1B2136'
def shell(c, r=.34, coat=.45): return M(c, r, coat=coat)
def cloth(c): return M(c, .82)
def mark(shape, colour, r, x, y, z, rx=0, rz=0, spin=0):
    """Oyuncak çıkartması: koyu kenarlı kabarık şekil. Koyu kenar her renkte okunur kılar."""
    pts = SHAPE[shape](r); rim = SHAPE[shape](r * 1.0)
    # kenar: şekli dışa genişlet
    n = len(rim); out = []
    for i in range(n):
        a, b, c = Vector(rim[i - 1]), Vector(rim[i]), Vector(rim[(i + 1) % n]); d = ((b - a).normalized() + (c - b).normalized()); d = d.normalized() if d.length > 1e-6 else (c - a).normalized(); nn = Vector((d.y, -d.x)); 
        if nn.dot(b) < 0 and shape != 'heart': nn = -nn
        out.append(tuple(b + nn * r * .13))
    if shape == 'heart': out = [(x * 1.18, y * 1.18) for x, y in pts]
    with G(x, y, z, rz, 1, rx=rx, ry=spin):
        o = wk_prism(out, .03, M(INK, .5), b=.004); p = wk_prism(pts, .07, M(MARK[colour], .35, coat=.4), loc=(0, -.03, 0), b=.022)
        q = [o, p]
        if shape == 'flower': q.append(ball((0, -.07, 0), r * .27, M('#FF9A1F' if colour != 'yellow' else '#E8542F', .4), (1, .45, 1), seg=20))
    for k in q: k['mark'] = 1
# ---- modeller: gövde; dönen değer desenlerin yerleri (r, x, y, z, rx) ---------
def clothes(w, d, z, seed=1):
    r = random.Random(seed); cs = ['#FFF3DA', '#5BC0EB', '#F06A7A', '#FFD35A', '#8ED08B', '#B99AF0']
    for i in range(11): ball((r.uniform(-w, w), r.uniform(-d, d), z + r.uniform(-.03, .12)), r.uniform(.2, .32), M(cs[i % 6], .85), (1.2, 1, .7), (0, 0, r.uniform(0, 90)), 20)
def suitcase(c, open_=False):
    m, d, ch = shell(COL[c]), shell(DARK[c]), M('#D6DEE6', .2, .9); w, h, t = 1.72, 2.0, .74; z = .16
    if open_:   # yatık, kapağı arkaya açık
        t2 = t / 2
        box((0, -.1, z + t2 * .5), (w, h * .82, t2 + .12), m, b=.16); box((0, -.1, z + t2 + .03), (w - .22, h * .82 - .22, .06), M('#FFF3DA', .8), b=.01); clothes(.5, .42, z + t2 + .06)
        with G(0, h * .41 - .1, z + t2 + .06, 0, 1, rx=-14): box((0, .1, h * .42), (w, t2, h * .84), m, b=.16); box((0, -.1, h * .42), (w - .24, .05, h * .84 - .24), M('#FFF3DA', .8), b=.02); [line([(s * .55, -.15, .3), (0, -.17, .85), (s * -.55, -.15, 1.35)], .035, d) for s in (-1, 1)]
        return []
    box((0, 0, z + h / 2), (w, t, h), m, b=.24)
    for s in (-1, 1): box((s * (w / 2 - .13), -t / 2 - .005, z + h / 2), (.07, .05, h - .55), d, b=.02)          # yan oluklar
    box((0, 0, z + h / 2), (w + .035, .07, h + .035), M(INK, .5), b=.24) if False else torus_rect(w, h, z, d)
    for sx in (-1, 1):
        for sy in (-1, 1): cyl((sx * (w / 2 - .27), sy * (t / 2 - .13), .1), .115, .13, M('#23252E', .5), (0, 90, 0), .03); box((sx * (w / 2 - .27), sy * (t / 2 - .13), .2), (.17, .17, .09), M('#8D97A3', .4, .6), b=.03)
    for s in (-1, 1): cyl((s * .36, .18, z + h + .24), .038, .52, ch)
    box((0, .18, z + h + .5), (.95, .15, .13), M('#23252E', .5), b=.05)
    line([(-.28, -.08, z + h - .02), (-.24, -.08, z + h + .13), (.24, -.08, z + h + .13), (.28, -.08, z + h - .02)], .055, M('#23252E', .5))
    return [(.37, -.3, -t / 2 - .012, z + 1.42, 0), (.37, .33, -t / 2 - .012, z + .98, 0), (.37, -.27, -t / 2 - .012, z + .52, 0)]
def torus_rect(w, h, z, m):
    a, b, r = w / 2 + .005, h / 2 + .005, .24; p = []
    for cx, cz, a0 in ((a - r, b - r, 0), (-a + r, b - r, 90), (-a + r, -b + r, 180), (a - r, -b + r, 270)): p += [(cx + r * math.cos(math.radians(a0 + k)), 0, z + h / 2 + cz + r * math.sin(math.radians(a0 + k))) for k in (0, 30, 60, 90)]
    tube([Vector(q) for q in p], [.045] * len(p), mm(m), 5, True)
def backpack(c, open_=False):
    m, d = cloth(COL[c]), cloth(DARK[c]); w, h, t = 1.5, 1.95, .78; z = .02
    pr = [(-w / 2, .22), (-w / 2 + .16, .0), (w / 2 - .16, .0), (w / 2, .22), (w / 2, h - .72)] + [(math.cos(a) * w / 2, h - .72 + math.sin(a) * .72) for a in np.linspace(.12, pi - .12, 14)] + [(-w / 2, h - .72)]
    wk_prism(pr, t, m, loc=(0, 0, z), b=.19)
    # ön cep, fermuarlar
    box((0, -t / 2 - .1, z + .47), (1.16, .34, .74), m, b=.13); line([(-.5, -t / 2 - .285, z + .72), (0, -t / 2 - .295, z + .735), (.5, -t / 2 - .285, z + .72)], .026, d); box((.34, -t / 2 - .3, z + .66), (.07, .04, .17), M('#FFD35A', .3, .6), b=.02)
    a = [(-w / 2 + .1, -t / 2 + .02, z + .95)] + [(math.cos(k) * (w / 2 - .1), -t / 2 + .02, z + h - .74 + math.sin(k) * .64) for k in np.linspace(pi - .1, .1, 9)] + [(w / 2 - .1, -t / 2 + .02, z + .95)]
    if not open_: line(a, .032, d)
    # yan cepler ve omuz askıları: siluet sırt çantası olduğunu söyler
    for s in (-1, 1):
        box((s * (w / 2 + .04), -.02, z + .42), (.24, .5, .62), d, b=.1); line([(s * .42, t / 2 - .05, z + h - .12), (s * .86, t / 2 + .1, z + h - .18), (s * 1.06, t / 2 + .06, z + 1.25), (s * .95, t / 2, z + .62), (s * .66, t / 2 - .02, z + .22)], [.1, .115, .115, .1, .06], d)
    line([(-.17, .1, z + h - .05), (-.16, .1, z + h + .2), (.16, .1, z + h + .2), (.17, .1, z + h - .05)], .06, d)
    if open_: ball((0, -.1, z + h - .1), .56, M('#2A2030', .9), (1.05, .62, .32), seg=30); clothes(.34, .12, z + h, 3); return []
    return [(.4, 0, -t / 2 - .035, z + 1.32, 0), (.27, -.3, -t / 2 - .285, z + .41, 0), (.27, .3, -t / 2 - .285, z + .41, 0)]
def bag(c, open_=False):
    """Yolcu çantası: enine silindir, iki büyük kulp, geniş."""
    m, d = cloth(COL[c]), cloth(DARK[c]); L, r = 2.25, .62; z = .6
    A = np.array([[(x, math.cos(a) * rr * .92, z + math.sin(a) * rr * (1 if math.sin(a) > 0 else .93)) for a in np.linspace(0, 2 * pi, 49)] for x, rr in [(-L / 2 - .02, .0), (-L / 2 - .01, r * .7), (-L / 2 + .02, r * .88), (-L / 2 + .1, r * .99)] + [(q, r * (1.0 + .03 * math.cos(q * 1.4))) for q in np.linspace(-L / 2 + .2, L / 2 - .2, 12)] + [(L / 2 - .1, r * .99), (L / 2 - .02, r * .88), (L / 2 + .01, r * .7), (L / 2 + .02, .0)]])
    kit.grid('bag', A, mm(m))
    for s in (-1, 1): o = torus((s * (L / 2 - .1), 0, z), r * .985, .045, d, (0, 90, 0)); o.scale = (1, .92, 1); 
    for sx in (-.55, .55):  # gövdeyi saran şeritler
        tube([Vector((sx, math.cos(a) * (r + .015) * .92, z + math.sin(a) * (r + .012))) for a in np.linspace(0, 2 * pi, 24, endpoint=False)], [.06] * 24, mm(d), 4, True)
    for sy, up in ((-1, .56), (1, .7)): line([(-.55, sy * .34, z + r * .8), (-.5, sy * .27, z + r + up * .72), (-.2, sy * .22, z + r + up), (.2, sy * .22, z + r + up), (.5, sy * .27, z + r + up * .72), (.55, sy * .34, z + r * .8)], .062, d)
    if open_: ball((0, 0, z + r - .06), .72, M('#2A2030', .9), (1.15, .42, .24), seg=30); clothes(.6, .1, z + r + .02, 5); return []
    line([(-.95, 0, z + r + .01), (0, 0, z + r + .03), (.95, 0, z + r + .01)], .03, M(INK, .6)); ball((-L / 2 - .02, 0, z), .1, M('#D6DEE6', .25, .8), (.4, 1, 1), seg=16)
    a = math.radians(14); y, zz = -math.cos(a) * r * .95 - .02, z + math.sin(a) * r * .5
    return [(.32, -.83, y, zz, -10), (.36, 0, y, zz, -10), (.32, .83, y, zz, -10)]
def carton(c, open_=False):
    m, d, tape = M(COL[c], .78), M(DARK[c], .8), M('#F3DFB4', .5); w, h, t = 1.72, 1.42, 1.3
    if open_:
        for s in (-1, 1): box((s * w / 2, 0, h / 2), (.05, t, h), m, b=.01); box((0, s * t / 2, h / 2), (w, .05, h), m, b=.01)
        box((0, 0, h * .7), (w - .06, t - .06, .02), M('#2A2030', .95), b=0); clothes(.55, .35, h * .76, 7)
        for s in (-1, 1):
            with G(s * w / 2, 0, h, 0, 1, ry=s * 34): box((s * .3, 0, 0), (.6, t, .05), m, b=.01)
            with G(0, s * t / 2, h, 0, 1, rx=-s * (30 if s > 0 else 62)): box((0, s * (.28 if s > 0 else .16), 0), (w, .56 if s > 0 else .32, .05), m, b=.01)
        return []
    box((0, 0, h / 2), (w, t, h), m, b=.035); box((0, 0, h + .004), (.3, t + .03, .016), tape, b=.004); box((0, -t / 2 - .006, h - .2), (.3, .02, .42), tape, b=.004); box((0, 0, h + .002), (w - .02, .02, .012), d, b=.002)
    for s in (-1, 1): box((s * .56, -t / 2 - .006, h * .62), (.3, .02, .1), d, b=.008)
    box((.0, -t / 2 - .008, .42), (.72, .02, .42), M('#FFFFFF', .7), b=.01); [box((0, -t / 2 - .022, .42 + q), (.5, .01, .05), M('#9AA6B8', .7), b=.002) for q in (-.08, .06)]
    return []
MAKE = dict(suitcase=suitcase, backpack=backpack, bag=bag, box=carton)
# a, b: ayakta iki yöne dönük; l: yan yatmış; o: açılmış (sürpriz)
def pose(thing, p, make):
    if p == 'o': rot, rx, ry, z = -14, 0, 0, 0
    elif p == 'a': rot, rx, ry, z = -20, 0, 0, 0
    elif p == 'b': rot, rx, ry, z = 22, 0, 0, 0
    elif thing in ('suitcase', 'backpack'): rot, rx, ry, z = -24, -90, 0, .42
    elif thing == 'bag': rot, rx, ry, z = 40, 0, 0, 0
    else: rot, rx, ry, z = 42, 0, 0, 0
    with G(0, -.95 if rx else 0, 0, 0): 
        pass
    if rx:
        with G(0, 0, 0, rot): 
            with G(0, -.98, z, 0, 1, rx=rx): return make()
    with G(0, 0, z, rot, 1, rx=rx, ry=ry): return make()
def thing(name, colour, p): pose(name, p, lambda: MAKE[name](colour, p == 'o'))
def marks(name, p, shape, colour):
    """Yalnız desen görünür; çanta onu keser (holdout)."""
    def make():
        for i, (r, x, y, z, rx) in enumerate(MAKE[name]('blue')): mark(shape, colour, r, x, y, z, rx, 0, (-9, 11, -6)[i])
    pose(name, p, make)
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE') and not o.get('mark'): o.is_holdout = True
BOXW, BOXH, BOXZ = 3.3, 3.6, 1.05       # hücre: genişlik, yükseklik (birim) ve ortanın yerden yüksekliği
