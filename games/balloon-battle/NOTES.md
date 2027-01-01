# Balloon Battle — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-088, 2027-01-01. Türkiye tarafı, 2. sınıfın altı ünitesi. Ad geçicidir (`index.html`, `game.json`, `draw.py` içindeki `logo`, `home/search.json`, `home/games.json`, README).

## Oyun
- İki oyuncu aynı anda oynar. Kırmızı: kirpi, çayır. Mavi: kaktüs, çöl. Yatayda yan yana, telefonda dik tutulunca karşılıklı (üst yarı ters durur).
- Oyuncu kendi tarafındaki istediği balonu seçer, kelimeyi okur, altta çıkan resimlerden doğrusuna dokunur. Doğruysa kahraman diken atar, balon patlar, kelime okunur. Yanlışsa balonun havası kaçar, doğru resim kelimesiyle görünür; kelime üç balon sonra yeniden gelir.
- Öğretmenin isteği: renk ve boya göre ayrı puan, ayrı canlandırma tarzları, yarışmalı, şimdilik 2. sınıf.

| Puan | Balon | Tarz | Seçenek |
|---|---|---|---|
| 10 | kırmızı, en büyük | lastik, pürüzsüz 3B | 2 |
| 20 | mavi beyaz | kâğıt stop motion, 8 kare | 3 |
| 30 | yeşil | oyun hamuru, 7 kare | 3 |
| 40 | sarı | elle çizilmiş çizgi film, 10 kare | 4 |
| 50 | mor, en küçük ve hızlı | piksel | 4 |
| 100 | altın yıldız, ortada | folyo | 4 |

- Yarış: iki taraf aynı sırayla aynı tür balonları alır (`Stream`). Üst üste üç doğru rakibe rüzgâr yollar. Altın yıldızı ilk bilen alır. Son 15 saniye iki kat puan. Üç bölüm (gündüz, gün batımı, gece) 60'ar saniyedir, puan toplanır; bölüm arasında yeni öğrenciler geçebilir. Sonda eşitlik olursa bir yıldız daha gelir.
- Klavye: Kırmızı A, D (gez) ve W (seç); Mavi ok tuşları.

## Dosyalar
- `rules.ts`: türler, puanlar, süreler, kelime destesi, sorular. Kelimeler ve resimler bankadan (`engine/bank`, `engine/pictures`), yanlış seçenekler `games/wheel/rules.ts` (`wordQuiz`) ve `alike.ts` içindendir. Sorulmayanlar `SKIP`.
- `stage.ts`: çizim. Tarzların kare hızı `FPS`, patlamalar `pop()`, mürekkep ve piksel balonlar burada çizilir. `main.ts`: akış, dokunma, klavye. `audio.ts`: iki `SoundEngine` (kırmızı soldan, mavi sağdan); bütün efektler tarayıcıda üretilir. Ezgi ve tezahürat `games/champions/sound` klasöründendir: adları değişirse bu oyun da denenmelidir.
- `?test=1` testlere `window.battle` açar; `&seconds=600` bölümü uzatır. Testler: `tests/balloon-battle.test.ts`, `tests/browser/balloon-battle.spec.ts`.
- Başka sınıf eklemek: `main.ts` içinde `GRADE`, `game.json` içinde `units`; sonra `SKIP` listesine bakın.

## Üretim
```
cd scripts/art/balloon-battle                         # bpy 5.x, pillow, scipy
TITAN=titan.ttf python draw.py /is/art 48             # balonlar, kahramanlar, logo; yaklaşık 12 dk
python worlds.py /is/art meadow|desert day|sunset|night 1500 36
python pack.py /is/art ../../../games/balloon-battle/img
CHROMIUM_PATH=... node scripts/art/balloon-battle/preview.mjs http://127.0.0.1:5173 games/balloon-battle /is/art   # depo kökünde; sonra python scripts/art/share.py
```
Çizimlerin hepsi bu depodaki Blender betiklerinden ya da koddan çıkar; dışarıdan alınan çizim yoktur. Yazı tipi: Titan One (OFL, `fonts/`).

## Kalanlar
Gerçek akıllı tahtada iki öğrencinin aynı anda dokunması (eski tahtaların bir kısmı tek dokunma algılar), gerçek telefon, sesleri kulakla dinleme, öğretmenin görüşü ve oyunun adı.
