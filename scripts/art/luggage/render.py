"""Bütün çekimler: python render.py CIKTI iş [piksel/birim] [örnek] [ad,ad]. Var olan dosya atlanır; yarıda kalan iş sürer.
iş: bags | marks | folk | props | plane | out (dışarısı) | plate_l | plate_p (salon, yatay ve dikey) | logo"""
from things import *
import time
T0 = time.time(); LIMIT = float(os.environ.get('LIMIT', 420))
def todo(f):
    if time.time() - T0 > LIMIT: print('SURE DOLDU'); sys.exit(3)
    return not os.path.exists(f)
if __name__ == '__main__':
    out, job = sys.argv[1:3]; k = float(sys.argv[3]) if len(sys.argv) > 3 else 40; n = int(sys.argv[4]) if len(sys.argv) > 4 else 12; only = sys.argv[5].split(',') if len(sys.argv) > 5 else None; os.makedirs(out, exist_ok=True)
    if job == 'bags':
        for t in MAKE:
            for p in 'ablo':
                for c in COL:
                    f = f'{out}/{t}.{p}.{c}.png'
                    if only and not all(o in f for o in only) or not todo(f): continue
                    s = frame(BOXW, BOXH, k, n); thing(t, c, p); floor_shadow(); light(); cam(0, 0, BOXZ, BOXW); shot(s, f)
    if job == 'marks':
        for t in ('suitcase', 'backpack', 'bag'):
            for p in ('abl' if t == 'suitcase' else 'ablo'):
                for sh in SHAPE:
                    for c in MARK:
                        f = f'{out}/{t}.{p}.{sh}.{c}.png'
                        if only and not all(o in f for o in only) or not todo(f): continue
                        s = frame(BOXW, BOXH, k, n); marks(t, p, sh, c); light(); cam(0, 0, BOXZ, BOXW); shot(s, f)
    if job in ('folk', 'props', 'plane', 'logo'): import folk; folk.run(job, out, k, n, only, todo)
    if job in ('plate_l', 'plate_p', 'out'): import hall; hall.run(job, out, k, n, only, todo)
    print('bitti', job, round(time.time() - T0))
