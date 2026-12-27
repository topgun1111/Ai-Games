"""Ön sayfa resmi, paylaşım resmi ve sekme simgesi: BASLIK=galindo.ttf python preview.py CEKIMLER ../../../games/freeze"""
import json, math, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, g = sys.argv[1:3]; W, H = 1280, 720; day, night = [Image.open(f'{src}/hall/wide-{t}.png').convert('RGBA').resize((W, H), 1) for t in ('day', 'night')]; spots = json.load(open(f'{src}/hall/meta.json'))['wide']
cast = ('pirate-painting-1', 'queen-dancing-1', 'robot-singing-1', 'dinosaur-cooking-2'); S = Image.new('RGBA', (W, H))
for n, (x, y, u) in zip(cast, spots): u *= W * 1.14; a = Image.open(f'{src}/folk/{n}.png').convert('RGBA').resize((round(2.96 * u), round(2.96 * u * 486 / 400)), 1); S.alpha_composite(a, (round(x * W - a.width / 2), round(y * H - a.height * .965)))
dark = Image.new('RGBA', (W, H), (16, 24, 84, 255)); k = Image.blend(S, dark, .5); k.putalpha(S.getchannel('A')); im = night.copy(); im.alpha_composite(k); lit = day.copy(); lit.alpha_composite(S)
m = Image.new('L', (W, H)); d = ImageDraw.Draw(m); x, y, u = spots[1]; r = 215; d.ellipse((x * W - r, y * H - 150 - r, x * W + r, y * H - 150 + r), fill=255); im = Image.composite(lit, im, m.filter(ImageFilter.GaussianBlur(16)))
f = ImageFont.truetype(os.environ['BASLIK'], 170); t = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(t); q = dict(font=f, anchor='mm'); d.text((W / 2, 122), 'Freeze!', fill='#1c2350', stroke_width=20, stroke_fill='#1c2350', **q); s = t.filter(ImageFilter.GaussianBlur(9)); im.alpha_composite(s, (0, 12)); im.alpha_composite(t); ImageDraw.Draw(im).text((W / 2, 122), 'Freeze!', fill='#cdefff', **q)
im = im.convert('RGB'); im.save(f'{g}/preview.webp', quality=88, method=6); z = im.resize((1200, 675), 1); z.crop((0, 0, 1200, 630)).save(f'{g}/share.jpg', quality=84, optimize=True)
a = Image.open(f'{src}/folk/queen-caught.png').convert('RGBA'); a = a.crop((110, 90, 290, 270)).resize((96, 96), 1); a.save(f'{g}/icon.webp', quality=90)
