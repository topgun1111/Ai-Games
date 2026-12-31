<?php
declare(strict_types=1);

/** Kelime bankası paneli. Bütün işlemler api.php üzerinden yapılır; bu sayfa yalnız ekranı verir. */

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
<title>Kelime Bankası</title>
<link rel="stylesheet" href="<?= $v('dashboard.css') ?>">
<script type="module" src="<?= $v('dashboard.js') ?>"></script>
</head>
<body>

<main id="gate" hidden>
  <form id="gate-form" class="gate">
    <h1>Yönetim Paneli</h1>
    <p id="gate-text"></p>
    <label id="gate-code-row" hidden>Kurulum kodu
      <input id="gate-code" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
    <label id="gate-password-row"><span id="gate-label">Şifre</span>
      <input id="gate-password" type="password" required maxlength="72" autocomplete="current-password"></label>
    <button class="primary" id="gate-button">Giriş yap</button>
    <button type="button" class="plain" id="gate-forgot">Şifremi unuttum</button>
    <p id="gate-sent" role="status" hidden></p>
    <button type="button" class="plain" id="gate-by-code" hidden>E-posta gelmediyse kodla belirle</button>
    <p class="error" id="gate-error" role="alert"></p>
  </form>
</main>

<div id="app" hidden>
<?php panel_menu('bank'); ?>
  <header class="top">
    <h1>Kelime Bankası</h1>
    <input id="search" type="search" placeholder="Kelime ya da cümle ara" aria-label="Bütün bankada ara">
    <button id="menu-button" aria-haspopup="dialog">Ayarlar</button>
  </header>
  <nav id="grades" class="grades" aria-label="Sınıf"></nav>
  <div class="body">
    <nav id="units" class="units" aria-label="Ünite"></nav>
    <main id="content">
      <div class="unit-head">
        <h2 id="title"></h2>
        <p id="title-tr" class="muted"></p>
        <details id="info" hidden><summary>Konular, dil yapıları ve kaynak</summary><div id="info-body"></div></details>
        <p id="approve" class="approve" hidden><span id="approve-text"></span> <button id="approve-button">Üniteyi onayla</button></p>
      </div>
      <div class="tools">
        <div class="tabs" id="tabs" role="group" aria-label="Kayıt türü"></div>
        <select id="filter" aria-label="Duruma göre göster">
          <option value="all">Hepsi</option>
          <option value="waiting">Onay bekleyen</option>
          <option value="approved">Onaylı</option>
          <option value="mine">Benim eklediğim ya da değiştirdiğim</option>
          <option value="deleted">Silinenler</option>
        </select>
        <button id="select-button" aria-pressed="false">Seç</button>
      </div>
      <div id="list"></div>
    </main>
  </div>
  <div class="dock" id="dock">
    <button class="primary" id="add-button">Kelime ekle</button>
    <button id="many-button">Liste yapıştır</button>
  </div>
  <div class="dock" id="select-dock" hidden>
    <span id="select-count"></span>
    <button id="select-all">Hepsini seç</button>
    <button id="select-approve">Onayla</button>
    <button id="select-move">Taşı</button>
    <button id="select-delete" class="danger">Sil</button>
    <button id="select-restore" hidden>Geri al</button>
  </div>
</div>

<dialog id="editor"><form method="dialog" id="editor-form">
  <h2 id="editor-title"></h2>
  <div class="line-row">
    <label>İngilizce <input id="f-en" class="ruled" lang="en" maxlength="160" autocomplete="off" autocapitalize="none"></label>
    <button type="button" id="speak" title="Sesli oku">Dinle</button>
  </div>
  <p id="same" class="note" hidden></p>
  <label>Türkçe <input id="f-tr" maxlength="160" autocomplete="off"></label>
  <div id="sentence-fields">
    <label>Cevap (İngilizce) <input id="f-reply" lang="en" maxlength="160" autocomplete="off"></label>
    <label>Cevabın Türkçesi <input id="f-reply-tr" maxlength="160" autocomplete="off"></label>
  </div>
  <div class="pair">
    <label>Tür <select id="f-type"></select></label>
    <label>Grup <input id="f-group" maxlength="60" list="groups" autocomplete="off"></label>
  </div>
  <datalist id="groups"></datalist>
  <div class="pair" id="word-fields">
    <label>Emoji <input id="f-emoji" maxlength="16" autocomplete="off"></label>
    <label>Diğer yazımlar (virgülle) <input id="f-alt" lang="en" maxlength="300" autocomplete="off"></label>
  </div>
  <label>Ünite <select id="f-place"></select></label>
  <label class="check"><input type="checkbox" id="f-approved"> Onaylı, oyunlarda kullanılsın</label>
  <p id="origin" class="muted small"></p>
  <p class="error" id="editor-error" role="alert"></p>
  <div class="actions">
    <button class="primary" id="editor-save" value="save">Kaydet</button>
    <button type="button" data-close>Vazgeç</button>
    <button type="button" id="editor-reset">İlk hâline döndür</button>
    <button type="button" class="danger" id="editor-delete">Sil</button>
  </div>
</form></dialog>

<dialog id="many"><form method="dialog" id="many-form">
  <h2 id="many-title"></h2>
  <p class="muted" id="many-help"></p>
  <textarea id="many-text" rows="9" aria-label="Eklenecek liste" spellcheck="false"></textarea>
  <label class="check"><input type="checkbox" id="many-approved" checked> Onaylı, oyunlarda kullanılsın</label>
  <p id="many-preview" class="muted" aria-live="polite"></p>
  <p class="error" id="many-error" role="alert"></p>
  <div class="actions"><button class="primary" id="many-save">Ekle</button><button type="button" data-close>Vazgeç</button></div>
</form></dialog>

<dialog id="move"><form method="dialog" id="move-form">
  <h2>Seçilenleri taşı</h2>
  <label>Yeni ünite <select id="move-place"></select></label>
  <p class="error" id="move-error" role="alert"></p>
  <div class="actions"><button class="primary">Taşı</button><button type="button" data-close>Vazgeç</button></div>
</form></dialog>

<dialog id="unit"><form method="dialog" id="unit-form">
  <h2 id="unit-title"></h2>
  <div class="pair" id="unit-place">
    <label>Sınıf <input id="u-grade" type="number" min="1" max="12" required></label>
    <label>Ünite no <input id="u-unit" type="number" min="1" max="99" required></label>
  </div>
  <label>Ünite adı <input id="u-name" maxlength="80" required autocomplete="off"></label>
  <label>Türkçe adı <input id="u-name-tr" maxlength="80" autocomplete="off"></label>
  <p class="error" id="unit-error" role="alert"></p>
  <div class="actions"><button class="primary">Kaydet</button><button type="button" data-close>Vazgeç</button>
    <button type="button" class="danger" id="unit-delete">Üniteyi sil</button></div>
</form></dialog>

<dialog id="menu"><div>
  <h2>Ayarlar</h2>
  <h3>Dünya sayfasındaki oyunlar</h3>
  <p class="muted">Bütün dünyaya açık oyunlar bu bankayı değil, ayrı bir kelime havuzunu kullanır.</p>
  <div class="actions"><a class="button" href="world.php">Dünya kelime havuzunu aç</a></div>
  <h3>Ünite</h3>
  <div class="actions"><button id="menu-unit-edit">Bu ünitenin adını değiştir</button><button id="menu-unit-new">Yeni ünite ekle</button></div>
  <h3>Yedek</h3>
  <p class="muted">Telefon ve bilgisayar ayrı kayıt tutar. Birinden yedek indirip diğerinde yükleyin; aynı kayıt iki yerde varsa son düzenlenen kalır.</p>
  <div class="actions"><button id="menu-export">Yedek indir</button><button id="menu-import">Yedek yükle</button></div>
  <input type="file" id="import-file" accept=".json,application/json" hidden>
  <h3>Şifre</h3>
  <form id="password-form">
    <input type="text" autocomplete="username" value="ogretmen" hidden>
    <label>Şimdiki şifre <input id="p-old" type="password" autocomplete="current-password" required maxlength="72"></label>
    <label>Yeni şifre (en az 8 karakter) <input id="p-new" type="password" autocomplete="new-password" required minlength="8" maxlength="72"></label>
    <div class="actions"><button>Şifreyi değiştir</button></div>
  </form>
  <p class="error" id="menu-error" role="alert"></p>
  <div class="actions"><button type="button" data-close>Kapat</button><button id="menu-logout">Çıkış yap</button></div>
</div></dialog>

<div id="toast" role="status" hidden><span id="toast-text"></span><button id="toast-undo">Geri al</button></div>
<noscript>Bu panel için tarayıcıda JavaScript açık olmalı.</noscript>
</body>
</html>
