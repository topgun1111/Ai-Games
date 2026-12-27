"""Ön sayfa resmi, paylaşım resmi ve sekme simgesi: BASLIK=galindo.ttf python preview.py CEKIMLER ../../../games/champions"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from animals import FRAME
src, g = sys.argv[1:3]; W, H = 1280, 720; m = json.load(open(f'{src}/st/meta.json'))['wide']; a = Image.open(f'{src}/st/wide.png').convert('RGBA'); a = a.resize((W, round(a.height * W / a.width)), 1); im = a.filter(ImageFilter.GaussianBlur(3)).crop((0, 0, W, H))
# (hayvan, duruş, x, ayak y, bir birimin pikseli, ters mi)
for w, p, x, y, u, f in (('giraffe', 'joy', 1050, 668, 96, 1), ('elephant', 'joy', 235, 668, 108, 0), ('lion', 'joy', 640, 690, 122, 0), ('kangaroo', 'run-1', 865, 700, 92, 1), ('rabbit', 'run-1', 440, 704, 92, 0)):
    s = round(FRAME[w] * u); c = Image.open(f'{src}/zoo/{w}-{p}.png').convert('RGBA').resize((s, s), 1); c = c.transpose(0) if f else c
    d = Image.new('RGBA', (W, H)); ImageDraw.Draw(d).ellipse((x - s * .26, y - 13, x + s * .26, y + 13), fill=(20, 40, 20, 90)); im.alpha_composite(d.filter(ImageFilter.GaussianBlur(5))); t = Image.new('RGBA', (W, H)); t.paste(c, (round(x - s / 2), round(y - s * .945))); im.alpha_composite(t)
k = Image.open(f'{src}/st/medal.png').convert('RGBA'); k = k.crop(k.getbbox())
t = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(t); lines = (('Animal', 128, 78, '#ffd84a'), ('Champions', 128, 196, '#ffffff'))
for s, z, y, c in lines: d.text((W / 2, y), s, font=ImageFont.truetype(os.environ['BASLIK'], z), anchor='mm', fill='#1d3a6e', stroke_width=17, stroke_fill='#1d3a6e')
im.alpha_composite(t.filter(ImageFilter.GaussianBlur(7)), (0, 10)); im.alpha_composite(t); d = ImageDraw.Draw(im)
for s, z, y, c in lines: d.text((W / 2, y), s, font=ImageFont.truetype(os.environ['BASLIK'], z), anchor='mm', fill=c)
im = im.convert('RGB'); im.save(f'{g}/preview.webp', quality=88, method=6); im.resize((1200, 675), 1).crop((0, 0, 1200, 630)).save(f'{g}/share.jpg', quality=84, optimize=True)
z = max(k.size); q = Image.new('RGBA', (z, z)); q.paste(k, ((z - k.width) // 2, (z - k.height) // 2)); q.resize((96, 96), 1).save(f'{g}/icon.webp', quality=90)
