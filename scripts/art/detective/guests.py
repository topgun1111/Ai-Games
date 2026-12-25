"""Little Detective misafirleri: kukla gibi parçalardan (baş, saç, gözler, gövde, kollar...). Her parça ayrı ve aynı kameradan çekilir.
python guests.py CIKTI [px/birim örnek] [parça,parça]
Boyanabilen parçalar iki kez çekilir: boya siyah (0) ve açık gri (1). Işık doğrusal olduğu için pack.py her rengi bu ikisinden gerçek ışıkla hesaplar."""
import sys, os
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'words')); sys.path.insert(0, os.path.join(HERE, '..', 'clock'))
import fast
from wk import *
import wk, kit, time, json
EL = 10                               # kameranın bakış açısı (derece)
FW, FH, FZ = 2.6, 2.7, 1.12           # çerçeve: genişlik, yükseklik, ortanın yüksekliği (birim); ayak (0,0,0)
HZ, SH = 1.37, (.285, .90)            # başın merkezi, omuz (x, z)
TINT = [0]                            # 0 ya da 1: çekilen boya
_t = {}
def T(rough=.6, coat=0, bump=None):
    """Boyanacak malzeme. bump: (tür, ölçek, güç)"""
    k = (rough, coat, bump)
    if k in _t: return _t[k]
    v = .8 * TINT[0]; m = mat('tint', (v, v, v), rough, 0, coat); _t[k] = m
    if bump:
        n, l, p = kit.nodes(m); tc = n.new('ShaderNodeTexCoord'); b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = bump[2]; b.inputs['Distance'].default_value = .02
        if bump[0] == 'knit':
            mp = n.new('ShaderNodeMapping'); l.new(tc.outputs['UV' if len(bump) > 3 else 'Object'], mp.inputs['Vector']); w = n.new('ShaderNodeTexWave'); w.wave_type, w.bands_direction = 'BANDS', 'Z'; w.inputs['Scale'].default_value = bump[1]; w.inputs['Distortion'].default_value = 1.2; w.inputs['Detail Scale'].default_value = 5
            l.new(mp.outputs[0], w.inputs['Vector']); l.new(w.outputs['Fac'], b.inputs['Height'])
        else: t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bump[1]; l.new(tc.outputs['Object'], t.inputs['Vector']); l.new(t.outputs['Fac'], b.inputs['Height'])
        l.new(b.outputs['Normal'], p.inputs['Normal'])
    return m
HAIR_ = lambda: T(.42, .25)
KNIT = lambda s=9: T(.85, 0, ('knit', s, .55))
CLOTH = lambda: T(.75, 0, ('noise', 60, .12))
SX, SY, SZ = 1.04, .95, .96
def hold(*o):
    for x in o: x.is_holdout = True
def skull(r=.5): return ball((0, 0, 0), r, '#888888', (SX, SY, SZ), seg=64)

# ---- saç: tepeden inen kabuk -------------------------------------------
def shell(line, th=.07, drop=None, flare=.0, grooves=17, g=.012, tw=1.2, pole=(0, 0), nu=120, nv=30, m=None, up=1):
    """line(az): saçın bittiği z (baş yarıçapı .5 iken); az=0 yüz. drop(az): başın altına sarkan perdenin sonu."""
    P = np.zeros((nu, nv, 3))
    for i, az in enumerate(np.linspace(-pi, pi, nu, endpoint=False)):
        z1 = max(-.47, min(.47, line(az))); phi = math.acos(z1 / .5); dz = drop(az) if drop else 0; hang = max(0, z1 - dz) if drop and dz < z1 else 0; arc = .5 * phi; tot = arc + hang
        for j, t in enumerate(np.linspace(0, 1, nv)):
            s = t * tot; q = th * max(0, 1 - t ** 9) ** .5 + g * math.sin(grooves * az + tw * 4 * t) * math.sin(pi * min(1, t * 1.08)) ** .7 - .004
            if s <= arc or hang == 0: a = s / .5; r = .5 + q; x, y, z = r * math.sin(a) * math.sin(az), -r * math.sin(a) * math.cos(az), r * math.cos(a)
            else: k = (s - arc) / max(hang, .001); r = (.5 + q) * math.sin(phi) + flare * math.sin(k * 1.7) ; x, y, z = r * math.sin(az), -r * math.cos(az), z1 - (s - arc) + q * .2
            P[i, j] = (x * SX, y * SY, z * SZ * up)
    o = kit.grid('hair', P, m or HAIR_(), close_u=True); o.rotation_euler = R(pole[0], pole[1], 0); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness, s.offset = .03, -1; return o
def lock(pts, r, m=None): return line([(x * SX, y * SY, z * SZ) for x, y, z in pts], r, m or HAIR_(), 8)
def S_(a, b, x): x = max(0, min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x)
def curl(p, r, turn=1):
    """Dışa bakan salyangoz bukle."""
    d = Vector((p[0], p[1] * 1.0, p[2])).normalized(); q = d.to_track_quat('Z', 'Y'); pts = []; n = 15
    for i in range(n): t = i / (n - 1); a = turn * t * 2 * pi * 1.45; rr = r * (1 - .86 * t); pts.append(Vector(p) + q @ Vector((math.cos(a) * rr, math.sin(a) * rr, r * .75 * t)))
    kit.tube(pts, [r * .5] * (n - 2) + [r * .42, r * .3], HAIR_(), 6); ball(p, r * 1.0, HAIR_(), seg=16)
def curls(keep, r=.125, R0=.5, n=120, seed=3):
    rd = random.Random(seed)
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; a = i * pi * (3 - math.sqrt(5)); s = math.sqrt(1 - z * z); x, y = s * math.sin(a), -s * math.cos(a)
        if keep(x, y, z): k = rd.uniform(.9, 1.12); curl((x * R0 * SX, y * R0 * SY, z * R0 * SZ), r * k, rd.choice((-1, 1)))
def tie(p, r=.07, c='#FFF3DA'): ball(p, r, M(c, .5), (1, 1, .8), seg=20)

def h_short():     # yandan ayrılmış kısa saç
    f = lambda a: (.245 + .05 * math.sin(a * 2.2 + .6)) if abs(a) < 1.02 else .245 + (.03 if a > 0 else -.02) - S_(1.02, 1.35, abs(a)) * .27 - S_(1.9, 2.6, abs(a)) * .28
    shell(f, .075, grooves=15, g=.014, pole=(0, 0))
    for k, (x0, x1, z1) in enumerate(((-.22, .06, .27), (-.2, .24, .235), (-.18, .39, .17))): lock([(x0, -.24, .47), (x0 + .5 * (x1 - x0) - .04, -.45, .42), (x1, -.455 + .06 * k, z1 + .03), (x1 + .07, -.42 + .08 * k, z1 - .06)], [.07, .105, .085, .012])
    lock([(-.2, -.26, .47), (-.33, -.38, .33), (-.43, -.25, .16)], [.06, .09, .02])
def h_quiff():     # kısa yanlar, yukarı kalkan tutam
    f = lambda a: .29 if abs(a) < .95 else .29 - S_(.95, 1.35, abs(a)) * .3 - S_(1.9, 2.6, abs(a)) * .28
    shell(f, .05, grooves=22, g=.006)
    for i in range(7):
        x = -.3 + i * .1; k = 1 - abs(i - 3.3) * .1; lock([(x, -.36, .28), (x * 1.02, -.52, .38), (x * 1.05 + .03, -.5, .4 + .17 * k), (x + .08, -.3, .44 + .2 * k), (x + .1, -.05, .49)], [.05, .1, .115, .1, .03])
    lock([(.26, -.4, .42), (.4, -.48, .56), (.47, -.4, .7)], [.08, .06, .008]); lock([(.05, -.44, .5), (.14, -.52, .68), (.24, -.46, .8)], [.09, .065, .008])
def h_curly(): curls(lambda x, y, z: z > .34 or (y > -.45 and z > -.02) or (y > .1 and z > -.5), .115)
def h_curlyshe(): curls(lambda x, y, z: z > .42 or (y > -.52 and z > -.1) or (y > -.22 and z > -.86), .15, .545, 124)
def h_long():
    f = lambda a: .25 - .10 * math.sin(max(-1, min(1, a / 1.0)) * pi / 2 + .5) if abs(a) < 1.0 else .25 - .1 * math.sin((1 if a > 0 else -1) * pi / 2 + .5) - S_(1.0, 1.25, abs(a)) * .35
    shell(f, .075, grooves=19, g=.01, drop=lambda a: -.34 if 1.12 < abs(a) else 9)
    for s in (-1, 1):
        lock([(.12 * s, -.36, .44), (.36 * s, -.38, .28), (.49 * s, -.24, .04), (.52 * s, -.22, -.26), (.5 * s, -.24, -.56), (.43 * s, -.26, -.78)], [.06, .1, .1, .1, .085, .015])
        lock([(.46 * s, -.1, .1), (.57 * s, -.1, -.2), (.57 * s, -.14, -.5), (.52 * s, -.16, -.84)], [.09, .1, .1, .015])
    lock([(-.16, -.38, .42), (.08, -.49, .34), (.3, -.45, .2), (.4, -.36, .08)], [.05, .085, .075, .012]); lock([(-.17, -.38, .42), (-.3, -.44, .3), (-.42, -.34, .12)], [.05, .075, .015])
def h_longback():
    for i in range(13):
        a = -1.25 + 2.5 * i / 12; x, y = math.sin(a) * .5, .3 * math.cos(a) + .02; L = .98 + .05 * math.cos(i * 2.3); lock([(x * .8, y, .2), (x, y + .03, -.1), (x * 1.1, y + .02, -.45), (x * 1.13 + .03 * math.sin(i), y, -.75), (x * 1.02, y, -L)], [.12, .13, .13, .11, .02])
def h_bob():
    f = lambda a: .215 if abs(a) < .98 else .215 - S_(.98, 1.2, abs(a)) * .3
    shell(f, .075, grooves=21, g=.011, drop=lambda a: -.36 if 1.1 < abs(a) else 9, flare=.03)
    for s in (-1, 1): lock([(.3 * s, -.4, .27), (.48 * s, -.27, .08), (.55 * s, -.2, -.14), (.5 * s, -.27, -.33), (.4 * s, -.36, -.37)], [.06, .09, .1, .085, .015])
    for i in range(6): x = -.27 + i * .108; lock([(x * .7, -.34, .45), (x, -.475 + abs(x) * .18, .33), (x * 1.08, -.485 + abs(x) * .3, .17)], [.06, .08, .03])
def h_ponytail():
    f = lambda a: .29 + .03 * math.cos(a * 3) if abs(a) < 1.0 else .26 - S_(1.0, 1.5, abs(a)) * .2 - S_(1.7, 2.6, abs(a)) * .26
    shell(f, .06, grooves=24, g=.009, tw=.4)
    lock([(-.1, -.36, .44), (-.32, -.38, .31), (-.46, -.2, .14), (-.5, .05, .08)], [.05, .085, .07, .02]); lock([(-.08, -.37, .45), (.16, -.45, .37), (.38, -.32, .26), (.5, -.05, .16)], [.05, .09, .08, .03])
    tie((.56, .02, .13), .085); lock([(.55, .02, .13), (.72, -.02, .24), (.86, -.05, .06), (.86, -.08, -.24), (.78, -.1, -.52), (.84, -.11, -.72)], [.05, .13, .165, .15, .1, .012]); lock([(.58, .0, .13), (.7, -.06, .13), (.76, -.12, -.1), (.73, -.14, -.38), (.68, -.14, -.6)], [.04, .09, .11, .08, .01])
def h_plaits():
    f = lambda a: .335 - .13 * min(1, abs(a) / .8) ** .8 if abs(a) < 1.0 else .205 - S_(1.0, 1.35, abs(a)) * .27 - S_(1.7, 2.6, abs(a)) * .2
    shell(f, .06, grooves=22, g=.01, tw=.2)
    for s in (-1, 1):
        lock([(.02 * s, -.33, .46), (.2 * s, -.44, .33), (.4 * s, -.33, .17), (.5 * s, -.16, .0), (.52 * s, -.12, -.14)], [.045, .085, .085, .08, .07])
        for k in range(6):
            z = -.2 - k * .108; x = s * (.53 + .035 * math.sin(k * .5)); w = .092 - k * .006
            for e in (-1, 1): ball((x + e * .045, -.17 - k * .012 - (.02 if (k + (e > 0)) % 2 else 0), z + e * .02), w, HAIR_(), (.82, .8, 1.05), (0, e * 32, 0), 24)
        zt = -.2 - 6 * .108; tie((s * .545, -.24, zt), .062); lock([(s * .545, -.24, zt - .02), (s * .56, -.25, zt - .1), (s * .53, -.25, zt - .2)], [.04, .07, .01])
def beard():
    """Üst dudağı açık bırakan yuvarlak sakal (kaptan sakalı)."""
    nu, nv = 90, 16; P = np.zeros((nu, nv, 3))
    for i, a in enumerate(np.linspace(-1.62, 1.62, nu)):
        k = abs(a) / 1.62; top = -.335 + .5 * S_(.22, .8, k) * .82; wide = 1 - .75 * k ** 3
        for j, t in enumerate(np.linspace(0, 1, nv)):
            z = top - t * (.27 * wide + .02) * (1 + .1 * math.cos(a * 11)); zz = max(-.45, z); rr = math.sqrt(max(.03, .25 - zz * zz)); q = .085 * math.sin(pi * min(1, max(0, t * .94 + .06))) ** .5 * (1 - .4 * k) + .008 * math.sin(a * 22 + t * 4); r = rr * (1 if z > -.4 else 1 - (-.4 - z) * 1.0) + q + .012
            P[i, j] = (r * math.sin(a) * SX, -r * math.cos(a) * SY, z * SZ)
    o = kit.grid('beard', P, HAIR_()); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness, m.offset = .05, -1
    for i in range(9): a = -1.0 + i * .25; lock([(.36 * math.sin(a), -.36 * math.cos(a) - .06, -.38), (.33 * math.sin(a), -.36 * math.cos(a) - .09, -.47), (.27 * math.sin(a), -.3 * math.cos(a) - .06, -.585 + .06 * abs(a))], [.06, .075, .01])
def moustache():
    for s in (-1, 1): lock([(0, -.515, -.135), (.07 * s, -.53, -.155), (.16 * s, -.5, -.165), (.25 * s, -.44, -.135), (.285 * s, -.41, -.085)], [.04, .06, .055, .035, .008])

# ---- yüz ---------------------------------------------------------------
EX, EZ = .185, .02
def eyes_white():
    for s in (-1, 1):
        ball((s * EX, -.425, EZ), .1, M('#FFFFFF', .25, coat=.5), (1.06, .42, 1.25), (0, 0, s * 20)); line([(s * (EX - .1), -.458, EZ + .055), (s * (EX - .045), -.482, EZ + .118), (s * (EX + .03), -.47, EZ + .126), (s * (EX + .105), -.42, EZ + .07)], [.008, .015, .017, .012], '#2A1C18', 8)
def lashes():
    for s in (-1, 1):
        for k in range(3): x, z = s * (EX + .055 + k * .026), EZ + .118 - k * .026; line([(x, -.45 + k * .012, z), (x + s * .03, -.46 + k * .012, z + .022), (x + s * .062, -.455 + k * .012, z + .055 - k * .012)], [.012, .01, .003], '#2A1C18', 6)
def iris(c, dark, light):
    for s in (-1, 1):
        x = s * (EX - .008); ball((x, -.462, EZ - .004), .074, M(dark, .3, coat=.8), (1, .22, 1.06), (0, 0, s * 14)); ball((x, -.468, EZ - .006), .063, M(c, .3, coat=.8, emit=.25), (1, .24, 1.05), (0, 0, s * 14)); ball((x, -.4725, EZ - .03), .04, M(light, .4, emit=.35), (1, .24, .7), (0, 0, s * 14))
        ball((x, -.476, EZ - .002), .032, M('#130D0B', .2, coat=1), (1, .3, 1.05), (0, 0, s * 14)); ball((x + .024, -.487, EZ + .03), .0165, M('#FFFFFF', .3, emit=1.2), (1, .4, 1)); ball((x - .022, -.485, EZ - .032), .008, M('#FFFFFF', .3, emit=.9), (1, .4, 1))
def shut():
    for s in (-1, 1): line([(s * EX - .085, -.445 if s > 0 else -.41, EZ - .025), (s * EX - .045, -.47 if s > 0 else -.45, EZ + .035), (s * EX, -.468, EZ + .055), (s * EX + .045, -.45 if s > 0 else -.47, EZ + .035), (s * EX + .085, -.41 if s > 0 else -.445, EZ - .025)], [.01, .018, .02, .018, .01], '#2A1C18', 8)
def brows():
    for s in (-1, 1): line([(s * (EX - .075), -.475, EZ + .175), (s * (EX - .01), -.47, EZ + .205), (s * (EX + .09), -.42, EZ + .168)], [.013, .022, .008], HAIR_(), 8)
MZ, MY = -.265, -.415
def m_smile(): line([(-.115, MY + .005, MZ + .055), (-.065, MY - .02, MZ + .012), (0, MY - .028, MZ - .004), (.065, MY - .02, MZ + .012), (.115, MY + .005, MZ + .055)], [.008, .017, .018, .017, .008], '#8E2A26', 8); [ball((s * .118, MY + .006, MZ + .056), .015, '#8E2A26', seg=12) for s in (-1, 1)]
def m_open(w=.12, h=.095, tongue=True, teeth=True):
    n = 24; pts = [(math.cos(a) * w, math.sin(a) * (h if math.sin(a) < 0 else h * .22)) for a in np.linspace(0, 2 * pi, n, endpoint=False)]; prism(pts, .06, '#6E1A1E', loc=(0, MY + .005, MZ + .035), b=.012)
    if teeth: box((0, MY - .028, MZ + .04), (w * 1.35, .02, .03), '#FFFFFF', b=.008)
    if tongue: ball((0, MY - .012, MZ - h * .62 + .035), w * .5, '#E8686C', (1, .4, .6), seg=20)
def m_o(): ball((0, MY, MZ + .02), .055, '#6E1A1E', (.9, .5, 1.15)); torus((0, MY - .02, MZ + .02), .052, .011, '#B4544A', (90, 0, 0))
def cream():
    """Ağzın çevresindeki krema ve kırıntı: pastayı yiyenin yüzünde sonradan görülür."""
    w = M('#FFF9EE', .35, coat=.4)
    for x, z, r in ((-.15, -.205, .042), (-.105, -.175, .035), (.16, -.225, .045), (.12, -.185, .03), (.03, -.36, .035), (.0, -.105, .034)): ball((x, -.5 * math.sqrt(max(.1, 1 - (x / .5) ** 2 - (z / .5) ** 2)) * SY - .008, z), r, w, (1, .6, .85), seg=20)
    rd = random.Random(4)
    for i in range(12): x, z = rd.uniform(-.24, .24), rd.uniform(-.38, -.17); ball((x, -.5 * math.sqrt(1 - (x / .5) ** 2 - (z / .5) ** 2) * SY - .006, z), rd.uniform(.012, .02), M(rd.choice(('#C98A45', '#E3B36A', '#A7662E')), .8), seg=10) if abs(x) > .13 or z < -.33 else None
def glasses():
    f = M('#22304E', .25, coat=.8)
    for s in (-1, 1): torus((s * (EX + .005), -.52, EZ), .145, .018, f, (90, 0, s * 12))
    line([(-.045, -.545, EZ + .03), (0, -.557, EZ + .045), (.045, -.545, EZ + .03)], .016, f)

def temples():
    f = M('#22304E', .25, coat=.8); [line([(s * .325, -.485, EZ + .03), (s * .47, -.28, EZ + .035), (s * .54, -.02, EZ + .02)], .015, f) for s in (-1, 1)]

# ---- şapka, atkı -------------------------------------------------------
def brim(R0, R1, wave, m, z=0, th=.03, up=0):
    P = np.array([[((R0 + (R1 - R0) * t) * math.sin(a), -(R0 + (R1 - R0) * t) * math.cos(a) * .96, z + wave * math.sin(3 * a + .7) * t ** 1.5 + up * t ** 2) for t in np.linspace(0, 1, 14)] for a in np.linspace(0, 2 * pi, 96, endpoint=False)]); o = kit.grid('brim', P, m, close_u=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness, s.offset = th, 0; b = o.modifiers.new('b', 'BEVEL'); b.width, b.segments, b.limit_method = .012, 3, 'ANGLE'
def hat_he():
    with G(0, .05, .33, 0, 1, rx=-13): m = T(.7, 0, ('noise', 40, .1)); brim(.4, .7, .0, m, up=.035, th=.04); lathe([(.53, -.02), (.545, .06), (.52, .2), (.45, .33), (.33, .385), (.2, .36), (0, .345)], m); lathe([(.545, .0), (.557, .02), (.553, .1), (.538, .115)], M('#FFF3DA', .6))
def hat_she():
    with G(0, .05, .33, 0, 1, rx=-14): m = T(.75, 0, ('knit', 7, .25)); brim(.42, .86, .035, m, up=-.03, th=.035); lathe([(.54, -.02), (.55, .08), (.51, .24), (.38, .35), (.2, .395), (0, .405)], m); lathe([(.55, .0), (.563, .02), (.557, .1), (.542, .115)], M('#FFF3DA', .6)); ball((-.33, -.44, .06), .06, M('#FFF3DA', .6)); [ball((-.33 + e * .1, -.42 + e * .03, .06), .1, M('#FFF3DA', .6), (1, .4, .7), (0, e * -20, -36)) for e in (-1, 1)]
def scarf():
    m = KNIT(6); torus((0, -.02, .86), .29, .105, m); [ball((.12, -.37, .8), .1, m, (1.1, .8, 1))]
    with G(.13, -.4, .82, 0, 1, rx=-3, ry=-9):
        A = np.array([[(math.cos(b) * .115 * (1 + .1 * t), math.sin(b) * .045, -.46 * t) for t in np.linspace(0, 1, 14)] for b in np.linspace(0, 2 * pi, 40, endpoint=False)]); o = kit.grid('tail', A, m, close_u=True); o.modifiers.new('s', 'SOLIDIFY').thickness = .02
        for k in range(5): line([(-.095 + k * .048, 0, -.44), (-.1 + k * .05, 0, -.5), (-.1 + k * .05 + .004, 0, -.545)], [.022, .02, .014], m)

# ---- gövde -------------------------------------------------------------
def torso(w, m, bulge=0, z0=.4): return lathe([(0, z0), (w * .82, z0), (w * .95 + bulge, z0 + .04), (w + bulge, z0 + .16), (w * .97 + bulge * .6, z0 + .33), (w * .84, z0 + .47), (w * .56, z0 + .555), (0, z0 + .6)], m, seg=64)
def flat(o, y=.8): o.scale = (1, y, 1); return o
def tee(w):
    flat(torso(w, CLOTH())); o = torus((0, -.0, .93), .175, .028, M('#FFF6E4', .7)); o.scale = (1, .9, 1); o = torus((0, 0, .435), w * .93, .02, CLOTH()); o.scale = (1, .82, 1)
def jumper(w):
    flat(torso(w, KNIT(8), .025), .84); r = KNIT(26)
    o = lathe([(w * .9, .37), (w * 1.0, .375), (w * 1.03, .42), (w * 1.0, .47), (w * .9, .48)], r); o.scale = (1, .84, 1); o = torus((0, 0, .925), .2, .07, KNIT(12)); o.scale = (1, .92, 1)
ARM = [(SH[0], 0, SH[1] - .03), (SH[0] + .1, -.01, SH[1] - .2), (SH[0] + .15, -.04, SH[1] - .4), (SH[0] + .16, -.07, SH[1] - .5)]
def arm(): m = T(.55); line(ARM, [.085, .078, .068, .06], m, 8); ball(ARM[-1], .092, m, (.95, 1, 1.05)); ball((ARM[-1][0] - .06, ARM[-1][1] - .06, ARM[-1][2] + .03), .035, m)
def cut(k): return [tuple(a + (b - a) * k for a, b in zip(ARM[0], p)) for p in ARM[1:]] if k < 1 else ARM[1:]
def sleeve_t(): m = CLOTH(); a = Vector(ARM[0]); b = Vector(ARM[1]); ball(a, .115, m); line([a, (a + b) / 2, b], [.115, .118, .122], m, 8); e = (b - a).normalized(); o = torus(b, .105, .018, m); o.rotation_euler = e.to_track_quat('Z', 'Y').to_euler()
def sleeve_j():
    m = KNIT(9); a = [Vector(p) for p in ARM]; e = a[2] + (a[3] - a[2]) * .35; ball(a[0], .12, m); line([a[0], a[1], a[2], e], [.12, .118, .112, .108], m, 8); o = torus(e, .078, .034, KNIT(20)); o.rotation_euler = (a[3] - a[2]).to_track_quat('Z', 'Y').to_euler()
SHOE = '#6B3F2A'
def shoe(s, c=SHOE): ball((s * .145, -.07, .075), .11, M(c, .4, coat=.4), (.95, 1.45, .68)); box((s * .145, -.07, .022), (.2, .3, .035), M('#F4E6CC', .6), b=.016)
def trousers():
    m = CLOTH(); lathe([(0, .52), (.27, .52), (.285, .42), (.27, .34), (.1, .3), (0, .3)], m).scale = (1, .82, 1)
    for s in (-1, 1): line([(s * .14, 0, .4), (s * .145, 0, .27), (s * .145, -.005, .13)], [.13, .125, .12], m, 8); torus((s * .145, -.005, .13), .1, .025, m); shoe(s)
def legs():
    for s in (-1, 1): line([(s * .13, 0, .4), (s * .135, 0, .27), (s * .14, 0, .12)], [.075, .07, .062], T(.55), 8); lathe([(.062, .1), (.074, .1), (.076, .2), (.07, .215), (.06, .2)], M('#FFF6E4', .7), loc=(s * .14, 0, 0)); shoe(s, '#A33B4B')
def skirt():
    n = 9; P = np.array([[((r + .018 * t * math.cos(a * n)) * math.sin(a), -(r + .018 * t * math.cos(a * n)) * math.cos(a) * .86, z) for t, r, z in [(k / 11, .235 + .155 * (k / 11) ** 1.2, .54 - .3 * k / 11) for k in range(12)]] for a in np.linspace(0, 2 * pi, 108, endpoint=False)]); o = kit.grid('skirt', P, CLOTH(), close_u=True); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness, s.offset = .02, -1

# ---- dedektif ----------------------------------------------------------
def checks(c1, c2, s=5):
    m = mat('chk', lin(c1), .8); n, l, p = kit.nodes(m); tc = n.new('ShaderNodeTexCoord'); col = None
    for ax in ('X', 'Z'):
        w = n.new('ShaderNodeTexWave'); w.bands_direction = ax; w.wave_profile = 'TRI'; w.inputs['Scale'].default_value = s / 6.28 * 2; r = n.new('ShaderNodeValToRGB'); r.color_ramp.interpolation = 'CONSTANT'; e = r.color_ramp.elements; e[0].color, e[1].color = (0, 0, 0, 1), (.55, .55, .55, 1); e[1].position = .62; l.new(tc.outputs['Object'], w.inputs['Vector']); l.new(w.outputs['Color'], r.inputs[0])
        mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.inputs['B'].default_value = (*lin(c2), 1) if False else (*lin(c2), 1)
        cs = [i for i in mx.inputs if i.type == 'RGBA']; fs = [i for i in mx.inputs if i.type == 'VALUE'][0]; cs[0].default_value = (*lin(c1), 1); cs[1].default_value = (*lin(c2), 1); l.new(r.outputs[0], fs)
        if col: l.new(col, cs[0])
        col = [o for o in mx.outputs if o.type == 'RGBA'][0]
    l.new(col, p.inputs['Base Color']); return m
def dhat():
    """Başa çok büyük gelen, yumuşak ekose şapka: düğmeli, tüylü. Özgün."""
    m = checks('#2E8C86', '#F0C24B', 7)
    with G(0, .04, .3, 0, 1, rx=-10):
        P = np.array([[((.5 + .2 * math.sin(pi * min(1, t * 1.02)) ** .8 * (1 + .05 * math.sin(5 * a))) * (1 - t ** 5) * math.sin(a) + .10 * t * t, -(.5 + .2 * math.sin(pi * min(1, t * 1.02)) ** .8 * (1 + .05 * math.sin(5 * a))) * (1 - t ** 5) * math.cos(a), -.03 + .6 * t - .08 * t ** 6) for t in np.linspace(0, 1, 26)] for a in np.linspace(0, 2 * pi, 100, endpoint=False)]); kit.grid('hat', P, m, close_u=True)
        brim(.48, .84, .03, m, up=-.03, th=.045); lathe([(.55, -.02), (.575, .0), (.585, .07), (.57, .13), (.55, .14)], M('#6B2F6E', .6)); ball((.1, 0, .53), .075, M('#6B2F6E', .5))
        line([(-.5, -.3, .06), (-.62, -.3, .3), (-.78, -.25, .55), (-.98, -.2, .7)], [.02, .07, .065, .005], M('#F0654F', .7), 8)
def dcoat():
    m = M('#D9993A', .8); flat(torso(.34, m, .02, .3), .86); lathe([(.33, .2), (.4, .18), (.41, .22), (.36, .5), (.3, .55)], m).scale = (1, .86, 1)
    lathe([(.16, .985), (.24, .96), (.4, .8), (.435, .7), (.42, .69), (.3, .8)], M('#C98427', .8)).scale = (1, .85, 1)
    for z in (.62, .46, .31): ball((.0, -.345 - (.62 - z) * .1, z), .035, M('#6B2F6E', .4, coat=.6), seg=20)
    for s in (-1, 1): prism([(0, 0), (s * .19, .035), (s * .17, -.12), (s * .05, -.14)], .04, M('#E8B257', .8), loc=(0, -.29, .93), b=.012)
def dsleeve():
    m = M('#D9993A', .8); a = [Vector(p) for p in ARM]; ball(a[0], .12, m); line([a[0], a[1], a[2], a[2] + (a[3] - a[2]) * .5], [.12, .125, .125, .128], m, 8); o = torus(a[2] + (a[3] - a[2]) * .5, .1, .035, M('#C98427', .8)); o.rotation_euler = (a[3] - a[2]).to_track_quat('Z', 'Y').to_euler()
def h_kid():
    f = lambda a: .2 if abs(a) < 1.0 else .2 - S_(1.0, 1.3, abs(a)) * .3 - S_(1.9, 2.6, abs(a)) * .1
    shell(f, .07, grooves=13, g=.02)
    for i in range(6): x = -.3 + i * .12; lock([(x * .7, -.34, .42), (x, -.48 + abs(x) * .2, .3), (x * 1.05 + .04, -.485 + abs(x) * .3, .15)], [.06, .085, .015])
    for s in (-1, 1): lock([(.42 * s, -.24, .1), (.54 * s, -.2, -.04), (.62 * s, -.2, -.12)], [.09, .08, .01]); lock([(.45 * s, -.1, .0), (.57 * s, -.06, -.16), (.66 * s, -.04, -.2)], [.09, .08, .01])

HEADP = lambda f, h=True: ('head', f, h); BODY = lambda f, h=None: ('body', f, h)
"""ad: (yer, çizen, tutulan (önünü kapatan) şekil, boyanır mı)"""
PARTS = {
    'head': ('head', lambda: (ball((0, 0, 0), .5, T(.5), (SX, SY, SZ), seg=80), [ball((s * .5, .03, -.02), .105, T(.5), (.55, .85, 1.12)) for s in (-1, 1)], [ball((s * .525, -.01, -.02), .06, T(.5), (.4, .7, 1.1)) for s in (-1, 1)], ball((0, -.482, -.085), .052, T(.5), (1.1, .85, .85))), None, 1),
    **{k: ('head', f, 'skull', 1) for k, f in dict(short=h_short, quiff=h_quiff, curly=h_curly, curlyshe=h_curlyshe, long=h_long, bob=h_bob, ponytail=h_ponytail, plaits=h_plaits, beard=beard, moustache=moustache, brows=brows, kid=h_kid).items()},
    'longback': ('head', h_longback, None, 1),
    'hat_he': ('head', hat_he, 'dome', 1), 'hat_she': ('head', hat_she, 'dome', 1), 'dhat': ('head', dhat, 'dome', 0),
    **{k: ('head', f, 'skull', 0) for k, f in dict(white=eyes_white, lashes=lashes, shut=shut, smile=m_smile, open=m_open, laugh=lambda: m_open(.155, .125), oh=m_o, cream=cream, glasses=glasses, temples=temples,
       brown=lambda: iris('#8F4E1E', '#3E1D0A', '#C98238'), blue=lambda: iris('#2F8FF2', '#123F86', '#8FD0FF'), green=lambda: iris('#2FA548', '#0E4A22', '#9BE36B')).items()},
    'tee_he': ('body', lambda: tee(.335), None, 1), 'tee_she': ('body', lambda: tee(.3), None, 1), 'jumper_he': ('body', lambda: jumper(.335), None, 1), 'jumper_she': ('body', lambda: jumper(.3), None, 1),
    'scarf': ('body', scarf, 'torso', 1), 'arm': ('body', arm, None, 1), 'sleeve_t': ('body', sleeve_t, None, 1), 'sleeve_j': ('body', sleeve_j, None, 1), 'trousers': ('body', trousers, None, 1), 'legs': ('body', legs, None, 1), 'skirt': ('body', skirt, None, 1),
    'dcoat': ('body', dcoat, None, 0), 'dsleeve': ('body', dsleeve, None, 0),
}
def lights():
    """Partideki ışığın aynısı: sol önden yumuşak güneş, gökyüzü, arkadan ince kenar ışığı."""
    sky((.80, .90, 1), (.74, .74, .62), .85); sun(R(46, 0, -34), 2.7, .45, (1, .95, .86)); sun(R(-62, 0, 24), 1.3, .5, (1, .93, .82))
def build(part, tint):
    TINT[0] = tint; _t.clear(); where, f, h, _ = PARTS[part]; new = lambda old: [o for o in bpy.data.objects if o not in old and o.type != 'EMPTY']
    with G(0, 0, HZ if where == 'head' else 0):
        if h == 'skull': hold(skull())
        if h == 'dome': hold(skull(.54))
        if h == 'torso': hold(flat(torso(.3, M('#888888')), .8))
        f()
def shoot_(path, part, tint, px, n):
    random.seed(3); wk._m.clear(); s = reset(round(FW * px), round(FH * px), n); s.cycles.max_bounces = 5; s.cycles.adaptive_threshold = .04; s.view_settings.view_transform = 'Raw' ; s.render.use_persistent_data = False; lights(); build(part, tint)
    e = math.radians(EL); t = Vector((0, 0, FZ)); cam = kit.camera(tuple(t + Vector((0, -math.cos(e), math.sin(e))) * 30), tuple(t), ortho=1); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.type = 'ORTHO'; cam.data.ortho_scale = FW; cam.data.clip_end = 100; s.camera = cam
    # Yalnız parçanın olduğu alan çekilir.
    bpy.context.view_layer.update(); hid = [o for o in bpy.data.objects if o.is_holdout]; [setattr(o, 'hide_render', True) for o in hid]; v = wk._verts(); [setattr(o, 'hide_render', False) for o in hid]
    u = v[:, 0] / FW + .5; w = ((v[:, 2] - FZ) * math.cos(e) + v[:, 1] * math.sin(e)) / FH + .5; p = .02; r = s.render; r.use_border, r.use_crop_to_border = True, False; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = max(0, u.min() - p), min(1, u.max() + p), max(0, w.min() - p), min(1, w.max() + p)
    r.image_settings.file_format = 'OPEN_EXR'; r.image_settings.color_depth = '16'; r.image_settings.exr_codec = 'ZIP'; r.filepath = os.path.abspath(path); bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); px = float(sys.argv[2]) if len(sys.argv) > 2 else 400; n = int(sys.argv[3]) if len(sys.argv) > 3 else 40; only = sys.argv[4].split(',') if len(sys.argv) > 4 else None; limit = float(os.environ.get('LIMIT', 1e9)); t0 = time.time()
    for name, p in PARTS.items():
        if only and name not in only: continue
        for t in ((0, 1) if p[3] else (1,)):
            f = f'{out}/{name}.{t}.exr'
            if os.path.exists(f): continue
            if time.time() - t0 > limit: print('ara verildi'); sys.exit(3)
            a = time.time(); shoot_(f, name, t, px, n); print(name, t, round(time.time() - a, 1), flush=True)
    print('bitti', round(time.time() - t0))
