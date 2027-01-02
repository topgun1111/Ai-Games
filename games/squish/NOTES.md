# Squish! (geçici ad) — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-110. **Deneme: sitede yayında değil, main'e birleştirilmedi.** Öğretmen görüp adını verince tamamlanacak.

## Oyun
- Hamur karakterler stop motion ile değişir: çocuk weak ↔ strong, kız straight ↔ curly. 8 tur: cümleyi duyup kelime seçme (make), zıttını bulma (gap), "What does he/she look like?" (look, tabela kapalı), yalnız dinleme (listen).
- Yanlışta karakter ezilip geri gelir, aynı soru sürer. İlk denemede bilinen tur yıldız verir. 1-3 tuşları cevap, boşluk yeniden dinletir.

## Dosyalar
- `rules.ts` turlar. `clip.ts` kare paketi: kareler saniyede 12; `idle` bekleme, `from`-`to` değişim, `dent` ezilme kareleri. Ters yön aynı karelerin tersidir. `main.ts` sahne ve akış, `audio.ts` ses.
- `clip/*.bin` art arda webp kareler, `*.json` yerleri. `boy.webp`, `girl.webp`: aynı sahnenin 2.6 kat geniş boş resmi, ekranın kalanını doldurur.
- `?test=1` hızlı oynatır ve `window.squish` açar.

## Görsel ve ses üretimi (`scripts/art/squish/`)
- Python 3.13, `pip install bpy==5.3.1 scikit-image scipy`; klasörde `fonts/Fredoka.ttf` olmalı. Kare başı yaklaşık 35 sn (2 çekirdek).
- `strong.py "range(0,96)" 75 16 KLASOR`, `curl.py "range(0,57)" 75 16 KLASOR`, sonra `pack.py KLASOR strong|curl`. `var.py AD 75 16 KLASOR`: tek kare örnekler (old, lazy, sunglasses). `plate.py strong|straight CIKTI.png`: boş sahne.
- Efektler `snd.py` ile hesaplandı, kayıt yok. Konuşma: Supertonic 2, ses 5, `scripts/voices/squish.py`; giriş ekranındaki "Computer-made voice" yazısı kalmalı.
- Yazı tipi Fredoka (OFL).

## Sıradaki
Öğretmenin onayı ve adı; sonra young/old, lazy/hardworking, good/bad, pretty/ugly (ugly insan için kullanılmasın), nice; sınıf 3 kelimelerinin bankada onayı; ünite kaydı, `home/games.json`, `home/search.json`, önizleme, pinler.
