"""Zemin geçişlerini oyunun dokularına çevirir: python ground_post.py KLASOR"""
import sys, os
import numpy as np, cv2, OpenEXR
from kit import to_srgb

d = sys.argv[1]
f = OpenEXR.File(os.path.join(d, 'pass.exr'), separate_channels=True)
ch = {k: c.pixels for p in f.parts for k, c in p.channels.items()}
img = lambda part, cs: np.dstack([ch['ViewLayer.' + part + '.' + c] for c in cs]).astype(np.float32)
col, nor, ao = img('Diffuse Color', 'RGB'), img('Normal', 'XYZ'), img('Ambient Occlusion', 'R')[..., 0]
print(col.shape, col.mean((0, 1)), ao.mean())
ao = np.clip(ao, 0, 1)
wide = cv2.GaussianBlur(ao, (0, 0), col.shape[0] / 4096 * 1.6)
c = col * (.30 + .85 * wide ** 1.5)[..., None]
cv2.imwrite(os.path.join(d, 'color.png'), (to_srgb(c)[..., ::-1] * 255 + .5).astype(np.uint8))
n = nor / np.maximum(np.linalg.norm(nor, axis=2, keepdims=True), 1e-5)
n[..., 2] = np.abs(n[..., 2])
n[..., :2] *= .85
n /= np.linalg.norm(n, axis=2, keepdims=True)
cv2.imwrite(os.path.join(d, 'normal.png'), ((n * .5 + .5)[..., ::-1] * 255 + .5).astype(np.uint8))
cv2.imwrite(os.path.join(d, 'ao.png'), (wide * 255).astype(np.uint8))
