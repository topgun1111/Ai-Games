# Yazdırılabilir kartlar ve çalışma kâğıdı (örnek, sitede değil)

4. sınıf 4. ünite örneği; öğretmen onaylayınca bütün ünitelere genişler. Betikler şimdilik `/tmp` yollarıyla çalışır.

1. Kendi çizimlerimiz baskı boyutunda: `scripts/art` kopyalanır, `words/wk.py` içindeki `start(... 440 ... 22)` yerine `1100` ve `30` yazılır, `only=` ile ünitenin resimleri `/tmp/hd` klasörüne çizilir (iki çekirdekte resim başına yaklaşık 1 dakika).
2. Emojili kelimeler: `npm pack @iconify-json/fluent-emoji` (`/tmp/em`), sonra `emoji.mjs`. Aynı Microsoft Fluent çizimlerinin vektör hâli.
3. `sample.py` sayfaları (HTML), `pdf.mjs` PDF'leri yapar. `pip install segno pillow` gerekir. Sayfadan taşan yer varsa `pdf.mjs` sayıyı yazar; hepsi 0 olmalıdır.

`menu/mockup.py`: üst ve yan menü önerisinin resmi.
