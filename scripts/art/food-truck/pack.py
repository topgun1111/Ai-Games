"""food.py'nin çıktısını tek dosyaya koyar: python pack.py MODELLER ../../../games/food-truck/art
models.bin: uint32 başlık boyu, JSON başlık {ad:{tür:{v:[yer,sayı],i:[yer,sayı]}}}, veri. Köşe 16 bayt: konum 3xint16 (/SCALE), 2 boş; normal 3xint8, gölgelik uint8; renk 3xuint8, 1 boş."""
import glob, json, os, sys
import numpy as np
src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True); SCALE = 16000; head = {}; blob = b''; tot = 0
for f in sorted(glob.glob(src + '/*.npz')):
    n = os.path.basename(f)[:-4]; head[n] = {}
    for kind, a in np.load(f).items():
        if n.startswith('heap_'):   # küvetin duvarından taşan köşeler içeri alınır
            z = np.clip(a[:, 2], .03, .27); lx, ly = .285 + (z - .03) * .15, .245 + (z - .03) * .15; low = a[:, 2] < .262; a = a.copy(); a[low, 0] = np.clip(a[low, 0], -lx[low], lx[low]); a[low, 1] = np.clip(a[low, 1], -ly[low], ly[low])
        t = a.reshape(-1, 3, 10); area = np.linalg.norm(np.cross(t[:, 1, :3] - t[:, 0, :3], t[:, 2, :3] - t[:, 0, :3]), axis=1); a = t[area > 1e-9].reshape(-1, 10)
        r = np.zeros(len(a), dtype=[('p', '<i2', 4), ('n', 'i1', 3), ('a', 'u1'), ('c', 'u1', 4)]); r['p'][:, :3] = np.round(np.clip(a[:, :3], -2, 2) * SCALE); m = np.round(a[:, 3:6] * 24) * 5.25; r['n'] = np.clip(m, -127, 127); r['a'] = np.round(np.clip(a[:, 9], 0, 1) * 63) * 4; r['c'][:, :3] = np.round(np.clip(a[:, 6:9], 0, 1) * 127) * 2
        u, inv = np.unique(r.view('V16'), return_inverse=True); assert len(u) < 65536, (n, kind, len(u)); v = u.tobytes(); i = inv.astype('<u2').tobytes(); i += b'\0' * (-len(i) % 4)
        head[n][kind] = {'v': [len(blob), len(u)], 'i': [len(blob) + len(v), len(inv)]}; blob += v + i; tot += len(inv) // 3
h = json.dumps(head, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(out + '/models.bin', 'wb').write(np.uint32(len(h)).tobytes() + h + blob); print(len(head), 'model', tot, 'üçgen', round(len(blob) / 1e6, 2), 'MB')
