"""Havaalanı salonu: U biçimli bagaj bandı, duvarda iki lastik perdeli ağız, ortada yolcu kapısı, büyük pencereler (saydam delik).
Ölçüler hall.json'dan gelir; oyun da aynı dosyayı okur (pack.py img/hall.json'a yazar)."""
from things import *
H = json.load(open(HERE + '/hall.json')); BZ, BW = H['beltz'], H['w']
def path(g, step=.12, inside=2.6):
    """Bandın orta çizgisi: soldaki ağızdan çıkar, öne iner, sağa döner, sağdaki ağza girer. [(x, y, sağa bakan normal)]"""
    A, Y, yb, r = g['A'], g['Y'], g['yb'], g['r']; q = [(-A, y, -1, 0) for y in np.arange(Y + inside, yb + r, -step * 4)]
    q += [(-A + r - r * math.cos(a), yb + r - r * math.sin(a), -math.cos(a), -math.sin(a)) for a in np.linspace(0, pi / 2, 28)]
    q += [(x, yb, 0, -1) for x in np.arange(-A + r + step, A - r, step * 4)]
    q += [(A - r + r * math.sin(a), yb + r - r * math.cos(a), math.sin(a), -math.cos(a)) for a in np.linspace(0, pi / 2, 28)]
    return q + [(A, y, 1, 0) for y in np.arange(yb + r + step * 4, Y + inside, step * 4)]
def sweep(g, prof, m, smooth=True):
    """prof: (dışa uzaklık, z) kesiti yol boyunca sürer."""
    P = path(g); o = kit.grid('belt', np.array([[(x + nx * d, y + ny * d, z) for d, z in prof] for x, y, nx, ny in P]), mm(m), smooth=smooth); o.data.set_sharp_from_angle(angle=.6); return o
def belt(g):
    b = noise_mix(mat('rubber', lin('#8D97A8'), .7), lin('#868FA1'), lin('#98A2B2'), 2.2, 4)
    sweep(g, [(-BW, BZ), (BW, BZ)], b)
    st, bl, ye = M('#DCE4EA', .22, .75), M('#1F8FA0', .4, coat=.5), M('#FFC928', .38, coat=.5)
    for s in (-1, 1):
        rim = [(s * (BW - .02), BZ - .1), (s * (BW - .01), BZ + .05), (s * (BW + .05), BZ + .11), (s * (BW + .2), BZ + .11), (s * (BW + .27), BZ + .05), (s * (BW + .28), BZ - .12)]
        sweep(g, rim, st); sweep(g, [(s * (BW + .22), BZ - .1), (s * (BW + .22), .2)], bl); sweep(g, [(s * (BW + .24), .52), (s * (BW + .24), .34)], ye); sweep(g, [(s * (BW + .16), .22), (s * (BW + .16), 0)], M('#23252E', .6))
    P = path(g); tot = 0; last = None
    for x, y, nx, ny in P:   # eteğin perçinleri
        if y > g['Y'] - .3: last = None; continue
        if last: tot += math.hypot(x - last[0], y - last[1])
        last = (x, y)
        if tot > 1.05: tot = 0; [ball((x + nx * s * (BW + .24), y + ny * s * (BW + .24), .43), .055, M('#FFFFFF', .3, coat=.6), seg=12) for s in (-1, 1)]
def tiles(g):
    r = random.Random(3); cs = [M(c, .16, coat=.35) for c in ('#EBD9B4', '#E5D0A6', '#F0E1C2')]; tl = M('#57B5B0', .16, coat=.35); s = 1.7; box(((g['x0'] + g['x1']) / 2, (g['bottom'] + g['Y']) / 2 - 2, -.14), (40, 30, .2), M('#C9BFA8', .7), b=0)
    nx = int(20 / s) + 1; ny = int((g['Y'] - g['bottom']) / s) + 3
    for i in range(-nx, nx + 1):
        for j in range(ny):
            y = g['Y'] - (j + .5) * s; box((i * s, y, -.03), (s - .035, s - .035, .06), tl if (i + j) % 6 == 0 and (i - j) % 6 == 0 else r.choice(cs), b=.012)
def carpet(g):
    y1, y0 = g['Y'], g['cart'][1] - 1.7; w = g['door'] * 1.62; 
    if g['who'][0] < -.5:   # yatay salon: kapıdan yayılan geniş halı
        pr = lambda e: [(-w / 2 + e, y1), (-w / 2 + e, y1 - 1.6)] + [(-4.35 + e, y1 - 2.7 - e), (-4.35 + e, 5.2 + e), (4.35 - e, 5.2 + e), (4.35 - e, y1 - 2.7 - e)] + [(w / 2 - e, y1 - 1.6), (w / 2 - e, y1)]
    else: pr = lambda e: [(-w / 2 + e, y1), (-w / 2 + e, y0 + e), (w / 2 - e, y0 + e), (w / 2 - e, y1)]
    for i, (e, c) in enumerate(((0, '#FFC928'), (.13, '#2F5FB8'), (.36, '#4B7FDC'), (.46, '#2F5FB8'))): wk_prism(pr(e), .02, M(c, .95), 'z', (0, 0, .012 + .008 * i), .004)
def wall(g):
    x0, x1, Y, t = g['x0'] - 1, g['x1'] + 1, g['Y'], g['top'] + .6; A, D, dh = g['A'], g['door'], g['doorh']; HW, HH = 3.0, 3.75
    wide = g['x1'] > 10; holes = [(-A, HH / 2, HW, HH), (A, HH / 2, HW, HH), (0, dh / 2, D * 2, dh)]; win = []; up0, up1 = 5.9, 9.3
    if wide:
        win += [(s * 3.72, 2.85, 2.9, 3.6) for s in (-1, 1)] + [(s * 11.4, 2.85, 3.6, 3.6) for s in (-1, 1)]; win += [(c, (up0 + up1) / 2, 4.0, up1 - up0) for c in (-13.4, -8.95, -4.5, 4.5, 8.95, 13.4)]
    else: win += [(s * 7.0, 2.85, 2.6, 3.6) for s in (-1, 1)] + [(c, (up0 + up1) / 2 + .1, 2.6, up1 - up0) for c in (-6.6, -3.65, 3.65, 6.6)]
    cream, teal, tr = M('#F4C07C', .7), wood('#34AEB2', .5, .3, .05), wood('#FFFFFF', .4, .4, .03)
    wall_hole(x0, x1, 0, t, Y + .25, .5, cream, holes + win); [o.data.shade_flat() for o in bpy.data.objects if o.type == 'MESH' and o.active_material and o.active_material.name == cream.name]
    # alt kuşak ve süpürgelik
    cuts = sorted([(h[0] - h[2] / 2, h[0] + h[2] / 2) for h in holes + [w for w in win if w[1] < 4]]); a = x0
    for lo, hi in cuts + [(x1, x1)]:
        if lo - a > .05: box(((a + lo) / 2, Y - .03, .55), (lo - a, .06, 1.1), teal, b=.004); box(((a + lo) / 2, Y - .06, .1), (lo - a, .14, .2), tr, b=.03); box(((a + lo) / 2, Y - .05, 1.12), (lo - a, .12, .12), tr, b=.03)
        a = hi
    for x, z, w, h in win:
        winframe(x, z, w, h, Y - .02, '#FFFFFF', (1 if w < 3.3 else 2, 1))
        if z < 4: box((x, Y - .12, z - h / 2 - .1), (w + .4, .4, .14), tr, b=.04); box((x, Y - .03, .5), (w, .06, .98), teal, b=.004)
    for z in (5.35, 9.75): box((0, Y - .1, z), (x1 - x0, .3, .26), teal, b=.05)
    box((0, Y - .14, 9.98), (x1 - x0, .4, .2), tr, b=.05); dentil(x0, x1, 5.14, Y - .06, '#FFFFFF', .5)
    # üst duvar: çizgi ve asılı bayraklar
    for z in (11.4, 11.75): box((0, Y - .02, z), (x1 - x0, .05, .16), M('#FF9F43' if z < 11.5 else '#34AEB2', .6), b=.01)
    # bavul ağızları
    for s in (-1, 1):
        x = s * A; dk = M('#0D0F16', .95); box((x, Y + 2.9, 1.9), (HW + .4, .1, 4.4), dk, b=0); [box((x + q * (HW / 2 + .06), Y + 1.6, 1.9), (.1, 2.8, 4.4), dk, b=0) for q in (-1, 1)]; box((x, Y + 1.6, HH + .06), (HW + .4, 2.8, .1), dk, b=0); box((x, Y + 1.6, .02), (HW + .4, 2.8, .03), dk, b=0)
        fr = M('#FFC928', .4, coat=.4)
        for q in (-1, 1): box((x + q * (HW / 2 + .11), Y - .12, HH / 2 + .05), (.3, .32, HH + .3), fr, b=.06)
        box((x, Y - .12, HH + .1), (HW + .52, .34, .4), fr, b=.07)
        for i in range(8): o = box((x - 1.52 + i * .435, Y - .305, HH + .1), (.17, .02, .5), M('#23252E', .5), (0, 32, 0), .004)
        cyl((x, Y - .12, HH + .4), .3, .16, M('#23252E', .5), b=.03); lathe([(0, .46), (.13, .43), (.22, .3), (.24, .0), (0, 0)], M('#FF5A3C', .18, coat=1), loc=(x, Y - .12, HH + .46))
    # kapı: ışıklı koridor
    cw = M('#FFE7B5', .8, emit=.35); box((0, Y + 3.2, 2.6), (D * 2 + .4, .1, 5.4), M('#7CCBD6', .8, emit=.35), b=0); [box((q * (D + .05), Y + 1.8, 2.6), (.1, 2.8, 5.4), cw, b=0) for q in (-1, 1)]; box((0, Y + 1.8, dh + .06), (D * 2 + .3, 2.8, .1), cw, b=0); box((0, Y + 1.7, -.04), (D * 2 + .3, 3.4, .06), M('#2F5FB8', .95), b=0)
    for q in (-1, 1): box((q * (D + .14), Y - .1, dh / 2 + .05), (.28, .34, dh + .2), tr, b=.05)
    box((0, Y - .1, dh + .16), (D * 2 + .56, .36, .32), tr, b=.05)
    sign(g); return HW, HH
def sign(g):
    Y = g['Y']; w = 6.6 if g['x1'] > 10 else 5.0; z = 6.75; f = bpy.data.fonts.load(os.environ['CORBEN']); nv = wood('#1B2F52', .4, .5)
    box((0, Y - .5, z), (w, .34, 1.9), nv, b=.12); box((0, Y - .69, z), (w - .28, .02, 1.62), M('#28457A', .5), b=.05); [line([(s * w * .36, Y - .45, z + .9), (s * w * .36, Y - .4, z + 1.6), (s * w * .36, Y - .3, 9.8)], .04, M('#D6DEE6', .3, .8)) for s in (-1, 1)]
    def t(s, zz, sz): o = text(s, (0, Y - .72, zz), sz, M('#FFD24A', .3, emit=.25), d=.03); o.data.font = f; o.data.space_character = 1.05
    k = .8 if w > 6 else .62; t('LOST', z + .36, k); t('LUGGAGE', z - .42, k)
    for s in (-1, 1): ball((s * (w / 2 - .32), Y - .72, z), .1, brass(), seg=16)
    for s in (-1, 1): o = box((s * (w * .27 if w > 6 else w * .33), Y - .74, z + .33), (.5, .05, .42), M('#FF7F6E', .4), b=.05); torus((s * (w * .27 if w > 6 else w * .33), Y - .74, z + .6), .11, .03, M('#FF7F6E', .4), (90, 0, 0))
def palm(x, y, s=1, pot='#FF7F6E'):
    with G(x, y, 0, 0, s):
        lathe([(0, 0), (.52, 0), (.66, .85), (.74, .87), (.74, 1.02), (.6, 1.02), (.58, .8), (0, .8)], M(pot, .4, coat=.4)); cyl((0, 0, .86), .58, .04, M('#5A3A25', .95), b=0); g = M('#2E9E52', .55, coat=.2); g2 = M('#4DBB62', .55, coat=.2)
        for i in range(13):
            a = i * 2.4; L = 1.0 + .35 * (i % 3); up = 1.7 - .55 * (i % 3) + .25 * (i % 2); ca, sa = math.cos(a), math.sin(a); n = 12
            A = np.array([[(ca * L * t ** 1.1 - sa * w * .3 * math.sin(pi * min(1, t * 1.02 + .02)) ** .8, sa * L * t ** 1.1 + ca * w * .3 * math.sin(pi * min(1, t * 1.02 + .02)) ** .8, .85 + up * math.sin(t * 1.9) + .05 * abs(w)) for w in np.linspace(-1, 1, 7)] for t in np.linspace(0, 1, n)]); o = kit.grid('leaf', A, g if i % 2 else g2); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .03
def seats(x, y, rot, c='#FF7F6E', n=3):
    with G(x, y, 0, rot):
        ch = M('#D6DEE6', .2, .85); box((0, .1, .62), (n * 1.35, .14, .12), ch, b=.03)
        for s in (-1, 1): line([(s * n * .5, .1, .6), (s * n * .5, .1, .3), (s * n * .5, .1, .06)], .07, ch); box((s * n * .5, .1, .05), (.14, 1.1, .1), ch, b=.04)
        for i in range(n): xx = (i - (n - 1) / 2) * 1.35; box((xx, -.05, .82), (1.2, 1.05, .24), M(c, .7), b=.11); box((xx, .55, 1.5), (1.2, .24, 1.2), M(c, .7), (-10, 0, 0), .11)
def kiosk(x, y, rot=0):
    """Küçük büfe: çizgili tente, simitler ve meyve suyu."""
    with G(x, y, 0, rot):
        b, t = wood('#FF7F6E', .4, .4), wood('#FFF3DA', .4, .4); box((0, 0, .75), (3.6, 1.7, 1.5), b, b=.08); box((0, -.02, 1.55), (3.9, 2.0, .14), raw('#E0B47C'), b=.05); [box((-1.2 + i * .8, -.87, .72), (.6, .05, 1.0), t, b=.04) for i in range(4)]; [cyl((s * 1.7, .75, 2.4), .08, 1.7, t) for s in (-1, 1)]; [cyl((s * 1.7, -.75, 2.4), .08, 1.7, t) for s in (-1, 1)]
        n = 9; w = 4.2 / n
        for i in range(n):
            c = wood('#E3432F' if i % 2 else '#FFFFFF', .5, .3, .03); x_ = -2.1 + (i + .5) * w; o = box((x_, -.25, 3.62), (w, 2.7, .09), c, (18, 0, 0), .01); cyl((x_, -1.52, 3.2), w / 2, .09, c, (90, 0, 0), .01)
        for i, c in enumerate(('#FF8CC6', '#8A5230', '#FFD35A')): [torus((-1.2 + i * .62, -.4 + k * .52, 1.72), .17, .1, M(c, .4, coat=.5)) for k in (0, 1)]
        for i, c in enumerate(('#FF9A1F', '#E3261F', '#7AC943')): lathe([(0, 0), (.13, 0), (.17, .5), (.15, .5), (.0, .48)], M(c, .15, coat=1), loc=(.85 + i * .36, -.45, 1.62)); line([(.85 + i * .36, -.45, 2.05), (.88 + i * .36, -.45, 2.25), (.95 + i * .36, -.45, 2.42)], .025, '#FFFFFF')
def lamps(g):
    for x in ((-10.5, -5.2, 5.2, 10.5) if g['x1'] > 10 else (-5.6, 5.6)):
        y = g['Y'] - 1.5; line([(x, y, 16), (x, y, 13), (x, y, 11.2)], .03, '#5A6B80'); lathe([(.1, .5), (.2, .46), (.62, .05), (.66, 0), (.6, .02), (.1, .4)], M('#FFC928', .35, coat=.5), loc=(x, y, 10.75)); ball((x, y, 10.75), .24, M('#FFF3C9', .4, emit=2.5), seg=20)
def clock_(x, z, Y): cyl((x, Y - .15, z), .8, .22, wood('#1B2F52', .4, .5), (90, 0, 0), .06); cyl((x, Y - .27, z), .68, .04, M('#FFFFFF', .4), (90, 0, 0), .01); [box((x + math.sin(a) * .54, Y - .3, z + math.cos(a) * .54), (.05, .02, .13), '#1B2F52', (0, math.degrees(a), 0), .003) for a in np.linspace(0, 2 * pi, 12, endpoint=False)]; line([(x, Y - .32, z), (x + .1, Y - .32, z + .18), (x + .2, Y - .32, z + .36)], .035, '#1B2F52'); line([(x, Y - .32, z), (x - .15, Y - .32, z + .18), (x - .3, Y - .32, z + .4)], .025, '#E3261F')
def hall(g):
    tiles(g); carpet(g); wall(g); belt(g); lamps(g); Y = g['Y']
    if g['x1'] > 10: kiosk(-12.2, 9.4, 16); palm(-9.75, 11.2, .8, '#34AEB2'); palm(9.9, 11.0, .85); seats(12.3, 8.2, -18); palm(-11.4, 1.2, 1.15, '#FF7F6E'); palm(11.6, 1.0, 1.1, '#34AEB2'); palm(-14.5, 5.6, 1, '#34AEB2'); clock_(0, 12.6, Y)
    else: palm(-6.6, 16.6, 1.0, '#34AEB2'); palm(6.6, 16.6, 1.0); seats(7.2, 9.4, -90, n=3); seats(-7.2, 9.4, 90, '#34AEB2'); palm(-6.7, 3.0, 1.15); palm(6.8, 2.6, 1.15, '#34AEB2'); clock_(0, 12.7, Y)
def hall_light():
    """Salon açık renkli ve büyük: parçalardan daha kısık ışık, yanmış beyaz olmasın."""
    sky((.30, .52, .90), (.86, .88, .90), .62); sun((math.radians(44), math.radians(-16), math.radians(-26)), 2.35, .12, (1, .92, .78)); kit.area((-3, -9, 9), (0, 3, 1), 200, 7, (1, .93, .85))
def size(g): return g['x1'] - g['x0'], (g['Y'] - g['bottom']) * SE + g['top'] * CE
def outside(k, n):
    """Pencerelerin ardı: alçak kameradan pist, kule, tepeler, gökyüzü (30 x 12 birim; ufuk ortada)."""
    s = frame(30, 13, k, n); s.render.film_transparent = False
    box((0, 6, -.3), (90, 40, .5), noise_mix(mat('grass', lin('#7CC257'), .95), lin('#6DB24B'), lin('#93D06A'), .5, 4), b=0); box((0, -5.2, -.03), (90, 5.2, .1), M('#8C95A5', .85), b=0); box((0, -8.8, -.02), (90, 2.4, .1), M('#C9CFD6', .85), b=0)
    for i in range(-14, 15): box((i * 2.2, -5.2, .03), (1.1, .16, .02), M('#FFFFFF', .7), b=0)
    for y in (-7.6, -2.8): [ball((i * 1.6, y, .1), .09, M('#FFC928', .4, emit=.6), seg=10) for i in range(-20, 21)]
    tw = wood('#FFFFFF', .5, .3, .03)
    with G(8.6, 3, 0): lathe([(0, 0), (1.0, 0), (.62, .5), (.5, 4.6), (1.1, 5.2), (0, 5.2)], tw); lathe([(1.0, 5.2), (1.5, 6.3), (0, 6.3)], M('#5BC0EB', .1, coat=1), seg=12, sm=False); lathe([(1.66, 6.3), (1.6, 6.55), (.5, 6.9), (0, 6.95)], wood('#E3432F', .4, .4)); line([(0, 0, 6.9), (0, 0, 7.4), (0, 0, 8.0)], .05, '#8D97A3'); torus((0, 0, 2.3), .58, .1, M('#E3432F', .5))
    for x, c in ((-12, '#FF9F43'), (-7.8, '#34AEB2')):
        with G(x, 5, 0): lathe([(0, 1.9), (.7, 1.75), (1.5, 1.0), (1.8, 0)], M(c, .5), seg=40); box((0, -1.7, .55), (1.7, .3, 1.1), M('#3A4A66', .7), b=.02)
    r = random.Random(6)
    for i in range(16): ball((-22 + i * 3 + r.uniform(-.8, .8), 13 + r.uniform(-1, 3), -.6), r.uniform(2, 3.4), M(r.choice(['#57AE4E', '#6DBE5B', '#4A9E57']), .95), (1.5, 1, .8), seg=32)
    for i in range(12): toytree(-20 + i * 3.4 + r.uniform(-.7, .7), 7.6 + r.uniform(0, 1.5), 0, r.uniform(.5, .8), r.choice(['#3E9E5A', '#2E8A66', '#57AE4E']), i % 3)
    light(); w = s.world.node_tree; [setattr(e, 'color', (*c, 1)) for e, c in zip([x for x in w.nodes if x.type == 'VALTORGB'][0].color_ramp.elements, (lin('#DDF4FF'), lin('#4FB4F0')))]
    c = cam(0, 0, 4.4, 30, 7); return s
def run(job, out, k, n, only, todo):
    if job == 'out':
        if todo(f'{out}/out.png'): shot(outside(k, n), f'{out}/out.png')
        return
    g = H[job[-1]]; w, h = size(g); N = int(os.environ.get('TILES', 1)); s = None
    for i in range(N):
        f = f'{out}/{job}.{i}.png' if N > 1 else f'{out}/{job}.png'
        if not todo(f): continue
        if s is None:
            s = frame(w, h, k, n); s.render.film_transparent = True; hall(g); hall_light()
            cy = h / 2; cam((g['x0'] + g['x1']) / 2, g['bottom'], 0, w); c = s.camera; e = math.radians(EL); c.location = c.location + Vector((0, math.sin(e), math.cos(e))) * cy
        r = s.render
        if N > 1: r.use_border = r.use_crop_to_border = True; r.border_min_x, r.border_max_x = 0, 1; r.border_max_y, r.border_min_y = 1 - i / N, 1 - (i + 1) / N
        shot(s, f)
