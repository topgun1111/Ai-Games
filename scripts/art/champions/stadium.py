"""Animal Champions: stadyum ve yarışma araçları. python stadium.py CIKTI wide|tall|props [genişlik örnek]"""
import sys, os, math, random
from animals import *
from folk import gold
def cloud(x, y, z, s): m = M('#FFFFFF', 1, 0, False, .35); [ball((x + a * s, y, z + b * s), q * s, m, seg=24) for a, b, q in ((-1.1, 0, .6), (-.4, .3, .8), (.45, .22, .75), (1.15, -.02, .55), (0, -.1, .8))]
def stadium(k, w, n):
    tall = k == 'tall'; W, H = (1080, 2160) if tall else (1920, 1080); s = start(64, n); [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; s.render.film_transparent = False; s.render.resolution_x, s.render.resolution_y = w, round(w * H / W); s.cycles.max_bounces = 5; s.cycles.adaptive_threshold = .06; random.seed(6)
    sky(lin('#5BB8F2'), lin('#CDEEFF'), 1.0); kit.sun((math.radians(42), math.radians(6), math.radians(-30)), 2.6, .12, (1, .95, .86))
    gr = noise_mix(M('#6FC24F', .95), lin('#5FB244'), lin('#8AD465'), 3, 5, .35, .7); box((0, 0, -.1), (60, 60, .2), gr, b=0)
    for i in range(-12, 13, 2): box((i * 1.6, 2.2, .012), (1.6, 7.4, .02), noise_mix(M('#7FCE5B', .95), lin('#74C552'), lin('#93DA6E'), 3, 5, .35, .7), b=0)
    tr = noise_mix(M('#D8674A', .9), lin('#CB5A40'), lin('#E57C5C'), 5, 5, .35, .7); box((0, -5.2, .02), (60, 7.2, .04), tr, b=0); [box((0, y, .045), (60, .09, .02), M('#FFFFFF', .8), b=0) for y in (-1.6, -4.0, -6.4, -8.8)]
    # tribün: dört basamak, renkli seyirciler
    st = M('#E9EEF5', .7); CR = ['#F2C14E', '#E86A5E', '#6CB4EE', '#B58BE0', '#F49AC1', '#7FCF8A', '#FFFFFF', '#F08A3C', '#C98A56', '#8FA3BF']; mats = [M(c, .8) for c in CR]; ink = M(INK, .4)
    for r_ in range(5):
        y, z = 9.4 + r_ * 1.5, .9 + r_ * 1.0; box((0, y + .6, z / 2), (44, 1.6, z), st, b=.04); box((0, y - .22, z + .0), (44, .1, .12), M(['#3D8BFF', '#F7C933'][r_ % 2], .6), b=.02)
        for x in np.arange(-14, 14.1, .92): 
            x += random.uniform(-.14, .14) + (r_ % 2) * .46; m = random.choice(mats); h = random.uniform(0, .16); ball((x, y + .35, z + .34 + h), .34, m, (1, .8, 1.15), seg=18); ball((x, y + .25, z + .85 + h), .3, m, seg=20); e_ = random.random()
            [ball((x + q * .2, y + .3, z + 1.1 + h + (.12 if e_ > .6 else 0)), .1, m, (.7, .6, 1 if e_ < .6 else 2.4), seg=12) for q in (-1, 1)]; [ball((x + q * .1, y - .02, z + .9 + h), .042, ink, seg=8) for q in (-1, 1)]
    box((0, 8.4, .6), (44, .25, 1.2), M('#FFFFFF', .6), b=.05)
    for i, x in enumerate(np.arange(-15, 15.1, 3.0)): box((x, 8.24, .62), (2.7, .06, .86), M(['#E5484D', '#F7C933', '#3D8BFF', '#4FA845'][i % 4], .6), b=.03); prism([(math.cos(a) * (.3 if j % 2 == 0 else .13), math.sin(a) * (.3 if j % 2 == 0 else .13)) for j, a in enumerate(np.linspace(pi / 2, 2.5 * pi, 10, endpoint=False))], .04, M('#FFFFFF', .6), loc=(x, 8.19, .62), b=.01)
    top = 6.6; [cyl((x, 17, top / 2 + 1.7), .09, top + 1.4, M('#F2F6FA', .4)) for x in np.arange(-12, 12.1, 4)]
    for i, x in enumerate(np.arange(-12, 12.1, 4)): prism([(0, 0), (1.5, -.42), (0, -.84)], .05, M(['#E5484D', '#F7C933', '#4FA845', '#3D8BFF'][i % 4], .7), loc=(x + .1, 17, top + 2.9), b=.01)
    for x, y, z, q in (((-9, 40, 17, 1.8), (6, 44, 20, 2.2), (15, 42, 15.5, 1.6)) if not tall else ((-5, 40, 19, 1.6), (4.5, 44, 25, 2.0), (-3, 46, 32, 1.8), (6, 45, 38, 1.5))): cloud(x, y, z, q)
    if tall: kit.camera((0, -31, 10.5), (0, 0, 3.6), lens=50); s.camera.data.lens = 36 * 31 / 9.6
    else: kit.camera((0, -31, 9.5), (0, 0, 1.15), lens=50); s.camera.data.lens = 36 * 31 / 20
    s.camera.data.sensor_fit = 'HORIZONTAL'
    # Oyunun kullandığı yerler: üç kulvar ve yarışma çizgisi; [y, bir birimin eni]
    import json; from bpy_extras.object_utils import world_to_camera_view as wcv; bpy.context.view_layer.update(); f = lambda *p: (lambda v: (v.x, 1 - v.y))(wcv(s, s.camera, Vector(p)))
    p = f'{sys.argv[1]}/meta.json'; d = json.load(open(p)) if os.path.exists(p) else {}; d[k] = {n_: [round(f(0, y, .05)[1], 4), round(f(.5, y, 0)[0] - f(-.5, y, 0)[0], 5)] for n_, y in (('lane1', -2.9), ('lane2', -5.3), ('lane3', -7.7), ('main', -4.6))}; json.dump(d, open(p, 'w')); return s
def props(out, n):
    def one(name, w, h, u, f):
        s = start(64, n); s.render.film_transparent = True; s.render.resolution_x, s.render.resolution_y = w, h; f(); kit.camera((0, -30, 5 + u * h / w / 2), (0, 0, u * h / w / 2 - .05), max(u, u * h / w)); s.render.filepath = os.path.abspath(f'{out}/{name}.png'); bpy.ops.render.render(write_still=True)
    wd = lambda: noise_mix(M('#C98B4A', .6), lin('#B47638'), lin('#DDA464'), 2, 6, .35, .7)
    def base(): prism([(-.62, 0), (.62, 0), (.14, .95), (-.14, .95)], .8, M('#E5484D', .5), loc=(0, 0, 0), b=.05); cyl((0, -.45, .92), .16, .14, gold(), (90, 0, 0), b=.03); box((0, 0, .05), (1.7, 1.1, .12), M('#B8353A', .6), b=.04)
    def plank(): box((0, 0, .2), (6.2, .9, .2), wd(), b=.05); [box((q * 2.55, 0, .33), (1.0, .8, .08), M(c, .6), b=.03) for q, c in ((-1, '#3D8BFF'), (1, '#F7C933'))]
    def pole():
        box((0, 0, .1), (1.0, .7, .2), M('#B8353A', .6), b=.05); box((0, 0, 2.5), (.34, .16, 4.8), M('#FFFFFF', .7), b=.03)
        for i in range(24): box((-.05 if i % 4 else 0, -.09, .4 + i * .195), (.16 if i % 4 else .3, .03, .045), M('#E5484D' if i % 4 == 0 else '#3E4A66', .6), b=.004)
        ball((0, 0, 5.02), .17, gold(), seg=24)
    def finish(): 
        for q in (-1, 1): cyl((q * .0, q * .0, 1.5), .07, 3.0, M('#F2F6FA', .4))
        for i in range(5):
            for j in range(3): box((.22 + i * .26, 0, 2.86 - j * .26), (.26, .05, .26), M('#FFFFFF' if (i + j) % 2 else '#22283C', .7), b=.004)
        cyl((0, 0, .06), .3, .12, M('#E5484D', .6), b=.03); ball((0, 0, 3.08), .12, gold(), seg=20)
    def medal():
        prism([(-.5, 1.75), (-.12, 1.75), (.12, .95), (-.12, .95)], .06, M('#E5484D', .7), loc=(0, .02, 0), b=.01); prism([(.12, 1.75), (.5, 1.75), (.12, .95), (-.12, .95)], .06, M('#3D8BFF', .7), loc=(0, .05, 0), b=.01)
        cyl((0, 0, .58), .5, .14, gold(), (90, 0, 0), b=.04); torus((0, -.08, .58), .39, .035, M('#D9982A', .3, .9), (90, 0, 0)); prism([(math.cos(a) * (.27 if j % 2 == 0 else .12), math.sin(a) * (.27 if j % 2 == 0 else .12)) for j, a in enumerate(np.linspace(pi / 2, 2.5 * pi, 10, endpoint=False))], .06, M('#FFF1B0', .25, .5), loc=(0, -.08, .58), b=.015)
    def mud(): ball((0, 0, .0), 1.25, M('#7A5230', .25, 0, False, 0, .6), (1, .5, .16), seg=48); [ball((x, y, .05), q, M('#8F6540', .2, 0, False, 0, .6), (1, 1, .4), seg=16) for x, y, q in ((-.5, -.2, .16), (.4, -.3, .2), (.1, .1, .12), (.75, .05, .1))]
    one('base', 360, 260, 1.8, base); one('plank', 1000, 100, 6.4, plank); one('pole', 200, 960, 1.1, pole); one('finish', 320, 640, 1.8, lambda: finish()) ; one('medal', 260, 400, 1.2, medal); one('mud', 520, 240, 2.7, mud)
if __name__ == '__main__':
    out, k = sys.argv[1:3]; os.makedirs(out, exist_ok=True); w = int(sys.argv[3]) if len(sys.argv) > 3 else 0; n = int(sys.argv[4]) if len(sys.argv) > 4 else 20
    if k == 'props': props(out, n)
    else: s = stadium(k, w or (1600 if k == 'wide' else 960), n); s.render.filepath = os.path.abspath(f'{out}/{k}.png'); bpy.ops.render.render(write_still=True)
