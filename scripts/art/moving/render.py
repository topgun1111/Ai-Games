"""Bütün çekimler. python render.py CIKTI iş [genişlik örnek] [eşya,eşya]
iş: plate (oda, geniş ekran) | yard (aynı kamera, telefon için üst ve alt bahçe) | items (eşya eşya, yer yer: güzel çekim) | mask (aynıların görünen parçası) | sprites (elde tutulan eşyalar, ev sahibi, kutu, başlık)"""
from room import *
import time
from bpy_extras.object_utils import world_to_camera_view as wcv
from wk import man, woman
UP, YH = -3.4, 34.0            # telefon görüntüsü: merkezin kayması ve yükseklik (birim)
class Temp:
    def __enter__(s): s.old = set(bpy.data.objects); return s
    def __exit__(s, *a): [bpy.data.objects.remove(o, do_unlink=True) for o in list(bpy.data.objects) if o not in s.old]
def reach(item):  # eşyanın genişliği ve boyu
    return {'lamp': (1.1, 2.1), 'plant': (1.9, 1.9), 'guitar': (1.2, 2.2), 'umbrella': (1.0, 2.1), 'robot': (1.2, 1.4), 'teddy-bear': (1.0, 1.25), 'hat': (1.3, .6), 'book': (1.15, .5), 'camera': (1.3, .75), 'clock': (1.1, 1.15), 'picture': (1.5, 1.2)}[item]
def region(s, spot, item):
    """Eşya ve gölgesinin görüntüdeki alanı (0..1, sol alttan)."""
    x, y, z = SPOTS[spot]['at']; w, h = reach(item)
    if spot in ('w1', 'w2'): z -= .6
    if spot == 'ot' and item in ('guitar', 'umbrella'): w, h = 2.4, .9
    if spot in ('os', 'oa') and item in ('guitar', 'umbrella'): w += 1.2
    q = [wcv(s, s.camera, Vector((x + a, min(y + b, DEEP), max(0, z + c)))) for a in (-w / 2 - .25, w / 2 + 1.0) for b in (-.8, .9) for c in (-.12, h)]
    if z > .5: q += [wcv(s, s.camera, Vector((x + a, y - 1.0, max(0, z - 1.0)))) for a in (-w / 2, w / 2 + .5)]
    W, H = s.render.resolution_x, s.render.resolution_y; x0, x1 = min(v.x for v in q), max(v.x for v in q); y0, y1 = min(v.y for v in q), max(v.y for v in q)
    return [max(0, math.floor(x0 * W) / W), min(1, math.ceil(x1 * W) / W), max(0, math.floor(y0 * H) / H), min(1, math.ceil(y1 * H) / H)]
def crop(s, b): r = s.render; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = b
def shot(s, path): s.render.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)

def host(pose):
    """Ev sahibi: bıyıklı, tulumlu, neşeli bir adam."""
    k = dict(hair='short', hc='brown', beard='moustache', shirt='#F2B53A', pants='#2F5DA8', shoes='#6B3A22', build=1.16, h=1.2)
    p = dict(idle=dict(face='smile', tilt=3), talk=dict(face='open', L=(-.95, -.35, .75), tilt=-4, turn=-12), happy=dict(face='laugh', L=(-.75, -.1, 1.5), Rr=(.75, -.1, 1.5), reach=1.0), oops=dict(face='open', L=(-.42, -.42, 1.12), Rr=(.42, -.42, 1.12), reach=.95, tilt=7))[pose]
    person(**{**k, **p}); b = M('#2F5DA8', .75)
    with G(0, 0, .72 * 1.2 - .03): box((0, -.37, .42), (.46, .06, .42), b, (-7, 0, 0), .04); [line([(sx * .2, -.36, .6), (sx * .25, -.25, .82), (sx * .2, .0, .95)], .05, b) for sx in (-1, 1)]; [ball((sx * .17, -.42, .57), .045, brass(), seg=14) for sx in (-1, 1)]; box((0, -.41, .4), (.24, .03, .16), M('#3E70C4', .75), (-7, 0, 0), .02)
def carton():
    """Açık taşınma kolisi; eşya önünde ya da içinde durur."""
    c, d = M('#D2A068', .85), M('#B9854E', .85); w, dp, h = 1.9, 1.35, 1.1
    for s_ in (-1, 1): box((s_ * w / 2, 0, h / 2), (.05, dp, h), c, b=.01); box((0, s_ * dp / 2, h / 2), (w, .05, h), c, b=.01)
    box((0, 0, .04), (w, dp, .05), d, b=.01); box((0, 0, h * .72), (w - .06, dp - .06, .02), M('#5B3A1E', .95), b=0)
    for s_ in (-1, 1):
        with G(s_ * w / 2, 0, h, 0, 1, ry=s_ * 38): box((s_ * .33, 0, 0), (.66, dp, .04), c, b=.01)
        with G(0, s_ * dp / 2, h, 0, 1, rx=-s_ * (28 if s_ > 0 else 66)): box((0, s_ * (.3 if s_ > 0 else .15), 0), (w, .6 if s_ > 0 else .3, .04), c, b=.01)
    box((0, -dp / 2 - .03, h * .5), (.26, .012, h), M('#EBD3A8', .5), b=.002)
    text('HOME', (-.53, -dp / 2 - .035, .38), .29, M('#8A3A2A', .8), d=.003)
    prism([(-.16, 0), (.16, 0), (.16, .15), (.24, .15), (0, .38), (-.24, .15), (-.16, .15)], .012, M('#8A3A2A', .8), loc=(.54, -dp / 2 - .035, .22), b=.002)
def logo():
    f = bpy.data.fonts.load(os.environ['CORBEN'])
    def t(s, x, z, sz, c, y, off, ex):
        o = text(s, (x, y, z), sz, c, d=ex); o.data.font = f; o.data.offset = off; o.data.bevel_depth = .035; o.data.bevel_resolution = 3; o.data.space_character = 1.03; return o
    for y, off, c, ex in ((.2, .085, wood('#1B2F52', .35, .6), .14), (0, 0, wood('#FFD24A', .28, .8, .05), .12)): t('Moving', -.25, 1.05, 2.0, c, y, off, ex); t('Day', .3, -.75, 2.0, wood('#F0776A', .28, .8, .05) if y == 0 else c, y, off, ex)
    with G(-2.95, -.1, -1.5, 0, 1.12): carton()
    with G(2.95, -.1, -1.5, 8, 1.6): teddy_()
def key_(c):
    m = M(c, .22, .95); torus((0, 0, .62), .27, .085, m, (90, 0, 0)); cyl((0, 0, .02), .075, .75, m); [box((.16, 0, z), (.24, .1, .1), m, b=.02) for z in (-.28, -.08)]; ball((0, 0, .36), .11, m, seg=20)
def left():   # gün sonunda soldakiler: ev sahibi ve kızı
    with G(-.62, .1, 0): host('happy')
    elif_(x=.88, y=-.3, z=0, s=1.1, L=(-.7, -.1, 1.2), Rr=(.7, -.1, 1.2), reach=1, face='happy')
def right():  # sağdakiler: anne ve oğlu
    mum(x=.45, y=.1, z=0, s=1.12, Rr=(.75, -.1, 1.45), reach=1.0, face='laugh'); efe(x=-.92, y=-.3, z=0, s=1.1, L=(-.7, -.1, 1.2), Rr=(.7, -.1, 1.2), reach=1, face='laugh')
SPR = {**{'host_' + p: (lambda p=p: host(p), 620, 3.6, 3.7, 1.75) for p in ('idle', 'talk', 'happy', 'oops')}, 'box': (carton, 560, 3.7, 2.6, .85), 'logo': (logo, 1500, 9.6, 5.0, .05), 'fam_l': (left, 760, 4.4, 3.9, 1.75), 'fam_r': (right, 760, 4.4, 3.9, 1.75), 'key_gold': (lambda: key_('#F2B233'), 200, 1.5, 1.7, .32), 'key_silver': (lambda: key_('#C9D3DC'), 200, 1.5, 1.7, .32),
       **{'item_' + i: ((lambda i=i: ITEM_[i]()), 420, max(reach(i)[0] + .5, 1.7), reach(i)[1] + .62, reach(i)[1] / 2) for i in DATA['items']['all']}}
def sprites(out, k, n, only):
    for name, (f, px, w, h, cz) in SPR.items():
        if only and name not in only or os.path.exists(f'{out}/{name}.png'): continue
        s = scene(64, n); s.render.film_transparent = True; random.seed(2); W = round(px * k); s.render.resolution_x, s.render.resolution_y = W, round(W * h / w); f()
        if name != 'logo' and not name.startswith('key'): c = box((0, 0, -.052), (30, 30, .1), '#FFFFFF', b=0); c.is_shadow_catcher = True
        daylight(); e = math.radians(6 if name in ('logo',) or name.startswith('key') else 16); t = Vector((0, 0, cz)); cam = kit.camera(tuple(t + Vector((0, -math.cos(e), math.sin(e))) * 40), tuple(t), lens=36 * 40 / w); cam.data.sensor_fit = 'HORIZONTAL'; s.camera = cam; shot(s, f'{out}/{name}.png')
if __name__ == '__main__':
    out, job = sys.argv[1:3]; a = sys.argv[3:]; os.makedirs(out, exist_ok=True); w = float(a[0]) if a else 2160; n = int(a[1]) if len(a) > 1 else 32; only = a[2].split(',') if len(a) > 2 else None; t0 = time.time()
    if job == 'sprites': sprites(out, w, n, only); sys.exit()
    w = int(w); s = setup(w, round(w * 9 / 16) if job != 'yard' else round(w * YH / WIDE), n); outside(); shell(); furniture(); daylight(); camera_at(0, 0, up=UP if job == 'yard' else 0)
    if job in ('plate', 'yard'): shot(s, f'{out}/{job}.png'); print('bitti', round(time.time() - t0)); sys.exit()
    s.render.use_persistent_data = True; bpy.context.view_layer.update()
    if job == 'mask':
        for o in bpy.data.objects:
            if o.type in ('MESH', 'CURVE', 'FONT'): o.is_holdout = True
            if o.type == 'LIGHT': o.hide_render = True
        s.render.film_transparent = True; s.cycles.max_bounces = 0; s.cycles.use_denoising = False; s.cycles.use_adaptive_sampling = False; s.cycles.samples = 12
    jobs = [(i, k) for i in DATA['items']['all'] for k in SPOTS if i in items_for(SPOTS[k]) and (not only or i in only or k in only)]; rf = f'{out}/{job}.json'; regs = json.load(open(rf)) if os.path.exists(rf) else {}
    for c, (i, k) in enumerate(jobs):
        f = f'{out}/{job}/{i}.{k}.png'; b = region(s, k, i); regs[f'{i}.{k}'] = [round(v * q) for v, q in zip(b, (s.render.resolution_x, s.render.resolution_x, s.render.resolution_y, s.render.resolution_y))]
        json.dump(regs, open(rf, 'w'))
        if os.path.exists(f): continue
        crop(s, b)
        with Temp(): place(i, k); shot(s, f)
        if c % 20 == 0: print(c, len(jobs), round(time.time() - t0), flush=True)
    print('bitti', len(jobs), round(time.time() - t0))
