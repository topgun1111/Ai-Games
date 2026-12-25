# Moving Day (taşınma günü) — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-042, 2026-12-25. Durum: **oynanabilir demo, denendi**, bir oda (oturma odası); öğretmen henüz görmedi. Yalnız dünya sayfası (`?world=1`); ekranda Türkçe yoktur.

## Oyun
- Kesit bir evin oturma odası. Ev sahibi bir cümle söyler ("Put the lamp between the sofa and the armchair, please."), eşya taşınma kutusundan çıkar, oyuncu onu odada söylenen yere koyar. Şık ve soru ekranı yoktur; doğru İngilizce günü ilerletir.
- Tek kişi 8, iki takım 10 eşya. Her eşya günde bir kez gelir ve yerinde kalır; sonunda akşam ışığında aile gelir, oda seyredilir. Dokunulan eşya için yeri söylenir ("It's under the table.").
- Seviyeler: 1 in/on/under, 2 behind/next to/in front of/near, 3 between (işlerin yarısı between, yarısı 2. seviye).
- Yanlış yer: eşya orada komik sallanır, oyun nerede olduğunu söyler, eşya kutuya geri zıplar. İlk denemede altın, sonra gümüş anahtar. İki yanlıştan sonra doğru yerler parlar.
- İki takım: sırayla. Yanlışta hak öteki takıma geçer (gümüş, 1 puan; altın 2 puan). İkisi de bilemezse eşya yerine kendi gider, puan yok.
- "Listening only": cümle yazılmaz; iki yanlıştan sonra yazılır.
- Kullanım: sürükle bırak; ya da odaya dokun (eşya orada görünür), aynı yere bir daha dokun; ya da ok tuşları + Enter, boşluk cümleyi yineler. Telefonda sürüklerken oda parmağın altında büyür. Beyaz noktalar eşyanın konabileceği bütün yerlerdir, doğruyu ele vermez. Boşa bırakmanın cezası yoktur.

## Doğru yer kuralı (`rules.ts`, `spots.json`)
- Her yerin (`spots`) `facts` listesi vardır: orada doğru olan bütün "edat + mobilya" bilgileri. Cümle bu listede varsa yer doğrudur. Yanındaki her yer aynı zamanda "near" sayılır; bu yüzden near ile next to hiçbir zaman ayrı ve yarışan cevaplar olmaz (`tests/moving.test.ts` denetler).
- `is`: oyunun o yer için söylediği tek cümle. `for`: oraya konabilen eşyalar.
- Sıradaki iş seçilirken kalan eşyalara da boş doğru yer yettiği hesaplanır (`nextTask`); gün hiçbir seçimde tıkanmaz.
- Cümleler havuzdandır: `scripts/world/packs/moving.json` (kalıplar `moving-put`, `-behind`, `-next`, `-front`, `-near`, `-between`, `-is`, `-is-between`). Seviyeyi kalıp belirler, kelimenin havuzdaki seviyesi değil. Panelde gizlenen kelime ya da kalıp oyundan da düşer; bir seviyede 12'den az cümle kalırsa oyun açılmaz.
- Takım sözleri ("Red team, your turn!") `scripts/voices/extra.json` içindeki `teams` paketindedir; başka oyunlar da kullanabilir.

## Dosyalar
- `rules.ts` kurallar; `dots.ts` ok tuşuyla yer seçme; `stage.ts` çizim (Canvas 2D); `audio.ts` ses (konuşma: ortak motor; efekt ve ezgi: `sound/`); `main.ts` ekranlar ve akış.
- `img/`, `sound/`, `preview.webp` üretilmiş dosyalardır; elle değiştirilmez. `?test=1` testlere `window.moving` açar, `&jobs=3` günü kısaltır.
- Kalite: Auto, oyun yavaşlarsa küçük resimlere (`-low`) geçer ve cihazda hatırlar (`localStorage moving-day-world`: seviye, takım, dinleme, ses, kalite; öğrenci bilgisi yoktur).
- Testler: `tests/moving.test.ts`, `tests/browser/moving.spec.ts`.

## Görsel ve ses üretimi
```
pip install bpy numpy scipy pillow fonttools brotli
cd scripts/art/moving
python try.py DENEME.png 960 14 lamp:sa,robot:ut     # küçük deneme
sh all.sh CEKIMLER                                    # bütün son çekimler, yarıda kalırsa sürer (Corben ttf: CORBEN=...)
python pack.py CEKIMLER ../../../games/moving/img     # resim sayfaları ve room.json
python preview.py CEKIMLER ../../../games/moving/preview.webp
python sounds.py ../../../games/moving/sound
```
- `room.py`: oda, mobilya ve 11 eşya; Clock Town'ın setini kullanır (`scripts/art/clock/town.py`, `people.py`, `words/wk.py`). Bütün modeller özgün ve koddandır. Yazı tipi Corben (OFL, `fonts/Corben-OFL.txt`).
- Her eşya-yer çifti ayrı çekilir; boş odadan farkı saydam yama olur. Böylece "behind" ve "under" gerçekten örtülür, gölge doğrudur. Yeri değişen mobilyada ilgili çiftler yeniden çekilmelidir (`python render.py CEKIMLER items 2160 32 robot,ts`; önce eski dosyaları silin).

## Yeni oda eklemek
Yeni `spots` dosyası, `room.py`'de yeni oda, yeni kalıplar ve ayrı `img` klasörü gerekir. `rules.ts` ve `Stage` oda verisini dışarıdan alacak kadar ayrıdır; oda seçimi henüz yazılmadı.
