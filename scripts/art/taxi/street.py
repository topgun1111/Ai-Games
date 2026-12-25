"""Şehrin geri kalanı: evler, ağaçlar, lamba, taksi, tekerlek ve yolcular. bake.py bunları da adıyla tanır.
python street.py yer CIKTI.webp: yol ve kaldırımın bir çeyreğini üstten çizer; oyunda aynalanarak bütün şehre yayılır."""
from places import *
from people import elif_
from town import *
C = '#F2B53A'
def lot(w=9.4, d=9.4, y=2.3): prism(rrect(w, d, .5), .16, wood('#E4DAC4', .6, .15, .05), 'z', loc=(0, y, .02), b=.04)
def house(c, rc, seed, w=5.8, h=5.0):
    def f(): lot(7.4, 7.6, 2.3); shop_house(0, 0, c, rc, seed, w, h, 4.6); bench(-1.9, -.9, 180) if seed % 2 else tree_(2.9, -.8, .5, 1, '#2E8A66')
    return f
def tree1(): tree_(0, 0, 1.25, 0, '#3E9E5A')
def tree2(): tree_(0, 0, 1.2, 1, '#2E8A66')
def tree3(): tree_(0, 0, 1.2, 2, '#E88B3A')
def barrier():
    for s in (-1, 1): box((s * 1.9, 0, .62), (.22, .5, 1.2), wood(NAVY), b=.04); box((s * 1.9, 0, .08), (.5, 1.1, .14), wood(NAVY), b=.04); ball((s * 1.9, 0, 1.42), .2, M('#FFC21A', .3, coat=.6), seg=20)
    for z in (.95, .45): [box((-2.7 + (i + .5) * .675, -.14, z), (.67, .12, .36), M('#FFFFFF' if i % 2 else '#E8433A', .4, coat=.4), b=.02) for i in range(8)]
def corner():
    """Köşe tabelasının direği."""
    cyl((0, 0, 1.8), .08, 3.6, wood(NAVY)); cyl((0, 0, .16), .2, .32, wood(NAVY), b=.05); ball((0, 0, 3.72), .15, brass(), seg=20)
def hedge(): [ball((x, 0, .5), .72, M('#4AA35A', .8), (1.05, .85, .9), seg=20) for x in np.linspace(-3.2, 3.2, 7)]
def wheel():
    ch = M('#E9EEF2', .12, .95); cyl((0, 0, 0), .43, .3, M('#23252B', .6), (0, 90, 0), .08); cyl((.13, 0, 0), .31, .08, M('#FFF6E4', .5), (0, 90, 0), .02); cyl((.16, 0, 0), .2, .1, ch, (0, 90, 0), .04); [cyl((.21, math.cos(a) * .25, math.sin(a) * .25), .035, .03, M('#A93A34', .4), (0, 90, 0)) for a in np.linspace(0, 2 * pi, 5, endpoint=False)]
seat = dict(rot=180, sit=True, s=.62)
def driver(): grandpa(x=-.42, y=.2, z=.92, L=(-.2, -.62, .55), Rr=(.2, -.62, .55), reach=.95, hat=lambda: (cyl((0, 0, .3), .5, .22, M('#2B4C8C', .6), b=.08), cyl((0, -.3, .24), .42, .05, M('#1D2F5C', .3), b=.02)), **seat)
def rider(who, **k): return lambda: who(**{**dict(x=.42, y=-.5, z=.98, L=(-.75, -.2, 1.15), Rr=(.4, -.5, .4), reach=.95, face='laugh', turn=118), **seat, **k})
def grandma(**k): return person(**{**dict(h=1.02, hair='bun', hc='white', girl=True, old=True, glasses=True, dress='#8E6BBF', shoes='#5A3420', collar='#FFFFFF'), **k})
PROPS = {'house-1': house('#8FC9D9', '#C4583F', 3), 'house-2': house('#F2B53A', '#1F8A8C', 4), 'house-3': house('#E9A0A8', '#3F5FA8', 5), 'house-4': house('#A9D08E', '#8E4F2C', 6),
    'tree-1': tree1, 'tree-2': tree2, 'tree-3': tree3, 'barrier': barrier, 'corner': corner, 'hedge': hedge, 'lamp': lambda: lamppost(0, 0), 'taxi': lambda: taxi(0, 0, 0, 0, False, False), 'wheel': wheel, 'driver': driver,
    'elif': rider(elif_), 'efe': rider(efe), 'friend': rider(friend), 'mum': rider(mum), 'teacher': rider(teacher), 'grandma': rider(grandma)}

def ground(out, size=2048, n=24):
    """23×23'lük çeyrek: sol alt köşesi kavşağın ortası. Sağa ve yukarı aynalanınca 46'lık kare olur."""
    s = scene(size, n); s.render.film_transparent = False; s.render.resolution_y = size; H = 23
    asp = noise_mix(mat('asfalt', lin('#5B6270'), .85), lin('#545B69'), lin('#687080'), 2.2, 6, .35, .65, .35, 60); box((0, 0, -.05), (60, 60, .1), asp, b=.001); wl = M('#FFF6DC', .75)
    for k in range(10):
        v = 7.4 + k * 2.4
        for sw in (0, 1): box((0, v, .006) if sw else (v, 0, .006), (.17, 1.25, .012) if sw else (1.25, .17, .012), wl, b=.002)
    zebra(0, 4.95, 'x'); zebra(4.95, 0, 'y')
    for sx, sy in ((1, 1), (-1, 1), (1, -1)):
        w = H * 2 - 2 * ROAD; x, y = sx * H, sy * H
        prism(rrect(w, w, 1.5), .3, wood('#D9CBB0', .6, .1, .05), 'z', loc=(x, y, .0), b=.06); prism(rrect(w - 4.4, w - 4.4, .8), .05, noise_mix(mat('cim', lin('#6FB54D'), .95), lin('#64AB47'), lin('#8CCB5C'), 1.3, 5, .3, .7, .4, 40), 'z', loc=(x, y, .15), b=.01)
    tiles(ROAD + .22, ROAD + 2.2, ROAD + 2.26, H + .5); tiles(ROAD + 2.26, H + .5, ROAD + .22, ROAD + 2.2); r = random.Random(8)
    for _ in range(26):
        x, y = r.uniform(7, 22.6), r.uniform(7, 22.6); [ball((x + r.uniform(-.4, .4), y + r.uniform(-.4, .4), .2), .06, M(r.choice(('#FFFFFF', '#FFD35A', '#F59AB0')), .8), (1, 1, .5), seg=8) for _ in range(6)]
    sky((.30, .48, .86), (.62, .76, .95), .85); sun((math.radians(8), 0, 0), 2.5, .12, (1, .92, .78)); [setattr(o.data, 'specular_factor', 0) for o in bpy.data.objects if o.type == 'LIGHT']; c = kit.camera((H / 2, H / 2, 40), (H / 2, H / 2 + .0001, 0), ortho=H); s.camera = c
    c.rotation_euler = (0, 0, 0); s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.view_settings.exposure = 0; s.render.filepath = '/tmp/yer.png'; bpy.ops.render.render(write_still=True)
    from PIL import Image; Image.open('/tmp/yer.png').convert('RGB').save(out, quality=84, method=6)
def faces(out, size=192):
    """Yolcuların yüzü (saydam zemin)."""
    from PIL import Image; os.makedirs(out, exist_ok=True)
    for nm, who in dict(zip(('elif', 'efe', 'grandma', 'friend', 'mum', 'teacher'), (elif_, efe, grandma, friend, mum, teacher))).items():
        s = scene(size * 2, 24); s.render.film_transparent = True; s.render.resolution_y = size * 2; who(rot=12, face='smile'); bpy.context.view_layer.update()
        top = max((o.matrix_world @ Vector(c)).z for o in bpy.context.scene.objects if o.type == 'MESH' for c in o.bound_box); sky((.45, .6, .9), (.8, .88, 1), 1.0); sun((math.radians(42), math.radians(-14), math.radians(-24)), 3.0, .1, (1, .92, .8))
        s.camera = kit.camera((0, -12, top - .35), (0, 0, top - .62), ortho=1.75); s.render.filepath = '/tmp/yuz.png'; bpy.ops.render.render(write_still=True); Image.open('/tmp/yuz.png').resize((size, size), Image.LANCZOS).save(f'{out}/{nm}.webp', quality=86, method=6)
if __name__ == '__main__' and sys.argv[1] == 'yuz': faces(sys.argv[2])
if __name__ == '__main__' and sys.argv[1] == 'yer': ground(sys.argv[2], *(int(v) for v in sys.argv[3:]))
