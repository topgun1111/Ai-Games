<?php
declare(strict_types=1);

/** Dünya kelime havuzunun öğretmen sayfası: kelimeleri, resimleri ve sesleri gösterir; istenmeyeni oyunlardan gizler. */

header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header("Content-Security-Policy: default-src 'none'; img-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");
require __DIR__ . '/menu.php';
$v = static fn(string $f): string => $f . '?v=' . (int) @filemtime(__DIR__ . '/' . $f);
?>
<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Dünya Kelime Havuzu</title>
<link rel="stylesheet" href="<?= $v('dashboard.css') ?>">
<script type="module" src="<?= $v('world.js') ?>"></script>
</head>
<body class="world">

<main id="gate" class="gate" hidden>
  <h1>Dünya Kelime Havuzu</h1>
  <p id="gate-text"></p>
  <p><a href="./">Kelime bankası girişine git</a></p>
</main>

<div id="app" hidden>
<?php panel_menu('world'); ?>
  <header class="top">
    <h1>Dünya Kelime Havuzu</h1>
    <input id="search" type="search" placeholder="Kelime ya da cümle ara" aria-label="Havuzda ara">
    <a class="button" href="./">Türkiye bankası</a>
  </header>
  <nav id="topics" class="topics" aria-label="Konu"></nav>
  <div class="body single">
    <main id="content">
      <div class="unit-head">
        <h2 id="title" lang="en"></h2>
        <p id="about" class="muted"></p>
      </div>
      <div class="tools">
        <div class="tabs" id="tabs" role="group" aria-label="Kayıt türü"></div>
        <select id="tag" aria-label="Kelimenin etiketi"></select>
        <select id="game" aria-label="Kelimeyi ekleyen oyun"></select>
        <select id="filter" aria-label="Duruma göre göster">
          <option value="all">Hepsi</option>
          <option value="hidden">Gizlenenler</option>
        </select>
      </div>
      <div id="list"></div>
    </main>
  </div>
</div>

<div id="toast" role="status" hidden><span id="toast-text"></span><button id="toast-undo">Geri al</button></div>
<noscript>Bu sayfa için tarayıcıda JavaScript açık olmalı.</noscript>
</body>
</html>
