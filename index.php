<?php
declare(strict_types=1);

/**
 * Ana sayfa: oyunları sınıf ve üniteye göre listeler.
 *
 * index.php            -> sınıf seçimi + henüz üniteye bağlanmamış deneme oyunları
 * index.php?sinif=2    -> 2. sınıfın üniteleri ve oyunları
 *
 * units.php            : sınıflar ve ünite adları
 * games/<oyun-adi>/    : her oyunun kendi klasörü (index.html veya index.php)
 * games/<oyun-adi>/game.json : başlık, açıklama ve oyunun ait olduğu üniteler. Örnek:
 *   { "title": "Oyun adı", "units": [ { "grade": 2, "unit": 1 }, { "grade": 3, "unit": 4 } ] }
 *   "picker": true -> oyunda ünite seçilebilir; ünite sayfasındaki bağlantı o üniteyi hazır açar.
 *
 * Veritabanı, oturum, çerez veya izleme kullanmaz. Hiçbir şey yazmaz.
 */

const GAMES_DIR = __DIR__ . '/games';
const MAX_JSON_BYTES = 16384;

function e(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** Düz ve kısa metin. mbstring eklentisi olmayan sunucularda da çalışır. */
function plain(mixed $v, int $max): string
{
    return is_string($v) && preg_match('/^.{0,' . $max . '}/us', trim(strip_tags($v)), $m) ? $m[0] : '';
}

/** units.php içeriği: [sınıf => [ünite no => ad]] */
function load_units(): array
{
    $file = __DIR__ . '/units.php';
    $data = is_file($file) ? require $file : [];
    $out = [];
    foreach (is_array($data) ? $data : [] as $grade => $units) {
        if (is_int($grade) && $grade > 0 && is_array($units)) {
            $out[$grade] = $units;
        }
    }
    return $out;
}

function read_meta(string $dir): array
{
    $file = $dir . '/game.json';
    $data = is_file($file) && !is_link($file) && filesize($file) <= MAX_JSON_BYTES
        ? json_decode((string) file_get_contents($file), true) : null;
    $data = is_array($data) ? $data : [];
    $places = [];
    foreach (is_array($data['units'] ?? null) ? $data['units'] : [] as $p) {
        $g = is_array($p) ? ($p['grade'] ?? null) : null;
        $u = is_array($p) ? ($p['unit'] ?? null) : null;
        if (is_int($g) && is_int($u) && $g > 0 && $g <= 12 && $u > 0 && $u <= 99) {
            $places["$g-$u"] = [$g, $u];
        }
    }
    return [
        'title'  => plain($data['title'] ?? '', 80),
        'text'   => plain($data['description'] ?? '', 240),
        'featured' => ($data['featured'] ?? false) === true,
        'picker' => ($data['picker'] ?? false) === true,
        'demo'   => ($data['status'] ?? '') === 'demo',
        'order'  => is_int($data['order'] ?? null) ? $data['order'] : 1000,
        'places' => array_values($places),
    ];
}

function find_games(): array
{
    $games = [];
    foreach (is_dir(GAMES_DIR) ? (scandir(GAMES_DIR) ?: []) : [] as $name) {
        $name = (string) $name;
        $dir = GAMES_DIR . '/' . $name;
        // Yalnızca güvenli klasör adları: harf, rakam, tire, alt çizgi.
        if (!preg_match('/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/D', $name) || is_link($dir) || !is_dir($dir)
            || (!is_file($dir . '/index.html') && !is_file($dir . '/index.php'))) {
            continue;
        }
        $game = read_meta($dir) + ['name' => $name];
        if ($game['title'] === '') {
            $game['title'] = ucfirst(str_replace(['-', '_'], ' ', $name));
        }
        $games[] = $game;
    }
    usort($games, static fn($a, $b) => [$a['order'], $a['title']] <=> [$b['order'], $b['title']]);
    return $games;
}

function show_games(array $games, ?int $grade = null, ?int $unit = null): void
{
    echo "<div class=\"grid\">\n";
    foreach ($games as $g) {
        echo '<a class="card" href="games/', e(rawurlencode($g['name'])), '/', $g['picker'] && $grade ? "?grade=$grade&amp;unit=$unit" : '', '"><h3>', e($g['title']), '</h3>';
        if ($g['text'] !== '') {
            echo '<p>', e($g['text']), '</p>';
        }
        if ($g['demo']) {
            echo '<div class="tags"><span class="demo">Demo</span></div>';
        }
        echo "</a>\n";
    }
    echo "</div>\n";
}

$grades = load_units();
$tree = [];    // [sınıf][ünite] => oyunlar
$loose = [];   // üniteye bağlanmamış oyunlar
foreach (find_games() as $game) {
    foreach ($game['places'] as [$g, $u]) {
        $tree[$g][$u][] = $game;
        $grades[$g] ??= [];   // units.php'de olmayan sınıfın oyunu da kaybolmaz
    }
    if (!$game['places']) {
        $loose[] = $game;
    }
}
ksort($grades);

$wanted = $_GET['sinif'] ?? null;
$grade = is_string($wanted) && ctype_digit($wanted) && isset($grades[(int) $wanted]) ? (int) $wanted : null;
if ($wanted !== null && $grade === null) {
    http_response_code(404);
}
$title = $grade === null ? 'İngilizce Oyunları' : $grade . '. Sınıf';

header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'");
?>
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title><?= e($title) ?></title>
<style>
:root{color-scheme:light dark;--bg:#f2f6fb;--card:#fff;--ink:#17233a;--muted:#5b6b86;--accent:#2f6fed}
@media(prefers-color-scheme:dark){:root{--bg:#0f1624;--card:#18233a;--ink:#eef3ff;--muted:#9fb0cf;--accent:#7aa5ff}}
*{box-sizing:border-box}
body{margin:0;font:18px/1.45 system-ui,sans-serif;background:var(--bg);color:var(--ink)}
main{max-width:1000px;margin:0 auto;padding:24px 16px 48px}
h1{margin:0 0 4px;font-size:clamp(1.6rem,5vw,2.4rem)}
.sub{margin:0 0 24px;color:var(--muted)}
.grid{display:grid;gap:16px;grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
a.card{display:block;padding:20px;border-radius:16px;background:var(--card);color:inherit;text-decoration:none;
  box-shadow:0 2px 10px rgba(0,0,0,.12);min-height:150px;border:2px solid transparent}
a.card:hover,a.card:focus-visible{border-color:var(--accent);outline:none}
.card p{margin:0 0 12px;color:var(--muted);font-size:.95rem}
.tags span{display:inline-block;margin-right:6px;padding:2px 10px;border-radius:999px;background:var(--accent);color:#fff;font-size:.8rem}
.tags span.demo{background:#c77d00}
.grades{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
a.grade{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:170px;padding:20px;
  border-radius:20px;color:#fff;text-decoration:none;box-shadow:0 2px 10px rgba(0,0,0,.2);border:4px solid transparent}
a.grade strong{font-size:1.9rem}
a.grade:hover,a.grade:focus-visible{border-color:var(--ink);outline:none}
.grade-group:nth-child(4n+1)>a.grade{background:#2563c9}.grade-group:nth-child(4n+2)>a.grade{background:#0f7a4d}
.grade-group:nth-child(4n+3)>a.grade{background:#b4460f}.grade-group:nth-child(4n)>a.grade{background:#7a3fb5}
.back{display:inline-block;margin-bottom:16px;padding:10px 16px;border-radius:12px;background:var(--card);color:inherit;text-decoration:none}
section{margin-top:32px}section>h2{margin:0 0 12px;font-size:1.4rem}
.card h3{margin:0 0 8px;font-size:1.25rem}
.empty{padding:24px;border-radius:16px;background:var(--card)}
.grade-group{min-width:0}
.quick-play{display:block;margin-top:12px;padding:14px 16px;background:var(--card);color:inherit;text-decoration:none;border-radius:14px;box-shadow:0 2px 8px #0002;overflow-wrap:anywhere}
.quick-play small{display:block;color:var(--muted);margin-bottom:4px}
footer{margin-top:40px}footer a{display:inline-block;padding:12px 0;color:var(--muted)}
.quick-play:hover,.quick-play:focus-visible{outline:3px solid var(--accent)}
</style>
</head>
<body>
<main>
<?php if ($grade === null): ?>
<h1><?= e($title) ?></h1>
<p class="sub">Sınıfını seç.</p>
<nav class="grades">
<?php foreach ($grades as $g => $units):
    $names = [];
    $featured = [];
    foreach ($tree[$g] ?? [] as $unit => $list) {
        foreach ($list as $game) {
            $names[$game['name']] = true;
            if ($game['featured']) {
                $featured[$game['name']] ??= [$unit, $game];
            }
        }
    }
?>
<div class="grade-group" data-grade="<?= $g ?>">
<a class="grade" href="?sinif=<?= $g ?>"><strong><?= $g ?>. Sınıf</strong><span><?= $names ? count($names) . ' oyun' : 'Yakında' ?></span></a>
<?php foreach ($featured as [$unit, $game]):
    // Ünite seçilebilen oyun sınıfın bütün üniteleri içindir; ünite oyunun içinde seçilir.
    $label = plain($units[$unit] ?? '', 80);
    $label = $game['picker'] ? 'Ünite seçmeli' : 'Ünite ' . (int) $unit . ($label !== '' ? ' · ' . $label : '');
?>
<a class="quick-play" href="games/<?= e(rawurlencode($game['name'])) ?>/<?= $game['picker'] ? '?grade=' . $g : '' ?>">
<small><?= e($label) ?></small>
<strong><span aria-hidden="true">▶</span> <?= e($game['title']) ?></strong>
</a>
<?php endforeach; ?>
</div>
<?php endforeach; ?>
</nav>
<?php if ($loose): ?>
<section>
<h2>Deneme oyunları</h2>
<?php show_games($loose); ?>
</section>
<?php endif; ?>
<?php else: ?>
<a class="back" href="index.php">← Sınıflar</a>
<h1><?= e($title) ?></h1>
<?php
    $units = array_unique(array_merge(array_keys($grades[$grade]), array_keys($tree[$grade] ?? [])));
    sort($units);
    if (!$units) {
        echo "<p class=\"empty\">Bu sınıfın oyunları yakında eklenecek.</p>\n";
    }
    foreach ($units as $u) {
        $name = plain($grades[$grade][$u] ?? '', 80);
        echo '<section><h2>Ünite ', (int) $u, $name !== '' ? ': ' . e($name) : '', "</h2>\n";
        if (isset($tree[$grade][$u])) {
            show_games($tree[$grade][$u], $grade, (int) $u);
        } else {
            echo "<p class=\"empty\">Yakında</p>\n";
        }
        echo "</section>\n";
    }
?>
<?php endif; ?>
<?php if (is_file(__DIR__ . '/bank/index.php')): ?>
<footer><a href="bank/">Öğretmen: kelime bankası</a></footer>
<?php endif; ?>
</main>
</body>
</html>
