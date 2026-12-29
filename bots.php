<?php
declare(strict_types=1);
require __DIR__ . '/home/site.php'; // home/bots.php onunla gelir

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
        echo '<li><h3>', e($info['name']), '</h3><p class="kind">', e(KINDS[$info['kind']]), ' · ', e($info['about']), "</p>\n",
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
                echo '<li>', e((string) $page), ' <span class="kind">', bot_date($time, 'd.m. H:i'), "</span></li>\n";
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

page_start('Siteye gelen botlar', 'Arama motorlarının siteye yaptığı ziyaretler.', 'bots.php', 'tr', '', false, '<style>
.bots{list-style:none;padding:0;display:grid;gap:14px}
.bots>li{margin:0;padding:14px 18px;border-radius:10px;background:#fff}
.bots h3{margin:0;font:800 1.25rem/1.2 Grandstander,Andika,system-ui,sans-serif}
.bots p{margin:4px 0}
.kind{color:#4c5b76}
summary{min-height:44px;padding:10px 0;cursor:pointer;color:#1a55ab}
</style>');
?>
<p><?= $log['since'] ? 'Kayıt ' . bot_date($log['since'], 'd.m.Y H:i') . ' tarihinde başladı. Daha önceki ziyaretler bilinmiyor.' : 'Kayıt yeni başladı, henüz bot gelmedi.' ?> Yalnız botlar yazılır, insanların ziyareti yazılmaz.</p>
<?php if ($waiting): ?>
<p>Henüz gelmeyenler: <strong><?= e(implode(', ', $waiting)) ?></strong></p>
<?php endif; ?>
<h2>Aktif botlar (<?= count($active) ?>)</h2>
<p>Son 24 saatte gelenler.</p>
<?php $active ? show_bots($active, $now) : print("<p>Son 24 saatte gelen bot yok.</p>\n"); ?>
<h2>Geçmiş botlar (<?= count($past) ?>)</h2>
<p>Daha önce gelip son 24 saatte görünmeyenler.</p>
<?php $past ? show_bots($past, $now) : print("<p>Şimdilik yok.</p>\n");
if ($fake) {
    echo '<p>Kendini Google, Bing gibi tanıtan ama öyle olmayan ', $fake, " ziyaret listeye alınmadı.</p>\n";
}
page_end('tr');
