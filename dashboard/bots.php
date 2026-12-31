<?php
declare(strict_types=1);
require __DIR__ . '/page.php';

/** Siteye gelen botlar: son 24 saatte gelenler ve daha önce gelenler. Kayıt: home/bots.php */
const KINDS = ['search' => 'Arama motoru', 'ai' => 'Yapay zekâ', 'share' => 'Bağlantı önizleme', 'tool' => 'Araştırma aracı'];

function ago(int $time, int $now): string
{
    $s = max(0, $now - $time);
    return match (true) {
        $s < 60 => 'az önce',
        $s < 3600 => intdiv($s, 60) . ' dakika önce',
        $s < 86400 => intdiv($s, 3600) . ' saat önce',
        default => intdiv($s, 86400) . ' gün önce',
    };
}

function show_bots(array $bots, int $now): void
{
    echo "<ul class=\"bots\">\n";
    foreach ($bots as [$info, $b]) {
        $today = $b['days'][bot_date($now, 'Y-m-d')] ?? 0;
        echo '<li><h3>', e($info['name']), '</h3><p class="muted">', e(KINDS[$info['kind']]), ' · ', e($info['about']), "</p>\n",
            '<p><strong>', ago($b['last'], $now), '</strong> (', bot_date($b['last'], 'd.m.Y H:i'), ')<br>Bugün ', $today, ', toplam ', $b['total'], ' ziyaret. İlk gelişi: ', bot_date($b['first'], 'd.m.Y'), "</p>\n";
        if (!empty($info['hosts'])) {
            echo '<p>', $b['real'] ? 'Kimliği doğrulandı.' : 'Kimliği doğrulanamadı.', "</p>\n";
        }
        if ($b['errors']) {
            echo '<p>', $b['errors'], " kez olmayan ya da açılmayan bir sayfa istedi.</p>\n";
        }
        if ($b['pages']) {
            echo "<details><summary>Son baktığı sayfalar</summary><ul>\n";
            foreach ($b['pages'] as $page => $time) {
                echo '<li>', e((string) $page), ' <span class="muted">', bot_date($time, 'd.m. H:i'), "</span></li>\n";
            }
            echo "</ul></details>\n";
        }
        echo "</li>\n";
    }
    echo "</ul>\n";
}

$now = time();
$log = bot_log();
$active = $past = $waiting = [];
$fake = 0;
foreach (bot_list()['bots'] as $info) {
    $b = $log['bots'][$info['name']] ?? null;
    $fake += $b['fake'] ?? 0;
    if ($b === null || !$b['total']) {
        if (!empty($info['wait'])) {
            $waiting[] = $info['name'];
        }
    } elseif ($b['last'] > $now - 86400) {
        $active[] = [$info, $b];
    } else {
        $past[] = [$info, $b];
    }
}
$newest = static fn(array $x, array $y): int => $y[1]['last'] <=> $x[1]['last'];
usort($active, $newest);
usort($past, $newest);

panel_start('bots', 'Siteye gelen botlar');
?>
<p><?= $log['since'] ? 'Kayıt ' . bot_date($log['since'], 'd.m.Y H:i') . ' tarihinde başladı. Daha önceki ziyaretler bilinmiyor.' : 'Kayıt yeni başladı, henüz bot gelmedi.' ?> Bu listede yalnız botlar vardır; insanlar Ziyaretçiler sayfasında sayılır.</p>
<?php if ($waiting): ?>
<p>Henüz gelmeyenler: <strong><?= e(implode(', ', $waiting)) ?></strong></p>
<?php endif; ?>
<section><h2>Aktif botlar (<?= count($active) ?>)</h2>
<p>Son 24 saatte gelenler.</p>
<?php $active ? show_bots($active, $now) : print("<p>Son 24 saatte gelen bot yok.</p>\n"); ?>
</section><section><h2>Geçmiş botlar (<?= count($past) ?>)</h2>
<p>Daha önce gelip son 24 saatte görünmeyenler.</p>
<?php $past ? show_bots($past, $now) : print("<p>Şimdilik yok.</p>\n");
if ($fake) {
    echo '<p>Kendini Google, Bing gibi tanıtan ama öyle olmayan ', $fake, " ziyaret listeye alınmadı.</p>\n";
}
echo "</section>\n";
panel_end();
