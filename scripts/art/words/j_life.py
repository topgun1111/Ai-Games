"""İnsanlar, beden, giysi, ev işleri, oyunlar, sınıf (AG-034)."""
from i_things import *
W.clear()
PJ = dict(shirt='#7FC4F0', pants='#7FC4F0', sleeve=1)
def floor_(w=3.4, d=2.2, c='#E9C99A'): box((0, 0, -.05), (w, d, .1), c, b=.03)
def bang(x, z, c='#F5862B', n=3, r=.3): [line([(x + math.cos(a) * r, -.3, z + math.sin(a) * r), (x + math.cos(a) * r * 1.7, -.3, z + math.sin(a) * r * 1.7)], .035, c, 3) for a in np.linspace(.3, pi - .3, n)]

# ---- sınıf ------------------------------------------------------------------
tw('stand_up', lambda: (chair(0, .62), boy(L=(-.42, -.1, .05), Rr=(.42, -.1, .05), face='happy'), arrow(1.05, -.1, 1.9, GREEN, 1.3, ry=180)))
tw('sit_down', lambda: (chair(0, .2), boy(y=.05, sit=True, L=(-.25, -.5, .15), Rr=(.25, -.5, .15), feet=((-.2, -.75, .06), (.2, -.75, .06)), face='happy'), arrow(1.05, -.1, .65, GREEN, 1.3)))
tw('listen', lambda: (girl(Rr=(.56, -.12, 1.06), L=(-.42, -.1, .05), face='smile', tilt=8, hair='pony', hc='brown', reach=.8), [curve(.72, -.2, 1.72, .3 + i * .22, -38, 38, '#2F6FC4', .045, head=.01) for i in range(3)]))
tw('point_to', lambda: (boy(x=-.7, Rr=(.75, -.12, .62), L=(-.42, -.1, .05), face='open', reach=.8), line([(.02, -.12, 1.2), (.2, -.12, 1.2)], .04, SK), star(1.25, -.1, 1.2, .5), [ball((.36 + i * .16, -.12, 1.2), .03, '#F5862B') for i in range(3)]))
tw('share', lambda: (boy(x=-.85, rot=40, L=(-.15, -.6, .5), Rr=(.2, -.6, .5), face='happy'), girl(x=.85, rot=-40, L=(-.2, -.6, .5), Rr=(.15, -.6, .5), face='happy'), box((-.17, -.62, 1.1), (.28, .3, .16), '#C98A4B', b=.05), box((.17, -.62, 1.1), (.28, .3, .16), '#C98A4B', b=.05), go(-.1, -.55, -.75, .55, GREEN, .8), go(.1, .55, -.75, .55, GREEN, .8)))
tw('wait', lambda: (chair(-.45, .2, c='#F5862B'), boy(x=-.45, y=.05, sit=True, L=(-.12, -.45, .15), Rr=(.12, -.45, .15), feet=((-.2, -.75, .06), (.2, -.75, .06))), sandglass(.95, -.1, .0, 1.25, .5)))
tw('erase', lambda: (bigboard(lambda: (text('A B C', (-.75, -.08, 2.3), .5, '#FFFFFF'), box((.75, -.05, 2.05), (1.2, .02, .8), '#4E8271', b=.01))), girl(x=.55, y=-.75, rot=180, L=(-.3, -.35, 1.05), Rr=(.42, -.1, .05), reach=.95, hair='pony', hc='brown'), box((.85, -.3, 1.72), (.42, .16, .2), '#F7B32B', b=.03)), S)
tw('whisper', lambda: (girl(x=-.42, rot=62, L=(-.1, -.42, .92), Rr=(.2, -.42, .92), face='open', hair='pony', hc='brown'), boy(x=.62, rot=8, face='happy', tilt=-7), bubble(-.6, 2.65, lambda x, y, z: text('psst', (x, y, z), .3, '#8E9AAA', d=.01), s=.85)))
tw('line_up', lambda: (floor_(4.6, 1.4, '#D8DCE2'), [k(x=-1.6 + i * 1.05, rot=68, face='happy', **kw) for i, (k, kw) in enumerate(((boy, {}), (girl, {}), (boy, dict(hair='curly', hc='black', skin='d', shirt='#29A84A')), (girl, dict(hair='long', hc='blond', shirt='#4F9FE0'))))]), T)
tw('exam', lambda: (box((0, 0, 1.25), (1.9, .06, 2.4), '#FFFFFF', b=.01), text('TEST', (-.2, -.05, 2.18), .36, '#22324A', d=.01), [(text(str(i + 1), (-.75, -.05, 1.72 - i * .42), .24, '#2F6FC4', d=.006), [torus((-.42 + j * .38, -.05, 1.72 - i * .42), .1, .018, '#7F93AD', (90, 0, 0)) for j in range(4)], cyl((-.42 + (i * 5 % 4) * .38, -.06, 1.72 - i * .42), .085, .03, '#22324A', (90, 0, 0))) for i in range(4)], pencil((.5, -.25, .55), (1.25, -.35, 1.6), r=.075)), S)
tw('homework', lambda: (house(-1.05, .7, 1.3, 1.0, .95, rh=.65, chim=False, win=False), book(-.25, -.75, 0, 12, '#2F6FC4', 1.25), paper(.75, -.65, .02, .85, 1.1, -10, 6), tick(.95, -.85, .2, .3), pencil((.45, -1.15, .06), (1.35, -.35, .3), r=.055)), I)
tw('calculator', lambda: (box((0, 0, .12), (1.5, 2.2, .24), '#3A404B', b=.09), box((0, .72, .26), (1.2, .45, .04), '#BFE3C8', b=.02), text('25', (.3, .72, .29), .36, '#22324A', (0, 0, 0), .004), [box((-.42 + i * .28, .22 - j * .33, .28), (.22, .25, .1), RED if (i, j) == (3, 3) else '#F5862B' if i == 3 else '#F4F6F8', b=.03) for i in range(4) for j in range(4)]), (2, -7, 8))
tw('stapler', lambda: (box((0, 0, .08), (2.3, .5, .14), '#3A404B', b=.05), box((-.05, 0, .52), (2.2, .4, .22), RED, (0, 9, 0), .09), box((-.02, 0, .33), (2.0, .28, .12), STEEL, (0, 7, 0), .02), cyl((-1.0, 0, .32), .24, .46, RED, (90, 0, 0)), [box((.75 + i * .3, -.65, .03), (.2, .03, .03), STEEL, b=.004) for i in range(3)]), I)
tw('spell', lambda: ([tile(c, -1.25 + i * 1.25, .4, k) for i, (c, k) in enumerate((('C', RED), ('A', '#2F6FC4'), ('T', GREEN)))], [curve(-.62 + i * 1.25, -.1, .95, .35, 160, 25, '#F5862B', .045) for i in range(2)], cat(0, .9, 0, .75, .0)), (1.2, -10, 3))
tw('rule', lambda: (box((0, 0, 1.45), (2.3, .1, 2.5), WOOD, b=.05), box((0, -.05, 1.45), (2.05, .06, 2.25), '#FFFFFF', b=.02), box((0, -.09, 2.35), (2.05, .05, .4), RED, b=.02), text('1  2  3', (0, -.13, 2.35), .26, '#FFFFFF', d=.004), [(sgn(-.7, -.1, 1.8 - i * .56, .3), line([(-.35, -.1, 1.8 - i * .56), (.8, -.1, 1.8 - i * .56)], .035, '#A9B4C4')) for i, sgn in enumerate((tick, tick, cross))]), S)

# ---- şekiller ----------------------------------------------------------------
def shape(p, c): prism(p, .35, M(c, .3), b=.06)
tw('circle_shape', lambda: cyl((0, 0, 1), 1, .35, M('#2F8FD6', .3), (90, 0, 0), .06, seg=72), S); tw('square_shape', lambda: shape([(-.9, 0), (.9, 0), (.9, 1.8), (-.9, 1.8)], RED), S)
tw('triangle_shape', lambda: shape([(-1.1, 0), (1.1, 0), (0, 1.9)], GREEN), S); tw('rectangle_shape', lambda: shape([(-1.3, 0), (1.3, 0), (1.3, 1.3), (-1.3, 1.3)], '#F5862B'), S)

# ---- zaman ---------------------------------------------------------------------
tw('tomorrow', lambda: three(2), F, False); tw('usually', lambda: often(24), F, False)
tw('month', lambda: E.cal(lambda i, j: '#F7B32B'), F, False)
def year_(): box((0, 0, 1.3), (2.5, .1, 2.6), '#FFFFFF', b=.05); box((0, -.02, 2.42), (2.5, .13, .34), RED, b=.05); text('1 - 12', (0, -.1, 2.42), .26, '#FFFFFF', d=.004); [box((-.87 + i % 4 * .58, -.09, 1.85 - i // 4 * .68), (.5, .06, .58), ('#7FC4F0', '#7BC96A', '#F7B32B', '#E8895A')[((i + 1) // 3) % 4], b=.03) for i in range(12)]; [text(str(i + 1), (-.87 + i % 4 * .58, -.13, 1.85 - i // 4 * .68), .3, '#FFFFFF', d=.005) for i in range(12)]
tw('year', year_, F, False)
tw('next_week', lambda: (E.cal(lambda i, j: '#F7B32B' if j == 2 else ('#9CC3E6' if j == 1 else '#E3E9F0')), curve(1.35, -.2, 1.03, .24, 90, -90, RED, .05)), F, False)
def clk(h, m, f): B.clock(-.75, .1, 1.35, h, m, .8); f()
tw('early', lambda: clk(8, 40, lambda: (box((1.0, .5, 1.1), (1.3, .1, 2.2), '#8A5232', b=.02), text('9:00', (1.0, .42, 1.85), .34, '#FFFFFF'), boy(x=1.0, y=-.2, s=.85, face='happy', Rr=(.4, -.2, 1.0), L=(-.42, -.1, .05)), tick(.25, -.3, .45, .5))), T)
tw('late', lambda: clk(9, 20, lambda: (box((1.35, .5, 1.1), (1.2, .1, 2.2), '#8A5232', b=.02), text('9:00', (1.35, .42, 1.85), .34, '#FFFFFF'), boy(x=.65, y=-.3, s=.85, rot=60, face='open', lean=14, feet=((-.15, -.5, .1), (.15, .5, .35)), Rr=(.35, -.42, .6), L=(-.35, .3, .35)), cross(-.05, -.3, .4, .5))), T)
tw('midnight', lambda: (box((0, .3, 1.3), (3.0, .1, 2.6), '#1E2B57', b=.05), B.clock(-.55, .05, 1.2, 12, 0, .82), crescent(.95, .1, 1.95, .34), [star(x, .2, z, r, '#FFE27A', .04, .6) for x, z, r in ((.6, 1.1, .1), (1.2, 1.2, .13), (.85, .6, .09), (-1.2, 2.35, .1), (.35, 2.35, .08))]), S, False)

# ---- aile ------------------------------------------------------------------------
tw('twins', lambda: [boy(x=x, face='happy', hair='spiky', shirt='#2AA6A6', L=(-.42, -.1, .05), Rr=(.42, -.1, .05)) for x in (-.5, .5)] and None)
def tree_(): 
    line([(0, .5, -.6), (0, .5, 1.0)], .28, '#8A5A35'); [ball(p, r, M('#6DBB57', .9), (1, .35, 1)) for p, r in (((0, .7, 4.0), 1.6), ((-2.0, .7, 3.4), 1.5), ((2.0, .7, 3.4), 1.5), ((-1.3, .7, 1.9), 1.3), ((1.3, .7, 1.9), 1.3), ((0, .7, 2.8), 1.6))]
    import a_people as A; [A.bust(k, x, z) for k, x, z in (('gf', -1.9, 3.3), ('gm', -.65, 3.3), ('gf', .65, 3.3), ('gm', 1.9, 3.3), ('mum', -.75, 1.75), ('dad', .75, 1.75), ('boy', -.55, .25), ('girl', .55, .25))]
tw('family_tree', tree_, (.6, -10, 1.0), False)
tw('siblings', lambda: (boy(x=-.9, face='happy', Rr=(.6, .05, .55), L=(-.42, -.1, .05), h=.95), girl(x=.05, face='laugh', s=.92), boy(x=.9, s=.72, face='happy', hair='curly', hc='brown', shirt='#F7B32B', L=(-.5, .05, .7))))
def pair_(i): man(x=-.55, Rr=(.42, -.1, .05), face='happy', coat='#22324A', shirt='#FFFFFF', collar='#FFFFFF', pants='#22324A', sleeve=1, hc='black'); woman(x=.6, L=(-.42, -.1, .05), dress='#FFFFFF', shoes='#FFFFFF', face='happy', hc='light'); [ball((.6 + .3 * math.cos(a), -.5, 1.05 + .1 * math.sin(a)), .09, c) for a, c in zip(np.linspace(0, 6, 7), ('#EE5A8A', '#FFFFFF', '#F7C948') * 3)]; heart(.02, 0, 3.0, .4); arrow((-.55, .6)[i], -.1, 2.95, s=.9)
tw('husband', lambda: pair_(0)); tw('wife', lambda: pair_(1))

# ---- beden ----------------------------------------------------------------------
def body_(tip, ry=0, s=.55, **k): boy(**{**dict(L=(-.45, -.1, .05), Rr=(.45, -.1, .05), sleeve=.2, pants='#2F5DA8', face='happy'), **k}); arrow(*tip, s=s, ry=ry)
tw('shoulder', lambda: body_((.5, -.12, 1.2), 60)); tw('elbow', lambda: (boy(Rr=(.2, -.35, .5), L=(-.45, -.1, .05), sleeve=.2, face='happy'), arrow(.62, -.1, .84, s=.6, ry=90)))
def shortsboy(tip, ry, s=.55): person(h=.78, hair='short', shirt='#E5484D', pants=SK, L=(-.45, -.1, .05), Rr=(.45, -.1, .05), face='happy', shoes='#FFFFFF'); lathe([(.33, .1), (.36, -.05), (.4, -.16), (.2, -.16), (.1, 0)], '#2F5DA8', (0, 0, .58)); arrow(*tip, s=s, ry=ry)
tw('knee', lambda: shortsboy((.42, -.2, .32), 90)); tw('stomach', lambda: (boy(shirt='#4F8FE0', L=(-.5, -.1, .3), Rr=(.5, -.1, .3), face='happy'), torus((0, -.32, .82), .2, .03, '#FF4B33', (90, 0, 0)), arrow(.28, -.4, .82, s=.6, ry=90)))
tw('cheek', lambda: C.face_big((.52, -.4, -.12), 90), F, False); tw('toe', lambda: (foot1(), arrow(-.42, -.78, .5, s=.7)), (3.5, -8, 6))
def foot1():
    line([(0, .75, .3), (.03, .2, .3), (.05, -.35, .22)], [.33, .38, .42], SK); line([(0, .75, .3), (0, .85, .9), (0, .85, 1.5)], [.33, .28, .3], SK); cyl((0, .85, 1.6), .37, .5, '#2F5DA8')
    for i, (x, y, q) in enumerate(((-.3, -.78, .2), (-.03, -.86, .145), (.18, -.8, .13), (.35, -.68, .12), (.48, -.52, .105))): ball((x, y, q * .95), q, SK, (.95, 1.25, .9)); ball((x, y - q * .75, q * 1.45), q * .55, '#FFE3DC', (1, .9, .45), (35, 0, 0))
def eyes_(c): head('long', 'brown', 'a', 'smile', girl=True); [(ball((q * .175, -.42, .02), .115, '#FFFFFF', (1, .5, .85)), ball((q * .175, -.475, .02), .075, c, (1, .4, 1)), ball((q * .175, -.505, .02), .035, '#1A1412', (1, .3, 1)), ball((q * .175 + .025, -.52, .05), .016, '#FFFFFF')) for q in (-1, 1)]
for n, c in (('brown_eyes', '#7A4420'), ('blue_eyes', '#2F8FE8'), ('green_eyes', '#2FA84A')): tw(n, lambda c=c: eyes_(c), F, False)
def freck(): head('pony', 'red', 'a', 'happy', girl=True); [ball((q * (.2 + dx), -.437 + .12 * (dx + .06) , -.07 + dz), .016, '#B5652E', (1, .4, 1)) for q in (-1, 1) for dx, dz in ((0, 0), (.07, .015), (-.06, .02), (.03, -.05), (.1, -.04), (-.04, -.045))]
tw('freckles', freck, F, False)
tw('ponytail', lambda: (lathe([(0, .3), (.6, .3), (.58, .55), (.42, .8), (.2, .9), (0, .9)], '#2AA6A6'), headp()), F, False)
def headp():
    with G(0, 0, 1.55, 100): head('pony', 'brown', 'a', 'happy', girl=True)
    arrow(-.78, 0, 1.98, s=.5)
def plaits(): 
    girl(hair='bob', hc='light', face='happy')
    for q in (-1, 1): [ball((q * (.5 + .03 * (i % 2)), -.12, 1.32 - i * .13), .1, '#9A6437', (1, .9, .8)) for i in range(6)]; torus((q * .51, -.12, .58), .05, .03, RED); ball((q * .51, -.12, .5), .07, '#9A6437', (.8, .8, 1.3))
tw('plaits', plaits)

# ---- huy ---------------------------------------------------------------------------
tw('kind', lambda: (girl(x=-.75, rot=35, L=(-.1, -.6, .5), Rr=(.35, -.6, .62), face='happy'), boy(x=.75, rot=-20, face='sad', sit=True, z=-.35, feet=((-.2, -.75, .42), (.2, -.75, .42))), flower(-.12, -.6, 1.0, '#EE5A8A', .9), heart(0, 0, 2.35, .42)))
tw('clever', lambda: (boy(glasses=True, face='happy', Rr=(.5, -.2, 1.0), L=(-.3, -.42, .3), hair='side'), book(-.25, -.5, .85, 0, '#2F6FC4', .7), ball((.72, 0, 2.25), .26, M('#FFE27A', .2, emit=.8)), cyl((.72, 0, 1.97), .11, .16, STEEL), [line([(.72 + .36 * math.cos(a), 0, 2.27 + .36 * math.sin(a)), (.72 + .5 * math.cos(a), 0, 2.27 + .5 * math.sin(a))], .03, '#F7B32B', 3) for a in np.linspace(-.3, pi + .3, 7)]))
tw('brave', lambda: (boy(x=-.55, rot=25, face='smile', L=(-.35, -.5, .5), Rr=(.45, -.4, .85), hair='spiky', shirt='#F5862B'), line([(-.05, -.5, 1.15), (.25, -.62, 1.55)], .035, WOOD), prism([(-.32, .4), (.32, .4), (.32, 0), (0, -.38), (-.32, 0)], .09, M('#2F6FC4', .3), loc=(-.95, -.62, 1.1), b=.04), star(-.95, -.7, 1.12, .16), dragon_(1.05, .1)), T)
def dragon_(x, y):
    with G(x, y, 0, -35, .85): ball((0, .2, .55), .5, '#4FA845', (.9, 1.1, 1)); ball((0, -.2, 1.35), .42, '#4FA845', (1, 1, .9)); ball((0, -.55, 1.22), .27, '#8FD06A', (1.1, .9, .7)); [ball((q * .17, -.55, 1.5), .08, '#221A18') for q in (-1, 1)]; [cyl((q * .2, -.05, 1.75), .09, .3, '#F7E3B5', (0, q * 12, 0), r2=.01) for q in (-1, 1)]; ball((0, -.05, .5), .36, '#D8F0B8', (.9, .9, 1.1)); [prism([(0, 0), (q * .7, .5), (q * .75, -.05), (q * .4, -.15)], .05, '#F5862B', loc=(q * .3, .35, .8)) for q in (-1, 1)]; [ball((q * .25, -.1, .1), .17, '#4FA845', (1, 1.4, .7)) for q in (-1, 1)]
tw('shy', lambda: (girl(L=(-.14, -.52, .92), Rr=(.14, -.52, .92), face='smile', tilt=9, hair='long', hc='brown', shirt='#F59BB4', feet=((-.12, 0, .06), (.14, -.05, .06))),))

# ---- giysi ----------------------------------------------------------------------------
def pyj(): 
    boy(**PJ, face='sleep', L=(-.66, -.15, 1.0), Rr=(.2, -.5, .85), collar='#FFFFFF'); [star(x, y, z, .07, '#FFFFFF', .02, .1) for x, y, z in ((-.12, -.335, .75), (.14, -.335, .85), (0, -.31, 1.0), (-.17, -.17, .4), (.17, -.17, .3))]; crescent(.85, .1, 2.1, .3)
tw('pyjamas', pyj)
def slip(x, c, rot): 
    with G(x, 0, 0, rot): box((0, 0, .08), (.62, 1.45, .14), '#F7E3C5', b=.07); ball((0, -.33, .2), .37, c, (.95, 1.25, .8)); cyl((0, .1, .3), .27, .06, '#FFFFFF', (62, 0, 0)); ball((0, -.45, .5), .11, '#FFFFFF')
tw('slippers', lambda: (slip(-.45, '#EE5A8A', 8), slip(.45, '#EE5A8A', -8)), (2.5, -7, 6))
def tie_(): prism([(-.17, 0), (.17, 0), (.11, -.26), (-.11, -.26)], .16, '#2F6FC4', loc=(0, 0, 2.3), b=.04); prism([(-.11, 0), (.11, 0), (.3, -1.55), (0, -1.9), (-.3, -1.55)], .1, '#2F6FC4', loc=(0, 0, 2.04), b=.03); [box((0, -.055, 1.75 - i * .36), (.3 + i * .09, .015, .1), '#F7C948', (0, 24, 0), .004) for i in range(4)]; torus((0, .28, 2.5), .38, .045, '#2F6FC4', (62, 0, 0))
tw('tie', tie_, S)
def button_(x, y, c, s=1):
    with G(x, y, 0, 20, s): lathe([(0, .05), (.62, .05), (.7, .12), (.85, .2), (.9, .12), (.85, 0), (0, 0)], M(c, .25)); [cyl((a, b_, .07), .1, .04, '#22324A') for a in (-.2, .2) for b_ in (-.2, .2)]
tw('button', lambda: (button_(-.45, .1, RED), button_(.75, -.55, '#2F6FC4', .65), button_(.7, .75, '#F7B32B', .5)), (2, -7, 7))
tw('take_off', lambda: (boy(L=(-.42, .1, .5), Rr=(.7, .05, .55), shirt='#FFFFFF', face='happy'), line([(-.3, .25, 1.1), (.1, .32, .9), (.62, .12, 1.12)], [.13, .22, .15], RED), line([(.62, .1, 1.1), (.82, .1, .75), (.85, .1, .35)], [.17, .24, .2], RED), arrow(1.6, -.1, .8, '#FFB300', .75, ry=-90)))
SU = dict(shirt='#FFFFFF', coat='#34487C', pants='#34487C', tie='#C62F3B', collar='#FFFFFF', sleeve=1)
tw('suit', lambda: man(**SU, face='smile', hair='side', hc='black', L=(-.42, -.08, .05), Rr=(.42, -.08, .05)))
def tshirt(x, z, kind):
    B.shirt_(x, 0, z, {'s': '#FFFFFF', 'd': RED}[kind], 1.35)
    if kind == 's': [box((x, -.125, z - .5 + i * .22), (.86, .04, .1), '#2F6FC4', b=.01) for i in range(5)]
    else: [cyl((x + a, -.13, z + b_), .075, .04, '#FFFFFF', (90, 0, 0)) for a, b_ in ((-.27, .3), (.05, .38), (.3, .2), (-.1, .08), (.2, -.05), (-.3, -.15), (.02, -.3), (.32, -.33))]
tw('striped', lambda: tshirt(0, 1.6, 's'), S); tw('spotted', lambda: tshirt(0, 1.6, 'd'), S)
tw('tight', lambda: (boy(build=1.25, face='sad', L=(-.6, -.2, .35), Rr=(.6, -.2, .35), sleeve=.25, shirt='#29A84A'), [line([(q * .12, -.42, .72 + i * .14), (q * .3, -.36, .76 + i * .14)], .014, '#1C6B30', 3) for q in (-1, 1) for i in range(3)], go(-1.35, -.68, -.2, .95, '#F5862B', .8), go(1.35, .68, -.2, .95, '#F5862B', .8)))
tw('loose', lambda: (boy(face='open', L=(-.6, -.2, .35), Rr=(.6, -.2, .35), shirt='#29A84A', sleeve=1), lathe([(.17, .62), (.42, .52), (.62, .1), (.66, -.25), (.6, -.25), (.3, .1)], '#29A84A', (0, 0, .6)), go(-.75, -1.4, -.2, .75, '#F5862B', .8), go(.75, 1.4, -.2, .75, '#F5862B', .8)))

# ---- günlük işler -----------------------------------------------------------------------
tw('get_up', lambda: (box((0, .2, -.05), (4.0, 3.2, .1), L_), bed(-.8, .3, .0, c='#F0A24B'), boy(x=.75, y=-.4, **PJ, L=(-.45, -.1, 1.15), Rr=(.45, -.1, 1.15), face='happy'), alarm(1.75, .5, 1.0, .75, 7, 0)), (3, -10, 5))
L_ = D.L_
def bubbles(*p): [ball(q, r, M('#F4FBFF', .1)) for *q, r in p]
tw('wash_hands', lambda: (B.basin(0, 0), [(ball((q * .16, -.2, 1.22), .15, SK, (1.2, 1.1, .8)), line([(q * .2, -.2, 1.22), (q * .6, -.55, 1.3), (q * 1.05, -.8, 1.45)], [.13, .14, .17], SK), line([(q * .75, -.62, 1.35), (q * 1.05, -.8, 1.45)], .2, RED)) for q in (-1, 1)], bubbles((-.1, -.35, 1.36, .12), (.15, -.38, 1.32, .1), (.0, -.3, 1.48, .13), (.25, -.2, 1.45, .08), (-.25, -.3, 1.5, .09), (.1, -.2, 1.65, .06))), I)
tw('brush_hair', lambda: (girl(hair='long', hc='brown', Rr=(.62, -.25, 1.02), L=(-.42, -.1, .05), face='happy', reach=.85), box((.62, -.3, 1.72), (.16, .12, .62), '#8B55B8', b=.05), [line([(.54, -.3, 1.5 + i * .09), (.42, -.28, 1.5 + i * .09)], .012, '#22324A', 2) for i in range(6)], spark(-.6, -.2, 2.2, .14), spark(.95, -.2, 2.3, .17)))
tw('set_the_table', lambda: (desk(.35, -.1, 2.3, 1.3, .95), [(plate(x, y, .96, .3), fork(x - .42, y, .98, 0, .42), knife(x + .42, y, .98, 0, .42)) for x, y in ((-.15, -.35), (.95, -.35))], glass(.95, .25, .96, '#A9DDF5', .7, .8), girl(x=-1.25, y=-.1, rot=60, L=(-.18, -.55, .55), Rr=(.18, -.55, .55), face='happy'), plate(-.62, -.35, 1.12, .27)), (3, -10, 6))
tw('sweep_the_floor', lambda: (floor_(), boy(x=-.3, rot=15, L=(-.1, -.5, .4), Rr=(.25, -.5, .75), face='happy', apron='#FFFFFF'), B.broom((.75, -.75, .15), (-.15, -.5, 1.75)), [ball((1.1 + .13 * i, -.8 + .1 * (i % 3), .06), .055, '#8A5A35') for i in range(5)]))
def pots_(x, y, c): lathe([(0, 0), (.22, 0), (.3, .4), (.26, .4), (0, .3)], '#C9683A', (x, y, 0)); [flower(x + a, y, .32, c, .8) for a in (-.1, .12)]
tw('water_the_plants', lambda: (boy(x=-.85, L=(-.15, -.4, .35), Rr=(.45, -.4, .45), face='happy', turn=15), can(-.2, -.42, .85, 0, GREEN, 14), drops(.37, -.42, 1.1), [pots_(.45 + i * .68, -.42, c) for i, c in enumerate(('#EE5A8A', '#F7B32B'))]))
can, drops = B.can, B.drops
tw('feed_the_cat', lambda: (girl(x=-.55, y=.1, lean=12, L=(-.1, -.45, .3), Rr=(.45, -.5, .3), face='happy', hair='pony', hc='brown'), box((.08, -.5, .95), (.3, .2, .45), '#F5862B', (0, 50, 0)), [ball((.32 + .02 * i, -.52, .72 - i * .1), .035, '#8A5A35') for i in range(4)], bowl(.42, -.55, 0, .28, '#2F6FC4', '#8A5A35'), cat(1.15, -.5, -65, .85)))
def washer(x=0, y=0, s=1, on=True):
    with G(x, y, 0, 0, s): box((0, 0, .75), (1.4, 1.1, 1.5), '#FBFBF8', b=.06); box((0, -.54, 1.32), (1.3, .04, .22), '#DDE4EA', b=.01); cyl((.48, -.58, 1.32), .08, .06, '#2F6FC4', (90, 0, 0)); torus((0, -.57, .66), .44, .06, '#9AA5B1', (90, 0, 0)); cyl((0, -.55, .66), .42, .06, M('#7FC4F0', .05), (90, 0, 0)); [ball((a, -.6, .66 + b_), .13, c, (1, .4, .8)) for a, b_, c in ((-.15, -.1, RED), (.12, -.16, '#F7B32B'), (.02, .08, '#FFFFFF'))]
tw('washing_machine', lambda: washer(), I)
tw('do_the_laundry', lambda: (washer(.55, .3), boy(x=-.85, y=-.1, rot=35, L=(-.15, -.55, .35), Rr=(.2, -.55, .35), face='happy'), lathe([(0, 0), (.35, 0), (.45, .35), (.4, .35), (0, .1)], '#F5862B', (-.45, -.55, .72)), [ball((-.45 + a, -.55 + b_, 1.12), .17, c) for a, b_, c in ((-.15, 0, RED), (.15, .05, '#FFFFFF'), (0, -.15, '#2F6FC4'))]))
tw('vacuum_the_floor', lambda: (floor_(3.8), woman(x=-.7, h=.95, rot=25, Rr=(.35, -.5, .4), L=(-.42, -.1, .05), hair='pony', hc='brown', dress='#2AA6A6', face='happy'), line([(-.2, -.45, 1.15), (.3, -.65, .7), (.75, -.8, .12)], .05, STEEL), box((.85, -.85, .08), (.62, .25, .12), '#3A404B', b=.04), ball((.95, .35, .35), .38, RED, (1.2, 1, .85)), [cyl((.95 + q * .3, .1, .12), .12, .1, '#23262E', (90, 0, 0)) for q in (-1, 1)], line([(.75, .15, .55), (.2, -.1, .9), (-.2, -.45, 1.15)], .045, '#3A404B')))
tw('walk_the_dog', lambda: (box((0, 0, -.06), (4.0, 1.8, .12), '#8FD06A', b=.05), boy(x=-.85, rot=60, L=(-.3, .2, .3), Rr=(.3, -.55, .4), feet=((-.17, -.35, .06), (.17, .35, .12)), face='happy'), dog(.95, -.15, 75, 1.05), line([(-.3, -.35, 1.0), (.3, -.35, .75), (.75, -.2, .72)], .022, RED)), T)
tw('wash_the_car', lambda: (floor_(4.4, 3, '#C9D3DC'), car(.5, .5, 90, 3.3), man(x=-1.35, y=-.7, rot=30, h=1.0, Rr=(.5, -.4, .6), L=(-.42, -.1, .05), face='happy'), box((-.75, -1.05, 1.35), (.3, .18, .22), '#F7C948', b=.05), lathe([(0, 0), (.25, 0), (.33, .45), (.29, .45), (0, .38)], '#2F6FC4', (-.4, -1.25, 0)), bubbles(*[(-.75 + .28 * i, -.55 + .05 * (i % 2), 1.05 + .16 * (i * 3 % 4), .08 + .03 * (i % 3)) for i in range(8)])), T)
tw('together', lambda: ([k(x=-1.35 + i * .9, face='happy', L=(-.45, -.05, .3), Rr=(.45, -.05, .3), **kw) for i, (k, kw) in enumerate(((boy, {}), (girl, {}), (boy, dict(hair='curly', hc='black', skin='d', shirt='#29A84A')), (girl, dict(hair='long', hc='blond', shirt='#4F9FE0'))))], heart(0, 0, 2.6, .5)))
tw('knitting', lambda: (put('armchair', 0, .55, 0, 0, 1.35), woman(y=.25, z=-.05, h=.9, sit=True, hair='bun', hc='grey', glasses=True, dress='#8B55B8', L=(-.2, -.55, .4), Rr=(.2, -.55, .4), face='smile'), [line([(q * .3, -.45, 1.3), (-q * .08, -.62, .95)], .02, '#F7B32B') for q in (-1, 1)], box((0, -.68, .78), (.45, .05, .5), RED, b=.02), ball((.75, -.8, .22), .22, RED), line([(.1, -.7, .55), (.4, -.8, .1), (.7, -.85, .2)], .018, RED)))

# ---- oyunlar ------------------------------------------------------------------------------
tw('play_the_drums', lambda: (boy(y=.5, L=(-.35, -.5, .75), Rr=(.35, -.5, .75), face='laugh', hair='spiky'), cyl((0, -.5, .5), .45, .7, RED, (90, 0, 0)), cyl((0, -.87, .5), .4, .03, '#FFFFFF', (90, 0, 0)), [(cyl((q * .75, -.35, .75), .3, .3, '#2F6FC4'), cyl((q * .75, -.35, .91), .29, .03, '#FFFFFF'), line([(q * .75, -.35, .6), (q * .75, -.35, 0)], .03, STEEL), line([(q * .4, .02, 1.3), (q * .72, -.4, 1.0)], .025, WOOD), cyl((q * 1.25, .1, 1.35), .36, .03, M('#F0C24B', .2, .8)), line([(q * 1.25, .1, 1.35), (q * 1.25, .1, 0)], .025, STEEL)) for q in (-1, 1)]))
tw('collect_stamps', lambda: (box((0, 0, .06), (3.2, 2.0, .1), '#8A5232', b=.03), [box((q * .78, 0, .13), (1.45, 1.8, .06), '#FFF8E6', b=.02) for q in (-1, 1)], [stamp_(q * .78 + (i - .5) * .66, .45 - j * .82, .18, k) for k, (q, i, j) in enumerate([(q, i, j) for q in (-1, 1) for i in (0, 1) for j in (0, 1)])], [torus((1.25, -1.0, .75), .32, .05, '#3A404B', (20, 0, 0)), line([(1.45, -1.25, .7), (1.8, -1.65, .55)], .06, '#3A404B')]), (1.5, -7, 8))
def stamp_(x, y, z, k):
    box((x, y, z), (.5, .62, .02), '#FFFFFF', b=.005); box((x, y, z + .015), (.4, .52, .02), BOOKS[k % 8], b=.004); [ball((x + a * .25, y + b_ * .31, z), .028, '#FFF8E6', seg=8) for a in (-1, 1) for b_ in (-.7, -.35, 0, .35, .7)]
    (ball((x, y, z + .04), .12, '#FFFFFF', (1, 1, .2)) if k % 3 == 0 else box((x, y, z + .035), (.2, .28, .02), '#FFFFFF', (0, 0, 20), .01) if k % 3 == 1 else cyl((x, y, z + .035), .13, .02, '#F7C948', seg=5))
def hiding(): box((0, 0, -.06), (4.2, 2.4, .12), '#8FD06A', b=.05); tree(1.05, .2, 1.15); boy(x=1.75, y=.55, rot=-10, face='laugh', L=(-.3, -.3, .9))
tw('play_hide_and_seek', lambda: (hiding(), girl(x=-1.1, y=-.3, rot=-20, L=(-.14, -.5, .95), Rr=(.14, -.5, .95), hair='pony', hc='brown'), text('1  2  3', (-1.1, -.3, 2.55), .42, '#2F6FC4', d=.03)), T)
tw('hide', lambda: (box((0, 0, -.06), (3.4, 2.2, .12), '#8FD06A', b=.05), [ball((x, -.3, z), r, M('#4FA845', .85)) for x, z, r in ((-.75, .45, .6), (.1, .5, .68), (.9, .42, .6), (-.3, .8, .45), (.5, .8, .45))], [ball((q, .1, 1.3 + .38), .1, '#E9E2DA', (.8, .5, 3.6)) for q in (-.2, .2)], ball((0, .1, 1.28), .36, '#E9E2DA'), [ball((q * .14, -.22, 1.36), .055, '#221A18') for q in (-1, 1)], ball((0, -.27, 1.24), .045, '#E8707A')))
tw('skip_rope', lambda: (girl(z=.32, L=(-.6, -.2, .35), Rr=(.6, -.2, .35), feet=((-.17, -.1, .12), (.17, -.1, .12)), face='laugh'), line([(-.62, -.22, 1.2), (-1.2, -.1, 1.9), (-.9, 0, 2.75), (0, 0, 3.05), (.9, 0, 2.75), (1.2, -.1, 1.9), (.62, -.22, 1.2)], .035, '#2F6FC4'), [line([(q * .62, -.22, 1.3), (q * .6, -.22, 1.12)], .06, RED) for q in (-1, 1)], cyl((0, 0, 0), .55, .02, '#B8C2CE', b=0)))
def hop(): 
    box((0, 0, -.05), (2.6, 4.6, .1), '#B9C2CC', b=.03)
    for i, (x, y) in enumerate(((0, -1.8), (0, -1.05), (-.42, -.3), (.42, -.3), (0, .45), (-.42, 1.2), (.42, 1.2), (0, 1.9))): [box((x + a, y + b_, .01), s_, '#FFFFFF', b=.004) for a, b_, s_ in ((0, .35, (.8, .05, .02)), (0, -.35, (.8, .05, .02)), (.38, 0, (.05, .7, .02)), (-.38, 0, (.05, .7, .02)))]; text(str(i + 1), (x - .15, y - .1, .02), .4, RED if i % 2 else '#2F6FC4', (0, 0, 0), .01)
    boy(x=0, y=.4, z=.2, feet=((-.1, .3, .5), (.08, -.05, .1)), L=(-.65, -.1, .75), Rr=(.65, -.1, .75), face='laugh')
tw('play_hopscotch', hop, (4, -9, 8))
tw('spinning_top', lambda: (lathe([(0, 0), (.05, .06), (.3, .35), (.75, .75), (.85, .95), (.7, 1.15), (.3, 1.25), (.12, 1.3), (.1, 1.65), (0, 1.68)], WOOD), torus((0, 0, .95), .84, .05, RED), torus((0, 0, .75), .73, .045, '#2F6FC4'), torus((0, 0, .52), .49, .045, '#F7B32B'), curve(0, -.1, .35, 1.15, 200, 250, '#8FA3BA', .03, head=.6), line([(.9, -.5, .03), (1.3, -.2, .03), (1.0, .3, .03), (1.5, .6, .03)], .035, '#E9D9B0')), I)
def puppet(x, c, hc, crown=False): lathe([(0, 0), (.32, 0), (.2, .55), (0, .6)], c, (x, .05, 1.35)); [ball((x + q * .33, -.02, 1.75), .09, SK) for q in (-1, 1)]; [line([(x + q * .12, .0, 1.85), (x + q * .33, -.02, 1.75)], .07, c) for q in (-1, 1)]; hd_(x, hc, crown)
def hd_(x, hc, crown):
    with G(x, 0, 2.2, 0, .52): head('short' if not crown else 'long', hc, 'a', 'laugh', girl=crown); crown and [cyl((.3 * math.cos(a), .3 * math.sin(a), .55), .1, .25, '#F7C948', r2=.01) for a in np.linspace(0, 6.28, 8)[:-1]]
tw('puppet_show', lambda: (box((0, 0, .6), (2.8, .5, 1.2), RED, b=.03), [box((q * 1.3, 0, 1.6), (.2, .5, 3.2), '#8A5232', b=.03) for q in (-1, 1)], box((0, 0, 3.15), (2.9, .55, .4), RED, b=.03), [line([(q * 1.1, -.05, 2.95), (q * .95, -.05, 2.1), (q * 1.1, -.05, 1.25)], [.16, .1, .16], '#8E1F2B') for q in (-1, 1)], box((0, .3, 2.05), (2.5, .05, 1.8), '#7FC4F0', b=.01), puppet(-.45, '#2F6FC4', 'brown'), puppet(.45, '#EE5A8A', 'blond', True), star(0, -.32, 3.15, .16)), S)
def crane(x, y, z, c, s=1):
    with G(x, y, z, -20, s): k = M(c, .7); prism([(-.45, 0), (.45, 0), (.0, .45)], .3, k, loc=(0, 0, .15), b=.005); [prism([(-.35, 0), (.35, 0), (.1, 1.0)], .025, M(c, .7), loc=(0, q * .1, .4), b=0).__setattr__('rotation_euler', R(-q * 32, 0, 0)) for q in (-1, 1)]; prism([(.3, 0), (.5, .0), (1.05, 1.05), (.95, 1.05)], .07, k, loc=(0, 0, .2), b=.004); prism([(0, 0), (.28, -.18), (.02, -.14)], .06, k, loc=(1.0, 0, 1.28), b=.004); prism([(-.3, 0), (-.5, 0), (-1.15, .85)], .06, k, loc=(0, 0, .2), b=.004)
tw('origami', lambda: (crane(-.2, 0, 0, '#E8708F', 1.2), box((1.0, -.75, .01), (.8, .8, .015), '#F7C948', (0, 0, 20), .002), box((-1.1, -.85, .01), (.7, .7, .015), '#7FC4F0', (0, 0, -15), .002)), I)
def ours(n, xs): [k(x=x, face='happy', L=(-.42, -.1, .05), Rr=(.42, -.1, .05), **kw) for x, (k, kw) in zip(xs, n)]
P1 = ((boy, dict(shirt='#2F6FC4')), (girl, dict(shirt='#2F6FC4', skirt='#22324A'))); P2 = ((boy, dict(hair='curly', hc='black', skin='d', shirt=RED)), (girl, dict(hair='long', hc='blond', shirt=RED)))
def possess(i): ours(P1, (-1.75, -.85)); ours(P2, (.85, 1.75)); x = (-1.3, 1.3)[i]; [bagp(q * 1.3, -.75, 0, c, .95) for q, c in ((-1, '#2F6FC4'), (1, RED))]; torus((x, -.85, .32), .52, .05, M('#FF4B33', .35), (80, 0, 0)); arrow(x, -.1, 2.35, s=.9)
tw('our', lambda: (ours(P1, (-.5, .5)), bagp(0, -.65, 0, '#2F6FC4', 1.25), heart(0, 0, 2.5, .4)))
tw('their', lambda: possess(1))
tw('party_hat', lambda: (cyl((0, 0, .85), .72, 1.6, '#2F6FC4', r2=.03, seg=60), [torus((0, 0, .3 + i * .42), .635 - i * .19, .045, ('#F7C948', RED, '#F7C948')[i]) for i in range(3)], ball((0, 0, 1.75), .2, '#F7C948'), [ball((.6 * math.cos(a) * (1 - h * .55), .6 * math.sin(a) * (1 - h * .55) - .02, .12 + h * .95), .06, '#FFFFFF') for a, h in ((4.3, .45), (5.1, .4), (4.7, .85), (5.6, .8))], [box((x, y, .02), (.13, .13, .02), c, (0, 0, r), .003) for x, y, c, r in ((1.0, -.4, RED, 20), (-1.0, -.6, GREEN, 50), (.6, -.95, '#F7C948', 10), (-.4, -1.0, '#EE5A8A', 70))]), T)
tw('poem', lambda: (box((0, 0, 1.2), (1.7, .05, 2.1), '#FFF3D6', b=.01), [cyl((0, 0, z), .13, 1.85, '#E9C98F', (0, 90, 0)) for z in (.12, 2.28)], [line([(-.6, -.05, 1.9 - i * .21 - (i // 3) * .16), (.6 - .3 * (i % 2), -.05, 1.9 - i * .21 - (i // 3) * .16)], .022, '#7D5A3A') for i in range(6)], heart(.5, -.08, .55, .3), line([(.75, -.3, .2), (1.1, -.35, 1.1), (1.35, -.3, 1.9)], [.03, .05, .02], '#FFFFFF'), [line([(1.0 + .06 * i, -.33, .95 + .16 * i), (1.3 + .05 * i, -.33, 1.12 + .16 * i)], [.06, .015], '#DDE9F5', 3) for i in range(6)]), S)
tw('parade', lambda: (box((0, 0, -.05), (4.8, 2.0, .1), '#B9C2CC', b=.03), [flagboy(-1.7 + i * 1.15, (i % 2) * .5 - .2, k, rot=35, feet=((-.17, -.3, .06), (.17, .3, .1)), face='happy', **kw) for i, (k, kw) in enumerate(((boy, {}), (girl, {}), (boy, dict(hair='curly', hc='black', skin='d', shirt=GREEN)), (girl, dict(hair='long', hc='blond'))))], [balloon_(x, c) for x, c in ((-2.1, '#F7B32B'), (2.1, '#2F6FC4'))]), T)
def balloon_(x, c): ball((x, .5, 2.7), .36, M(c, .15), (1, 1, 1.2)); line([(x, .5, 2.25), (x + .05, .5, 1.3), (x, .5, .3)], .012, '#7F93AD')
if __name__ == '__main__': main()
