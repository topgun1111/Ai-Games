# Beş yeni dünya oyunu (AG-059)

Yeni bir sohbet önce bu dosyayı, sonra [SIX_GAMES.md](SIX_GAMES.md) içindeki çalışma sırasını okusun. Karar: 2026-12-26. Adlar geçicidir; oyun ve klasör adını öğretmen verir. Hepsi dünya sayfası içindir; kelime ve cümleler havuza (`bank/world/`) eklenir.

Teker teker yapılır: önce tek bölümlük deneme, öğretmen telefonda ve tahtada dener, sonra tamamlanır.

| Sıra | Oyun | Fikir | Dil |
|---|---|---|---|
| 1 | Echo Cave (2D) | Yarasa bir kelime söyler, iki tünel yanar (ship / sheep); doğru tünele uçulur, yanlışta kafasını çarpar | benzer sesler |
| 2 | Freeze! (3D) | Gece müzesinde heykeller canlanır; "The knight is dancing" duyulur, bekçi dönmeden doğru heykele fener tutulur | şimdiki zaman (-ing) |
| 3 | Zoo Olympics (3D) | "Who is faster, the penguin or the turtle?" Tahmin, sonra yarış; Freeze! ile aynı karakter hareketleri | karşılaştırma, can / can't |
| 4 | Weather Wizard (2D) | Köyün isteğine göre hava yapılır, köylüler giydirilir; yanlışta komik sonuç | hava, giysi, mevsim |
| 5 | Time Machine Mess (2D) | Şatoda telefon, mutfakta dinozor: sahne had / didn't have ile düzeltilir; Weather Wizard'ın motoru | geçmiş zaman |

Tiny Taxi listeden çıktı: aynı oyun zaten yayında (`games/taxi`).

## Ses denemesi (2026-12-26)
Öğretmen yeni kayıtların daha doğal olmasını istiyor. 16 kelime (ship/sheep, bat/bet, cat/cut, pen/pan, sick/thick, bag/back, pool/pull, fan/van) her sesle söyletildi, konuşma tanıma ile denetlendi. Öğretmen **B**'yi seçti (2026-12-26): yeni oyunların sesi budur.

| Örnek | Ses | İlk denemede doğru | En çok 4 denemede doğru |
|---|---|---|---|
| A (bugünkü) | Kokoro am_michael | 15/16 | 16/16 (`best` ile) |
| B | Supertonic 2, ses 5 | 13/16 | 16/16 |
| C (kalın) | Supertonic 2, ses 6 | 8/16 | 16/16 |
| D | Kokoro am_puck | 14/16 | 16/16 |

- Elenenler: Supertonic 7, 8, 9 (kelime ya da cümle yutuyor); Pocket TTS (tek kelimeyi atlıyor, "a" ekliyor).
- Aksan ve doğallık kulakla denetlenmedi; tanıma yalnız kelimenin anlaşıldığını gösterir.
- Supertonic: k2-fsa/sherpa-onnx `tts-models` içindeki `sherpa-onnx-supertonic-tts-int8-2026-03-06`, sherpa-onnx 2.0.4 ile çalışır. Kod MIT, model OpenRAIL-M: reklamlı sitede kullanılabilir, ama sesin yapay olduğu belirtilmelidir (giriş ekranında "Computer-made voice").
- Kurulum: Python 3.12 gerekir (3.13'te spacy kurulmuyor).

## Sırada
1. Echo Cave (`games/echo/NOTES.md`) ve Freeze! (`games/freeze/NOTES.md`) tamamlandı. 2. Zoo Olympics denemesi dal `claude/AG-059-zoo` üzerinde (`games/zoo/NOTES.md`), öğretmenin görüşünü ve yeni adı bekliyor ("Olympics" korunan marka). 3. Weather Wizard.
