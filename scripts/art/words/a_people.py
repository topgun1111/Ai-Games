"""İnsanlar: aile, okul, meslekler."""
from props import *
F, T = FRONT, (2.2, -10, 3)

def bust(kind, x, z, tag=None):
    k = dict(gf=dict(hair='bald', hc='grey', glasses=True, beard='moustache', c='#7E6A9C'), gm=dict(hair='bun', hc='grey', glasses=True, girl=True, c='#B07CC6'), dad=dict(hair='short', hc='brown', beard='moustache', c='#3C8D5A'), mum=dict(hair='long', hc='light', girl=True, c='#D9486E'),
             aunt=dict(hair='bob', hc='red', girl=True, c='#2AA6A6'), uncle=dict(hair='side', hc='black', beard='moustache', c='#D98A2B'), boy=dict(hair='spiky', hc='brown', c='#E5484D'), girl=dict(hair='pigtails', hc='light', girl=True, c='#F7B32B'), cousin=dict(hair='curly', hc='black', c='#4F8FE0'))[kind]
    k = dict(k); c = k.pop('c'); sc = .8 if kind in ('boy', 'girl', 'cousin') else 1
    with G(x, 0, z, 0, sc):
        with G(0, 0, .72): head(**k)
        lathe([(0, -.12), (.5, -.12), (.46, .1), (.2, .24), (0, .26)], c).scale = (1, .75, 1)
    if tag: box((x, -.35, z - .28), (.85, .08, .34), '#FFFFFF'); text(tag, (x, -.4, z - .28), .3, '#22324A')
def ring(x, z, r=.88): torus((x, .1, z + .62), r, .075, M('#FF4B33', .35), (90, 0, 0))
def link(*pts): poly([(x, .25, z) for x, z in pts], .045, '#8FA3BA')
def fam(top, bottom, marks, tag=None, mid=None):
    n = len(bottom); bx = [(i - (n - 1) / 2) * 1.9 for i in range(n)]; tx = [-1.05, 1.05]
    lv = 2.4 if not mid else 4.8
    link((-1.05, lv + .6), (1.05, lv + .6)); link((0, lv + .6), (0, 1.75)) if not mid else link((0, 5.4), (0, 4.15), (1.05, 4.15), (1.05, 3.6))
    if mid: link((-1.05, 3), (1.05, 3)); link((0, 3), (0, 1.75)); [bust(k, x, 2.4) for k, x in zip(mid, tx)]
    if n > 1: link((bx[0], 1.75), (bx[-1], 1.75))
    [link((x, 1.75), (x, 1.2)) for x in bx]
    [bust(k, x, lv) for k, x in zip(top, tx)]; [bust(k, x, 0, tag[1] if tag and tag[0] == k else None) for k, x in zip(bottom, bx)]
    for m in marks:
        if m in top: ring(tx[top.index(m)], lv)
        elif mid and m in mid: ring(tx[mid.index(m)], 2.4)
        else: ring(bx[bottom.index(m)], -.1, .84)
V = (.6, -10, 1.0)
def f(n, *a, **k): W[n] = (lambda: fam(*a, **k), V, False, 1.05)
f('mother', ['mum', 'dad'], ['boy'], ['mum'], ('boy', 'me')); f('father', ['mum', 'dad'], ['boy'], ['dad'], ('boy', 'me')); f('parents', ['mum', 'dad'], ['boy'], ['mum', 'dad'], ('boy', 'me'))
f('sister', ['mum', 'dad'], ['boy', 'girl'], ['girl'], ('boy', 'me')); f('brother', ['mum', 'dad'], ['boy', 'girl'], ['boy'], ('girl', 'me'))
f('son', ['mum', 'dad'], ['boy', 'girl'], ['boy']); f('daughter', ['mum', 'dad'], ['boy', 'girl'], ['girl'])
f('grandparents', ['gf', 'gm'], ['boy'], ['gf', 'gm'], ('boy', 'me'), ['mum', 'dad']); f('grandson', ['gf', 'gm'], ['boy', 'girl'], ['boy'], None, ['mum', 'dad']); f('granddaughter', ['gf', 'gm'], ['boy', 'girl'], ['girl'], None, ['mum', 'dad'])
def wide(mark):
    link((-.95, 5.4), (.95, 5.4)); link((0, 5.4), (0, 4.1)); link((-1.05, 4.1), (1.05, 4.1)); link((-1.05, 4.1), (-1.05, 3.6)); link((1.05, 4.1), (1.05, 3.6)); link((-2.95, 3), (-1.05, 3)); link((1.05, 3), (2.95, 3)); link((-2, 3), (-2, 1.2)); link((2, 3), (2, 1.2))
    for k, x, z in (('gf', -.95, 4.8), ('gm', .95, 4.8), ('mum', -2.95, 2.4), ('dad', -1.05, 2.4), ('aunt', 1.05, 2.4), ('uncle', 2.95, 2.4), ('cousin', 2, 0)): bust(k, x, z); k == mark and ring(x, z - (.1 if k == 'cousin' else 0))
    bust('boy', -2, 0, 'me')
for n in ('aunt', 'uncle', 'cousin'): W[n] = ((lambda n=n: wide(n)), V, False, 1.05)

def bag(c='#2F6FC4'): box((0, .42, .35), (.52, .3, .62), c, b=.1); box((0, .59, .25), (.36, .08, .3), c, b=.04); [line([(s * .2, .3, .62), (s * .22, -.1, .66), (s * .23, -.31, .35), (s * .25, .1, .1)], .035, c) for s in (-1, 1)]
@pic(view=T)
def pupil(): boy(shirt='#FFFFFF', collar='#FFFFFF', tie='#C62F3B', pants='#2B3A66', shoes='#222831', hair='side', L=(-.24, -.3, .4), Rr=(.24, -.3, .4), face='happy'); [None]; 
@pic(view=T)
def kid(): boy(L=(-.6, -.2, .95), Rr=(.6, -.2, .95), face='laugh', shirt='#F7B32B')
@pic(view=F)
def friend(): boy(x=-.52, hair='curly', hc='black', skin='c', Rr=(.75, .05, .6), L=(-.6, -.2, .95), face='happy', shirt='#4F8FE0'); girl(x=.52, L=(-.75, .12, .5), Rr=(.6, -.2, .95), face='happy')
@pic(view=(4, -10, 5))
def classmate():
    for x, k in ((-.75, boy), (.75, girl)): chair(x, .75); k(x=x, y=.62, sit=True, L=(-.25, -.6, .42), Rr=(.25, -.6, .42), turn=12 if x < 0 else -12, face='happy'); schooldesk(x, -.2); book(x, -.25, 1.0, 0, BOOKS[1 if x < 0 else 2], .8, True)
SUIT = dict(shirt='#FFFFFF', coat='#34487C', pants='#34487C', tie='#C62F3B', collar='#FFFFFF', sleeve=1)
@pic(view=F)
def headmaster(): schoolhouse(0, 3.2, .72); man(**SUIT, hc='grey', glasses=True, L=(-.42, -.32, .3), z=0); box((-.38, -.52, 1.28), (.42, .06, .55), '#E0A52E', (0, 8, 0))
@pic(view=F)
def headmistress(): schoolhouse(0, 3.2, .72); woman(dress='#34487C', sleeve=1, hair='bun', hc='grey', glasses=True, collar='#FFFFFF', L=(-.42, -.32, .3)); box((-.38, -.52, 1.22), (.42, .06, .55), '#E0A52E', (0, 8, 0))
@pic(view=T)
def librarian(): bookcase(-.75, .9, 1.7, 3.1, 4); bookcase(.95, .9, 1.7, 3.1, 4, seed=7); woman(hair='bun', hc='light', glasses=True, dress='#7A4FC9', L=(-.25, -.45, .25), Rr=(.25, -.45, .25)); [box((0, -.55, 1.08 + i * .13), (.68, .46, .12), BOOKS[i], (0, 0, i * 6 - 6)) for i in range(3)]
@pic(view=T)
def nurse():
    def hat(): box((0, -.12, .55), (.55, .3, .22), '#FFFFFF'); box((0, -.28, .55), (.14, .02, .045), '#2A9BC9', b=.003); box((0, -.28, .55), (.045, .02, .14), '#2A9BC9', b=.003)
    woman(dress='#FFFFFF', hair='bob', hc='brown', hat=hat, belt='#2A9BC9', Rr=(.5, -.4, .55), face='happy', shoes='#FFFFFF'); cyl((.52, -.5, 1.55), .05, .42, '#F2F6FA', b=.01); line([(.52, -.555, 1.4), (.52, -.555, 1.6)], .015, '#E0433F')
    box((-.95, -.1, .35), (.9, .45, .65), '#E9F4F8', b=.08); box((-.95, -.34, .35), (.36, .03, .12), '#2A9BC9', b=.004); box((-.95, -.34, .35), (.12, .03, .36), '#2A9BC9', b=.004); line([(-1.12, -.1, .68), (-1.1, -.1, .82), (-.8, -.1, .82), (-.78, -.1, .68)], .035, '#7A8694')
@pic(view=T)
def caretaker(): man(shirt='#F0A24B', pants='#3D6FA8', apron='#3D6FA8', hat=cap('#3D6FA8'), beard='moustache', hc='grey', L=(-.45, -.4, .25), Rr=(.4, -.45, .5)); line([(.75, -.75, .1), (.42, -.5, 1.4), (.33, -.42, 1.9)], .04, WOOD); [line([(.75, -.75, .14), (.75 + .28 * math.cos(a), -.75 + .28 * math.sin(a), .05)] + [(.75 + .4 * math.cos(a), -.75 + .4 * math.sin(a), .03)], .06, '#F2F2EC') for a in np.linspace(0, 2 * pi, 13)[:-1]]; lathe([(0, .02), (.26, 0), (.36, .55), (.33, .55), (.24, .04), (0, .05)], '#E0433F', (-.85, -.3, 0)); cyl((-.85, -.3, .42), .31, .02, '#8FD3F2'); line([(-1.2, -.3, .52), (-1.05, -.3, .85), (-.65, -.3, .85), (-.5, -.3, .52)], .02, '#8A95A2')
@pic(view=F)
def winner(): [box((x, 0, h / 2), (.95, .9, h), c) for x, h, c in ((0, .9, '#F6B91F'), (-.97, .6, '#C3CCD6'), (.97, .4, '#CC8547'))]; text('1', (0, -.47, .5), .6, '#FFFFFF', d=.02); text('2', (-.97, -.47, .32), .42, '#FFFFFF', d=.02); text('3', (.97, -.47, .2), .32, '#FFFFFF', d=.02); boy(z=.9, L=(-.36, -.2, 1.6), Rr=(.36, -.2, 1.6), reach=1.15, face='laugh', hair='spiky'); trophy(0, -.2, 3.0, 1)
def curtains(w=4.4, h=3.6): 
    box((0, .9, h / 2), (w, .1, h), '#4A1F4F')
    for s in (-1, 1): [line([(s * (w / 2 - .1 - i * .19), .6, h), (s * (w / 2 - .1 - i * .15), .55, h * .5), (s * (w / 2 - .05 - i * .12), .5, .1)], .13, '#C92B3C') for i in range(5)]
    [line([(-w / 2 + i * w / 4, .5, h), (-w / 2 + (i + .5) * w / 4, .4, h - .5), (-w / 2 + (i + 1) * w / 4, .5, h)], .14, '#C92B3C') for i in range(4)]; box((0, .1, -.12), (w + .3, 2.2, .24), '#B0713D')
@pic(view=F, shadow=False)
def actor(): curtains(); man(shirt='#FFFFFF', pants='#2A2A34', coat='#5B2E8C', sleeve=1, L=(-.65, -.35, .55), Rr=(.7, -.1, 1.05), face='open', hair='side', collar='#F6D36B')
@pic(view=F, shadow=False)
def actress(): curtains(); woman(dress='#F6B91F', hair='wavy', hc='red', L=(-.65, -.35, .55), Rr=(.7, -.1, 1.05), face='open', sleeve=.1)
@pic(view=T)
def businessman(): man(**{**SUIT, 'coat': '#3B3F4C', 'pants': '#3B3F4C', 'tie': '#2F6FC4'}, hc='black', Rr=(.5, -.1, .02), L=(-.3, -.35, .95)); box((.55, -.15, .45), (.85, .26, .6), '#8A5232', b=.06); line([(.42, -.15, .76), (.44, -.15, .88), (.66, -.15, .88), (.68, -.15, .76)], .03, '#5B3A22'); box((.55, -.3, .55), (.1, .04, .1), '#F0C24B'); box((-.36, -.42, 1.86), (.14, .05, .3), '#22262E')
@pic(view=T)
def vet(): box((.2, -.75, .45), (1.9, .8, .9), '#DDE9EE'); box((.2, -.75, .94), (2.0, .9, .08), STEEL); woman(dress='#FFFFFF', coat='#FFFFFF', pants='#3F8FD2', sleeve=1, hair='pony', hc='brown', L=(-.2, -.55, .3), Rr=(.5, -.5, .4), face='happy'); dog(.78, -.75, 25, .8, .98); torus((0, -.2, 1.42), .24, .025, '#3B3F4C', (60, 0, 0))
def tray(x, y, z): cyl((x, y, z), .42, .04, M('#C9D0D8', .25, .8)); mug(x - .15, y, z + .02, '#FFFFFF', .7); glass(x + .16, y - .08, z + .02, '#F59A2B', .8, .75); plate(x + .02, y + .2, z + .02, .17); ball((x + .02, y + .2, z + .11), .1, '#C98A4B')
@pic(view=F)
def waiter(): man(shirt='#FFFFFF', pants='#23262E', shoes='#23262E', apron='#23262E', collar='#FFFFFF', tie=None, sleeve=1, hc='black', Rr=(.55, -.35, .72), L=(-.15, -.42, .28), hair='side'); ball((0, -.3, 1.62), .05, '#C62F3B'); [prism([(0, 0), (s * .15, .08), (s * .15, -.08)], .05, '#C62F3B', loc=(0, -.3, 1.62)) for s in (-1, 1)]; tray(.57, -.4, 1.72); box((-.1, -.52, 1.06), (.34, .1, .3), '#FFFFFF')
@pic(view=F)
def waitress(): woman(dress='#23262E', apron='#FFFFFF', collar='#FFFFFF', hair='pony', hc='light', Rr=(.55, -.35, .72), L=(-.15, -.42, .28), face='happy'); tray(.57, -.4, 1.68); box((-.1, -.52, 1.02), (.34, .1, .3), '#F7C948')
@pic(view=(4.5, -9, 4.5))
def writer(): chair(0, .75); man(y=.62, sit=True, h=1.1, hair='side', hc='light', glasses=True, shirt='#7E6A9C', L=(-.35, -.62, .42), Rr=(.2, -.68, .45), nod=12); desk(0, -.35, 2.3, 1.0, .98); paper(.02, -.45, 1.0, .5, .65); pencil((.12, -.4, 1.01), (.3, -.1, 1.45)); [box((-.8, -.3, 1.03 + i * .1), (.55, .42, .09), BOOKS[i + 1], (0, 0, i * 9)) for i in range(4)]; lamp(.9, -.15, .98); paper(.62, -.6, 1.0, .4, .5, 15)
@pic(view=(4.5, -9, 4.5))
def secretary(): chair(0, .75); woman(y=.62, sit=True, h=1.1, hair='bob', hc='black', dress=None, shirt='#2AA6A6', L=(-.25, -.62, .42), Rr=(.5, -.15, 1.12), face='happy'); desk(0, -.35, 2.5, 1.0, .98, panel=True); laptop(-.15, -.35, .99, 180); box((.47, .42, 1.74), (.1, .1, .38), '#23262E', (0, 10, 0)); [box((.9, -.3, 1.02 + i * .06), (.46, .6, .05), c, (0, 0, i * 5)) for i, c in enumerate(['#F5B02E', '#E0433F', '#3C9A5F'])]; mug(-.95, -.4, .98)
@pic(view=T)
def coach(): man(shirt='#E0433F', pants='#22324A', hat=cap('#E0433F'), L=(-.3, -.45, .3), Rr=(.62, -.25, .8), shoes='#FFFFFF', face='happy'); box((-.32, -.55, 1.25), (.42, .05, .55), WOOD, (-20, 0, 0)); box((-.32, -.585, 1.25), (.34, .02, .44), '#FFFFFF', (-20, 0, 0)); ball((0, -.42, 1.3), .07, '#F5B02E'); box((-.09, -.44, 1.34), (.14, .06, .05), '#F5B02E'); line([(-.14, -.3, 1.62), (0, -.4, 1.36), (.14, -.3, 1.62)], .014, '#22324A'); soccer(.75, -.35, .3); [cyl((-.85, -.1, .2), .22, .4, '#F5862B', r2=.04)]
@pic(view=F)
def couple(): man(x=-.5, Rr=(.48, -.1, .05), face='happy'); woman(x=.55, L=(-.5, -.1, .08), face='happy')
@pic(view=F)
def children(): boy(x=-1.05, face='happy', L=(-.6, -.2, .9)); girl(face='laugh', y=-.2); boy(x=1.05, hair='curly', hc='black', skin='d', shirt='#3C9A5F', Rr=(.6, -.2, .9), face='happy')
@pic(view=F)
def men(): man(x=-1.05); man(y=-.2, shirt='#4F8FE0', hair='curly', hc='black', skin='d'); man(x=1.05, shirt='#F0A24B', hc='blond', beard='moustache')
@pic(view=F)
def women(): woman(x=-1.05, hc='black', dress='#2AA6A6'); woman(y=-.2, hair='bun', hc='brown', skin='c', dress='#F0A24B'); woman(x=1.05, hc='blond')
@pic(view=(2.2, -10, 5))
def teach():
    board(3.4, 1.7, 2.1, .5); text('A B C', (-.55, .4, 2.2), .6, '#FFFFFF'); woman(x=1.05, hair='bun', glasses=True, L=(-.68, .1, .85), face='open', dress='#2F6FC4'); line([(.35, -.0, 1.7), (.1, .2, 1.95), (-.1, .35, 2.1)], .02, WOOD)
    [boy(x=x, y=-2.0, rot=180, s=.92, hc=c, shirt=t, hair=h_) for x, c, t, h_ in ((-1.1, 'brown', '#E5484D', 'short'), (-.05, 'black', '#F7B32B', 'curly'))]
if __name__ == '__main__': main()
