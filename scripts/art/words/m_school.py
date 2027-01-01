"""Okul: kantin ve okul bahçesi (baskı paketleri için; kartlarda yemekhane ve ev bahçesiyle karışmasın)."""
from props import *
def kiosk():
    """Okul kantini: tezgâh, raflar, simit ve meyve suyu, alışveriş yapan öğrenci."""
    box((0, .4, -.07), (5.6, 4.6, .14), '#E3E7EC'); box((0, 1.6, 2.0), (4.8, .2, 4.0), '#FFF1D0')
    for s in (-1, 1): box((s * 2.3, .75, 2.0), (.2, 1.8, 4.0), '#FFF1D0')
    box((0, .75, 4.05), (5.1, 2.1, .18), '#2F8FD6'); n = 10
    for i in range(n): box((-2.27 + i * .505, -.42, 3.78), (.5, .8, .07), '#E0433F' if i % 2 else '#FFFFFF', (28, 0, 0), .01)
    box((0, 0, .55), (4.5, .7, 1.1), '#3C9A5F'); box((0, -.03, 1.13), (4.75, .9, .1), '#B9773F')
    for z in (1.75, 2.6): box((0, 1.3, z), (4.2, .45, .07), '#A5673A')
    for i in range(9):
        c = ('#F5862B', '#E0433F', '#7BB84E')[i % 3]; box((-1.8 + i * .45, 1.3, 1.98), (.26, .2, .4), c, b=.02); box((-1.8 + i * .45, 1.19, 1.98), (.16, .01, .14), '#FFFFFF', b=.002); line([(-1.76 + i * .45, 1.3, 2.15), (-1.73 + i * .45, 1.3, 2.3)], .015, '#FFFFFF')
        cyl((-1.8 + i * .45, 1.3, 2.83), .11, .36, M('#BFE6FA', .15)); cyl((-1.8 + i * .45, 1.3, 3.05), .06, .08, '#2F6FC4')
    for i in range(3): torus((-.75 + i * .2, -.05, 1.3 + i * .04), .22, .07, M('#C47A2C', .7), (20 * i, 0, 0))
    bowl(1.75, -.05, 1.18, .36, '#FFFFFF'); [ball((1.75 + .17 * math.cos(a), -.05 + .17 * math.sin(a), 1.5), .13, c) for a, c in ((0, '#E0433F'), (2.1, '#7BB84E'), (4.2, '#F5B02E'))]
    woman(x=.35, y=.62, h=1.2, dress='#F7B32B', hair='bun', hc='brown', face='happy', L=(-.3, -.5, .75), Rr=(.3, -.5, .75))
    boy(x=-1.3, y=-1.3, rot=140, shirt='#FFFFFF', pants='#2B3A66', shoes='#222831', hair='side', face='happy', Rr=(.3, -.5, .75))
def sgarden():
    """Okul bahçesi: okul binası, ağaçlar, çiçekler, bank."""
    grass(6.8, 5.6, 0, tufts=60); schoolhouse(.3, 1.5, .72); tree(-2.7, .9, .85); tree(2.9, .3, .7)
    box((.3, -1.0, .015), (.9, 3.3, .03), '#E3D3AE', b=.01)
    for x0 in (-1.9, 2.1):
        box((x0, -1.35, .05), (1.9, .8, .14), '#8A5A35', b=.05)
        [flower(x0 - .72 + i * .36, -1.35 + .22 * (i % 2 - .5), .1, c, .85) for i, c in enumerate(('#EE5A8A', '#F5B02E', '#8B55B8', '#E0433F', '#FFFFFF'))]
    fence(6.6, -2.6, 0, 0, 20)
W['school_canteen'] = (kiosk, (2.6, -10, 4.2), True, 1.05); W['school_garden'] = (sgarden, (4.5, -10, 6.5), True, 1.05)
W['schoolgirl'] = (lambda: girl(shirt='#FFFFFF', collar='#FFFFFF', tie='#C62F3B', skirt='#2B3A66', shoes='#222831', L=(-.24, -.3, .4), Rr=(.6, -.2, .95), face='happy'), (2.2, -10, 3), True, 1.07)
V = (2.2, -10, 3)
W['headmaster_solo'] = (lambda: (man(shirt='#FFFFFF', coat='#34487C', tie='#C62F3B', sleeve=1, pants='#2B3A66', hc='grey', glasses=True, face='smile', L=(-.3, -.35, .6)), box((-.42, -.5, 1.0), (.5, .08, .65), '#F5B02E', (0, 0, 12))), V, True, 1.07)
W['headmistress_solo'] = (lambda: (woman(dress='#34487C', hair='bun', hc='grey', glasses=True, face='smile', shoes='#8E2445', L=(-.3, -.35, .6)), box((-.42, -.5, 1.0), (.5, .08, .65), '#F5B02E', (0, 0, 12))), V, True, 1.07)
def teacher_():
    with G(.55, .7, 0): board(2.3, 1.6, 1.75); text('ABC', (.3, -.08, 1.95), .42, '#FFFFFF'); text('1 2 3', (.3, -.08, 1.4), .36, '#FFFFFF'); [box((q * .85, .08, .5), (.1, .1, 1.05), '#C98A4B') for q in (-1, 1)]
    woman(x=-.75, dress='#2AA6A6', hair='long', hc='brown', glasses=True, face='happy', Rr=(.6, .1, 1.0), L=(-.3, -.35, .5)); book(-1.12, -.42, .78, 0, '#E0433F', .6, rx=60)
W['teacher_class'] = (teacher_, (1.5, -10, 2.6), True, 1.05)
W['boy_full'] = (lambda: boy(shirt='#3C9A5F', hair='spiky', hc='black', face='happy', Rr=(.6, -.2, .95)), V, True, 1.07)
W['girl_full'] = (lambda: girl(shirt='#EE7FA0', skirt='#2F6FC4', hair='pigtails', hc='light', face='happy', L=(-.6, -.2, .95)), V, True, 1.07)
if __name__ == '__main__': main()
