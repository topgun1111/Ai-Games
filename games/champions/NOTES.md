# Animal Champions — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra `docs/FIVE_GAMES.md` dosyasını okusun. AG-059. Durum: **tamam**; öğretmen denemeden sonra devam etmesini istedi (2026-12-28). Yalnız dünya sayfası; ekranda Türkçe yoktur. Denemenin adı Zoo Olympics idi; "Olympics" korunan marka olduğu için değişti.

## Oyun
- Soru okunur, sonra yazılır; hayvana dokunmak tahmindir, yarışma sonucu gösterir, cevap cümlesi okunur. Tek kişi 8, iki takım 10 soru.
- Easy: iki hayvan, faster / heavier / taller / stronger. Medium: slower / lighter / shorter da, son üç soru üç hayvanla (the fastest, the shortest). Hard: en üstünlük ve bilmece ("It's faster than the turtle, but it isn't the fastest. Who is it?"); cevap hep ortancadır, bilmece tek hayvanın adını söyler.
- Yarışmalar: koşu, tahterevalli, ölçü direği, halat çekme. Yanlışta tekrar sorulmaz (sonucu görmüştür), bitişte cümle yeniden dinlenir.
- İki takım: her yarışmadan önce ikisi de tahmin eder (kırmızı ve mavi ok), sırayla biri başlar; her doğru tahmin 1 puan.
- "Listening only": soru cevaptan önce yazılmaz. Ses kapalıysa hep yazar. Graphics auto/high/low: low küçük resimler (`-low`).
- Çiftler ve gerçek değerler `contests.json` içindedir; yalnız cevabı tartışmasız olanlar (en az 1,5 kat fark, testli). Değerler yaklaşıktır. Ölçü direğinde boylar gerçekle orantılı, öteki sahnelerde yumuşatılmıştır.

## Dosyalar
- `rules.ts`, `audio.ts`, `main.ts`. `?test=1` `window.champions` açar; `&rounds=`, `&dim=fast|heavy|tall|strong`. Testler: `tests/champions.test.ts`, `tests/browser/champions.spec.ts`.
- Blender çekimleri 2B tuvalde birleşir. Görsel: `scripts/art/champions/` → `sh all.sh CEKIMLER`, `python pack.py CEKIMLER ../../../games/champions/img`; `sounds.py`; ön sayfa resmi ve simge `preview.py`. Kollar, gözler ve ağız `scripts/art/freeze/folk.py` dosyasından.
- Ses: `scripts/voices/champions_record.py` (metinler `champions.json`, `everyRound` ile aynı olmalı), paket `scripts/voices/echo.py`.
- Yeni yarışma: `contests.json`, metinler, kayıt. Yeni hayvan: ayrıca `animals.py`, `main.ts` içindeki `TALL`, `scripts/world/packs/champions.json`.

## Denenmeyen
Gerçek telefon ve akıllı tahta. Kayıtlar konuşma tanıma ile denetlendi, kulakla değil.
