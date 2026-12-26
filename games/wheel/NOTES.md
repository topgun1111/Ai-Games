# Word Wheel (çark) — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. Öğretmenin eski "bilgi" çark oyununun yeniden yapılmış hâlidir (AG-029, 2026-12-24). Eski oyunun kendi soru dosyaları kullanılmaz; bütün sorular İngilizcedir ve kelime bankasından üretilir.

## Dosyalar
- `rules.ts`: çark dilimleri, sıra, puan ve soru üretimi. Ekran ve ses bilmez; testi `tests/wheel.test.ts`.
- `alike.ts`: aynı soruda yan yana gelmeyecek benzer kelimeler ("big / large"). Öğretmen iki doğru cevap bulursa buraya bir satır eklenir.
- `main.ts`: ekranlar ve akış. `wheel.ts`: çarkın çizimi, dönüşü ve ibre. `audio.ts`: efekt, müzik, ses motoru.
- `img/`, `sound/`: hazır dosyalar; elle değiştirilmez. Kaynakları `scripts/art/wheel/` içindedir.
- Tarayıcı testi: `tests/browser/wheel.spec.ts` (önce `npm run build`, PHP gerekir). `?test=1` testlere oyunun durumunu açar ve çarkı hızlandırır.

## Oyun
- İki SPIN düğmesi vardır (`#spin-left`, `#spin-right`): çarkın sol ve sağ alt köşesinde. İki takımlı oyunda soldaki kırmızı, sağdaki mavi takımındır; sırası gelmeyenin düğmesi çalışmaz (öğretmen, 2026-12-26). Tek kişide ve 3-4 takımda ikisi de aynı işi yapar. `main.ts` içindeki `layout()` çarkı düğmelere değmeyecek boyda tutar.
- Tek kişilik oyun ("1 player", AG-033): 3 can, en çok 20 çevirme (`rules.ts` içindeki `SOLO`). Yanlış cevap, süre bitmesi ve LOSE A TURN bir can götürür; BANKRUPT yalnız puanı siler. Rekor, oyun boyunca ulaşılan en yüksek puandır; ünite ve soru türü başına saklanır.
- 2-4 takım, takım başına 4, 6 ya da 10 hak. Süre: yok, 20 ya da 40 saniye.
- Puan dilimi: soru o puandadır. Doğruysa puan eklenir; doğru ya da yanlış, sıra geçer. Doğruda kendiliğinden ilerler, yanlışta "Next" beklenir.
- BONUS puanı ikiye katlar, hak harcamaz ve takım yeniden çevirir. BANKRUPT puanı sıfırlar, LOSE A TURN hakkı götürür. Puanı 0 olan takıma BONUS ve BANKRUPT gelmez. 10000 çok seyrektir. Olasılıklar `SLICES` içindeki `weight` değerleridir.
- Soru türleri: resme bak kelimeyi seç, dinle resmi bul, kelimeyi oku resmi bul, boşluğu doldur, soruya cevap seç. Menüden karışık, resimli, dinleme ya da cümle seçilir.
- Aynı kelime, deste bitmeden yeniden sorulmaz. Yanlışlar sonuç ekranında resmi ve sesiyle listelenir.
- Ayarlar `localStorage` içinde `word-wheel` anahtarındadır. Tek kişilik rekor da (`best`) burada, adsız ve yalnız o cihazda durur. Öğrenci adı, sınıf listesi ya da kişiye bağlı puan kaydı YOKTUR; bu depoya da konmaz.
- Görüntü kalitesi Auto, Low, High. Auto, çark saniyede 24 karenin altında dönerse Low'a iner ve cihazda saklar.
- Klavye: boşluk çevirir, 1-4 seçenek seçer.

## Görselleri ve sesleri yeniden üretmek
```
pip install bpy numpy scipy pillow
cd scripts/art/wheel
python stage.py R/stage; python pack.py R/stage ../../../games/wheel/img
python sounds.py ../../../games/wheel/sound
```

## Kaynak ve lisans
Çark, levhalar, konfeti ve çark sesleri (tick, spin_start, win, big_win, bonus, bankrupt, lose_turn, confetti) öğretmenin eski oyunundandır; Blender ve kodla üretilmiştir. Eski oyunun müzik dosyaları lisansı bilinmediği için alınmadı; müzik koddan üretildi. Sahne ve dört takım çocuğu bu oyun için modellendi. Kelime resimleri: `bank/pictures/LICENSE.txt`. Yazı tipleri: Lilita One ve Andika, OFL 1.1.

## Dikkat
- Yazılar koyu ahşap üstünde krem renktir ve açık zeminler resimdir; tarayıcının zorunlu koyu modunda da okunur (forceDarkModeEnabled ile denendi). Açık renkli CSS zemini eklemeyin.
- 36 ünitede üretilen sorularla 360x640, 844x390 ve 1366x768 ekranda taşma denetlendi.
- Ekran kartsız 1920x1080 denemede High 37 kare/sn; dört kat yavaşlatılmış işlemcide High 10, Low 29 kare/sn. Gerçek telefon ve akıllı tahtada denenmedi; sesler kulakla değil ölçümle denetlendi.
- Ses yüksekliği (2026-12-24, öğretmen kısık buldu): çalışan oyundan kaydedilip ölçüldü. Kelime sesi -23'ten yaklaşık -15'e, müzik -32'den -23 LUFS'a çıktı. Efekt düzeltmeleri `audio.ts` içindeki `TRIM` tablosundadır.

Menüdeki ev düğmesi / "All games" bağlantısı (`#site`) gelinen sayfaya döner: oyun listesi ya da ünite (`homeUrl`, AG-054).
