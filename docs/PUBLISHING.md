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

## Alastyr'a kendiliğinden yükleme (AG-075)
Ana dalın testleri geçince `.github/workflows/hosting.yml` siteyi derler ve `scripts/ftp-deploy.py` ile yükler; Actions > Hosting > "Run workflow" ile elle de başlatılır. Yalnız değişen dosyalar gider. `data/`, `.well-known/` ve yükleyicinin koymadığı dosyalar silinmez, değiştirilmez.

- GitHub'da üç gizli bilgi gerekir (Settings > Secrets and variables > Actions): `ALASTYR_FTP_HOST` (sunucu adı; IP değil, sertifika ada göre denetlenir), `ALASTYR_FTP_USER`, `ALASTYR_FTP_PASSWORD`. Yoklarsa iş hiçbir şey yüklemeden biter.
- cPanel'de bunun için ayrı bir FTP hesabı açılır, klasörü tam olarak `public_html` olur. PHP sürümü cPanel'de "Select PHP Version" ile 8.2 ya da üstü seçilir.
- Yüklemeden sonra site doğrudan barındırma sunucusundan denenir; alan adının oraya bakması gerekmez.
- Alan adının DNS'i Cloudflare'dedir ve info@ postası oradan yönlenir. Taşırken nameserver DEĞİŞTİRİLMEZ; yalnız Cloudflare'deki site kaydı Alastyr sunucusuna çevrilir.
- Yazarken durum: gerçek sunucuda henüz denenmedi, yerel bir FTPS sunucusunda denendi.

## Yeni sunucuda ilk açılış
- `bank/` açılır; istenen kod sunucudaki `data/word-bank/kurulum-kodu.php` dosyasındadır. Hemen parola belirlenir.
- Sınıf oyunları yalnız onaylı kelimeleri gösterir. 28.12.2026'daki kelimeler onaylı gelir (`bank/approved.json`); öğretmenin panelde yaptığı değişiklikler ise yeni sunucuya kendiliğinden geçmez. Eski sunucudaki panelden yedek indirilir, yeni panelde yüklenir. Dünya oyunları bundan etkilenmez.
- Sitenin adresi Google Search Console'a eklenir, site haritası olarak `sitemap.php` verilir. `robots.txt` yalnız alan adının kökünde geçerlidir; site alt klasördeyse arama motorları onu okumaz, bu yüzden haritayı elle vermek gerekir.

## Gizlilik sayfası
`privacy.php` bugünkü durumu anlatır: hesap, reklam, sayaç ve dış istek yok. Reklam, sayaç, hesap ya da dışarıdan yüklenen bir şey eklenirse sayfa (İngilizce ve Türkçesi) ve `about.php` aynı değişiklikte güncellenir. Çocuk sitesinde reklam ve izleme için ayrı kurallar vardır (COPPA, GDPR, KVKK); metin bir hukukçuya gösterilmemiştir.

## Lisanslar
`credits.php` kullanılan başkasına ait işleri listeler. Yazı tipi lisansları derlemede `licenses/` klasörüne kopyalanır. Yeni bir kaynak eklenince sayfaya da yazılır.

## Denendi
Apache 2.4 ve PHP 8.3 ile `/oyun` alt klasöründe (2026-12-28): sayfalar, hata sayfası, `data` klasörünün kapalı olması, önbellek, sıkıştırma, parça parça ses indirme. Gerçek barındırmada denenmedi.

## Bugünkü durum (2026-12-28)
- Site https://playtownenglish.com adresinde, öğretmenin PC'sindeki Rust Web Server Advanced'den Cloudflare tüneliyle yayınlanır. PC kapalıysa site de kapalıdır.
- İletişim adresi info@playtownenglish.com; Cloudflare öğretmenin kendi kutusuna yönlendirir. Öğretmenin adı, kişisel e-postası, telefonu ve adresi siteye ya da depoya YAZILMAZ (kendi isteği).
- `site.json` içindeki `url` https://playtownenglish.com (AG-067). Rust uygulaması 0.2.22'den beri siteyi kısa adreslerden sunar (`/games/taxi/`); daha eski uygulamada bu adresler açılmaz. ufukvatan.com.tr aynı klasörü gösterir, asıl adres etiketi arama motorlarını playtownenglish.com'a yollar.
