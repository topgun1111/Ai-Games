<?php
declare(strict_types=1);
require __DIR__ . '/page.php';

/** Ziyaretçiler: kaç kişi geldi, hangi oyunlar açıldı, nereden gelindi. Kayıt: home/visits.php */
const PERIODS = [1 => 'Bugün', 7 => '7 gün', 30 => '30 gün', 365 => '1 yıl'];
const MONTHS = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const DEVICES = ['computer' => 'Bilgisayar ya da akıllı tahta', 'phone' => 'Telefon', 'tablet' => 'Tablet'];

function number(int $n): string
{
    return number_format($n, 0, ',', '.');
}

function duration(int $s): string
{
    return $s < 60 ? "$s sn" : ($s < 3600 ? intdiv($s, 60) . ' dk ' . ($s % 60 ? $s % 60 . ' sn' : '') : intdiv($s, 3600) . ' sa ' . intdiv($s % 3600, 60) . ' dk');
}

/** Aynı anahtarları toplar. */
function together(array $days, string $key): array
{
    $sum = [];
    foreach ($days as $d) {
        foreach ($d[$key] as $k => $n) {
            $sum[$k] = ($sum[$k] ?? 0) + $n;
        }
    }
    arsort($sum);
    return $sum;
}

function from_name(string $host): string
{
    return match (true) {
        $host === '' => 'Doğrudan ya da bilinmiyor',
        preg_match('/(^|\.)google\./', $host) === 1 => 'Google',
        preg_match('/(^|\.)bing\.com$/', $host) === 1 => 'Bing',
        preg_match('/(^|\.)yandex\./', $host) === 1 => 'Yandex',
        preg_match('/(^|\.)(facebook|fb)\.com$/', $host) === 1 => 'Facebook',
        preg_match('/(^|\.)instagram\.com$/', $host) === 1 => 'Instagram',
        preg_match('/(^|\.)(youtube\.com|youtu\.be)$/', $host) === 1 => 'YouTube',
        default => $host,
    };
}

function country_name(string $code): string
{
    return $code === '' ? 'Bilinmiyor' : (class_exists('Locale') ? (string) Locale::getDisplayRegion("-$code", 'tr') : $code);
}

function page_name(string $page): string
{
    if ($page === '/') {
        return 'Ana sayfa';
    }
    if (preg_match('~^/turkiye/(?:(kartlar|ogretmenler)/|(\d)-sinif/(?:(\d+)-unite/(?:(kartlar|calisma-kagidi)/)?)?)?$~D', $page, $m)) {
        $what = ['kartlar' => 'kartlar', 'ogretmenler' => 'öğretmenler için', 'calisma-kagidi' => 'çalışma kâğıdı'];
        return ($m[1] ?? '') !== '' ? "Türkiye: {$what[$m[1]]}" : (($m[2] ?? '') === '' ? 'Türkiye: sınıflar'
            : "$m[2]. sınıf" . (($m[3] ?? '') === '' ? '' : ", $m[3]. ünite") . (isset($m[4]) ? ", {$what[$m[4]]}" : ''));
    }
    if (preg_match('~^/([a-z]+)-games/$~D', $page, $m)) { // home/categories.php
        return 'Kategori: ' . ucfirst($m[1]) . ' games';
    }
    if (str_starts_with($page, '/index.php?')) { // 1 Ocak 2027'den önceki adresler
        parse_str(substr($page, 11), $q);
        return isset($q['sinif']) ? "{$q['sinif']}. sınıf" . (isset($q['unite']) ? ", {$q['unite']}. ünite" : '') : 'Türkiye: sınıflar';
    }
    return $page;
}

/** Yatay çubuklu liste: [ad => sayı], en çok 10 satır. */
function bars(string $title, array $list, string $empty = 'Henüz yok.'): void
{
    echo '<section><h2>', e($title), "</h2>\n";
    if (!$list) {
        echo '<p class="muted">', e($empty), "</p></section>\n";
        return;
    }
    $max = max($list);
    echo "<table class=\"bars\">\n";
    foreach (array_slice($list, 0, 10, true) as $name => $n) {
        echo '<tr><th scope="row">', e((string) $name), '</th><td>', number($n), '</td></tr><tr class="bar" aria-hidden="true"><td colspan="2">', bar($n / $max), "</td></tr>\n";
    }
    echo "</table></section>\n";
}

function bar(float $part): string
{
    return '<svg width="100%" height="8"><rect class="mark" width="' . max(0.5, round($part * 100, 1)) . '%" height="8" rx="4"/></svg>';
}

/** Sütunlar: [kısa etiket, uzun ad, sayı]. Üstüne gelince sayı görünür; aynı sayılar altta tablo olarak da vardır. */
function columns(array $list): void
{
    $max = max(1, ...array_column($list, 2));
    $count = count($list);
    $step = 100 / $count;
    $every = (int) ceil($count / 8); // telefonda etiketler üst üste binmesin
    echo '<svg class="columns" width="100%" height="190" role="img" aria-label="Ziyaretçi sayıları; tablosu aşağıda">';
    $top = array_search($max, array_column($list, 2), true);
    foreach ($list as $i => [$short, $long, $n]) {
        $h = $n ? max(3, round($n / $max * 135)) : 0;
        $x = round($i * $step + $step * .14, 3);
        $mid = round(($i + .5) * $step, 3);
        echo '<g><title>', e($long), ': ', number($n), ' ziyaretçi</title><rect class="hit" x="', round($i * $step, 3), '%" width="', round($step, 3), '%" height="165"/>',
            '<rect class="mark" x="', $x, '%" y="', 160 - $h, '" width="', round($step * .72, 3), '%" height="', $h, '" rx="', min(4, $h / 2), '"/>',
            $i === $top && $n ? '<text class="value" x="' . $mid . '%" y="' . (152 - $h) . '">' . number($n) . '</text>' : '',
            $i % $every === 0 ? '<text x="' . $mid . '%" y="182">' . e($short) . '</text>' : '', '</g>';
    }
    echo '<line x1="0" x2="100%" y1="160.5" y2="160.5"/></svg>', "\n<details><summary>Tablo olarak göster</summary><table class=\"numbers\">\n";
    foreach ($list as [, $long, $n]) {
        echo '<tr><th scope="row">', e($long), '</th><td>', number($n), "</td></tr>\n";
    }
    echo "</table></details>\n";
}

$period = (int) ($_GET['gun'] ?? 7);
$period = isset(PERIODS[$period]) ? $period : 7;
panel_start('visits', 'Ziyaretçiler');
$days = visit_range($period, time());

$columns = [];
if ($period === 1) {
    $hours = reset($days)['hours'];
    for ($h = 0; $h < 24; $h++) {
        $columns[] = [(string) $h, sprintf('%02d:00', $h), $hours[$h] ?? 0];
    }
} elseif ($period === 365) {
    foreach ($days as $d => $x) {
        [$y, $m] = explode('-', $d);
        $columns["$y-$m"] ??= [MONTHS[$m - 1], MONTHS[$m - 1] . " $y", 0];
        $columns["$y-$m"][2] += $x['visitors'];
    }
    $columns = array_values($columns);
} else {
    foreach ($days as $d => $x) {
        [$y, $m, $n] = array_map('intval', explode('-', $d));
        $columns[] = [$period === 7 ? "$n " . MONTHS[$m - 1] : (string) $n, "$n " . MONTHS[$m - 1] . " $y", $x['visitors']];
    }
}

$games = $pages = [];
foreach ($days as $d) {
    foreach ($d['pages'] as $page => [$views, $seconds]) {
        if (preg_match('~^/games/([^/]+)/~', $page, $m)) {
            $games[$m[1]] = [($games[$m[1]][0] ?? 0) + $views, ($games[$m[1]][1] ?? 0) + $seconds];
        } elseif ($views) {
            $pages[page_name($page)] = ($pages[page_name($page)] ?? 0) + $views;
        }
    }
}
$games = array_filter($games, static fn($g) => $g[0] > 0);
arsort($games);
arsort($pages);
$opened = array_sum(array_column($games, 0));
$played = array_sum(array_column($games, 1));
$from = $countries = $devices = [];
foreach (together($days, 'from') as $k => $n) {
    $from[from_name((string) $k)] = ($from[from_name((string) $k)] ?? 0) + $n;
}
foreach (together($days, 'countries') as $k => $n) {
    $countries[country_name((string) $k)] = $n;
}
foreach (together($days, 'devices') as $k => $n) {
    $devices[DEVICES[$k] ?? 'Bilinmiyor'] = $n;
}
arsort($from);
?>
<nav class="periods" aria-label="Süre">
<?php foreach (PERIODS as $n => $text): ?>
<a href="?gun=<?= $n ?>"<?= $n === $period ? ' aria-current="true"' : '' ?>><?= $text ?></a>
<?php endforeach; ?>
</nav>
<dl class="tiles">
<div><dt>Ziyaretçi</dt><dd><?= number(array_sum(array_column($days, 'visitors'))) ?></dd></div>
<div><dt>Açılan sayfa</dt><dd><?= number(array_sum(array_column($days, 'views'))) ?></dd></div>
<div><dt>Açılan oyun</dt><dd><?= number($opened) ?></dd></div>
<div><dt>Oyunda ortalama süre</dt><dd><?= $opened ? duration(intdiv($played, $opened)) : '–' ?></dd></div>
</dl>
<section>
<h2><?= $period === 1 ? 'Saatlere göre yeni gelenler' : ($period === 365 ? 'Aylara göre ziyaretçiler' : 'Günlere göre ziyaretçiler') ?></h2>
<?php columns($columns); ?>
</section>
<section>
<h2>Oyunlar</h2>
<?php if ($games): $max = max(array_column($games, 0)); ?>
<table class="bars games">
<tr><th scope="col">Oyun</th><th scope="col">Açılma</th><th scope="col">Ort. süre</th></tr>
<?php foreach ($games as $name => [$views, $seconds]):
    $meta = json_decode((string) @file_get_contents(dirname(__DIR__) . "/games/$name/game.json"), true); ?>
<tr><th scope="row"><?= e((string) ($meta['title'] ?? $name)) ?></th><td><?= number($views) ?></td><td><?= duration(intdiv($seconds, $views)) ?></td></tr>
<tr class="bar" aria-hidden="true"><td colspan="3"><?= bar($views / $max) ?></td></tr>
<?php endforeach; ?>
</table>
<?php else: ?>
<p class="muted">Bu sürede oyun açılmadı.</p>
<?php endif; ?>
</section>
<div class="two">
<?php
bars('Nereden geldiler', $from);
bars('Ülkeler', $countries);
bars('Cihazlar', $devices);
bars('Diğer sayfalar', $pages);
?>
</div>
<p class="muted small">Kişiler tanınmaz ve IP adresi saklanmaz. Aynı kişi bir günde bir kez sayılır, başka bir gün gelirse yeniden sayılır. Aynı okuldaki aynı model tahtalar tek ziyaretçi görünebilir. Bu panele giriş yaptığınız tarayıcı, girişin süresi bitse de sayılmaz; Çıkış düğmesine basarsanız yeniden sayılır.</p>
<?php
panel_end();
