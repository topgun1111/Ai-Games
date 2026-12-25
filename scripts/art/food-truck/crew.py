"""Müşteriler (10 kişi, 5 poz), oyunun yüzü ve başlık: python crew.py CIKTI [örnek] [ad,ad] [k=ölçek]
Çıktı: <kişi>_<poz>.png, face.png, logo.png. games/food-truck/people.json'daki ölçüler burada yazılır (python crew.py x 1 json)."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.join(HERE, '..', 'clock'))
from town import *
import town
from truck import CORAL, TEAL, MINT, YEL, CR, chef_hat, c_
W_U, H_U, FOOT, PX = 2.6, 3.24, .16, 560
def straw_hat(c='#F2CF7E', band='#E8416F'): lathe([(0, .52), (.3, .5), (.42, .4), (.45, .2), (.8, .12), (.82, .15), (.5, .25), (.46, .42)], M(c, .85), loc=(0, .03, .05)); torus((0, .03, .27), .455, .05, band)
def cap(c, b): lathe([(0, .56), (.3, .5), (.48, .3), (.52, .1), (.5, .1), (0, .3)], M(c, .7), loc=(0, .02, .05)); prism([(math.cos(a) * .42, math.sin(a) * .34) for a in np.linspace(pi, 2 * pi, 14)], .05, M(b, .7), 'z', loc=(0, -.38, .2), b=.02); ball((0, .02, .61), .05, M(b, .6), seg=14)
def scarf(c):
    m = M(c, .8); ball((0, .07, .03), .555, m, (1.0, .97, 1.0)); ball((0, -.03, -.42), .33, m, (1.15, 1, .75)); torus((0, -.10, .02), .43, .085, m, (78, 0, 0))
def curls(): ball((0, .07, .09), .47, M('#1E1716', .8), (1.02, 1, .98))
def beanie(c, d): lathe([(0, .62), (.25, .57), (.45, .38), (.54, .14), (.5, .12), (0, .3)], M(c, .9), loc=(0, .02, .03)); torus((0, .02, .17), .5, .075, M(d, .9)); ball((0, .02, .7), .12, M(d, .9), seg=18)
CREW = [
 ('ada', True, dict(h=.8, hair='pigtails', hc='brown', girl=True, shirt='#F06A7A', skirt='#7A4FC9', shoes='#FFFFFF')),
 ('kofi', False, dict(h=.84, hair='curly', hc='black', skin='d', shirt='#F2B53A', pants='#2F6FC4', shoes='#E8433A', hat=curls)),
 ('rosa', True, dict(h=1.08, hair='bun', hc='red', girl=True, dress='#2F8FB8', shoes='#8E2445', collar='#FFFFFF')),
 ('ben', False, dict(h=1.12, hair='bald', brow=.003, hc='brown', beard='moustache', shirt='#3C8D5A', pants='#3A3F58', shoes='#4A2C1A', build=1.12, collar='#FFFFFF', hat=lambda: cap('#E8574B', '#FFF3DA'))),
 ('mei', True, dict(h=1.04, hair='bob', hc='black', skin='b', girl=True, dress='#E8A02F', shoes='#5A1D3A', glasses=True)),
 ('leo', False, dict(h=.84, hair='spiky', hc='blond', shirt='#2FA36B', pants='#2B4C8C', shoes='#F2B53A')),
 ('amina', True, dict(h=1.06, hair=None, skin='c', girl=True, dress='#8A5BC2', shoes='#4A2C5A', sleeve=1, hat=lambda: scarf('#F29CB7'))),
 ('omar', False, dict(h=1.08, hair='bald', hc='white', beard='moustache', glasses=True, skin='c', shirt='#F4E3C1', pants='#5A4A3A', shoes='#5A3420', build=1.12, coat='#3E6FA8', tie='#E8433A')),
 ('lily', True, dict(h=1.1, hair='long', hc='blond', girl=True, dress='#3FA9A0', shoes='#C0407A', hat=straw_hat)),
 ('sam', False, dict(h=.86, hair='bald', brow=.003, hc='red', skin='a', shirt='#4A79D0', pants='#6B4A3A', shoes='#2E8A66', sleeve=1, hat=lambda: beanie('#F2B53A', '#E8574B'))),
]
POSE = dict(
 idle=dict(face='smile', L=(-.46, -.2, .12), Rr=(.46, -.2, .12), tilt=2),
 talk=dict(face='open', L=(-.42, -.28, .2), Rr=(.72, -.46, .74), tilt=-5, turn=5, reach=.95),
 happy=dict(face='laugh', L=(-.72, -.12, 1.42), Rr=(.72, -.12, 1.42), reach=1.0, tilt=3, nod=-6),
 oops=dict(face='weak', L=(-.78, -.42, .5), Rr=(.78, -.42, .5), reach=.95, tilt=8, nod=5),
 yum=dict(face='yum', L=(-.17, -.62, .80), Rr=(.17, -.62, .80), reach=.95, tilt=-4, nod=4))
def stage(w, h, n, wu, cz, elev=11):
    import wk, food; wk._m.clear(); town._w.clear(); food._k.clear(); s = reset(w, h, n); s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .04
    sky((.30, .55, .96), (.86, .88, .86), .95); sun(R(44, 0, -30), 2.9, .12, (1, .93, .82)); a = math.radians(elev); d = Vector((0, -math.cos(a), math.sin(a))); t = Vector((0, 0, cz)); c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(c); c.location = t + d * 40; c.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); c.data.sensor_fit = 'HORIZONTAL'; c.data.lens = 36 * 40 / wu; c.data.clip_end = 200; s.camera = c; return s
def shot(s, p): s.render.filepath = os.path.abspath(p); bpy.ops.render.render(write_still=True)
def head_top(k): h = k['h']; return .72 * h + .02 - .05 + .74 * (.75 + .25 * h) + .42 + .5 + (.1 if k.get('hat') and k['hair'] != 'curly' else .12 if k['hair'] == 'spiky' else .1 if k['hair'] == 'bun' else 0)
def _lay(f, z):
    with G(0, 0, z): f()
def logo(font):
    f = bpy.data.fonts.load(font); import food
    def t(s, x, z, sz, c, y, off, ex, rot=0):
        o = text(s, (x, y, z), sz, c, d=ex); o.data.font = f; o.data.offset = off; o.data.bevel_depth = .035; o.data.bevel_resolution = 3; o.rotation_euler = (math.radians(90), math.radians(rot), 0); return o
    for y, off, c1, c2, ex in ((.2, .09, wood('#7A231C', .35, .6), wood('#7A231C', .35, .6), .14), (0, 0, wood('#FFC93F', .28, .8, .04), wood('#FFF6E4', .28, .8, .04), .12)): t('Food', -1.35, .92, 2.25, c1, y, off, ex, -3); t('Truck', .55, -.92, 2.25, c2, y, off, ex, -3)
    with G(1.95, -.1, .32, 0, 1.42, rx=14, ry=8): [_lay(f, z) for f, z in ((food.bun_bottom, 0), (food.patty, .18), (food.cheese, .345), (food.tomato, .41), (food.lettuce, .5), (food.bun_top, .56))]
if __name__ == '__main__':
    out = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 40; only = [a for a in sys.argv[3:] if not a.startswith('k=')]; only = only[0].split(',') if only else None; k = float(([a[2:] for a in sys.argv if a.startswith('k=')] or [1])[0]); os.makedirs(out, exist_ok=True)
    json.dump({'pic': {'w': W_U, 'h': H_U, 'foot': FOOT}, 'who': [{'id': i, 'female': f, 'head': round(head_top(q), 3)} for i, f, q in CREW]}, open(os.path.join(HERE, '../../../games/food-truck/people.json'), 'w'), indent=1)
    if only == ['json']: sys.exit()
    for i, f, q in CREW:
        for p in POSE:
            path = f'{out}/{i}_{p}.png'
            if only and i not in only and p not in only and f'{i}_{p}' not in only or os.path.exists(path): continue
            w = round(PX * k); s = stage(w, round(w * H_U / W_U), n, W_U, H_U / 2 - FOOT); person(**{**q, **POSE[p]}); shot(s, path); print(i, p, flush=True)
    if (not only or 'logo' in only) and not os.path.exists(out + '/logo.png'): s = stage(round(1500 * k), round(1000 * k), n + 16, 10.6, -.1, 5); logo(os.environ['TITLEFONT']); shot(s, out + '/logo.png')
    if (not only or 'face' in only) and not os.path.exists(out + '/face.png'): s = stage(round(300 * k), round(300 * k), n, 1.9, 2.12, 6); person(h=1.05, hair='short', hc='brown', shirt='#FFFFFF', pants='#3A3F58', apron=TEAL, face='laugh', L=(-.46, -.2, .12), Rr=(.46, -.2, .12), tilt=4, hat=chef_hat); shot(s, out + '/face.png')
    for c in ('coin', 'coin_silver'):
        if (not only or 'coin' in only) and not os.path.exists(f'{out}/{c}.png'):
            import food; s = stage(160, 160, n, .30, 0, 0); food.NAMES[c]()
            for o in list(bpy.data.objects):
                if o.type == 'MESH' and o.parent is None: o.matrix_world = Matrix.Rotation(math.radians(78), 4, 'X') @ Matrix.Rotation(math.radians(0), 4, 'Z') @ o.matrix_world
            shot(s, f'{out}/{c}.png')
