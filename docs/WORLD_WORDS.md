# Dünya kelime havuzu

Bütün dünyaya açık oyunların (ana sayfa; adreste sınıf ve ünite yok) ortak kelime kaynağı. Öğretmenin kararı (24.12.2026): site ikiye ayrıldı.

| | Kelime kaynağı | Düzen |
|---|---|---|
| Dünya oyunları | `bank/world/` (bu belge) | konu ve seviye (1-3), Türkçe yok |
| Türkiye sınıf ve ünite sayfaları | `bank/seed/` ([WORD_BANK.md](WORD_BANK.md)) | sınıf ve ünite, öğretmen onayı |

İkisi birbirini etkilemez: havuzda onay beklemek yoktur, Türkiye bankasındaki bir değişiklik buraya geçmez.
**Yeni bir dünya oyunu kelimelerini resim ve sesleriyle bu havuza ekler; sonraki oyunlar havuzdakileri kullanır ve kendi kelimelerini ekler.**
**Hiçbir dünya oyunu kendi klasöründe kelime ya da cümle tutmaz; havuzdan ister** (öğretmenin onayı, 25.12.2026). Oyun yalnız kendi sahnesinin bilgisini tutar.

## Üç katman
1. **Kelime**: tek kayıt, tek resim, tek ses. `topic` menüdeki yeridir ve değişmez; `tags` ne işe yaradığını söyler ve birden çok olabilir: `restaurant` konusu yiyecek, etiketleri `place` ve `town`. `form` (mass, plural, name), `plural` ve `opposite` da kelimededir.
2. **Kalıp**: boşluklu cümle, örneğin `I'd like {one:1}, please.` Boşluğa hangi kelimelerin girebileceği kalıpta yazar; cümleler kurulurken üretilir ve hepsi bütün hâlinde kaydedilir (kelime kelime ses birleştirilmez).
3. **Doğal cümle**: kalıba uymayanlar. İçindeki havuz kelimeleri (`words`) kendiliğinden bağlanır.

## Oyunda cümle istemek
```ts
import {loadLines,askLines,askWords,nearLines} from '../../engine/world-bank';
const pool = await loadLines();
const orders = askLines(pool, {use: 'order', level: 1, count: 10});   // bu seviye ve altı, karışık
const line = orders[0];                    // {en, reply, fill: ['pancake'], words, pack: 'p-food', ...}
const wrong = nearLines(line, pool, 2);    // aynı kalıptan, en çok bir boşluğu farklı yanlış şıklar
const places = askWords(pool, {tag: 'town', level: 2, count: 8});
void sound.prepare([line.pack]); await sound.say(line.en); await sound.say(line.reply!, {voice: 'second'});
```
- `fill` boşluklara giren değerlerdir, sırasıyla. Oyun doğru cevabı buradan bilir: `p-route` için `['left','bank','next-to','zoo']`, saat için `['time:450']` (gece yarısından dakika).
- `only: [...]`: yalnız sahnesinde olan nesnelerle kurulan cümleler. `words: [...]`: içinde bu kelimelerden biri geçenler (doğal cümleler de gelir).
- `use`: order, like, where, place, direction, person, find, count, opposite, weather, day, can, now, story, travel, time.
- Aradığınız birleşim yoksa (`take` cümle sayısını sınırlar) kalıbın `fill` ya da `take` değerini büyütün, kurun ve eksik sesleri kaydedin. Oyunun içinde cümle birleştirmeyin; sesi olmaz.

## Kalıp eklemek
Paket dosyasına (`packs/<oyun>.json`; ortak olanlar `packs/core.json`) `patterns` listesi yazılır:
```json
{"id": "put", "use": "place", "topic": "where", "level": 2, "type": "instruction",
 "en": "Put {the:1} {en:2} {the:3}, please.",
 "fill": [["lamp clock book", "on", "table desk shelf"], ["key scarf @toy -balloon", "in", "box bag"]], "take": 52}
```
- `fill`: her satır bir grup; satırda boşluk başına bir liste. Kelime kimlikleri, `@etiket`, `-çıkarılan`, `$side $he $she`, `$time 390-435/15`. Anlamsız cümle çıkmasın diye gruplar elle ayrılır ("on the wall" yalnız saat, resim, ayna).
- Biçimler: `a` (a/an), `one` (an egg, some honey), `own` (a beard, long hair), `the`, `many` (cherries), `like` (cherries, pizza), `en` (olduğu gibi), `my` (wash my face), `ing-whose` (washing her face), `place` (to Japan, to the park), `count` (önündeki sayıya uyar: one eye, three eyes), `adj` (arkasındaki isme uyan a/an ile sıfat: a long tail, an orange hat, green trousers). Büyük harfle başlarsa (`The`) cümle başıdır.
- `always`: `fill` gibi gruplar; `take` sınırına bakılmadan hepsi kurulur. Örnek: Taxi Town'daki 16 yerin her birinde hem "Turn left" hem "Turn right" bulunur.
- `reply` cevap (kadın sesi), `ask` bu cümlenin sorusu. Cümlenin seviyesi kalıbın ve kelimelerinin en yükseğidir.
- Kurduktan sonra `bank/world/patterns.json` içindeki cümleleri **okuyun**; İngilizcesi doğru ama tuhaf olanları gruplardan ayıklayın.
- Etiket ve dil bilgisi: `scripts/world/tags.json`. Yeni kelimeyi uygun etiketlere, sayılamıyorsa `mass`, hep çoğulsa `plural`, çoğulu düzensizse `plurals` listesine yazın. Yeni etiketin Türkçe adı `bank/world.js` içindeki `TAGS` tablosuna eklenir.
- Kelime cümleye yanlış bağlanıyorsa ("close to", "how old") `scripts/world/patterns.py` içindeki `CAREFUL`.

## Yeni oyunun kelimelerini eklemek
1. `scripts/world/packs/<oyun>.json` yazın:
```json
{"game": "cowboy",
 "topics": {"cowboys": "Cowboys"},
 "words": [{"en": "lasso", "type": "noun", "topic": "cowboys", "level": 2, "alt": ["rope"]}],
 "sentences": [{"en": "Who is he?", "type": "question", "topic": "cowboys", "level": 2, "reply": "He's the sheriff."}]}
```
   - `type`: noun, verb, adjective, adverb, number, phrase, other. Cümlede: question, statement, instruction, social.
   - Kimlik kelimeden üretilir (`cowboy hat` → `cowboy-hat`). Aynı yazılıp farklı anlama gelen kelimeye `"id"` verin (`bat-animal`). `"pic"`: başka kelimenin resmini paylaşmak için.
   - Havuzdaki kelimelerin kimliği ve konusu değiştirilmez; başka oyunlar ve öğretmenin gizledikleri bunlara bağlıdır. Yeni kelime eklenir.
   - Kelime havuzda varsa ikinci kez eklenmez; yalnız oyunun adı `games` listesine yazılır.
   - Var olan konuyu kullanmak için kimliğini ve adını aynen yazın.
2. Yeni kelimelerin resimleri: saydam PNG, adı kelimenin kimliği (`lasso.png`), en az 400 px. Örnek üretim: `scripts/art/cowboy/pics.py`.
3. Kurun, sonra sesleri üretin:
```
python scripts/world/build.py PNG_KLASORU     # resmi olmayan yeni kelimede durur; eskilerin PNG'si gerekmez
python scripts/voices/record.py /calisma && python scripts/voices/pack.py /calisma    # kurulum: SOUND.md; yalnız eksikler kaydedilir
npx vitest run tests/world-bank.test.ts        # her kelimenin resmi ve sesi var mı?
```

## Oyunda kullanmak
```ts
import {poolTopics} from '../../engine/world-bank';
const units = await poolTopics(['numbers', 'cowboys'], {level: 1});
const pictures = await loadPictures(units); void sound.prepare(units);
```
- Seviye menüsü isteyen oyun: `createUnitPicker` dünya kipinde tek bir Level listesi gösterir ve o seviyeden rastgele en çok üç konu verir. Wheel, Match ve Snake böyle çalışır; oyun kodunda ayrı yol gerekmez.
- Konu bir `BankUnit` olarak gelir. `tr` alanında İngilizcesi durur: anlam karşılaştıran kurallar çalışır, ekrana Türkçe çıkamaz.
- Ses: `sound.say(word.en)`; paket adı `w-<konu>`, kalıplardan kurulanlar `p-<konu>`.

## Dosyalar
- `scripts/world/packs/*.json`: elle yazılan kaynak. `starter.json`: Türkiye bankasındaki evrensel kelimelerden bir kez seçilen başlangıç paketi.
- `scripts/world/tags.json` ve `patterns.py`: etiketler ve kalıpların kurulması.
- `scripts/world/build.py` → `bank/world/patterns.json`, `bank/world/words.json`, `pictures.json`, `pictures/*.webp` (resim 384 px, sayfada en çok 24). Üretilmiş dosyadır; elle değiştirilmez.
- `engine/world-bank.ts`, testi `tests/world-bank.test.ts`.
- `bank/world.php`, `world.js`: öğretmen sayfası (kelime bankası > Ayarlar > Dünya kelime havuzunu aç). Kelimeler, Cümleler, Kalıplar sekmeleri ve etiket süzgeci. Dinleme, resmi büyütme ve **Gizle**: gizlenen kayıt oyunlarda çıkmaz; gizlenen kelimenin kalıplardaki cümleleri de çıkmaz, gizlenen kalıbın bütün cümleleri gider. Gizleme `data/word-bank/changes.json` içinde `world` alanında durur, yedekle taşınır.
- `bank/api.php?world=1`: gizlenenler. PHP yoksa havuz yine çalışır, yalnız gizleme uygulanmaz.

## Kaynak
Resimler: kendi Blender çekimlerimiz ve Microsoft Fluent Emoji 3D (MIT, `bank/pictures/LICENSE.txt`). Sesler: [SOUND.md](SOUND.md).
Millî ve dinî günler, kişiyi küçük düşürebilecek sözler ve Türkiye'ye özgü kelimeler havuza alınmadı.

## Her oyunda aynı olanlar (AG-054)
Test: `tests/browser/fixes.spec.ts`; yeni oyunu oradaki listelere ekleyin.
- Menüde oyun listesine dönüş (`#site`, `homeUrl`).
- "Listening only" açık ama ses kapalıysa görev yazılı gelir; oyun sırasında ses kapatılırsa da yazılır.
- Boşluk tuşu cümleyi yineler.
