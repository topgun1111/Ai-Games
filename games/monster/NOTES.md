# Monster Lab (canavar atölyesi) — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-047, 2026-12-25. Yalnız dünya sayfası (`?world=1`); ekranda Türkçe yoktur. Adı değişirse: `index.html`, `game.json`, `scripts/art/monster/lab.py` içindeki `logo`.

## Oyun
- Oyuncak bir laboratuvar. Genç mucit canavarı tarif eder ("It's got three eyes and a long tail."); çocuk tepsilerden parçaları alıp canavara takar, büyük kolu çeker. Cam çan iner, bobinler çakar, buhar dolar. Doğruysa canavar uyanır, kendini tanıtır, dans eder ve üstteki sıraya zıplar; yanlışsa makine öksürür, yanlış parçalar titrer, cümle yeniden okunur. Şık ekranı yoktur; İngilizce yapılacak işin kendisidir.
- Tek kişi 8, iki takım 10 canavar. Sonda bütün canavarlar şenlikte dans eder; dokunulan kendi cümlesini söyletir.
- Seviyeler kalıpla belirlenir (`PATTERNS`, rules.ts): 1 `p-monster-count`, `p-monster-colour`; 2 `p-monster-and`; 3 `p-monster-many`, `p-monster-not`, `p-monster-none` (istenmeyen parça canavarın üstünde gelir, çıkarılır). `p-monster-mood` uyanıştaki yüzdür ve söylenir.
- İlk denemede altın, sonra gümüş. İki yanlıştan sonra eksik parçaların tepsisi, yanlış parçalar ve her şey doğru olunca kol parlar; "Listening only" kipinde cümle de yazılır. Değişmemiş canavarla ya da boş canavarla kol çekmek yanlış sayılmaz.
- İki takım: yanlışta sıra öteki takıma geçer (canavar olduğu gibi kalır, gümüş 1, altın 2 puan). İkisi de bilemezse makine canavarı kendi düzeltir, puan yoktur.
- Kullanım: tepsiye dokun (parça uçup takılır), canavardaki parçaya dokun (çıkar); sürükleme de olur. Kol: dokun ya da aşağı çek. Klavye: sağ/sol tepsiler ve kol, yukarı/aşağı canavarın parçaları, Enter, geri tuşu son parçayı çıkarır, 1-4 tepsiler, boşluk cümleyi yineler.

## Kurallar (`rules.ts`, `tests/monster.test.ts`)
- Yargılanan yalnız şudur: cümledeki parça sayısı, rengi ve boyuyla tam olmalı; "hasn't got" parçası hiç olmamalı; açık tepsilerden takılan başka parça fazladır. Canavarla hazır gelen ama cümlede geçmeyen parça ve sade yüz hiçbir zaman yanlış sayılmaz.
- Tepsiler: istenen parçalar ve iki ya da üç yanıltıcı (öteki boy, öteki renk, aynı renkte başka parça). Gövdenin ve süslerin rengi cümlede geçen renk olmaz.
- Göz ya da ağız sorulunca canavar gözsüz ya da ağızsız gelir; sorulmazsa sade yüzü vardır.

## Dosyalar
- `rules.ts` kurallar; `layout.ts` parçaların gövdedeki yerleri (her sayı için ayrı düzen), tepsi ve şenlik dizilişi; `monster.ts` kukla: göz kırpma, bakış, kuyruk, kol, nefes, dans, ağız; `tint.ts` boyama; `stage.ts` sahne; `audio.ts` ses; `main.ts` ekranlar ve akış.
- **Boyama:** her parça iki kez çekilir (renk 0 ve .5). Işık renkle doğrusal arttığından her renk bu ikisinden hesaplanır; yedi renk ve dört gövde için ayrı çekim gerekmez. Boyalar kare kare hazırlanır, iki iş kullanılmayan bırakılır.
- Canavarlar ortak kaydı kendi ses yüksekliğiyle söyler (`Toon`, audio.ts).
- `img/`, `sound/`, `preview.webp` üretilmiş dosyalardır; elle değiştirilmez. `?test=1` testlere `window.monster` açar, `&jobs=3` turu kısaltır.
- Kalite: Auto, oyun yavaşlarsa yarı boy resimlere geçer ve cihazda hatırlar (`localStorage monster-lab-world`: seviye, takım, dinleme, ses, kalite; öğrenci bilgisi yoktur).

## Görsel ve ses üretimi
```
pip install bpy numpy scipy pillow fonttools brotli
cd scripts/art/monster
TITAN=/yol/titan.ttf sh all.sh CEKIMLER                       # bütün son çekimler; yarıda kalırsa sürer
python pack.py CEKIMLER/p ../../../games/monster/img          # parça sayfaları, oda resimleri, parts.json, room.json
python sounds.py ../../../games/monster/sound                 # efektler, laboratuvar sesi ve iki özgün ezgi
node scripts/art/monster/preview.mjs http://127.0.0.1:8080 games/monster/preview.webp   # depo kökünde, site çalışırken
```
- `parts.py` parçalar, `lab.py` oda, şenlik salonu, mucit, çan, kol, tepsi, logo. Clock Town'ın takımını kullanır (`../clock`, `../words/wk.py`). Bütün modeller ve ezgiler özgündür ve koddandır. Yazı tipi Titan One (OFL, `fonts/TitanOne-OFL.txt`).
- Deneme: `python render.py CIKTI plate wide 640 8`, `python render.py CIKTI sprites .5 16 host_idle`.

## Son durum (2026-12-25 19:30)
Kullanım sınırı yüzünden durduruldu. Yaklaşık %70. Oyun oynanıyor. Kalan: oda çekimleri (j.sh), başlıkta Monster'ın son harfi kesik, telefonda bitiş ekranı (sipariş kâğıdı arkada kalıyor, altta gri boşluk, bilim insanı canavarın önünde), telefonda canavar ve tepsiler büyütülmeli, preview.webp, son testler.
Taslak çekimler aynı çalışma alanında /home/claude/tools/renders2 içinde olabilir; yoksa scripts/art/monster ile yeniden çizilir. Ortak kurallar: docs/SIX_GAMES.md.
