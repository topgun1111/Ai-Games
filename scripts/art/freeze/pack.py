"""Çekimleri oyunun resimlerine çevirir: python pack.py CEKIMLER ../../../games/freeze/img   Heykel sayfası: 6 sütun kare; satırlar 8 iş, son satır taş ve yakalanmış hâl.
Yalnız bir ek salon (knight-2.webp, wide-day-2.webp ...): python pack.py CEKIMLER CIKTI 2"""
import sys, os, shutil
from PIL import Image
from folk import WHO, ACTIONS, N
from free_time import HALLS
src, out = sys.argv[1:3]; no = int(sys.argv[3]) if len(sys.argv) > 3 else 1; ACTIONS = HALLS.get(no, ACTIONS); end = f'-{no}' if no > 1 else ''; w, h = 288, 350
def cell(n): return Image.open(f'{src}/folk/{n}.png').convert('RGBA').resize((w, h), 1)
for who in WHO:
    s = Image.new('RGBA', (w * N, h * (len(ACTIONS) + 1)))
    for r, a in enumerate(ACTIONS): [s.paste(cell(f'{who}-{a}-{i}'), (i * w, r * h)) for i in range(N)]
    s.paste(cell(f'{who}-stone'), (0, len(ACTIONS) * h)); s.paste(cell(f'{who}-caught'), (w, len(ACTIONS) * h)); s.save(f'{out}/{who}{end}.webp', quality=86, method=5); s.resize((s.width * 9 // 16, s.height * 9 // 16), 1).save(f'{out}/{who}{end}-low.webp', quality=82, method=5)
if no == 1: g = Image.new('RGBA', (w * N, h)); [g.paste(cell(f'guard-walk-{i}'), (i * w, 0)) for i in range(N)]; g.save(f'{out}/guard.webp', quality=86, method=5)
for k in ('wide', 'tall'):
    for t in ('day', 'night'): a = Image.open(f'{src}/hall/{k}-{t}{end}.png').convert('RGB'); a.save(f'{out}/{k}-{t}{end}.webp', quality=84, method=6); a.resize((a.width * 6 // 10, a.height * 6 // 10), 1).save(f'{out}/{k}-{t}{end}-low.webp', quality=78, method=6)
if no == 1: shutil.copy(f'{src}/hall/meta.json', out)
