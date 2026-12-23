"""Ana sayfadaki ünite resimleri: her ünite için kelime resimlerinden bir tane (home/units/g2u3.webp).

Kullanım (depo kökünde): pip install pillow && python scripts/art/unit_pictures.py
Resim değiştirmek için PICKS içindeki emojiyi, o ünitenin bank/pictures/index.json listesindeki başka biriyle değiştirin.
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
PICTURES, OUT = ROOT / 'bank/pictures', ROOT / 'home/units'
PICKS = {
    1: ['👧', '📕', '3️⃣', '✋', '🐶', '🍎'],
    2: ['👩‍🏫', '✂️', '👕', '👵', '🛋️', '🍓'],
    3: ['🎈', '🎒', '👟', '🍳', '🐄', '🥪'],
    4: ['🤫', '🇹🇷', '🦸', '🪁', '🕒', '🧪', '🧑‍🚒', '🧥', '👱‍♀️', '🧁'],
    5: ['🎨', '📓', '🎮', '🚲', '🏰', '🍝', '🦁', '🏝️'],
}

index = json.loads((PICTURES / 'index.json').read_text('utf8'))
size, cols = index['size'], index['cols']
OUT.mkdir(parents=True, exist_ok=True)
for grade, picks in PICKS.items():
    for unit, emoji in enumerate(picks, 1):
        sheet = index['units'][f'g{grade}u{unit}']
        i = sheet['pictures'].index(emoji)
        x, y = i % cols * size, i // cols * size
        with Image.open(PICTURES / sheet['file']) as im:
            im.convert('RGBA').crop((x, y, x + size, y + size)).save(OUT / f'g{grade}u{unit}.webp', lossless=True, quality=100, method=6)
print(sum(1 for _ in OUT.glob('*.webp')), 'resim yazıldı')
