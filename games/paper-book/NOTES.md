# The Paper Book — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-098. Yalnız dünya oyunudur (okuma); ekranda Türkçe yoktur.

## Oyun
- Açılan kâğıt kitap: 2 bölüm (The Forest, The Sea), 8'er sayfa. Çocuk cümleyi okur, üç şeyden doğrusuna dokunur. Yanlışta komik bir olay olur, sonra "Read again" ile aynı sayfa yeniden açılır.
- Üç okuma seviyesi: Short (bir cümle), Longer (iki cümle), A story (ipuçlu kısa metin; cevabı açıkça söylemez, test bunu denetler).
- İlk denemede bilinen sayfa altın yıldız. İki yanlıştan sonra yalnız doğru şey kıpırdar.
- "Read to me" her sayfayı okur; kulak düğmesi ve boşluk tuşu cümleyi bir kez okur. 1-3 tuşları soldan sağa seçer.
- Graphics auto/high/low: auto, oyun yavaşlarsa low'a geçer. Ayarlar `paper-book-world` adıyla saklanır.

## Dosyalar
- `story.json` bütün metinler ve doğru cevaplar. Metin değişirse ses yeniden kaydedilir.
- `paper.js` three.js sahnesi: `cut` ince kâğıt parça, `bake` parçaları tek modelde toplar, `showPage` sayfayı çevirir ve açar. `cast.js` hayvanlar ve eşyalar, `pip.js` farenin hareketleri, `forest.js` / `sea.js` sayfalar (`build()` → `hits` dokunulan yerler, `on` ne olacağı), `cover.js` kapak, `sound.js` ses, `main.js` akış ve menü.
- Testler: `tests/paper-book.test.ts`, `tests/browser/paper-book.spec.ts`. `?test=1` `window.paperBook` açar.

## Görsel ve ses üretimi
- Ön sayfa resmi: `scripts/art/paper-book/preview.mjs`, sonra `scripts/art/share.py`. Havuz kelimelerinin resimleri: `words.html` + `shoot.mjs`.
- Efektler: `scripts/art/paper-book/sounds1.py`, `sounds2.py` (`out/` içine wav yazar; `fx.mp3` bunların arka arkaya eklenmişidir, yerleri `fx.json` içinde saniye olarak [başlangıç, uzunluk]). Kayıt alınmış ses yoktur, hepsi hesapla üretildi.
- Seslendirme: Supertonic 2, ses 5 (öğretmenin seçimi), `scripts/voices/paper_book.py KLASOR record` sonra `pack`. Giriş ekranındaki "Computer-made voice" yazısı lisans gereği kalmalı. Model kısa cümlenin ortasında durabiliyor; betik bunu kısaltır, çünkü "Don't … open" ters anlaşılır. 140 cümlenin hepsi iki ayrı konuşma tanımayla dinlendi.

## Yeni bölüm eklemek
`story.json` sayfaları, yeni bir bölüm dosyası, `main.js` içinde `CHAPTERS` ve `NAMES`, `index.html` içinde `#chapter` düğmesi, `home/games.json` ve `home/search.json` metinleri. `keep.chapter` ve bitiş ekranı iki bölüme göre yazılıdır. Yeni kelimeler `scripts/world/packs/paper-book.json` içine (resim ve sesle).
