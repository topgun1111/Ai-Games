"""Ana sayfa resmi: döşenmiş oda, ev sahibi, kutu ve başlık. python preview.py CEKIMLER CIKTI.webp"""
import json, sys
import numpy as np
from PIL import Image
src, out = sys.argv[1:3]; here = __file__.rsplit('/', 1)[0] if '/' in __file__ else '.'; img = here + '/../../../games/moving/img'; m = json.load(open(img + '/room.json')); U = m['w'] / 20.4
im = Image.open(src + '/plate.png').convert('RGBA')
for item, spot in (('picture', 'w2'), ('clock', 'oh'), ('lamp', 'bs'), ('plant', 'wd'), ('camera', 'ic'), ('book', 'ot'), ('hat', 'oa'), ('teddy-bear', 'os'), ('guitar', 'sa'), ('robot', 'ab'), ('umbrella', 'ib')):
    p = m['items'][item][spot]; im.alpha_composite(Image.open(f'{img}/at_{item}.webp').convert('RGBA').crop((p[0], p[1], p[0] + p[2], p[1] + p[3])), (p[4], p[5]))
def put(name, x, y, k, foot=True):
    w, h, u, cz = m['sprites'][name]; s = Image.open(f'{src}/s/{name}.png').convert('RGBA') if name != 'logo' else Image.open(f'{img}/logo.webp').convert('RGBA'); W = u * U * k; H = W * s.height / s.width; s = s.resize((round(W), round(H)), Image.LANCZOS)
    L = Image.new('RGBA', im.size); L.paste(s, (round(x - W / 2), round(y - (H / 2 + cz * .961 * U * k) if foot else y - H / 2))); im.alpha_composite(L)
put('host_happy', 175, 1150, 1.05); put('box', m['w'] - 185, 1150, .9); put('logo', m['w'] / 2, 165, .66, False)
im.convert('RGB').resize((1280, 720), Image.LANCZOS).save(out, 'WEBP', quality=88, method=6)
