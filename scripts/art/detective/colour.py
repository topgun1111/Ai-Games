"""Çekimdeki doğrusal ışıktan ekran rengine: siyah ve gri boyalı iki çekimden (guests.py) her boya rengi hesaplanır."""
import os
os.environ['OPENCV_IO_ENABLE_OPENEXR'] = '1'
import cv2, numpy as np
CLOTHES = dict(red='#DE2F2C', blue='#2A6BD8', yellow='#FFD21F', green='#2F9E3F', orange='#FF7A12', purple='#8A3FC4')
HAIRS = dict(black='#241C22', brown='#7A431F', red='#D2541A', grey='#B9BCC4')
SKINS = ['#F9CFA8', '#EDB283', '#C68452', '#8A5534']
LEGS = ['#3B4668', '#7A6552', '#59707A']           # iddiasız renkler: ipucuyla karışmaz
def lin(h): v = np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]); return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)
def exr(f):
    a = cv2.imread(f, cv2.IMREAD_UNCHANGED); assert a is not None, f; a = a.astype(np.float32); return np.dstack([a[..., 2], a[..., 1], a[..., 0], a[..., 3] if a.shape[2] > 3 else np.ones(a.shape[:2], 'f4')])
def neutral(c):
    """Khronos PBR Neutral: arka planın (Blender) çevirisiyle aynı."""
    c = np.maximum(c, 0); m = c.min(-1, keepdims=True); c = c - np.where(m < .08, m - 6.25 * m * m, .04); p = c.max(-1, keepdims=True); s = .76; d = 1 - s; q = 1 - d * d / (np.maximum(p, s) + d - s); g = 1 - 1 / (.15 * (p - q) + 1); k = c * q / np.maximum(p, 1e-6); return np.where(p < s, c, k * (1 - g) + q * g)
def srgb(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def paint(A, B, colour):
    """A: boya 0, B: boya .8; sonuç RGBA 0..1, düz saydamlık."""
    a = B[..., 3:]; rgb = B[..., :3] if colour is None else A[..., :3] + (B[..., :3] - A[..., :3]) * (lin(colour) / .8).astype('f4')
    return np.dstack([srgb(neutral(rgb / np.maximum(a, 1e-4))), np.clip(a, 0, 1)]).astype('f4')
