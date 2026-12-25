"""Sentence Train: ortak takım (bpy 5.x). Clock Town'ın ahşap malzemelerini kullanır.
Eğik izdüşüm: kamera 20° yukarıdan ve 16° soldan bakar; çekimden sonra resim kaydırılır (shear), böylece yatay çizgiler yatay,
vagonların önü düz kalır ve solları görünür. Ekrandaki yer: X = x - KY*y, Y = CZ*z + SY*y (birim). Tren sola bakar (-x)."""
import sys, os, json, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'clock'))
from town import *
import town
from PIL import Image
PIT, YAW = math.radians(20), math.radians(16)
KY = math.tan(YAW); CZ = math.cos(PIT); SLOPE = math.tan(YAW) * math.sin(PIT); SY = math.cos(YAW) * math.sin(PIT) + math.sin(YAW) * SLOPE
c_ = lambda c, a='x': wood(c, .4, .4, .08, 1, a)
c8 = lambda c: M(c, .55)
STEEL = lambda: M('#B9C2CC', .28, .9)
IRON = lambda: M('#3B4252', .42, .55)

def daylight(top=(.20, .48, .96), bottom=(.80, .88, .96), s=.88, sp=3.25, sc=(1, .93, .80), fill=None):
    """Güneş sol önden, yukarıdan."""
    sky(top, bottom, s); d = Vector((.55, .62, -.92)); q = d.to_track_quat('-Z', 'Y').to_euler(); sun(tuple(q), sp, .07, sc)
def begin(samples=24):
    s = town.scene(64, samples); s.render.film_transparent = True; s.cycles.adaptive_threshold = .08; s.cycles.max_bounces = 4; random.seed(3); return s
def snap(path, x0, x1, y0, y1, ppu, over=1.12):
    """Ekran birimlerindeki dikdörtgeni çeker: saydam PNG, birim başına ppu piksel."""
    s = bpy.context.scene; c, n = math.cos(YAW), math.sin(YAW); W, H = round((x1 - x0) * ppu), round((y1 - y0) * ppu)
    # kamera düzleminde: u = X*c, v = Y + X*SLOPE*? ; aşağıdaki iki satır izdüşümün tersidir
    k = SLOPE; us = [x0 * c, x1 * c]; vs = [y + x * k for x in (x0, x1) for y in (y0, y1)]; u0, u1, v0, v1 = us[0], us[1], min(vs), max(vs); r = ppu * over
    rw, rh = math.ceil((u1 - u0) * r), math.ceil((v1 - v0) * r); s.render.resolution_x, s.render.resolution_y = rw, rh
    d = Vector((-n * math.cos(PIT), -c * math.cos(PIT), math.sin(PIT))); right = Vector((c, -n, 0)); up = Vector((n * math.sin(PIT), c * math.sin(PIT), math.cos(PIT)))
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); bpy.context.collection.objects.link(cam)
    cam.matrix_world = Matrix.Translation(right * (u0 + u1) / 2 + up * (v0 + v1) / 2 + d * 90) @ Matrix((right, up, d)).transposed().to_4x4()
    cam.data.type = 'ORTHO'; cam.data.clip_end = 400; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = rw / r; s.camera = cam
    tmp = os.path.abspath(path) + '.tmp.png'; s.render.filepath = tmp; bpy.ops.render.render(write_still=True)
    im = Image.open(tmp).convert('RGBA'); a = np.asarray(im).astype('f4'); a[..., :3] *= a[..., 3:] / 255; im = Image.fromarray(a.round().astype('u1'), 'RGBA')
    # çıktı pikseli (i,j) -> kaynak piksel
    r2 = rw / ((u1 - u0) if True else 1); A = c / ppu * r; out = im.transform((W, H), Image.AFFINE, (A, 0, 0, -k / ppu * r, r / ppu, (v1 - y1 - x0 * k) * r), Image.BILINEAR)
    b = np.asarray(out).astype('f4'); al = np.maximum(b[..., 3:], 1) / 255; b[..., :3] = np.minimum(255, b[..., :3] / al); Image.fromarray(b.round().astype('u1'), 'RGBA').save(path); os.remove(tmp)
def shadow(): c = box((0, 0, -.052), (60, 60, .1), '#FFFFFF', b=0); c.is_shadow_catcher = True; return c

# ---- tekerlek ------------------------------------------------------------
def wheel(r=.38, c='#C8372F', spokes=8, y=0, rim=None):
    """xz düzleminde, yüzü -y. Merkez (0,y,0)."""
    m, st = c_(c), rim or STEEL()
    torus((0, y, 0), r * .86, r * .14, st, (90, 0, 0)); cyl((0, y + .05, 0), r * .98, .05, st, (90, 0, 0), .01, seg=64); torus((0, y - .01, 0), r * .68, r * .085, m, (90, 0, 0))
    for i in range(spokes): a = i / spokes * 2 * pi; box((math.cos(a) * r * .42, y, math.sin(a) * r * .42), (r * .62, .07, r * .12), m, (0, -math.degrees(a), 0), .015)
    cyl((0, y - .02, 0), r * .22, .16, m, (90, 0, 0), .03); cyl((0, y - .1, 0), r * .11, .08, brass(), (90, 0, 0), .02)

# ---- vagon ----------------------------------------------------------------
WL, BZ0, BZ1 = 7.0, .50, 1.86         # çekilen uzunluk, sandığın altı ve üstü
WX = .50                             # tekerlek uçtan içeride (yarıçap .34)
YF = -.62                            # yan yüz
LIVERY = dict(red='#E0433F', blue='#2F7FD6', green='#3FA557', yellow='#F6BE2C', orange='#F0822E', purple='#8A5BC4', pink='#EE7FA6', wood='#C98F55', navy='#2C4A78')
def wagon(c):
    """Uzun vagon: iki ucu ve düz ortası ayrı çizilir (3 parça). x: 0..WL"""
    m = c_(c) if c != LIVERY['wood'] else raw('#CE965C'); dk = c_('#5A3A26'); L = WL; hz = (BZ0 + BZ1) / 2; h = BZ1 - BZ0
    box((L / 2, 0, .44), (L - .04, .9, .16), dk, b=.04)
    # sandık: yan, uç ve taban
    for y in (YF, -YF): box((L / 2, y, hz), (L - .02, .12, h), m, b=.05)
    for x in (.07, L - .07): box((x, 0, hz), (.13, 1.24, h), m, b=.05)
    box((L / 2, 0, BZ1 - .17), (L - .2, 1.16, .06), raw('#B98250'), b=0)
    # üst pervaz ve pirinç köşebentler
    tr = c_('#FFF3DA')
    for y in (YF, -YF): box((L / 2, y, BZ1 + .02), (L + .04, .19, .09), tr, b=.03)
    for x in (.06, L - .06): box((x, 0, BZ1 + .02), (.19, 1.36, .09), tr, b=.03)
    # isim levhası
    box((L / 2, YF - .065, hz - .0), (L - .22, .05, h - .20), tr, b=.03); box((L / 2, YF - .1, hz), (L - .34, .03, h - .32), M('#FFF1D2', .62), b=.02)
    for x in (.17, L - .17):
        for z in (BZ0 + .1, BZ1 - .12): ball((x, YF - .1, z), .035, brass(), seg=12)
    # çeki kancaları
    for x, s in ((0, -1), (L, 1)): cyl((x + s * .07, -.1, .44), .07, .16, IRON(), (0, 90, 0), .02); 
    # arka tekerlekler
    for x in (WX, L - WX):
        with G(x, .5, .34): wheel(.34, '#8E2B26')
        cyl((x, 0, .34), .05, 1.0, IRON(), (90, 0, 0)); box((x, YF + .02, .43), (.3, .1, .26), dk, b=.03)
def hook():
    """İki vagon arasındaki pirinç zincir halkası."""
    torus((-.09, 0, 0), .1, .035, brass(), (90, 0, 0)); torus((.09, 0, 0), .1, .035, brass(), (60, 0, 0))

# ---- lokomotif: x -2.0 (burun) .. 1.85 (kabin arkası) -----------------------
def engine():
    g, g2, rd, cr, bs = c_('#1F8A6E'), c_('#176B56'), c_('#D8413A'), c_('#FFF3DA'), brass()
    box((-.1, 0, .72), (3.75, 1.15, .2), rd, b=.05); box((-.1, -.6, .74), (3.8, .07, .1), bs, b=.02)
    # kazan
    cyl((-.62, 0, 1.52), .66, 2.0, g, (0, 90, 0), .05, seg=64); [torus((x, 0, 1.52), .665, .032, bs, (0, 90, 0)) for x in (-1.25, -.55, .15)]
    cyl((-1.72, 0, 1.52), .70, .34, IRON(), (0, 90, 0), .07, seg=64); cyl((-1.93, 0, 1.52), .54, .12, M('#4A5368', .4, .4), (0, 90, 0), .05, seg=64); torus((-1.92, 0, 1.52), .55, .04, bs, (0, 90, 0)); ball((-2.0, 0, 1.52), .1, bs, seg=20)
    box((-.62, 0, .95), (1.9, .8, .4), g2, b=.05)
    # baca, buhar kubbesi, çan, far
    lathe([(.0, 0), (.24, 0), (.19, .1), (.17, .5), (.27, .78), (.33, .84), (.33, .96), (.25, .98), (.2, .9), (0, .85)], IRON(), loc=(-1.62, 0, 2.12)); torus((-1.62, 0, 2.99), .3, .04, bs)
    lathe([(0, 0), (.34, 0), (.3, .06), (.27, .26), (.17, .42), (.05, .48), (0, .48)], bs, loc=(-.72, 0, 2.12)); 
    box((.0, 0, 2.22), (.12, .34, .08), rd, b=.02); [line([(.0, s * .15, 2.22), (.0, s * .15, 2.42), (.0, s * .12, 2.56)], .025, rd) for s in (-1, 1)]; line([(0, -.14, 2.55), (0, 0, 2.58), (0, .14, 2.55)], .025, rd); lathe([(0, .18), (.05, .18), (.09, .08), (.13, 0), (.1, 0), (0, .1)], bs, loc=(0, 0, 2.33), seg=28)
    box((-1.98, 0, 2.18), (.26, .3, .1), rd, b=.03); cyl((-2.05, 0, 2.38), .17, .26, bs, (0, 90, 0), .03); ball((-2.19, 0, 2.38), .14, M('#FFF1B8', .2, emit=1.2), (.5, 1, 1), seg=24)
    # ön tampon ve ızgara
    box((-2.02, 0, .72), (.14, 1.3, .3), rd, b=.04); [(cyl((-2.17, s * .42, .74), .05, .2, IRON(), (0, 90, 0)), cyl((-2.29, s * .42, .74), .15, .07, IRON(), (0, 90, 0), .02)) for s in (-1, 1)]
    prism([(-2.0, .58), (-2.55, .12), (-2.45, .08), (-1.95, .12)], 1.1, rd, b=.03)
    [line([(-2.02, -.5 + i * .2, .62), (-2.3, -.5 + i * .2, .36), (-2.56, -.5 + i * .2, .13)], .03, cr) for i in range(6)]
    # tutamak borusu
    line([(-1.9, -.7, 1.78), (-.8, -.72, 1.78), (.28, -.7, 1.78)], .028, bs)
    # kabin: yan duvarda pencere boşluğu (makinist oyunda arkasına çizilir)
    x0, x1, zt = .30, 1.84, 3.08; wx, wz, ww, wh = 1.06, 2.14, 1.06, 1.12
    for y in (-.66, .66): wall_hole(x0, x1, .8, zt, y, .1, g, [(wx, wz, ww, wh)])
    cabin(); box((x0 + .02, 0, 1.3), (.1, 1.36, 1.1), g, b=.02); box((x1 - .02, 0, 1.15), (.1, 1.36, .75), g, b=.02)
    for y in (-.72,):
        for z in (wz - wh / 2 - .04, wz + wh / 2 + .04): box((wx, y, z), (ww + .2, .1, .1), cr, b=.03)
        for s in (-1, 1): box((wx + s * (ww / 2 + .04), y, wz), (.1, .1, wh + .16), cr, b=.03)
        box((wx, y - .0, 1.18), (1.1, .05, .44), cr, b=.03); box((wx, y - .03, 1.18), (1.0, .04, .34), rd, b=.02); prism([(math.cos(a) * r_, math.sin(a) * r_) for a, r_ in ((pi / 2 + i * pi / 5, .13 if i % 2 == 0 else .055) for i in range(10))], .05, bs, loc=(wx, y - .06, 1.18), b=.008)
    [box((x, y, 1.96), (.13, .13, 2.27), g, b=.03) for x in (x0 + .03, x1 - .03) for y in (-.66, .66)]
    # çatı: kavisli
    pr = [(math.sin(a) * .98, math.cos(a) * .98 - .62) for a in np.linspace(-.95, .95, 15)]; prism(pr + [(x * .97, z - .11) for x, z in pr[::-1]], 1.95, rd, 'x', ((x0 + x1) / 2 + .02, 0, zt + .1), b=.03); box(((x0 + x1) / 2 + .02, -.8, zt + .04), (1.98, .06, .1), cr, b=.02)
    # kömürlük
    box((1.95, 0, .95), (.2, .9, .4), dk_(), b=.03)
    # silindir ve arka tekerlekler
    cyl((-1.45, -.66, .62), .2, .56, g2, (0, 90, 0), .04); [cyl((x, -.66, .62), .21, .05, bs, (0, 90, 0), .01) for x in (-1.7, -1.2)]
    for x, r in ((-1.62, .34), (-.62, .55), (.62, .55), (1.5, .34)):
        with G(x, .52, r): wheel(r, '#8E2B26', 10)
def dk_(): return c_('#5A3A26')
def cabin():
    """Kabinin içi: pencerenin arkasında görünen karanlık bölüm."""
    box((1.05, .5, 2.0), (1.5, .06, 1.6), M('#2C4A44', .8), b=0); box((1.05, 0, 1.45), (1.5, 1.2, .06), M('#2C4A44', .8), b=0); cyl((.55, .35, 2.0), .1, .5, brass(), (0, 0, 0)); cyl((.55, .3, 2.3), .16, .06, brass(), (90, 0, 0)); 
def driver(face='smile', L=(-.5, -.42, .62), Rr=(.5, -.42, .62), **k):
    """Makinist: kasketli, atkılı kadın. Pencereden dışarı eğilir; pervazın altı görünmez (holdout), resmi lokomotifin üstüne çizilir."""
    def cap():
        n = c_('#2C4A78'); lathe([(0, .36), (.46, .36), (.49, .41), (.48, .50), (.56, .62), (.47, .76), (.2, .82), (0, .82)], n); torus((0, 0, .46), .485, .035, brass()); prism([(math.sin(a) * .47, -math.cos(a) * .47 - .06) for a in np.linspace(-1.05, 1.05, 13)] + [(.0, -.25)], .05, M('#1E3152', .3), 'z', (0, .02, .39), .015); ball((0, -.49, .57), .07, brass(), (1, .5, 1), seg=16)
    with G(1.06, -.62, .60, 0, .84):
        person(hat=cap, hair='bob', hc='red', girl=True, face=face, shirt='#2F6FC4', pants='#2C4A78', skin='a', h=1.0, sleeve=1, L=L, Rr=Rr, **{**dict(reach=.95), **k}); torus((0, -.02, 1.36), .2, .085, M('#F6BE2C', .85)); line([(.12, -.24, 1.34), (.2, -.36, 1.18), (.24, -.4, .98)], [.09, .1, .08], M('#F6BE2C', .85))
    h = box((1.06, -.6, .55), (3, 2.4, 2.1), '#000000', b=0); h.is_holdout = True
POSES = dict(idle=dict(tilt=3), blink=dict(face='sleep', tilt=3), talk=dict(face='open', tilt=-4, nod=-2), happy=dict(face='laugh', L=(-.72, -.25, 1.75), Rr=(.72, -.25, 1.75), reach=1.15, tilt=-3), oops=dict(face='open', L=(-.40, -.46, 1.5), Rr=(.40, -.46, 1.5), tilt=8))

# ---- bekçi vagonu: gezinti vagonu, içinde yolcular; x 0..VW -------------------
VW = 3.0
def van(front):
    rd, cr, bs = c_('#D8413A'), c_('#FFF3DA'), brass(); L = VW; dk = dk_()
    if not front:
        box((L / 2, 0, .44), (L - .04, .9, .16), dk, b=.04); box((L / 2, 0, .56), (L - .04, 1.3, .1), raw('#C98B4E'), b=.02); box((L / 2, .62, 1.0), (L - .02, .1, .9), rd, b=.04); box((L / 2, .62, 1.48), (L + .04, .17, .09), cr, b=.03)
        for x in (.06, L - .06): box((x, 0, .95), (.12, 1.24, .8), rd, b=.04)
        [cyl((x, .6, 2.25), .045, 1.55, bs) for x in (.12, L - .12)]
        for x in (.62, L - .62):
            with G(x, .5, .38): wheel(.38, '#8E2B26')
            cyl((x, 0, .38), .05, 1.0, IRON(), (90, 0, 0))
        return
    box((L / 2, YF, 1.0), (L - .02, .12, .98), rd, b=.05); box((L / 2, YF, 1.52), (L + .04, .19, .1), cr, b=.03); [box((x, YF - .07, 1.0), (.5, .05, .62), c_('#B93630'), b=.03) for x in (.5, L - .5)]
    cyl((L / 2, YF - .08, 1.0), .5, .08, bs, (90, 0, 0), .03); cyl((L / 2, YF - .13, 1.0), .43, .06, M('#FFF9EA', .6), (90, 0, 0), .02)
    [box((x, YF + .02, .43), (.3, .1, .26), dk, b=.03) for x in (.62, L - .62)]; [cyl((x, -.6, 2.25), .045, 1.55, bs) for x in (.12, L - .12)]
    # çizgili tente
    n = 10
    for i in range(n):
        x = -.18 + (i + .5) * (L + .36) / n; a = [(math.sin(t) * .95, math.cos(t) * .95 + 2.42) for t in np.linspace(-.92, .92, 11)]; prism(a + [(u * .97, z - .07) for u, z in a[::-1]], (L + .36) / n + .002, c_('#FFF3DA' if i % 2 else '#D8413A'), 'x', (x, 0, 0), .004); prism([((L + .36) / n / 2, 0), (-(L + .36) / n / 2, 0), (-(L + .36) / n / 2 * .8, -.14), (0, -.2), ((L + .36) / n / 2 * .8, -.14)], .04, c_('#FFF3DA' if i % 2 else '#D8413A'), loc=(x, -.77, 2.98), b=.008)
    ball((L / 2, 0, 3.42), .09, bs, seg=16)
    # arka fener
    cyl((L + .08, -.45, 1.75), .1, .2, IRON()); ball((L + .1, -.45, 1.75), .09, M('#FF5A4A', .3, emit=1.0), seg=16)
