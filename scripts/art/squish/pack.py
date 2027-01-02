"""Kareleri oyunun paketine çevirir: python pack.py KARE_KLASORU AD   ->  games/squish/clip/AD.bin + AD.json
Kareler webp olarak arka arkaya durur; json her karenin numarasını (saniyede 12) ve yerini tutar."""
import glob, io, json, os, sys
from PIL import Image
src, name = sys.argv[1:3]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../games/squish/clip/'); data = b''; idx = []
for f in sorted(glob.glob(src + '/*.png')):
    b = io.BytesIO(); Image.open(f).convert('RGB').save(b, 'WEBP', quality=86, method=6); idx.append([int(os.path.basename(f)[:3]), len(data), b.tell()]); data += b.getvalue()
open(out + name + '.bin', 'wb').write(data); json.dump(idx, open(out + name + '.json', 'w'), separators=(',', ':')); print(name, len(idx), 'kare', round(len(data) / 1e6, 2), 'MB')
