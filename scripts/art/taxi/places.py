"""Taksi oyununun 16 yeri. python places.py CIKTI.png [genişlik örnek ad,ad]: hepsini yan yana çizer.
Her yer 9×9'luk bir arsaya sığar, ön yüzü -y'dedir; uzaktan tanınsın diye çatısında kendi simgesi vardır."""
from concept import *
WHITE = '#FFFFFF'
def star(x, y, z, r, c, d=.12): prism([(math.cos(a) * (r if k % 2 == 0 else r * .45), math.sin(a) * (r if k % 2 == 0 else r * .45)) for k, a in enumerate(np.linspace(pi / 2, 2.5 * pi, 10, endpoint=False))], d, c, loc=(x, y, z), b=.02)
def cross_(x, y, z, s, c, d=.2): m = M(c, .3, coat=.6); box((x, y, z), (s, d, s * .34), m, b=.04); box((x, y, z), (s * .34, d + .01, s), m, b=.04)
def roofsign(f, x=0, y=1.6, z=0, s=1):
    with G(x, y, z, 0, s): f()
def flat(w, d, h, c, trim=WHITE, y=0): body(0, y, w, d, h, c, trim); box((0, y + d / 2, h + .42), (w + .1, d + .1, .3), wood(trim, .4, .4), b=.05); box((0, y + d / 2, h + .5), (w - .4, d - .4, .2), M('#B9BEC6', .8), b=.02)
def glassrow(y, z, w, h, n, c=WHITE, lit=.35, seed=1): windows(0, y, z, w, n, h, w / n * .74, c, lit, seed)

def p_bank(): bank(0, .4)
def p_bakery(): bakery(0, 0)
def p_cinema(): cinema(0, 0)
def p_park():
    prism(rrect(8.8, 8, 1), .06, M('#7CC45C', .95), 'z', loc=(0, 3, .16), b=.01); cyl((0, 3, .2), 2.7, .05, M('#E8D7B2', .9), b=.01); box((0, -.2, .2), (1.5, 2.2, .05), M('#E8D7B2', .9), b=.01); fountain(0, 3)
    for a, b, s, k, c in ((-3.5, 5.8, 1.2, 0, '#3E9E5A'), (3.5, 5.9, 1.25, 2, '#E88B3A'), (-3.7, .9, .75, 1, '#2E8A66'), (3.7, .9, .8, 0, '#57AE4E')): tree_(a, b, s, k, c)
    bench(-2.9, 3.4, 75); bench(2.9, 3.4, -75); [cyl((s * 2.1, -.8, 1.45), .14, 2.7, wood(NAVY)) for s in (-1, 1)]; sign('PARK', 0, -.8, 2.75, 5.0, '#2E8A4E', CREAM, .8, 1.05)
    for i in range(9):
        if abs(i - 4) > 1: box((-4.2 + i * 1.05, -.8, .62), (.75, .1, .16), wood(WHITE), b=.03); [box((-4.2 + i * 1.05 + s * .25, -.8, .5), (.14, .12, .8), wood(WHITE), b=.03) for s in (-1, 1)]
def p_school():
    body(0, 0, 9, 6, 5.4, '#C4583F'); shingles(-4.8, 4.8, 5.6, 7.6, -.4, 2.6, '#3F5FA8', 6, .5, 8); glassrow(0, 4.1, 8, 1.2, 5); [windows(s * 2.9, 0, 1.75, 2.6, 2, 1.4, .95) for s in (-1, 1)]; door_(0, 0, 1.6, 2.3)
    sign('SCHOOL', 0, -.18, 3.05, 4.6); b = wood(CREAM); box((0, .5, 7.6), (1.7, 1.7, 2.2), wood('#C4583F'), b=.05); cyl((0, -.42, 7.9), .58, .1, b, (90, 0, 0)); [line([(0, -.5, 7.9), (dx * .5, -.5, 7.9 + dz * .5), (dx, -.5, 7.9 + dz)], .035, NAVY) for dx, dz in ((0, .4), (.27, .06))]
    lathe([(0, 1.3), (.1, 1.25), (1.25, 0), (0, 0)], wood('#3F5FA8', .36, .5, .12, 1, 'z'), loc=(0, .5, 8.7), seg=4, sm=False).rotation_euler = (0, 0, pi / 4); ball((0, .5, 10.05), .13, brass())
def p_hospital():
    flat(9, 6, 6.6, '#CFE6F2', '#4FA3CF'); glassrow(0, 5.4, 8, 1.1, 5); glassrow(0, 3.6, 8, 1.1, 5, seed=4); box((0, -.8, 2.35), (4.4, 1.7, .25), wood('#2F6FD0'), b=.06); [cyl((s * 1.9, -1.45, 1.2), .09, 2.2, wood(WHITE)) for s in (-1, 1)]
    box((0, -.03, 1.25), (2.6, .12, 2.0), M('#8CCBE4', .06, .2, coat=1), b=.02); winframe(0, 1.25, 2.6, 2.0, -.06, bars=(1, 0)); [windows(s * 3.2, 0, 1.5, 1.6, 1, 1.4, 1.2) for s in (-1, 1)]
    sign('HOSPITAL', 0, -.16, 7.35, 6.2, WHITE, '#1F4FA0', .84, 1.15); box((0, 1.4, 9.05), (2.1, .4, 2.1), wood('#2F6FD0'), b=.12); text('H', (0, 1.16, 9.0), 1.9, M(WHITE, .3, coat=.6), d=.08)   # kırmızı haç korunan bir işarettir, kullanılmaz
def p_supermarket():
    flat(9.2, 6.4, 4.2, '#F6E7C8', '#3C9A5F'); [box((s * 2.95, -.02, 1.55), (2.9, .14, 2.1), glow('#FFE8B0', .5, 'house'), b=.02) for s in (-1, 1)]; [winframe(s * 2.95, 1.55, 2.9, 2.1, -.08, bars=(2, 0)) for s in (-1, 1)]; door_(0, 0, 1.7, 2.3, '#3C9A5F')
    n = 14; [box((-4.6 + (i + .5) * 9.2 / n, -.55, 3.0), (9.2 / n - .01, 1.15, .1), M(WHITE if i % 2 else '#3C9A5F', .7), (-22, 0, 0), .02) for i in range(n)]; sign('SUPERMARKET', 0, -.2, 3.95, 7.6, '#2E7A49', WHITE, .72, .95)
    r = random.Random(5); cs = ('#E8433A', '#FFC21A', '#7CC45C', '#F47B20')
    for s in (-1, 1): box((s * 2.95, -.85, .5), (2.5, .7, .55), raw('#C98B4E'), b=.04); [ball((s * 2.95 - 1.05 + i * .3, -.85 + (i % 2) * .22 - .1, .86), .17, M(cs[(i + (s > 0)) % 4], .35, coat=.4), seg=14) for i in range(8)]
    with G(0, 1.7, 5.0):   # çatıda alışveriş arabası
        ch = M('#DDE5EA', .15, .9); [line([(-1.0, y, .55), (0, y, .5), (1.05, y, .55)], .05, ch) for y in (-.45, .45)]
        for z, k in ((.6, 1.0), (1.0, 1.12), (1.4, 1.25)): [line([(-k, y * k, z), (0, y * k, z), (k, y * k, z)], .045, ch) for y in (-.45, .45)]; [line([(s * k, -.45 * k, z), (s * k, 0, z), (s * k, .45 * k, z)], .045, ch) for s in (-1, 1)]
        [line([(x, y, .6), (x * 1.12, y * 1.12, 1.0), (x * 1.25, y * 1.25, 1.4)], .03, ch) for x in np.linspace(-1, 1, 7) for y in (-.45, .45)]; line([(1.25, -.5, 1.4), (1.6, 0, 1.65), (1.25, .5, 1.4)], .07, M('#E8433A', .3)); [cyl((x, y, .16), .17, .1, M('#23252B', .6), (90, 0, 0)) for x in (-.8, .8) for y in (-.4, .4)]
        for p, q, c in (((-.55, 0, 1.45), .42, '#E8433A'), ((.2, .1, 1.5), .45, '#FFC21A'), ((.8, -.1, 1.45), .36, '#7CC45C')): ball(p, q, M(c, .3, coat=.6))
def p_museum():
    for i, s in enumerate((9.2, 8.8, 8.4)): box((0, 2.6, .24 + i * .2), (s, 7.4 - i * .5, .22), wood('#DCD2BE', .6), b=.04)
    body(0, .9, 8, 5, 4.6, '#D9C7A2', CREAM, .75); t = wood(CREAM, .4, .4); [lathe([(0, 0), (.42, 0), (.42, .18), (.32, .3), (.29, 3.5), (.42, 3.65), (.42, 3.8), (0, 3.8)], t, loc=(x, -.1, .75), seg=28) for x in (-3.4, -2.0, 2.0, 3.4)]
    box((0, .1, 4.95), (8.8, 1.7, .8), t, b=.06); sign('MUSEUM', 0, -.8, 4.95, 5.4, '#8A5A2C', CREAM, .76, .82); door_(0, .9, 1.7, 2.7, '#6B3A22', .75)
    for s, c in ((-1, '#E8433A'), (1, '#2F8FB8')): box((s * 2.7, .72, 2.9), (1.0, .06, 2.4), M(c, .7), b=.01); star(s * 2.7, .66, 3.2, .34, M(CREAM, .5), .04)
    lathe([(0, 0), (2.7, 0), (2.7, .5), (2.5, .6), (2.4, 1.3), (1.7, 2.3), (.7, 2.85), (.25, 2.95), (0, 2.96)], wood('#3FA08C', .35, .5, .08, 1, 'z'), loc=(0, 3.4, 5.4), seg=40); lathe([(0, 0), (.35, 0), (.32, .5), (.45, .55), (.1, 1.0), (0, 1.3)], brass(), loc=(0, 3.4, 8.3))
def p_post():
    body(0, 0, 8.4, 5.6, 4.8, '#E8C24A', WHITE); gable(0, 0, 8.4, 5.6, 5.1, '#C2382C'); glassrow(0, 3.95, 7.4, .95, 5); door_(0, 0, 1.3, 2.2, '#C2382C'); [windows(s * 2.7, 0, 1.6, 2.4, 2, 1.3, .9) for s in (-1, 1)]; sign('POST OFFICE', 0, -.2, 2.95, 6.3, '#C2382C', WHITE, .68, .8)
    with G(0, -.5, 6.05): box((0, 0, 0), (2.1, .2, 1.35), M('#FFFDF5', .5), b=.08); line([(-1.0, -.12, .62), (-.45, -.13, .12), (0, -.13, -.12), (.45, -.13, .12), (1.0, -.12, .62)], .045, '#C2382C'); ball((0, -.13, -.12), .17, M('#C2382C', .4), (1, .5, 1))
    with G(3.7, -1.3, .15): cyl((0, 0, .75), .42, 1.5, M('#D9342B', .25, coat=.8), b=.06); ball((0, 0, 1.5), .44, M('#D9342B', .25, coat=.8), (1, 1, .45)); box((0, -.42, 1.15), (.5, .06, .09), '#23252B', b=.01); cyl((0, 0, .08), .48, .16, '#23252B', b=.03)
def p_pharmacy():
    flat(7.6, 5.4, 4.8, '#BFE6D2', WHITE); glassrow(0, 4.0, 6.6, 1.0, 4); door_(0, 0, 1.2, 2.2, '#1F8F5F'); [box((s * 2.2, -.02, 1.5), (2.0, .14, 1.7), glow('#E8FFF0', .4, 'house'), b=.02) for s in (-1, 1)]; [winframe(s * 2.2, 1.5, 2.0, 1.7, -.08, bars=(1, 0)) for s in (-1, 1)]
    for s in (-1, 1): [lathe([(0, 0), (.16, 0), (.16, .32), (.07, .42), (.07, .5), (0, .5)], M(c, .15, coat=.6), loc=(s * 2.2 - .6 + i * .4, -.16, .72), seg=18) for i, c in enumerate(('#E8745A', '#5AA9E6', '#FFC21A', '#8E86D6'))]
    sign('PHARMACY', 0, -.2, 2.95, 5.4, '#1F8F5F', WHITE, .7, .84); box((0, 1.2, 6.5), (2.2, .5, 2.2), wood(WHITE), b=.14); cross_(0, .92, 6.5, 1.7, '#1FA866', .14)
def p_zoo():
    st = wood('#D9B27C', .6, .1, .15); prism(rrect(8.8, 8, 1), .06, M('#7CC45C', .95), 'z', loc=(0, 3.2, .16), b=.01); box((0, .6, .2), (2.4, 3.4, .05), M('#E8D7B2', .9), b=.01)
    for s in (-1, 1): box((s * 2.3, 0, 2.0), (1.5, 1.3, 3.8), st, b=.12); box((s * 2.3, 0, 4.0), (1.8, 1.6, .3), wood('#8E4F2C'), b=.06)
    prism([(-3.1, 0), (3.1, 0)] + [(math.cos(a) * 3.1, math.sin(a) * 1.5 + .5) for a in np.linspace(.05, pi - .05, 20)], .7, wood('#3E8E4F'), loc=(0, 0, 4.15), b=.08); text('ZOO', (0, -.4, 5.05), 1.5, wood('#FFD35A', .4, .4), d=.08).data.space_character = 1.15
    for s in (-1, 1): [cyl((s * (3.3 + i * .3), .1, 1.0), .06, 1.8, wood(NAVY)) for i in range(4)]; box((s * 3.8, .1, 1.75), (1.3, .1, .1), wood(NAVY), b=.02)
    Y, B = M('#F2B53A', .6), M('#9A5B22', .7)   # zürafa
    with G(-2.4, 4.0, .15, -20): [cyl((x, y, 1.0), .17, 2.0, Y) for x in (-.4, .4) for y in (-.6, .6)]; ball((0, 0, 2.3), .85, Y, (.8, 1.25, .75)); line([(0, -.7, 2.6), (0, -1.15, 4.0), (0, -1.35, 5.5)], [.4, .28, .24], Y); ball((0, -1.6, 5.75), .38, Y, (.8, 1.35, .8)); [cyl((s * .16, -1.35, 6.2), .05, .5, Y) for s in (-1, 1)]; [ball((s * .16, -1.35, 6.45), .09, B, seg=12) for s in (-1, 1)]; [ball((s * .27, -1.75, 5.88), .06, '#1E1716', seg=12) for s in (-1, 1)]; r = random.Random(1); [ball((math.cos(a) * .24, -.75 - .42 * (z - 2.7) / 2.8 * 1.3 + math.sin(a) * .2, z), .13, B, (1, 1, 1.2), seg=10) for z, a in ((r.uniform(2.9, 5.2), r.uniform(0, 6.3)) for _ in range(16))]; [ball((math.cos(a) * .62, math.sin(a) * .95, 2.3 + r.uniform(-.2, .35)), .2, B, (1, 1, .9), seg=10) for a in np.linspace(0, 6, 9)]
    E = M('#9AA3AE', .75)   # fil
    with G(1.2, 2.6, .15, 25, .85): [cyl((x, y, .6), .3, 1.2, E) for x in (-.55, .55) for y in (-.65, .65)]; ball((0, 0, 1.75), 1.15, E, (.95, 1.15, .85)); ball((0, -1.35, 2.3), .72, E); [ball((s * .85, -1.15, 2.35), .6, E, (.75, .18, 1.0), (0, 0, s * 20)) for s in (-1, 1)]; line([(0, -1.9, 2.2), (0, -2.35, 1.5), (0, -2.2, .8), (0, -2.55, .55)], [.24, .2, .15, .12], E); [ball((s * .32, -1.95, 2.5), .07, '#1E1716', seg=12) for s in (-1, 1)]
    tree_(-3.7, 6.6, 1.1, 0, '#3E9E5A'); tree_(3.8, 6.8, 1.2, 0, '#57AE4E'); tree_(0, 6.9, 1.0, 2, '#E88B3A')
def p_restaurant():
    body(0, 0, 8.2, 5.4, 5.0, '#D9614C', CREAM); shingles(-4.4, 4.4, 5.25, 7.1, -.4, 2.0, '#6B3A22', 5, .5, 4); door_(0, 0, 1.3, 2.2, '#2E7A49'); [windows(s * 2.55, 0, 1.6, 2.2, 1, 1.5, 1.8, lit=1) for s in (-1, 1)]; glassrow(0, 4.1, 7, 1.0, 4, CREAM)
    n = 13; [box((-4.1 + (i + .5) * 8.2 / n, -.55, 2.75), (8.2 / n - .01, 1.15, .1), M(CREAM if i % 2 else '#2E7A49', .7), (-24, 0, 0), .02) for i in range(n)]; sign('RESTAURANT', 0, -.2, 3.3, 6.2, '#2E7A49', CREAM, .64, .74)
    with G(0, .3, 7.6): cyl((0, 0, 0), 1.25, .16, M(WHITE, .15, coat=.6), (90, 0, 0), .05); cyl((0, -.1, 0), .85, .06, M('#F3EDE0', .2, coat=.6), (90, 0, 0), .02); ch = M('#DDE5EA', .15, .9); cyl((-1.75, 0, -.35), .09, 1.6, ch); [cyl((-1.75 + d, 0, .75), .05, .75, ch) for d in (-.2, 0, .2)]; box((-1.75, 0, .4), (.5, .1, .16), ch, b=.04); cyl((1.75, 0, -.35), .09, 1.6, ch); ball((1.75, 0, .75), .28, ch, (.7, .35, 1.8))
    for s in (-1, 1): cyl((s * 2.9, -2.0, .95), .75, .08, wood(WHITE), b=.02); cyl((s * 2.9, -2.0, .5), .07, .85, wood(NAVY)); [stool_(s * 2.9 + d, -2.0) for d in (-1.05, 1.05)]; cyl((s * 2.9, -2.0, 1.7), .04, 1.6, wood(WHITE)); lathe([(0, .5), (1.15, 0), (1.1, 0), (0, .4)], M('#E8433A' if s < 0 else '#FFC21A', .7), loc=(s * 2.9, -2.0, 2.3), seg=8, sm=False)
def stool_(x, y): cyl((x, y, .6), .28, .1, wood('#E8745A'), b=.03); cyl((x, y, .35), .06, .5, wood(NAVY))
def p_library():
    body(0, 0, 8.6, 5.6, 5.6, '#7E8FC9', CREAM); gable(0, 0, 8.6, 5.6, 5.9, '#3F4F93'); door_(0, 0, 1.5, 2.4, '#6B3A22'); r = random.Random(3); cs = ('#E8433A', '#FFC21A', '#3C9A5F', '#2F8FB8', '#F06A7A', '#F47B20')
    for s in (-1, 1):   # vitrinde kitaplar
        box((s * 2.6, -.02, 1.7), (2.4, .14, 2.3), glow('#FFE3A6', .5, 'house'), b=.02); winframe(s * 2.6, 1.7, 2.4, 2.3, -.06, bars=(0, 0))
        for k in range(3): box((s * 2.6, -.14, .62 + k * .76), (2.3, .2, .07), raw('#A5673A'), b=.01); [box((s * 2.6 - 1.0 + i * .2, -.15, .66 + k * .76 + (h := r.uniform(.42, .58)) / 2), (.16, .16, h), M(r.choice(cs), .6), b=.015) for i in range(11)]
    sign('LIBRARY', 0, -.18, 3.6, 5.4); glassrow(0, 4.75, 7.4, .9, 5)
    with G(0, -.2, 8.75, 0, 1.25):   # açık kitap
        for s in (-1, 1): box((s * .82, 0, .3), (1.66, 1.2, .12), M('#E8433A', .5), (38, s * -14, 0), .04); box((s * .8, -.07, .4), (1.52, 1.06, .16), M('#FFFDF2', .7), (38, s * -14, 0), .05); [box((s * .8, -.36 + i * .17, .33 + i * .135), (1.1, .03, .012), '#8A94A6', (38, s * -14, 0), .002) for i in range(5)]
def p_hotel():
    flat(7.6, 6, 9.2, '#F0C9A0', '#8E2445'); [glassrow(0, 3.9 + i * 1.75, 6.6, 1.15, 4, WHITE, .45, i + 2) for i in range(3)]
    for i in range(3): [box((-3.3 + (k + .5) * 1.65, -.26, 3.2 + i * 1.75), (1.35, .4, .1), wood('#8E2445'), b=.02) for k in range(4)]
    box((0, -.95, 2.7), (3.6, 1.9, .3), wood('#8E2445'), b=.07); [cyl((s * 1.55, -1.7, 1.35), .09, 2.4, brass()) for s in (-1, 1)]; door_(0, 0, 1.8, 2.25, '#6B3A22'); box((0, -1.4, .17), (1.7, 2.6, .05), M('#C2261C', .9), b=.01); [windows(s * 2.75, 0, 1.55, 1.4, 1, 1.4, 1.1) for s in (-1, 1)]
    for i, ch in enumerate('HOTEL'): box(((i - 2) * 1.2, 1.0, 10.65), (1.05, .35, 1.4), wood('#8E2445', .4, .4), b=.08); text(ch, ((i - 2) * 1.2, .8, 10.62), 1.1, glow('#FFE9A0', 1.2, 'street'), d=.04)
    [star((i - 1) * .75, -1.95, 3.15, .3, M('#FFC21A', .3, coat=.5), .08) for i in range(3)]
def p_station():
    body(0, 0, 9.2, 5.4, 4.4, '#B9583F', CREAM); [windows(s * 3.2, 0, 1.75, 2.2, 2, 1.7, .8) for s in (-1, 1)]; [door_(x, 0, 1.2, 2.4, NAVY) for x in (-.95, .95)]; shingles(-4.9, 4.9, 4.65, 6.3, -.4, 2.2, '#4A5568', 5, .5, 6)
    box((0, .6, 5.9), (3.4, 2, 2.9), wood('#B9583F'), b=.06); gable(0, -.4, 3.4, 2, 7.35, '#4A5568', CREAM, 1.2); cyl((0, -.46, 6.35), .8, .14, wood(CREAM), (90, 0, 0)); torus((0, -.55, 6.35), .8, .07, brass(), (90, 0, 0)); [line([(0, -.58, 6.35), (dx * .5, -.58, 6.35 + dz * .5), (dx, -.58, 6.35 + dz)], .05, NAVY) for dx, dz in ((0, .58), (.36, .1))]
    sign('TRAIN STATION', 0, -.22, 3.35, 7.4, NAVY, '#FFD35A', .68, .85); R_ = M('#8A94A6', .3, .8); [box((0, 5.0 + 1.6 + d, .28), (9.2, .1, .12), R_, b=.02) for d in (-.45, .45)]; [box((-4.3 + i * .72, 6.6, .2), (.3, 1.5, .1), raw('#8A5A2C'), b=.02) for i in range(13)]
    with G(2.6, -1.9, .15, 90, .8):   # önünde küçük lokomotif anıtı
        box((0, 0, .15), (1.7, 3.2, .3), wood('#D9C7A2'), b=.05); m = M('#2F8F5F', .25, coat=.8); cyl((0, -.35, 1.0), .5, 1.7, m, (90, 0, 0), .05); box((0, .85, 1.2), (1.15, .95, 1.4), m, b=.07); box((0, .85, 1.98), (1.35, 1.15, .14), M('#C2382C', .4), b=.04); lathe([(0, 0), (.13, 0), (.13, .4), (.24, .6), (.24, .66), (0, .66)], brass(), loc=(0, -.85, 1.42)); ball((0, -.2, 1.5), .2, brass()); [cyl((s * .6, y, .55), .3, .12, M('#C2382C', .4), (0, 90, 0), .03) for s in (-1, 1) for y in (-.8, -.1, .8)]
def p_castle():
    st = wood('#B9B4C6', .65, .1, .1); dk = wood('#9A94AC', .65, .1, .1)
    def battl(x0, x1, y, z, ax='x'):
        n = round((x1 - x0) / .8); [box((x0 + (i + .5) * (x1 - x0) / n, y, z + .28) if ax == 'x' else (y, x0 + (i + .5) * (x1 - x0) / n, z + .28), (.45, .45, .56), st, b=.05) for i in range(n)]
    box((0, 2.8, 2.6), (7.4, 5.2, 4.9), st, b=.08); battl(-3.6, 3.6, .3, 5.05)
    for sx in (-1, 1):
        for y in (.3, 5.3):
            x = sx * 3.6; cyl((x, y, 3.4), 1.05, 6.6, st, b=.06); cyl((x, y, 6.85), 1.25, .5, dk, b=.05); [box((x + math.cos(a) * 1.05, y + math.sin(a) * 1.05, 7.3), (.42, .42, .5), st, (0, 0, math.degrees(a)), .05) for a in np.linspace(0, 2 * pi, 8, endpoint=False)]
            if y < 1: lathe([(0, 2.5), (.1, 2.3), (1.15, 0), (0, 0)], wood('#5A4FB0' if sx < 0 else '#C2382C', .4, .4, .1, 1, 'z'), loc=(x, y, 7.3), seg=32); cyl((x, y, 10.1), .035, .9, brass()); prism([(0, 0), (.8, .2), (0, .42)], .03, M('#FFC21A', .6), loc=(x, y, 10.1), b=.004); [box((x, y - 1.04, z), (.24, .1, .7), '#2A2733', b=.03) for z in (2.6, 5.2)]
    box((0, 3.4, 6.6), (3.6, 3, 4), st, b=.08); battl(-1.8, 1.8, 2.0, 8.6); [box((s * .8, 1.88, 7.0), (.42, .1, .95), glow('#FFD58A', .8, 'house'), b=.03) for s in (-1, 1)]
    prism([(-1.15, 0), (1.15, 0), (1.15, 1.7)] + [(math.cos(a) * 1.15, 1.7 + math.sin(a) * .95) for a in np.linspace(.1, pi - .1, 12)] + [(-1.15, 1.7)], .3, dk, loc=(0, .15, .1), b=.04); prism([(-.9, 0), (.9, 0), (.9, 1.65)] + [(math.cos(a) * .9, 1.65 + math.sin(a) * .75) for a in np.linspace(.1, pi - .1, 12)] + [(-.9, 1.65)], .2, wood('#6B3A22', .5, .2, .2, 1, 'z'), loc=(0, .02, .1), b=.03); [ball((s * .18, -.12, 1.2), .08, brass(), seg=12) for s in (-1, 1)]
    box((0, -1.0, .16), (2.0, 2.1, .14), raw('#A66A38'), b=.03); sign('CASTLE', 0, .1, 3.75, 4.4, '#5A4FB0', '#FFD35A', .72, .86)
PLACES = dict(zip('bank bakery cinema park school hospital supermarket museum post-office pharmacy zoo restaurant library hotel train-station castle'.split(), (p_bank, p_bakery, p_cinema, p_park, p_school, p_hospital, p_supermarket, p_museum, p_post, p_pharmacy, p_zoo, p_restaurant, p_library, p_hotel, p_station, p_castle)))

if __name__ == '__main__':
    out = sys.argv[1]; w, n = (int(v) for v in (sys.argv[2:4] or (1600, 12))); names = sys.argv[4].split(',') if len(sys.argv) > 4 else list(PLACES)
    s = scene(w, n); s.render.film_transparent = False; cols = min(4, len(names)); rows = math.ceil(len(names) / cols); s.render.resolution_y = round(w * rows / cols * .98)
    box((0, 0, -.1), (300, 300, .2), M('#8CC96A', .95), b=.001)
    for i, nm in enumerate(names):
        with G((i % cols - (cols - 1) / 2) * 13, ((rows - 1) / 2 - i // cols) * 23, 0): prism(rrect(11.4, 12.6, .6), .2, wood('#E9DFC9', .6, .15, .05), 'z', loc=(0, 2.6, .05), b=.05); PLACES[nm]()
    sky((.10, .38, .92), (.42, .68, 1.0), 1.0); sun((math.radians(48), math.radians(-18), math.radians(-32)), 4.1, .02, (1, .9, .72))
    for g in GLOW.values(): [setattr(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value', p) for m, p in g]
    for l in LAMPS.values(): [setattr(o, 'hide_render', True) for o, _ in l]
    c = kit.camera((0, -120, 82), (0, 2.4, 3.2), ortho=13 * cols * (1 if cols >= rows else 1)); c.data.clip_end = 500; s.camera = c; c.data.sensor_fit = 'HORIZONTAL'
    s.render.filepath = os.path.abspath(out); bpy.ops.render.render(write_still=True)
