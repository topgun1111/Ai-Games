"""Hot or Cold? yazısı (bpy 5.x): TITAN=titan.ttf python logo.py CIKTI GENISLIK ORNEK
Oyunun adı değişirse ROWS değişir. Güneş, bulut ve şimşek sky.py'dendir."""
from sky import *
ROWS = (('Hot or', 1.3, 2.55, ('#F2493D', '#FF7A33', '#FFB52E', '#FFFFFF', '#5FC96B', '#5FC96B')), ('Cold?', -1.3, 2.75, ('#3E9BEA', '#5DB4F2', '#86CDF7', '#A9DEFB', '#8E7BF0')))
def logo():
    f = bpy.data.fonts.load(os.environ['TITAN']); back = wood('#23415C', .4, .5); n = 0
    for word, z0, size, K in ROWS:
        L = []
        for i, ch in enumerate(word):
            if ch == ' ': L.append((None, .75)); continue
            o = text(ch, (0, 0, 0), size, wood(K[i % len(K)], .2, .9, .03), d=.13); o.data.font = f; o.data.bevel_depth = .06; o.data.bevel_resolution = 4; bpy.context.view_layer.update(); L.append((o, o.dimensions.x))
        x = -sum(w + .1 for _, w in L) / 2
        for i, (o, w) in enumerate(L):
            if o is None: x += w; continue
            o.location = (x + w / 2, 0, z0 + .13 * math.sin(i * 2.1)); o.rotation_euler = (pi / 2, math.radians((-7, 5, -3, 6, -6, 7)[i % 6]), 0); b = text(o.data.body, (0, 0, 0), size, back, d=.16); b.data.font = f; b.data.bevel_depth = .06; b.data.offset = .1; b.location = o.location + Vector((0, .24, 0)); b.rotation_euler = o.rotation_euler; x += w + .1
    sun_(-4.75, 1.35, .92, -.1); cloud(4.75, -.75, .74, W(), -.1); [flake(x, z, .26, '#7CC4F2') for x, z in ((4.3, -1.55), (4.8, -1.78), (5.3, -1.52))]
if __name__ == '__main__':
    out, w, n = os.path.abspath(sys.argv[1]), int(sys.argv[2]), int(sys.argv[3]); os.makedirs(out, exist_ok=True); s = scene(w, n); s.view_settings.view_transform = 'Khronos PBR Neutral'; s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .06; s.render.film_transparent = True; logo(); x0, x1, z0, z1 = -6.1, 6.1, -2.8, 2.9; s.render.resolution_x, s.render.resolution_y = w, round(w * (z1 - z0) / (x1 - x0))
    sky((.92, .95, 1), (.98, .88, .82), .72); SUN((math.radians(46), math.radians(-14), math.radians(-24)), 2.7, .3, (1, .95, .87)); d = bpy.data.cameras.new('c'); c = bpy.data.objects.new('c', d); bpy.context.collection.objects.link(c); c.location, c.rotation_euler = (0, -20, (z0 + z1) / 2), (pi / 2, 0, 0); d.type = 'ORTHO'; d.ortho_scale = x1 - x0; s.camera = c; s.render.filepath = f'{out}/logo.png'; bpy.ops.render.render(write_still=True); print('bitti logo', flush=True)
