# Crazy Weather — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra [docs/CRAZY_WEATHER.md](../../docs/CRAZY_WEATHER.md) içindeki planı okusun. AG-082, 2026-12-31. Yalnız Türkiye tarafı: 3. sınıf 3. ünite (Personal Life). Ad geçicidir.
**Durum: deneme.** Dal `claude/AG-082-crazy-weather`, siteye konmadı. Öğretmen görüşünü söyleyince kalan beş sahne aynı çizgide yapılacak.

## Denemede olan
- Sonbahar açılışı: horoz öter, döner, kar cephesi ekranı soldan kaplar. "Is he happy or sad?" sorusu, Can'ın ve Elif'in beşer kışlığı (jumper, coat, scarf, hat, gloves), son soru, fotoğraf.
- Yanlışta: kışlık seçilirse adı söylenir; yazlık (swimsuit, shorts, sandals, sunglasses) seçilirse çocuk onu giyer, titrer, buz tutar, buz çatlar. İki yanlıştan sonra doğrusu parlar.
- Kazak paltodan önce gelir (`orderOf`), yoksa görünmez. Eldiven Can'da ipucuyla sorulur: "My hands are cold!" (öğretmen onayladı, 2026-12-31).

## Dosyalar
- `rules.ts` kelimeler, sıra, okunan cümleler; `stage.ts` çizim (çocuk katmanları, gölgeler, kar, horoz); `main.ts` akış ve yerleşim; `audio.ts` ses. Ortak efektler `games/achoo/sound` klasöründendir.
- Çocuğun birimi başının yarıçapıdır; ayak tabanı 0, başın merkezi 3,2. Katman sırası `stage.ts` içindeki `kid()`. Yeni kıyafet: `kids.py` içinde çizim ve `lay(...)`, askı resmi `item(...)`, sonra `kid()` sırasına bir satır.
- Kaydırmaya duyarlı parçalar CSS'te `rotate`/`scale` ile sallanır; `transform` sürüklemenindir, ikisi karışmasın.
- `?test=1` testlere `window.weather` açar ve beklemeleri kısaltır; `&rounds=2` turu kısaltır. Testler: `tests/crazy-weather.test.ts`, `tests/browser/crazy-weather.spec.ts`.

## Ses
Yalnız Supertonic 2, ses 5 (öğretmenin seçimi). 37 kaydın hepsi konuşma tanımadan geçti, kulakla dinlenmedi. Giriş ekranındaki "Computer-made voice" yazısı model lisansı gereğidir. torch 2.8.0 gerekir (yeni sürümde spacy açılmıyor), scipy ayrıca kurulur.

## Üretim
```
cd scripts/art/crazy-weather                         # bpy 5.x, numpy, scipy, pillow
python kids.py /is/kids 1 20                         # 68 katman; bitenler atlanır; dördüncü değer ad süzer
TITAN=titan.ttf python hill.py /is/hill logo - 1300 28   # cock - 560 32, pole - 260 32, ice - 700 24
python hill.py /is/hill snow wide 2400 16            # autumn/snow × wide/tall (tall 1200)
python pack.py /is/kids /is/hill ../../../games/crazy-weather/img
python sounds.py ../../../games/crazy-weather/sound
python ../../voices/crazy_weather.py /is/ses record  # sonra pack ../../../games/crazy-weather/voice
CHROMIUM_PATH=... node scripts/art/crazy-weather/preview.mjs http://127.0.0.1:4173 games/crazy-weather   # depo kökünde
```

## Kalanlar
Öğretmenin görüşü; gerçek telefon ve akıllı tahtada deneme. Sonra: beş sahne, 17 yeni kıyafet (T-shirt, jeans, shoes çizimi hazır ama askı resmi yok), Read, Clues ve Storm race kipleri, iki takım, albüm. Yayından önce: `home/games.json`, `home/search.json`, paylaşım resmi.
