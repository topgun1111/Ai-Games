"""Bağlantı paylaşınca görünen resimler (WhatsApp vb.): python scripts/art/share.py   (depo kökünde; pip install pillow)
Her oyunun önizlemesinden games/<oyun>/share.jpg, hepsinden home/share.jpg yapar. 1200x630, 300 KB altında: WhatsApp büyük resmi göstermez."""
import glob, os
from PIL import Image
W, H = 1200, 630
def cover(im, w, h): k = max(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x, y = (im.width - w) // 2, (im.height - h) // 2; return im.crop((x, y, x + w, y + h))
def save(im, p):
    for q in (88, 82, 76, 70, 60, 50):
        im.save(p, 'JPEG', quality=q, optimize=True, progressive=False)
        if os.path.getsize(p) < 280_000: break
    print(p, q, os.path.getsize(p) // 1000, 'KB')
L = {}
for d in sorted(glob.glob('games/*/')):
    p = next((d + f for f in ('preview-world.webp', 'preview.webp') if os.path.exists(d + f)), None)
    if p: L[d.split('/')[1]] = im = Image.open(p).convert('RGB'); save(cover(im, W, H), d + 'share.jpg')
S = Image.new('RGB', (W, H), '#ffffff'); w, h = 396, 206
for i, n in enumerate(n for n in ('snake', 'monster', 'clock', 'food-truck', 'match', 'train', 'cowboy', 'moving', 'crane') if n in L): S.paste(cover(L[n], w, h), ((i % 3) * (w + 6), (i // 3) * (h + 6)))
save(S, 'home/share.jpg')
