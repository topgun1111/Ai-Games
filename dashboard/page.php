<?php
declare(strict_types=1);

/** Yönetim paneli sayfalarının ortak başı. Şifre ve giriş çerezi kelime bankasınındır (bank/lib.php). */
require_once dirname(__DIR__) . '/home/site.php';
require_once dirname(__DIR__) . '/home/visits.php';
require_once dirname(__DIR__) . '/bank/menu.php';

/** Giriş yapılmamışsa giriş ekranına gönderir; oradan bu sayfaya geri dönülür (bank/dashboard.js, NEXT). */
function panel_start(string $here, string $title, array $styles = [], string $rules = ''): void
{
    header('Cache-Control: no-store');
    if (isset($_POST['logout'])) {
        bank_cookie(false);
    }
    if (isset($_POST['logout']) || !bank_logged_in()) {
        header("Location: ../bank/?next=$here", true, 303);
        exit;
    }
    bank_own_device(true);
    header('Content-Type: text/html; charset=UTF-8');
    header('X-Content-Type-Options: nosniff');
    header('X-Frame-Options: DENY');
    header('Referrer-Policy: no-referrer');
    header("Content-Security-Policy: default-src 'none'; style-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'$rules");
    $v = static fn(string $f): string => $f . '?v=' . (int) @filemtime(__DIR__ . '/' . $f);
    ?>
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title><?= e($title) ?> – Yönetim Paneli</title>
<link rel="stylesheet" href="<?= $v('../bank/dashboard.css') ?>">
<link rel="stylesheet" href="<?= $v('panel.css') ?>">
<?php foreach ($styles as $f): ?>
<link rel="stylesheet" href="<?= $v($f) ?>">
<?php endforeach; ?>
</head>
<body>
<?php panel_menu($here); ?>
<main class="sheet">
<h1><?= e($title) ?></h1>
<?php
}

function panel_end(): void
{
    echo "</main>\n</body>\n</html>\n";
}
