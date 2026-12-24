# Dünya kelime havuzu

Bütün dünyaya açık oyunların (`?world=1`, ana sayfa) ortak kelime kaynağı. Öğretmenin kararı (24.12.2026): site ikiye ayrıldı.

| | Kelime kaynağı | Düzen |
|---|---|---|
| Dünya oyunları | `bank/world/` (bu belge) | konu ve seviye (1-3), Türkçe yok |
| Türkiye sınıf ve ünite sayfaları | `bank/seed/` ([WORD_BANK.md](WORD_BANK.md)) | sınıf ve ünite, öğretmen onayı |

İkisi birbirini etkilemez: havuzda onay beklemek yoktur, Türkiye bankasındaki bir değişiklik buraya geçmez.
**Yeni bir dünya oyunu kelimelerini resim ve sesleriyle bu havuza ekler; sonraki oyunlar havuzdakileri kullanır ve kendi kelimelerini ekler.**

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
- Ses: `sound.say(word.en)`; paket adı `w-<konu>`.

## Dosyalar
- `scripts/world/packs/*.json`: elle yazılan kaynak. `starter.json`: Türkiye bankasındaki evrensel kelimelerden bir kez seçilen başlangıç paketi.
- `scripts/world/build.py` → `bank/world/words.json`, `pictures.json`, `pictures/*.webp` (resim 384 px, sayfada en çok 24). Üretilmiş dosyadır; elle değiştirilmez.
- `engine/world-bank.ts`, testi `tests/world-bank.test.ts`.
- `bank/world.php`, `world.js`: öğretmen sayfası (kelime bankası > Ayarlar > Dünya kelime havuzunu aç). Dinleme, resmi büyütme ve **Gizle**: gizlenen kayıt oyunlarda çıkmaz. Gizleme `data/word-bank/changes.json` içinde `world` alanında durur, yedekle taşınır.
- `bank/api.php?world=1`: gizlenenler. PHP yoksa havuz yine çalışır, yalnız gizleme uygulanmaz.

## Kaynak
Resimler: kendi Blender çekimlerimiz ve Microsoft Fluent Emoji 3D (MIT, `bank/pictures/LICENSE.txt`). Sesler: [SOUND.md](SOUND.md).
Millî ve dinî günler, kişiyi küçük düşürebilecek sözler ve Türkiye'ye özgü kelimeler havuza alınmadı.
