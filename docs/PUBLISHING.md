# Siteyi internette yayınlama

## Bir kez yapılacaklar
1. `site.json` doldurulur: `name` (sitenin adı), `url` (tam adres; alt klasördeyse klasörle birlikte, örnek `https://ornek.com/oyun`), `email` (herkese görünen iletişim adresi). `url` boşken arama motoru etiketleri, https yönlendirmesi ve hata sayfası ayarı yazılmaz; `email` boşken iletişim satırı görünmez.
2. Barındırma: PHP 8.1 ya da üstü, Apache ya da LiteSpeed, en az 1 GB yer (site yaklaşık 330 MB, 1.300 dosya).
3. https açılır. Sunucu https'i PHP'ye ve Apache'ye bildirmiyorsa (sonsuz yönlendirme görülürse) `.htaccess` içindeki `mod_rewrite` bölümü silinir ve yönlendirme barındırma panelinden yapılır.

## Her yayında
```
npm ci && npm run build && node scripts/host.mjs
```
`dist/` içindekiler yüklenir (`.htaccess` dosyaları dahil). Sunucudaki `data/` klasörüne DOKUNULMAZ: öğretmenin onayları ve parolası oradadır.

## Alastyr'a gönderme (AG-079)
Yeni yayın çıkınca `.github/workflows/hosting.yml` son yayını hazırlar ve `scripts/ftp-deploy.py` ile Alastyr'a gönderir; yalnız değişen dosyalar gider, sonunda sunucudaki dosyalar sayılır. Elle: Actions > Hosting > "Run workflow".

- GitHub gizli bilgileri: `ALASTYR_FTP_HOST` (sunucu adı; sertifika ada göre denetlenir), `ALASTYR_FTP_USER`, `ALASTYR_FTP_PASSWORD`. FTP hesabının klasörü `public_html`.
- `data/` klasörüne ve cPanel'in dosyalarına dokunulmaz; `.htaccess` içinde yalnız "BEGIN PlayTown" bölümü yenilenir. `site.json` ya da `scripts/host.mjs` değişince `node scripts/host.mjs --texts` çalıştırılır (testi: `tests/hosting.test.ts`).
- Alastyr'ın güvenlik duvarı GitHub makinelerinin bir kısmına hiç cevap vermez. İş "Sunucuya bağlanılamadı" derse yeniden çalıştırılır; başka bir makineden gider.
- `hosting/update.php` sunucuda zamanlanmış görev olarak da çalışabilecek biçimde yazıldı (AG-075, AG-076), ama Alastyr'daki cron 29.12.2026'da yeni yayını getirmedi. Nedeni bilinmiyor; cPanel'deki görev silinebilir.
- Sitenin sunucudaki IP adresi 5.2.85.141, FTP ve cPanel adresi `demeter.alastyr.com` (`ftp.playtownenglish.com` diye bir kayıt yoktur).
- Alan adının DNS'i Cloudflare'dedir ve info@ postası oradan yönlenir: nameserver DEĞİŞTİRİLMEZ.

## Yeni sunucuda ilk açılış
- `bank/` açılır; istenen kod sunucudaki `data/word-bank/kurulum-kodu.php` dosyasındadır. Hemen parola belirlenir.
- Sınıf oyunları yalnız onaylı kelimeleri gösterir. 28.12.2026'daki kelimeler onaylı gelir (`bank/approved.json`); öğretmenin panelde yaptığı değişiklikler ise yeni sunucuya kendiliğinden geçmez. Eski sunucudaki panelden yedek indirilir, yeni panelde yüklenir. Dünya oyunları bundan etkilenmez.
- Sitenin adresi Google Search Console'a eklenir, site haritası olarak `sitemap.php` verilir. `robots.txt` yalnız alan adının kökünde geçerlidir; site alt klasördeyse arama motorları onu okumaz, bu yüzden haritayı elle vermek gerekir.

## Gizlilik sayfası
`privacy.php` bugünkü durumu anlatır: hesap, reklam ve dış istek yok; ziyaretler adsız sayılır (docs/DASHBOARD.md). Reklam, sayaç, hesap ya da dışarıdan yüklenen bir şey eklenirse sayfa (İngilizce ve Türkçesi) ve `about.php` aynı değişiklikte güncellenir. Çocuk sitesinde reklam ve izleme için ayrı kurallar vardır (COPPA, GDPR, KVKK); metin bir hukukçuya gösterilmemiştir.

## Lisanslar
`credits.php` kullanılan başkasına ait işleri listeler. Yazı tipi lisansları derlemede `licenses/` klasörüne kopyalanır. Yeni bir kaynak eklenince sayfaya da yazılır.

## Denendi
Apache 2.4 ve PHP 8.3 ile `/oyun` alt klasöründe (2026-12-28): sayfalar, hata sayfası, `data` klasörünün kapalı olması, önbellek, sıkıştırma, parça parça ses indirme. Gerçek barındırmada denenmedi.

## Bugünkü durum (2026-12-29)
- https://playtownenglish.com Alastyr'dan yayınlanır (PC'nin açık olması gerekmez). Cloudflare'de `playtownenglish.com` ve `www` kayıtları A 5.2.85.141, vekil (proxy) açık, SSL "full". Eski hâline dönmek için ikisi de CNAME `7bbc203a-bbaf-46a5-81db-7217aa7f498b.cfargotunnel.com` yapılır.
- ufukvatan.com.tr öğretmenin PC'sindeki Rust Web Server Advanced'den Cloudflare tüneliyle çalışmaya devam eder (kendi isteği); PC kapalıysa o adres de kapalıdır.
- İletişim adresi info@playtownenglish.com; Cloudflare öğretmenin kendi kutusuna yönlendirir. Öğretmenin adı, kişisel e-postası, telefonu ve adresi siteye ya da depoya YAZILMAZ (kendi isteği).
- ufukvatan.com.tr aynı oyunları gösterir, asıl adres etiketi arama motorlarını playtownenglish.com'a yollar.
