# Kelime resimleri (AG-024, AG-031, AG-034)

Emojisi olmayan kelimeler için Blender'da hazırlanan, hepsi aynı tarzda resimler. Sonuç `bank/pictures/words/` ve `bank/pictures/words.json`.

## Dosyalar
- `wk.py`: ışık, kamera, oyuncak insan (`boy`, `girl`, `man`, `woman`), oda ve temel şekiller.
- `props.py`: sıra, bardak, tahta, kedi, köpek gibi ortak eşyalar.
- `a_people` · `b_actions` · `c_things` · `d_places` · `e_misc` · `f_extra`: resimler.
- `g_time` (günler, aylar, bayramlar, sıklık, saat) · `h_people` (görünüş, duygu, sınıf cümleleri, my/your) · `i_things` (yer, yemek, giysi, doğa, ülke): sonradan eklenen resimler. `W['kitchen']` = "kitchen" resmi.
- `j_life` (beden, giysi, ev işleri, oyunlar, sınıf, zaman) · `k_world` (meslekler, yerler, ev eşyası, mutfak, çiftlik, deney, doğa): AG-034 resimleri.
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
Tek resmi değiştirmek için yalnız o resmi boş bir klasöre çizip `pack.py` çalıştırın; ötekiler eldeki sayfalardan aynen alınır, değişmeyen sayfaların dosyası da aynı kalır. `only=` verilmezse eksik resimlerin hepsi çizilir (iki çekirdekte yaklaşık 2,5 saat).

## Kurallar
- Resimde kelimenin kendisi yazmaz (cevabı verir). Tabela yazıları (SHOP, MENU) yalnız kaçınılmazsa.
- Benzer kelimeler aynı sahneyi paylaşır, ok hangisinin sorulduğunu gösterir (tall / short).
- Öğretmen 24.12.2026'da resimsiz kelimelere de resim istedi. Kişisel yargı bildiren kelimelerde gerçek kişi küçük düşürülmez: "ugly" bir yeşil devdir. "fat" ve "average" gibi kelimelerde karşılaştırma ve ok kullanılır.
- Atatürk ve başka gerçek kişiler çizilmez; millî günler bayrak ve gün sayısıyla gösterilir. Türk bayrağı (`flag`) kanundaki oranlarla çizilir.
- Günler ve aylar takvimdeki yeriyle gösterilir; adı yazılmaz.
