"""Ön sayfa resmi: python preview.py CEKIMLER ../../../games/echo   (preview.webp ve share.jpg; önce pack.py)"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
src, g = sys.argv[1:3]; W, H = 1280, 720; im = Image.open(f'{src}/room1.png').convert('RGBA').resize((W, H), 1); m = json.load(open(f'{g}/img/meta.json'))['wide']; font = ImageFont.truetype(os.environ['ANDIKA'], 38); d = ImageDraw.Draw(im)
import re; words = list(dict.fromkeys(w for l in re.findall(r"list\('([^']+)'\)", open(g + '/rules.ts').read()) for w in re.split('[ /]', l))); sheet = Image.open(f'{g}/img/pairs.webp').convert('RGBA')
x0, y0, x1, y1 = m['sign']
for w, cx in (('ship', 1 - (x0 + x1) / 2), ('sheep', (x0 + x1) / 2)):
    i = words.index(w); p = sheet.crop((i % 8 * 256, i // 8 * 256, i % 8 * 256 + 256, i // 8 * 256 + 256)).resize((118, 118), 1); im.alpha_composite(p, (round(cx * W - 59), round(y0 * H + 3))); d.text((cx * W, y1 * H - 6), w, font=font, fill='#2b1b5e', anchor='mb')
def put(n, w, x, y):
    a = Image.open(f'{src}/{n}.png').convert('RGBA'); a = a.resize((w, round(a.height * w / a.width)), 1); s = Image.new('RGBA', im.size); k = Image.new('RGBA', a.size, (10, 5, 40, 0)); k.putalpha(a.getchannel('A').point(lambda v: v * .6)); s.paste(k, (x, y + 9), k); im.alpha_composite(s.filter(ImageFilter.GaussianBlur(9))); im.alpha_composite(a, (x, y))
put('logo', 700, (W - 700) // 2, 366)
im.convert('RGB').save(f'{g}/preview.webp', quality=88, method=6)
k = 1200 / W; s = im.convert('RGB').resize((1200, round(H * k)), 1); s.crop((0, 0, 1200, 630)).save(f'{g}/share.jpg', quality=84, optimize=True)
