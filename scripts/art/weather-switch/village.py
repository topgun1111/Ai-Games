"""Weather Switch arka planları: Crazy Weather köyünün (../crazy-weather/hill.py) yaz ve yağmur hâli (bpy 5.x).
python village.py CIKTI summer|rain wide|tall GENISLIK ORNEK
Yerleşim ve kamera sonbahar ve kar çekimleriyle aynıdır; oyun birinden ötekine geçince evler yerinden oynamaz. hill.py değişmez, yalnız renkleri buradan verilir."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [HERE + '/../crazy-weather']
import hill as H
from hill import *
LOOK = dict(
    summer=dict(grass=('#5DB544', '#74C24A', '#A6D152'), hills={'#8FB9C4': '#86C5DA', '#A6BF6A': '#7CC468', '#BDB352': '#5DB257'}, peak='#8FA9C4', cap=.12, tree=('#4DAF50', '#62BE4E', '#3E9E5A', '#82CB55'), lit=None, light=((.30, .56, 1.0), (.98, .95, .86), .78, 3.9, (1, .93, .78))),
    rain=dict(grass=('#4F8A4C', '#5C9450', '#6F8F52'), hills={'#8FB9C4': '#8C9FB0', '#A6BF6A': '#6F9470', '#BDB352': '#5E8A5C'}, peak='#76869A', cap=.16, tree=('#4C8B4E', '#5A9552', '#3E7F56'), lit=1.5, light=((.44, .52, .64), (.7, .76, .84), 1.02, .7, (.86, .92, 1))))
def flower(x, y, c, s=1):
    line([(x, y, 0), (x, y, .2 * s)], .02, '#3E8E46', 3); [ball((x + math.cos(a) * .075 * s, y - .02, .22 * s + math.sin(a) * .075 * s), .055 * s, M(c, .6), (1, .5, 1), seg=10) for a in np.arange(5) * 1.2566]; ball((x, y - .05, .22 * s), .045 * s, M('#FFC93C', .5), seg=10)
def matte(f):
    """Dağın düz yüzü güneşi ayna gibi yansıtıp beyaz bir leke oluyordu; parlaklığı kapatılır."""
    was = set(bpy.data.objects); f()
    for o in set(bpy.data.objects) - was:
        for m in o.data.materials: p = m.node_tree.nodes['Principled BSDF']; p.inputs['Coat Weight'].default_value = 0; p.inputs['Specular IOR Level'].default_value = 0; p.inputs['Roughness'].default_value = 1
def patch(k):
    q = LOOK[k]; old = {n: getattr(H, n) for n in ('noise_mix', 'hill', 'peak', 'leafy', 'house', 'prism', 'pumpkin')}
    H.noise_mix = lambda m, a, b, *r: old['noise_mix'](mat('cim_' + k, lin(q['grass'][0]), .95 if k == 'summer' else .6, sheen=.3), lin(q['grass'][1]), lin(q['grass'][2]), *r)
    H.hill = lambda y, z, a, c, *r: old['hill'](y, z, a, q['hills'].get(c, c), *r); H.peak = lambda x, y, z, R, h, c, cap, *r: matte(lambda: old['peak'](x, y, z, R, h, q['peak'], q['cap'], *r))
    H.leafy = lambda x, y, s, c, sd=0: old['leafy'](x, y, s, q['tree'], sd); H.house = lambda *a, **kw: old['house'](*a, **{**kw, 'lit': q['lit']}); H.pumpkin = lambda x, y, s: bush(x, y, s * 1.1, q['tree'][0], ('#FFFFFF', '#F06A7A', '#FFD35A') if k == 'summer' else None)
    H.prism = lambda *a, **kw: bpy.data.objects.new('bos', None)               # yere düşmüş yapraklar yok
def more(k, wide):
    r = random.Random(11); xs = (-10, 10) if wide else (-4.6, 4.6); y0 = -7 if wide else -26
    if k == 'summer':
        for i in range(120 if wide else 150):
            x, y = r.uniform(*xs), r.uniform(y0, 6.5); c = r.choice(('#FFFFFF', '#FFFFFF', '#F2607A', '#B07AF0', '#FF8A3C')); flower(x, y, c, r.uniform(.8, 1.25))
        for i in range(260 if wide else 300):
            x, y = r.uniform(*xs), r.uniform(y0, 6.5); [line([(x + j * .05, y, 0), (x + j * .05 + a * .1, y, .12), (x + j * .05 + a * .2, y, .22)], [.028, .022, .006], M(r.choice(('#4FA83F', '#6DBE48')), .9), 2) for j, a in enumerate((-.6, 0, .6))]
    else:
        m = M('#8FA6BA', .04, .15, coat=1); P = ((-7.6, -2.2, 1.5, .8), (-3.4, 1.6, 1.2, .55), (2.6, -3.0, 1.9, .9), (6.9, -.4, 1.4, .7), (-.4, -5.2, 1.6, .7), (4.6, 3.6, 1.1, .5), (-9.2, 2.4, 1.0, .5), (9.4, 2.7, 1.0, .5)) if wide else ((-2.6, 1.2, 1.2, .6), (2.8, -.8, 1.2, .7), (-1.8, -4.6, 1.5, .9), (2.0, -9, 1.6, 1.0), (-2.6, -14, 1.5, 1.0), (1.6, -19, 1.7, 1.1), (3.4, 3.4, .9, .5))
        for i, (x, y, w, d) in enumerate(P):
            n = 40; ph = [r.uniform(0, 6) for _ in range(3)]; pts = [(math.cos(a) * w * (1 + .13 * math.sin(2 * a + ph[0]) + .07 * math.sin(3 * a + ph[1])), math.sin(a) * d * (1 + .1 * math.sin(2 * a + ph[2]))) for a in np.linspace(0, 2 * pi, n, endpoint=False)]
            o = prism(pts, .05, m, 'z', b=.02); o.location = (x, y, .035)
        for i in range(200 if wide else 240):
            x, y = r.uniform(*xs), r.uniform(y0, 6.5); [line([(x + j * .05, y, 0), (x + j * .05 + a * .1, y, .12), (x + j * .05 + a * .2, y, .22)], [.028, .022, .006], M(r.choice(('#467F45', '#5B9450')), .7), 2) for j, a in enumerate((-.6, 0, .6))]
if __name__ == '__main__':
    out, k, v, w, n = os.path.abspath(sys.argv[1]), sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5]); os.makedirs(out, exist_ok=True); s = scene(w, n); s.view_settings.view_transform = 'Khronos PBR Neutral'; s.cycles.max_bounces = 4; s.cycles.adaptive_threshold = .06; s.render.film_transparent = True; random.seed(1)
    q = VIEW[v]; patch(k); H.scene_(False, v == 'wide'); more(k, v == 'wide'); s.render.resolution_x, s.render.resolution_y = w, round(w * q['h'] / q['w'])
    for m, p in GLOW.get('street', []): m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = p
    daylight(*LOOK[k]['light']); e = math.radians(EL); t = Vector((0, 0, q['cz'])); c = kit.camera(tuple(t + Vector((0, -math.cos(e), math.sin(e))) * DIST), tuple(t), lens=36 * DIST / max(q['w'], q['h'])); c.data.sensor_fit = 'AUTO'; c.data.clip_end = 300; s.camera = c
    s.render.filepath = f'{out}/{k}-{v}.png'; bpy.ops.render.render(write_still=True); print('bitti', k, v, flush=True)
