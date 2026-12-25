# Crane Master — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra docs/SIX_GAMES.md dosyasını okusun. AG-045, 2026-12-25. Durum: yapılıyor (kısa süre dondurulmuştu, öğretmen sürdürülmesini istedi). Ad ve klasör adı geçicidir.

## Oyun
3D (Babylon.js). Oyuncak liman: vinçle söylenen oyuncak kaldırılır ("Pick up the big red ball.") ve söylenen yere konur ("Put it on the blue truck.").
Tek kişi 8, iki takım 10 yük; sonda gemi ve tren yüküyle yola çıkar.

## Kararlar
Kalıplar: 1. p-crane-pick ve p-crane-put; 2. p-crane-size; 3. p-crane-look, p-crane-load. Alanda cümleye uyan tek nesne vardır, ötekiler tek özelliğiyle ayrılır. Büyük ile küçük arası en az 1,7 kat.

## Hazır olanlar
Kurallar ve testleri (14 test geçiyor), oyuncak modellerinin betiği.

## Kalanlar
Liman, vinç, araçlar, görevli; oyun kodunun hemen hepsi, sesler, ekranlar, testler.

## Son durum (2026-12-25 19:30)
Kullanım sınırı yüzünden durduruldu. Yaklaşık %50. Oyun kodu ve sesler yazıldı. Kalan: liman ve insan çekimleri (harbour.py en çok 2048 px, people.py), ekran denemeleri, preview.webp, testler.
Taslak çekimler aynı çalışma alanında /home/claude/tools/renders2 içinde olabilir; yoksa scripts/art/crane ile yeniden çizilir. Ortak kurallar: docs/SIX_GAMES.md.
