# Free Time Club — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-060, 2026-12-26. Yalnız Türkiye tarafı: 4. sınıf 4. ünite (Free Time). Oyunun ve klasörün adı geçicidir, öğretmen değiştirebilir (`index.html`, `game.json`, `scripts/art/free-time/park.py` içindeki `logo`).

## Oyun
- **Words:** çocuk "I like fishing." der, doğru resimli balon patlatılır. Yanlış balon kendi adını yazar ve söyler.
- **Listen:** "I like fishing, but I don't like playing the piano." Dört resimden ikisi "I like" ve "I don't like" kutularına konur (sürükle ya da dokun-dokun).
- **Sentences:** kelimeler sıralanır. Easy: etkinlik tek parça (8 parça); Hard: her kelime ayrı. İki sıra da doğrudur ("I don't like ..., but I like ..."). Yanlışta doğru baş kalır, gerisi döner. Hoparlör cümleyi söyler; yardım sayılır, yıldız vermez.
- Set 1: programdaki 12 etkinlik + swimming, riding a bike, fishing, playing the piano. Set 2: ünitenin bankadaki öteki 15 etkinliği + playing the guitar. Her kipte seçilen setin her etkinliği tam bir kez geçer.
- İki yanlıştan sonra doğru olan parlar. İki takımda her sorudan ve her yanlıştan sonra sıra geçer.

## Dosyalar
- `activities.json` etkinlikler (banka kimliği, yazılışı ve emojisiyle), `rules.ts` kurallar, `main.ts` ekranlar ve akış, `audio.ts` ses. Resimler ortak bankadandır (`engine/pictures.ts`).
- Çocuklar ve efektler `games/achoo` klasöründendir: oradaki `stage.ts`, `img`, `sound` değişirse bu oyunu da deneyin.
- Kelime listesi sabittir, öğretmen panelinden değişmez.
- `?test=1` testlere `window.club` açar ve beklemeleri kısaltır. Testler: `tests/free-time.test.ts`, `tests/browser/free-time.spec.ts`.

## Ses
Oğlanlar ve anlatıcı (`main`): Supertonic 2, ses 5 (öğretmenin seçimi, 2026-12-26; AG-062). Doğru duyulmayan kayıt Kokoro ile söyletilir. Giriş ekranındaki "Computer-made voice" yazısı model lisansı gereğidir, silinmemeli.

## Üretim
```
TITAN=titan.ttf python scripts/art/free-time/park.py /is/park logo 1500 20      # bpy 5.x; wide 2400 14; tall 1200 14
python scripts/art/free-time/pack.py /is/park games/free-time/img
python scripts/voices/free_time.py /is/ses record main (ve second); ... pack games/free-time/voice
python scripts/art/free-time/sounds.py games/free-time/sound
```
2400 genişlikte çekimle ses kaydı aynı anda 8 GB belleğe sığmaz; ayrı ayrı çalıştırın.

## Kalanlar
Gerçek akıllı tahtada deneme, kayıtları kulakla dinleme (409 kayıt konuşma tanımadan hatasız geçti), öğretmenin görüşü. Kızların sesi Kokoro af_heart; öğretmen yeni bir kız sesi seçerse yalnız `second` yenilenir.
