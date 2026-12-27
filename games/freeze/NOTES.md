# Freeze! — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra `docs/FIVE_GAMES.md` dosyasını okusun. AG-059. Durum: **tamam**; öğretmen denemeyi oynadı, devam etmesini istedi (2026-12-27). Yalnız dünya sayfası; ekranda Türkçe yoktur.

## Oyun
- Gece müzesi. Bekçi çıkar, ışık söner, dört heykel canlanır. Cümle duyulur; fener gezdirilir, doğru heykele dokunulur, heykel taşa döner. Altı kişi (knight, queen, mummy, dinosaur, pirate, robot), sekiz iş. Her gece 18 saniye (süre cümle bitince başlar); tek kişi 8, iki takım 10 gece.
- Easy "The knight is dancing."; Medium gecelerin yarısı "The queen isn't sleeping." (yapmayan eşi bulunur); Hard "The mummy was painting.": 6 saniye izlenir, hepsi taşa döner, sonra sorulur, seçilen heykel canlanıp yaptığını gösterir.
- İki takım: yanlışta hak öteki takıma geçer (altın 2, gümüş 1); ikisi de bilemezse ya da süre biterse doğru heykel gösterilir, puan yok.
- "Listening only": cümle yanlıştan sonra da yazılmaz. Ses kapalıysa düğmede hep yazar. Graphics auto/high/low: low küçük resimler (`-low`).
- Hedefin eşi başka iş yapar, bir başkası da aynı işi yapar: cümlenin iki yarısı da dinlenmelidir (`rules.ts`, testli).
- Yanlışta o heykel donar ve kendi cümlesi söylenir; sonra asıl cümle yazılı yinelenir. Süre biterse bekçi döner, doğru heykel gösterilir. İlk denemede altın, sonra gümüş, geç kalınca boş yıldız.
- Sürüklemek feneri gezdirir, dokunmak yakalar. Klavye: 1-4 heykel, boşluk yineler.

## Dosyalar
- `rules.ts` (`tests/freeze.test.ts`), `audio.ts` (Echo Cave'inkiyle aynı yapı), `main.ts`. `?test=1` `window.freeze` açar; `&nights=3`, `&late=1`. Testler: `tests/freeze.test.ts`, `tests/browser/freeze.spec.ts`.
- Çizim: Blender çekimleri 2B tuvalde birleşir (gerçek zamanlı 3B değildir). Gece levhasının üstünde fener, gündüz levhasını gösterir; taş rengi oyunda üretilir.
- Görsel: `scripts/art/freeze/` → `sh all.sh CEKIMLER` sonra `python pack.py CEKIMLER ../../../games/freeze/img`. Ses: `scripts/voices/freeze_record.py`, paket `scripts/voices/echo.py`. Efekt ve ezgi: `sounds.py`. Ön sayfa resmi ve simge: `preview.py`.

## Yeni kişi ya da iş eklemek
`folk.py` (WHO ya da ACTIONS, `figure` / `pose`), `rules.ts`, `freeze_record.py` listeleri aynı olmalı; kelime dünya havuzunda resimli olmalı (`scripts/world/packs/freeze.json`). Cümle kayıtları oyunun kendisindedir (`voice/`, 144 cümle), havuzda yalnız kelimeler vardır.

## Denenmeyen
Gerçek telefon ve akıllı tahta. Kayıtlar konuşma tanıma ile denetlendi ("knight" ile "night" aynı okunur), kulakla değil.
