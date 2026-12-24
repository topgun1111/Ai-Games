"""Saat kadranı, ibreler, güneş, ay, bulut, dişli, zil düğmesi, başlık. python sprites.py CIKTI FONT.ttf [fast] [only=a,b]"""
from town import *
from town import _m, _w
OUT, FONT = sys.argv[1], sys.argv[2]; FAST = 'fast' in sys.argv; ONLY = [a[5:].split(',') for a in sys.argv if a.startswith('only=')]
os.makedirs(OUT, exist_ok=True); J = {}
def job(res, ortho, aspect=1, spp=48):
    def d(f): J[f.__name__] = (f, res, ortho, aspect, spp); return f
    return d
def tx(s, x, z, size, c, y=-.1, d=.035, rot=0, bev=.012):
    o = text(s, (x, y, z), size, c, (90, 0, 0), d); o.data.font = bpy.data.fonts.load(FONT, check_existing=True); o.data.bevel_depth = bev; o.data.bevel_resolution = 3; o.rotation_euler = (pi / 2, math.radians(rot), 0); return o
def setup(res, ortho, aspect, spp):
    _m.clear(); _w.clear(); s = reset(round(res * aspect) // (3 if FAST else 1), res // (3 if FAST else 1), 14 if FAST else spp); s.view_settings.view_transform = 'Standard'; s.cycles.max_bounces = 5
    sky((.95, .97, 1.0), (.42, .36, .34), .75); area((-7, -11, 10), (0, 0, 0), 1500, 4.5, (1, .96, .9)); area((9, -8, 1), (0, 0, 0), 260, 5, (.85, .92, 1)); area((0, -3, 12), (0, 0, 0), 300, 3)
    c = kit.camera((0, -40, 0), (0, 0, 0), ortho=ortho * max(1, aspect)); return s
RED, BLUE = '#E8453C', '#1F6FC2'
def dial(b):
    dk = wood(NAVY, .3, .6)
    cyl((0, .25, 0), 3.2, .3, dk, (90, 0, 0), .1, seg=128); torus((0, .02, 0), 3.12, .14, brass(.2), (90, 0, 0)); torus((0, .0, 0), 2.7, .075, brass(.2), (90, 0, 0))
    for i in range(12):
        a = i / 12 * 2 * pi; ball((math.sin(a) * 2.91, .06, math.cos(a) * 2.91), .085, M('#FFD98A' if i % 3 else '#FF8C6B', .15, coat=1), (1, .7, 1), seg=20)
    cyl((0, .12, 0), 2.7, .12, M('#FFF6E4', .28, coat=.7), (90, 0, 0), .01, seg=128)
    if b:
        for s, c in ((1, '#CFEBDD'), (-1, '#FBD9C4')): prism([(0, -1.5)] + [(s * math.sin(t) * 1.5, -math.cos(t) * 1.5) for t in np.linspace(.0, pi, 48)] + [(0, 1.5)], .03, M(c, .4, coat=.4), loc=(0, .055, 0), b=.004)
        tx('past', .72, -.6, .56, M('#1F7A58', .35), .02, .012, 0, .004); tx('to', -.7, -.6, .62, M('#C4542A', .35), .02, .012, 0, .004)
        tx('half', 0, -1.24, .3, M(NAVY, .4), .03, .008, 0, .002); [tx('quarter', s * .98, .0, .3, M(NAVY, .4), .03, .008, 0, .002) for s in (1, -1)]
    else: torus((0, .055, 0), 1.45, .018, M('#E9C98A', .3), (90, 0, 0))
    ink = M('#1B2F52', .25, coat=.6)
    for i in range(60):
        a = i / 60 * 2 * pi; big = i % 5 == 0; r = 2.5
        o = box((math.sin(a) * r, .045, math.cos(a) * r), (.075 if big else .032, .03, .2 if big else .12), ink if big else M('#6E7A93', .4), b=.008); o.rotation_euler = (0, a, 0)
    for i in range(1, 13):
        a = i / 12 * 2 * pi; tx(str(i), math.sin(a) * 1.95 - (.03 if i in (10, 11, 12) else 0), math.cos(a) * 1.95 - .02, 1.14 if i < 10 else .98, ink, .02, .04)
@job(1200, 6.9)
def face_a(): dial(False)
@job(1200, 6.9)
def face_b(): dial(True)
def hand(L, w, c, tip):
    m = wood(c, .25, .8, .05); pts = [(-w * .55, -.42), (w * .55, -.42), (w * .5, 0), (w * .42, L - tip * 1.7)] + [(tip * .95, L - tip * 1.7), (0, L)] + [(-tip * .95, L - tip * 1.7), (-w * .42, L - tip * 1.7), (-w * .5, 0)]
    prism(pts, .12, m, loc=(0, -.05, 0), b=.045); prism([(-w * .12, .55), (w * .12, .55), (w * .1, L - tip * 2.3), (-w * .1, L - tip * 2.3)], .04, M('#FFFFFF', .4), loc=(0, -.12, 0), b=.01); cyl((0, -.05, 0), w * .8, .14, m, (90, 0, 0), .04)
@job(1200, 6.9)
def hour(): hand(1.72, .4, RED, .4)
@job(1200, 6.9)
def minute(): hand(2.42, .28, BLUE, .28)
@job(300, 1.2)
def hub():
    lathe([(0, .16), (.2, .14), (.3, .06), (.34, -.02), (.3, -.05), (0, -.05)], brass(.18)).rotation_euler = (pi / 2, 0, 0); ball((0, -.16, 0), .12, M(RED, .2, coat=.8), (1, .7, 1))
def face(r, sleepy=False, y=-.3):
    ink = '#5B2A1A'
    for s in (-1, 1):
        if sleepy: line([(s * .3 * r - .13 * r, y, .1 * r), (s * .3 * r, y - .02, .03 * r), (s * .3 * r + .13 * r, y, .1 * r)], .035 * r, ink)
        else: ball((s * .3 * r, y, .1 * r), .095 * r, ink, (.85, .5, 1.25)); ball((s * .3 * r + .03 * r, y - .06 * r, .16 * r), .03 * r, '#FFFFFF', seg=12)
        ball((s * .48 * r, y + .02, -.12 * r), .12 * r, '#F58A5B', (1, .25, .7), seg=20)
    line([(-.2 * r, y, -.16 * r), (-.1 * r, y - .02, -.26 * r), (0, y - .02, -.29 * r), (.1 * r, y - .02, -.26 * r), (.2 * r, y, -.16 * r)], .035 * r, ink)
@job(640, 5.2)
def sun_():
    m = wood('#FFC32E', .3, .6, .08); r = 1.25
    for i in range(12):
        a = i / 12 * 2 * pi; L = 1.0 if i % 2 == 0 else .62; o = prism([(-.27, 0), (.27, 0), (.04, L), (-.04, L)], .2, m if i % 2 == 0 else wood('#FF9A2E', .3, .6, .08), b=.05); o.rotation_euler = (0, a, 0); o.location = (math.sin(a) * 1.38, .1, math.cos(a) * 1.38)
    ball((0, 0, 0), r, m, (1, .32, 1)); face(r, y=-.4)
@job(640, 5.2)
def moon():
    m = wood('#F4E6B8', .35, .5, .1); r = 1.6
    pts = [(math.cos(a) * r, math.sin(a) * r) for a in np.linspace(math.radians(58.1), math.radians(301.9), 60)]; c, r2 = .78, 1.36
    pts += [(c + math.cos(a) * r2, math.sin(a) * r2) for a in np.linspace(math.radians(272), math.radians(88), 44)]
    prism(pts, .5, m, b=.17); ink = '#5B4A2A'; line([(-1.12, -.3, .3), (-.95, -.33, .2), (-.76, -.3, .28)], .04, ink); line([(-.86, -.3, -.38), (-.72, -.33, -.42), (-.6, -.3, -.34)], .04, ink); ball((-1.1, -.27, -.08), .14, '#F0A87C', (1, .3, .7))
@job(420, 3.0, 1.9)
def cloud_a():
    m = wood('#FFFFFF', .45, .3, .02)
    for x, z, r in ((-1.5, -.35, .72), (-.7, .1, .98), (.35, .25, 1.12), (1.35, -.2, .85), (0, -.45, .8)): ball((x, 0, z), r, m, (1, .45, 1))
@job(360, 2.4, 2.1)
def cloud_b():
    m = wood('#FFFFFF', .45, .3, .02)
    for x, z, r in ((-1.4, -.25, .62), (-.4, .1, .85), (.7, .0, .8), (1.5, -.3, .55)): ball((x, 0, z), r, m, (1, .45, 1))
@job(420, 4.4)
def gear_a(): gear(2.05, .4, 16, brass(.26), spokes=6); cyl((0, -.3, 0), .22, .2, M(RED, .3, .2), (90, 0, 0), .05)
@job(420, 4.4)
def gear_b(): gear(2.05, .45, 11, M('#C9763A', .3, .9), spokes=5)
def prize(m, hole='#FFF1C4'):
    gear(1.0, .34, 10, m, spokes=0); cyl((0, 0, 0), .76, .3, m, (90, 0, 0), .05); torus((0, -.17, 0), .58, .06, m, (90, 0, 0))
    st = [(math.sin(i * pi / 5) * (.42 if i % 2 == 0 else .19), math.cos(i * pi / 5) * (.42 if i % 2 == 0 else .19)) for i in range(10)]; prism(st, .16, M(hole, .25, coat=.6), loc=(0, -.18, 0), b=.03)
@job(256, 2.3)
def prize_gold(): prize(M('#F2B431', .22, .9))
@job(256, 2.3)
def prize_silver(): prize(M('#C5CEDA', .25, .9), '#FFFFFF')
def bell(down):
    dk = wood(NAVY, .3, .6); d = -.17 if down else 0
    with G(0, 0, 0, 0, 1, rx=24):
        cyl((0, 0, -1.02), 1.72, .34, dk, b=.1, seg=96); torus((0, 0, -.85), 1.62, .05, brass(.2)); lathe([(0, 1.02), (.3, 1.0), (.8, .82), (1.2, .42), (1.4, -.05), (1.52, -.42), (1.56, -.6), (1.46, -.62), (0, -.5)], M('#F7BE42', .2, .92), loc=(0, 0, -.18), seg=96)
        cyl((0, 0, .92 + d), .12, .5, brass(.15), b=.02); ball((0, 0, 1.17 + d), .3, M(RED, .18, coat=1), (1, 1, .7))
@job(480, 4.0)
def bell_up(): bell(0)
@job(480, 4.0)
def bell_down(): bell(1)
@job(460, 3.5, 3.2)
def title():
    def letters(s, x, z, sz, c):
        o = tx(s, x, z, sz, c, -.1, .12, 0, .035); o.data.align_x = 'LEFT'; bpy.context.view_layer.update(); return o
    parts = []
    for y, off, c, dp in ((.22, .13, wood('#1B2F52', .35, .6), .14), (-.1, 0, wood('#FFD24A', .28, .8, .05), .12)):
        a = letters('Cl', 0, 0, 2.3, c); w1 = a.dimensions.x; g = 1.36; b_ = letters('ck Town', w1 + g + .02, 0, 2.3, c); w = w1 + g + b_.dimensions.x
        for o in (a, b_): o.data.offset = off * .75; o.data.extrude = dp; o.location.y = y; o.location.x -= w / 2; parts.append(o)
        if y > 0: cyl((-w / 2 + w1 + g / 2, .22, -.2), .78, .3, c, (90, 0, 0), .05, seg=64)
        else:
            cx = -w / 2 + w1 + g / 2; cz = -.2; cyl((cx, -.12, cz), .64, .24, M('#FFF6E4', .3, coat=.6), (90, 0, 0), .04, seg=64); torus((cx, -.2, cz), .6, .1, wood(RED, .25, .8), (90, 0, 0))
            for r_, L, cc in ((-60, .3, RED), (60, .4, BLUE)): o = prism([(-.05, 0), (.05, 0), (.035, L), (-.035, L)], .06, M(cc, .3), loc=(cx, -.28, cz), b=.015); o.rotation_euler = (0, math.radians(r_), 0)
            ball((cx, -.32, cz), .07, brass(), seg=16)
@job(300, 1.5)
def head_elif(): head('pigtails', 'brown', 'a', 'laugh', girl=True)
@job(300, 1.5)
def head_efe(): head('spiky', 'black', 'b', 'happy')
@job(300, 1.5)
def head_mum(): head('bun', 'red', 'a', 'happy', girl=True)
@job(300, 1.5)
def head_grandpa(): head('bald', 'white', 'a', 'smile', glasses=True, beard='moustache', old=True)
@job(300, 2.6)
def lens():
    torus((-.25, 0, .25), .72, .12, brass(.2), (90, 0, 0)); cyl((-.25, .05, .25), .7, .04, M('#CFEAF5', .05, coat=1), (90, 0, 0), .01); line([(.3, 0, -.3), (.6, 0, -.6), (.98, 0, -.98)], .15, wood(RED, .25, .8)); line([(-.62, -.05, .5), (-.45, -.05, .66), (-.25, -.05, .72)], .035, '#FFFFFF')
@job(128, 2.3)
def star(): prism([(math.sin(i * pi / 5) * (1 if i % 2 == 0 else .46), math.cos(i * pi / 5) * (1 if i % 2 == 0 else .46)) for i in range(10)], .5, wood('#FFC93A', .2, .8, .03), b=.14)
@job(1000, 8)
def board():
    r = random.Random(4)
    for i in range(9): x = -4.4 + i * 1.1; k = r.uniform(.9, 1.08); box((x, .3, 0), (1.08, .3, 10), wood('#%02X%02X%02X' % tuple(min(255, int(v * k)) for v in (0xC9, 0x45, 0x3D)), .45, .4, .1, 1, 'z'), b=.05)
if __name__ == '__main__':
    for n, (f, res, ortho, asp, spp) in J.items():
        if ONLY and n not in ONLY[0]: continue
        s = setup(res, ortho, asp, spp); f(); s.render.filepath = f'{OUT}/{n.strip("_")}.png'; bpy.ops.render.render(write_still=True); print('OK', n, flush=True)
