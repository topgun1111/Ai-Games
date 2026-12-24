# Cowboy Numbers — çalışma notları

Yeni bir sohbet önce bu dosyayı okusun. AG-037, 2026-12-24. Yalnız dünya sayfasında görünür. Adı değişirse: `index.html`, `game.json`, `scripts/art/cowboy/models.py` içindeki `logo`.

## Oyun
- Atış poligonu: şerif soruyu okur, üç hedef çıkar, doğru sayı vurulur. Üç durak: Main Street, Red Canyon, Starlight Ranch. Tek kişi 15, iki takım 12 soru.
- Sayılar: 1-20, 1-50, 1-100. Soru türleri (`rules.ts`, `Kind`): duyduğunu vur, yazıyı oku, rakamın adını bul, önce / sonra / arada, toplama, çıkarma, en büyük / en küçük, kaç tane, eksik sayı, tek / çift.
- Yanlış şıklar karıştırılan sayılardır: 13/30, 42/24, bir eksik, bir fazla, on eksik, on fazla.
- İlk atışta altın yıldız (100 + hız + seri), ikincide gümüş (50), sonra 10. İki yanlıştan sonra doğru hedef parlar. Boşa atışın cezası yoktur. Takımda yanlış, hakkı karşı takıma geçirir.
- Sonuçta kaçırılan sayılar listelenir, dokununca okunur. En iyi puan yalnız cihazda (`localStorage cowboy-numbers`); öğrenci bilgisi yoktur.
- Hedefler yalnız tahtadır; insana ya da hayvana ateş edilmez, tabancanın ucu oyuncak gibi turuncudur.
- Kumanda: dokunma, fare, klavye (1-2-3 soldan sağa hedefler, boşluk: yeniden dinle).

## Hedeflerin yeri (öğretmen bildirdi: birbirini örtüyordu)
`Stage.arrange`: her soruda tabela, şerif ve düğmenin ekrandaki yeri ölçülür; hedefler kalan boşluğa dizilir, yer darsa üçü birlikte küçülür. Hepsi aynı adımla gezinir, araları değişmez. Tabelayı ya da yerleşimi değiştirince tarayıcı testi (`tests/browser/cowboy.spec.ts`) bütün soru türlerini birçok ekranda dener.

## Kelime havuzu
Sayıları (0-100) ve kovboy kelimelerini `scripts/world/packs/cowboy.json` ile dünya havuzuna ekledi (docs/WORLD_WORDS.md). "Kaç tane" soruları havuzdaki resimlerin küçük kopyasını kullanır (`art/things.webp`).

## Görüntü
- Arka plan Blender'da çekilmiş tek büyük resimdir (levha), siper aynı çekimin saydam kesimidir. Hedefler, tabanca, kıymıklar ve parçacıklar Babylon.js ile gerçek zamanlıdır ve ikisinin arasına çizilir (`stage.ts`). Kamera yalnız döner; bu yüzden levha doğru görünür.
- `PLATE` (stage.ts) ile `CAM` (scripts/art/cowboy/west.py) aynı olmalıdır.
- "Faster graphics" yarım boy resim ve düşük çözünürlük kullanır; oyun yavaşlarsa kendiliğinden geçer. Mekân değişince eskisi bellekten atılır.
- `?test=1` testlere `window.cowboy` açar; `?level=2` seviyeyi seçer.

## Görsel ve ses üretimi
```
pip install bpy numpy scipy pillow opencv-python-headless OpenEXR     # RYE ve NUMFONT: ttf'ye çevrilmiş Rye ve home/fonts yazı tipi
cd scripts/art/cowboy
for m in town canyon ranch; do python scenes.py R/s $m 2560 40 beauty; python scenes.py R/s $m 640 16 env; done    # iki çekirdekte sahne başına ~20 dk
for p in gun face board logo small; do python models.py R/m $p; done
python pics.py R/h host; python pics.py R/w words; python pics.py R/w numbers      # guitar.png havuzdaki resimden
python pack.py R/s R/m R/h R/w ../../../games/cowboy/art     # sonra depo kökünde: node scripts/art/cowboy/env.mjs R/s games/cowboy/art
python sounds.py ../../../games/cowboy/sound; python ../../voices/cowboy.py R/v record; python ../../voices/cowboy.py R/v pack ../../../games/cowboy/voice
```
Taslak için genişliği küçültün (`scenes.py R/s town 620 14 beauty`, yarım dakika). Toplama ve çıkarmalar `sums.json` içindedir; değişirse sesleri de üretin.

## Sırada
- Akıllı tahtada hız denemesi, seslerin kulakla dinlenmesi (öğretmen).
- Yeni konu: `rules.ts` içinde `Ask` üreten yeni bir soru kaynağı (ör. havuzdan resimli kelimeler); hedef yazısı ve tabela hazırdır.

## Kaynak ve lisans
Bütün modeller, sahneler, müzik ve efektler bu oyun için koddan üretildi. Yazı tipleri: Rye ve Cowboy Slab (Zilla Slab'in rakamları değiştirilmiş kopyası), OFL 1.1 (`fonts/OFL.txt`).
