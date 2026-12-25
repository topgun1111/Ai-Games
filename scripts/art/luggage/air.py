"""Lost Luggage çekimlerinin ortak ayarı (bpy 5.x). Kamera dik (ortografik), EL derece yukarıdan bakar: oyun aynı izdüşümü
kullanır (games/luggage/stage.ts): ekran_x = x*K, ekran_y = -(y*sin(EL) + z*cos(EL))*K. Clock Town'ın takımını kullanır."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'clock'))
from town import *
import town
from people import brass
EL = 36; SE, CE = math.sin(math.radians(EL)), math.cos(math.radians(EL))
COL = dict(red='#E3261F', blue='#1F62DE', yellow='#FFDD1F', green='#23A346', orange='#FF7A0A', purple='#6F2BC4', pink='#FF8CC6', black='#26272E')
DARK = dict(red='#A8140F', blue='#123F9C', yellow='#E0A800', green='#146E2D', orange='#C44F00', purple='#451583', pink='#E0559C', black='#0F1014')
MARK = dict(yellow='#FFE23A', white='#FFFFFF', pink='#FF86C4')
def light():
    sky((.16, .46, .96), (.80, .90, .98), 1.0); sun((math.radians(44), math.radians(-16), math.radians(-26)), 3.0, .09, (1, .94, .83)); kit.area((-3, -9, 9), (0, 3, 1), 380, 7, (1, .95, .88))
def cam(cx, cy, cz, w, el=EL):
    """Görüntünün ortası (cx,cy,cz), genişliği w birim."""
    e = math.radians(el); t = Vector((cx, cy, cz)); c = kit.camera(tuple(t + Vector((0, -math.cos(e), math.sin(e))) * 60), tuple(t), ortho=w); c.data.sensor_fit = 'HORIZONTAL'; c.data.clip_end = 300; bpy.context.scene.camera = c; return c
def frame(w, h, k, samples):
    """w x h birimlik boş sahne, birim başına k piksel."""
    s = town.scene(64, samples); s.render.resolution_x, s.render.resolution_y = round(w * k), round(h * k); random.seed(2); return s
def floor_shadow(z=0): c = box((0, 0, z - .051), (30, 30, .1), '#FFFFFF', b=0); c.is_shadow_catcher = True; return c
def shot(s, path): s.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
def flat(pts, d, m, loc, rot=(0, 0, 0), b=.02): o = wk_prism(pts, d, m, 'y', loc, b); o.rotation_euler = R(*rot); return o
import wk; wk_prism = wk.prism
def star_pts(r, k=.5): return [(math.sin(i * pi / 5) * (r if i % 2 == 0 else r * k), math.cos(i * pi / 5) * (r if i % 2 == 0 else r * k)) for i in range(10)]
def heart_pts(r):
    q = [(16 * math.sin(t) ** 3, 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) for t in np.linspace(0, 2 * pi, 36, endpoint=False)]; return [(x * r / 16, (y + 2) * r / 16) for x, y in q]
def flower_pts(r, n=5): return [(math.sin(a) * r * (.70 + .30 * math.cos(n * a)), math.cos(a) * r * (.70 + .30 * math.cos(n * a))) for a in np.linspace(0, 2 * pi, 60, endpoint=False)]
SHAPE = dict(star=star_pts, heart=heart_pts, flower=flower_pts)
