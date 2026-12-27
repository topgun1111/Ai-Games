# Echo Cave — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra `docs/FIVE_GAMES.md` dosyasını okusun. AG-059. Durum: **tamam**; öğretmen denemeyi oynadı, sesi ve adı onayladı (2026-12-26). Yalnız dünya sayfası; ekranda Türkçe yoktur.

## Oyun
- Yarasa iki benzer kelimeden birini söyler (ship / sheep); sesi yankılanır. Çocuk doğru tünele dokunur (ya da sol/sağ ok; boşluk yineler). Üç mağara; sonunda ay ışığında vadi. Tek kişi 8, iki takım 10 oda.
- Üç seviye, 14'er çift: Easy ilk sesler (hat/cat), Medium son sesler ve kümeler (car/card), Hard ünlüler ve en yakın sesler (ship/sheep).
- İki takım: sırayla; yanlışta hak öteki takıma geçer (altın 2, gümüş 1). İkisi de bilemezse yarasa doğru tünele kendi uçar, puan yok.
- "Listening only": levhada yalnız resim; kelime ipucunda ve sonunda yazılır. Ses kapalıysa düğmede "Fly to: ship" yazar.
- Graphics auto/high/low: low küçük mağara resimleri (`-low`) ve az efekt; auto oyun yavaşlarsa geçer ve hatırlar (`echo-cave-world`).
- Yanlışta yarasa kafasını çarpar, iki kelime arka arkaya dinletilir, sonra yarasa **ikisinden birini yeniden** seçer; "öteki olmalı" diye bilinemez. İki yanlıştan sonra doğru tünel parlar. İlk denemede altın, sonra gümüş taş.
- Bitişte ilk denemede bilinemeyen çiftler dokununca okunur.

## Dosyalar
- `rules.ts` çiftler ve kurallar (`tests/echo.test.ts`, `tests/browser/echo.spec.ts`); `audio.ts`; `main.ts` çizim ve akış; `?test=1` `window.echo` açar, `&forks=4` kısaltır.
- Görsel: `scripts/art/echo/` → `sh all.sh CEKIMLER`, `cave.py CEKIMLER meta`, `pack.py CEKIMLER games/echo/img`. Ön sayfa resmi `preview.py`. Efekt ve ezgi: `sounds.py`. Kelime resimleri havuzdan.
- Ses: Supertonic 2, ses 5 (öğretmenin seçimi, B örneği). Kayıtlar `scripts/voices/echo_record.py` (var olanı atlar; yenilemek için dosyayı silin), paket `scripts/voices/echo.py`. Kelimeler havuzdandır ama kayıtlar oyunun kendisindedir: havuzdaki eski ses değiştirilmedi. Modelin lisansı (OpenRAIL-M) sesin yapay olduğunun belirtilmesini ister; giriş ekranındaki "Computer-made voice" yazısı kalmalı.
- Telefonda deneme sayfası: `scripts/one-page.config.ts`.

## Çift eklemek
`rules.ts` içindeki `LEVELS`: iki kelime de havuzda resimli olmalı, seviyede yinelenmemeli. Sonra kayıt, paket, `pack.py`; test eksikleri söyler.

## Denenmeyen
Gerçek akıllı tahta. Kayıtlar konuşma tanıma ile denetlendi; öğretmen yalnız denemedeki 14 çiftin sesini onayladı, yeni kelimeler kulakla denetlenmedi. "horn" ve "horse" kelimelerinin başındaki h yumuşaktır.
