<?php
declare(strict_types=1);
require __DIR__ . '/page.php';
require dirname(__DIR__) . '/home/pins.php';

/** Pinterest sırası: buradan hızı seçilir, durdurulur, atlanır, öne alınır (home/pins.php). */
$error = '';
if (($_SERVER['REQUEST_METHOD'] ?? '') === 'POST' && isset($_POST['do']) && bank_logged_in()) {
    try {
        [$do, $what] = explode(':', is_string($_POST['do']) ? $_POST['do'] : '', 2) + ['', ''];
        pins_change($do, $what);
        header('Location: pins.php', true, 303);
        exit;
    } catch (BankError $e) {
        $error = $e->getMessage();
    }
}
$media = site()['media'] === '' ? '' : ' ' . preg_replace('~^(https://[^/]+).*$~', '$1', site()['media']);
panel_start('pins', 'Pinler', ['pins.css'], "; img-src 'self'$media");

$now = time();
$pins = pins_all();
$state = pins_tick($now);
$plan = pins_plan($pins, $state, $now);
$boards = array_values(array_unique(array_column($pins, 'board')));
$date = static fn(int $t): string => (new DateTimeImmutable("@$t"))->setTimezone(new DateTimeZone('Europe/Istanbul'))->format('d.m.Y');
$button = static fn(string $do, string $what, string $text, string $about, string $class = ''): string =>
    '<button name="do" value="' . e("$do:$what") . '" aria-label="' . e("$text: $about") . '"' . ($class === '' ? '' : " class=\"$class\"") . '>' . e($text) . '</button>';
$row = static function (string $id, string $when, string $buttons) use ($pins): void {
    $p = $pins[$id];
    echo '<li><img src="', e(media("pins/{$p['file']}", '../')), '" alt="" width="1000" height="1500" loading="lazy"><div><h3>', e($p['title']), '</h3><p class="muted">', e(pin_board($p['board'])[0]),
        $when === '' ? '' : ' · ' . e($when), '</p><p class="buttons">', $buttons, "</p></div></li>\n";
};
if ($error !== '') {
    echo '<p class="error" role="alert">', e($error), "</p>\n";
}
?>
<p>Site Pinterest'e günde en çok <?= $state['day'] ?> yeni pin verir. Panoları ve oyunları karıştırır, aynı sayfaya giden iki pinin arasına üç gün koyar. Öne alınan pin de bu üç günü bekler.</p>
<form method="post">
<section aria-labelledby="h-boards"><h2 id="h-boards">Panolar</h2>
<p class="status"><?= $state['on'] ? 'Paylaşım açık. ' . ($plan ? 'Sıradaki pin: ' . e($date(reset($plan))) . '.' : 'Sırada pin kalmadı.') : 'Paylaşım kapalı. Pinterest\'e yeni pin verilmiyor.' ?></p>
<p class="buttons" role="group" aria-label="Hız"><span>Günde kaç pin?</span> <?php foreach (PIN_SPEEDS as $n): ?><button name="do" value="speed:<?= $n ?>" aria-pressed="<?= $n === $state['day'] ? 'true' : 'false' ?>" aria-label="Günde <?= $n ?> pin"><?= $n ?></button><?php endforeach; ?></p>
<?php if ($state['on']): ?><p><?= $button('stop', 'all', 'Hepsini durdur', 'bütün panolar', 'danger') ?></p><?php endif; ?>
<ul class="boards">
<?php foreach ($boards as $b):
    $own = array_filter($pins, static fn(array $p): bool => $p['board'] === $b);
    $out = count(array_intersect_key($state['out'], $own));
    $skip = count(array_intersect(array_keys($own), $state['skip']));
    $name = pin_board($b)[0]; ?>
<li><h3><?= e($name) ?></h3>
<p><?= $out ?> pin verildi, <?= count($own) - $out - $skip ?> sırada<?= $skip ? ", $skip atlandı" : '' ?></p>
<p>Akış adresi: <code><?= e(site()['url'] . "/rss/$b/") ?></code></p>
<p><?= in_array($b, $state['on'], true) ? $button('stop', $b, 'Durdur', $name) : $button('start', $b, $out ? 'Devam et' : 'Bağladım, başlat', $name, 'primary') ?></p></li>
<?php endforeach; ?>
</ul>
<details><summary>Pinterest'e nasıl bağlanır?</summary>
<ol><li>Pinterest'te panoyu aynı adla aç.</li><li>pinterest.com'da (telefonda "Masaüstü sitesi" açıkken) Ayarlar &gt; İçeriği içe aktar &gt; Otomatik yayınla bölümüne gir, akış adresini yapıştır ve panoyu seç.</li><li>Buraya dönüp o panonun "Bağladım, başlat" düğmesine bas.</li></ol>
<p>Başlatmadan önce akışta yalnız bir pin görünür. Yayınlanmış bir pini silmek Pinterest'te yapılır; burası yalnız sıradakileri yönetir. Pinterest'in pini gerçekten alıp almadığı da orada görünür.</p></details>
</section>
<section aria-labelledby="h-next"><h2 id="h-next">Sıradakiler</h2>
<ul class="pins">
<?php
$waiting = array_diff(array_keys($pins), array_keys($state['out']), $state['skip']);
foreach ($plan as $id => $t) {
    $row((string) $id, 'yaklaşık ' . $date($t) . (in_array($id, $state['first'], true) ? ' · öne alındı' : ''), $button('first', (string) $id, 'Öne al', $pins[$id]['title']) . $button('skip', (string) $id, 'Atla', $pins[$id]['title']));
}
foreach (array_diff($waiting, array_keys($plan)) as $id) {
    $row($id, 'pano başlayınca', $button('first', $id, 'Öne al', $pins[$id]['title']) . $button('skip', $id, 'Atla', $pins[$id]['title']));
}
?>
</ul></section>
<?php if ($state['skip']): ?>
<section><details open><summary>Atlananlar (<?= count($state['skip']) ?>)</summary><ul class="pins">
<?php foreach (array_intersect($state['skip'], array_keys($pins)) as $id) { $row($id, '', $button('back', $id, 'Sıraya geri koy', $pins[$id]['title'])); } ?>
</ul></details></section>
<?php endif;
$given = array_intersect_key($state['out'], $pins);
arsort($given);
if ($given): ?>
<section><details><summary>Pinterest'e verilenler (<?= count($given) ?>)</summary><ul class="pins">
<?php foreach ($given as $id => $t) { $row((string) $id, $date($t), ''); } ?>
</ul></details></section>
<?php endif; ?>
</form>
<?php
panel_end();
