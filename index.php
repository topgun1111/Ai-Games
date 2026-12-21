<?php
declare(strict_types=1);

/**
 * Oyun listesi sayfası.
 *
 * Bu dosyanın yanındaki games/ klasörünü tarar. Her oyun kendi klasöründedir:
 *   games/<oyun-adi>/index.html  (veya index.php)
 *   games/<oyun-adi>/game.json   (isteğe bağlı: başlık, açıklama, sınıf, durum)
 *
 * Veritabanı, oturum, çerez veya izleme kullanmaz. Hiçbir şey yazmaz.
 */

const GAMES_DIR = __DIR__ . '/games';
const MAX_JSON_BYTES = 16384;

function e(string $s): string
{
    return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/** game.json içinden yalnızca bilinen alanları, kısa ve düz metin olarak alır. */
function read_meta(string $dir): array
{
    $file = $dir . '/game.json';
    if (!is_file($file) || is_link($file) || filesize($file) > MAX_JSON_BYTES) {
        return [];
    }
    $data = json_decode((string) file_get_contents($file), true);
    if (!is_array($data)) {
        return [];
    }
    $text = static fn($v, int $max): string =>
        is_string($v) ? mb_substr(trim(strip_tags($v)), 0, $max) : '';
    return [
        'title'  => $text($data['title'] ?? '', 80),
        'text'   => $text($data['description'] ?? '', 240),
        'grade'  => $text($data['grade'] ?? '', 40),
        'status' => $text($data['status'] ?? '', 20),
        'order'  => is_int($data['order'] ?? null) ? $data['order'] : 1000,
    ];
}

function find_games(): array
{
    $games = [];
    if (!is_dir(GAMES_DIR)) {
        return $games;
    }
    foreach (scandir(GAMES_DIR) ?: [] as $name) {
        // Yalnızca güvenli klasör adları: harf, rakam, tire, alt çizgi.
        if (!preg_match('/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/', $name)) {
            continue;
        }
        $dir = GAMES_DIR . '/' . $name;
        if (is_link($dir) || !is_dir($dir)) {
            continue;
        }
        if (!is_file($dir . '/index.html') && !is_file($dir . '/index.php')) {
            continue;
        }
        $meta = read_meta($dir);
        $games[] = [
            'name'   => $name,
            'title'  => ($meta['title'] ?? '') !== ''
                ? $meta['title']
                : ucfirst(str_replace(['-', '_'], ' ', $name)),
            'text'   => $meta['text'] ?? '',
            'grade'  => $meta['grade'] ?? '',
            'status' => $meta['status'] ?? '',
            'order'  => $meta['order'] ?? 1000,
        ];
    }
    usort($games, static fn($a, $b) =>
        [$a['order'], mb_strtolower($a['title'])] <=> [$b['order'], mb_strtolower($b['title'])]);
    return $games;
}

header('Content-Type: text/html; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'");

$games = find_games();
?>
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>İngilizce Oyunları</title>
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
.card h2{margin:0 0 8px;font-size:1.25rem}
.card p{margin:0 0 12px;color:var(--muted);font-size:.95rem}
.tags span{display:inline-block;margin-right:6px;padding:2px 10px;border-radius:999px;background:var(--accent);color:#fff;font-size:.8rem}
.tags span.demo{background:#c77d00}
.empty{padding:24px;border-radius:16px;background:var(--card)}
</style>
</head>
<body>
<main>
<h1>İngilizce Oyunları</h1>
<p class="sub">Bir oyun seç ve başla.</p>
<?php if (!$games): ?>
<p class="empty">Henüz oyun yok. <code>games/</code> klasörüne bir oyun klasörü ekleyin.</p>
<?php else: ?>
<div class="grid">
<?php foreach ($games as $g): ?>
  <a class="card" href="games/<?= e(rawurlencode($g['name'])) ?>/">
    <h2><?= e($g['title']) ?></h2>
<?php if ($g['text'] !== ''): ?>
    <p><?= e($g['text']) ?></p>
<?php endif; ?>
    <div class="tags">
<?php if ($g['grade'] !== ''): ?><span><?= e($g['grade']) ?></span><?php endif; ?>
<?php if ($g['status'] === 'demo'): ?><span class="demo">Demo</span><?php endif; ?>
    </div>
  </a>
<?php endforeach; ?>
</div>
<?php endif; ?>
</main>
</body>
</html>
