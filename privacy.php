<?php
declare(strict_types=1);
require __DIR__ . '/home/site.php';
/* Sitede bir şey değişirse (reklam, sayaç, hesap, dış hizmet) bu sayfa da aynı anda değişmelidir. */
$tr = ($_GET['lang'] ?? '') === 'tr';
$url = site()['url'];
$more = $url === '' ? '' : '<link rel="alternate" hreflang="en" href="' . e($url) . "/privacy.php\">\n<link rel=\"alternate\" hreflang=\"tr\" href=\"" . e($url) . "/privacy.php?lang=tr\">\n";
if ($tr):
page_start('Gizlilik', 'Sitenin hangi bilgileri sakladığı ve saklamadığı.', 'privacy.php?lang=tr', 'tr', '', true, $more);
?>
<p><a href="privacy.php" lang="en" hreflang="en">English</a></p>
<p>Bu site çocuklar içindir. Oynamak için ad, e-posta, yaş ya da okul bilgisi istemeyiz. Üyelik, reklam, ziyaretçi sayacı, sohbet ve sosyal medya eklentisi yoktur.</p>
<h2>Cihazda saklananlar</h2>
<p>Oyunlar seçtiğiniz seviye, ses ayarı ve en yüksek puan gibi ayarları tarayıcının kendi belleğinde tutar. Bunlar cihazdan çıkmaz, bize gönderilmez. Tarayıcının site verilerini silerseniz silinir.</p>
<h2>Çerezler</h2>
<p>Oyuncular için çerez kullanılmaz. Yalnız kelime bankası paneline giriş yapan öğretmende, girişin açık kalması için bir çerez bulunur; süresi 30 gündür.</p>
<h2>Sunucu kayıtları</h2>
<p>Her sitede olduğu gibi, siteyi barındıran sunucu ziyaretin IP adresini, saatini ve açılan sayfayı güvenlik için kayda geçirebilir. Biz bu kayıtları oyuncuları tanımak ya da izlemek için kullanmayız.</p>
<p>Arama motorlarının otomatik programlarının (botların) ziyaretlerini sayarız. Bu sayım insanları kapsamaz.</p>
<h2>Sesler</h2>
<p>Sesler bu siteden gelir. Kaydı olmayan bir kelime cihazın kendi İngilizce sesiyle okunur; bazı tarayıcılar bunun için kelimeyi kendi üreticisinin hizmetine gönderebilir. Mikrofon ve kamera hiç kullanılmaz.</p>
<?php
contact('Sorularınız için:');
?>
<p>Son değişiklik: 29 Aralık 2026</p>
<?php
page_end('tr');
else:
page_start('Privacy', 'What this site stores and what it does not. No accounts, adverts or tracking.', 'privacy.php', 'en', '', true, $more);
?>
<p><a href="privacy.php?lang=tr" lang="tr" hreflang="tr">Türkçe</a></p>
<p>This site is for children. We do not ask for a name, email address, age or school. There are no accounts, adverts, visitor counters, chat or social media plug-ins.</p>
<h2>What stays on your device</h2>
<p>The games keep settings such as your level, sound and best score in the browser’s own storage. They stay on the device and are not sent to us. Clearing the site’s data in your browser removes them.</p>
<h2>Cookies</h2>
<p>Players get no cookies. Only a teacher who signs in to the word bank gets one, so that they stay signed in. It lasts 30 days.</p>
<h2>Server records</h2>
<p>As on any website, the server that hosts the site may record the IP address, the time and the page of a visit for security. We do not use these records to identify or follow players.</p>
<p>We count the visits of automatic programs such as search engine robots. People are not part of this count.</p>
<h2>Voices</h2>
<p>The recordings come from this site. A word without a recording is read by the device’s own English voice, and some browsers may send that word to their maker’s service to do so. The microphone and camera are never used.</p>
<?php
contact('Questions:');
?>
<p>Last changed: 29 December 2026</p>
<?php
page_end();
endif;
