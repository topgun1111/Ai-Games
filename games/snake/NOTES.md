# Word Snake — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. Öğretmenin kendi 2D oyununun (golkent.gamer.gd/game/snake) 3D hâlidir; ad ve klasör oradan gelir.

## Dosyalar
- `rules.ts`: bütün kurallar (hareket, yeme, puan, kelime seçimi). Ekran ve ses bilmez; testi `tests/snake.test.ts`.
- `main.ts`: ekranlar, kumanda, kamera, kare döngüsü. `scene.ts`: motor, ışık, gölge, kalite basamakları (`LEVEL`) ve dünyalar (`LOOK`).
- `steering.ts`: fare, parmak ve çubuktaki el titremesini süzer (`Aim`).
- `jungle.ts`: zemin, ot, bitkiler, taşlar, ateş. `snake.ts`: gövde ve baş. `things.ts`: meyve, böğürtlen, tırtıl, mıknatıs, kelebek. `fx.ts`: parçacıklar. `label.ts`: meyve etiketi. `assets.ts`: dosya okuma. `audio.ts`: ses.
- `art/`, `sound/`: üretilmiş dosyalar; elle değiştirilmez. Kaynakları `scripts/art/snake/` (README orada).
- Tarayıcı testi: `tests/browser/snake.spec.ts` (önce `npm run build`, PHP gerekir). `?test=1` testlere `window.__snake` açar; `?quality=`, `?theme=`, `?skin=` deneme içindir.

## Oyun
- Üstteki İngilizce kelime okunur; doğru etiketli meyve yenir. Doğru 100 × kombo (en çok 5), yanlış −50 ve 2 sn sersemlik, böğürtlen 10, tırtıl 20, mıknatıs 7 sn.
- Etiket kipi: Türkçe, resim, İngilizce (üstte Türkçesi yazar, kelime yenince okunur), dinleme (kelime yazmaz; etiket resimdir). Resmi olmayan kelime Türkçesiyle gelir.
- Aynı anlamlı, aynı yazılan ya da resmi benzeyen iki kelime aynı anda tahtada olmaz (`together`; benzerlik listesi `games/wheel/alike.ts`).
- Yanlış yapılan kelime sonuç ekranında "Practise these again" altında çıkar. Kelimeye dokununca okunur.
- Mavi kelebek 5 sn sonra ya da yanlıştan hemen sonra doğru meyveye götürür (ayarlardan değişir).
- Yılan duvara ve kayaya çarpınca ölmez, kenarından kayar; kendi üstünden geçerken tırmanır.
- Kumanda: fare imleci (basılı tutunca hızlanır), telefonda parmakla çubuk, büyük dokunmatik ekranda parmağı izler, klavyede oklar ve boşluk.
- Kumanda yumuşatıldı (2026-12-28, öğretmen "çok hassas" dedi). Ayar yerleri: `rules.ts` `TURN` (en hızlı dönüş), `EASE`, `SMOOTH`; `steering.ts` `NEAR`, `STICK_DEAD` ve süzme hızları. `TURN` düşürülürse yılan yanındaki meyvenin çevresinde dolanabilir; keskin dönüşte yavaşlaması bunun içindir.
- Yalnız bu cihazda (`localStorage`, `word-snake`): ayarlar ve ünite başına en iyi puan. İsim sorulmaz; eski oyundaki isimli skor listesi bilerek yoktur (AGENTS.md: öğrenci bilgisi tutulmaz).

## Görüntü
- Kamera sabittir: `overview()` bütün meydanı üstteki yazı alanının altına sığdırır (yılanı izlemez). Küçük ekranda meyve, böğürtlen ve tırtıllar 1,5 kata kadar büyür (`Game.size`); alan aynı kalır.
- Meyve ekranda küçükse üstündeki etiket gizlenir, aynısı ekran boyunda gösterilir (`tags()`).
- Meyve numaraları her turda 1'den başlar; `Things` yeni `Game` görünce bütün etiketleri yeniden çizer. Bu yapılmayınca "Play again" sonrası eski kelimeler kalıyordu (2026-12-26). Resim inmezse etikete emoji ya da yazı konur ve yeniden denenir.
- Babylon.js, WebGL 2 gerekir. Low, Medium, High, Ultra; Auto kare süresine bakıp basamak iner ve bulduğunu saklar. Low'da gerçek gölge yerine koyu leke vardır.
- Zemin tek büyük resimdir: 60 bin yaprak, taş ve yosun modelinin Blender'da tepeden çekimi. Ot canlıdır, yılan geçince yatar (`field` haritası).
- Oyunda güneydeki ağaç ve büyük yapraklar gizlenir (`Jungle.view`), yoksa telefonda önü kapatır.
- `thinInstanceCount` hiç 0 yapılmaz: 0 iken derlenen gölgelendirici kopya rengini tanımıyor, tırtıllar beyaz kalıyordu.
- Resimler kayıpsız WebP'dir; yalnız 4096 px zemin ve gökyüzü yüksek kaliteli kayıplıdır (kayıpsız hâli yaklaşık 28 MB).

## Denenmedi
Gerçek telefon, akıllı tahta ve ekran kartlı bilgisayarda hız ölçülmedi (burada ekran kartı yok). Sesler kulakla değil ölçümle denetlendi.

## Kaynak ve lisans
Bütün modeller, dokular, sesler ve müzik bu oyun için koddan üretildi. Yazı tipi: Sansita, OFL 1.1 (`fonts/OFL.txt`). Kelime resimleri ve sesleri ortak bankadan gelir.
