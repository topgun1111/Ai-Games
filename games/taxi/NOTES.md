# Taksi oyunu (geçici ad: Taxi Town) — tasarım

Yeni bir sohbet önce bu dosyayı okusun. AG-041, 2026-12-25. Durum: **yayında** (AG-041, düzeltmeler AG-054); aşağıdaki tasarım notlarının sonunda bugünkü durum yazar. Adı ve klasör adını öğretmen kesinleştirir. Yalnız dünya sayfası.

## Fikir
Çocuk taksi sürer. Yolcu İngilizce yol tarif eder: "Turn left at the bank." Doğru anlayan varır. Soru ekranı yoktur; cevap direksiyondur.

## Temel kararlar
- **Kamera taksinin arkasında.** Tepeden bakışta aşağı giden taksinin solu ekranın sağıdır; İngilizceyi bilen çocuk da yanılırdı. Arkadan bakışta sol her zaman soldur.
- **Taksi kendi gider**, kavşağa yaklaşınca yavaşlar. Çocuk yalnız karar verir: sol, düz, sağ, dur. Dokunma (kavşaktaki üç büyük ok), klavye okları, kaydırma. Direksiyon becerisi ölçülmez; akıllı tahtada ve küçük elde aynı kolaylıkta oynanır.
- **Şehir cümleye göre kurulur.** Önce havuzdan cümle seçilir, sonra ilerideki kavşaklara o cümleyi tek anlamlı yapan binalar konur. Böylece her kayıtlı cümle oynanır, şehir her seferinde değişir.
- Trafik sağdan akar (ses Amerikan). Kaza, çarpma, ceza yoktur.

## Bir yolculuk
1. Yolcu el sallar, biner: "I want to go to the zoo, please." Varılacak yerin resmi yalnız 1. seviyede görünür.
2. Yolda tarif eder. Balona dokununca yeniden okur.
3. Yanlış dönüşte kaza olmaz: yolcu "Oops!" der, taksi kavşağa döner, cümle yavaş okunur. İkinci yanlıştan sonra doğru düğme yanıp söner, "Listening only" açıksa cümle de yazılır.
4. Varınca iner, teşekkür eder. İlk denemede altın, sonra gümüş bahşiş.
Tek kişi 6 yolcu, iki takım 8 yolcu (sırayla; yanlışta hak karşı takıma geçer).

## Seviyeler
| Seviye | Yolcu ne der | Ne ölçer |
|---|---|---|
| 1 | "Turn left." "Go straight." "Stop here, please." | yönü duymak |
| 2 | "Turn right at the bakery." "Stop next to the park, please." | yeri tanıyıp doğru kavşağı beklemek |
| 3 | "Go straight, turn left at the bank and stop next to the zoo." | uzun tarifi akılda tutmak |
| 3+ | Tarif yok: "Where is the bank?" "It's between the school and the park." ve "Wait! Not the park, the zoo!" | yeri ipucundan bulmak, fikir değişince uymak |

2. seviyede tuzak, cümledeki yerden önce gelen başka bir kavşaktır: "at the bakery" denince bankada dönmek yanlıştır.
Binanın tabelası yazılıdır (okuma desteği). "Listening only" cümleyi, "No signs" tabelaları gizler.

## Havuzdan kullanılacaklar
`p-taxi`, `p-turn`, `p-stop`, `p-route`, `p-where-place`, `p-between-place`, doğal `direction` cümleleri.
16 yerin her birinde hem sol hem sağ (`p-turn`), hem next to hem in front of (`p-stop`) vardır; `scripts/world/packs/core.json` içindeki `always` satırları bunu garanti eder.
Bankayı bu sırada AG-042 (Moving Day) değiştiriyor; kayıtlar o birleşince eklenecek.

## İlk sürümün yerleri (16)
bank, bakery, cinema, park, school, hospital, supermarket, museum, post office, pharmacy, zoo, restaurant, library, hotel, train station, castle.

## Görüntü
- Clock Town ile aynı dünya: ahşap oyuncak kasaba. Görünüş denemesi: `scripts/art/taxi/concept.py` (`python concept.py CIKTI.png 960 14`, dikey için sonuna `tall`).
- Oyun gerçek zamanlı 3D olacak (Babylon.js, Snake ve Cowboy gibi): kamera şehirde gezdiği için hazır resim yetmez. Binaların ışığı ve gölgesi Blender'da pişirilip dokuya yazılır; oyunda yalnız taksi ve hareketli arabalar canlı gölge atar.
- Telefon dikeyde yanlar dardır: çizimde BANK tabelasının yarısı kadraj dışında kaldı. Her binanın kavşağa en yakın köşesinde, yola dik duran ikinci bir tabelası (resim ve yazı) olacak; sürüş denemesinde ölçülecek.
- Yön okları ekranın altında değil, kavşağın üç çıkışının üstünde durur: taksiyi örtmez, hangi yola gidileceği görünür.

## Kod
- `town.ts`: şehir, tarifler, yolculuk planı (testi `tests/taxi.test.ts`). `drive.ts`: taksinin yolu ve hızı. `main.ts`: gri kutulu sürüş denemesi; görüntü gerçek modellerle değişecek.
- Yanlış dönüşte ve yer kaçırılınca taksi geri geri döner. `?test=1` testlere `window.taxi` açar.

## Sırada
1. Öğretmen görünüşü ve seviyeleri görür.
2. Sürüş denemesi hazır: öğretmen kamerayı, dönüşü ve hızı dener.
3. Binaların modele çevrilmesi, sonra sesler ve ekranlar.

## Durum (2026-12-25)
Oynanır durumda; dal `claude/AG-041-taxi`. Sahibinin kapalı deneme sayfası var. **Sahibi oynayıp onaylamadan main'e girmez.**

| Dosya | İş |
|---|---|
| `town.ts` | kurallar: şehir, tarifler, binaların baktığı yön (`facing`) |
| `drive.ts` | taksinin yolu, yanlış dönüşte geri gelme |
| `city.ts`, `model.ts` | şehrin kurulması; ışığı resmine işlenmiş modeller (`models/*.bin` + `.webp`) |
| `cab.ts` | taksi, şoför, yolcunun binip inmesi, sevinç ve "Oops" hareketi |
| `audio.ts`, `sound/` | efekt, motor, müzik (`scripts/art/taxi/sounds.py` üretir; motor hıza göre hızlanır) |
| `main.ts` | ekranlar, puan, kamera |

Bahşiş: hatasız altın (3), bir hata gümüş (2), daha çoğu bronz (1). Aynı kararda ikinci hatadan sonra doğru düğme yanıp söner.

### Modelleri yeniden üretmek
`python bake.py KLASÖR ad,ad` (yerler `places.py`, evler/taksi/yolcular `street.py`), `python street.py yer KLASÖR/ground.webp`, `python street.py yuz ../../../games/taxi/faces`. Bir yer 1–3 dakika sürer; aynı anda iki iş açılırsa bellek yetmeyebilir.
- Görünmeyen yüzler atılır (`shell`), bir pikselden küçük parçalar büyütülür (yoksa siyah nokta olur).
- Kaldırım tek resmin aynalanmasıdır; bu yüzden zemine yönlü gölge ve yazı konmaz.
- Hastanede kırmızı haç kullanılmaz (korunan işaret); mavi H vardır.

### Kalanlar
- Gerçek telefonda ve tahtada hız ve ses denenmedi. Görünen sahne 300–400 bin üçgen; yavaş cihazda çözünürlük, sonra uzak evler kendiliğinden azalır.

## AG-054 (2026-12-26): oynarken bulunan hatalar
- "Stop here, please." taksi dönerken söylenir. Yer adı olmadığı için yolun her yerinde durmak doğrudur; dönüş sırasında basılan STOP yola çıkınca sayılır (`early`, `Drive.turning`). Yer adı geçen cümlelerde yer kuralı aynıdır.
- İki takım: her seviyede 8 yolcu. Yanlışta hak öteki takıma geçer; bahşişi yolcuyu götüren takım alır (`team`, `owner`).
- Boşluk cümleyi yineler (bütün oyunlarda aynı), Enter ya da aşağı ok durdurur.
- Ses kapalıysa cümle her zaman yazılır.
