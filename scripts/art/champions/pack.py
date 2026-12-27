"""Çekimleri oyunun resimlerine çevirir: python pack.py CEKIMLER ../../../games/champions/img   Hayvan sayfası 3x3: idle, joy, sad, run 0-5"""
import json, os, sys
from PIL import Image, ImageFilter
from animals import WHO, FRAME, N
src, out = sys.argv[1:3]; z = 360; m = json.load(open(f'{src}/st/meta.json')); m['frame'] = FRAME; m['top'] = {}
for w in WHO:
    s = Image.new('RGBA', (3 * z, 3 * z))
    for i, a in enumerate(['idle', 'joy', 'sad', *[f'run-{k}' for k in range(N)]]):
        c = Image.open(f'{src}/zoo/{w}-{a}.png').convert('RGBA')
        if a == 'idle': b = c.getchannel('A').point(lambda v: 255 * (v > 90)).getbbox(); m['top'][w] = [round(1 - b[1] / c.height, 4), round((b[2] - b[0]) / c.width, 4)]   # başın üstü (alttan) ve en
        s.paste(c.resize((z, z), 1), (i % 3 * z, i // 3 * z))
    s.save(f'{out}/{w}.webp', quality=87, method=5); s.resize((600, 600), 1).save(f'{out}/{w}-low.webp', quality=80, method=5)   # -low: zayıf cihazlar
for n in ('base', 'plank', 'pole', 'finish', 'medal', 'mud'): a = Image.open(f'{src}/st/{n}.png').convert('RGBA'); a = a.crop(a.getbbox()); a.thumbnail((900, 700)); a.save(f'{out}/{n}.webp', quality=88, method=5)
for k in ('wide', 'tall'):   # tribün hafif bulanık: hayvanlar öne çıksın
    a = Image.open(f'{src}/st/{k}.png').convert('RGB'); h = round(a.height * (m[k]['lane1'][0] - .02)); b = a.filter(ImageFilter.GaussianBlur(a.width / 420)); g = Image.new('L', a.size, 0); r = round(a.height * .1)
    for y in range(h): g.paste(255 if y < h - r else round(255 * (h - y) / r), (0, y, a.width, y + 1))
    a = Image.composite(b, a, g); a.save(f'{out}/{k}.webp', quality=84, method=6); a.resize((a.width // 2, a.height // 2), 1).save(f'{out}/{k}-low.webp', quality=78, method=6)
json.dump(m, open(f'{out}/meta.json', 'w')); print(m)
