# Zoo Olympics (geçici ad) — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra `docs/FIVE_GAMES.md` dosyasını okusun. AG-059, dal `claude/AG-059-zoo`. Durum: **deneme**; öğretmen onaylamadan main'e girmez. `game.json` bilerek yoktur: ana sayfada görünmez.

**Ad:** "Olympics" IOC'nin korunan markasıdır; reklamlı, herkese açık sitede kullanılmamalı. Öğretmene başka ad soruldu. Ad değişince: `index.html`, "intro" kaydı (`zoo_record.py`), klasör adı.

## Oyun
- Soru okunur, sonra yazılır; çocuk bir hayvana dokunur (tahmin), yarışma sonucu gösterir, cevap cümlesi okunur. Sekiz soru: beş ikili (faster/slower, heavier/lighter, taller/shorter, stronger), üç üçlü (fastest/slowest, tallest/shortest).
- Yarışmalar: koşu, tahterevalli, ölçü direği, halat çekme. Doğruda altın madalya; yanlışta puan yok, tekrar sorulmaz (sonucu görmüştür), bitişte cümle yeniden dinlenir.
- Çiftler ve gerçek değerler `contests.json` içindedir; yalnız cevabı tartışmasız çiftler (en az 1,5 kat fark, testli). Değerler yaklaşıktır. Ölçü direğinde boylar gerçekle orantılı, öteki sahnelerde yumuşatılmıştır.

## Dosyalar
- `rules.ts` (`tests/zoo.test.ts`), `audio.ts`, `main.ts`. `?test=1` `window.zoo` açar; `&rounds=`, `&dim=fast|heavy|tall|strong`.
- Blender çekimleri 2B tuvalde birleşir. Görsel: `scripts/art/zoo/` → `sh all.sh CEKIMLER`, `python pack.py CEKIMLER ../../../games/zoo/img`; `sounds.py`. Kollar, gözler ve ağız `scripts/art/freeze/folk.py` dosyasından.
- Ses: `scripts/voices/zoo_record.py` (metinler `zoo.json`, `everyRound` ile aynı), paket `scripts/voices/echo.py`.

## Kalan
Öğretmenin görüşü ve ad. Sonra: seviyeler (can / can't, "as fast as"), iki takım, yalnız dinleme, kalite ayarı, tarayıcı testi, game.json, preview ve share. Gerçek telefon ve tahtada denenmedi; kayıtlar konuşma tanıma ile denetlendi, kulakla değil.
