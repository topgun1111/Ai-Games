# Clock Town (saat kasabası) — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-035, 2026-12-24. Durum: **tam sürüm**; öğretmen demoyu gördü, tam sürümü istedi. Adı değişirse: `index.html`, `game.json` ve `scripts/art/clock/sprites.py` içindeki `title` resmi.

## Oyun
- Ahşap kurmalı oyuncak kasaba. Dev saatin akrebi ve yelkovanı çevrilir; güneş, ay, lambalar ve kasabalılar saate göre yaşar.
- Üç görev: **listen** (cümleyi duy/oku, saati kur, zile bas), **find** ("What time does…?": saati çevirip işi kasabada bul), **read** (saat kurulu gelir, üç şıktan doğrusu seçilir; şıklar past/to ve yanlış saatle karıştırır).
- Tek kişi 8, iki takım 10 görev; sabahtan geceye sıralı. 16 günlük işten her seferinde başka bir gün kurulur.
- Seviyeler: o'clock, half past, quarter past/to, past/to, mix. Üçüncü seviyeden sonra kadranda past/to yarıları görünür.
- Tek kişi: yanlışta kurulan saat söylenir ("It's …"); sonra doğru rakam (kırmızı) ve dakika (mavi) halkayla gösterilir. Saat doğru ama sabah/akşam ters ise doğru sayılır, kasaba 12 saat döner. İlk denemede altın, sonra gümüş dişli.
- İki takım: sırayla oynanır. Yanlışta hak karşı takıma geçer. Altın 2, gümüş (çalınan) 1 puan; ikisi de bilemezse cevap gösterilir.
- Günün sonunda bütün gün baştan oynar, sonra cümleler Türkçeleriyle listelenir. "Free clock": serbest saat; tahtada saat anlatmak için. "Listening only": cümle yazılmaz.

## Kelime bankası
- Cümleler ve soruları dünya havuzundadır: `scripts/world/packs/clock.json`, kalıp `clock-<iş>`; `time.ts` oradan okur. Öğretmenin havuzda gizlediği kalıbın işi dünya sayfasında oynanmaz (`visible`). Havuzda çeyrek saatlik cümleler ortak erkek sesiyle de kayıtlıdır; oyun beş dakikalıkları kendi kişilerinin sesiyle `voice/` içinden çalar.
- `course.ts`: seçilen sınıfa kadar **onaylı** fiiller hangi işlerin geleceğini, bankadaki Türkçe de listedeki karşılığı belirler. Onaylı iş 8'den azsa 16 işlik hazır liste kullanılır ve menüde söylenir.
- Üniteler: 3. sınıf 4, 4. sınıf 5, 5. sınıf 2 ve 4 (`PLACES`, `game.json`). Üniteye göre seviye önerilir; bağlantıyla açılış: `?grade=4&unit=5`.
- Yeni iş eklemek: `events.json` satırı, havuzda `clock-<iş>` kalıbı, `scripts/art/clock/people.py` sahnesi, sesler.

## Dosyalar
- `time.ts`: kurallar, gün planı, şıklar, puan. `events.json`: 16 iş ve saat aralıkları. `light.json`: saate göre ışık. Test: `tests/clock.test.ts`, `tests/browser/clock.spec.ts`.
- `stage.ts`: WebGL çizimi. `light.ts`: ışık ve gökyüzü. `audio.ts`: ses. `main.ts`: ekranlar ve akış.
- `img/`, `sound/`, `voice/`, `preview.webp`: üretilmiş dosyalar; elle değiştirilmez.
- Kalite: önce küçük resimler gelir, sonra arkada tam boylar. Auto, oyun yavaşlarsa Low'a düşer ve cihazda hatırlar (`localStorage clock-town`; öğrenci bilgisi yoktur).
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
- Sesler: Elif af_heart, Efe am_puck, Grandpa am_fenrir, Mum af_bella, sorular ve "It's …" am_michael (Kokoro-82M). Kayıtların hepsi konuşma tanımayla doğru bulundu; insan kulağıyla dinlenmedi.

## Sırada
- Gerçek telefon ve akıllı tahtada hız denemesi, seslerin kulakla dinlenmesi (öğretmen).

## Kaynak ve lisans
Bütün sahne, kişiler, ezgi ve efektler bu oyun için kodla üretildi. Yazı tipleri: Corben ve Andika, OFL 1.1.

Menüdeki ev düğmesi / "All games" bağlantısı (`#site`) gelinen sayfaya döner: oyun listesi ya da ünite (`homeUrl`, AG-054).
