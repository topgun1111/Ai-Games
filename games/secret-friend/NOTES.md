# Secret Friend — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-087, 2026-12-31. Yalnız Türkiye tarafı: 4. sınıf 4. ünite (Free Time). Ad geçicidir, öğretmen değiştirebilir (`index.html`, `game.json`, `draw.py` içindeki `logo`, `home/search.json`, `home/games.json`, README).

## Oyun
- Apartmanda 6 ya da 12 çocuk, her pencerenin altında sevdiği üç etkinlik. Biri kapının arkasındaki gizli arkadaştır. Öğrenci etkinlik kartına dokunup sorar ("Do you like flying a kite?"), "Yes, I do." ya da "No, I don't." duyar, **uymayanların perdesini kendisi kapatır**. Tek pencere kalınca kapı açılır, çocuk "It's me! I like ..." der.
- Bazı cevaplar çok hızlı ya da çok kısık gelir: "Slowly, please." hızlıyı, "Can you say that again, please?" kısığı düzeltir; öteki cümle aynı sesi bir daha duyurur. İlk soru hep nettir, ikisi arka arkaya gelmez (`Mumbles`).
- Seviyeler: 6 friends (6 etkinlik), 12 friends (8 etkinlik), Read (12 çocuk, kartlarda yalnız yazı). Short 2 arkadaş; Long 6 ya da 4 arkadaş, 32 etkinliğin hepsi gelir.
- Tek kişi: az soru, az yanlış perde çok yıldız (`starsOf`). İki takım: her sorudan ve her yanlış perdeden sonra sıra geçer, son perdeyi kapatan takım arkadaşı bulur.
- Soru sırasında pencereye dokununca çocuk sevdiklerini söyler.

## Kararlar
- Kapının arkasından hep aynı erkek sesi gelir ve gölge kimseye benzemez: kız mı erkek mi belli olursa ipucu olur. Kapı açılınca kızlar kadın sesiyle konuşur.
- Dağılım: her çocuğun üçlüsü ayrıdır, her etkinliği seven sayısı dengelidir. Benzer resimler (`NEAR`) aynı turda gelmez.

## Dosyalar
- `rules.ts` bütün kurallar; `stage.ts` çizim (ölçüler `WIN`); `main.ts` akış ve yerleşim (`layout`: yatayda kapı sağda, dik ekranda üstte); `audio.ts` ses: hızlı ve kısık cevap aynı kaydın hızlandırılmış (3 kat) ve ters çevrilip boğulmuş hâlidir. 2,15 kat hız ve yalnız boğma denendi, söz hâlâ anlaşılıyordu.
- Başka oyunlardan: etkinlikler `games/free-time/activities.json` ve `rules.ts`, ezgi `games/free-time/sound`, kuklalar `games/detective/puppet.ts` ve `img`, efektler `games/achoo/sound`. Onlar değişirse bu oyunu da deneyin. Elif ile Can `img/duo.webp` içinde hazır resimdir.
- `?test=1` testlere `window.friend` açar, beklemeleri kısaltır; `&rounds=1` turu kısaltır. Testler: `tests/secret-friend.test.ts`, `tests/browser/secret-friend.spec.ts`.

## Üretim
```
cd scripts/art/secret-friend
TITAN=titan.ttf python draw.py /is/art 72                                   # bpy 5.x; yaklaşık 3 dk
(depo kökünde) CHROMIUM_PATH=... node scripts/art/secret-friend/duo.mjs /is/art   # Elif ile Can
python pack.py /is/art ../../../games/secret-friend/img
python ../../voices/secret_friend.py /is/ses record main (ve second); ... pack ../../../games/secret-friend/voice   # docs/SOUND.md
CHROMIUM_PATH=... node scripts/art/secret-friend/preview.mjs http://127.0.0.1:5173 games/secret-friend   # depo kökünde; sonra python scripts/art/share.py
```
Girişteki "Computer-made voice" yazısı model lisansı gereğidir.

## Kalanlar
Gerçek telefon ve akıllı tahtada deneme, kayıtları kulakla dinleme, öğretmenin görüşü ve oyunun adı.
