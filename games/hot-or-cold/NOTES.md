# Hot or Cold? — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-083, 2026-12-31. Yalnız Türkiye tarafı: 3. sınıf 3. ünite (Personal Life). Adı öğretmen seçti (2026-12-31); önceki geçici adı Weather Switch idi. Dal eski adı taşır.
**Durum: oynanıyor, yayında değil.** Dal `claude/AG-083-weather-switch`; `claude/AG-082-crazy-weather` dalının (46fa818) üstündedir. Crazy Weather ana dala girince yayınlanır.

## Oyun
- Büyük çocuk ortada bir kıyafet giyer. Dört hava resminden biri seçilir; seçilen hava basılan karttan yayılıp arka planı değiştirir, sesi de başlar.
- 1. bölüm (Can): hava söylenir. "Put on your gloves! It's cold!" ya da "He's wearing his coat. It's snowing!" Kartlarda yazı yoktur.
- 2. bölüm (Elif): çoğunda hava söylenmez. "She's wearing her swimsuit. How is the weather today?" Kartlarda yazı da vardır.
- Yanlışta çarkın iflas sesi çalar, yanlış hava arkada kalır, çocuk ona yakalanır (`fateOf`: donar, titrer, terler, ıslanır, savrulur, siste kalır), kart söner, soru sürer. İki yanlıştan sonra doğrusu parlar.
- Son ekranda on hava serbestçe denenir. Bugün bir tur 23 soru, en çok 24 (`MAX`).

## Crazy Weather'dan kullanılanlar (kopyası yok)
`stage.ts` içindeki `kid()` ve `spr()` (çocuğu ve kıyafetleri o çizer), `newKid`, `img/art.json`, `can/elif/all` sayfaları, sonbahar ve kar arka planları, `music, wind, teeth, freeze, crack`, yazı tipi. Ayrıca `games/wheel/sound/bankrupt.mp3` ve `games/achoo/sound`. Bir ad değişirse `tests/hot-or-cold.test.ts` söyler.

## Crazy Weather bitince yapılacaklar
1. Dalı güncel ana dalla birleştir. AG-082 tek kayıt olarak birleştirildiyse (squash) yalnız bu oyunun dosyalarını yeni dala taşı: `games/hot-or-cold`, `scripts/art/hot-or-cold`, `scripts/voices/hot_or_cold.py`, iki test dosyası, `home/games.json` ve `home/search.json` içindeki birer kayıt.
2. Yeni kıyafetler `art.json` içinde görününce oyuna kendiliğinden girer (`ready()`): raincoat, boots, jacket, sweatshirt, skirt, dress. Kuralları ve ses kayıtları hazır. Katman adı kıyafet adından farklıysa `rules.ts` içinde `layer` yaz. Yazlıklar `trial` alanından `on` listesine taşındıysa `main.ts` içindeki `SUMMER` boşaltılır. Her yeni kıyafete `window.weather.pose('raining','raincoat','can')` ile bak (`?test=1`).
3. Yağmur ve fırtına bugün yalnız yanlış seçenek olarak çıkar; raincoat ve boots gelince doğru cevap da olur.
4. `npx vitest run`, `npm run build`, `npx playwright test tests/browser/hot-or-cold.spec.ts`; sonra PR ve yayın.

## Ses
Supertonic 2, ses 5. 65 kaydın hepsi konuşma tanımadan geçti, kulakla dinlenmedi. Model "wearing" sözcüğünü sık yuttuğu için o cümleler `clear()` ile doğru duyulana kadar denenir. Giriş ekranındaki "Computer-made voice" yazısı model lisansı gereğidir. Python 3.12 gerekir (3.13'te spacy kurulmuyor).

## Üretim
```
cd scripts/art/hot-or-cold                       # bpy 5.x, numpy, scipy, pillow
python village.py /is/koy summer wide 2400 16       # summer/rain × wide/tall (tall 1200); yaklaşık 3-5 dk
python sky.py /is/hava 400 24                       # on hava resmi ve iki bulut
TITAN=titan.ttf python logo.py /is/hava 1300 20     # ad değişirse ROWS
python pack.py /is/hava /is/koy ../../../games/hot-or-cold/img
python sounds.py ../../../games/hot-or-cold/sound
python ../../voices/hot_or_cold.py /is/ses record   # sonra: pack ../../../games/hot-or-cold/voice
CHROMIUM_PATH=... node scripts/art/hot-or-cold/preview.mjs http://127.0.0.1:4173 games/hot-or-cold   # depo kökünde; sonra share.py
```
Dağdaki beyaz leke: `peak()` dağının düz yüzü güneşi yansıtıyor; `village.py` içindeki `matte()` kapatır. Crazy Weather'ın `autumn-tall` resminde leke hâlâ var.

## Denenmedi
Gerçek telefon ve akıllı tahta; sesler kulakla dinlenmedi.
