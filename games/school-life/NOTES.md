# Schoolyard Express — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. Sorular ortak kelime bankasından gelir (`docs/WORD_BANK.md`).

## Dosyalar
- `source.js`: ünite seçimi, bankadan yükleme, haritadaki Türkçe notlar. `course.ts`: üniteyi bölümlere ve soru kartlarına çevirir.
- `lesson.js`: yalnız yedek liste (2. sınıf 1. ünite). Onaylı ünite yoksa ya da PHP çalışmıyorsa kullanılır.
- `rules.ts`: bütün oyun kuralları (parkur üretimi, çarpışma, puan, görev, harf/cümle bulmacası). Çizim ve ses bilmez; testi `tests/school-life.test.ts`.
- `main.js`: ekran, girişler, akış. `audio.js`: kodla üretilen efekt ve müzik. `world.js`: 3D sahne. `flat.js`: WebGL yoksa 2D görünüm.
- `themes.js`: beş bölümün manzarası ve engel görünümleri. `kit.js`: model takımı (`glow` ışıklı parça). `driver.js`: kartlar, şapkalar, Rocky, yolcular.
- `menu.js`: harita ve garaj. `teams.js`: iki takım yarışı. `save.js`: cihazdaki ilerleme.

## Oyun akışı
Soru → kapılar yaklaşır ve bekler (süre sınırı yok) → doğru cevapta kart kapıyı kırar → kısa sürüş → sonraki soru. Son sorudan sonra Rocky ile son yarış.
- Sürüş sırası: karışık, bulmaca, karışık, yıldız yağmuru, bulmaca, zıplama.
- Hızlı cevap 3/2/1 yıldız; art arda 3/6/10 doğruda ×2/×3/×4. Yavaş okuyan ceza almaz.
- Yanlış yapılan soru dört kart sonra bir kez daha gelir (+5 yıldız). Madalya yalnız ilk denemelere bakar.
- Turbo çubuğu dolunca bir sonraki sürüşte engeller kırılır, yıldızlar ikiye katlanır.
- Kutular: mıknatıs, kalkan, çift yıldız, +15. Engele çarpınca en çok 3 yıldız gider.
- Bulmacalar yalnız ünitenin kelime ve cümlelerini kullanır; kutlama adlarında bulmaca yoktur.
- Hız: Easy / Fast / Turbo / Quiz only. Cihazda "hareketi azalt" açıksa Quiz only seçili gelir.

## Kelime bankası
- Ünite haritanın üstünden seçilir; bağlantı da seçebilir: `?grade=3&unit=1`. Son oynanan ünite cihazda hatırlanır. `?drafts=1` onaysızları da gösterir.
- Kelime grupları sırasıyla ilk dört dünyaya dağılır: az kelimeli gruplar birleşir, büyükler bölünür. Cümleler hep Forest Trip'tedir. Az kelimeli ünitede bölüm sayısı azalır.
- Bir bölüm en çok 10, Grand Tour bölüm başına 8 kart sorar; "Play again" önce sorulmamış kelimeleri getirir.
- Soru ile cevap (`reply`) yalnız cevabın türü belliyse eşleşir (kim, nerede, kaç, hangi gün...: `kinds`). Diğer cümlelerde anlam sorulur. Amaç: iki seçenek birden doğru olmasın; test bütün üniteleri tarar.
- Kart: `kind` kelime/cümle, `theme` dünyası, `reply` cevap eşleştirmesi. Gün sıralama bulmacası yalnız yedi günün hepsi ünitedeyse çıkar.
- Madalyalar ünite başına saklanır (`units: {"3-1": [..]}`); yıldız, kart ve şapkalar ortaktır. Eski kayıt 2-1 ünitesine aktarılır.

## Bölümler
Konu sütunu 2. sınıf 1. ünite içindir; diğer ünitelerde bankadaki gruplar gelir.

| Bölüm | Konu | Özelliği |
|---|---|---|
| School Street | People | Özgün sokak |
| Inside the School | Places | Kapılar sınıf kapısı; kelime tabelada görünür |
| Sky Week | Days | Yol boşlukları, gün sıralama bulmacası, akşam oluşu |
| Festival Night | Celebrations | Çok rampa, doğru cevapta havai fişek |
| Forest Trip | Let's talk | Doğru cevapta yolcu biner (+2 yıldız) |

Grand Tour bütün bölümlerden sorar ve konu değişince dünyayı değiştirir.
- Bölüm, önceki bitince açılır; haritadaki "Open all chapters" hepsini açar.
- Son yarış: fark 4; ilk denemede doğru cevap 1 kapatır, en çok 8 soru. Önce yanlış yapılan kelimeler gelir. "Quiz only" hızında yoktur. Kaybetmek yoktur.
- İki takım: kırmızı 1-2-3, mavi 8-9-0 tuşları ya da dokunma. Yanlış cevap 2 sn bekletir, her üçüncü seri doğru iki adımdır.
- Garaj eşikleri `rules.ts` içindeki `KARTS` ve `HATS`. Yıldız harcanmaz, toplam yıldızla açılır.
- Yeni bölüm eklemek: `CHAPTERS`, `bags`, `themes.js`, `flat.js` (`skins`), `menu.js` (`art`), `audio.js` (`songs`), `style.css` (gökyüzü).

## Dikkat
- Arka planı `sky.js` canvas'a çizer; CSS arka planına geri dönülmez. Vivaldi'nin koyu modu CSS renklerini ters çeviriyor, okul koridorunun sonu siyah görünüyordu (2026-12-23, öğretmenin telefonu). Kutu ve düğme renkleri o tarayıcıda koyu kalır ama okunur.
- Ayarlar `rules.ts` başındaki `PACES` tablosunda. Parkur kuralı değişirse test, her parkurun çarpmadan bitebildiğini doğrular.
- İlerleme `localStorage` içinde `schoolyard-express` anahtarındadır; isim ya da öğrenci verisi yoktur. Ortak tahtada bütün sınıf aynı ilerlemeyi görür.
- Gerçek telefon ve akıllı tahtada denenmedi.

Menüdeki ev düğmesi / "All games" bağlantısı (`#site`) gelinen sayfaya döner: oyun listesi ya da ünite (`homeUrl`, AG-054).
