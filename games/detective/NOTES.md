# Little Detective — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra docs/SIX_GAMES.md dosyasını okusun. AG-048, 2026-12-25. Durum: **oynanabilir, denendi**; öğretmen henüz görmedi. Ad ve klasör adı geçicidir.

## Oyun
2D (Canvas, Blender çekimleri). Köy şenliğinde pastayı kim yedi? İpuçları ("She's wearing a green scarf.") geldikçe uymayan konuklar gönderilir, kalan kişi büyüteçle gösterilir.
Tek kişi 5, iki takım 6 olay; sonda herkesin dans ettiği şenlik.

## Kararlar
Kalıplar: 1. p-detective-hair, p-detective-wears; 2. p-looks, p-wears, p-detective-both; 3. p-detective-mix, p-detective-not, p-wears-not. Her ipucu en az bir konuğu eler, hepsi birlikte tek kişi bırakır. Suç ve polis havası yoktur; pastayı yiyen güler, özür diler.

- Uyan misafir gönderilmez: başını sallar, ipucu yinelenir, yanlış sayılır. Uymayan son misafir gidince sıradaki ipucu kendi gelir (öğretmen "Next clue"da takıldı, 2026-12-26); düğme yalnız erken ilerlemek isteyene kalır ve unutulan misafir varken ipucu getirmez. İki yanlıştan sonra uyanlar parlar.
- Basılı tutunca büyüteç yüzü gösterir (göz rengi, çil); ipucu kartının altında kalır.

## Dosyalar
- `rules.ts` olay kurma ve denetim; `layout.ts` kim nerede durur; `puppet.ts` parçalardan misafir; `stage.ts` çizim; `audio.ts` ses; `main.ts` ekranlar ve akış. `img/`, `sound/`, `preview.webp` üretilmiştir.
- `?world=1&test=1` testlere `window.detective` açar; `&cases=2` turu kısaltır. Testler: `tests/detective.test.ts`, `tests/browser/detective.spec.ts`.

## Görsel ve ses üretimi
```
cd scripts/art/detective                      # bpy 5.x, numpy, pillow; GALINDO=galindo.ttf (fonts/ içindeki woff2'nin ttf hali)
python3 party.py SAHNE wide 2048 20; python3 party.py SAHNE tall 1100 20
python3 props.py ESYA 1 24; python3 guests.py PARCA 270 24     # biten atlanır
python3 pack.py PARCA ESYA SAHNE ../../../games/detective/img
python3 sounds.py ../../../games/detective/sound
```
Giysi ve saç iki kez çekilir (siyah ve açık gri boya); pack.py bütün renkleri bu ikisinden hesaplar.

## Kalanlar
Gerçek telefon ve akıllı tahtada deneme; öğretmenin görüşü.
