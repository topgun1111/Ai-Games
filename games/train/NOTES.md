# Sentence Train — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra docs/SIX_GAMES.md dosyasını okusun. AG-046, 2026-12-25. Durum: **oynanabilir, denendi**; öğretmen henüz görmedi. Ad ve klasör adı geçicidir.

## Oyun
2D (Canvas, Blender çekimleri). Kelime vagonları sırayla lokomotife bağlanır; cümle doğruysa tren cümleyle yola çıkar, yanlışsa ilk yanlış yerden sonrası çözülüp geri gelir.
Tek kişi 8, iki takım 10 tren. Her durakta başka manzara ve yeni bir oyuncak yolcu; sonda şenlikli son istasyon.

## Kararlar
Lokomotif soldadır, cümle soldan sağa okunur. Çok kelimeli havuz kelimesi (post office, next to) tek vagondur; küçük kelimelerin sesi `train` paketindedir. 3. seviyede bir vagon fazladır. Birden çok doğru sıra varsa hepsi kabul edilir.

## Dosyalar
- `rules.ts` kurallar (çizimsiz); `yard.ts` rayların ve vagonların düzeni; `stage.ts` çizim; `audio.ts` ses; `main.ts` ekranlar ve akış. `img/`, `sound/`, `preview.webp` üretilmiştir, elle değiştirilmez.
- `?world=1&test=1` testlere `window.train` açar; `&jobs=3` yolculuğu kısaltır. Testler: `tests/train.test.ts`, `tests/browser/train.spec.ts`.

## Görsel ve ses üretimi
```
cd scripts/art/train                 # bpy 5.x, numpy, pillow; BEVAN=bevan.ttf (fonts/ içindeki woff2'nin ttf hali)
sh all.sh CEKIM                      # bütün son çekimler; biten atlanır
python3 pack.py CEKIM CEKIM ../../../games/train/img son
python3 sounds.py ../../../games/train/sound
```

## Kalanlar
Gerçek telefon ve akıllı tahtada deneme; öğretmenin görüşü.

## 2026-12-28
Uzun cümle okunurken kamera sağa, geride kalan durağa kayar; bu yüzden `keep` önceki durağın manzarasını da tutar. Test durumu `bare`: gözle görülür boşluk bırakan kare sayısı, hep 0 olmalı.
Sonraki iki durağın manzarası tren kalkarken istenir ve hızlanmadan önce beklenir; yoksa yavaş internette varışta boşluk görünür (AG-066, testi `train.spec.ts` sonunda).
