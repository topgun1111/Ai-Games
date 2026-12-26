# Crane Master — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra docs/SIX_GAMES.md dosyasını okusun. AG-045, 2026-12-25. Durum: **oynanabilir, denendi**; öğretmen henüz görmedi. Ad ve klasör adı geçicidir.

## Oyun
3D (Babylon.js). Oyuncak liman: vinçle söylenen oyuncak kaldırılır ("Pick up the big red ball.") ve söylenen yere konur ("Put it on the blue truck.").
Tek kişi 8, iki takım 10 yük; sonda gemi ve tren yüküyle yola çıkar.

## Kararlar
Kalıplar: 1. p-crane-pick ve p-crane-put; 2. p-crane-size; 3. p-crane-look, p-crane-load. Alanda cümleye uyan tek nesne vardır, ötekiler tek özelliğiyle ayrılır. Büyük ile küçük arası en az 1,7 kat.

## Bilinmesi gerekenler
- Vinç her oyuncağa yetişmeli: kol boyu `L.reach`; telefonda önde solda duran oyuncağa yetişmeyen eski sınır oyunu kilitliyordu. Birim testi bunu iki düzende de sınar.
- `until()` en çok 4 saniye bekler; vinç bir yere varamazsa oyun yine sürer.
- Yavaş aletlerde hareket ağır çekime dönmesin diye uzun kare küçük adımlara bölünür.
- Ok tuşları bütün oyuncakları soldan sağa dolaşır.

## Denemek
`?world=1&test=1` testlere durum açar; `&jobs=3` oyunu kısaltır. Testler: `tests/crane.test.ts`, `tests/browser/crane.spec.ts`.

## Görsel ve ses üretimi
```
cd scripts/art/crane                 # bpy 5.x, numpy, pillow; BOWLBY=Bowlby One ttf
python3 harbour.py CEKIM wide day 2048 24     # sonra dusk 1024 20, water 512 4; aynısı tall 1200 ile
python3 people.py KISILER 1 24
python3 pack.py ../../../games/crane/art/models.bin   # oyuncak modelleri (toys.py)
python3 sounds.py
```

## Kalanlar
Gerçek telefon ve akıllı tahtada deneme; öğretmenin görüşü.

Klavye: ok tuşları seçer, Enter kancayı indirir, boşluk (ya da L) cümleyi yineler (AG-054; bütün oyunlarda aynı).
