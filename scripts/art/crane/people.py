"""Liman ustası, başlık ve ödüller (saydam zemin). BOWLBY: ttf'ye çevrilmiş Bowlby One.
python people.py KLASÖR [boy katsayısı] [örnek] [ad,ad]; sonra python people.py KLASÖR pack ../../../games/crane/art"""
import sys, os
A = sys.argv[1:]; sys.argv = sys.argv[:1]
from toys import *
from wk import _cap
from PIL import Image
OUT = A[0]; os.makedirs(OUT, exist_ok=True)
def helmet():
    y = M('#FFC21A', .28, coat=.7)
    with G(0, .05, .06, 0, 1, rx=-13):   # biraz arkaya yatık: gözler siperin altında kalmaz
        _cap(.6, y, .22, .16, .08, .05); torus((0, -.02, .15), .57, .045, y); box((0, -.5, .16), (.6, .24, .05), y, (4, 0, 0), .02)
        line([(0, -.56, .38), (0, -.36, .585), (0, 0, .67), (0, .36, .585)], [.05, .06, .06, .05], y); box((0, -.6, .34), (.2, .03, .17), M('#FFFFFF', .4), (-18, 0, 0), .02); box((0, -.618, .34), (.1, .02, .1), M('#E3221B', .4), (-18, 0, 0), .01)
def foreman(L=None, Rr=None, face='smile', nod=0, tilt=0, lean=0, radio=False, hand=None):
    v = '#FF6B12'
    person(h=1.16, build=1.16, hair='short', hc='grey', beard='moustache', brow=.03, shirt='#2F4F86', pants='#33496F', shoes='#6B4226', collar='#FFFFFF', L=L, Rr=Rr, reach=.86, face=face, nod=nod, tilt=tilt, lean=lean, sleeve=.62, hat=helmet, hands='#F6C9A0')
    hip = .72 * 1.16 - .03; T_ = .74 * (.75 + .25 * 1.16); m = M(v, .6, coat=.15); w = M('#F4F4E8', .35, coat=.5); b = 1.16
    with G(0, 0, hip, 0, 1, rx=lean):
        lathe([(.36 * b, .02), (.372 * b, .25), (.345 * b, .5 * T_ / .74), (.24 * b, T_ - .06), (.17, T_ + .01), (.15, T_ - .02)], m); torus((0, 0, .2), .372 * b, .035, w); torus((0, 0, .4), .358 * b, .032, w)
        for s in (-1, 1): line([(s * .2, -.335 * b, .42), (s * .2, -.27, .62), (s * .18, -.13, T_ - .0)], .036, w)
        line([(0, -.378 * b, .04), (0, -.375 * b, .3), (0, -.31, .56)], .014, M('#B84A08', .5))
        torus((0, 0, .02), .365 * b, .04, M('#6B4226', .5)); box((0, -.43, .02), (.16, .05, .11), brass(), b=.02)
        if hand:
            s, p = hand
            with G(*p, 0, 1, rx=-8): box((0, 0, .1), (.17, .1, .32), M('#2B3038', .4, coat=.3), b=.03); box((0, -.055, .13), (.11, .02, .1), M('#FFC21A', .4), b=.01); cyl((.05, 0, .36), .016, .24, M('#2B3038', .4))
POSES = {'idle': dict(L=(-.52, -.1, .1), Rr=(.5, -.42, .5), hand=(1, (.5, -.5, .42)), tilt=3), 'talk': dict(L=(-.7, -.38, .72), Rr=(.42, -.6, .8), hand=(1, (.42, -.68, .72)), face='happy', tilt=-4, nod=-3),
         'happy': dict(L=(-.72, -.12, 1.35), Rr=(.72, -.12, 1.35), face='laugh', tilt=4, nod=-5), 'oops': dict(L=(-.5, -.12, 1.12), Rr=(.5, -.3, .2), face='sad', tilt=9, nod=6)}
def beam(w, z):
    n = int(w / .5); box((0, 0, z), (w, .42, .34), M('#2B3038', .4, coat=.5), b=.05)
    for i in range(n): x = -w / 2 + (i + .5) * w / n; prism([(x - .2, z - .165), (x + .04, z - .165), (x + .2, z + .165), (x - .04, z + .165)], .03, M('#FFC21A', .35, coat=.5), loc=(0, -.21, 0), b=.004)
def letters():
    f = bpy.data.fonts.load(os.environ['BOWLBY'])
    for s, z, sz, c in (('CRANE', .4, 1.95, '#FFC21A'), ('MASTER', -1.5, 1.6, '#FFFFFF')): o = text(s, (0, 0, z), sz, M(c, .25, coat=.8), d=.16); o.data.font = f; o.data.bevel_depth = .022; o.data.bevel_resolution = 2; o.data.space_character = 1.09
def rig():
    beam(7.6, -.32)
    for s in (-1, 1): line([(s * 3.5, .1, -.2), (s * 1.75, .1, 1.95), (0, .1, 3.1)], .05, M('#2B3038', .4)); [bar((s * x, .1, -.45), (s * x, .1, -1.2), .05, 'metal') for x in (1.0, 2.9)]
    B((0, .1, 4.0), (.62, .4, .55), 'crane', b=.09); C((0, -.13, 4.0), .2, .06, 'dark', (90, 0, 0), .02); line([(0, .1, 3.7), (0, .1, 3.55), (.2, .1, 3.4), (.2, .1, 3.15), (0, .1, 3.02), (-.2, .1, 3.14), (-.18, .1, 3.28)], [.08, .09, .1, .11, .1, .08, .03], T('metal'), 5); [bar((x, .1, 4.2), (x, .1, 5.6), .035, 'dark') for x in (-.14, .14)]
def coin(c, d):
    m, e = M(c, .22, .95), M(d, .3, .95); cyl((0, 0, 0), .8, .16, m, (90, 0, 0), .04, seg=64); torus((0, -.08, 0), .7, .055, m, (90, 0, 0)); k = dict(r=.075)
    y = -.12; line([(0, y, .28), (0, y, -.42)], .07, e); torus((0, y, .37), .1, .045, e, (90, 0, 0)); line([(-.2, y, .16), (.2, y, .16)], .055, e); line([(-.42, y, -.1), (-.34, y, -.32), (0, y, -.45), (.34, y, -.32), (.42, y, -.1)], [.02, .075, .085, .075, .02], e); [line([(s * .42, y, -.08), (s * .27, y, -.14)], [.06, .03], e, 3) for s in (-1, 1)]
SPR = {**{'man_' + k: (lambda k=k: foreman(**POSES[k]), 460, 2.5, 3.35, 1.52, 24) for k in POSES}, **{'face_' + k: (lambda k=k: foreman(**POSES[k]), 260, 1.62, 1.62, 1.98, 4) for k in POSES}, 'rig': (rig, 1100, 8.4, 7.4, 1.35, 5), 'letters': (letters, 1100, 8.4, 7.4, 1.35, 5), 'gold': (lambda: coin('#F4B52E', '#FFD873'), 160, 1.72, 1.72, 0, 4), 'silver': (lambda: coin('#B9C4CE', '#EEF3F7'), 160, 1.72, 1.72, 0, 4)}
if __name__ == '__main__' and A[1:2] != ['pack']:
    k = float(A[1]) if len(A) > 1 else 1; n = int(A[2]) if len(A) > 2 else 40; only = A[3].split(',') if len(A) > 3 else None
    for nm, (f, px, w, h, cz, tilt) in SPR.items():
        if only and nm not in only or os.path.exists(f'{OUT}/{nm}.png'): continue
        fresh(); s = scene(64, n); s.render.film_transparent = True; W = round(px * k); s.render.resolution_x, s.render.resolution_y = W, round(W * h / w); f(); sky((.45, .62, 1), (.80, .76, .70), .95); a, b = S['sun']
        d = Vector((math.sin(math.radians(a)) * math.cos(math.radians(b)), math.sin(math.radians(a)) * math.sin(math.radians(b)), math.cos(math.radians(a)))); sun(tuple(d.to_track_quat('Z', 'Y').to_euler()), 3.2, .08, (1, .94, .84)); [setattr(m.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'], 'default_value', p) for g in GLOW.values() for m, p in g]
        e = math.radians(tilt); t = Vector((0, 0, cz)); s.camera = kit.camera(tuple(t + Vector((0, -math.cos(e), math.sin(e))) * 40), tuple(t), lens=36 * 40 / w); s.camera.data.sensor_fit = 'HORIZONTAL'; s.render.filepath = f'{OUT}/{nm}.png'; bpy.ops.render.render(write_still=True); print('CEKIM', nm, flush=True)
if __name__ == '__main__' and A[1:2] == ['pack']:
    g = A[2]; im = lambda n, w: (lambda i: i.resize((w, round(i.height * w / i.width)), Image.LANCZOS))(Image.open(f'{OUT}/{n}.png').convert('RGBA'))
    for pre, w in (('man_', 400), ('face_', 220)):
        l = [im(pre + k, w) for k in POSES]; s = Image.new('RGBA', (w * len(l), l[0].height)); [s.paste(i, (j * w, 0)) for j, i in enumerate(l)]; s.save(f'{g}/{pre[:-1]}.webp', quality=88, method=6)
    
    from PIL import ImageFilter; rig_, let = im('rig', 1000), im('letters', 1000); a = let.split()[3].filter(ImageFilter.GaussianBlur(9)).point(lambda v: max(0, min(255, (v - 22) * 12))).filter(ImageFilter.GaussianBlur(.8)); dark = Image.new('RGBA', let.size, '#1C3156'); dark.putalpha(a); deep = Image.new('RGBA', let.size, '#13233F'); deep.putalpha(a)
    lg = rig_.copy(); [lg.alpha_composite(deep, (0, k)) for k in range(9, 0, -1)]; lg.alpha_composite(dark); lg.alpha_composite(let); lg.crop(lg.getbbox()).save(f'{g}/logo.webp', quality=88, method=6); [im(n, 128).save(f'{g}/{n}.webp', quality=88, method=6) for n in ('gold', 'silver')]
