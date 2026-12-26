"""python pack.py CEKIM ../../../games/free-time/img : park.py çekimlerini gökyüzüne yerleştirir, rooms.json ve logo.webp yazar."""
import json, sys
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; rooms = {}
for n in ('wide', 'tall'):
    im = Image.open(f'{src}/{n}.png').convert('RGBA'); w, h = im.size; t = np.clip(np.linspace(0, 1, h) / .5, 0, 1)[:, None]
    sky = np.repeat((np.array([[92, 178, 240]]) * (1 - t) + np.array([[196, 232, 250]]) * t)[:, None], w, 1) + np.random.default_rng(1).uniform(-.5, .5, (h, w, 1))
    bg = Image.fromarray(sky.clip(0, 255).round().astype('u1')); bg.paste(im, (0, 0), im); bg.save(f'{out}/{n}.webp', quality=84, method=6); rooms[n] = json.load(open(f'{src}/{n}.json'))
im = Image.open(f'{src}/logo.png').convert('RGBA'); im = im.crop(im.getbbox()); im.resize((1000, round(im.height * 1000 / im.width)), Image.LANCZOS).save(f'{out}/logo.webp', quality=88, method=6, alpha_quality=95); json.dump(rooms, open(f'{out}/rooms.json', 'w'))
