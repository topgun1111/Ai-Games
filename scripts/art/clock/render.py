"""python render.py CIKTI lights [genişlik örnek]  |  python render.py CIKTI events [genişlik örnek kare only=wake,read]  |  python render.py CIKTI try saat[,saat] [genişlik örnek iş]"""
import json, time
from people import *
HERE = os.path.dirname(os.path.abspath(__file__)); KEYS = json.load(open(HERE + '/light.json'))['keys']
def mix_at(h):
    for a, b in zip(KEYS, KEYS[1:]):
        if a['h'] <= h <= b['h']:
            f = (h - a['h']) / (b['h'] - a['h']); f = f * f * (3 - 2 * f); L = lambda u, v: u + (v - u) * f
            return {k: tuple(L(u, v) for u, v in zip(a[k], b[k])) if isinstance(a[k], list) else L(a[k], b[k]) for k in a if k != 'h'}
FRAMES = dict(football=20)   # hızlı top: çok kare, oyunda karıştırılmadan oynar
def exr(path): i = bpy.context.scene.render.image_settings; i.file_format = 'OPEN_EXR'; i.color_mode = 'RGBA'; i.color_depth = '16'; i.exr_codec = 'ZIP'; bpy.context.scene.render.filepath = path
def region(where):
    """Dünya dikdörtgeninin (y=0 düzlemi) görüntüdeki kırpma alanı, 0..1, alt sol köşeden."""
    from bpy_extras.object_utils import world_to_camera_view as wcv
    sc = bpy.context.scene; bpy.context.view_layer.update(); x0, x1, z0, z1 = RM[where] if isinstance(where, str) else where; yy = -.18 if isinstance(where, str) else -2.1
    q = [wcv(sc, sc.camera, Vector((x, yy, z))) for x in (x0, x1) for z in (z0, z1)]; return min(v.x for v in q), max(v.x for v in q), min(v.y for v in q), max(v.y for v in q)
class Temp:
    def __enter__(s): s.old = set(bpy.data.objects); return s
    def __exit__(s, *a):
        new = [o for o in bpy.data.objects if o not in s.old]
        for g in LAMPS: LAMPS[g][:] = [(o, p) for o, p in LAMPS[g] if o not in new]
        for o in new: bpy.data.objects.remove(o, do_unlink=True)
def event(name, p):
    q = bpy.data.objects.get('QUILT'); q.hide_render = name in ('wake', 'bed'); random.seed(7); EVENTS[name][0](p)
if __name__ == '__main__':
    out, job = sys.argv[1:3]; a = sys.argv[3:]; os.makedirs(out, exist_ok=True)
    if job == 'try':
        s = scene(int(a[1]), int(a[2])); S_ = build(); evs = a[3].split(',') if len(a) > 3 else []; p = float(a[4]) if len(a) > 4 and '/' not in a[4] else .5
        if a[0] == 'each':
            for e in evs:
                for p in map(float, a[4].split('/')):
                    x0, x1, y0, y1 = region(EVENTS[e][1]); r = s.render; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, y0, y1
                    with Temp(): lights(S_, mix_at(EVENTS[e][2])); event(e, p); s.render.filepath = f'{out}/e_{e}_{p}.png'; bpy.ops.render.render(write_still=True)
            sys.exit()
        for e in evs: event(e, p)
        for h in a[0].split(','):
            lights(S_, mix_at(float(h))); s.render.filepath = f'{out}/try{h}.png'
            if len(a) > 5: x0, x1, y0, y1 = region(EVENTS[evs[0]][1]); r = s.render; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, y0, y1
            bpy.ops.render.render(write_still=True)
    if job == 'lights':
        s = scene(int(a[0]), int(a[1])); S_ = build()
        for k in ('sky', 's1', 's2', 's3', 's4', 'rooms', 'street'):
            t = time.time(); f = f'{out}/{k}.exr'
            if os.path.exists(f): continue
            lights(S_, dict(house=1, other=1) if k == 'rooms' else {k: 1}); exr(f); bpy.ops.render.render(write_still=True); print('OK', k, round(time.time() - t), flush=True)
    if job == 'events':
        only = [v[5:].split(',') for v in a if v.startswith('only=')]; a = [v for v in a if '=' not in v]; W, sp, n = int(a[0]), int(a[1]), int(a[2]); s = scene(W, sp); S_ = build(); r = s.render; H = round(W * 9 / 16); meta = {}
        for name, (fn, where, h) in EVENTS.items():
            x0, x1, y0, y1 = region(where); X0, X1, Y0, Y1 = round(x0 * W), round(x1 * W), round((1 - y1) * H), round((1 - y0) * H); meta[name] = dict(x=X0, y=Y0, w=X1 - X0, h=Y1 - Y0, hour=h, frames=FRAMES.get(name, n))
            json.dump(meta, open(f'{out}/events.json', 'w'), indent=1)
            if only and name not in only[0]: continue
            lights(S_, mix_at(h)); r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = X0 / W, X1 / W, 1 - Y1 / H, 1 - Y0 / H; t = time.time()
            n_ = FRAMES.get(name, n)
            for i in range(n_):
                f = f'{out}/{name}_{i}.exr'
                if os.path.exists(f): continue
                with Temp(): event(name, i / (n_ - 1)); exr(f); bpy.ops.render.render(write_still=True)
                bpy.data.orphans_purge(do_recursive=True) if False else None
            bpy.data.objects['QUILT'].hide_render = False; print('OK', name, round(time.time() - t), flush=True)
