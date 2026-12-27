"""Çekimleri oyunun resimlerine çevirir: python pack.py CEKIMLER ../../../games/freeze/img   Heykel sayfası: 6 sütun kare; satırlar 6 iş, son satır taş ve yakalanmış hâl."""
import sys, os, shutil
from PIL import Image
from folk import WHO, ACTIONS, N
src, out = sys.argv[1:3]; w, h = 320, 389
def cell(n): return Image.open(f'{src}/folk/{n}.png').convert('RGBA').resize((w, h), 1)
for who in WHO:
    s = Image.new('RGBA', (w * N, h * 7))
    for r, a in enumerate(ACTIONS): [s.paste(cell(f'{who}-{a}-{i}'), (i * w, r * h)) for i in range(N)]
    s.paste(cell(f'{who}-stone'), (0, 6 * h)); s.paste(cell(f'{who}-caught'), (w, 6 * h)); s.save(f'{out}/{who}.webp', quality=86, method=5)
g = Image.new('RGBA', (w * N, h)); [g.paste(cell(f'guard-walk-{i}'), (i * w, 0)) for i in range(N)]; g.save(f'{out}/guard.webp', quality=86, method=5)
for k in ('wide', 'tall'):
    for t in ('day', 'night'): Image.open(f'{src}/hall/{k}-{t}.png').convert('RGB').save(f'{out}/{k}-{t}.webp', quality=84, method=6)
shutil.copy(f'{src}/hall/meta.json', out)
