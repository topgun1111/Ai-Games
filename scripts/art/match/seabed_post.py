"""Sahneye su sisi, güneş ışınları ve renk ekler."""
import cv2, numpy as np, sys
src, dst = sys.argv[1], sys.argv[2]
for name in ('land', 'port'):
    c = cv2.imread(f'{src}/{name}-c.png')
    if c is None: continue
    c = c[..., :3].astype('f4') / 255
    z = cv2.imread(f'{src}/{name}-z.png', cv2.IMREAD_UNCHANGED)[..., 0].astype('f4') / 65535 * 80
    h, w = z.shape; z[z < .5] = 80
    y = np.linspace(0, 1, h, dtype='f4')[:, None] * np.ones((1, w), 'f4'); x = np.linspace(0, 1, w, dtype='f4')[None] * np.ones((h, 1), 'f4')
    near = float(np.percentile(z, 50 if name == 'land' else 66))
    f = 1 - np.exp(-np.clip(z - near, 0, None) / (24 if name == 'land' else 34)); f = f[..., None]
    deep, lit = np.array([.46, .25, .02]), np.array([.86, .70, .16])  # BGR
    glow = np.exp(-(((x - .42) / .42) ** 2 + (y / .34) ** 2))[..., None]
    water = deep * (1 - glow) + lit * glow
    # Suda kırmızı önce kaybolur.
    ab = np.exp(-np.clip(z - near * .8, 0, None)[..., None] * np.array([.004, .010, .032]))
    o = c * ab * (1 - f) + water * f
    o = o * np.array([1.12, 1.0, .86]) + np.array([.030, .014, .0])
    rays = np.zeros((h // 4, w // 4), 'f4'); rng = np.random.default_rng(5); cx, cy = .40 * w / 4, -.55 * h / 4
    yy, xx = np.mgrid[0:h // 4, 0:w // 4].astype('f4'); an = np.arctan2(xx - cx, yy - cy)
    for i in range(26): a0 = rng.uniform(-.9, 1.0); rays += rng.uniform(.3, 1) * np.exp(-((an - a0) / rng.uniform(.006, .035)) ** 2)
    rays = cv2.resize(cv2.GaussianBlur(rays, (0, 0), 5), (w, h)); o += (rays * np.exp(-y * (2.3 if name == 'land' else 3.6)))[..., None] * np.array([.30, .27, .17]) * .55
    vg = 1 - .34 * np.clip(((x - .5) * 1.6) ** 2 + ((y - .5) * 1.3) ** 2, 0, 1)[..., None]
    o = np.clip(o * vg, 0, 1); l = o.mean(-1, keepdims=True); o = np.clip(l + (o - l) * 1.22, 0, 1)
    cv2.imwrite(f'{dst}/{name}.png', (o * 255).astype('u1'))
