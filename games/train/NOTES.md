# Sentence Train — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra docs/SIX_GAMES.md dosyasını okusun. AG-046, 2026-12-25. Durum: yapılıyor (kısa süre dondurulmuştu, öğretmen sürdürülmesini istedi). Ad ve klasör adı geçicidir.

## Oyun
2D (Canvas, Blender çekimleri). Kelime vagonları sırayla lokomotife bağlanır; cümle doğruysa tren cümleyle yola çıkar, yanlışsa ilk yanlış yerden sonrası çözülüp geri gelir.
Tek kişi 8, iki takım 10 tren. Her durakta başka manzara ve yeni bir oyuncak yolcu; sonda şenlikli son istasyon.

## Kararlar
Lokomotif soldadır, cümle soldan sağa okunur. Çok kelimeli havuz kelimesi (post office, next to) tek vagondur; küçük kelimelerin sesi `train` paketindedir. 3. seviyede bir vagon fazladır. Birden çok doğru sıra varsa hepsi kabul edilir.

## Hazır olanlar
Kurallar ve testleri (18 test geçiyor), sesler, bütün ekranların ilk hali; oyun taslak resimlerle açılıyor. Son kalite çekimler sürüyordu (`all.sh`, yarıda kalırsa sürer).

## Kalanlar
Son çekimler ve paketleme (img/ içindekiler taslaktır); 1366x768'de alttaki vagonların kesilmesi düzeltilmeli; bütün ekran boyları, preview.webp, tarayıcı testi.

## Son durum (2026-12-25 19:30)
Kullanım sınırı yüzünden durduruldu. Yaklaşık %75. Oyun oynanıyor. Kalan: son çekimler (job.sh; land.py village), 4K ve 1080p'de sürücü paneli ile lambaları büyütmek, 1024x768'de beş resimli panelde yazı taşması, preview.webp, son testler.
Taslak çekimler aynı çalışma alanında /home/claude/tools/renders2 içinde olabilir; yoksa scripts/art/train ile yeniden çizilir. Ortak kurallar: docs/SIX_GAMES.md.
