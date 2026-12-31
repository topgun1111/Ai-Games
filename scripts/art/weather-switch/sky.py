"""Weather Switch hava resimleri (bpy 5.x): python sky.py CIKTI GENISLIK ORNEK [ad,ad]
Seçim kartlarındaki 3D resimler ve gökyüzünde süzülen parçalar (sun, cloud, dark). Kamera tam önden, paralel; alan -1.6..1.6."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../crazy-weather']
from hill import *
SUN = sun
W = lambda: M('#F4FAFF', .5, coat=.3); GREY = lambda: M('#93A5BB', .5, coat=.3); DARK = lambda: M('#5C6B85', .45, coat=.35)
def cloud(x, z, s, m, y=0): [ball((x + a * s, y + d * s, z + b * s), r * s, m, (1, .8, 1), seg=48) for a, b, r, d in ((-.82, -.1, .46, 0), (-.3, .24, .6, .05), (.38, .16, .54, 0), (.88, -.12, .42, 0), (0, -.16, .5, -.06), (-.42, -.2, .42, -.08), (.46, -.2, .42, -.06))]
def sun_(x, z, s, y=0, rays=12):
    ball((x, y, z), .66 * s, M('#FFD23F', .3, coat=.7), (1, .5, 1), seg=64); m = M('#FFA92E', .35, coat=.6)
    for i in range(rays): a = i * 2 * pi / rays; L = 1.2 if i % 2 else 1.06; line([(x + math.cos(a) * .82 * s, y, z + math.sin(a) * .82 * s), (x + math.cos(a) * L * s, y, z + math.sin(a) * L * s)], [.11 * s, .045 * s], m, 6)
def drop(x, z, s=1, tilt=-14): o = lathe([(0, .62), (.05, .44), (.15, .16), (.17, .02), (.12, -.1), (0, -.15)], M('#3FA4F2', .12, coat=1), loc=(x, -.1, z)); o.scale = (s,) * 3; o.rotation_euler = (0, math.radians(-tilt), 0)
def flake(x, z, s, c='#EAF6FF'):
    m = M(c, .3, coat=.6)
    for i in range(6):
        a = i * pi / 3; d = (math.cos(a), math.sin(a)); line([(x, -.1, z), (x + d[0] * s, -.1, z + d[1] * s)], [.075 * s, .06 * s], m, 4)
        for q in (-1, 1): b = a + q * .85; p = (x + d[0] * s * .58, z + d[1] * s * .58); line([(p[0], -.1, p[1]), (p[0] + math.cos(b) * s * .34, -.1, p[1] + math.sin(b) * s * .34)], [.055 * s, .045 * s], m, 3)
def bolt(x, z, s): prism([(x + a * s, z + b * s) for a, b in ((.14, .5), (-.36, -.22), (-.04, -.22), (-.2, -.86), (.4, -.02), (.08, -.02), (.34, .5))], .2, M('#FFC93C', .3, coat=.6), b=.04, loc=(0, -.25, 0))
def thermo(x, z, c, k):
    """k: sıvının yüksekliği 0..1"""
    gl = M('#FFFFFF', .25, coat=.8); [line([(x, .05, z - .95), (x, .05, z + 1.05)], .27, gl, 8), ball((x, .05, z - 1.0), .46, gl), ball((x, .05, z + 1.05), .27, gl)]; m = M(c, .2, coat=.8); ball((x, -.28, z - 1.0), .34, m, (1, .5, 1)); line([(x, -.22, z - .95), (x, -.22, z - .7 + 1.65 * k)], .115, m, 6); ball((x, -.22, z - .7 + 1.65 * k), .115, m); [box((x + .2, -.2, z - .3 + i * .36), (.16, .05, .05), M('#23415C', .5), b=.01) for i in range(4)]
def swirl(z, L, r, up=1, x0=-1.35, w=.1, c='#BFE3F5'):
    P = [(x0, -.1, z), (x0 + L * .5, -.1, z + .05)] + [(x0 + L + math.sin(a) * r * (1 - a / 9), -.1, z + up * (r - math.cos(a) * r * (1 - a / 9))) for a in np.linspace(0, 4.4, 9)]; n = len(P); line(P, [w * (.35 + .65 * min(1, i / 2)) if i < n - 2 else w * .8 for i in range(n)], M(c, .35, coat=.6), 6); ball(P[-1], w * .8, M(c, .35, coat=.6))
def leaf(x, z, c, a):
    o = prism([(math.cos(t) * .27 * (1 - .25 * abs(math.sin(t))), math.sin(t) * .15) for t in np.linspace(0, 2 * pi, 28, endpoint=False)], .05, M(c, .6, coat=.3), b=.02, loc=(x, -.3, z)); o.rotation_euler = (0, a, 0)
def bars(z, L, x, c='#E4EDF5'): m = M(c, .5, coat=.4); line([(x - L / 2, -.35, z), (x, -.4, z + .05), (x + L / 2, -.35, z)], .115, m, 8); [ball((x + q * L / 2, -.35, z), .115, m) for q in (-1, 1)]
def sunny(): sun_(0, 0, 1.28)
def hot(): sun_(.42, .3, .88, .5, 12); thermo(-.72, 0, '#E8352E', 1)
def warm(): sun_(.45, .42, .72, .5, 12); thermo(-.72, 0, '#F2902E', .62)
def cold(): flake(.58, .42, .82, '#8FD0F7'); flake(.82, -.86, .42, '#BFE6FC'); thermo(-.72, 0, '#2F86DE', .16)
def raining(): cloud(0, .55, 1.12, GREY()); [drop(x, z, s) for x, z, s in ((-.85, -.5, .78), (-.2, -.62, .95), (.5, -.5, .82), (-.55, -1.25, .7), (.18, -1.32, .75), (.86, -1.1, .66))]
def snowing(): cloud(0, .6, 1.12, W()); [flake(x, z, s, '#7CC4F2') for x, z, s in ((-.85, -.55, .36), (.05, -.62, .42), (.86, -.5, .34), (-.42, -1.2, .33), (.52, -1.22, .36))]
def windy(): cloud(-.05, .78, .92, W(), .3); swirl(-.05, 1.75, .36, 1, -1.35); swirl(-.48, 2.05, .3, 1, -1.05, .1, '#8CCBEA'); swirl(-.78, 1.5, .28, -1, -1.35); leaf(.1, -1.22, '#E8743A', .5); leaf(1.12, -.92, '#F0A02E', -.6); leaf(-.95, .28, '#8CB84A', .2)
def cloudy(): cloud(.42, .52, .82, GREY(), .5); cloud(-.12, -.22, 1.16, W())
def foggy(): cloud(0, .55, 1.12, M('#C9D6E2', .6, coat=.2)); bars(-.18, 2.3, -.12); bars(-.55, 2.2, .22, '#CBD9E5'); bars(-.92, 2.3, -.2); bars(-1.29, 1.6, .15, '#CBD9E5')
def stormy(): cloud(0, .55, 1.14, DARK()); bolt(-.05, -.62, 1.15); [drop(x, z, s) for x, z, s in ((-.95, -.62, .72), (.82, -.6, .74), (-.66, -1.28, .62), (.6, -1.3, .62))]
def white(): cloud(0, 0, 1.2, W())
def dark(): cloud(0, 0, 1.2, GREY())
if __name__ == '__main__':
    out, w, n = os.path.abspath(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]); os.makedirs(out, exist_ok=True)
    for k in (sys.argv[4].split(',') if len(sys.argv) > 4 else 'sunny hot warm cold raining snowing windy cloudy foggy stormy white dark'.split()):
        s = scene(w, n); s.view_settings.view_transform = 'Khronos PBR Neutral'; s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .05; s.render.film_transparent = True; random.seed(1); globals()[k](); s.render.resolution_x = s.render.resolution_y = w
        sky((.92, .95, 1), (.98, .88, .82), .72); SUN((math.radians(46), math.radians(-14), math.radians(-24)), 2.7, .3, (1, .95, .87)); d = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', d); bpy.context.collection.objects.link(c); c.location, c.rotation_euler = (0, -20, 0), (pi / 2, 0, 0); d.type = 'ORTHO'; d.ortho_scale = 3.4; s.camera = c
        s.render.filepath = f'{out}/{k}.png'; bpy.ops.render.render(write_still=True); print('bitti', k, flush=True)
