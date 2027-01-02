<?php
declare(strict_types=1);

/** Arama motorları için sayfa listesi. Adres site.json içindeki "url"den gelir; boşsa isteğin adresi kullanılır. */
require_once __DIR__ . '/home/topics.php';
require_once __DIR__ . '/home/categories.php';
$base = site()['url'];
if ($base === '') {
    $host = (string) ($_SERVER['HTTP_HOST'] ?? '');
    if (!preg_match('/^[A-Za-z0-9.-]+(:\d{1,5})?$/D', $host)) {
        http_response_code(400);
        exit;
    }
    $https = ($_SERVER['HTTPS'] ?? 'off') !== 'off' && ($_SERVER['HTTPS'] ?? '') !== '' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
    $base = ($https ? 'https://' : 'http://') . $host . rtrim(site_folder(), '/');
}
$pages = ['', 'about.php', 'privacy.php', 'privacy.php?lang=tr', 'credits.php', 'turkiye/', 'turkiye/ogretmenler/'];
$print = json_decode((string) @file_get_contents(__DIR__ . '/print/print.json'), true) ?: [];
if ($print) {
    $pages[] = 'turkiye/kartlar/';
}
if (is_file(__DIR__ . '/worksheets/index.php')) {
    $pages[] = 'worksheets/';
    foreach (world_sheets() as $slug => $set) {
        $pages[] = "worksheets/$slug/";
        array_push($pages, ...array_map(static fn($f) => "worksheets/$slug/?pdf={$f['file']}", $set['files']));
    }
}
if (is_file(__DIR__ . '/topics/index.php')) {
    $pages[] = 'topics/';
    foreach (topics() as $t) {
        $pages[] = "topics/{$t['slug']}/";
    }
}
foreach (categories() as $c) {
    if (is_file(__DIR__ . '/' . ($c['page']['slug'] ?? '-') . '/index.php')) {
        $pages[] = "{$c['page']['slug']}/";
    }
}
/** Dosyaların en yenisinin günü. Sunucuda yalnız içeriği değişen dosya yeniden yazılır (hosting/update.php), bu yüzden gün gerçektir. */
$day = static function (string ...$files): string {
    $times = array_filter(array_map(static fn($f) => is_file(__DIR__ . "/$f") ? filemtime(__DIR__ . "/$f") : 0, $files));
    return $times ? gmdate('Y-m-d', max($times)) : '';
};
$scenes = json_decode((string) @file_get_contents(__DIR__ . '/pins/pins.json'), true)['scenes'] ?? [];
$metas = [];
$grades = [];
foreach (glob(__DIR__ . '/games/*/game.json') ?: [] as $file) {
    $name = basename(dirname($file));
    $data = json_decode((string) file_get_contents($file), true);
    if (!is_array($data) || !preg_match('/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/D', $name)) {
        continue;
    }
    $pages[] = "games/$name/";
    $metas[] = "games/$name/game.json";
    foreach (is_array($data['units'] ?? null) ? $data['units'] : [] as $u) {
        if (is_int($u['grade'] ?? null) && is_int($u['unit'] ?? null)) {
            $grades[$u['grade']][$u['unit']] = true;
        }
    }
}
ksort($grades);
foreach ($grades as $g => $units) {
    $pages[] = "turkiye/$g-sinif/";
    ksort($units);
    foreach ($units as $u => $_) {
        $pages[] = "turkiye/$g-sinif/$u-unite/";
        foreach (array_intersect(['kartlar', 'calisma-kagidi'], array_keys($print["$g-$u"] ?? [])) as $kind) {
            $pages[] = "turkiye/$g-sinif/$u-unite/$kind/";
            array_push($pages, ...array_map(static fn($f) => "turkiye/$g-sinif/$u-unite/$kind/?pdf={$f['file']}", $print["$g-$u"][$kind]['files'])); // PDF'ler de aramada bulunsun
        }
    }
}
header('Content-Type: application/xml; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
echo '<?xml version="1.0" encoding="UTF-8"?>', "\n", '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">', "\n";
foreach ($pages as $p) {
    $date = match (true) {
        $p === '' => $day('index.php', 'home/categories.php', ...$metas),
        preg_match('~^[a-z]+-games/$~', $p) === 1 => $day('home/categories.php', 'home/search.json', ...$metas),
        str_starts_with($p, 'games/') => $day("{$p}index.html", "{$p}index.php", "{$p}game.json"),
        str_starts_with($p, 'topics/') => $day('home/topics.php', 'home/search.json', ...(topic_scenes(substr($p, 7, -1)) ? ['pins/pins.json'] : [])),
        $p === 'turkiye/ogretmenler/' => $day('home/ogretmenler.php'),
        str_starts_with($p, 'worksheets/') => $day('home/worksheets.php', 'print/world.json'),
        preg_match('~/(kartlar|calisma-kagidi)/(\?pdf=|$)~', $p) === 1 => $day('home/print.php', 'print/print.json'),
        str_starts_with($p, 'turkiye/') => $day('home/turkiye.php', 'home/search.json', 'bank/approved.json', ...$metas),
        default => $day(strtok($p, '?')),
    };
    echo '<url><loc>', e("$base/$p"), '</loc>', $date === '' ? '' : "<lastmod>$date</lastmod>";
    // Kart ve kâğıt resimleri Google Görseller'de de bulunsun. Adres, sayfadaki resminkiyle aynıdır.
    if (preg_match('~^turkiye/(\d+)-sinif/(\d+)-unite/(kartlar|calisma-kagidi)/$~', $p, $m)) {
        foreach (array_unique(array_column(array_merge(...array_column($print["$m[1]-$m[2]"][$m[3]]['files'], 'pages')), 'picture')) as $x) {
            echo '<image:image><image:loc>', e(media("print/g$m[1]u$m[2]/$x", "$base/")), '</image:loc></image:image>';
        }
    }
    if (preg_match('~^worksheets/([a-z0-9-]+)/$~', $p, $m)) {
        foreach (array_unique(array_column(array_merge(...array_column(world_sheets()[$m[1]]['files'], 'pages')), 'picture')) as $x) {
            echo '<image:image><image:loc>', e(media("print/world/$m[1]/$x", "$base/")), '</image:loc></image:image>';
        }
    }
    $shots = match (true) {
        str_starts_with($p, 'topics/') => topic_scenes(substr($p, 7, -1)),
        preg_match('~^turkiye/(\d+)-sinif/(\d+)-unite/$~', $p, $m) === 1 => array_filter($scenes, static fn($s) => ($s['unit'] ?? '') === "$m[1]-$m[2]"),
        default => [],
    };
    foreach ($shots as $s) {
        echo '<image:image><image:loc>', e(media("pins/{$s['file']}", "$base/")), '</image:loc></image:image>';
    }
    echo "</url>\n";
}
echo "</urlset>\n";
