# Kelime ve cümle bankası

Türkiye'deki sınıfların (sınıf ve ünite sayfaları) İngilizce kelime ve cümle kaynağı. Dünya sayfasındaki oyunlar bunu değil, ayrı havuzu kullanır: [WORLD_WORDS.md](WORLD_WORDS.md). Yeni bir sohbet önce bu dosyayı okusun.

## Dosyalar
- `bank/seed/grade-N.json`: müfredattan hazırlanan başlangıç içeriği. Panel bunu değiştirmez.
- `bank/index.php`, `dashboard.js`, `dashboard.css`: öğretmen paneli (`<site>/bank/`, ana sayfanın altındaki bağlantı).
- `bank/api.php`, `lib.php`: oyunların okuduğu ve panelin yazdığı PHP kodu.
- `engine/bank.ts`: oyunların bankayı okuma ve soru üretme fonksiyonları.
- `engine/unit-picker.ts`: oyunlardaki ortak sınıf ve ünite seçimi.
- `scripts/check-bank.mjs`: seed dosyalarını denetler. Test: `tests/bank.test.ts`, `tests/browser/bank.spec.ts`.

## Değişiklikler nerede durur
Paneldeki her değişiklik `<site ana klasörü>/data/word-bank/changes.json` dosyasına yazılır. Yeni sürüm gelince silinmez, çünkü sürüm klasörünün (`game/releases/<id>/`) dışındadır. Rust sunucusu `data` klasörünü web'e kapatır; Apache için `.htaccess` de yazılır. Saatte en çok bir otomatik yedek alınır, son 30 yedek kalır.

Gösterilen banka = seed + changes. Panelde dokunulan (onaylanan dahil) kayıt changes içine **bütün hâliyle** kopyalanır; sonraki sürümde seed düzelse bile öğretmenin onayladığı metin değişmez.

Telefon ve PC ayrı kayıt tutar. Ayarlar > Yedek indir / Yedek yükle ile birleştirilir; aynı kayıt iki yerde varsa son düzenlenen kalır.

## Onay
Oyunlar yalnız öğretmenin onayladığı kayıtları alır. Öğretmen 28.12.2026 tarihinde o günkü bütün kelime ve cümleleri onayladı (AG-068); bu onay `bank/approved.json` dosyasındadır ve yeni kurulan sunucularda da geçerlidir. Onay kaydın metnine bağlıdır: seed'e eklenen ya da metni değişen kayıt yine "bekliyor" başlar. Öğretmen açıkça istemeden bu dosyaya kayıt eklenmez, özet yenilenmez. Panelde yapılan değişiklik her zaman üstündür; onay oradan kaldırılabilir.

## Şifre
- Panel yalnız şifre sorar. Sunucunun çalıştığı cihazda (`http://localhost:<port>/...`) ilk şifre doğrudan belirlenir.
- `site.json` içindeki adresten (playtownenglish.com) açılan panelde ilk şifre de unutulan şifre de e-postayla gelen bağlantıyla belirlenir (AG-077). Bağlantı her zaman `site.json` içindeki `email` adresine gider, 1 saat geçerlidir, bir kez kullanılır, 5 dakikada bir istenebilir. İlk kurulumda e-posta gelmezse aynı ekrandan dosyadaki kodla da belirlenebilir. Sunucunun PHP `mail()` ile posta gönderebilmesi ve alan adının SPF kaydının o sunucuya izin vermesi gerekir.
- Başka bir adresten (ör. PC'deki kopya) açılınca ilk şifre için `data/word-bank/kurulum-kodu.php` içindeki kod istenir; şifre unutulursa `data/word-bank/auth.php` silinir. Kelimeler etkilenmez.
- Şifresiz ya da kodsuz ilk kurulum yapılmaz: site herkese açıktır, paneli ilk açan ele geçirirdi.

## Oyunda kullanmak
```ts
import {loadBank, wordQuestions, Session} from '../../engine';
const units = await loadBank({grade: 2, unit: 1});        // yalnız onaylı kayıtlar
const pack = wordQuestions(units, {choices: 3, limit: 10}); // en-tr, tr-en ya da emoji-en
const session = new Session(pack);
```

### Ünite seçimi
Öğretmenin kararı: oyunlarda ünite seçilebilir. Her yeni oyun ortak seçiciyi kullanır:
```ts
const picker = await createUnitPicker(document.getElementById('units'), {need: {words: 6}, onchange: showTitle});
if (picker.ready) pack = wordQuestions(await picker.load(), {limit: 10, filter: w => w.tr.length <= 24});
```
- İki liste gösterir: Grade ve Unit ("All units" sınıfın hazır ünitelerini birleştirir). Yeterli onaylı kaydı olmayan ünite görünür ama seçilemez.
- `picker.title`: "Grade 2 · School Life". `need: {sentences: 5}` cümle oyunları içindir.
- Bağlantıyla hazır seçim: `games/<oyun>/?grade=2&unit=1`.
- `picker.ready` yanlışsa PHP yoktur ya da hiçbir ünite onaylı değildir; oyun bunu söylemeli ya da kendi kelimeleriyle açılmalı.
- Ünite listesi ve kayıt sayıları: `bank/api.php?list=1`.

- Önizleme: `createUnitPicker(host, {drafts: true})` onaysız kayıtları da gösterir ve PHP yoksa seed dosyalarını okur. Oyun bunu ancak kullanıcı isteyince açmalı ve ekranda söylemeli.
- `picker.choice`: seçilen `{grade, unit}`.
- `game.json` içinde `"picker": true` olan oyunun ana sayfadaki bağlantısı o üniteyi hazır açar.

### Dünya sayfası
Ana sayfa bütün dünyaya açıktır ve oyunları sınıf ve ünite yazmadan açar (`games/taxi/`; eski `?world=1` bağlantıları da çalışır). O kipte `createUnitPicker` tek bir **Level** listesi gösterir ve kelimeleri bu bankadan değil [dünya kelime havuzundan](WORLD_WORDS.md) alır (AG-037). Türkçe metin `lang="tr"`, İngilizcesi `class="world"` ile işaretlenir; ortak kod `engine/world.ts`, test `tests/browser/world.spec.ts`.

### Kelime resimleri
```ts
const pictures = await loadPictures(units);        // engine/pictures.ts; kelimelerin picture alanını da doldurur
const key = pictureOf(word);                       // resmi yoksa undefined
if (key) pictures.show(element, key);              // boyutu CSS verir
```
İki kaynak vardır, oyun farkı bilmez:
- `bank/pictures/index.json`: emojisi olan kelimeler (Microsoft Fluent Emoji 3D, MIT), ünite başına tek dosya, 192 px. Seed'e emojili kelime eklenince `scripts/art/pictures.py` yeniden çalıştırılır.
- `bank/pictures/words.json`: emojisi olmayan kelimeler için kendi Blender resimlerimiz, 384 px, kayıpsız. Eşleme önce kayıt kimliğine, sonra İngilizce yazılışa bakar; böylece "square" bir ünitede yüz şekli, ötekinde meydandır. Öğretmenin eklediği kelime de yazılışı tutuyorsa resim alır. Üretimi: [scripts/art/words/README.md](../scripts/art/words/README.md).

Panelde her kelimenin yanında oyundaki resmi görünür; dokununca büyür. Sayılar dışında bankadaki bütün kelimelerin resmi vardır (AG-031). Göreceli kelimeler (always, my, general gibi) bir işaretle anlatılır; resimli soruda karışmamaları için yeni kelime eklerken `games/wheel/alike.ts` ve `rules.ts` içindeki `VAGUE` listesine de bakın.

### Diğer
- `units[0].sentences`: cümleler; `sentenceWords(s)` kelime sıralama oyunu için parçalar.
- `loadBank({..., drafts: true})`: onay bekleyenler de gelir. Yalnız geliştirme ve önizleme için. PHP yoksa (Vite) seed dosyasını okur.
- Onaylı kayıt yoksa liste boş gelir; oyun bunu kullanıcıya açıkça söylemeli.
- Düz adres: `bank/api.php?grade=2&unit=1`.

## Ses
Her kaydın insan sesi vardır: `sound.say(word.en)`. Ayrıntı: [SOUND.md](SOUND.md). Seed'e kelime eklenince ses de üretilmelidir.

## Kayıt biçimi
Kelime: `id, en, tr, type, group, emoji?, alt?`. Cümle: `id, en, tr, type, group, reply?, replyTr?`.
`origin`: `meb` (programda geçiyor), `added` (program konusuna göre hazırlandı), `teacher` (panelden eklendi).
**Seed kimlikleri (`g2u1-w01`) asla değiştirilmez ya da yeniden numaralanmaz**; öğretmenin onayları bu kimliklere bağlıdır. Yeni kayıt sona eklenir.

## Kaynaklar (2026-2027)
| Sınıf | Program | Kaynak |
|---|---|---|
| 1 | MEB'de İngilizce dersi yok. Başlangıç paketi; kelimeler 2. sınıf programından, ünite adları resmî değil | 2. sınıf sayfası |
| 2, 3, 5 | Türkiye Yüzyılı Maarif Modeli | [2](https://tymm.meb.gov.tr/ogretim-programlari/ingilizce-dersi-temel-egitim/3), [3](https://tymm.meb.gov.tr/ogretim-programlari/ingilizce-dersi-temel-egitim/4), [5](https://tymm.meb.gov.tr/ogretim-programlari/ingilizce-dersi-temel-egitim/6) |
| 4 | Önceki program (2018), 10 ünite. Maarif 4. sınıfa henüz geçmedi | Program PDF'i, s. 39-48 (adres dosyada) |

Doğrulama: 4. sınıfın 10 tablosu ile 2. sınıf 2. tema ve 3. sınıf 3. tema özgün metinle tek tek karşılaştırıldı. Diğer temalar resmî sayfalardan otomatik okumayla alındı. Program Türkçe karşılık vermez; çeviriler ve `added` cümleler bizimdir, öğretmen kontrolü gerekir. **24.12.2026 (AG-034) karşılaştırması:** 2, 3 ve 5. sınıfın resmî sayfaları bankayla yeniden karşılaştırıldı (2. sınıf 1. tema önceden, 3. sınıf 3. tema özgün metinle doğrulanmıştı). Hedef kelime listelerinde birkaç eksik çıktı (alphabet, hen gibi; bir bölümü `alt` alanında zaten vardı); asıl eksikler sosyal dil ve cümle kalıplarıydı. 775 kelime kaydı ve 343 cümle eklendi. `origin: meb` yalnız sayfada geçtiği görülen kayıtlardadır; konuya göre bizim eklediklerimiz `added` olarak işaretlidir ve öğretmen onayı bekler. Resmî sayfalar otomatik okumayla alındığı ve sayfaların son bölümü okunamadığı için liste eksiksiz sayılmamalıdır. MEB'in 4. sınıf Maarif sayfası (`ingilizce-dersi-temel-egitim/5`) yayımlandı ama 2026-2027'de 4. sınıfta eski program sürüyor.

Program metni `Turkey` yazar; bankada `Türkiye` kullanıldı (`alt`: Turkey).

Yazı tipi: Andika (SIL International), OFL 1.1, `bank/fonts/OFL.txt`.

## Sırada
- `games/match` bankayı, ünite seçicisini, sesleri ve resimleri kullanan ilk oyundur; yeni oyun için örnek alınabilir. `games/wheel` soruları (resim, dinleme, boşluk doldurma, cevap seçme) tamamen bankadan üretir.
- `games/school-life` de bankayı ve ünite seçicisini kullanır (AG-023). Onaylı ünite yoksa kendi 2. sınıf 1. ünite listesiyle açılır. Cümleyi cevabıyla eşleştirme kuralları: `games/school-life/course.ts`.
- Kayak oyunu öğretmenin isteğiyle şimdilik kaldırıldı (AG-018). Geri getirmek için: `git checkout 539f05e -- games/ski public/games/ski tests/ski.test.ts tests/browser/ski.spec.ts scripts/package-ski.mjs` ve `vite.config.ts` girişi.
- Ünite adlarını `units.php` yerine bankadan okutmak (öğretmen isterse).
- MEB 4. sınıfı Maarif'e geçirince yeni 4. sınıf dosyası.
- 6-8. sınıflar.
