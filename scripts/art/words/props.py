"""Birden çok resimde geçen küçük eşyalar."""
from wk import *
WOOD, WHITE, STEEL = '#C98A4B', '#FAFAF7', '#B9C2CC'

def desk(x=0, y=0, w=1.8, d=.9, h=1.0, c=WOOD, z=0, rot=0, panel=False):
    with G(x, y, z, rot):
        box((0, 0, h - .05), (w, d, .1), c)
        for sx in (-1, 1):
            for sy in (-1, 1): box((sx * (w / 2 - .1), sy * (d / 2 - .1), (h - .1) / 2), (.1, .1, h - .1), c)
        if panel: box((0, d / 2 - .1, h * .6), (w - .2, .06, h * .6), c)
def schooldesk(x=0, y=0, rot=0, z=0):
    with G(x, y, z, rot):
        box((0, 0, .95), (1.25, .75, .08), '#E9B872'); box((0, .0, .8), (1.1, .6, .16), '#5C87B8')
        for s in (-1, 1): line([(s * .5, .25, .8), (s * .5, .25, .05), (s * .5, -.25, .05)], .035, '#6B7785'); line([(s * .5, -.25, .8), (s * .5, -.25, .05)], .035, '#6B7785')
def chair(x=0, y=0, rot=0, c='#3F8FD2', z=0, h=.52):
    """Sandalye önü -Y."""
    with G(x, y, z, rot):
        box((0, 0, h), (.62, .58, .08), c); box((0, .3, h + .5), (.6, .07, .42), c)
        for s in (-1, 1): line([(s * .27, .3, h + .6), (s * .27, .3, .0)], .035, '#7A8694'); line([(s * .27, -.24, h), (s * .27, -.24, 0)], .035, '#7A8694')
def laptop(x, y, z, rot=0, on='#7FC8F8'):
    with G(x, y, z, rot): box((0, 0, .02), (.7, .48, .04), STEEL); box((0, -.0, .045), (.58, .28, .01), '#4A5361', b=.004); box((0, .3, .26), (.7, .04, .46), STEEL, (-14, 0, 0)); box((0, .27, .26), (.62, .02, .38), M(on, .3, emit=.4), (-14, 0, 0), .005)
def paper(x, y, z, w=.42, h=.58, rot=0, lines=5, c='#FFFFFF', lc='#9AA8B8'):
    with G(x, y, z, rot): box((0, 0, 0), (w, h, .015), c, b=.004); [box((0, h * .34 - i * h * .15, .009), (w * .72, .022, .006), lc, b=.001) for i in range(lines)]
def pencil(p, q, c='#F5B02E', r=.035):
    p, q = Vector(p), Vector(q); d = (q - p).normalized(); L = (q - p).length; a = p + d * min(.12, L * .25)
    def seg(u, v, r1, r2, c):
        m = (u + v) / 2; o = cyl(m, r1, (v - u).length, c, b=.002, r2=r2, seg=16); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    seg(p, p + d * .035, .003, r * .35, c); seg(p + d * .03, a, r * .3, r, '#F1D2A2'); seg(a, q - d * .07, r, r, c); seg(q - d * .07, q, r, r, '#E88A9A')
def soccer(x, y, z, r=.3):
    ball((x, y, z), r, '#FFFFFF'); 
    for v in [(0, -1, .1), (.8, -.45, .4), (-.8, -.45, .4), (0, -.3, .95), (.6, -.6, -.55), (-.6, -.6, -.55), (0, .5, .85)]:
        n = Vector(v).normalized(); o = cyl(Vector((x, y, z)) + n * r * .965, r * .3, r * .09, '#23262E', b=.004, seg=5); o.rotation_euler = n.to_track_quat('Z', 'Y').to_euler()
def trophy(x, y, z, s=1):
    with G(x, y, z, 0, s):
        g = M('#F6B91F', .22, .6); cyl((0, 0, .06), .2, .12, '#5B3A22'); lathe([(0, .12), (.13, .12), (.05, .2), (.045, .32), (.14, .4), (.24, .55), (.27, .82), (.25, .82), (.2, .56), (0, .46)], g)
        for sd in (-1, 1): line([(sd * .24, 0, .75), (sd * .42, 0, .74), (sd * .4, 0, .52), (sd * .18, 0, .46)], .028, g)
def mug(x, y, z, c='#E0433F', s=1, fill='#6B3E22', rot=0):
    with G(x, y, z, rot, s): lathe([(0, .02), (.13, 0), (.15, .03), (.15, .32), (.125, .32), (.125, .06), (0, .06)], c); cyl((0, 0, .27), .125, .01, fill, b=0) if fill else None; line([(.14, 0, .26), (.25, 0, .24), (.25, 0, .1), (.14, 0, .08)], .025, c)
def glass(x, y, z, fill='#A9DDF5', lvl=.75, s=1, r=.15, h=.42):
    with G(x, y, z, 0, s):
        if fill and lvl: lathe([(0, .035), (r * .8, .035), (r * (.8 + .16 * lvl), .035 + (h - .06) * lvl), (0, .035 + (h - .06) * lvl)], M(fill, .15))
        lathe([(0, 0), (r * .85, 0), (r, h), (r - .015, h), (r * .83, .03), (0, .03)], M('#D6EEF8', .05, glass=.33))
def plate(x, y, z, r=.42, c='#FFFFFF', rim=None):
    lathe([(0, .02), (r * .6, .0), (r * .68, .02), (r, .07), (r * .985, .09), (r * .66, .045), (0, .04)], c, (x, y, z)); rim and torus((x, y, z + .08), r * .97, .012, rim)
def bowl(x, y, z, r=.35, c='#FFFFFF', fill=None):
    lathe([(0, .02), (r * .45, 0), (r * .8, r * .3), (r, r * .75), (r * .95, r * .76), (r * .74, r * .34), (0, r * .1)], c, (x, y, z)); fill and lathe([(0, r * .62), (r * .9, r * .58), (r * .8, r * .4), (0, r * .4)], fill, (x, y, z))
def fork(x, y, z, rot=0, s=1):
    with G(x, y, z, rot, s):
        m = M('#C9D0D8', .22, .85); line([(0, -.5, 0), (0, -.1, .0), (0, .12, .03)], [.035, .025, .022], m); box((0, .2, .035), (.17, .12, .025), m); [line([(k * .055, .24, .035), (k * .058, .36, .02), (k * .055, .46, .04)], [.017, .016, .008], m) for k in (-1.2, -.4, .4, 1.2)]
def knife(x, y, z, rot=0, s=1):
    with G(x, y, z, rot, s): m = M('#C9D0D8', .22, .85); line([(0, -.5, 0), (0, 0, 0)], [.035, .03], m); prism([(-.03, 0), (.045, 0), (.05, .3), (.0, .48), (-.03, .46)], .02, m, 'z', b=.005)
def spoon(x, y, z, rot=0, s=1):
    with G(x, y, z, rot, s): m = M('#C9D0D8', .22, .85); line([(0, -.5, 0), (0, 0, .0), (0, .2, .03)], [.035, .025, .022], m); ball((0, .33, .03), .1, m, (1, 1.45, .3))
def tv(x, y, z, w=1.7, h=1.0, rot=0, pic='#5BC0F0'):
    with G(x, y, z, rot): box((0, 0, h / 2 + .12), (w, .1, h), '#2B2F38'); box((0, -.05, h / 2 + .12), (w - .12, .02, h - .12), M(pic, .3, emit=.45), b=.005); box((0, 0, .04), (w * .4, .3, .05), '#2B2F38')
def board(w=3.2, h=1.8, z=2.0, y=0, c='#1F5A45', x=0, rot=0, frame='#C98A4B'):
    with G(x, y, 0, rot): box((0, 0, z), (w, .08, h), M(c, .8), b=.01); [box((0, -.01, z + s * h / 2), (w + .2, .16, .13), frame) for s in (-1, 1)]; [box((s * w / 2, -.01, z), (.13, .14, h), frame) for s in (-1, 1)]; box((0, -.12, z - h / 2 - .03), (w - .2, .22, .05), frame)
def cap(c='#2F6FC4'):
    def f():
      with G(0, .03, .1, 0, 1, rx=-6):
        o = kit.ball((0, 0, .02), .57, M(c), (1, .97, .96)); import bmesh; b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if v.co.z < .15], context='VERTS'); b.to_mesh(o.data); b.free()
        cyl((0, -.5, .19), .36, .05, c, (8, 0, 0)).scale = (1, .85, 1); ball((0, 0, .57), .05, c)
    return f
def chefhat(): cyl((0, 0, .5), .4, .3, '#FFFFFF'); [ball((.27 * math.cos(a), .27 * math.sin(a), .75), .25, '#FFFFFF') for a in np.linspace(0, 2 * pi, 7)[:-1]]; ball((0, 0, .85), .27, '#FFFFFF')
def strawhat(): 
    c = M('#EBC66B', .8); cyl((0, .03, .27), .85, .05, c); lathe([(.47, .27), (.44, .55), (.3, .66), (0, .68)], c); torus((0, .02, .34), .46, .035, '#D0453C')
def bed(x=0, y=0, z=0, rot=0, c='#5B9BE0', made=True):
    """Baş tarafı +Y."""
    with G(x, y, z, rot):
        box((0, 0, .35), (1.7, 3, .3), WOOD); box((0, 1.5, .75), (1.8, .14, 1.4), WOOD); box((0, -1.5, .5), (1.8, .14, .75), WOOD); box((0, 0, .6), (1.6, 2.85, .3), '#FFFFFF', b=.1); box((0, 1.05, .84), (1.1, .6, .24), '#FFFFFF', b=.11)
        if made: box((0, -.45, .7), (1.72, 2.0, .24), c, b=.1); box((0, .5, .83), (1.7, .36, .08), '#FFFFFF')
def cow(x=0, y=0, rot=0, s=1): 
    with G(x, y, 0, rot, s):
        w, k = '#FFFFFF', '#3A2B26'; ball((0, 0, 1.0), .6, w, (.82, 1.45, .85)); [cyl((sx * .28, sy * .5, .32), .12, .64, w, r2=.14) for sx in (-1, 1) for sy in (-1, 1)]; [cyl((sx * .28, sy * .5, .06), .135, .12, k) for sx in (-1, 1) for sy in (-1, 1)]
        for p, r in (((.36, -.1, 1.2), .28), ((-.36, .3, 1.15), .3), ((.38, .55, .95), .22), ((-.3, -.5, .95), .2)): ball(p, r, k, (.55, 1, 1))
        ball((0, -1.0, 1.4), .36, w, (.9, .95, 1)); ball((0, -1.28, 1.25), .25, '#F2A6A6', (1.05, .8, .8)); [ball((sx * .09, -1.47, 1.28), .035, '#8E4A4A') for sx in (-1, 1)]; [ball((sx * .17, -1.3, 1.5), .05, '#221A18') for sx in (-1, 1)]
        [ball((sx * .4, -.95, 1.5), .15, w, (1.3, .5, .7)) for sx in (-1, 1)]; [line([(sx * .17, -.95, 1.68), (sx * .24, -.95, 1.8), (sx * .2, -.95, 1.9)], [.05, .045, .015], '#E9D9B0') for sx in (-1, 1)]
        ball((0, .35, .55), .2, '#F2A6A6', (1, 1, .8)); line([(0, .85, 1.2), (0, 1.0, .9), (0, .95, .6)], [.04, .035, .035], w); ball((0, .95, .52), .09, k)
def flower(x, y, z=0, c='#EE5A8A', s=1):
    with G(x, y, z, 0, s): line([(0, 0, 0), (.01, 0, .25), (0, 0, .5)], .025, '#4E9A3D'); ball((.1, 0, .2), .1, '#5DB04A', (1, .4, .5), (0, -35, 0)); [ball((.12 * math.cos(a), -.02, .52 + .12 * math.sin(a)), .085, c, (1, .5, 1)) for a in np.linspace(0, 2 * pi, 7)[:-1]]; ball((0, -.05, .52), .07, '#FFC928')
def dog(x=0, y=0, rot=0, s=1, z=0, c='#D9964E'):
    with G(x, y, z, rot, s):
        ball((0, .05, .5), .3, c, (.85, 1.35, .85)); [line([(sx * .16, sy * .28 + .05, .45), (sx * .16, sy * .3 + .05, .2), (sx * .16, sy * .3 + .03, .06)], [.1, .08, .09], c) for sx in (-1, 1) for sy in (-1, 1)]
        ball((0, -.42, .85), .3, c, (1, .92, .95)); ball((0, -.66, .76), .16, '#FBE9CF', (1, 1, .8)); ball((0, -.81, .81), .055, '#2A1C18'); [ball((sx * .12, -.665, .93), .042, '#2A1C18') for sx in (-1, 1)]
        [line([(sx * .2, -.38, 1.08), (sx * .34, -.4, .98), (sx * .36, -.4, .75)], [.06, .1, .06], '#8A5528') for sx in (-1, 1)]; line([(0, .42, .6), (0, .6, .8), (.03, .62, 1.0)], [.07, .06, .03], c); torus((0, -.24, .67), .19, .035, '#E0433F', (55, 0, 0)); ball((0, -.72, .64), .05, '#EE6B6E', (.8, .5, 1.1))
def cat(x=0, y=0, rot=0, s=1, z=0, c='#F0A24B', whisk=.012):
    with G(x, y, z, rot, s):
        ball((0, .1, .42), .32, c, (.85, .95, 1.25)); [ball((sx * .13, -.18, .1), .1, '#FFF3E2', (.9, 1.2, .8)) for sx in (-1, 1)]; ball((0, -.13, .42), .2, '#FFF3E2', (.9, .7, 1.2)); ball((0, -.08, .98), .33, c, (1.08, .95, .95))
        for sx in (-1, 1):
            cyl((sx * .2, -.05, 1.29), .12, .24, c, (0, sx * 16, 0), r2=.015, seg=24); ball((sx * .13, -.36, 1.02), .05, '#2A1C18', (.85, .6, 1.2)); ball((sx * .06, -.375, .88), .075, '#FFF3E2', (1, .7, .8))
            for k in (-1, 0, 1): line([(sx * .1, -.41, .89 + k * .02), (sx * .28, -.42, .9 + k * .05), (sx * .46, -.36, .9 + k * .1)], [whisk, whisk, whisk * .5], '#5A4A44', 3)
        ball((0, -.42, .93), .035, '#E8707A'); line([(.1, .35, .2), (.4, .45, .2), (.5, .3, .45), (.45, .3, .7)], [.07, .07, .065, .05], c)
def fence(w, y, z=0, x=0, n=7, c='#FFFFFF', rot=0):
    with G(x, y, z, rot): [prism([(-.09, 0), (.09, 0), (.09, .62), (0, .75), (-.09, .62)], .06, c, loc=(-w / 2 + (i + .5) * w / n, 0, 0)) for i in range(n)]; [box((0, .05, zz), (w, .05, .08), c) for zz in (.2, .48)]
def house(x=0, y=0, w=2.4, d=2, h=1.6, wall='#F7E3B5', roof='#D2543F', rh=1.1, z=0, rot=0, dr='#8A5232', chim=True, win=True):
    with G(x, y, z, rot):
        box((0, 0, h / 2), (w, d, h), wall); prism([(-w / 2, 0), (w / 2, 0), (0, rh)], d - .05, wall, loc=(0, 0, h - .02))
        a = math.atan2(rh, w / 2); L = math.hypot(rh, w / 2) + .3
        for s in (-1, 1): box((s * (w / 4 + .06), 0, h + rh / 2 + .02), (L, d + .4, .12), roof, (0, s * math.degrees(a), 0))
        if chim: box((w * .27, .3, h + rh * .8), (.28, .28, .8), '#B5604A')
        box((0, -d / 2 - .02, .5), (.55, .08, 1.0), dr); ball((.17, -d / 2 - .09, .5), .04, '#E9C35A')
        if win: [window(s * w * .32, -d / 2, .85, .48, .5) for s in (-1, 1)]
def car(x=0, y=0, rot=0, s=1, n='car_sedan'): return put(n, x, y, 0, rot, s)
def schoolhouse(x, y, s=1):
    with G(x, y, 0, 0, s): box((0, 0, 1), (5, 1.4, 2), '#F3D9A4'); box((0, -.1, 1.35), (1.5, 1.5, 2.7), '#E98B5E'); prism([(-.95, 0), (.95, 0), (0, .8)], 1.7, '#C2453B', loc=(0, -.1, 2.7)); [box((q * 1.65, 0, 2.06), (1.85, 1.6, .14), '#C2453B') for q in (-1, 1)]; [window(q, -.7, zz, .5, .5) for q in (-2, -1.3, 1.3, 2) for zz in (.6, 1.45)]; box((0, -.88, .55), (.8, .08, 1.1), '#7D4A28'); cyl((0, -.88, 2.15), .3, .06, '#FFFFFF', (90, 0, 0)); poly([(0, -.93, 2.33), (0, -.93, 2.15), (.13, -.93, 2.1)], .02, '#22324A'); line([(0, -.1, 3.4), (0, -.1, 4.1)], .03, '#9AA5B1'); box((.3, -.1, 3.95), (.6, .03, .35), '#E0433F')
def lamp(x, y, z, c='#2AA6A6', s=1):
    with G(x, y, z, 0, s): cyl((0, 0, .03), .17, .06, c); line([(0, 0, .05), (.03, .05, .4), (0, 0, .65)], .025, STEEL); cyl((0, 0, .75), .28, .3, M('#FFE9A8', .6, emit=.35), r2=.15)
