# Crazy Weather — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-082 (3. sınıf) ve AG-086 (2. sınıf), 2026-12-31. Yalnız Türkiye tarafı: 2. ve 3. sınıf, 3. ünite (Personal Life). `?grade=2|3` sınıfı seçer; girişte değiştirilebilir. Ad geçicidir, öğretmen değiştirebilir (`index.html`, `game.json`, `hill.py` içindeki `logo`).

## Oyun
- Okulun rüzgâr horozu bozulur, hava bir anda değişir. Can ve Elif altı yerden geçer: School morning, Rainy road, Windy playground, Snowy hill, Beach (sonunda "It's snowing in summer!"), Rainbow party ve gece. Ünitenin **29 kıyafetinin hepsi** sorulur (test denetler); tam gün 49 giydirme, tek yer 5–10.
- **Listen:** cümle duyulur, askıdan resim seçilir. **Read:** askıda yazılı kelime vardır, cümlede kelimenin yeri boştur. **Storm race:** her soruda başka hava, süre 15 ya da 8 saniye; yanlış 3 saniye götürür. Hepsi tek kişi ya da iki takım.
- Yanlış havanın giysisi giyilir ve komik sonuç verir: karda buz, sıcakta ter, yağmurda su, rüzgârda uçar, okulda ve şenlikte güldürür. Havaya uygun ama istenmeyen parçanın yalnız adı söylenir. İki yanlıştan sonra doğrusu parlar.
- Her yerin başında duygu sorusu ("Is he happy or tired?"), rüzgârlı bahçede "Whose jacket is this?", her yerin sonunda fotoğraf ve "He's wearing ..." cümleleri; sonda albüm.

## 2. sınıf (AG-086)
- Bütün içerik `grade2.ts` içindedir (`GRADE2`); akış, çizim ve kipler ortaktır. Ünitenin **17 kıyafetinin hepsi** sorulur; tam gün 45 giydirme, yedi bölüm. Gece yoktur (pijama 3. sınıf kelimesidir), son yer doğum günüdür.
- Yalnız 2. sınıfın sözcükleri ve kalıpları (test denetler): "Can you pass my coat, please?", "Where is my hat?", giyince "I've got a coat.", her yerin başında "How's the weather?", sonunda "What colour is his cap?". "Wear" ve "put on" geçmez. Cümleler bankadaki kalıplara uyar ama tek tek bankada yoktur; öğretmene söylendi.
- Çocuklar kendileri konuşur: aynı ses biraz ince çalınır. Şapka ile kasket, palto ile ceket, bot ile ayakkabı doğru cevapken aynı askıda durmaz (`TWIN`).
- Yeni çizimler: kasket, gözlük, şemsiye ve askıdaki pantolon (`img/grade2.webp`, `grade2-items.webp`, `grade2.json`). Şemsiyeyi dıştaki el tutar; kolun açısı `stage.ts` içinde `HOLD`. Hava resimleri `games/hot-or-cold/img/sky.webp`.
- Ses `voice/grade2.mp3`: 117 kayıt, yalnız 2. sınıf seçilince iner.

## Kararlar
- Öğretmen (2026-12-31): bütün kıyafetler, olabildiğince çok kelime, müfredat dışına çıkma, HD grafik, ses Supertonic 2 ses 5. "My hands are cold!", "My feet are cold!", "It's snowing in summer!" cümlelerini onayladı.
- Clues ayrı kip değildir: ipuçları Listen ve Read içindedir ("My feet are cold!"). İpucuna uyan başka parça o soruda askıda durmaz (`ALSO`).
- `ONLY`: shirt, tie, belt yalnız Can'ın; uniform, socks, skirt, dress, necklace, earring yalnız Elif'in çizimidir.

## Dosyalar
- `rules.ts` bütün içerik: `ITEMS`, `wear()` (bir parça ötekileri nasıl değiştirir), `PHASES` (yer, hava, cümleler, sıra, komik kaçanlar), `plan`, `race`, `LINES`. Yeni cümle buraya yazılır; ses aracı ve test onu buradan okur. Node bu dosyayı doğrudan çalıştırır: yalnız silinebilir TypeScript yazılır (enum yok).
- `stage.ts` çizim: `kid()` katman sırası, `sky()` güneş, gökkuşağı, ay; `weather()` yağmur, sis, rüzgâr. `main.ts` akış ve yerleşim. `audio.ts` ses. Ortak efektler `games/achoo/sound` klasöründendir.
- Çocuğun birimi başının yarıçapıdır; ayak tabanı 0, başın merkezi 3,2. Yeni kıyafet: `kids.py` içinde çizim ve `lay(...)`, askı resmi `item(...)`, `rules.ts` içinde `ITEMS`, kolluysa `kid()` içinde `sleeve`.
- Askıdaki ürün CSS'te `rotate`/`scale` ile sallanır; `transform` sürüklemenindir, ikisi karışmasın.
- `?test=1` testlere `window.weather` açar, beklemeleri kısaltır, süreyi durdurur; `&rounds=2` turu kısaltır. Testler: `tests/crazy-weather.test.ts`, `tests/browser/crazy-weather.spec.ts`.

## Ses
Yalnız Supertonic 2, ses 5. 131 kaydın hepsi konuşma tanımadan geçti, kulakla dinlenmedi. Can'ın ve Elif'in adı okunuşuyla söyletildi (`AS`). Giriş ekranındaki "Computer-made voice" yazısı model lisansı gereğidir. Kurulum docs/SOUND.md; ayrıca torch 2.8.0 (yenisinde spacy açılmıyor) ve scipy gerekir. Bir kaydı yenilemek için `record "Cümle."`.

## Üretim
```
cd scripts/art/crazy-weather                         # bpy 5.x, numpy, scipy, pillow
python kids.py /is/kids 1 20                         # 140 katman, 2 çekirdekte yaklaşık 40 dk; bitenler atlanır; dördüncü değer ad süzer
TITAN=titan.ttf python hill.py /is/hill logo - 1300 28   # cock - 560 32, pole - 260 32, ice - 700 24
python hill.py /is/hill school wide 2400 12          # autumn snow school rain windy beach party night × wide/tall (tall 1200); her çekimden sonra
cp /is/hill/wide.json /is/hill/school-wide.json      # horozun yeri her yerde başkadır
python pack.py /is/kids /is/hill ../../../games/crazy-weather/img
python sounds.py ../../../games/crazy-weather/sound
python ../../voices/crazy_weather.py /is/ses record  # sonra pack ../../../games/crazy-weather/voice
python grade2.py draw /is/g2                         # 2. sınıfın eşyaları, yaklaşık 3 dk; sonra grade2.py pack /is/g2 ../../../games/crazy-weather/img
python ../../voices/crazy_weather.py /is/ses2 record grade2   # sonra pack ../../../games/crazy-weather/voice grade2
CHROMIUM_PATH=... node scripts/art/crazy-weather/preview.mjs http://127.0.0.1:4173 games/crazy-weather   # depo kökünde; sonra python scripts/art/share.py
```

## Kalanlar
Gerçek telefon ve akıllı tahtada deneme, kayıtları kulakla dinleme, öğretmenin görüşü. Karakterler, kıyafetler ve hava Weather Wizard oyununda da kullanılabilir.
