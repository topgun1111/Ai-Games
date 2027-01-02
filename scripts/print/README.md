# Yazdırılabilir kartlar ve çalışma kâğıdı

İlk paket: 4. sınıf 4. ünite. Betikler şimdilik `/tmp` yollarıyla çalışır; çıkan PDF'ler ve 1000x1414 sayfa resimleri ve 360x509 küçükleri (`-kucuk.webp`) `print/g4u4/` klasörüne, metinleri `print/print.json` dosyasına girer. Adresler: docs/ADDRESSES.md

1. Kendi çizimlerimiz baskı boyutunda: `scripts/art` kopyalanır, `words/wk.py` içindeki `start(... 440 ... 22)` yerine `1100` ve `30` yazılır, `only=` ile ünitenin resimleri `/tmp/hd` klasörüne çizilir (iki çekirdekte resim başına yaklaşık 1 dakika).
2. Emojili kelimeler: `npm pack @iconify-json/fluent-emoji` (`/tmp/em`), sonra `emoji.mjs`. Aynı Microsoft Fluent çizimlerinin vektör hâli.
3. `make.py` kartları, `sheets.py` çalışma paketini (9 etkinlik, öğretmen sayfası, cevap anahtarı) HTML olarak yazar; `pdf.mjs` PDF yapar. `pip install segno pillow` gerekir. Sayfadan taşan yer varsa `pdf.mjs` sayıyı yazar; hepsi 0 olmalıdır.

Yeni ünite siteye girerken Pinterest pinleri de çizilir: docs/PINTEREST.md

`menu/mockup.py`: üst ve yan menü önerisinin resmi.

## Öğretmenin istekleri (1 Ocak 2027)
- Sayıdan çok kalite: gerçek bir öğretmenin derste kullanacağı sayfalar. Her sayfada tek iş, büyük yazı. (2 Ocak 2027'de değişti: aşağıdaki "Dolu sayfalar".)
- Her sayfanın altında büyük ve kırmızı site adresi, yanında karekod.
- Kartlar ve kâğıtlar sitede ayrı bir menüde durur.
- Karekod kâğıda basılır, içindeki adres hiç değişmez. Dinleme sayfasının karekodu `dinleme/` adresidir; ses kaydı sonradan eklenirse eski kâğıtlar da çalışır.

## 2. sınıf paketleri (AG-099)
Ortak parçalar `lib.py` içinde; her ünitenin kendi dosyası vardır (`g2u1.py` … `g2u6.py`). Sıra:
1. `scripts/art` → `/tmp/art`; `wk.py` içinde `440 ... 22` yerine `680` ve `18` yazın (50 mm için yeter, resim başına yaklaşık 25 sn), resimleri `/tmp/hd` klasörüne çizin. Yalnız baskı için olanlar: `m_school.py`, `n_grade2.py` (tümü).
2. `npm pack @iconify-json/fluent-emoji` → `/tmp/em`; `node emoji2.mjs ad ad ...`. Boyama çizgileri: `npm pack @iconify-json/lucide @iconify-json/tabler` → `/tmp/lu`.
3. `python3 g2u1.py`; 2 ve 6. ünitede `node svgpng.mjs /tmp/print/g2u2/img n` (6: `zero`, `six`); `node pdf2.mjs g2u1`. Çizilmemiş resim varsa küçüğünü kullanır ve "taslak resim" diye yazar; yayından önce liste boş, `pdf2.mjs` çıktısında taşma 0 olmalı.
4. `python3 publish.py g2u1 ...`: PDF, sayfa resimleri ve `print/print.json`.

Kurallar (TYMM, 2. sınıf): öğrenci kelime ve kısa cümleyi örnekten kopyalar, resim etiketler; uzun yazma yok. Her ünitede programın sesleri (1: a b, 2: c d, 4: k-p ve o, 5: q-w, 6: u w x y z), dinleme, konuşma ve ünite sonu görevi vardır. 3. ünitenin harfleri (e-j) program sayfasında yazmıyor, aradaki harflerden çıkarıldı. Resim cümleye uymalı (renk, kişi, sayı); aynı resim iki kelimede kullanılmaz.

## 4. sınıf 5. ünite, My Day (AG-108)
`g4u5.py`, 2. sınıf paketleriyle aynı düzende ve sırayla: `python3 g4u5.py`, `node svgpng.mjs /tmp/print/g4u5/img clk` (saatler), `node pdf2.mjs g4u5`, `python3 publish.py g4u5`. Ek resim yoktur; `k_ela`, `k_efe`, `k_ada`, `k_can` `n_grade2.py` içindedir.
4. sınıf 2018 programındadır: bu ünitede yalnız tam saatler ve "I" ile cümleler vardır; buçuk, çeyrek ve "-s" takısı yoktur.

## Dolu sayfalar (AG-109, öğretmenin isteği, 2 Ocak 2027)
Yeni ünitelerde her sayfaya daha çok etkinlik sığar: 11 sayfa kalır, her sayfada A, B, C (gerekirse D) bölümleri vardır, yazı 14,5 punto. **Yeni ünitenin örneği `g4u3.py`** (32 etkinlik). `page(..., cls='ds')`, `part('A', başlık, Türkçesi)` ve `finish(K, etkinlik sayısı)` kullanılır; sitedeki yazılar bu sayıyı gösterir. Sayfa sonunda 15 mm'den çok boşluk kalmasın (`pdf2.mjs` yazar).
