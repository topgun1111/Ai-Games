# Freeze! — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra `docs/FIVE_GAMES.md` dosyasını okusun. AG-059. Durum: **tamam**; öğretmen denemeyi oynadı, devam etmesini istedi (2026-12-27). Yalnız dünya sayfası; ekranda Türkçe yoktur. AG-064 (2026-12-27): öğretmen oyunun dört kat uzamasını ve kelimelerin 4. sınıf Free Time ünitesinden olmasını istedi.

## Dört salon (AG-064)
- `rules.ts` `HALLS`: Main Hall (eski sekiz iş), Toy Room, Sports Hall, Garden Hall; toplam 32 etkinlik. Salon 2-4'ün 24 etkinliği ünitedendir ve ünitedeki gibi söylenir ("is colouring books"). dancing, singing, painting zaten birinci salondaydı.
- Üniteden sığmayanlar: collecting stamps, watching puppet shows, playing board games, playing hopscotch, spinning a top.
- Her salon tek kişi 8, iki takım 10 gece (bütün oyun 32 / 40). Salonun son gecesinde iki heykel aranır: "Two statues are fishing." (Hard: were). İkisi de bulunmadan yıldız yazılmaz.
- Salon bitince yıldızlar cihazda saklanır (`saved`): aynı seviye ve oyuncu sayısı seçiliyse düğme "Continue" olur, "Start again" siler. Menüden herhangi bir salondan başlanabilir.
- Her salonun resimleri ayrıdır (`knight-2.webp`, `wide-day-2.webp`...); salona girince iner, öncekiler bellekten çıkar. Ses de öyle: `voice/more.mp3` hep, `hall2-4.mp3` salona girince; yerleri `voice/halls.json`.
- drawing, colouring ve comics benzediği için aynı gecede karşılaşmaz (`ALIKE`).

## Oyun
- Gece müzesi. Bekçi çıkar, ışık söner, dört heykel canlanır. Cümle duyulur; fener gezdirilir, doğru heykele dokunulur, heykel taşa döner. Altı kişi (knight, queen, mummy, dinosaur, pirate, robot), sekiz iş. Her gece 18 saniye (iki heykelli gece 26; süre cümle bitince başlar).
- Easy "The knight is dancing."; Medium gecelerin yarısı "The queen isn't sleeping." (yapmayan eşi bulunur); Hard "The mummy was painting.": 6 saniye izlenir, hepsi taşa döner, sonra sorulur, seçilen heykel canlanıp yaptığını gösterir.
- İki takım: yanlışta hak öteki takıma geçer (altın 2, gümüş 1); ikisi de bilemezse ya da süre biterse doğru heykel gösterilir, puan yok.
- "Listening only": cümle yanlıştan sonra da yazılmaz. Ses kapalıysa düğmede hep yazar. Graphics auto/high/low: low küçük resimler (`-low`).
- Hedefin eşi başka iş yapar, bir başkası da aynı işi yapar: cümlenin iki yarısı da dinlenmelidir (`rules.ts`, testli).
- Yanlışta o heykel donar ve kendi cümlesi söylenir; sonra asıl cümle yazılı yinelenir. Süre biterse bekçi döner, doğru heykel gösterilir. İlk denemede altın, sonra gümüş, geç kalınca boş yıldız.
- Sürüklemek feneri gezdirir, dokunmak yakalar. Klavye: 1-4 heykel, boşluk yineler.

## Dosyalar
- `rules.ts` (`tests/freeze.test.ts`), `audio.ts` (Echo Cave'inkiyle aynı yapı), `main.ts`. `?test=1` `window.freeze` açar; `&nights=3` (bir salondaki gece), `&late=1`. Testler: `tests/freeze.test.ts`, `tests/browser/freeze.spec.ts`.
- Çizim: Blender çekimleri 2B tuvalde birleşir (gerçek zamanlı 3B değildir). Gece levhasının üstünde fener, gündüz levhasını gösterir; taş rengi oyunda üretilir.
- Görsel: `scripts/art/freeze/` → `sh all.sh CEKIMLER` sonra `python pack.py CEKIMLER ../../../games/freeze/img`. Ses: `scripts/voices/freeze_record.py`, paket `scripts/voices/echo.py`. Yeni salonların duruş ve araçları `free_time.py`, salon renkleri `hall.py` içindeki `THEME`; `pack.py CEKIMLER CIKTI 2` yalnız ikinci salonu paketler. Yeni cümleler: `freeze_record.py KAYIT salonlar`, sonra `freeze_pack.py`. Efekt ve ezgi: `sounds.py`. Ön sayfa resmi ve simge: `preview.py`.

## Yeni kişi ya da iş eklemek
`folk.py` (WHO, ACTIONS) ya da `free_time.py` (HALLS), `rules.ts`, `freeze_record.py` listeleri aynı olmalı; kelime dünya havuzunda resimli olmalı (`scripts/world/packs/freeze.json`). Cümle kayıtları oyunun kendisindedir (`voice/`, 144 + 496 cümle), havuzda yalnız kelimeler vardır.

## Denenmeyen
Gerçek telefon ve akıllı tahta. Kayıtlar konuşma tanıma ile denetlendi ("knight" ile "night" aynı okunur), kulakla değil.
