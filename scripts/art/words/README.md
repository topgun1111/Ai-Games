# Kelime resimleri (AG-024)

Emojisi olmayan kelimeler için Blender'da hazırlanan, hepsi aynı tarzda resimler. Sonuç `bank/pictures/words/` ve `bank/pictures/words.json`.

## Dosyalar
- `wk.py`: ışık, kamera, oyuncak insan (`boy`, `girl`, `man`, `woman`), oda ve temel şekiller.
- `props.py`: sıra, bardak, tahta, kedi, köpek gibi ortak eşyalar.
- `a_people` · `b_actions` · `c_things` · `d_places` · `e_misc` · `f_extra`: resimler. `W['kitchen']` = "kitchen" resmi.
- `match_words.py` → `map.json`: hangi kelime hangi resmi kullanır. Aynı yazılıp farklı anlama gelenler `I` listesinde kayıt kimliğiyle ayrılır.
- `pack.py`: PNG'leri sayfalara toplar (kayıpsız WebP, resim başına 384 px, sayfada en çok 12 resim).

## Yeniden üretmek
```
pip install bpy pillow numpy          # Blender 5.x, ekran kartı gerekmez
export MODELS=/tmp/m                  # hazır modeller
git clone --depth 1 https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0 $MODELS/kf
git clone --depth 1 https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0 $MODELS/kr
git clone --depth 1 https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0 $MODELS/kc
npm pack @lobehub/fluent-emoji-3d     # yalnız bayraklar için
python scripts/art/words/b_actions.py /tmp/taslak fast only=cook,drive   # taslak, birkaç saniye
python scripts/art/words/b_actions.py /tmp/png only=cook                 # son kalite
python scripts/art/words/match_words.py && python scripts/art/words/pack.py /tmp/png package/assets
```
Tek resmi değiştirmek için yalnız o resmi boş bir klasöre çizip `pack.py` çalıştırın; ötekiler eldeki sayfalardan aynen alınır. `only=` verilmezse eksik resimlerin hepsi çizilir (iki çekirdekte yaklaşık 1,5 saat).

## Kurallar
- Resimde kelimenin kendisi yazmaz (cevabı verir). Tabela yazıları (SHOP, MENU) yalnız kaçınılmazsa.
- Benzer kelimeler aynı sahneyi paylaşır, ok hangisinin sorulduğunu gösterir (tall / short).
- Kişisel yargı bildiren (handsome, ugly) ve gösterilemeyen (maybe, January, bayramlar) kelimelere resim yapılmaz; oyunlar bunları ses, cümle ya da Türkçe ile sorar.
