# Clock Town (saat kasabası) — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-035, 2026-12-24. Durum: **demo**; öğretmen görmeden siteye konmaz. Adı öğretmen değiştirebilir (`index.html`, `game.json`, `scripts/art/clock/sprites.py` içindeki `title`).

## Oyun
- Ahşap kurmalı oyuncak kasaba. Dev saatin akrebi ve yelkovanı çevrilir; güneş, ay, lambalar ve kasabalılar saate göre yaşar. Zil ("Ding!") cevabı verir.
- İki görev: **listen** (cümleyi duy/oku, saati kur) ve **find** ("What time does…?": saati çevirip işi kasabada bul). Bir gün 8 görevdir, sabahtan geceye sıralıdır.
- Beş seviye: o'clock, half past, quarter past/to, past/to, mix. Üçüncü seviyeden sonra kadranda past/to yarıları görünür.
- Yanlışta kurulan saat söylenir ("It's …"); ikinci yanlışta doğru rakam (kırmızı) ve dakika (mavi) halkayla gösterilir. Saat doğru ama sabah/akşam ters ise doğru sayılır, kasaba 12 saat döner.
- Altın dişli: ilk denemede doğru. Gümüş: sonradan. Günün sonunda bütün gün baştan oynar, sonra cümle listesi gelir.
- "Free clock": serbest saat; çevrilen her saat yazılır ve söylenir. "Listening only": cümle yazılmaz.

## Dosyalar
- `time.ts`: kurallar (testi `tests/clock.test.ts`). `events.json`: 11 iş, saat aralığı, sesi, bankadaki karşılığı. `light.json`: saate göre ışık.
- `stage.ts`: WebGL çizimi. `light.ts`: ışık ve gökyüzü. `audio.ts`: ses. `main.ts`: ekranlar ve akış.
- `img/`, `sound/`, `voice/`: üretilmiş dosyalar; elle değiştirilmez.
- `?test=1`: testlere `window.clock` açılır, beklemeler kısalır.

## Görsel ve ses üretimi
```
pip install bpy numpy scipy pillow opencv-python-headless OpenEXR fonttools brotli
cd scripts/art/clock
python render.py R lights 2880 16; python render.py R events 2880 24 8; python proj.py R/proj.json   # iki çekirdekte ~2 saat
python sprites.py R/sp corben.ttf      # kadran, ibreler, zil, güneş, ay, başlık
python pack.py R R/sp ../../../games/clock/img
python sounds.py ../../../games/clock/sound
python ../../voices/clock.py R/voice record; python ../../voices/clock.py R/voice pack ../../../games/clock/voice
```
- Kasaba 7 ayrı ışıkla çekilir (gökyüzü, 4 güneş, oda lambaları, sokak lambaları). Oyun bunları saate göre toplar. İşler kendi saatinin ışığıyla çekilir; bu yüzden **`light.json` değişirse `events` yeniden çekilmelidir**.
- Sesler: Elif af_heart, Efe am_puck, Grandpa am_fenrir, sorular ve "It's …" am_michael (Kokoro-82M). 314 kaydın hepsi konuşma tanımayla doğru bulundu; insan kulağıyla dinlenmedi.

## Sırada
- Öğretmen onayı; sonra kelime bankasına bağlama (işler `events.json` içinde sabit), iki takım, giriş resmi (`preview.webp`), tarayıcı testi.
- Gerçek telefon ve akıllı tahtada hız denemesi yapılmadı.

## Kaynak ve lisans
Bütün sahne, kişiler, ezgi ve efektler bu oyun için kodla üretildi. Yazı tipleri: Corben ve Andika, OFL 1.1.
