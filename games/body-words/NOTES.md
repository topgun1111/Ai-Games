# Body Words — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-085, 2026-12-31. Yalnız Türkiye tarafı: 2. ve 3. sınıf, 3. ünite (Personal Life). Ad geçicidir, öğretmen değiştirebilir (`index.html`, `game.json`, `draw.py` içindeki `logo`, `home/search.json`, `home/games.json`, README).

## Oyun
- Ortada çocuk, çizgilerin ucunda boş çerçeveler; öğrenci yazılı kelimeyi yerine koyar. **2. sınıf Elif** (14 kelime), **3. sınıf Can** (21 kelime). `?grade=2|3` sınıfı seçer; girişte değiştirilebilir.
- Bölümler: 2. sınıf Face, Body, Mix; 3. sınıf Face, Mouth (kamera ağza yaklaşır), Body, Back (Can arkasını döner), Mix. Bütün oyun 24 ve 42 kelime. Mix: bir yer gösterilir, dört kelimeden doğrusu konur; yanlış yapılanlar önce gelir.
- Çoğullar (`teeth`, `feet`) çatallı çizgiyle, bölgeler (`face`, `head`, `body`, `back`, `leg`, `mouth`) kesik halkayla gösterilir.
- **Ses yönerge vermez** (öğretmenin kararı): yalnız yerine konan kelimeyi ve bir cümlesini okur. Yanlışta kart döner, söz yoktur; iki yanlıştan sonra doğru çerçeve parlar. Bölüm sonunda "Listen again" kelimeleri sırayla okur, arada sınıf tekrar eder; konmuş kelimeye ya da vücuttaki yerine dokununca yeniden okunur.
- Kart sürüklenir ya da dokun-dokun; doğrudan vücuda da bırakılabilir. Klavye: Tab ve Enter. İki takımda her hamleden sonra sıra geçer.

## Dosyalar
- `rules.ts` bütün içerik: `WORDS`, `SPOTS` (yerler, çocuğun ölçüsüyle), `ROUNDS`, `NEAR` (Mix'te birlikte gelmeyenler), `LINES`. Ses aracı ve test onu buradan okur: yalnız silinebilir TypeScript yazılır.
- `stage.ts` çizim: `kid()` katman sırası, `FRAME` kameranın gördüğü alan, `wire()` çizgi. `main.ts` akış; `place()` çerçeveleri dizer: yatayda iki yana, dik ekranda yüz ve ağızda üste ve alta.
- Çocuk, kıyafet, arka plan `games/crazy-weather/img`, ezgi `games/crazy-weather/sound`, efektler `games/achoo/sound` klasöründendir: o dosyaların adı ya da `art.json` değişirse bu oyun da denenmelidir. Kendi çizimleri `img/parts.webp`.
- `?test=1` testlere `window.body` açar ve beklemeleri kısaltır; `&rounds=2` bölümleri kısaltır. Testler: `tests/body-words.test.ts`, `tests/browser/body-words.spec.ts`.

## Kararlar
- Cümleler: 2. sınıf "I've got two ears.", 3. sınıf "He's got two ears."; tek olanlarda "This is my head." / "This is his chin.". Bankadaki kalıplara uyar ama bankada tek tek yoktur; öğretmene söylendi.
- Ses Supertonic 2, ses 5; girişteki "Computer-made voice" yazısı model lisansı gereğidir.

## Üretim
```
cd scripts/art/body-words
TITAN=titan.ttf python draw.py /is/art 64            # bpy 5.x; yaklaşık 4 dk
python pack.py /is/art ../../../games/body-words/img
python ../../voices/body_words.py /is/ses record     # docs/SOUND.md; sonra record kusurlu, sonra pack ../../../games/body-words/voice
CHROMIUM_PATH=... node scripts/art/body-words/preview.mjs http://127.0.0.1:5173 games/body-words   # depo kökünde; sonra python scripts/art/share.py
```

## Kalanlar
Gerçek telefon ve akıllı tahtada deneme, kayıtları kulakla dinleme, öğretmenin görüşü ve oyunun adı.
