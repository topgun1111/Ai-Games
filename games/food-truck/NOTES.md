# Food Truck — çalışma notları

Yeni bir sohbet önce bu dosyayı, sonra docs/SIX_GAMES.md dosyasını okusun. AG-044, 2026-12-25. Durum: **DONDURULDU, yarım**. Öğretmen 2026-12-25 günü oyun tasarımını şimdilik durdurdu; istemeden sürdürülmez, main'e girmez. Ad ve klasör adı geçicidir.

## Oyun
3D (Babylon.js). Oyuncu yemek kamyonunun içinden parka bakar; müşteri sipariş verir ("I'd like a hamburger with two tomatoes, please."), çocuk malzemeleri dizer, zili çalıp servis eder. Yemekler: hamburger, sandwich, pancake.
Tek kişi 8, iki takım 10 müşteri. Gün sabahtan akşama geçer; sonda müşteriler kamyonun önünde yemek yer.

## Kararlar
Kalıplar: 1. seviye p-truck-one ve arada p-truck-drink; 2. p-truck-count, p-truck-and; 3. p-truck-two, p-truck-no. p-truck-no'da istenmeyen malzeme yemeğin üstünde hazır gelir, çocuk çıkarır. Sayı söylenmemişse o malzemeden bir ya da daha çok doğrudur; söylenmişse tam olmalıdır.

## Hazır olanlar
Kurallar ve testleri (13 test geçiyor), yemek modelleri, mekân ve on müşteri resmi, sesler, sahne kodu. main.ts yazılıyordu.

## Kalanlar
main.ts, ekran denemeleri, game.json, preview.webp, tarayıcı testi.
