# Lost Luggage — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra docs/SIX_GAMES.md dosyasını okusun. AG-049, 2026-12-25. Durum: **oynanabilir, denendi**; öğretmen henüz görmedi. Ad ve klasör adı geçicidir.

## Oyun
2D (Canvas, Blender çekimleri). Havaalanında bavul bandı döner; yolcu kaybettiğini tarif eder ("It's a small green suitcase with yellow stars."), çocuk doğru bavulu banttan alır.
Tek kişi 8, iki takım 10 yolcu; sonda yolcular uçakta el sallar, uçak kalkar.

## Kararlar
Kalıplar: 1. p-luggage-colour; 2. p-luggage-size; 3. p-luggage-with, p-luggage-not. Bantta cümleye uyan tek eşya vardır, ötekiler tek özelliğiyle ayrılır. Doğru bavul hep yeniden gelir, süre cezası yoktur.

## Bilinmesi gerekenler
- Salonun duvarında zaten tabela var; başlık, onu örten daha büyük bir tabelada durur (`#logo`).
- Uçağın pencereleri gerçek deliktir (`folk.py`, `plane`): yolcular arkadan çizilir. Delik parçaları gövdenin önüne taşmalı ama pencereden büyük olmamalı.
- Resimler `img/air.json` ile bulunur; elle değiştirmeyin, `pack.py` yazar.

## Denemek
`?world=1&test=1` testlere durum açar; `&jobs=3` oyunu kısaltır. Testler: `tests/luggage.test.ts`, `tests/browser/luggage.spec.ts`.

## Görsel ve ses üretimi
```
cd scripts/art/luggage               # bpy 5.x, numpy, pillow; CORBEN=Corben Bold ttf
for j in "bags 88 18" "marks 88 14" "folk 88 20" "props 88 20" "logo 120 32" "plane 84 32" "out 72 24" "plate_l 85 24" "plate_p 85 24"; do python3 render.py CEKIM $j; done
python3 pack.py CEKIM ../../../games/luggage/img
python3 sounds.py ../../../games/luggage/sound
```

## Kalanlar
Gerçek telefon ve akıllı tahtada deneme; öğretmenin görüşü.
