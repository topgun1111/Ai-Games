# Yönetim paneli (AG-081)

`dashboard/` tek kapıdır: Ziyaretçiler, Fikirler, Kelime bankası, Dünya kelimeleri, Botlar. Hepsi kelime bankasının şifresiyle açılır (`bank/lib.php`, 30 günlük giriş). Girişi olmayan `bank/?next=...` adresine gider, şifreden sonra istediği sayfaya döner.

**Giriş:** ana sayfanın ve `/turkiye/` sayfasının altındaki çark simgesi (`panel_link()`, `home/site.php`; yazısı görünmez). Panel menüsündeki "Ana sayfa" siteye döner (AG-095).

**Yeni bölüm eklemek:** `dashboard/` içine `panel_start()` ile başlayan bir sayfa, `bank/menu.php` içindeki `PANEL_MENU` listesine bir satır, `bank/dashboard.js` içindeki `NEXT` listesine aynı ad.

## Ziyaretçi sayacı
- `home/visit.js` (yaklaşık 0,8 KB) sayfanın içine yazılır; ek dosya inmez. Sayfa yüklendikten 1,5 saniye sonra, tarayıcı boşken `home/visit.php` adresine arka planda bir istek gönderir. Sayfa gizlenince açık kaldığı saniyeyi de gönderir. Sayfanın açılışını bekletmez; sunucu cevap vermese de oyun çalışır.
- Oyun sayfalarına derlemede (`scripts/share-tags.mjs`), PHP sayfalarına `site_tags()` ile eklenir. PHP sayfalarının CSP başlığında kodun özeti bulunur; kod değişince kendiliğinden değişir.
- Kayıt ve gizlilik kuralları `home/visits.php` başında yazılıdır. Ziyaretçiye çerez yok, IP yazılmaz, kişi ertesi gün tanınmaz. Kural değişirse `privacy.php` de değişir.
- Sayılmayanlar: botlar, panele giriş yapmış tarayıcı (`own_device` çerezi; giriş 30 günde bitse de 400 gün sürer, panel açıldıkça yenilenir, Çıkış düğmesi siler), Global Privacy Control açık olanlar, otomatik test tarayıcıları (`navigator.webdriver`).
- Ülke, Cloudflare'in `CF-IPCountry` başlığından gelir; başlık yoksa "Bilinmiyor".
- Her sunucu kendi ziyaretlerini sayar: playtownenglish.com ile PC'deki kopya ayrıdır.
- `data/word-bank/` dışına yazılmaz; yeni sürüm gelince silinmez.

Testler: `tests/visits.test.ts`, `tests/browser/dashboard.spec.ts`.

## Fikirler (AG-097)
Konular ve oyun fikirleri: akıl haritası ve önceliğe göre sıra listesi (`dashboard/ideas.php`). Dallar kendiliğinden yerleşir; öncelik 1 Önce, 2 Sonra, 3 Bir gün.

- Kayıt `data/word-bank/ideas.php` içindedir (`dashboard/ideas-lib.php`). Her sunucunun haritası ayrıdır; asıl olan playtownenglish.com. Günlük yedek, en yeni 30 gün.
- **Depo herkese açıktır. Fikirlerin metnini depoya, deftere (COORDINATION.md), PR'a yazmayın.** Öğretmene fikir eklerken sohbette metin verin; o da panelde Metin düğmesiyle ekler. Biçim: iki boşluk = alt dal, sonda `!1` `!2` `!3` = öncelik, `not: ...` = not, başta `[~]` yapılıyor, `[x]` bitti.
- **Şifreli kopya:** öğretmen panelde ayrı bir kopya şifresi belirler. Her kayıtta sunucu haritayı AES-256-GCM ile şifreler (anahtar: PBKDF2-SHA256, 600.000 tur). `.github/workflows/notes-copy.yml` altı saatte bir `dashboard/ideas-api.php?copy=1` adresinden alıp `notes-copy` dalına koyar. GitHub'da şifre ya da anahtar yoktur. Eski kopyalar dalın geçmişinde, o günkü şifreyle kalır.
- Geri yükleme: panelde Şifreli kopya. Site yoksa: `NOTES_PASSWORD='...' node scripts/open-notes.mjs notes.json`.

Testler: `tests/ideas.test.ts`, `tests/browser/ideas.spec.ts`.

## Pinler (AG-102)
Pinterest'e verilecek pinlerin sırası (`dashboard/pins.php`, `home/pins.php`): pano başlatma ve durdurma, öne alma, atlama. Kayıt `data/word-bank/pins.php`. Ayrıntı: [PINTEREST.md](PINTEREST.md)
