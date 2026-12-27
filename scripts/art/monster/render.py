"""Oda çekimleri: python render.py CIKTI plate wide|tall|party|party_tall [genişlik örnek]
ve oda sprite'ları: python render.py CIKTI sprites [ölçek örnek] [ad,ad]"""
from lab import *
import time
if __name__ == '__main__':
    out, job = os.path.abspath(sys.argv[1]), sys.argv[2]; os.makedirs(out, exist_ok=True); t0 = time.time()
    if job == 'plate':
        v = sys.argv[3]; w = int(sys.argv[4]); n = int(sys.argv[5]); q = VIEW[v]; s = setup(w, round(w * q['h'] / q['w']), n); (party if 'party' in v else lab)(v); light(v); cam(v); json.dump(points(s, v), open(f'{out}/{v}.json', 'w'))
        
        # İş kısa kalsın diye yatay şeritler hâlinde çekilir; pack.py şeritleri 48 piksel üst üste bindirip birleştirir.
        k, m = (int(a) for a in sys.argv[6].split('/')) if len(sys.argv) > 6 else (0, 1); H = s.render.resolution_y; o = 48
        if m > 1: a, b = max(0, H * k // m - o), min(H, H * (k + 1) // m + o); r = s.render; r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = 0, 1, 1 - b / H, 1 - a / H
        s.render.filepath = f'{out}/{v}.png' if m == 1 else f'{out}/{v}.{k}.png'; bpy.ops.render.render(write_still=True); print('bitti', v, k, round(time.time() - t0), flush=True)
    if job == 'sprites':
        k = float(sys.argv[3]); n = int(sys.argv[4]); only = sys.argv[5].split(',') if len(sys.argv) > 5 else list(SPR)
        for name in only:
            f, px, w, h, cz, sh = SPR[name]
            if os.path.exists(f'{out}/{name}.png') and len(sys.argv) < 6: continue
            W = round(px * k); s = setup(W, round(W * h / w), n); s.render.film_transparent = True; f()
            if sh: c = box((0, 0, -.052), (30, 30, .1), '#FFFFFF', b=0); c.is_shadow_catcher = True
            VIEW['s'] = dict(mx=0); light('s'); e = math.radians(4 if name in ('logo', 'gold', 'silver', 'tray_sq', 'tray_w') else EL); t = Vector((0, 0, cz)); c = kit.camera(tuple(t + Vector((0, -math.cos(e), math.sin(e))) * 40), tuple(t), lens=36 * 40 / w); c.data.sensor_fit = 'HORIZONTAL'; s.camera = c
            s.render.filepath = f'{out}/{name}.png'; bpy.ops.render.render(write_still=True); print(name, round(time.time() - t0), flush=True)
