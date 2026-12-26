"""Yolcular, araba, sürprizler, uçak, etiketler, başlık."""
from things import *
import wk
SKIN.update(bear='#A8683A', penguin='#2B3550', robot='#C6D3DE', alien='#8FD94F', suit='#F4F6FA')
def ears(c, inner, r=.17):
    for s in (-1, 1): ball((s * .36, .05, .4), r, c, (1, .6, 1)); ball((s * .36, -.05, .4), r * .6, inner, (1, .5, 1))
# ---- başlıklar (baş merkezinde çizilir, yarıçap .5, yüz -Y) ----------------
def h_tourist():
    st = M('#F0D08A', .8); lathe([(0, .62), (.3, .6), (.44, .5), (.48, .3), (.86, .2), (.9, .23), (.5, .36), (.0, .64)], st); torus((0, 0, .33), .47, .055, M('#E8433A', .7))
    for s in (-1, 1): ball((s * .19, -.45, .04), .15, M('#23252E', .12, coat=1), (1.05, .35, .85))
    line([(-.06, -.5, .07), (0, -.52, .08), (.06, -.5, .07)], .022, '#23252E')
def h_chef():
    w = M('#FFFFFF', .85); lathe([(0, .3), (.46, .3), (.47, .62), (0, .62)], w); [ball((math.cos(a) * .3, math.sin(a) * .3, .78), .27, w, seg=24) for a in np.linspace(0, 2 * pi, 6, endpoint=False)]; ball((0, 0, .9), .32, w)
def h_astro():
    w = M('#F4F6FA', .3, coat=.6); wk._cap(.62, w, .33, -.5, -.6, .05); torus((0, -.30, .02), .46, .065, M('#FF7A0A', .35, coat=.5), (84, 0, 0)).scale = (1, 1.0, 1); [cyl((s * .64, 0, 0), .16, .1, M('#1F62DE', .35), (0, 90, 0), .03) for s in (-1, 1)]; line([(.5, .1, .4), (.62, .1, .62), (.64, .1, .8)], .022, '#8D97A3'); ball((.64, .1, .84), .06, M('#E3261F', .3))
def h_pirate():
    k = M('#23252E', .8); lathe([(0, .7), (.3, .66), (.44, .46), (.48, .26), (0, .26)], k)
    prism([(-.82, .26), (-.6, .62), (-.25, .82), (0, .86), (.25, .82), (.6, .62), (.82, .26), (.4, .34), (0, .37), (-.4, .34)], .12, k, loc=(0, -.36, 0), b=.04); prism(SHAPE['star'](.17), .05, M('#FFD35A', .35, .6), loc=(0, -.44, .58), b=.01)
    ball((-.175, -.44, .03), .13, k, (1, .35, 1)); line([(-.3, -.4, .1), (-.05, -.49, .16), (.3, -.38, .27)], .022, k)
def h_king():
    g = M('#F2B233', .22, .95); lathe([(.4, .3), (.45, .3), (.47, .46), (.42, .46)], g); [(prism([(-.12, 0), (.12, 0), (0, .3)], .05, g, loc=(math.sin(a) * .44, -math.cos(a) * .44, .44), b=.012), ball((math.sin(a) * .45, -math.cos(a) * .45, .76), .065, M(('#E3261F', '#1F62DE', '#23A346')[i % 3], .2, coat=1), seg=16)) for i, a in enumerate(np.linspace(0, 2 * pi, 7, endpoint=False))]; torus((0, 0, .3), .445, .05, M('#FFFFFF', .9))
def h_bear():
    b = M(SKIN['bear'], .9); ears(b, M('#E9B98A', .9), .2); ball((0, -.43, -.13), .22, M('#F0CFA4', .9), (1.15, .75, .85)); ball((0, -.62, -.05), .075, '#2A1C18', (1.25, .8, .8))
def h_penguin():
    for s in (-1, 1): ball((s * .17, -.1, .02), .4, M('#FFFFFF', .7), (.72, 1.0, .95))
    ball((0, -.1, -.14), .4, M('#FFFFFF', .7), (1.05, 1.02, .8)); prism([(-.15, .06), (.15, .06), (0, -.16)], .28, M('#FF9A1F', .4), loc=(0, -.56, -.04), b=.045)
    for s in (-1, 1): ball((s * .175, -.505, .09), .06, '#2A1C18', (.9, .5, 1.2)); ball((s * .175 + .018, -.53, .12), .018, '#FFFFFF')
    r = M('#E3261F', .9); lathe([(.0, .64), (.3, .6), (.47, .42), (.5, .24), (0, .24)], r); torus((0, 0, .25), .47, .08, M('#FFFFFF', .95)); ball((0, 0, .72), .15, M('#FFFFFF', .95))
def h_robot():
    g = M('#C6D3DE', .28, .55, coat=.4); box((0, -.03, .02), (1.02, 1.06, .84), g, b=.14); box((0, -.55, .02), (.84, .06, .62), M('#1B2F52', .15, coat=1), b=.06)
    for s in (-1, 1): cyl((s * .55, 0, .02), .15, .12, M('#FF7A0A', .35), (0, 90, 0), .03); ball((s * .2, -.585, .12), .09, M('#8AF3FF', .4, emit=.7), (1, .3, 1.15))
    line([(0, 0, .42), (0, 0, .6), (0, 0, .74)], .03, '#8D97A3'); ball((0, 0, .8), .09, M('#E3261F', .3, emit=.4))
def robot_mouth(face):
    c = M('#8AF3FF', .4, emit=.7)
    if face == 'laugh': prism([(-.2, .04), (.2, .04), (.12, -.1), (-.12, -.1)], .03, c, loc=(0, -.59, -.1), b=.01)
    elif face == 'open': ball((0, -.585, -.12), .07, c, (1.2, .3, 1))
    else: line([(-.16, -.59, -.17), (0, -.59, -.1), (.16, -.59, -.17)], .024, c)
def h_alien():
    a = M(SKIN['alien'], .5)
    for s in (-1, 1): line([(s * .2, 0, .42), (s * .3, 0, .62), (s * .4, -.02, .8)], .035, a); ball((s * .42, -.02, .86), .1, M('#FF8CC6', .3, emit=.3))
    ball((0, -.44, .2), .115, M('#FFFFFF', .3), (1, .5, 1)); ball((0, -.5, .2), .062, '#2A1C18', (1, .5, 1.1)); ball((.02, -.535, .23), .018, '#FFFFFF')
def h_grandpa(): lathe([(0, .55), (.3, .52), (.47, .36), (.52, .27), (0, .27)], M('#7A5A3A', .9)); ball((0, -.36, .3), .3, M('#7A5A3A', .9), (1.2, .85, .2))
WHO = dict(
    grandpa=dict(h=1.05, hair='bald', hc='white', beard='moustache', glasses=True, old=True, shirt='#FFFFFF', coat='#3E7F6B', pants='#4A4F6A', shoes='#5A3420', build=1.14, collar='#FFFFFF', tie='#E3261F', sleeve=1, hat=h_grandpa),
    tourist=dict(h=.95, hair='short', hc='blond', shirt='#19A7B8', pants='#F0D9A8', shoes='#B5703A', build=1.12, hat=h_tourist),
    chef=dict(h=1.0, hair='short', hc='black', beard='moustache', shirt='#FFFFFF', pants='#4A5A78', shoes='#23252E', build=1.25, sleeve=1, hat=h_chef, skin='b'),
    astro=dict(h=.98, hair=None, skin='c', shirt='#F4F6FA', pants='#F4F6FA', shoes='#FF7A0A', build=1.2, sleeve=1, hands='#FF7A0A', belt='#1F62DE', hat=h_astro),
    pirate=dict(h=.98, hair='short', hc='red', beard='beard', shirt='#FFFFFF', pants='#7A2E2A', shoes='#23252E', build=1.1, sleeve=1, belt='#23252E', hat=h_pirate),
    king=dict(h=.92, hair='bob', hc='grey', beard='beard', shirt='#6F2BC4', pants='#4A1C8A', shoes='#F2B233', build=1.25, sleeve=1, belt='#F2B233', hat=h_king),
    bear=dict(h=.86, hair=None, skin='bear', shirt='#A8683A', pants='#A8683A', shoes='#8A5230', build=1.3, sleeve=1, hands='#8A5230', hat=h_bear),
    penguin=dict(h=.62, hair=None, skin='penguin', shirt='#2B3550', pants='#2B3550', shoes='#FF9A1F', build=1.3, sleeve=1, hands='#2B3550', hat=h_penguin),
    robot=dict(h=.9, hair=None, skin='robot', shirt='#C6D3DE', pants='#7A8AA0', shoes='#FF7A0A', build=1.15, sleeve=1, hands='#FF7A0A'),
    alien=dict(h=.8, hair=None, skin='alien', shirt='#B9A2F5', pants='#B9A2F5', shoes='#5A3AA8', build=1.05, sleeve=1, belt='#FFD35A', hat=h_alien))
# yüzleri kendi başlığında çizilenler: wk'nin gözü ve ağzı altta kalır
POSE = dict(
    ask=dict(face='sad', L=(-.36, -.44, .93), Rr=(.36, -.44, .93), reach=.95, tilt=7),
    talk=dict(face='open', L=(-.95, -.3, .85), Rr=(.4, -.35, .5), reach=1.0, tilt=-6, turn=-10),
    oops=dict(face='sad', L=(-.85, -.42, .52), Rr=(.85, -.42, .52), reach=1.0, tilt=-9),
    happy=dict(face='laugh', L=(-.74, -.1, 1.5), Rr=(.74, -.1, 1.5), reach=1.0),
    hug=dict(face='laugh', L=(-.62, -1.0, .55), Rr=(.62, -1.0, .55), reach=1.2, tilt=5))
def traveller(who, pose):
    k = {**WHO[who], **POSE[pose]}; k['nod'] = -11; h = k['h']; hat = k.get('hat'); T = .74 * (.75 + .25 * h); hip = .72 * h + .02 - .05; bw = k['build']
    if who == 'robot': k['hat'] = lambda: (h_robot(), robot_mouth(k['face']))
    person(**k)
    with G(0, 0, hip, k.get('turn', 0)):
        fr = -.335 * bw
        if who == 'tourist':
            r = random.Random(4)
            for a in np.linspace(-1.5, 1.5, 6):
                for z in (.16, .42): prism(SHAPE['flower'](.1), .02, M(r.choice(['#FFFFFF', '#FFD35A', '#FF8CC6']), .7), loc=(math.sin(a + z) * .325 * bw, -math.cos(a + z) * .335 * bw, z), b=.004).rotation_euler = (0, 0, a + z)
            box((0, fr - .1, .3), (.36, .18, .24), M('#23252E', .4), b=.05); cyl((0, fr - .23, .3), .09, .1, M('#8D97A3', .2, .8), (90, 0, 0), .02); ball((0, fr - .28, .3), .06, M('#5BC0EB', .1, coat=1), (1, .3, 1)); line([(-.17, fr - .05, .4), (-.24, -.2, T - .08), (-.15, .1, T + .03)], .02, '#5A3420'); line([(.17, fr - .05, .4), (.24, -.2, T - .08), (.15, .1, T + .03)], .02, '#5A3420')
        if who == 'chef': [ball((s * .1, fr - .005 + (z > .4) * .05, z), .035, '#23252E', seg=10) for s in (-1, 1) for z in (.14, .3, .46)]; torus((0, -.02, T - .01), .2, .07, M('#E3261F', .8)); prism([(-.05, 0), (.05, 0), (.1, -.2), (-.02, -.24)], .04, M('#E3261F', .8), loc=(.03, -.27, T - .05), b=.01)
        if who == 'astro': box((0, fr - .02, .34), (.42, .12, .26), M('#C6D3DE', .4), b=.04); [ball((x, fr - .1, .36), .035, M(c, .3, emit=.3), seg=10) for x, c in ((-.12, '#E3261F'), (0, '#FFD35A'), (.12, '#23A346'))]; box((0, .42 * bw, .35), (.6, .3, .75), M('#C6D3DE', .4), b=.1)
        if who == 'pirate': [torus((0, 0, z), .338 * bw - (z > .4) * .02, .035, M('#E3261F', .85)) for z in (.2, .34, .47)]; box((0, fr - .03, .1), (.16, .05, .13), M('#F2B233', .25, .9), b=.02)
        if who == 'king':
            A = np.array([[(math.sin(a) * (.36 + .28 * v) * bw * 1.02, math.cos(a) * (.34 + .3 * v) * bw + .04, T - .08 - v * (T + h * .6)) for v in np.linspace(0, 1, 12)] for a in np.linspace(-1.75, 1.75, 30)]); o = kit.grid('cape', A, M('#D4202A', .85)); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .05
            torus((0, 0, T - .04), .27, .09, M('#FFFFFF', .95)); [ball((math.sin(a) * .3, -math.cos(a) * .33, T - .04), .03, '#23252E', seg=8) for a in (-.8, -.3, .3, .8)]
        if who == 'bear': ball((0, -.13 * bw, .3), .3 * bw, M('#F0CFA4', .9), (.85, .78, 1.0)); torus((0, -.02, T + .0), .24, .1, M('#1F62DE', .95)); box((.17, -.36, T - .26), (.18, .09, .42), M('#1F62DE', .95), (-8, 8, 0), .04); [box((.17 + .03 * i, -.38 + .01 * i, T - .2 - .13 * i), (.19, .1, .05), M('#FFFFFF', .95), (-8, 8, 0), .015) for i in (0, 1)]
        if who == 'penguin': ball((0, -.13 * bw, .3), .31 * bw, M('#FFFFFF', .7), (.88, .8, 1.05)); [prism([(0, 0), (s * .2, .1), (s * .2, -.1)], .07, M('#E3261F', .6), loc=(0, -.36, T - .07), b=.02) for s in (-1, 1)]; ball((0, -.38, T - .07), .06, M('#E3261F', .6))
        if who == 'robot': box((0, -.02, .32), (.86, .62, .72), M('#C6D3DE', .28, .55, coat=.4), b=.1); box((0, -.34, .34), (.54, .05, .4), M('#1B2F52', .3), b=.03); [ball((-.15 + i * .15, -.38, .42), .045, M(c, .3, emit=.5), seg=12) for i, c in enumerate(('#E3261F', '#FFD35A', '#23A346'))]; [box((-.15 + i * .1, -.375, .25), (.06, .02, .08 + .05 * (i % 3)), M('#7DF0FF', .4, emit=.8), b=.004) for i in range(4)]
        if who == 'alien': prism(SHAPE['star'](.15), .05, M('#FFD35A', .35), loc=(0, fr - .02, .34), b=.012)
def arms(who):
    """Kucaklamada çantanın önüne gelen iki el ve kol."""
    traveller(who, 'hug'); dg = bpy.context.evaluated_depsgraph_get()
    for o in bpy.data.objects:
        if o.type not in ('MESH', 'CURVE'): continue
        e = o.evaluated_get(dg); me = e.to_mesh(); a = np.empty(len(me.vertices) * 3, 'f4'); me.vertices.foreach_get('co', a); W = np.array(o.matrix_world); p = a.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]; e.to_mesh_clear(); o.is_holdout = not (p[:, 1].min() < -.9)
def trolley():
    """Kırmızı oyuncak bavul arabası; çanta ortasında durur (üst z=.5)."""
    r, y, k, ch = M('#E3432F', .35, coat=.6), M('#FFC928', .35, coat=.6), M('#23252E', .5), M('#D6DEE6', .2, .9)
    box((0, 0, .42), (2.5, 1.5, .16), r, b=.07); box((0, 0, .505), (2.2, 1.2, .02), M('#8A2A22', .9), b=.005)
    for sx in (-1, 1):
        for sy in (-1, 1): cyl((sx * .95, sy * .62, .18), .18, .16, k, (0, 90, 0), .04); cyl((sx * .95, sy * .62, .18), .08, .18, y, (0, 90, 0), .02)
        line([(sx * 1.08, .66, .45), (sx * 1.08, .78, 1.3), (sx * 1.0, .9, 2.2)], .06, ch)
    line([(-1.0, .9, 2.2), (0, .93, 2.24), (1.0, .9, 2.2)], .1, y); box((0, .84, 1.5), (1.7, .06, .5), y, (8, 0, 0), .04); prism(SHAPE['star'](.17), .04, r, loc=(0, .78, 1.5), b=.01)
def duck():
    y = M('#FFD12E', .35, coat=.4); ball((0, 0, .3), .36, y, (1, 1.15, .82)); ball((0, -.2, .74), .25, y); ball((0, -.46, .7), .1, M('#FF7A0A', .4), (1.3, 1, .55)); ball((0, .4, .42), .13, y, (1, 1.2, .8), (30, 0, 0)); [ball((s * .1, -.4, .82), .035, '#23252E', seg=12) for s in (-1, 1)]; [ball((s * .33, .02, .36), .19, y, (.4, 1.1, .7)) for s in (-1, 1)]
def balloon(c): m = M(c, .18, coat=1); ball((0, 0, 1.1), .5, m, (1, 1, 1.16)); lathe([(0, .1), (.08, 0), (0, -.02)], m, loc=(0, 0, .47)); line([(0, 0, .47), (.06, 0, .1), (-.05, 0, -.3), (.04, 0, -.7)], .014, '#FFFFFF')
def beach():
    cs = ['#E3261F', '#FFFFFF', '#1F62DE', '#FFFFFF', '#FFC928', '#FFFFFF']
    for i in range(6): A = np.array([[(math.sin(v) * math.cos(u) * .5, math.sin(v) * math.sin(u) * .5, math.cos(v) * .5) for v in np.linspace(0, pi, 24)] for u in np.linspace(i * pi / 3, (i + 1) * pi / 3, 10)]); o = kit.grid('b', A, M(cs[i], .3, coat=.5)); o.rotation_euler = (.6, .4, 0)
def teddy(): 
    t, l = M('#B9743A', .9), M('#F0D2A4', .9); ball((0, 0, .36), .36, t); ball((0, 0, .9), .3, t); [ball((s * .22, 0, 1.14), .11, t, seg=14) for s in (-1, 1)]; ball((0, -.27, .84), .12, l, seg=16); ball((0, -.38, .88), .045, '#2A1C18', seg=10); [ball((s * .11, -.27, .98), .035, '#2A1C18', seg=10) for s in (-1, 1)]; [ball((s * .38, -.12, .55), .15, t, seg=16) for s in (-1, 1)]; [ball((s * .22, -.26, .1), .16, t, seg=16) for s in (-1, 1)]
def tag(c):
    """Bavul etiketi: altın ya da gümüş."""
    m, d = M(c, .22, .95), M('#C62F2A', .6); pts = [(-.42, -.7), (.42, -.7), (.5, -.62), (.5, .42), (.26, .72), (-.26, .72), (-.5, .42), (-.5, -.62)]
    with G(0, 0, 0, 0, 1, ry=14): wk_prism(pts, .12, m, b=.04); cyl((0, -.03, .47), .1, .14, M('#3A2A20', .7), (90, 0, 0), .01); torus((0, -.07, .47), .12, .03, m, (90, 0, 0)); prism(SHAPE['star'](.33), .06, M('#FFF6D8' if 'F2' in c else '#FFFFFF', .3, .5), loc=(0, -.08, -.12), b=.015); line([(0, -.05, .5), (-.12, -.12, .85), (.1, 0, 1.05), (.18, .06, .85), (0, .05, .52)], .035, d)
def jet(c='#E3432F'):
    """Pencerelerin dışında kalkan küçük oyuncak uçak: burnu sağda."""
    w, m, b = M('#FFFFFF', .25, coat=.8), M(c, .3, coat=.7), M('#5BC0EB', .1, coat=1)
    with G(0, 0, 0, 0): ball((0, 0, 0), 1, w, (2.3, .62, .66)); ball((-1.5, 0, .1), .5, w, (2.2, .6, .7)); ball((1.62, 0, .2), .42, b, (.75, .95, .55)); [ball((.95 - i * .5, -.57, .14), .12, b, (1, .4, 1), seg=18) for i in range(6)]
    prism([(-2.6, .2), (-1.7, .2), (-2.3, 1.5), (-2.9, 1.5)], .16, m, b=.06); prism([(-.7, 0), (.6, 0), (-.6, -2.0), (-1.2, -2.0)], .12, m, 'z', b=.05); prism([(-2.5, 0), (-1.8, 0), (-2.4, -.9), (-2.8, -.9)], .1, m, 'z', (0, 0, .25), .04); cyl((.0, -1.0, -.25), .2, .62, m, (0, 90, 0), .06); cyl((.32, -1.0, -.25), .15, .04, '#23252E', (0, 90, 0), .01); torus((-.2, 0, 0), .62, .05, m, (0, 90, 0))
# ---- son sahne: iki katlı tombul uçak; pencereler deliktir, yolcular arkadan görünür
PW = [(x, z) for z in (1.42, -.62) for x in (-3.55, -1.7, .15, 2.0, 3.85)]; PR = .74
def plane():
    w, m, n = M('#EDF1F8', .3, coat=.6), M('#E3432F', .32, coat=.6), M('#1F62DE', .3, coat=.6)
    prof = lambda x: max(0, 1 - min(1, max(0, (x - 3.4) / 3.6)) ** 2.3) ** .5 if x > 3.4 else (1 - .62 * max(0, (-3.9 - x) / 3.6) ** 1.5)
    xs = np.concatenate([np.linspace(-7.5, -3.9, 14), np.linspace(-3.6, 3.4, 26), 3.4 + 3.6 * np.sin(np.linspace(.08, pi / 2, 18))])
    A = np.array([[(x, math.cos(a) * 2.0 * max(prof(x), .012), .35 + (.5 * max(0, (-3.9 - x) / 3.6)) + math.sin(a) * 2.75 * max(prof(x), .012)) for a in np.linspace(0, 2 * pi, 97)] for x in xs]); body = kit.grid('body', A, w)
    body.data.materials.append(m)
    for p in body.data.polygons:
        if p.index % 96 in range(61, 83): p.material_index = 1
    for x, z in PW:
        yy = -2.0; k = cyl((x, yy + .15, z), PR + .02, .6, w, (90, 0, 0), .001, seg=64); k.is_holdout = True; k.visible_shadow = k.visible_glossy = k.visible_diffuse = False   # pencere: saydam delik
        torus((x, yy - .02, z), PR + .06, .1, n if z > 0 else M('#FFC928', .3, coat=.6), (90, 0, 0))
    ball((5.62, 0, 1.35), 1.05, M('#5BC0EB', .08, coat=1), (.82, 1.56, .72), (0, 24, 0))                       # pilot camı
    prism([(-7.7, .9), (-5.7, 1.6), (-6.9, 5.4), (-8.6, 5.4)], .34, m, b=.12); prism(SHAPE['star'](.62), .06, M('#FFC928', .3, coat=.6), loc=(-7.35, -.2, 3.9), b=.02)
    prism([(-1.4, 0), (1.5, 0), (-.6, -4.2), (-2.2, -4.2)], .3, m, 'z', (0, -1.6, -1.55), .12); prism([(-7.3, 0), (-5.9, 0), (-7.0, -2.4), (-8.0, -2.4)], .22, m, 'z', (0, -.3, 1.35), .09)
    cyl((.0, -3.5, -2.15), .58, 1.9, n, (0, 90, 0), .14); torus((.95, -3.5, -2.15), .5, .1, M('#FFFFFF', .3), (0, 90, 0)); cyl((.94, -3.5, -2.15), .42, .06, '#23252E', (0, 90, 0), .02); ball((1.0, -3.5, -2.15), .16, M('#FFC928', .3))
    on = lambda x, z: (x, -2.0 * prof(x) * math.sqrt(max(0, 1 - ((z - .35) / 2.75 / prof(x)) ** 2)) - .03, z); line([on(4.95 + q * .3, -.55 - .42 * math.sin(pi * (.12 + q * .19))) for q in range(5)], .075, '#7A1D16'); ball(on(5.0, -.5), .13, '#F59AA2', (1, .5, 1))   # gülümseme
    ch = M('#D6DEE6', .25, .85)                                                                          # üstte bagaj ızgarası
    for y in (-1.0, 1.0): line([(-5.4, y, 3.35), (0, y, 3.35), (4.4, y, 3.35)], .08, ch); [line([(x, y, 2.6), (x, y, 3.0), (x, y, 3.35)], .06, ch) for x in (-5.0, -2.6, -.2, 2.0, 4.0)]
def cloud_(k):
    r = random.Random(k); m = M('#FFFFFF', .95)
    for i in range(9): x = (i - 4) * .42; q = .62 * (1 - (abs(i - 4) / 5.6) ** 2) + r.uniform(-.05, .08); ball((x, r.uniform(-.12, .12), q * .55), q, m, (1.1, .9, .95))
    ball((0, 0, .1), .5, m, (3.6, .9, .55))
def logo():
    f = bpy.data.fonts.load(os.environ['CORBEN'])
    def t(s, x, z, sz, c, y, off, ex): o = text(s, (x, y, z), sz, c, d=ex); o.data.font = f; o.data.offset = off; o.data.bevel_depth = .035; o.data.bevel_resolution = 3; o.data.space_character = 1.03
    for y, off, c, ex in ((.2, .085, wood('#1B2F52', .35, .6), .14), (0, 0, None, .12)): t('Lost', -1.0, .84, 1.95, c or wood('#FFD24A', .28, .8, .05), y, off, ex); t('Luggage', 0, -.8, 1.95, c or wood('#FF7F6E', .28, .8, .05), y, off, ex)
    with G(2.35, -.1, .08, 0, .92): 
        with G(0, 0, 0, -14, 1, ry=9): [mark(*a) for a in [(('star', 'heart', 'flower')[i], 'yellow', r, x, y, z) for i, (r, x, y, z, rx) in enumerate(suitcase('green'))]]
SPR = {**{f'{w}_{p}': ((lambda w=w, p=p: traveller(w, p)), 3.0, 3.75, 1.62, 26, True) for w in WHO for p in POSE}, **{f'{w}_arms': ((lambda w=w: arms(w)), 3.0, 3.75, 1.62, 26, False) for w in WHO}}
PROP = dict(trolley=(trolley, 3.4, 3.4, 1.05, 36, True), duck=(duck, 1.4, 1.6, .5, 20, False), balloon_red=(lambda: balloon('#E3261F'), 1.3, 2.7, .55, 10, False), balloon_blue=(lambda: balloon('#2C8BF0'), 1.3, 2.7, .55, 10, False), balloon_yellow=(lambda: balloon('#FFC928'), 1.3, 2.7, .55, 10, False), ball=(beach, 1.2, 1.2, 0, 10, False), teddy=(teddy, 1.4, 1.7, .6, 16, False),
    jet_red=(lambda: jet('#E3432F'), 6.4, 3.4, 0, 14, False), jet_blue=(lambda: jet('#1F62DE'), 6.4, 3.4, 0, 14, False), jet_green=(lambda: jet('#23A346'), 6.4, 3.4, 0, 14, False), tag_gold=(lambda: tag('#F2B233'), 1.6, 2.1, .18, 6, False), tag_silver=(lambda: tag('#C9D3DC'), 1.6, 2.1, .18, 6, False), cloud1=(lambda: cloud_(1), 5.2, 2.2, .3, 8, False), cloud2=(lambda: cloud_(5), 5.2, 2.2, .3, 8, False))
BIG = dict(plane=(plane, 17.4, 10.6, 1.0, 7, False)); LOGO = dict(logo=(logo, 9.6, 5.4, .2, 6, False))
def run(job, out, k, n, only, todo):
    for name, (f, w, h, z, el, sh) in dict(folk=SPR, props=PROP, plane=BIG, logo=LOGO)[job].items():
        p = f'{out}/{name}.png'
        if only and not any(o in name for o in only) or not todo(p): continue
        s = frame(w, h, k, n); f()
        if sh: floor_shadow()
        light(); cam(0, 0, z, w, el); shot(s, p)
