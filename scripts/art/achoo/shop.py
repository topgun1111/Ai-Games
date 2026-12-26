"""Oyuncakçı atölyesi (bpy 5.x): python shop.py CIKTI wide|tall GENISLIK ORNEK
z=0 masanın üstü; oyuncak yuvarlak platformda durur (P_: oyunun bildiği noktalar). Geniş ekranda iki yan boş kalır: parça minderleri oradadır."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from toys import *
from bpy_extras.object_utils import world_to_camera_view as wcv
WALL = 5.2; EL, DIST = 9, 40; c_ = lambda c, **k: wood(c, .38, .45, **k)
VIEW = dict(wide=dict(w=17.6, h=9.9, cz=4.2), tall=dict(w=7.6, h=16.5, cz=2.7))
def book_row(x, y, z, n, seed):
    r = random.Random(seed)
    for i in range(n): t, h = r.uniform(.14, .24), r.uniform(.6, .9); box((x + t / 2, y, z + h / 2), (t - .012, .5, h), M(r.choice(('#E8604C', '#F2B53A', '#2F8FC4', '#7CC96B', '#F07AA0', '#FFF3DA')), .55, coat=.2), b=.02); x += t
def bear(x, y, z, s=1, c='#B87A45'):
    with G(x, y, z, 0, s):
        m, l = M(c, .95), M('#F3DDB4', .95); ball((0, 0, .42), .42, m, (1, .85, 1)); ball((0, -.2, .4), .28, l, (1, .7, 1)); ball((0, -.02, 1.05), .36, m); ball((0, -.3, .97), .15, l); ball((0, -.44, 1.02), .05, '#33231F')
        for q in (-1, 1): ball((q * .27, .02, 1.34), .13, m); ball((q * .27, -.07, 1.34), .075, l); ball((q * .13, -.31, 1.14), .042, '#33231F'); ball((q * .4, -.12, .55), .14, m, (.9, .9, 1.7), (0, q * -35, 0)); ball((q * .28, -.38, .14), .17, m, (1, 1.1, 1)); ball((q * .28, -.54, .14), .1, l, (1, .5, 1))
def robot(x, y, z, s=1):
    with G(x, y, z, 0, s):
        a, b = M('#4FA8D8', .3, .2, coat=.6), M('#F2B53A', .3, .2, coat=.6); box((0, 0, .5), (.7, .5, .6), a, b=.07); box((0, 0, 1.08), (.56, .46, .44), b, b=.08); box((0, -.26, .5), (.4, .04, .3), M('#FFF3DA', .5), b=.03); cyl((0, 0, 1.4), .025, .24, brass()); ball((0, 0, 1.55), .07, '#E8503F')
        for q in (-1, 1): cyl((q * .13, -.25, 1.12), .08, .05, M('#FFFFFF', .2), (90, 0, 0)); ball((q * .13, -.29, 1.12), .04, '#2B2028'); cyl((q * .46, 0, .5), .07, .5, b); ball((q * .46, 0, .22), .1, a); box((q * .19, -.03, .1), (.22, .42, .2), b, b=.05); ball((q * .1, -.29, .52), .04, ('#E8503F', '#5FC96B')[q > 0])
def blocks(x, y, z, s=1):
    for dx, dz, r, c in ((-.3, .25, 6, '#E8604C'), (.27, .25, -8, '#5FB8E8'), (0, .75, 12, '#F2B53A')):
        with G(x + dx * s, y, z + dz * s, r, s): box((0, 0, 0), (.48, .48, .48), c_(c), b=.05); box((0, -.235, 0), (.36, .03, .36), M('#FFF6E2', .6), b=.02)
def rings(x, y, z, s=1):
    with G(x, y, z, 0, s): cyl((0, 0, .06), .42, .12, c_('#FFF3DA'), b=.04); [torus((0, 0, .22 + i * .2), .3 - i * .05, .115, vinyl(c, .3, .6)) for i, c in enumerate(('#E8503F', '#F29A2E', '#F7D13B', '#5FC96B', '#4FA8E0'))]; ball((0, 0, 1.24), .13, vinyl('#E8503F', .3, .6))
def shelf(x, z, w):
    box((x, WALL - .5, z), (w, .95, .13), raw('#D9A066'), b=.035); [prism([(0, 0), (0, -.5), (-.12, -.5), (-.6, -.08), (-.6, 0)], .11, raw('#B87A45'), 'x', (x + q * (w / 2 - .35), WALL - .04, z - .05), .02) for q in (-1, 1)]
def lamp_(x, y, z, top, c):
    line([(x, y, top), (x, y, (z + top) / 2), (x, y, z + .3)], .025, '#4A3A33'); lathe([(.07, .34), (.16, .32), (.62, -.06), (.64, -.13), (.57, -.1), (.08, .24)], c_(c), loc=(x, y, z)); ball((x, y, z - .02), .17, glow('#FFE2A6', 4, 'house'), seg=24); lamp((x, y, z - .35), 55, 'house', .3)
def window_(x, z, w, h):
    box((x, WALL - .02, z), (w, .05, h), glow('#BFE6FA', .95, 'house'), b=0); prism([(-w / 2, -h / 2)] + [(w / 2, -h / 2)] + [(u, -h / 2 + h * (.26 + .09 * math.sin(u * 2.3))) for u in np.linspace(w / 2, -w / 2, 24)], .02, glow('#8FD06A', .7, 'house'), loc=(x, WALL - .06, z), b=0)
    for u, v, r in ((-.3, .22, .16), (-.2, .25, .2), (-.1, .22, .15), (.2, .1, .13), (.29, .12, .17), (.37, .1, .12)): ball((x + u * w, WALL - .07, z + v * h), r, glow('#FFFFFF', .95, 'house'), (1, .1, 1), seg=20)
    m = c_(CREAM); [box((x + q * w / 2, WALL - .1, z), (.17, .22, h + .17), m, b=.035) for q in (-1, 0, 1)]; [box((x, WALL - .11, z + q * h / 2), (w + .19, .24, .18), m, b=.035) for q in (-1, 0, 1)]; box((x, WALL - .25, z - h / 2 - .1), (w + .5, .5, .12), m, b=.03)
def poster(x, z, w, h, k):
    """Duvarda çerçeveli çocuk resmi: gülen yüz ya da el izi."""
    y = WALL - .06; box((x, y, z), (w, .08, h), raw('#D9A066'), b=.03); box((x, y - .04, z), (w - .2, .04, h - .2), M('#FFFBF0', .8), b=.005); y -= .08
    if k == 0:
        cyl((x, y, z), .42, .02, M('#FFD35A', .7), (90, 0, 0), .001); [cyl((x + q * .15, y - .02, z + .1), .05, .02, M('#33231F', .7), (90, 0, 0), .001) for q in (-1, 1)]; line([(x - .22, y - .03, z - .1), (x, y - .03, z - .27), (x + .22, y - .03, z - .1)], .03, '#33231F')
    else:
        m = M('#4FA8E0', .8); cyl((x, y, z - .12), .24, .02, m, (90, 0, 0), .001); [line([(x + math.sin(a) * .15, y, z - .1 + math.cos(a) * .15), (x + math.sin(a) * .32, y, z - .1 + math.cos(a) * .32), (x + math.sin(a) * L, y, z - .1 + math.cos(a) * L)], [.07, .065, .06], m) for a, L in ((-1.25, .42), (-.45, .52), (-.1, .57), (.25, .54), (.62, .46))]
def shop(v):
    wide = v == 'wide'; X = 11 if wide else 6; W = VIEW[v]['w'] / 2
    # duvar, lambri, masa
    box((0, WALL + .1, 4), (2 * X, .2, 26), M('#8FD6CB', .85), b=0); r = random.Random(1)
    for i in range(int(2 * X / 1.0) + 1): i % 2 and box((-X + i * 1.0, WALL - .005, 6), (.5, .014, 20), M('#9BDDD2', .85), b=.001)
    box((0, WALL - .05, .3), (2 * X, .1, 3.2), c_('#FFF0D2'), b=0); box((0, WALL - .12, 1.92), (2 * X, .24, .16), c_(CREAM), b=.04); [box((-X + i * 1.2, WALL - .12, .7), (.95, .06, 1.9), wood('#FFF8E8', .5, .25, .05), b=.05) for i in range(int(2 * X / 1.2) + 1)]
    n = 14 if wide else 24
    for i in range(n): box((0, 4.4 - i * 1.05, -.12), (2 * X, 1.03, .24), wood(('#E5AE70', '#DDA262', '#EAB67C')[i % 3], .42, .4, .16, .8), b=.03)
    # platform
    R = 3.0
    lathe([(0, 0), (R + .12, 0), (R + .16, .05), (R + .14, .16), (R + .02, .22), (R - .04, .3), (R - .08, .33), (0, .33)], c_('#F2607A'), loc=(0, 0, 0), seg=160); torus((0, 0, .11), R + .15, .05, brass()); lathe([(0, .33), (R - .2, .33), (R - .2, .345), (0, .35)], M('#FFF6E2', .6, coat=.3), seg=128); pt('feet', 0, 0, .35); pt('unit', 1, 0, .35)
    for i in range(17): a = math.radians(-90 + (i - 8) * 11); ball((math.cos(a) * (R + .09), math.sin(a) * (R + .09), .2), .07, glow('#FFE08A', 1.6, 'house'), seg=16)
    if wide:
        window_(0, 5.6, 3.6, 2.7)
        for q in (-1, 1): shelf(q * 6.2, 4.6, 4.4); shelf(q * 6.2, 6.75, 4.4)
        y = WALL - .5; bear(-7.5, y, 6.82, .95); blocks(-6.2, y, 6.82); rings(-5.0, y, 6.82, .95); book_row(5.0, y, 6.82, 7, 3); robot(7.1, y, 6.82, .95); ball((6.55 - .25, y, 7.1), .0001, '#FFFFFF')
        robot(-7.4, y, 4.67, .95); book_row(-6.7, y, 4.67, 8, 1); rings(5.0, y, 4.67, .95); bear(6.3, y, 4.67, .95, '#E9B8C8'); blocks(7.5, y, 4.67, .95)
        poster(-3.15, 5.7, 1.35, 1.6, 0); poster(3.15, 5.7, 1.35, 1.6, 1); lamp_(-3.1, 1.5, 7.55, 13, '#F2607A'); lamp_(3.1, 1.5, 7.55, 13, '#F2B53A')
    else:
        window_(0, 6.4, 3.0, 2.3); shelf(-2.6, 9.0, 2.6); shelf(2.6, 9.0, 2.6); y = WALL - .5; bear(-2.9, y, 9.07); rings(2.0, y, 9.07); robot(3.1, y, 9.07); blocks(-1.8, y, 9.07, .9); poster(-2.75, 6.4, 1.2, 1.4, 0); poster(2.75, 6.4, 1.2, 1.4, 1); lamp_(0, 1.5, 9.3, 15, '#F2B53A')
P_ = {}
def pt(n, *p): P_.setdefault(n, []).append(p)
if __name__ == '__main__':
    out, v, w, n = os.path.abspath(sys.argv[1]), sys.argv[2], int(sys.argv[3]), int(sys.argv[4]); os.makedirs(out, exist_ok=True); q = VIEW[v]; s = scene(w, n); s.view_settings.view_transform = 'Khronos PBR Neutral'; s.render.film_transparent = False; s.render.resolution_x, s.render.resolution_y = w, round(w * q['h'] / q['w']); random.seed(1); shop(v)
    for m, p in GLOW['house']: m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = p
    sky((.80, .88, .95), (.7, .62, .55), .62); sun((math.radians(48), math.radians(-16), math.radians(-24)), 2.3, .2, (1, .94, .84)); kit.area((-1, -9, 9), (0, 0, 2), 420, 6, (1, .95, .88))
    e = math.radians(EL); t = Vector((0, 0, q['cz'])); c = kit.camera(tuple(t + Vector((0, -math.cos(e), math.sin(e))) * DIST), tuple(t), lens=36 * DIST / max(q['w'], q['h'])); c.data.sensor_fit = 'AUTO'; c.data.clip_end = 200; s.camera = c
    bpy.context.view_layer.update(); H = s.render.resolution_y; f = lambda p: [round(p.x * w), round((1 - p.y) * H)]; a, b = (f(wcv(s, c, Vector(P_[k][0]))) for k in ('feet', 'unit')); json.dump(dict(w=w, h=H, feet=a, u=b[0] - a[0]), open(f'{out}/{v}.json', 'w'))
    s.render.filepath = f'{out}/{v}.png'; bpy.ops.render.render(write_still=True); print('bitti', v, flush=True)
