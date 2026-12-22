# Schoolyard Express — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. Kelimelerin kaynağı: `SOURCES.md`.

## Dosyalar
- `lesson.js`: sorular (öğretmen içeriği; oynanış için değiştirilmez).
- `rules.ts`: bütün oyun kuralları (parkur üretimi, çarpışma, puan, görev, harf/cümle bulmacası). Çizim ve ses bilmez; testi `tests/school-life.test.ts`.
- `main.js`: ekran, girişler, akış. `audio.js`: kodla üretilen efekt ve müzik. `world.js`: 3D sahne. `flat.js`: WebGL yoksa 2D görünüm.

## Oyun akışı
Soru → kapılar yaklaşır ve bekler (süre sınırı yok) → doğru cevapta kart kapıyı kırar → kısa sürüş → sonraki soru. Son sorudan sonra yıldız yağmuru turu.
- Sürüş sırası: karışık, bulmaca, karışık, yıldız yağmuru, bulmaca, zıplama.
- Hızlı cevap 3/2/1 yıldız; art arda 3/6/10 doğruda ×2/×3/×4. Yavaş okuyan ceza almaz.
- Yanlış yapılan soru dört kart sonra bir kez daha gelir (+5 yıldız). Madalya yalnız ilk denemelere bakar.
- Turbo çubuğu dolunca bir sonraki sürüşte engeller kırılır, yıldızlar ikiye katlanır.
- Kutular: mıknatıs, kalkan, çift yıldız, +15. Engele çarpınca en çok 3 yıldız gider.
- Bulmacalar yalnız ünitenin kelime ve cümlelerini kullanır; kutlama adlarında bulmaca yoktur.
- Hız: Easy / Fast / Turbo / Quiz only. Cihazda "hareketi azalt" açıksa Quiz only seçili gelir.

## Dikkat
- Ayarlar `rules.ts` başındaki `PACES` tablosunda. Parkur kuralı değişirse test, her parkurun çarpmadan bitebildiğini doğrular.
- Rekor yalnız açık sayfada tutulur; öğrenci verisi kaydedilmez.
- `mat.freeze()` sonrası ortak malzemenin rengi değişmez; yeni renk için köşe rengi kullanın.
- Gerçek telefon ve akıllı tahtada denenmedi.
