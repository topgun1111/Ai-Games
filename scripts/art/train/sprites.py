"""Saydam parçalar. python sprites.py CIKTI [ölçek örnek] [ad,ad]     ad: (çizim, X0, X1, Y0, Y1, ppu, gölge)"""
from cast import *
EW = ((-1.62, .34), (-.62, .55), (.62, .55), (1.5, .34))
def at(f, x=0, y=0, z=0, s=1):
    def g():
        with G(x, y, z, 0, s): f()
    return g
SPR = {
    'engine': (engine, -3.0, 2.75, -.62, 4.05, 150, True),
    **{'driver_' + p: ((lambda p=p: driver(**POSES[p])), -.35, 2.45, 1.05, 3.55, 150, False) for p in POSES},
    'wheel_b': (lambda: wheel(.55, '#D8413A', 10), -.62, .62, -.6, .6, 150, False), 'wheel_s': (lambda: wheel(.38, '#D8413A', 8), -.44, .44, -.42, .42, 150, False),
    **{'wagon_' + k: ((lambda c=c: wagon(c)), -.35, WL + .75, -.62, 2.3, 120, True) for k, c in LIVERY.items()},
    'hook': (hook, -.3, .3, -.2, .2, 120, False),
    'van_b': (lambda: van(False), -.45, VW + .75, -.62, 3.35, 120, True), 'van_f': (lambda: van(True), -.45, VW + .4, -.1, 3.65, 120, False),
    **{'toy_' + k: (f, -.8, .95, -.32, 1.95, 150, True) for k, f in TOYS.items()},
    'track': (track, 0, 4, -.62, .62, 100, False), 'buffer': (buffer_, -.6, .6, -.35, 1.15, 100, True),
    'cloud_a': (lambda: cloud_(0), -2.1, 2.1, -1.0, 1.3, 90, False), 'cloud_b': (lambda: cloud_(1), -1.7, 1.7, -.75, .95, 90, False), 'puff': (puff, -.8, .8, -.7, .7, 120, False),
    'balloon_a': (lambda: balloon(0, 0, 0, ('#E0433F', '#FFF3DA', '#F6BE2C', '#FFF3DA'), 1), -1.6, 1.6, -1.6, 3.0, 90, False), 'balloon_b': (lambda: balloon(0, 0, 0, ('#2F8FB8', '#FFF3DA', '#EE7FA6'), 1), -1.6, 1.6, -1.6, 3.0, 90, False),
    'tunnel_b': (lambda: tunnel(False), -6.6, 6.6, -1.2, 5.4, 84, False), 'tunnel_f': (lambda: tunnel(True), -6.6, 7.4, -2.2, 7.9, 84, True), 'bridge_b': (lambda: bridge(False), -7.2, 7.2, -6.0, 4.6, 84, False), 'bridge_f': (lambda: bridge(True), -6.3, 6.6, -1.1, 3.6, 84, False),
    'logo': (logo, -5.0, 5.3, -2.65, 2.75, 130, False)}
if __name__ == '__main__':
    out = sys.argv[1]; k = float(sys.argv[2]) if len(sys.argv) > 2 else 1; n = int(sys.argv[3]) if len(sys.argv) > 3 else 40; only = sys.argv[4].split(',') if len(sys.argv) > 4 else None; os.makedirs(out, exist_ok=True)
    for name, (f, x0, x1, y0, y1, ppu, sh) in SPR.items():
        p = f'{out}/{name}.png'
        if os.path.exists(p) or only and not any(name.startswith(o) for o in only): continue
        t = time.time(); begin(n); f(); shadow() if sh else None; daylight(); snap(p, x0, x1, y0, y1, ppu * k, 1.25); print('OK', name, round(time.time() - t), flush=True)
    json.dump({n: list(v[1:6]) for n, v in SPR.items()}, open(out + '/sprites.json', 'w'))
