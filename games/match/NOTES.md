# Match (inci avı) — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. "Word Match" geçici addır; adı öğretmen verir. Değişecek yerler: `index.html` (title ve h1) ile `game.json`.

## Dosyalar
- `rules.ts`: bütün kurallar (kelime seçimi, eşleşme, puan, sonar, rakip ahtapot, sandık cümlesi, dizilim). Ekran ve ses bilmez; testi `tests/match.test.ts`.
- `main.ts`: ekranlar ve akış. `view.ts`: istiridye ve yazı sığdırma. `stage.ts`: balık, kabarcık, parıltı. `audio.ts`: efekt, müzik, ses motoru.
- `img/`, `sound/`: üretilmiş dosyalar; elle değiştirilmez. Kaynakları `scripts/art/match/` içindedir.
- Tarayıcı testi: `tests/browser/match.spec.ts` (önce `npm run build`, PHP gerekir). `?test=1` testlere oyunun durumunu açar.

## Oyun
- Kelimeler bankadan gelir (`loadBank`, yalnız onaylı). Onaylı ünite yoksa öğretmene açıklama ve "Onaysız kelimelerle dene" düğmesi çıkar.
- Eşleşme: Türkçe, resim, dinleme, karışık. Resmi olmayan kelime Türkçesiyle gelir. Dinlemede yazılı kelime okunmaz.
- Aynı anlamlı, aynı yazılan ya da aynı resimli iki kelime aynı tahtaya konmaz. "Dive again" önce çıkmamış kelimeleri getirir.
- Eş bulan yeniden oynar. İnci: art arda 1, 2, 3; altın inci +2. Art arda üçüncü eş bir sonar kazandırır.
- Octo dört yanlışta bir iki kapalı istiridyeyi takas eder (menüden kapanır). Rakip olduğunda takas yapmaz; gördüğünün bir kısmını unutur, 3 inci öndeyse dikkati dağılır.
- Sonunda sandık: 3-7 kelimelik ünite cümlesi sıraya dizilir. 3 inci, her hatada bir eksik, en az 1. İki takımda her takıma bir cümle.
- Tek kişide denizyıldızı: deneme / eş sayısı 2'ye kadar 3, 3'e kadar 2, sonrası 1.
- Ayarlar `localStorage` içinde `word-match` anahtarındadır; öğrenci bilgisi yoktur.
- Görüntü kalitesi (ayar düğmesi): Auto, Low, Medium, High. Low küçük resimleri kullanır, ışık ve pervane durur; High bütün efektleri açar. Auto yavaşlıkta bir basamak iner ve bulduğu basamağı cihazda saklar. Kural ve kelimeler hepsinde aynıdır.
- Bütün resimler kayıpsız WebP'dir (öğretmenin kararı, 2026-12-23: görüntü sıkıştırılmaz). `pack.py` ve `pictures.py` böyle yazar.

## Görselleri ve sesleri yeniden üretmek
```
pip install bpy numpy scipy pillow opencv-python-headless      # Blender 5.3 (bpy), Python 3.13; ekran kartı gerekmez
cd scripts/art/match
python octopus.py R/octo; python clam.py R/clam; python props.py R/props; python seabed.py R/sea; python seabed_post.py R/sea R/sea
python pack.py R ../../../games/match/img
python sounds.py ../../../games/match/sound
```
İki çekirdekte yaklaşık bir saat. Sona `fast` eklenirse küçük deneme kareleri, `only=<ad>` ile tek parça üretilir.

## Kaynak ve lisans
Bütün sahne ve karakterler bu oyun için Blender koduyla modellendi. Sesler ve müzik koddan üretildi; hazır kayıt yoktur. Kelime sesleri: `docs/SOUND.md`. Kelime resimleri: Fluent Emoji, MIT (`bank/pictures/LICENSE.txt`). Yazı tipleri: Grandstander ve Andika, OFL 1.1.

## Dikkat
- `color-scheme: only light` kaldırılmaz: tarayıcının zorunlu koyu modu istiridyedeki yazıları beyaza çeviriyordu (2026-12-23, öğretmenin telefonu, Vivaldi). Vivaldi bu isteği dinlemediği için kelimeler canvas'a çizilir (`drawWord`) ve takım işaretleri resimdir; kapaktaki yazıyı CSS rengine geri döndürmeyin. Denemek için Chrome: `--blink-settings=forceDarkModeEnabled=true`.
- Akıllı tahta: Chrome/Edge 88 ya da Firefox 98 ve üstü gerekir. Ekran kartsız, 4 kat yavaşlatılmış 1920x1080 denemede 24 istiridyeyle 34 kare/sn (kalite kendiliğinden düştü).
- Gerçek telefon ve akıllı tahtada denenmedi; sesler kulakla değil ölçümle denetlendi.

Menüdeki ev düğmesi / "All games" bağlantısı (`#site`) gelinen sayfaya döner: oyun listesi ya da ünite (`homeUrl`, AG-054).
