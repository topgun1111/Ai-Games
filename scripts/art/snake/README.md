# Word Snake görselleri ve sesleri

Hepsi koddan üretilir. Python 3.13, Blender 5.3 (`pip install bpy numpy scipy pillow opencv-python-headless OpenEXR`), ffmpeg ve Chromium gerekir; ekran kartı gerekmez.

```
cd scripts/art/snake; K=/calisma        # K: ara dosyalar, Git'e girmez
python ground.py $K/ground 4096         # zemin, 2 çekirdekte ~17 dk (deneme: 4096 .42 .4 .72 .6 yalnız bir köşe)
python ground_post.py $K/ground
python skins.py $K/skins                # yılanın başı ve 6 deri, ~20 sn
python models.py $K/models              # meyve, bitki, taş yapı, yerleşim, ~45 sn
for t in gunduz aksam gece; do python stage.py $K/models $K/ground $K/env pano $t 2560 32; done   # çevre görüntüsü, tema başına ~8 dk
python pack.py $K ../../../games/snake/art            # yalnız bir bölüm: mesh, skin, model, ground, env
python sounds.py ../../../games/snake/sound
cd ../../..; node scripts/art/snake/env.mjs $K/env games/snake/art    # çevre ışığı (.hdr -> _env.bin)
```
- Yeni deri: `skins.py` içinde `pattern`, `SKINS` ve `MARK`; sonra oyunda `snake.ts` `SKINS`.
- Yeni meyve: `models.py` içinde `shape`, `fruit_texture`, `FRUIT`; sonra `things.ts`.
- `stage.py ... view` sahneyi Blender'da dener.
