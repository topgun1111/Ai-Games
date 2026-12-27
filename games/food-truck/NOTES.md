# Food Truck (yemek kamyonu) — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-051 (dal adı claude/AG-044-food-truck), 2026-12-25. Durum: **oynanabilir, denendi**; öğretmen henüz görmedi. Yalnız dünya sayfası (`?world=1`); ekranda Türkçe yoktur.

## Oyun
- 3B (Babylon.js). Oyuncu kamyonun içinden, servis penceresinden parka bakar. Müşteri gelir ve sipariş verir: "I'd like a hamburger with two tomatoes and one egg, please." Çocuk önce hamburger, sandwich ya da pancake seçer, malzemelere dokunur (ya da sürükler), yemek tabakta yığılır. Zil çalınca (ya da müşteriye dokununca) yemek gider. Soru ekranı yoktur; sipariş, işin kendisidir.
- Tek kişi 8, iki takım 10 müşteri. Gün sabahtan akşama döner, ampuller yanar; sonunda bütün müşteriler kamyonun önündeki masalarda yemek yer. Dokunulan müşteri siparişini yeniden söyler.
- Seviyeler: 1 `p-truck-one` ("with cheese"), 2 `p-truck-count` ve `p-truck-and` ("two tomatoes", "honey and bananas"), 3 `p-truck-two` ve `p-truck-no`. "but no onions" siparişinde yemek dolu gelir; istenmeyen malzeme hep üstündedir ve çıkarılır, istenenlerden biri bazen eksiktir. Arada içecek de istenir (`p-truck-drink`): ilk denemede doğruysa fazladan 1 puan.
- Doğruluk: sayı söylenmemişse o malzemeden bir ya da daha çok olur; söylenmişse tam o kadar olmalıdır. Söylenmeyen her şey yanlıştır. Yığından malzeme almak ceza değildir.
- Yanlış sipariş: müşteri "Sorry, that's not my order." der, yanlış malzemeler sallanır, cümle yeniden okunur. İki yanlıştan sonra gereken kaplar parlar, fazla malzeme kıpırdar, dinleme kipinde cümle yazılır. İlk denemede altın (2 puan), sonra gümüş (1 puan).
- İki takım: sırayla; yanlışta hak öteki takıma geçer, tabaktaki yemek kalır.
- "Listening only": cümle iki yanlıştan sonra yazılır. "ABC labels": kapların adları yazılır; kapalıyken kaba basılı tutunca adı görünür ve okunur.
- Klavye: ok tuşları kap seçer, Enter koyar, Backspace en üsttekini alır, B zili çalar, boşluk cümleyi yineler, 1-7 doğrudan kap.

## Dosyalar
- `rules.ts` kurallar (çizimsiz); `stage.ts` sahne ve hareket; `assets.ts` dosya okuma; `audio.ts` ses (konuşma ortak motor `bank/voices`; efekt ve ezgi `sound/`); `main.ts` ekranlar ve akış.
- `view.json` kameralar (oyun ve Blender aynı dosyayı kullanır), `people.json` müşteriler. `art/`, `sound/`, `preview.webp` üretilmiştir, elle değiştirilmez.
- Sahne: arkada Blender'da çekilmiş levha (gündüz ve akşam; oyun ikisini karıştırır), önünde müşterilerin resimleri (maske ile tezgâhın ve masaların arkasında kalırlar), en önde gerçek zamanlı 3B yiyecekler, küvetler, zil, para kavanozu. Levhalar: `land`/`port` içerisi (yatay, dikey), `outl`/`outp` dışarısı.
- Kalite: Auto, oyun yavaşlarsa yarım boy resimlere (`_s`) ve gölgesiz çizime geçer, cihazda hatırlar. `localStorage food-truck-world`: seviye, takım, dinleme, etiket, ses, kalite, en iyi puan; öğrenci bilgisi yoktur.
- `?test=1` testlere `window.foodtruck` açar ve bekleme sürelerini kısaltır; `&jobs=3` günü kısaltır. `foodtruck.end()` günü hemen bitirir.
- Testler: `tests/food-truck.test.ts` (her cümle, her yemek, söylenen her sözün kaydı var mı), `tests/browser/food-truck.spec.ts`.

## Görsel ve ses üretimi
```
cd scripts/art/food-truck          # bpy 5.x, numpy, pillow; TITLEFONT=titan.ttf (fonts/ içindeki woff2'nin ttf hali)
python food.py MODELLER            # 3B modeller, gölgeliği köşelere işlenmiş; "view" ile deneme resmi
python pack.py MODELLER ../../../games/food-truck/art
python truck.py CEKIM land day 2200 20    # land|port|outl|outp, day|eve; maske için: python truck.py CEKIM land mask 960
python crew.py KISILER 32          # on müşteri, beş poz, başlık, yüz, paralar; yarıda kalırsa sürer
python images.py CEKIM KISILER ../../../games/food-truck/art
python sounds.py ../../../games/food-truck/sound
```
Son çekim boyları: land 2200, port 1400, outl 2048, outp 1300. `view.json` değişirse levhalar ve maskeler yeniden çekilmelidir.
Bütün modeller özgün ve koddandır (`scripts/art/words/wk.py` ve `scripts/art/clock/town.py` setleri). Metal yansıma küreleri (`day_env.bin`, `eve_env.bin`) cowboy oyununun kendi çekimlerindendir (`town_env`, `ranch_env`). Yazı tipi Titan One (OFL, `fonts/TitanOne-OFL.txt`).

## Dikkat
- Yassı modellerde (yumurta, domates) yüzler ters dönebiliyordu; `food.py` hacmin işaretine bakıp düzeltir.
- `pack.py` küvetten taşan köşeleri içeri alır.
- Yeni malzeme: havuzda kelime ve `scripts/world/packs/food-truck.json` kalıbı, `rules.ts` listesi, `food.py` içinde parça ve `heap_` modeli, `stage.ts` içinde `THICK`.

- **Ses oyunu bekletmez (AG-053, 2026-12-26).** Öğretmenin telefonunda ilk açılışta oyun "The food truck is open!" sözünde kaldı: ses yok, yiyecek yok; ikinci açılışta çalıştı. Ses dosyasının inmesi ve çözülmesi süresiz bekleniyordu. Artık `bank/voice.js` her beklemeye süre koyar (bütün oyunlar için); `audio.say` 2,5 saniyede başlamayan sesi beklemez, geç gelen söz araya başka söz girmediyse sonradan duyulur. Yiyecekler ilk müşteriyle birlikte, sözler bitmeden çıkar. Söz paketleri giriş ekranında inmeye başlar. Yeni bir `await` eklerken süre sınırı koyun. Test: "phone without sound".

## Kalanlar
Gerçek telefon ve akıllı tahtada deneme; öğretmenin görüşü.

