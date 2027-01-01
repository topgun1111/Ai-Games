# Yazdırılabilir kartlar ve çalışma kâğıdı

İlk paket: 4. sınıf 4. ünite. Betikler şimdilik `/tmp` yollarıyla çalışır; çıkan PDF'ler ve 1000x1414 sayfa resimleri ve 360x509 küçükleri (`-kucuk.webp`) `print/g4u4/` klasörüne, metinleri `print/print.json` dosyasına girer. Adresler: docs/ADDRESSES.md

1. Kendi çizimlerimiz baskı boyutunda: `scripts/art` kopyalanır, `words/wk.py` içindeki `start(... 440 ... 22)` yerine `1100` ve `30` yazılır, `only=` ile ünitenin resimleri `/tmp/hd` klasörüne çizilir (iki çekirdekte resim başına yaklaşık 1 dakika).
2. Emojili kelimeler: `npm pack @iconify-json/fluent-emoji` (`/tmp/em`), sonra `emoji.mjs`. Aynı Microsoft Fluent çizimlerinin vektör hâli.
3. `make.py` kartları, `sheets.py` çalışma paketini (9 etkinlik, öğretmen sayfası, cevap anahtarı) HTML olarak yazar; `pdf.mjs` PDF yapar. `pip install segno pillow` gerekir. Sayfadan taşan yer varsa `pdf.mjs` sayıyı yazar; hepsi 0 olmalıdır.

`menu/mockup.py`: üst ve yan menü önerisinin resmi.

## Öğretmenin istekleri (1 Ocak 2027)
- Sayıdan çok kalite: gerçek bir öğretmenin derste kullanacağı sayfalar. Her sayfada tek iş, büyük yazı.
- Her sayfanın altında büyük ve kırmızı site adresi, yanında karekod.
- Kartlar ve kâğıtlar sitede ayrı bir menüde durur.
- Karekod kâğıda basılır, içindeki adres hiç değişmez. Dinleme sayfasının karekodu `dinleme/` adresidir; ses kaydı sonradan eklenirse eski kâğıtlar da çalışır.

## 2. sınıf paketleri (AG-099)
Ortak parçalar `lib.py` içinde; her ünitenin kendi dosyası vardır (`g2u1.py`). Sıra:
1. `scripts/art` → `/tmp/art`; `wk.py` içinde `440 ... 22` yerine `800` ve `24` yazın (50 mm için yeter, resim başına yaklaşık 40 sn), resimleri `/tmp/hd` klasörüne çizin. Okul resimleri: `m_school.py`.
2. `npm pack @iconify-json/fluent-emoji` → `/tmp/em`; `node emoji2.mjs ad ad ...`
3. `python3 g2u1.py && node pdf2.mjs g2u1` → `/tmp/print/g2u1/*.pdf`. Çizilmemiş resim varsa sitedeki küçüğünü kullanır ve "taslak resim" diye yazar; yayından önce liste boş olmalı.

2. sınıf kuralları (TYMM): öğrenci kelime ve kısa cümleyi örnekten kopyalar, resim etiketler; uzun yazma yok. Her ünitede programın sesleri (1. ünite: a, b), dinleme, konuşma ve ünite sonu görevi bulunur. Aynı resim iki kelimede kullanılmaz (lunch hall / canteen).
