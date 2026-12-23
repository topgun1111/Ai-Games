"""Word Wheel: tiyatro sahnesi (yatay, dikey) ve dört takımın çocukları.
  python stage.py CIKTI [fast] [only=land,port,red,blue,green,yellow]   (bpy 5.x; ortak takım: ../words/wk.py)"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'words'))
from wk import *
from wk import _m
import kit
OUT, FAST = sys.argv[1], 'fast' in sys.argv
ONLY = [a[5:].split(',') for a in sys.argv if a.startswith('only=')]; ONLY = ONLY[0] if ONLY else None
os.makedirs(OUT, exist_ok=True)

def velvet(c):
    m = mat('velvet', lin(c), .85, sheen=.9); return m
def sheet(fx, fy, z0, z1, m, U=260, V=40):
    """fx(u,v), fy(u,v): kumaş yüzeyi; u yatay, v dikey (0 alt, 1 üst)."""
    A = np.array([[(fx(u, v), fy(u, v), z0 + (z1 - z0) * v) for v in np.linspace(0, 1, V)] for u in np.linspace(0, 1, U)]); return kit.grid('k', A, m)

def theatre(w, h):
    """w x h birimlik sahne ağzı; merkez x=0, zemin z=0."""
    red, teal, gold = velvet('#B3162B'), velvet('#0E6C78'), M('#E9B44C', .22, .85)
    n = w * 1.5
    sheet(lambda u, v: (u - .5) * w * 1.5, lambda u, v: 3.2 + .16 * math.sin(u * n * 2.1 + .5 * math.sin(u * 9)) + .05 * math.sin(u * n * 5.3), -.1, h * 1.25, teal, 500, 6)
    side = w * .215
    for s in (-1, 1):  # yanlarda toplanmış perde: bağın hizasında daralır
        tie = .36
        def width(v): return side * (.62 + .55 * min(1, abs(v - tie) / (.62 if v > tie else .36)) ** 1.25)
        def fx(u, v, s=s): return s * (w / 2 + .35 - u * width(v))
        def fy(u, v): return .75 + .17 * math.sin(u * 8.5 * 2 * pi * .82 + 1) * (.75 + .5 * abs(v - tie)) + .05 * math.sin(u * 40 + v * 3)
        sheet(fx, fy, 0, h * 1.02, red, 260, 70)
        zt = h * 1.02 * tie; xw = width(tie)
        line([(s * (w / 2 + .3), .5, zt + .12), (s * (w / 2 + .3 - xw * .55), .38, zt - .02), (s * (w / 2 + .35 - xw * 1.02), .6, zt + .1)], .075, gold); ball((s * (w / 2 + .35 - xw * .98), .5, zt + .02), .13, gold); line([(s * (w / 2 + .35 - xw * .98), .45, zt - .05), (s * (w / 2 + .35 - xw * .98), .45, zt - .5)], [.07, .15], gold)
    k = max(3, round(w / 2.6)); sw = (w + .9) / k   # üst fırfır
    for i in range(k):
        x0 = -(w + .9) / 2 + i * sw
        A = np.array([[(x0 + u * sw, .35 + .1 * math.sin(u * 2 * pi * 3.2 + 1.2) - .12 * math.sin(pi * v), h * 1.03 - (.35 + .62 * math.sin(pi * u) ** .8 * h * .13) * (1 - v)) for v in np.linspace(0, 1, 16)] for u in np.linspace(0, 1, 90)]); kit.grid('v', A, red)
        line([(x0 + u * sw, .22, h * 1.03 - (.35 + .62 * math.sin(pi * u) ** .8 * h * .13)) for u in np.linspace(0, 1, 14)], .05, gold)
    box((0, .3, h * 1.06), (w + 1.4, .7, .34), M('#5A2414', .4), b=.05); box((0, -.02, h * 1.06), (w + 1.4, .08, .12), gold)
    r = random.Random(2)
    for i in range(int((w + 6) / .55)):   # zemin tahtaları öne doğru
        x = -(w + 6) / 2 + (i + .5) * .55; c = r.uniform(.82, 1.12); box((x, 0, -.1), (.54, 9, .2), mat('p', tuple(v * c for v in lin('#A8602F')), .28, coat=.35), b=.012)
    box((0, -4.3, -.22), (w + 6, .5, .5), M('#5A2414', .4)); 
    nb = round(w / .78)
    for i in range(nb): x = (i - (nb - 1) / 2) * w / nb; ball((x, -.12, h * 1.06), .12, M('#FFE2A0', .3, emit=5)); 

def stage(name, W_, H_, w, h, cam, tgt, lens):
    _m.clear(); s = reset(W_ // (4 if FAST else 1), H_ // (4 if FAST else 1), 14 if FAST else 72, transparent=False); s.cycles.max_bounces = 5
    sky((.10, .13, .2), (.05, .04, .05), .7); theatre(w, h)
    area((0, -6, h * 1.25), (0, 2.5, h * .45), 900 * w / 10, 3.5, (1, .9, .74)); area((-w * .55, -5, h * .9), (-w * .3, 1, h * .4), 330 * w / 10, 2, (1, .8, .7)); area((w * .55, -5, h * .9), (w * .3, 1, h * .4), 330 * w / 10, 2, (1, .8, .7))
    area((0, 1.2, h * 1.0), (0, 3.2, h * .5), 330 * w / 10, 2.5, (.7, 1, 1))
    kit.camera(cam, tgt, lens=lens); s.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)

TEAM = dict(red=(boy, dict(hair='spiky', hc='brown', shirt='#E0342F', pants='#2B3A66')), blue=(girl, dict(hair='pony', hc='black', skin='b', shirt='#2563D9', skirt='#173A8C', shoes='#FFFFFF')),
            green=(boy, dict(hair='curly', hc='black', skin='d', shirt='#1F9D55', pants='#5A4632')), yellow=(girl, dict(hair='pigtails', hc='red', shirt='#F6B21B', skirt='#C9571B', shoes='#7D4A28')))
POSE = dict(idle=dict(L=(-.42, -.12, .04), Rr=(.74, -.16, .92), reach=.8, face='smile'), happy=dict(L=(-.74, -.1, 1.22), Rr=(.74, -.1, 1.22), reach=.95, face='laugh', z=.16, feet=((-.3, -.12, .2), (.28, .15, .3))), sad=dict(L=(-.36, -.2, -.02), Rr=(.36, -.2, -.02), face='sad', nod=14, lean=5))
def kids(team):
    who, base = TEAM[team]
    for pose, k in POSE.items():
        start(120 if FAST else 480, 10 if FAST else 40); k = dict(k)
        if who is girl: k.pop('feet', None)
        who(**{**base, **k})
        # Üç poz aynı ölçekte: görünmez sınır kutusu kadrajı sabitler.
        for x, z in ((-1.0, 0), (1.0, 2.5)): ball((x, 0, z), .004, '#FFFFFF')
        shoot(f'{OUT}/{team}-{pose}.png', (1.2, -10, 2.0), False, 1.02)

if __name__ == '__main__':
    jobs = dict(land=lambda: stage('land', 1920, 1080, 12.5, 7, (0, -14.5, 3.7), (0, 0, 3.35), 38), port=lambda: stage('port', 1080, 1920, 6.6, 11.4, (0, -15.5, 5.2), (0, 0, 4.9), 38), **{t: (lambda t=t: kids(t)) for t in TEAM})
    for n, f in jobs.items():
        if not ONLY or n in ONLY: random.seed(1); f(); print('OK', n, flush=True)
