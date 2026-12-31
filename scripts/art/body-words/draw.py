"""Body Words çizimleri (bpy 5.x): TITAN=titan.ttf python draw.py CIKTI [örnek] [ad,ad]
Çocukların gövdesi Crazy Weather'dandır (scripts/art/crazy-weather/kids.py); burada yalnız orada olmayanlar çizilir:
arkadan baş ve ayak, dirseği bükük kol, dişleri tek tek seçilen büyük ağız, kirpik, yara bandı, logo. Birim aynıdır: başın yarıçapı."""
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../crazy-weather', HERE + '/../achoo', HERE + '/../clock']
import kids
from kids import *
from mathutils import Matrix
def behind(f):
    """f'nin çizdiğini arkasını döndürür."""
    old = set(bpy.data.objects); f(); bpy.context.view_layer.update(); M_ = Matrix.Rotation(pi, 4, 'Z')
    for o in bpy.data.objects:
        if o not in old and not (o.parent and o.parent not in old): o.matrix_world = M_ @ o.matrix_world
def headback(k):
    m = tone(k); head(k); Z = HZ; cap(m[0], .55, .1, -.5)
    for r_, (z, L, n, d) in enumerate(((-.3, .34, 10, .0), (-.02, .42, 11, .035), (.3, .46, 11, .07), (.58, .46, 10, .105), (.82, .42, 7, .14))):   # ense: beş sıra tutam; üstteki alttakinin başını örter
        P = lambda a, z_, o: (math.sin(a) * math.sqrt(max(.04, 1 - z_ * z_)) * (1.05 + o), math.cos(a) * math.sqrt(max(.04, 1 - z_ * z_)) * (.98 + o), Z + z_ * (.97 + o))
        q = 1.42 if r_ > 2 else 1.12
        for i, a in enumerate(np.linspace(-q, q, n)): lock(m[(i * 2 + r_) % 3], P(a, z + .12, d - .06), P(a + .1, z - L, d + .02), .19, .05)
    for i, x in enumerate(np.linspace(-.6, .6, 6)): lock(m[(i + 1) % 3], (x, .1, Z + 1.0 - .3 * x * x), (x * 1.15 + .2, .2, Z + 1.3 - .35 * x * x), .17, .06)
WE, WF = -.6, -118       # dirseğin yeri, önkolun açısı
def armwave(k):
    s = SKIN[k][0]; up = pill([(0, 0, -.02), (0, 0, -.3), (0, 0, WE)], [.2, .172, .165], s); lo = [*pill([(0, 0, -.45), (0, 0, -.82)], [.165, .135], s), *hand_(0, s)]; bpy.context.view_layer.update()
    T_ = Matrix.Translation((0, 0, WE)) @ Matrix.Rotation(math.radians(WF), 4, 'Y') @ Matrix.Scale(-1, 4, (1, 0, 0)) @ Matrix.Translation((0, 0, .45))
    for o in lo: o.matrix_world = T_ @ o.matrix_world
    ap(); fuse(up + lo, vinyl(s, .45, .15), .014, 4)
def mouthbig():
    lip, dark, tooth, tongue = vinyl('#D4626B', .32, .45), M('#5A1019', .75), M('#FFFDF6', .16, coat=.9), M('#F0808C', .38, coat=.45)
    top = [(x, .115 + .035 * math.cos(x * 9) * (abs(x) < .35) - .03) for x in np.linspace(-.36, .36, 15)]; low = [(math.cos(a) * .36, .08 + math.sin(a) * .37) for a in np.linspace(2 * pi, pi, 28)][1:-1]; P = top + low
    prism(P, .05, dark, loc=(0, .06, 0), b=.01); C = [(x, 0, z) for x, z in P]; r = [.045 + .016 * (z < -.1) for x, z in P]; line(C + C[:2], r + r[:2], lip, 8); [ball((q * .357, 0, .082), .043, lip) for q in (-1, 1)]
    for i, x in enumerate((-.235, -.145, -.05, .05, .145, .235)): w = (.04, .043, .046, .046, .043, .04)[i]; h = (.085, .105, .115, .115, .105, .085)[i]; prism([(x - w, .07), (x + w, .07), (x + w * .92, .07 - h), (x - w * .92, .07 - h)], .05, tooth, loc=(0, .01, 0), b=.016)
    a = [ball((0, -.03 - .016 * i, -.155 - i * .018), .155 - .006 * i, '#FFFFFF', (1.1, .42, .62)) for i in range(6)]; ap(); fuse(a, tongue, .01, 10); line([(0, -.12, -.15), (0, -.168, -.195), (0, -.176, -.245)], [.003, .008, .003], M('#D8606E', .5), 6)
def lash():
    m = M('#2A1710', .45, coat=.4)
    for a, L, b in ((148, .15, 22), (128, .17, 14), (108, .16, 6), (88, .15, -2), (68, .13, -10), (48, .11, -16)):
        q = math.radians(a); p = Vector((math.cos(q) * .262, -.05, math.sin(q) * .302)); d = math.radians(a + b); e = p + Vector((math.cos(d) * L, -.03, math.sin(d) * L)); mid = (p + e) / 2 + Vector((math.cos(d - 1.57) * .02, -.01, math.sin(d - 1.57) * .02)); line([p, mid, e], [.021, .016, .004], m, 6)
def plaster():
    c = cloth('#F0567A', .7); 
    for i, r in enumerate((28, -28)): box((0, -.012 * i, 0), (.3, .03, .085), c, (0, r, 0), .02)
    [ball((x, -.045, z), .008, '#FFFFFF', seg=10) for x in (-.02, .02) for z in (-.02, .02)]
def logo():
    f = bpy.data.fonts.load(os.environ['TITAN']); dark = kids.vinyl('#23415C', .4, .4)
    def row(w, z0, size, K):
        L = []
        for i, ch in enumerate(w): o = text(ch, (0, 0, 0), size, vinyl(K[i], .22, .8), d=.13); o.data.font = f; o.data.bevel_depth = .06; o.data.bevel_resolution = 4; bpy.context.view_layer.update(); L.append((o, o.dimensions.x))
        T_ = sum(q + .1 for _, q in L); x = -T_ / 2
        for i, (o, q) in enumerate(L):
            o.location = (x + q / 2, 0, z0 + .1 * math.sin(i * 2.1)); o.rotation_euler = (pi / 2, math.radians((-6, 5, -3, 6, -5)[i % 5]), 0); b = text(o.data.body, (0, 0, 0), size, dark, d=.16); b.data.font = f; b.data.bevel_depth = .06; b.data.offset = .1; b.location = o.location + Vector((0, .24, 0)); b.rotation_euler = o.rotation_euler; x += q + .1
        return T_
    row('Body', 1.35, 2.6, ('#F2607A', '#FFC93C', '#5FC96B', '#4FB4F0'))
    def tag(w, h, r, d, c, y): P = [(sx * (w - r) + r * math.cos(a), sz * (h - r) + r * math.sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in np.radians(np.linspace(a0, a0 + 90, 10))]; prism(P, d, c, loc=(0, y, -1.2), b=.08)
    tag(3.75, 1.28, .62, .3, dark, .75); tag(3.62, 1.15, .55, .34, vinyl('#F2A93B', .3, .5), .6); tag(3.35, .9, .42, .34, vinyl('#FFF6E2', .5, .2), .45)
    row('Words', -1.17, 1.95, ('#FF8A3C', '#B07AF0', '#F2607A', '#4FB4F0', '#5FC96B'))
S = kids.S; S.clear()
B = (240, -1.4, 1.4, 1.95, 4.95)
S['headback_can'] = (lambda: behind(lambda: headback('can')), 300, -1.35, 1.35, 1.95, 4.75); S['feetback_can'] = (lambda: behind(lambda: feet('can')), 240, -.75, .75, -.1, .7)
for k in ('can', 'elif_'): S['armwave_' + k.strip('_')] = (lambda k=k: armwave(k), 300, -.35, 1.0, -1.0, .35)
S['mouthbig'] = (mouthbig, 900, -.46, .46, -.42, .2); S['lash'] = (lash, 400, -.4, .4, -.1, .52); S['plaster'] = (plaster, 500, -.2, .2, -.16, .16); S['logo'] = (logo, 200, -4.2, 4.2, -2.7, 3.3)
if __name__ == '__main__':
    out = os.path.abspath(sys.argv[1]); n = int(sys.argv[2]) if len(sys.argv) > 2 else 48; only = sys.argv[3].split(',') if len(sys.argv) > 3 else S; os.makedirs(out, exist_ok=True)
    for name in only: t = time.time(); shoot(out, name, 1, n); print(name, round(time.time() - t, 1), flush=True)
