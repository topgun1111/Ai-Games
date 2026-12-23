"""İstiridye: kapalıdan açığa 12 kare, üç renk. Kapağın içi kelimenin yazıldığı yüzdür."""
from kit import *
W, H, FRAMES = 480, 440, 12
A = math.radians(97)
RIBS = 15
R, WIDE = 1.0, 1.2

def valve(sign, outer, inner, name):
    """sign=1 üst kapak, -1 alt kap. Menteşe orijinde, ağız -y yönünde."""
    U, V = 361, 70
    a = np.linspace(-A, A, U)[:, None] * np.ones((1, V))
    t = np.linspace(0, 1, V)[None, :] * np.ones((U, 1))
    k = np.abs(a) / A
    rib = np.cos(a / A * math.pi * RIBS)
    edge = R * (1 - .17 * k ** 2.6) + .028 * rib * np.clip(t, 0, 1) ** 2
    rr = edge * t
    def shape(h, amp, z0):
        dome = np.clip(np.sin(math.pi * np.clip(t, 0, 1) ** .66), 0, 1) ** .7 * (1 - .28 * k ** 2)
        z = h * dome + amp * rib * t ** 1.1 * (1 - .55 * k ** 3)
        ring = .010 * np.sin(t * 46 + 1.5 * np.sin(a * 2)) * t
        return z * 1.0 + ring * (amp > .02) + z0
    # Ağız dalgası iki kapakta aynı yönde olmalı ki kapanınca otursun.
    def pts(h, amp, inset):
        z = shape(h, 0, 0) * sign + amp * rib * t ** 1.2 * (1 - .5 * k ** 3) + (.010 * np.sin(t * 46 + 1.5 * np.sin(a * 2)) * t * (inset == 0)) * sign
        q = edge * (1 - inset)
        # Menteşe tek nokta değil, kısa bir düz çizgidir; kapak açılınca arkada boşluk kalmaz.
        hx, u = .50 * np.sin(a / A * math.pi / 2) , t ** .92
        return np.stack([hx * (1 - u) + np.sin(a) * q * WIDE * u, -np.cos(a) * q * u - .01, z], -1)
    P1, P2 = pts(.50 if sign > 0 else .40, .045, 0), pts(.30, .030, .035)
    P2[..., 2] -= sign * .012
    # Dış yüz ile iç yüz ağızda yuvarlak bir dudakla birleşir.
    lip = []
    for s in np.linspace(0, 1, 7)[1:-1]:
        q = P1[:, -1] * (1 - s) + P2[:, -1] * s
        d = np.stack([np.sin(a[:, 0]), -np.cos(a[:, 0]), 0 * a[:, 0]], -1)
        lip.append(q + d * .035 * math.sin(math.pi * s))
    c0, c1, c2 = [np.array(c) for c in outer]
    band = .5 + .5 * np.sin(t * 17 + .7 * np.sin(a * 5))
    ribm = (.5 + .5 * rib)[..., None]
    col = c0 * (1 - t[..., None]) + c1 * t[..., None]
    col = col * (1 - .33 * band[..., None]) + c2 * .33 * band[..., None]
    col = col * (.55 + .5 * ribm)
    mo = vcol(mat(name + 'o', (1, 1, 1), .34, coat=.55, sss=.12, sss_color=(.5, .2, .15)))
    grid(name + 'o', P1, mo, np.clip(col, 0, 1))
    mi = vcol(mat(name + 'i', (1, 1, 1), .26, coat=.5, film=430, spec=.6))
    i0, i1 = [np.array(c) for c in inner]
    e = np.clip((t - .84) / .16, 0, 1)[..., None] ** 1.6
    grid(name + 'i', P2, mi, i0 * (1 - e) + i1 * e)
    L = np.stack([P1[:, -1]] + lip + [P2[:, -1]], 1)
    grid(name + 'l', L, vcol(mat(name + 'l', (1, 1, 1), .3, coat=.5)), np.ones((U, 7, 1)) * i1)
    objs = [bpy.data.objects[name + x] for x in 'oil']
    piv = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(piv)
    for o in objs:
        o.parent = piv
    return piv

def mantle(c1, c2):
    """Kabın içindeki yumuşak et: dalgalı kenar ve incinin oturduğu yastık."""
    m = mat('mantle', c1, .3, coat=.6, sss=.5, sss_color=(.8, .25, .3))
    noise_mix(m, c1, c2, 7, 3, .4, .62)
    U, V = 420, 26
    a = np.linspace(-A * .97, A * .97, U)[:, None] * np.ones((1, V))
    s = np.linspace(0, 1, V)[None, :] * np.ones((U, 1))
    wav = np.sin(a * 13) * .5 + np.sin(a * 23 + 1) * .25
    r = (.50 + .37 * s) * (1 - .18 * (np.abs(a) / A) ** 2.6)
    z = -.16 + .13 * s ** 1.4 + .085 * wav * s ** 2
    P = np.stack([np.sin(a) * r * WIDE, -np.cos(a) * r - .02, z], -1)
    o = grid('ruffle', P, m)
    so = o.modifiers.new('s', 'SOLIDIFY'); so.thickness, so.offset = .035, 0
    su = o.modifiers.new('u', 'SUBSURF'); su.levels = su.render_levels = 1
    b = ball((0, -.47, -.13), .44, m, (1.5, 1.0, .30))
    h = ball((0, -.10, -.09), .5, m, (1.75, .36, .28))
    return [o, b, h]

COLORS = {
    'coral': (((.88, .20, .10), (.93, .10, .07), (1.0, .50, .26)), ((.20, .03, .34), (.46, .08, .50))),
    'aqua': (((.02, .34, .42), (.0, .22, .42), (.20, .68, .60)), ((.78, .20, .20), (.92, .34, .28))),
    'violet': (((.28, .12, .62), (.17, .07, .52), (.62, .42, .92)), ((.01, .20, .34), (.03, .45, .48))),
}
def ease(x):  # hafifçe taşıp yerine oturur
    return 1 + 1.9 * (x - 1) ** 3 + .9 * (x - 1) ** 2

for name, (outer, flesh) in COLORS.items():
    if ONLY and name not in ONLY: continue
    reset(W, H, 28)
    key_lights()
    up = valve(1, outer, ((.86, .83, .78), tuple(min(1, c * .7 + .22) for c in outer[1])), 'up')
    lo = valve(-1, outer, ((.80, .72, .72), tuple(min(1, c * .7 + .22) for c in outer[1])), 'lo')
    root = bpy.data.objects.new('root', None); bpy.context.collection.objects.link(root)
    for o in [up, lo] + mantle(*flesh): o.parent = root
    root.rotation_euler = (math.radians(-6), 0, 0)
    root.location = (0, .42, .33)
    catcher(0)
    e = math.radians(40)
    t = Vector((0, .27, .52))
    camera(t + Vector((0, -math.cos(e) * 8, math.sin(e) * 8)), t, ortho=2.62)
    for i in (range(FRAMES) if not FAST else (0, 4, 11)):
        x = i / (FRAMES - 1)
        up.rotation_euler = (-math.radians(1 + 113 * max(0, ease(x)) if i else 0), 0, 0)
        render(f'clam-{name}-{i:02d}.png')
