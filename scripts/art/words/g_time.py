"""Zaman: günler, aylar, bayramlar, sıklık, saat (AG-031). Ortak işaretler (tik, çarpı, bayrak, takvim yaprağı) da burada."""
from props import *
import b_actions as B, c_things as C, d_places as D, e_misc as E
W.clear()
F, T, H, I = FRONT, (2.2, -10, 3), (4, -10, 5), (3.2, -10, 5.5)
S = (1.4, -10, 1.6)
def tw(n, f, v=F, sh=True, pad=1.07): W[n] = (f, v, sh, pad)
GREEN, RED, GOLD, GREY = '#29A84A', '#E8372C', '#F7B32B', '#C4CCD6'

# ---- işaretler ----------------------------------------------------------
def tick(x, y, z, s=1, c=GREEN, r=.09): poly([(x - .3 * s, y, z + .0 * s), (x - .08 * s, y, z - .24 * s), (x + .34 * s, y, z + .28 * s)], r * s, c); ball((x - .08 * s, y, z - .24 * s), r * s, c); [ball(p, r * s, c) for p in ((x - .3 * s, y, z), (x + .34 * s, y, z + .28 * s))]
def cross(x, y, z, s=1, c=RED, r=.09): [(line([(x - q * .25 * s, y, z - .25 * s), (x, y, z), (x + q * .25 * s, y, z + .25 * s)], r * s, c), [ball((x + k * q * .25 * s, y, z + k * .25 * s), r * s, c) for k in (-1, 1)]) for q in (-1, 1)]
def heart(x, y, z, s=1, c=RED, d=.16):
    p = [(16 * math.sin(t) ** 3 / 32, (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 32) for t in np.linspace(0, 2 * pi, 41)[:-1]]
    prism([(a * s, b * s) for a, b in p], d * s, M(c, .3), loc=(x, y, z), b=.05 * s)
def star(x, y, z, r, c='#FFC928', d=.08, emit=.35, rot=0): prism([(math.cos(a) * q, math.sin(a) * q) for a, q in [(pi / 2 + math.radians(rot) + i * pi / 5, r if i % 2 == 0 else r * .45) for i in range(10)]], d, M(c, .4, emit=emit), loc=(x, y, z), b=.015)
def spark(x, y, z, r, c='#FFC928'): prism([(math.cos(a) * q, math.sin(a) * q) for a, q in [(i * pi / 4, r if i % 2 == 0 else r * .28) for i in range(8)]], .05, M(c, .4, emit=.6), loc=(x, y, z), b=.008)
def curve(x, y, z, r, a0, a1, c='#F5862B', t=.06, n=20, head=1):
    """xz düzleminde kavisli ok; açılar derece, saat yönünün tersine."""
    A = [math.radians(a) for a in np.linspace(a0, a1, n)]; line([(x + r * math.cos(a), y, z + r * math.sin(a)) for a in A], t, c, 4)
    a = A[-1]; k = 1 if a1 > a0 else -1; tx, tz = -math.sin(a) * k, math.cos(a) * k; nx, nz = math.cos(a), math.sin(a); w, L = t * 3 * head, t * 4.6 * head
    prism([(r * nx + w * nx, r * nz + w * nz), (r * nx - w * nx, r * nz - w * nz), (r * nx + L * tx, r * nz + L * tz)], t * 1.9, c, loc=(x, y, z), b=.01)
def go(x0, x1, y, z, c='#F5862B', s=1):
    """Yatay ok, x0'dan x1'e."""
    k = 1 if x1 > x0 else -1; h = .3 * s; prism([(x0, -.08 * s), (x1 - k * h, -.08 * s), (x1 - k * h, -.22 * s), (x1, 0), (x1 - k * h, .22 * s), (x1 - k * h, .08 * s), (x0, .08 * s)], .12 * s, M(c, .35), loc=(0, y, z), b=.02)
def flag(x, y, z, h=.8, pole=None, d=.05):
    """Türk bayrağı (kanundaki oranlar: en h, boy 1,5 h). x, z: sol alt köşe."""
    box((x + .75 * h, y, z + h / 2), (1.5 * h, d, h), M('#E30A17', .6), b=.012); f = y - d / 2 - .004
    o = [(.5 * h + .25 * h * math.cos(a), .5 * h + .25 * h * math.sin(a)) for a in np.linspace(math.radians(37), math.radians(323), 40)]; i = [(.5625 * h + .2 * h * math.cos(a), .5 * h + .2 * h * math.sin(a)) for a in np.linspace(math.radians(311.5), math.radians(48.5), 34)]
    prism([(x + a, z + b) for a, b in o + i], .012, '#FFFFFF', loc=(0, f, 0), b=0)
    prism([(x + .8208 * h + q * h * math.cos(a), z + .5 * h + q * h * math.sin(a)) for a, q in [(pi + k * pi / 5, .125 if k % 2 == 0 else .0477) for k in range(10)]], .012, '#FFFFFF', loc=(0, f, 0), b=0)
    if pole: line([(x - .03, y, pole), (x - .03, y, z + h + .12)], .035, '#E9EDF2'); ball((x - .03, y, z + h + .15), .06, M('#F0C24B', .25, .8))
def handflag(x, y, z, s=.34, rot=0):
    with G(x, y, z, 0, 1, ry=rot): line([(0, 0, -.25), (0, 0, .3 + s)], .018, '#F2F2EC'); flag(.01, 0, .3, s, d=.025)
def flagboy(x=0, y=0, k=boy, side=1, **kw):
    kw = {**dict(face='happy'), **kw}; h = (.55 * side, -.3, .85); k(x=x, y=y, **{('Rr' if side > 0 else 'L'): h}, **kw); s = kw.get('s', 1); handflag(x + side * .55 * s, y - .36 * s, 1.36 * s + kw.get('z', 0), .4)
def leafpage(n, x=0, z=0, s=1, c=RED, y=0, col='#22324A', w=2.0, h=2.1):
    """Üzerinde gün sayısı olan takvim yaprağı."""
    with G(x, y, z, 0, s): box((0, 0, h / 2), (w, .14, h), '#FFFFFF', b=.05); box((0, -.02, h - .24), (w, .16, .48), c, b=.05); [torus((q * w * .28, -.02, h), .1, .03, STEEL, (0, 90, 0)) for q in (-1, 1)]; n and text(str(n), (0, -.09, (h - .48) / 2), h * .58, col, d=.012)
def balloon(x, y, z, c, r=.26, L=.9, to=None): ball((x, y, z), r, M(c, .15), (1, 1, 1.18)); cyl((x, y, z - r * 1.2), .04, .06, c, r2=.015); line([(x, y, z - r * 1.2), (x + .04, y, z - r - L / 2), to or (x, y, z - r - L)], .008, '#8A95A2', 2)
def firework(x, y, z, r, c, n=10):
    for i in range(n): a = i * 2 * pi / n; line([(x + r * k * math.cos(a), y, z + r * k * math.sin(a)) for k in (.3, .7, 1)], [.015, .035, .045], M(c, .4, emit=.7), 3)
def bubble(x, z, sym=None, y=0, s=1, c='#FFFFFF', flip=1): B.bubble(x, z, y, s, None, c, flip); sym and sym(x, y - .1, z)
def think(x, z, sym, y=0, s=1, frm=-1): cloud(x, y, z, s); [ball((x + frm * (.62 + i * .13) * s, y - .05, z - (.5 + i * .17) * s), (.1 - .03 * i) * s, '#FFFFFF') for i in range(2)]; sym(x, y - .5 * s, z)

# ---- günler: takvimde bir sütun ------------------------------------------
DC = ['#2F6FC4', '#F5862B', '#29A84A', '#8B55B8', '#E8416F', '#2AA6A6', '#F7B32B']
def dayp(d): E.cal(lambda i, j: DC[d] if i == d else '#E9EEF3'); box((-1.2 + d * .4, -.05, 2.2), (.38, .14, .4), '#FFFFFF', b=.03); text('MTWTFSS'[d], (-1.2 + d * .4, -.13, 2.2), .33, '#22324A', d=.006); arrow(-1.2 + d * .4, -.1, 2.72, '#FF3B30', .75)
for i, n in enumerate(('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday')): tw(n, lambda i=i: dayp(i), F, False)

# ---- aylar: on iki kutulu yıl, yanında o ayın havası ----------------------
def yearboard(m, c):
    box((0, 0, 1.3), (2.5, .1, 2.6), '#FFFFFF', b=.05); box((0, -.02, 2.42), (2.5, .13, .34), c, b=.05); [torus((x, -.03, 2.6), .09, .028, STEEL, (0, 90, 0)) for x in (-.8, 0, .8)]
    for i in range(12):
        x, z, on = -.87 + i % 4 * .58, 1.85 - i // 4 * .68, i == m
        box((x, -.1 if on else -.06, z), (.56, .1, .64) if on else (.48, .03, .56), c if on else '#E9EEF3', b=.03); text(str(i + 1), (x, -.16 if on else -.08, z), .42 if on else .27, '#FFFFFF' if on else '#8E9AAA', d=.006)
def ground(k): box((1.0, -1.0, -.1), (3.3, 1.7, .2), {'w': '#F4F8FC', 'g': '#7CC257', 'd': '#C9A94E', 's': '#F1DDA6'}[k], b=.06)
def snowfall(n=16): [ball((random.uniform(-.4, 2.5), random.uniform(-1.6, -.5), random.uniform(.6, 2.7)), .045, '#FFFFFF' if i % 2 else '#BFE0F5', seg=8) for i in range(n)]
def rainy(x, z, n=9): cloud(x, -.9, z, .8, '#A9B7C8'); [ball((x - .45 + .11 * i, -.95, z - .5 - .18 * (i % 3)), .045, '#2F8FD6', (1, 1, 1.9), seg=10) for i in range(n)]
def melon(x, y, s=1):
    with G(x, y, 0, -15, s): A = np.linspace(pi, 2 * pi, 25); [prism([(r * math.cos(a), r * math.sin(a) + .02 * i) for a in A], d, c, loc=(0, 0, .72), b=.01) for i, (r, d, c) in enumerate(((.72, .28, '#2F8A3E'), (.65, .3, '#F2F7DC'), (.6, .32, '#EE4B55')))]; [ball((u, -.17, .72 - v), .035, '#221A18', (1, .5, 1.5), seg=10) for u, v in ((-.3, .15), (0, .2), (.3, .15), (-.15, .36), (.16, .36))]
def pumpkin(x, y, s=1):
    with G(x, y, 0, 0, s): [ball((.2 * math.cos(a), .2 * math.sin(a), .32), .3, '#F07F22', (.8, .8, 1.02)) for a in np.linspace(0, 2 * pi, 9)[:-1]]; line([(0, 0, .55), (.03, 0, .75), (.12, 0, .82)], [.06, .045, .04], '#5E8A3A')
def kite(x, z, c='#E0433F'): prism([(0, .6), (.42, .1), (0, -.6), (-.42, .1)], .05, c, loc=(x, -.9, z), b=.01); prism([(0, .6), (.42, .1), (0, .1)], .06, '#F7C948', loc=(x, -.9, z), b=.005); prism([(0, .1), (0, -.6), (-.42, .1)], .06, '#2F6FC4', loc=(x, -.9, z), b=.005); line([(x, -.9, z - .6), (x + .15, -.9, z - .9), (x - .08, -.9, z - 1.2), (x + .1, -.9, z - 1.5)], .015, '#22324A', 3); [ball((x + q, -.9, z - w), .07, c_, (1.4, .5, .7)) for q, w, c_ in ((.13, .85, '#F7C948'), (-.05, 1.12, '#2F6FC4'), (.08, 1.4, '#E0433F'))]
def bag_(x, y, s=1, c='#E0433F'):
    with G(x, y, 0, 0, s): box((0, 0, .55), (.9, .5, 1.1), c, b=.16); box((0, -.27, .36), (.66, .16, .5), '#F7B32B', b=.06); line([(-.18, 0, 1.08), (0, 0, 1.28), (.18, 0, 1.08)], .045, '#22324A'); pencil((-.12, -.36, 1.0), (-.12, -.36, .55), '#2F6FC4', .05)
MON = [
    lambda: (ground('w'), E.snowman(1.55, -1.0, .95), snowfall()),
    lambda: (ground('w'), E.winterboy(x=1.5, y=-1.0, s=.85, L=(-.55, -.3, .9), face='happy'), snowfall(20)),
    lambda: (ground('g'), kite(1.75, 2.35), [flower(x, y, 0, c, .9) for x, y, c in ((.9, -1.3, '#F7C948'), (1.6, -1.5, '#FFFFFF'), (2.2, -1.1, '#F7C948'))]),
    lambda: (ground('g'), rainy(1.75, 2.25), umb(1.7, -1.0, '#EE5A8A'), [flower(x, y, 0, c, .8) for x, y, c in ((.8, -1.4, '#8B55B8'), (2.4, -1.4, '#F7C948'))]),
    lambda: (ground('g'), [flower(x, y, 0, c, 1.5) for x, y, c in ((.7, -1.2, '#E0433F'), (1.4, -1.4, '#EE5A8A'), (2.2, -1.1, '#E0433F'), (1.8, -.75, '#8B55B8'))], bfly(1.2, 1.55, '#F5862B'), bfly(2.0, 1.95, '#4F9FE0')),
    lambda: (ground('g'), sunny(2.05, -.6, 2.35, .34), cherry(1.0, -1.1), basket(1.95, -1.1)),
    lambda: (ground('s'), sunny(2.15, -.4, 2.55, .32), umb(1.75, -.9, '#4F8FE0', 1.0), ball((.8, -1.3, .26), .26, '#F7C948'), torus((.8, -1.3, .26), .26, .03, '#E0433F', (90, 0, 30)), castle_(1.7, -1.5)),
    lambda: (ground('s'), sunny(2.15, -.6, 2.35, .34), melon(1.2, -1.3, 1.1), icecream(2.2, -1.2)),
    lambda: (ground('d'), bag_(1.2, -1.05, 1.0), [box((2.15, -1.1, .09 + i * .17), (.75, .55, .16), BOOKS[i], (0, 0, i * 9 - 9)) for i in range(3)], C.apple(2.15, -1.1, .72, .2)),
    lambda: (ground('d'), E.tree4('a', 1.95, -.6, .95), pumpkin(.95, -1.35, .85)),
    lambda: (ground('d'), rainy(1.3, 2.35), bare(1.9, -.75), [ball((random.uniform(.2, 2.4), random.uniform(-1.7, -.9), .03), .09, ('#B5602E', '#D98A2B')[i % 2], (1.3, 1, .25), seg=8) for i in range(12)]),
    lambda: (ground('w'), xmas(1.65, -.8), B.gift(.75, -1.35, 0, .85, '#2F6FC4', '#F7C948'), B.gift(2.4, -1.35, 0, .75), snowfall(12)),
]
def umb(x, y, c, s=1):
    with G(x, y, 0, 0, s): line([(0, 0, .1), (0, 0, 1.35)], .035, '#7D4A28'); line([(0, 0, .12), (.08, 0, .03), (.17, 0, .1)], .035, '#7D4A28'); lathe([(0, 1.6), (.4, 1.5), (.72, 1.22), (.78, 1.0), (.7, 1.05), (0, 1.4)], c); [line([(0, 0, 1.62), (.42 * math.cos(a), .42 * math.sin(a), 1.5), (.79 * math.cos(a), .79 * math.sin(a), 1.0)], .02, '#FFFFFF', 3) for a in np.linspace(0, 2 * pi, 9)[:-1]]
def bfly(x, z, c, y=-1.0, s=1): [(ball((x + q * .14 * s, y, z + .06 * s), .15 * s, c, (.8, .3, 1.1), (0, q * 25, 0)), ball((x + q * .11 * s, y, z - .13 * s), .1 * s, '#F7C948', (.8, .3, 1.1))) for q in (-1, 1)]; ball((x, y - .03, z), .045 * s, '#3A2414', (1, 1, 3.2))
def cherry(x, y): [(ball((x + q * .24, y, .3), .27, M('#C8102E', .15)), line([(x + q * .24, y, .55), (x + q * .15, y, .9), (x, y, 1.2)], .03, '#5E8A3A')) for q in (-1, 1)]; ball((x + .2, y, 1.2), .2, '#5DB04A', (1.3, .4, .5), (0, -20, 0))
def basket(x, y): lathe([(0, 0), (.33, 0), (.45, .4), (.4, .4), (0, .3)], '#C98A4B', (x, y, 0)); [ball((x + .22 * math.cos(a), y + .22 * math.sin(a), .43), .15, M('#E8372C', .2), (1, 1, 1.1)) for a in (0, 1.6, 3.1, 4.7)]; ball((x, y, .54), .15, M('#E8372C', .2)); torus((x, y, .4), .44, .04, '#A86B32')
def castle_(x, y): [cyl((x + q * .3, y, .2), .15, .4, '#E3C27E', r2=.12) for q in (-1, 1)]; box((x, y, .14), (.6, .3, .28), '#E3C27E')
def icecream(x, y): cyl((x, y, .45), .04, .9, '#E2A85C', r2=.27); [ball((x + a, y, z), .23, c) for a, z, c in ((-.13, 1.0, '#F59BB4'), (.13, 1.0, '#FFF3D6'), (0, 1.26, '#8A5230'))]
def bare(x, y): line([(x, y, 0), (x + .02, y, .7), (x, y, 1.3)], [.13, .1, .07], '#7A5236'); [line([(x, y, z), (x + q * .3, y, z + .35), (x + q * .5, y, z + .75)], [.06, .045, .015], '#7A5236') for q, z in ((-1, .85), (1, 1.0), (-.5, 1.2), (.4, 1.25))]
def xmas(x, y): line([(x, y, 0), (x, y, .3)], .1, '#8A5A35'); [cyl((x, y, .55 + i * .45), .7 - i * .17, .65, '#3C8D4A', r2=.08) for i in range(3)]; star(x, y - .05, 1.95, .2); [ball((x + a, y - b_, z), .07, M(c, .2)) for a, b_, z, c in ((-.3, .45, .5, '#E0433F'), (.2, .5, .45, '#F7C948'), (0, .42, .85, '#4F9FE0'), (.25, .3, 1.0, '#E0433F'), (-.15, .22, 1.3, '#F7C948'))]
MCOL = ['#4F8FE0', '#5E7FC9', '#2AA6A6', '#EE5A8A', '#29A84A', '#F5862B', '#E8372C', '#F0A020', '#8B55B8', '#D9702B', '#6B7A90', '#C2273A']
for i, n in enumerate('january february march april may june july august september october november december'.split()): tw(n, lambda i=i: (yearboard(i, MCOL[i]), MON[i]()), S, False)

# ---- millî günler ve bayramlar --------------------------------------------
tw('republic_day', lambda: (leafpage(29, 0, 0, 1), flag(-2.35, .3, 1.75, .9, pole=0), flag(1.25, .3, 1.75, .9, pole=0), firework(-.55, .2, 3.05, .45, '#F7B32B'), firework(.5, .2, 3.25, .55, '#E8372C'), flagboy(-1.45, -.75, girl, -1, s=.8, face='laugh'), flagboy(1.45, -.75, boy, 1, s=.8, face='laugh')), S)
tw('childrens_day', lambda: (leafpage(23, 0, 1.45, .9), flag(-2.35, .5, 1.75, .8, pole=0), flag(1.2, .5, 1.75, .8, pole=0), [balloon(x, .2, z, c) for x, z, c in ((-1.75, 3.15, '#F7C948'), (-1.3, 3.4, '#4F9FE0'), (1.35, 3.4, '#29A84A'), (1.8, 3.15, '#EE5A8A'))], flagboy(-1.75, -.5, girl, -1, s=.8, face='laugh', shirt='#EE5A8A', skirt='#F7C948'), boy(x=-.6, y=-1.15, s=.75, L=(-.6, -.2, .95), Rr=(.6, -.2, .95), hair='curly', hc='black', skin='d', shirt='#F7B32B', face='laugh'), girl(x=.55, y=-1.15, s=.75, hair='long', hc='blond', L=(-.6, -.2, .95), Rr=(.6, -.2, .95), shirt='#4F9FE0', skirt='#E0433F', face='laugh'), flagboy(1.75, -.5, boy, 1, s=.8, face='laugh', shirt='#29A84A')), S)
def torch(x, y, z): cyl((x, y, z), .05, .5, M('#C9D0D8', .25, .8), r2=.1); [ball((x, y, z + h), r, M(c, .4, emit=.9), (1, 1, 1.5)) for h, r, c in ((.36, .14, '#F5862B'), (.4, .09, '#FFD23F'))]
tw('youth_day', lambda: (leafpage(19, 0, .0, 1), flag(-2.3, .3, 1.75, .9, pole=0), flag(1.2, .3, 1.75, .9, pole=0), person(x=-1.4, y=-.8, s=.8, h=1.05, rot=10, shirt='#FFFFFF', pants='#E8372C', hair='pony', hc='brown', girl=True, face='happy', feet=((-.3, -.35, .1), (.25, .45, .3)), L=(-.45, -.3, 1.05), Rr=(.35, .3, .4)), torch(-1.77, -1.05, 1.95), person(x=1.35, y=-.8, s=.8, h=1.05, shirt='#FFFFFF', pants='#E8372C', hair='spiky', hc='black', face='happy', L=(-.42, -.1, .1), Rr=(.4, -.3, .1)), soccer(1.95, -1.1, .28), star(0, .1, 2.55, .32)), S)
tw('democracy_day', lambda: (leafpage(15, 0, 1.55, .9), flag(-2.35, .5, 2.1, .95, pole=0), flag(1.15, .5, 2.1, .95, pole=0), [flagboy(x, y, k, sd, s=.8, face='open' if i % 2 else 'happy', hc=c, h=h_, **kw) for i, (x, y, k, sd, c, h_, kw) in enumerate(((-1.75, -.3, man, -1, 'brown', 1.0, {}), (-.6, -.55, woman, -1, 'black', 1.0, dict(dress='#2AA6A6')), (.6, -.55, man, 1, 'grey', 1.0, dict(shirt='#4F8FE0', beard='moustache')), (1.75, -.3, woman, 1, 'light', 1.0, dict(dress='#F0A24B'))))]), S)
def laurel(x, y, z, r): [[ball((x + q * r * math.cos(a), y, z + r * math.sin(a)), .15, M('#E0AE2C', .3, .5), (.55, .4, 1.25), (0, q * (90 - math.degrees(a)) - q * 120, 0)) for a in np.linspace(-1.25, .85, 8)] for q in (-1, 1)]
def jet(x, z, s=1):
    with G(x, .1, z, 0, s, ry=-18): ball((0, 0, 0), .13, '#8FA3BA', (3.3, 1, 1)); prism([(-.1, 0), (.12, 0), (-.25, .35), (-.32, .35)], .05, '#6B7F99', loc=(-.1, 0, .05)); prism([(.15, 0), (-.3, -.42), (-.42, -.42), (-.2, 0)], .05, '#6B7F99', 'z'); [line([(-.45, 0, q * .06), (-1.1, 0, q * .1), (-1.75, 0, q * .14)], [.05, .08, .1], c) for q, c in ((-1, '#FFFFFF'), (1, '#E8372C'))]
tw('victory_day', lambda: (leafpage(30, 0, 0, 1), laurel(0, -.12, .82, 1.15), flag(-2.45, .3, 1.75, .9, pole=0), flag(1.3, .3, 1.75, .9, pole=0), jet(.1, 2.9, .75), jet(1.1, 3.35, .75), jet(-.6, 3.45, .75)), S)
def crescent(x, y, z, r, c='#F7C948', d=.12): o = [(r * math.cos(a), r * math.sin(a)) for a in np.linspace(.65, 2 * pi - .65, 36)]; i = [(.25 * r + .8 * r * math.cos(a), .8 * r * math.sin(a)) for a in np.linspace(2 * pi - .861, .861, 30)]; prism(o + i, d, M(c, .3, emit=.4), loc=(x, y, z), b=.02)
def mosque(x, y, s=1, c='#EFE7D2', dome='#4C9BB5'):
    with G(x, y, 0, 0, s): box((0, 0, .55), (2.0, 1.2, 1.1), c); ball((0, 0, 1.1), .72, dome, (1, .85, .95)); [ball((q * .75, -.2, 1.08), .28, dome) for q in (-1, 1)]; line([(0, 0, 1.75), (0, 0, 1.98)], .025, '#F0C24B'); crescent(0, 0, 2.08, .1, d=.04); prism([(-.2, 0), (.2, 0), (.2, .45), (0, .7), (-.2, .45)], .08, '#7D4A28', loc=(0, -.6, 0)); [(cyl((q * 1.25, 0, 1.2), .13, 2.4, c), cyl((q * 1.25, 0, 1.75), .2, .1, c), cyl((q * 1.25, 0, 2.62), .15, .5, dome, r2=.01)) for q in (-1, 1)]
def bowl_candy(x, y, z, s=1):
    with G(x, y, z, 0, s): bowl(0, 0, 0, .45, M('#4C9BB5', .25)); [(ball((.22 * math.cos(a), .22 * math.sin(a), .34), .13, c, (1.2, 1, .9)), ) for a, c in ((0, '#E0433F'), (1.25, '#F7C948'), (2.5, '#29A84A'), (3.8, '#8B55B8'), (5.0, '#EE5A8A'))]; ball((0, 0, .44), .13, '#F5862B')
tw('eid_al_fitr', lambda: (mosque(0, 1.6, 1.05), crescent(1.75, .8, 3.0, .42), star(2.1, .8, 3.0, .15), woman(x=-.85, y=-.1, s=.85, rot=35, hair='bun', hc='grey', glasses=True, dress='#8B55B8', face='happy', L=(-.15, -.5, .4), Rr=(.25, -.5, .4)), bowl_candy(-.42, -.62, 1.05, .8), girl(x=.65, y=-.35, s=.85, rot=-45, L=(-.35, -.55, .6), Rr=(.4, -.1, .1), face='laugh', shirt='#EE5A8A', skirt='#F7C948')), S)
def sheep(x, y, s=1, rot=0):
    with G(x, y, 0, rot, s):
        r = random.Random(3); ball((0, 0, .85), .55, '#FBF7EC', (.85, 1.2, .85))
        for i in range(90): u, v = r.uniform(0, 2 * pi), r.uniform(-1, 1); k = math.sqrt(1 - v * v); ball((.5 * k * math.cos(u), .68 * k * math.sin(u), .85 + .48 * v), .13, '#FBF7EC', seg=10)
        [cyl((a * .25, b_ * .4, .2), .08, .4, '#4A3B36') for a in (-1, 1) for b_ in (-1, 1)]; ball((0, -.85, 1.2), .24, '#4A3B36', (.85, 1.15, 1.15)); [ball((q * .27, -.75, 1.27), .1, '#4A3B36', (1.5, .6, .7)) for q in (-1, 1)]; [(ball((q * .1, -1.07, 1.28), .055, '#FFFFFF'), ball((q * .1, -1.115, 1.28), .03, '#221A18')) for q in (-1, 1)]; [ball((a, -.72, 1.42 + b_), .11, '#FBF7EC', seg=10) for a, b_ in ((-.1, 0), (.1, 0), (0, .06))]
        torus((0, -.62, .98), .27, .05, '#E0433F', (62, 0, 0)); [ball((q * .13, -.92, .86), .1, '#E0433F', (1.3, .6, .9), (0, q * 20, 0)) for q in (-1, 1)]; ball((0, -.96, .87), .06, '#F7C948')
tw('festival_of_sacrifice', lambda: (mosque(-.3, 1.9, 1.05), crescent(1.75, 1.0, 3.0, .42), star(2.1, 1.0, 3.0, .15), box((0, -.3, -.08), (4.2, 2.2, .16), '#7CC257', b=.06), sheep(-.4, -.2, 1.15, 40), boy(x=1.15, y=-.4, s=.85, rot=-35, L=(-.45, -.4, .45), Rr=(.4, -.1, .1), face='happy')), S)

# ---- sıklık: dolu ve boş günler -------------------------------------------
def often(n):
    """28 günün kaçında yapılıyor (0: hiç)."""
    r = random.Random(7); on = set(r.sample(range(28), n)); E.cal(lambda i, j: '#D9F2DD' if i + j * 7 in on else ('#FBE3E1' if n == 0 else '#E9EEF3'))
    for k in range(28): x, z = -1.2 + k % 7 * .4, 1.7 - k // 7 * .45; tick(x - .01, -.12, z, .42, GREEN, .13) if k in on else (n == 0 and cross(x, -.12, z, .4, RED, .13))
for n, k in (('always', 28), ('often', 19), ('sometimes', 9), ('rarely', 2), ('never', 0)): tw(n, lambda k=k: often(k), F, False)
def daily_():
    E.cal(lambda i, j: '#D9F2DD'); [tick(-1.21 + k % 7 * .4, -.12, 1.7 - k // 7 * .45, .36, GREEN, .13) for k in range(28)]
    with G(1.55, -.9, 0, 0, .95): boy(Rr=(.26, -.45, .86), L=(-.42, -.1, .05), face='teeth', shirt='#7FC4F0', pants='#7FC4F0'); box((.02, -.6, 1.39), (.62, .06, .06), '#E0433F'); box((-.2, -.6, 1.44), (.18, .07, .09), '#FFFFFF')
tw('daily', daily_, S)

# ---- saat ------------------------------------------------------------------
def three(i):
    for k, (x, n) in enumerate(((-1.55, 11), (0, 12), (1.55, 13))): on = k == i; leafpage(n, x, 0 if not on else .1, .68 if not on else .95, RED if on else '#B9C2CC', 0 if not on else -.4, '#22324A' if on else '#B9C2CC')
    arrow((-1.55, 0, 1.55)[i], -.4, 2.35, s=.9)
tw('today', lambda: three(1), F, False)
def nowlater(i):
    for x, h in ((-.95, 3), (.95, 6)): B.clock(x, 0, .9, h, 0, .85)
    curve(0, 0, 1.35, .95, 150, 32, '#F5862B', .06)
    x = (-.95, .95)[i]; arrow(x + (-1.0 if i == 0 else 1.0), -.1, .9, s=.8, ry=-90 if i == 0 else 90)
tw('now', lambda: nowlater(0), F, False); tw('later', lambda: nowlater(1), F, False)
tw('last_five_minutes', lambda: B.clock(0, 0, 1.5, 9, 55, 1.4, (330, 360)), F, False)
def sandglass(x, y, z, s=1, top=0.):
    with G(x, y, z, 0, s): 
        [cyl((0, 0, h), .55, .12, WOOD) for h in (.06, 1.94)]; [line([(.46 * math.cos(a), .46 * math.sin(a), .1), (.46 * math.cos(a), .46 * math.sin(a), 1.9)], .035, WOOD) for a in (.5, 2.6, 4.7)]
        lathe([(.0, .12), (.36, .12), (.38, .45), (.2, .8), (.05, 1.0), (.2, 1.2), (.38, 1.55), (.36, 1.88), (0, 1.88)], M('#D6EEF8', .05, glass=.3)); lathe([(0, .14), (.33, .14), (.33, .42), (0, .72)], '#F0B24A'); top and lathe([(0, 1.05), (.17, 1.22), (.3, 1.22 + top), (0, 1.2 + top)], '#F0B24A')
def alarm(x, y, z, s=1, h=12, m=0):
    with G(x, y, z, 0, s): B.clock(0, 0, 0, h, m, 1.0); [(ball((q * .62, 0, 1.0), .33, M('#F0C24B', .25, .7), (1, 1, .7), (0, q * 32, 0)), line([(q * .55, 0, -.85), (q * .75, 0, -1.15)], .08, '#3A404B')) for q in (-1, 1)]; line([(-.2, 0, 1.12), (0, 0, 1.4), (.2, 0, 1.12)], .05, '#3A404B'); [[line([(q * (1.25 + i * .2), 0, .75 - i * .1), (q * (1.4 + i * .2), 0, 1.0), (q * (1.25 + i * .2), 0, 1.3 + i * .1)], .045, '#F5862B') for i in range(2)] for q in (-1, 1)]
tw('times_over', lambda: (alarm(-.6, .2, 1.3, .85), sandglass(1.35, -.5, 0, .85)), F)
tw('on_time', lambda: (box((.75, .9, 1.5), (3.4, .14, 3.0), '#F3D9A4'), B.bigdoor(1.4, .7, 70), B.clock(-.15, .75, 2.2, 9, 0, .5), tick(-.1, .5, 2.95, .85), boy(x=.25, y=-.3, rot=62, feet=((-.17, -.45, .1), (.17, .45, .25)), L=(-.35, .35, .3), Rr=(.35, -.45, .5), face='laugh'), box((-.27, -.42, .85), (.35, .5, .62), '#2F6FC4', (0, 0, -28), .1)), F)
tw('hold_on', lambda: (boy(x=-.4, L=(-.42, -.1, .05), Rr=(.3, -.62, .85), face='open'), [line([(-.1 + (i - 1.5) * .075, -.72, 1.42), (-.1 + (i - 1.5) * .095, -.75, 1.66)], .036, SKIN['a']) for i in range(4)], ball((-.1, -.7, 1.36), .15, SKIN['a'], (1, .5, 1)), line([(-.0, -.7, 1.34), (.12, -.72, 1.48)], .036, SKIN['a']), sandglass(1.15, -.2, 0, .8, .3)), F)
if __name__ == '__main__': main()
