# Hot or Cold? — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-083, 2026-12-31. Yalnız Türkiye tarafı: 3. sınıf 3. ünite (Personal Life). Adı öğretmen seçti (2026-12-31); önceki geçici adı Weather Switch idi. Dal eski adı taşır.
**Durum: bitti, yayında** (AG-083). Çocukları ve kıyafetleri Crazy Weather'ın kodu çizer (AG-082).

## Oyun
- Büyük çocuk ortada bir kıyafet giyer. Dört hava resminden biri seçilir; seçilen hava basılan karttan yayılıp arka planı değiştirir, sesi de başlar.
- 1. bölüm (Can): hava söylenir. "Put on your gloves! It's cold!" ya da "He's wearing his coat. It's snowing!" Kartlarda yazı yoktur.
- 2. bölüm (Elif): çoğunda hava söylenmez. "She's wearing her swimsuit. How is the weather today?" Kartlarda yazı da vardır.
- Yanlışta çarkın iflas sesi çalar, yanlış hava arkada kalır, çocuk ona yakalanır (`fateOf`: donar, titrer, terler, ıslanır, savrulur, siste kalır), kart söner, soru sürer. İki yanlıştan sonra doğrusu parlar.
- Son ekranda on hava serbestçe denenir. Bir tur 30 soru (`MAX`).

## Crazy Weather'dan kullanılanlar (kopyası yok)
`stage.ts` içindeki `kid()` ve `spr()` (çocuğu ve kıyafetleri o çizer), `newKid`, `rules.ts` içindeki `wear` ve `item`, `img/art.json`, `can/elif/all` sayfaları, sonbahar ve kar arka planları, `music, wind, teeth, freeze, crack`, yazı tipi. Ayrıca `games/wheel/sound/bankrupt.mp3` ve `games/achoo/sound`. Bir ad değişirse `tests/hot-or-cold.test.ts` söyler.

## Kıyafetler
Havayla ilgili 17 kıyafet (`rules.ts`, `CLOTHES`). Resmi `art.json` içinde olan kendiliğinden girer (`ready()`); test hepsinin girdiğini denetler. Giydirme Crazy Weather'ın `wear()` kuralıyladır; günlük kıyafet tişört, kot ve ayakkabıdır (`DAILY`). Sandalet görünsün diye şortla giyilir. Bakmak için `?test=1` ile `window.weather.pose('raining','raincoat','can')`.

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
Dağdaki beyaz leke: `peak()` dağının düz yüzü güneşi yansıtıyor; `village.py` içindeki `matte()` kapatır.

## Denenmedi
Gerçek telefon ve akıllı tahta; sesler kulakla dinlenmedi.
