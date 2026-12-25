"""Altı yeni oyunun havuza eklediği kelimelerin resimleri (AG-043): ball, car, truck, crane, detective, suitcase, backpack.
  python l_games.py CIKTI [fast] [only=ball]"""
from wk import *
RED, INK, STEEL, GOLD = '#E5383B', '#2B3140', '#AEB8C6', '#F2B632'
def wheel(x, y, z, r=.36, w=.26):
    cyl((x, y, z), r, w, M(INK, .8), (90, 0, 0), .06); cyl((x, y - w * .5, z), r * .55, .05, M('#E9EDF2', .3, .3), (90, 0, 0), .015); cyl((x, y - w * .56, z), r * .2, .05, M(STEEL, .3, .6), (90, 0, 0), .01)
@pic(view=(2.4, -10, 3.6))
def ball_():
    ball((0, 0, 1), 1, M('#FFFFFF', .22, coat=.6), seg=64); c = ('#E5383B', '#F7B32B', '#2F86D6')
    for i in range(6):  # deniz topu dilimleri
        if i % 2: continue
        a0 = i * pi / 3; A = np.array([[(1.012 * math.sin(t) * math.cos(a), 1.012 * math.sin(t) * math.sin(a), 1.012 * math.cos(t)) for a in np.linspace(a0, a0 + pi / 3, 18)] for t in np.linspace(.03, pi - .03, 40)])
        o = kit.grid('d', A, M(c[i // 2], .22, coat=.6)); o.location = (0, 0, 1); o.rotation_euler = R(28, -24, 12)
    with G(0, 0, 1, 0): o = cyl((0, 0, 1.0), .16, .06, M('#FFFFFF', .22, coat=.6), b=.02); o.location = Vector((0, 0, 1.0)); 
    g = bpy.data.objects.new('t', None); bpy.context.collection.objects.link(g); g.location = (0, 0, 1); o.parent = g; o.location = (0, 0, .985); g.rotation_euler = R(28, -24, 12)
@pic(view=(3.4, -10, 3.4))
def car():
    c = M(RED, .22, coat=.8); prism([(-1.62, .34), (1.62, .34), (1.7, .5), (1.66, .84), (1.45, .98), (.86, 1.04), (-1.35, 1.06), (-1.66, .9), (-1.7, .5)], 1.36, c, b=.13)
    prism([(-1.12, 1.0), (.82, 1.0), (.4, 1.62), (.24, 1.7), (-.62, 1.7), (-.82, 1.62)], 1.16, c, b=.11); gl = M('#BFE6FA', .06)
    for q in (-1, 1): prism([(-.14, 1.1), (.62, 1.1), (.33, 1.52), (-.14, 1.55)], .04, gl, loc=(0, q * .585, 0), b=.01); prism([(-.96, 1.1), (-.26, 1.1), (-.26, 1.55), (-.72, 1.52)], .04, gl, loc=(0, q * .585, 0), b=.01)
    box((.645, 0, 1.33), (.04, .96, .52), gl, (0, -34.5, 0), .01); [ball((1.66, q * .44, .72), .15, M('#FFF3C4', .15, emit=.5), (.5, 1, 1)) for q in (-1, 1)]; box((1.7, 0, .5), (.1, 1.2, .14), M('#E9EDF2', .3, .3), b=.04); [box((.12 - i * .7, -.7, .9), (.2, .04, .05), M('#E9EDF2', .3, .5), b=.015) for i in (0, 1)]
    [wheel(x, y, .38) for x in (-1.02, 1.02) for y in (-.62, .62)]
@pic(view=(3.2, -10, 3.6))
def truck():
    box((-.55, 0, 1.42), (2.7, 1.5, 1.72), M('#FBFBF8', .35), b=.08); box((-.55, -.76, 1.42), (2.5, .03, .34), M('#2F86D6', .3), b=.01); box((.15, 0, .5), (4.1, 1.1, .2), INK, b=.04); c = M('#2F86D6', .22, coat=.8)
    prism([(.92, .5), (2.2, .5), (2.26, .7), (2.22, 1.2), (1.94, 1.98), (1.8, 2.08), (.92, 2.08)], 1.42, c, b=.1); gl = M('#BFE6FA', .06); [prism([(1.16, 1.28), (2.04, 1.28), (1.8, 1.86), (1.16, 1.86)], .04, gl, loc=(0, q * .715, 0), b=.01) for q in (-1, 1)]; box((2.1, 0, 1.56), (.04, 1.16, .66), gl, (0, -19, 0), .01)
    [ball((2.25, q * .5, .86), .14, M('#FFF3C4', .15, emit=.5), (.5, 1, 1)) for q in (-1, 1)]; box((2.28, 0, .55), (.12, 1.36, .18), M('#E9EDF2', .3, .3), b=.04); [wheel(x, y, .42, .42, .3) for x in (-1.35, -.4, 1.55) for y in (-.64, .64)]
@pic(view=(2.6, -10, 3))
def crane():
    y = M('#F7B32B', .35); box((0, 0, .15), (1.9, 1.5, .3), '#9AA3B2', b=.05)
    def mast(p, q, w, n):  # kafes direk
        p, q = Vector(p), Vector(q); d = q - p; u = Vector((0, 1, 0)); v = d.normalized().cross(u)
        cs = [(a, b) for a in (-w, w) for b in (-w, w)]
        for a, b in cs: line([p + u * a + v * b, q + u * a + v * b], .05, y)
        for i in range(n):
            s, e = p + d * i / n, p + d * (i + 1) / n
            for b in (-w, w): line([s + u * -w * (1 if i % 2 else -1) + v * b, e + u * w * (1 if i % 2 else -1) + v * b], .03, y)
            for a in (-w, w): line([s + u * a + v * -w * (1 if i % 2 else -1), e + u * a + v * w * (1 if i % 2 else -1)], .03, y)
    mast((0, 0, .3), (0, 0, 4), .24, 7); mast((-1.3, 0, 4.25), (3, 0, 4.25), .17, 9); box((-1.25, 0, 3.95), (.66, .62, .66), '#7F8898', b=.04); box((.1, -.42, 3.72), (.66, .5, .62), M('#E5383B', .3), b=.05); box((.1, -.68, 3.8), (.48, .03, .34), M('#BFE6FA', .06), b=.01)
    line([(0, 0, 4.4), (0, 0, 5.1)], .07, y); line([(0, 0, 5.1), (2.7, 0, 4.42)], .025, INK); line([(0, 0, 5.1), (-1.2, 0, 4.42)], .025, INK); [line([(2.3 + q * .08, 0, 4.1), (2.3 + q * .08, 0, 2.6)], .02, INK) for q in (-1, 1)]; box((2.3, 0, 2.5), (.3, .2, .26), '#E5383B', b=.04); line([(2.3, 0, 2.38), (2.3, 0, 2.2), (2.42, 0, 2.06), (2.3, 0, 1.94), (2.17, 0, 2.04)], .045, INK)
    [line([(2.3, 0, 2.0), (2.3 + a * .42, b * .3, 1.55)], .015, INK) for a in (-1, 1) for b in (-1, 1)]; box((2.3, 0, 1.15), (1.0, .8, .8), '#C98A4B', b=.04)
@pic(view=(1.6, -10, 2.4))
def detective():
    def hat():
        c = M('#8A6A48', .8); lathe([(.0, .56), (.3, .55), (.41, .44), (.46, .24), (.47, .14)], c); lathe([(.46, .15), (.7, .1), (.72, .13), (.46, .19)], c); torus((0, 0, .2), .465, .04, '#4A2C1A')
    man(x=0, coat='#B98C5A', shirt='#FFFFFF', pants='#4B4338', shoes='#3A241A', tie='#B3282D', collar='#C99C68', hair='short', hc='brown', face='smile', hat=hat, L=(-.46, -.12, .1), Rr=(.4, -.52, .74), sleeve=1, build=1.12)
    c = Vector((.62, -.86, 2.0)); torus(c, .34, .045, M(GOLD, .25, .8), (90, 0, 0)); cyl(c, .32, .03, M('#CFEAFB', .05, glass=.4), (90, 0, 0)); line([c + Vector((-.1, .02, -.33)), c + Vector((-.24, .12, -.78))], .055, '#5B351C')
def case(c, w=1.7, h=1.25, d=.55, strap='#FFFFFF'):
    m = M(c, .3, coat=.4); box((0, 0, .16 + h / 2), (w, d, h), m, b=.16); [box((x * w * .31, 0, .16 + h / 2), (.13, d + .05, h + .05), strap, b=.03) for x in (-1, 1)]; [box((x * w * .31, -d / 2 - .04, .16 + h * .72), (.2, .06, .2), M(GOLD, .25, .8), b=.02) for x in (-1, 1)]
    line([(-.28, 0, .14 + h), (-.26, 0, .34 + h), (0, 0, .38 + h), (.26, 0, .34 + h), (.28, 0, .14 + h)], .055, M(INK, .5)); [cyl((x * w * .36, y * d * .3, .09), .09, .1, M(INK, .6), (90, 0, 0), .02) for x in (-1, 1) for y in (-1, 1)]
@pic(view=(3.2, -10, 3.6))
def suitcase(): case('#2FA39A', strap='#F6E3B8')
@pic(view=(3, -10, 3))
def backpack():
    c, k = M('#E5383B', .6), M('#B3282D', .6); box((0, 0, .95), (1.4, .7, 1.8), c, b=.3); box((0, -.36, .55), (1.1, .34, .78), k, b=.13); line([(-.42, -.55, .72), (.42, -.55, .72)], .02, M(GOLD, .25, .8)); box((.3, -.57, .64), (.05, .04, .16), M(GOLD, .25, .8), b=.01); line([(-.62, -.36, 1.12), (-.5, -.37, 1.42), (0, -.38, 1.52), (.5, -.37, 1.42), (.62, -.36, 1.12)], .022, M(GOLD, .25, .8))
    line([(-.2, .1, 1.82), (-.17, .1, 2.02), (.17, .1, 2.02), (.2, .1, 1.82)], .055, k); [line([(q * .4, .34, 1.7), (q * .66, .62, 1.3), (q * .66, .6, .6), (q * .5, .34, .2)], .08, k) for q in (-1, 1)]; [box((q * .74, 0, .5), (.24, .46, .66), k, b=.1) for q in (-1, 1)]
W['ball'] = W.pop('ball_')
if __name__ == '__main__': main()
