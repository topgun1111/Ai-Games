"""Word Wheel görselleri: python pack.py RENDER_KLASORU ../../../games/wheel/img
Çark katmanları (disc, frame, pointer, confetti) ve levhalar (panel, plate*, round_red) öğretmenin eski oyunundan, kendi Blender üretimi; aynen durur."""
import sys, os, numpy as np
from PIL import Image
R, O = sys.argv[1:3]; save = lambda im, n: im.save(f'{O}/{n}.webp', lossless=True, quality=90, method=5)
for n in ('land', 'port'):
    im = Image.open(f'{R}/{n}.png').convert('RGB'); save(im, 'stage-' + n); save(im.resize((im.width // 2, im.height // 2), Image.LANCZOS), f'stage-{n}-s')
for t in ('red', 'blue', 'green', 'yellow'):   # üç poz yan yana: idle, happy, sad
    ims = [Image.open(f'{R}/{t}-{p}.png').convert('RGBA') for p in ('idle', 'happy', 'sad')]
    a = np.max([np.array(i.getchannel('A')) for i in ims], 0); a[:4] = 0; ys, xs = np.nonzero(a > 40); c = (xs.min() + xs.max()) // 2; w = max(c - xs.min(), xs.max() - c) + 3; box = (c - w, ys.min() - 2, c + w, ys.max() + 3)
    W, H = box[2] - box[0], box[3] - box[1]; s = Image.new('RGBA', (W * 3, H)); [s.paste(i.crop(box), (k * W, 0)) for k, i in enumerate(ims)]; save(s, 'kid-' + t); print(t, W, H)
def tint(name, out, rgb, sat=1):
    """Kırmızı levhanın iç yüzünü başka renge boyar, ışığını ve pirinç çerçevesini korur."""
    p = np.array(Image.open(f'{O}/plate_red.webp').convert('RGBA')).astype(float); r, g, b = p[..., 0], p[..., 1], p[..., 2]
    red = np.clip((r - np.maximum(g, b) * 1.6) / 70, 0, 1)[..., None]; l = (r / 170)[..., None]; p[..., :3] = p[..., :3] * (1 - red) + np.clip(np.array(rgb) * l, 0, 255) * red; save(Image.fromarray(p.astype('uint8')), out)
tint('plate_red', 'plate_green', (22, 140, 74)); tint('plate_red', 'plate_paper', (255, 243, 222))
# Çarkın arkasında dönen ışık huzmeleri
N = 1200; y, x = np.mgrid[:N, :N]; x, y = x - N / 2 + .5, y - N / 2 + .5; r = np.hypot(x, y) / (N / 2); a = np.arctan2(y, x)
w = np.clip(np.sin(a * 14) * r * 34 + .5, 0, 1); al = w * np.clip((1 - r) / .55, 0, 1) ** 1.5 * .55
save(Image.fromarray(np.dstack([np.full((N, N), 255), np.full((N, N), 232), np.full((N, N), 170), al * 255]).astype('uint8')), 'rays')
