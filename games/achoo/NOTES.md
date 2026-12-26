# Body Detective (organları yerine takma) — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-055, 2026-12-26. Yalnız Türkiye tarafı: 2. sınıf 3. ünite (Personal Life). Adını öğretmen koydu (26.12.2026); önceki adı "Achoo!" idi. Klasör `achoo` olarak kaldı ki paylaşılmış bağlantılar bozulmasın. Ad: `index.html`, `game.json`, `scripts/art/achoo/toys.py` içindeki `logo`.

## Oyun
- Oyuncak çocuk hapşırır, parçaları saçılır. **Listen:** "Where is my nose?" duyulur, parça minderden alınıp yerine takılır. **Read:** minderlerde parçanın kendisi değil yazılı kelimesi vardır; takınca parça ortaya çıkar. **Free play:** her parça her yere takılır, puan yoktur.
- Yanlış yer: parça orada durur (komik görünüm), oyuncak "Oops! That's my ear!" der ve hapşırıp parçayı geri atar. İki yanlıştan sonra doğru minder ve yer parlar. İki takımda yanlışta sıra geçer.
- Çiftlerin eşi kendi zıplayıp gelir: "I've got two eyes!". Oyuncak bitince iki dokunma sorusu: "Touch my face!" (face, tooth, body, finger).
- Tur: yüz 2 oyuncak, vücut 2, hepsi 1. Sürükleyerek ya da dokun-dokun; klavye: oklar, Enter, boşluk.
- Akıllı tahta: minderler iki yanda ve altta durur (küçük çocuk yetişsin), dokunma alanı geniştir. Yavaş cihazda çözünürlük kendi düşer (`localStorage achoo`).

## Dosyalar
- `rules.ts` kelimeler (banka kimlikleriyle), yerler, sıra, `angleOf`/`turnOf`/`growOf`: her parçanın her yanlış yerdeki yönü ve boyu. `stage.ts` çizim, `spotOf` yerlerin konumu. `main.ts` akış. `audio.ts` ses.
- Kelime listesi sabittir (müfredattaki "Parts of the body"); Türkçe karşılık onaylı bankadan yenilenir.
- `img/`, `sound/`, `voice/`, `preview.webp` üretilmiştir:
```
TITAN=/yol/titan.ttf python scripts/art/achoo/toys.py /is/a 1 72          # parçalar
python scripts/art/achoo/shop.py /is/s wide 2400 40; ... tall 1100 40       # atölye
TITAN=- python scripts/art/achoo/pack.py /is/a /is/s games/achoo/img      # face.webp: preview.mjs yazar
python scripts/voices/achoo.py /is/ses record main (ve second); ... pack games/achoo/voice
python scripts/art/achoo/sounds.py games/achoo/sound /is/ses                # achoo_main.wav, achoo_second.wav gerekir
```
- Hapşırık sesi: `voicekit.synth('Achoo!', ses, .8, LEADS[0])`, `SAY['Achoo']='əˈʧˈu'`.

## Kalanlar
Gerçek akıllı tahtada deneme, kayıtları kulakla dinleme, öğretmenin görüşü. Bankadaki cümle kalıplarında olmayan "Where is my...?", "Touch my...!" cümleleri öğretmen onayı bekler.
