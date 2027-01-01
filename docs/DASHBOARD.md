# Yönetim paneli (AG-081)

`dashboard/` tek kapıdır: Ziyaretçiler, Kelime bankası, Dünya kelimeleri, Botlar. Hepsi kelime bankasının şifresiyle açılır (`bank/lib.php`, 30 günlük giriş). Girişi olmayan `bank/?next=...` adresine gider, şifreden sonra istediği sayfaya döner.

**Giriş:** ana sayfanın ve `/turkiye/` sayfasının altındaki çark simgesi (`panel_link()`, `home/site.php`; yazısı görünmez). Panel menüsündeki "Ana sayfa" siteye döner (AG-095).

**Yeni bölüm eklemek:** `dashboard/` içine `panel_start()` ile başlayan bir sayfa, `bank/menu.php` içindeki `PANEL_MENU` listesine bir satır, `bank/dashboard.js` içindeki `NEXT` listesine aynı ad.

## Ziyaretçi sayacı
- `home/visit.js` (yaklaşık 0,8 KB) sayfanın içine yazılır; ek dosya inmez. Sayfa yüklendikten 1,5 saniye sonra, tarayıcı boşken `home/visit.php` adresine arka planda bir istek gönderir. Sayfa gizlenince açık kaldığı saniyeyi de gönderir. Sayfanın açılışını bekletmez; sunucu cevap vermese de oyun çalışır.
- Oyun sayfalarına derlemede (`scripts/share-tags.mjs`), PHP sayfalarına `site_tags()` ile eklenir. PHP sayfalarının CSP başlığında kodun özeti bulunur; kod değişince kendiliğinden değişir.
- Kayıt ve gizlilik kuralları `home/visits.php` başında yazılıdır. Çerez yok, IP yazılmaz, kişi ertesi gün tanınmaz. Kural değişirse `privacy.php` de değişir.
- Sayılmayanlar: botlar, panele giriş yapmış tarayıcı, Global Privacy Control açık olanlar, otomatik test tarayıcıları (`navigator.webdriver`).
- Ülke, Cloudflare'in `CF-IPCountry` başlığından gelir; başlık yoksa "Bilinmiyor".
- Her sunucu kendi ziyaretlerini sayar: playtownenglish.com ile PC'deki kopya ayrıdır.
- `data/word-bank/` dışına yazılmaz; yeni sürüm gelince silinmez.

Testler: `tests/visits.test.ts`, `tests/browser/dashboard.spec.ts`.
