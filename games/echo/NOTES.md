# Echo Cave (geçici ad) — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra `docs/FIVE_GAMES.md` dosyasını okusun. AG-059. Durum: **tek bölümlük deneme**, dal `claude/AG-059-echo-cave`; öğretmen onaylamadan main'e girmez. `game.json` bilerek yoktur: ana sayfada görünmez.

## Oyun
- Yarasa iki benzer kelimeden birini söyler (ship / sheep); sesi yankılanır. Çocuk doğru tünele dokunur (ya da sol/sağ ok; boşluk yineler). Sekiz oda, üç mağara; sonunda ay ışığında vadi.
- Yanlışta yarasa kafasını çarpar, iki kelime arka arkaya dinletilir, sonra yarasa **ikisinden birini yeniden** seçer; "öteki olmalı" diye bilinemez. İki yanlıştan sonra doğru tünel parlar. İlk denemede altın, sonra gümüş taş.
- Bitişte ilk denemede bilinemeyen çiftler dokununca okunur.

## Dosyalar
- `rules.ts` çiftler ve kurallar (`tests/echo.test.ts`); `audio.ts`; `main.ts` çizim ve akış; `?test=1` `window.echo` açar, `&forks=4` kısaltır.
- Görsel: `scripts/art/echo/` → `sh all.sh CEKIMLER`, `cave.py CEKIMLER meta`, `pack.py CEKIMLER games/echo/img`. Efekt ve ezgi: `sounds.py`. Kelime resimleri havuzdan.
- Ses: Supertonic 2, ses 5 (öğretmenin seçimi, B örneği). Kayıtlar `scripts/voices/echo_record.py`, paket `scripts/voices/echo.py`. Modelin lisansı (OpenRAIL-M) sesin yapay olduğunun belirtilmesini ister; giriş ekranındaki "Computer-made voice" yazısı kalmalı.
- Telefonda deneme sayfası: `scripts/one-page.config.ts`.

## Kalan
Öğretmen dener. Sonra: seviyeler (kolay / zor çiftler), iki takım, "Listening only" (yazısız levha), kalite ayarı, kelime ve seslerin havuza taşınması, tarayıcı testleri, game.json, preview ve share resimleri. Kayıtlar kulakla denetlenmedi.
