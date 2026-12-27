# Freeze! — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra `docs/FIVE_GAMES.md` dosyasını okusun. AG-059, dal `claude/AG-059-freeze`. Durum: **deneme**; öğretmen onaylamadan main'e girmez. `game.json` bilerek yoktur: ana sayfada görünmez. Ad fikirdeki addır, son adı öğretmen verir.

## Oyun
- Gece müzesi. Bekçi çıkar, ışık söner, dört heykel canlanır. "The knight is dancing." duyulur; fener gezdirilir, doğru heykele dokunulur, heykel taşa döner. 8 gece, her biri 18 saniye (süre cümle bitince başlar).
- Hedefin eşi başka iş yapar, bir başkası da aynı işi yapar: cümlenin iki yarısı da dinlenmelidir (`rules.ts`, testli).
- Yanlışta o heykel donar ve kendi cümlesi söylenir; sonra asıl cümle yazılı yinelenir. Süre biterse bekçi döner, doğru heykel gösterilir. İlk denemede altın, sonra gümüş, geç kalınca boş yıldız.
- Sürüklemek feneri gezdirir, dokunmak yakalar. Klavye: 1-4 heykel, boşluk yineler.

## Dosyalar
- `rules.ts` (`tests/freeze.test.ts`), `audio.ts` (Echo Cave'inkiyle aynı yapı), `main.ts`. `?test=1` `window.freeze` açar; `&nights=3`, `&late=1`.
- Çizim: Blender çekimleri 2B tuvalde birleşir (gerçek zamanlı 3B değildir). Gece levhasının üstünde fener, gündüz levhasını gösterir; taş rengi oyunda üretilir.
- Görsel: `scripts/art/freeze/` → `sh all.sh CEKIMLER` sonra `python pack.py CEKIMLER ../../../games/freeze/img`. Ses: `scripts/voices/freeze_record.py`, paket `scripts/voices/echo.py`. Efekt ve ezgi: `sounds.py`.

## Kalan
Öğretmenin görüşü. Sonra: seviyeler (olumsuz "isn't", iki iş "and", "was dancing"), yeni heykeller ve işler, iki takım, yalnız dinleme, kalite ayarı, cümlelerin havuza taşınması, tarayıcı testi, game.json, preview ve share. Kayıtlar konuşma tanıma ile denetlendi ("knight" ile "night" aynı okunur), kulakla değil.
