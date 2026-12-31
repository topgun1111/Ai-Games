"""Crazy Weather, 2. sınıfın dört yeni eşyası (cap, glasses, umbrella, trousers): bpy 5.x, ölçüler ve ışık kids.py ile aynı.
 python grade2.py draw CIKTI [ölçek örnek]     sonra     python grade2.py pack CIKTI ../../../games/crazy-weather/img
Çıkan iki resim: grade2.webp (üstte duran parçalar) ve grade2-items.webp (askı); yerleri grade2.json içindedir."""
import json, os, sys
from kids import *
import kids
Z = HZ
CAP = dict(can=('#2F78D0', '#1D529A', '#FFD23C'), elif_=('#E8402E', '#A92A22', '#FFF6E4'))
def cap_(k):
    c, d, e = CAP[k]; m = cloth(c, .8, 90, .3, .15); low = lambda a: .42 + .3 * max(0, math.cos(a)) ** .8; top = 1.2; A = np.zeros((160, 40, 3))   # önü kalkık kasket; alın ve kaşlar görünür
    for i in range(160):
        a = i / 160 * 2 * pi
        for j in range(40): t = j / 39; th = t * pi / 2; r = 1.07 * math.sin(th) ** .8; z = low(a) + (top - low(a)) * math.cos(th) ** .75; A[i, j] = (r * math.sin(a), -r * math.cos(a) * .95, Z + z)
    s = skin_grid(A, m).modifiers.new('t', 'SOLIDIFY'); s.thickness, s.offset = .03, 1
    for a in np.arange(6) * pi / 3 + pi / 6: i = int(a / (2 * pi) * 160) % 160; line([tuple(A[i, j] * (1.012, 1.02, 1)) for j in range(1, 40, 3)], .012, cloth(d, .8), 4)
    ball((0, 0, Z + top + .03), .085, cloth(d, .7), (1, 1, .6)); w = 1.16; B_ = np.zeros((70, 16, 3))
    for i, a in enumerate(np.linspace(-w, w, 70)):
        f = max(0, math.cos(a / w * pi / 2)) ** .7
        for j in range(16): t = j / 15; B_[i, j] = (1.08 * math.sin(a) * (1 + .05 * t * f), -1.02 * math.cos(a) - .62 * f * t, Z + low(a) + .03 - .27 * f * t - .05 * f * t * t)
    b = skin_grid(B_, cloth(d, .75, 90, .3, .05), False).modifiers.new('t', 'SOLIDIFY'); b.thickness, b.offset = .06, 0
    line([tuple(B_[i, 15]) for i in range(2, 68, 3)], .035, cloth(d, .7), 6); star_cap(e)
def star_cap(c):
    o = prism([(math.sin(i * pi / 5) * .19 * (.52 if i % 2 else 1), math.cos(i * pi / 5) * .19 * (.52 if i % 2 else 1)) for i in range(10)], .07, cloth(c, .7), loc=(0, -.985, Z + .955), b=.02); o.rotation_euler = (math.radians(-28), 0, 0)
def specs(k):
    f = vinyl('#2458B8', .22, .8)
    for q in (-1, 1):
        P = [(q * .4 + math.cos(a) * .345, -1.02, Z + .0 + math.sin(a) * .335) for a in np.linspace(0, 2 * pi, 49)]; line(P, .05, f, 10)
        line([(q * .74, -.98, Z + .06), (q * 1.0, -.6, Z + .07), (q * 1.06, 0, Z + .02)], .045, f)
    line([(-.07, -1.04, Z + .07), (0, -1.07, Z + .1), (.07, -1.04, Z + .07)], .045, f)
UMB = dict(can=('#FFCF2E', '#FFBC12', '#D8342E'), elif_=('#52B6F2', '#2F93DB', '#E4527C'))
def umbrella(k, put, R=1.45, H=.78, L=2.75):
    """Açık şemsiye; put: kendi ölçüsündeki noktayı (tepe 0, sap aşağı) yerine koyar."""
    c, d, e = UMB[k]; P = lambda *p: tuple(put(Vector(p)))
    for i in range(8):
        a0 = (i + .5) * pi / 4; A = np.zeros((18, 26, 3))
        for u in range(18):
            v = u / 17; a = a0 + v * pi / 4; dip = math.sin(v * pi)
            for j in range(26): t = j / 25; r = R * t * (1 - .07 * dip * t ** 3); A[u, j] = P(r * math.sin(a), -r * math.cos(a), -H * t ** 2.1 + .1 * dip * t ** 4)
        s = skin_grid(A, nylon((c, d)[i % 2]), False).modifiers.new('t', 'SOLIDIFY'); s.thickness, s.offset = .025, 0
        ball(P(R * math.sin(a0), -R * math.cos(a0), -H), .045, M('#F4F1EA', .3, .3), seg=16); line([P(R * t * 1.004 * math.sin(a0), -R * t * 1.004 * math.cos(a0), -H * t ** 2.1 + .012) for t in np.linspace(.03, 1, 12)], .014, cloth(d, .6), 4)
    line([P(0, 0, -.05), P(0, 0, -L)], .04, M('#DDE3EA', .2, .8), 8); line([P(0, 0, 0), P(0, 0, .17)], .035, M('#DDE3EA', .2, .8), 8)
    line([P(0, 0, -L + .42), P(0, 0, -L), P(.06, 0, -L - .13), P(.19, 0, -L - .17), P(.3, 0, -L - .1), P(.32, 0, -L + .02)], .075, vinyl(e, .3, .6), 12)
def held(k):
    """Elde: kol yukarı kalkıktır (stage.ts içinde HOLD derece), el kulağın yanında; sap başın arkasından geçer."""
    r = Matrix.Rotation(math.radians(-16), 4, 'Y') @ Matrix.Rotation(math.radians(9), 4, 'X'); apex = Vector((.46, .4, 5.14)); umbrella(k, lambda p: apex + r @ p, R=1.55, L=2.55)
def hung(k):
    r = Matrix.Rotation(math.radians(14), 4, 'X'); s = .84; umbrella(k, lambda p: Vector((0, 0, 1.98)) + r @ p * s, L=2.25); line([(0, .1, 2.0), (0, .1, 2.32), (.13, .1, 2.46), (.04, .1, 2.6), (-.1, .1, 2.53)], .028, brass(), 8)
NEW = []
def add(n, v): S[n] = v; NEW.append(n)
for k in ('can', 'elif_'):
    n = k.strip('_'); lay('cap_' + n, lambda k=k: cap_(k), B, (head, k)); NEW.append('cap_' + n); add('umbrella_' + n, (lambda k=k: held(k), 240, -1.5, 2.4, 1.7, 5.45))
    add('item-cap_' + n, (lambda k=k: (cap_(k), pegs((-.42, .42), Z + 1.0)), 190, -1.35, 1.35, 3.3, 5.7)); add('item-umbrella_' + n, (lambda k=k: hung(k), 190, -1.35, 1.35, -.45, 2.7))
lay('glasses', lambda: specs(0), B, (head, 'can')); NEW.append('glasses'); add('item-glasses', (lambda: (specs(0), pegs((-.5, .5), Z + .3)), 190, -1.35, 1.35, 2.7, 4.6)); add('item-trousers', (lambda: (trousers(0), pegs((-.42, .42), 1.34)), 190, -1.35, 1.35, 0, 2.35))
if __name__ == '__main__':
    job, src = sys.argv[1], os.path.abspath(sys.argv[2])
    if job == 'draw':
        k, n = (float(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 4 else (1, 48); only = sys.argv[5].split(',') if len(sys.argv) > 5 else NEW; os.makedirs(src, exist_ok=True)
        for x in NEW:
            if any(x.startswith(o) for o in only): t = time.time(); shoot(src, x, k, n); print(x, round(time.time() - t, 1), flush=True)
    else:
        from PIL import Image; from scipy.ndimage import distance_transform_edt
        out = sys.argv[3]; q = dict(quality=90, method=6, exact=True, alpha_quality=95)
        def bleed(im): a = np.asarray(im).copy(); e = a[..., 3] < 5; i = distance_transform_edt(e, return_distances=False, return_indices=True); a[..., :3] = a[i[0], i[1], :3]; a[a[..., 3] < 3, 3] = 0; return Image.fromarray(a)
        M_, P_, x, h = {}, [], 0, 0
        for n in [n for n in NEW if not n.startswith('item-')]:
            _, u, x0, x1, z0, z1 = S[n]; im = Image.open(f'{src}/{n}.png').convert('RGBA'); b = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); im = bleed(im.crop(b)); M_[n] = [x, 0, im.width, im.height, u, round(-x0 * u - b[0], 1), round(z1 * u - b[1], 1)]; P_.append((im, x)); x += im.width + 4; h = max(h, im.height)
        I = Image.new('RGBA', (x, h)); [I.paste(im, (a, 0)) for im, a in P_]; I.save(f'{out}/grade2.webp', **q); L = [n for n in NEW if n.startswith('item-')]; C, NC = 400, 3; I = Image.new('RGBA', (C * NC, C * -(-len(L) // NC))); items = {}
        for i, n in enumerate(L): im = Image.open(f'{src}/{n}.png').convert('RGBA'); im = im.crop(im.getbbox()); k = min((C - 8) / im.width, (C - 4) / im.height, 1.05); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); I.paste(im, (i % NC * C + (C - im.width) // 2, i // NC * C + 2)); items[n[5:]] = i
        bleed(I).save(f'{out}/grade2-items.webp', **{**q, 'quality': 86}); json.dump(dict(sheet=M_, items=items, cols=NC, rows=-(-len(L) // NC)), open(f'{out}/grade2.json', 'w'), separators=(',', ':')); print({f: os.path.getsize(f'{out}/{f}') // 1000 for f in os.listdir(out) if 'grade2' in f})
