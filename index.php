<?php
declare(strict_types=1);

/**
 * Ana sayfa. Site bütün dünyaya açıktır; sınıf ve üniteler ayrı bir düğmenin arkasındadır.
 *
 * index.php                   -> herkes için oyunlar, İngilizce; sınıf, ünite ve Türkçe yok
 * index.php?siniflar=1        -> Türkiye: sınıflar (kaplı defterler)
 * index.php?sinif=2           -> 2. sınıfın üniteleri
 * index.php?sinif=2&unite=1   -> o ünitenin oyunları, önizleme resimleriyle
 *
 * Ünite adları               : kelime bankasından gelir (bank/); panelde değişen ad burada da değişir.
 * games/<oyun-adi>/          : her oyunun kendi klasörü (index.html veya index.php)
 * games/<oyun-adi>/game.json : başlık, açıklama ve oyunun ait olduğu üniteler. Örnek:
 *   { "title": "Oyun adı", "units": [ { "grade": 2, "unit": 1 }, { "grade": 3, "unit": 4 } ] }
 *   "world": { "description": "..." } -> oyun ana sayfada da görünür (games/<oyun-adi>/). O kipte
 *   Türkçe göstermemeli, ünite sormamalıdır; bkz. engine/world.ts. Olmayan oyun yalnız ünitelerde görünür.
 *   "picker": true -> oyunda ünite seçilebilir; ünite sayfasındaki bağlantı o üniteyi hazır açar.
 * games/<oyun-adi>/preview.webp (ya da .png, .jpg) : 1280x720 önizleme. Yoksa ünitenin resmi görünür.
 * games/<oyun-adi>/preview-world.webp : asıl önizlemede Türkçe görünüyorsa ana sayfa için İngilizcesi.
 * home/units/g2u1.webp       : ünite resmi (scripts/art/unit_pictures.py). Yoksa yalnız numara görünür.
 *
 * Veritabanı, oturum ve çerez kullanmaz. Ziyaretler adsız sayılır: home/visits.php
 */

require_once __DIR__ . '/home/site.php'; // e(), site(), site_tags()

const GAMES_DIR = __DIR__ . '/games';
// Bağlantı paylaşınca (WhatsApp vb.) görünen resim; tam adres olmalı. Bkz. scripts/share-tags.mjs
const SHARE_IMAGE = 'https://raw.githubusercontent.com/topgun1111/Ai-Games/main/home/share.jpg';
const MAX_JSON_BYTES = 16384;

/** Düz ve kısa metin. mbstring eklentisi olmayan sunucularda da çalışır. */
function plain(mixed $v, int $max): string
{
    return is_string($v) && preg_match('/^.{0,' . $max . '}/us', trim(strip_tags($v)), $m) ? $m[0] : '';
}

/** Kelime bankasındaki üniteler: [sınıf => [ünite no => [ad, Türkçe ad]]]. Banka okunamazsa sayfa yine açılır. */
function load_units(): array
{
    $lib = __DIR__ . '/bank/lib.php';
    $units = [];
    if (is_file($lib)) {
        try {
            require_once $lib;
            try {
                $changes = bank_changes();
            } catch (Throwable) {
                $changes = ['items' => [], 'units' => []]; // Bozuk kayıt: müfredattaki adlar kullanılır.
            }
            $units = bank_all($changes)['units'];
        } catch (Throwable) {
            $units = [];
        }
    }
    $out = [];
    foreach ($units as $u) {
        $out[(int) $u['grade']][(int) $u['unit']] = [plain($u['name'] ?? '', 80), plain($u['nameTr'] ?? '', 80)];
    }
    return $out;
}

/** Ünitenin onaylı kelime ve cümleleri: ['word' => [...], 'sentence' => [...]]. */
function unit_items(int $grade, int $unit): array
{
    $out = ['word' => [], 'sentence' => []];
    try {
        foreach (function_exists('bank_all') ? bank_all(bank_changes())['items'] : [] as $x) {
            if ($x['grade'] === $grade && $x['unit'] === $unit && $x['approved'] && !$x['deleted']) {
                $out[$x['kind']][] = $x;
            }
        }
    } catch (Throwable) {
        return ['word' => [], 'sentence' => []]; // Bozuk kayıt: bölüm görünmez, oyunlar açılır.
    }
    return $out;
}

/** Oyunların altındaki bölüm: kelimeler, örnek cümleler, sınıfta kullanım. Onaylı kelime yoksa çıkmaz. */
function show_unit(int $grade, int $unit, array $items, array $games): void
{
    if (!$items['word']) {
        return;
    }
    echo '<section class="study"><h2>', $grade, '. Sınıf ', $unit, ". Ünite kelimeleri ve anlamları</h2>\n<ul class=\"wordlist\">\n";
    foreach ($items['word'] as $x) {
        echo '<li><b lang="en">', e($x['en']), '</b> ', e($x['tr']), "</li>\n";
    }
    echo "</ul>\n";
    if ($items['sentence']) {
        echo "<h2>Örnek cümleler</h2>\n<ul class=\"lines\">\n";
        foreach (array_slice($items['sentence'], 0, 12) as $x) {
            $reply = isset($x['reply']);
            echo '<li><b lang="en">', e($x['en'] . ($reply ? ' – ' . $x['reply'] : '')), '</b><br>', e($x['tr'] . ($reply ? ' – ' . $x['replyTr'] : '')), "</li>\n";
        }
        echo "</ul>\n";
    }
    $notes = json_decode((string) @file_get_contents(__DIR__ . '/home/search.json'), true)['class'] ?? [];
    $games = array_filter($games, static fn($g) => isset($notes[$g['name']]));
    if ($games) {
        echo "<h2>Oyunları sınıfta kullanma</h2>\n<ul class=\"lines\">\n";
        foreach ($games as $g) {
            echo '<li><b>', e($g['title']), ':</b> ', e($notes[$g['name']]), "</li>\n";
        }
        echo "</ul>\n";
    }
    echo "</section>\n";
}

/** Ünite sayfasının altında aynı sınıfın bütün üniteleri: öğretmen ve arama motoru öbür üniteye buradan geçer. */
function show_others(int $grade, int $unit, array $units, array $games): void
{
    $units = array_filter($units, static fn($u) => isset($games[$u]), ARRAY_FILTER_USE_KEY); // oyunu olmayan ünitenin sayfası yoktur
    if (count($units) < 2) {
        return;
    }
    echo '<nav class="study others" aria-labelledby="others"><h2 id="others">', $grade, ". Sınıf İngilizce üniteleri</h2>\n<ul>\n";
    foreach ($units as $u => [$name]) {
        $text = "$u. Ünite" . ($name === '' ? '' : ': ' . e($name));
        echo '<li>', $u === $unit ? "<b aria-current=\"page\">$text</b>" : "<a href=\"?sinif=$grade&amp;unite=$u\">$text</a>", "</li>\n";
    }
    echo "</ul></nav>\n";
}

/** Sınıfın ve ünitenin altında: hangi müfredata göre hazırlandığı. */
function show_programme(int $grade): void
{
    $text = $grade === 1
        ? '1. sınıfta İngilizce dersi yoktur. Bu üniteler başlangıç içindir; kelimeleri 2. sınıf programından seçilmiştir.'
        : (programme($grade) === '' ? '' : "$grade. sınıf üniteleri: " . programme($grade) . '.');
    if ($text !== '') {
        echo '<p class="made">', e($text), ' Türkiye\'de hazırlandı.</p>', "\n";
    }
}

/** Sitedeki bir resmin adresi. Dosya değişince adres de değişir; tarayıcı eskisini göstermez. */
function picture(string $path): string
{
    $file = __DIR__ . '/' . $path;
    return is_file($file) && !is_link($file) ? $path . '?v=' . filemtime($file) : '';
}

function preview(string $name, bool $world = false): string
{
    if ($world && ($src = picture("games/$name/preview-world.webp"))) {
        return $src;
    }
    foreach (['webp', 'png', 'jpg'] as $ext) {
        if ($src = picture("games/$name/preview.$ext")) {
            return $src;
        }
    }
    return '';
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
        'picker' => ($data['picker'] ?? false) === true,
        'demo'   => ($data['status'] ?? '') === 'demo',
        'world'  => is_array($data['world'] ?? null) ? plain($data['world']['description'] ?? '', 240) : null,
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

function show_games(array $games, ?int $grade = null, ?int $unit = null, bool $world = false): void
{
    $names = json_decode((string) @file_get_contents(__DIR__ . '/home/search.json'), true)['games'] ?? [];
    echo "<ul class=\"games\">\n";
    foreach ($games as $i => $g) {
        $alt = $world ? ($names[$g['name']] ?? 'Game for learning English') : $g['title'] . ' oyunu';
        $later = $i < 2 ? '' : ' loading="lazy"'; // ekranda görünmeyen resimler kaydırınca iner
        $src = preview($g['name'], $world);
        $sticker = $src === '' && $grade ? picture("home/units/g{$grade}u$unit.webp") : '';
        echo '<li><a href="games/', e(rawurlencode($g['name'])), '/', !$world && $g['picker'] && $grade ? "?grade=$grade&amp;unit=$unit" : '', '">';
        echo '<span class="shot">';
        if ($src !== '') {
            echo '<img src="', e($src), '" alt="', e($alt), '" width="1280" height="720"', $later, '>';
        } elseif ($sticker !== '') {
            echo '<img class="sticker" src="', e($sticker), '" alt="" width="192" height="192">';
        }
        echo '</span><span class="about"><strong>', e($g['title']), '</strong>';
        if ($g['demo']) {
            echo '<em>', $world ? 'Demo' : 'Deneme', '</em>';
        }
        echo '</span><span class="play">', $world ? 'Play' : 'Oyna', '</span>';
        $text = $world ? (string) $g['world'] : $g['text'];
        if ($text !== '') {
            echo '<span class="text">', e($text), '</span>';
        }
        echo "</a></li>\n";
    }
    echo "</ul>\n";
}

/** Adresteki sayı; yoksa ya da listede değilse null. */
function chosen(string $key, array $list): ?int
{
    $v = $_GET[$key] ?? null;
    return is_string($v) && ctype_digit($v) && isset($list[(int) $v]) ? (int) $v : null;
}

$world = !array_intersect_key($_GET, ['siniflar' => 1, 'sinif' => 1, 'unite' => 1]);
$grades = $world ? [] : load_units(); // herkese açık sayfada sınıf ve ünite yoktur
$tree = [];    // [sınıf][ünite] => oyunlar
$loose = [];   // üniteye bağlanmamış oyunlar
$open = [];    // ana sayfadaki oyunlar: herkes için
foreach (find_games() as $game) {
    if ($game['world'] !== null) {
        $open[] = $game;
    }
    foreach ($game['places'] as [$g, $u]) {
        $tree[$g][$u][] = $game;
        $grades[$g][$u] ??= ['', ''];   // bankada olmayan ünitenin oyunu da kaybolmaz
    }
    if (!$game['places'] && $game['world'] === null) { // yalnız dünya sayfası için olan oyun burada görünmez
        $loose[] = $game;
    }
}
ksort($grades);
foreach ($grades as &$list) {
    ksort($list);
}
unset($list);

$grade = chosen('sinif', $grades);
$unit = $grade === null ? null : chosen('unite', $grades[$grade]);
if ((isset($_GET['sinif']) && $grade === null) || (isset($_GET['unite']) && $unit === null)) {
    http_response_code(404);
}
[$name, $nameTr] = $unit === null ? ['', ''] : $grades[$grade][$unit];
$title = $world ? site()['name'] : ($grade === null ? 'İngilizce Oyunları'
    : $grade . '. Sınıf' . ($unit === null ? '' : ", Ünite $unit" . ($name === '' ? '' : ": $name")));
$items = $unit === null ? ['word' => [], 'sentence' => []] : unit_items($grade, $unit);
$program = $grade === null ? '' : programme($grade);
$cover = static fn(int $g): int => ($g - 1) % 5 + 1;   // defter kabının rengi

// Arama sonuçlarındaki başlık: "4. Sınıf İngilizce 4. Ünite Free Time Kelimeleri ve Anlamları, Oyunlar" (öğretmenler böyle arıyor, docs/SEARCH.md)
$tag = $world ? $title . ': free ESL games for kids' : ($grade === null ? '1-5. Sınıf İngilizce Oyunları: Müfredata Göre Ünite Ünite'
    : "$grade. Sınıf İngilizce " . ($unit === null ? 'Oyunları: Ünite Ünite' : "$unit. Ünite " . ($name === '' ? '' : "$name ") . ($items['word'] ? 'Kelimeleri ve Anlamları, Oyunlar' : 'Oyunları')));
$about = $world ? 'Free games for learning English: words, listening, sentences and telling the time. Play in the browser, alone or in teams. No sign-up.'
    : ($grade === null ? 'Türkiye\'de, müfredattaki ünitelere göre hazırlanan ücretsiz İngilizce oyunları. Telefonda ve akıllı tahtada oynanır.'
    : ($items['word'] ? "$grade. sınıf İngilizce $unit. ünite" . ($name === '' ? '' : " $name") . ': ' . count($items['word']) . ' kelime ve anlamı, cümleler, akıllı tahtada ücretsiz oyunlar.'
        : ($unit === null ? "$grade. sınıf İngilizce üniteleri" : $title) . ' için ücretsiz oyunlar, kelimeler ve cümleler.') . ($program === '' ? '' : ' Müfredata göre, Türkiye\'de hazırlandı.') . ($items['word'] ? '' : ' Akıllı tahtada oynanır.'));
$path = $world ? '' : 'index.php?' . ($grade === null ? 'siniflar=1' : "sinif=$grade" . ($unit === null ? '' : "&unite=$unit"));
site_headers();
?>
<!doctype html>
<html lang="<?= $world ? 'en' : 'tr' ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="only light">
<title><?= e($tag) ?></title>
<meta name="description" content="<?= e($about) ?>">
<?php site_tags($path); ?>
<?php if ($path === '' || $grade === null && !$world): // dünya sayfası ile Türkiye sayfası aynı sitenin iki dildeki girişidir ?>
<?php if (site()['url'] !== ''): ?>
<link rel="alternate" hreflang="tr" href="<?= e(site()['url']) ?>/index.php?siniflar=1">
<link rel="alternate" hreflang="x-default" href="<?= e(site()['url']) ?>/">
<?php endif; ?>
<?php endif; ?>
<meta property="og:locale" content="<?= $world ? 'en_US' : 'tr_TR' ?>">
<meta property="og:type" content="website">
<meta property="og:site_name" content="<?= e(site()['name']) ?>">
<meta property="og:title" content="<?= e($title) ?>">
<meta property="og:description" content="<?= e($about) ?>">
<meta property="og:image" content="<?= e(site()['url'] === '' ? SHARE_IMAGE : site()['url'] . '/home/share.jpg') ?>">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<?php if ($world && site()['url'] !== ''): ?>
<script type="application/ld+json"><?= json_encode(['@context' => 'https://schema.org', '@type' => 'WebSite', 'name' => site()['name'], 'url' => site()['url'] . '/',
    'description' => $about, 'inLanguage' => 'en', 'isAccessibleForFree' => true, 'hasPart' => array_map(static fn($g) => ['@type' => ['VideoGame', 'LearningResource'],
        'name' => $g['title'], 'description' => $g['world'], 'url' => site()['url'] . '/games/' . rawurlencode($g['name']) . '/'], $open)],
    JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?></script>
<?php endif; ?>
<?php if ($grade !== null && site()['url'] !== ''):
    $at = static fn(string $q): string => site()['url'] . "/index.php?$q";
    $crumbs = [['İngilizce Oyunları', $at('siniflar=1')], ["$grade. Sınıf", $at("sinif=$grade")]];
    if ($unit !== null) {
        $crumbs[] = ["$unit. Ünite" . ($name === '' ? '' : ": $name"), $at("sinif=$grade&unite=$unit")];
    }
?>
<script type="application/ld+json"><?= json_encode(['@context' => 'https://schema.org', '@graph' => [
    ['@type' => 'BreadcrumbList', 'itemListElement' => array_map(static fn($i, $c) => ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $c[0], 'item' => $c[1]], array_keys($crumbs), $crumbs)],
    ['@type' => ['CollectionPage', 'LearningResource'], 'name' => $tag, 'description' => $about, 'url' => $at(substr($path, 10)), 'inLanguage' => 'tr', 'isAccessibleForFree' => true,
        'educationalLevel' => "$grade. Sınıf", 'teaches' => 'İngilizce' . ($name === '' ? '' : ": $name"), 'audience' => ['@type' => 'EducationalAudience', 'educationalRole' => 'teacher'],
        'publisher' => ['@type' => 'Organization', 'name' => site()['name'], 'url' => site()['url'] . '/']]
        + ($program === '' ? [] : ['educationalAlignment' => ['@type' => 'AlignmentObject', 'alignmentType' => 'teaches', 'educationalFramework' => $program, 'targetName' => "$grade. Sınıf" . ($unit === null ? '' : ", $unit. Ünite")]]),
]], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?></script>
<?php endif; ?>
<style>
@font-face{font-family:Grandstander;src:url(home/fonts/grandstander-latin-ext-800-normal.woff2) format("woff2");font-weight:800;font-display:swap;unicode-range:U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20C0}
@font-face{font-family:Grandstander;src:url(home/fonts/grandstander-latin-800-normal.woff2) format("woff2");font-weight:800;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F}
@font-face{font-family:Andika;src:url(bank/fonts/andika-latin-ext-400-normal.woff2) format("woff2");font-weight:400;font-display:swap;unicode-range:U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20C0}
@font-face{font-family:Andika;src:url(bank/fonts/andika-latin-400-normal.woff2) format("woff2");font-weight:400;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F}
@font-face{font-family:Andika;src:url(bank/fonts/andika-latin-ext-700-normal.woff2) format("woff2");font-weight:700;font-display:swap;unicode-range:U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20C0}
@font-face{font-family:Andika;src:url(bank/fonts/andika-latin-700-normal.woff2) format("woff2");font-weight:700;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F}

:root{color-scheme:only light;--desk:#dfebf6;--paper:#fff;--rule:#c4d9ec;--margin:#e2707a;--ink:#14213d;--soft:#4c5b76}
/* Defter kapları: kap = kapak, deep = beyaz kâğıttaki yazı. Kapaktaki yazı beyazdır; sarı gibi açık renk seçmeyin,
   tarayıcının zorunlu koyu modu koyu yazıyı beyaza çevirir. */
.c1{--kap:#c8202f;--deep:#b01b29}
.c2{--kap:#1d5fbf;--deep:#1a55ab}
.c3{--kap:#c75000;--deep:#a84400}
.c4{--kap:#12794a;--deep:#0f6a41}
.c5{--kap:#6a3fa8;--deep:#5f3798}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;flex-direction:column;background:var(--desk);color:var(--ink);font:400 1.0625rem/1.45 Andika,system-ui,sans-serif}
h1,h2,.label strong,.no,.name,.about strong,.play{font-family:Grandstander,Andika,system-ui,sans-serif;font-weight:800;line-height:1.12}
h1,h2,p,ul,ol{margin:0;padding:0}
ul,ol{list-style:none}
a{color:inherit;text-decoration:none}
img{display:block}
:focus-visible{outline:4px solid var(--ink);outline-offset:3px}
.wrap{width:100%;max-width:1240px;margin:0 auto;padding:0 16px}

/* Sınıflar */
.home{padding-top:24px;padding-bottom:16px}
.home h1{font-size:clamp(2rem,1.4rem + 2.6vw,3.5rem)}
.home>p{margin:4px 0 20px;color:var(--soft)}
.covers{display:grid;gap:16px}
.covers a{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:116px;padding:14px 14px 14px 30px;
  border-radius:4px 12px 12px 4px;background:var(--kap);box-shadow:3px 3px 0 #fff,4px 4px 0 #a9bfd4,7px 7px 0 #fff,8px 8px 0 #a9bfd4;transition:transform .15s}
.covers a::before{content:"";position:absolute;inset:0 auto 0 0;width:14px;border-radius:4px 0 0 4px;background:rgba(0,0,0,.2)}
.covers a:hover{transform:translate(-2px,-3px)}
.covers a:active{transform:translate(3px,3px)}
.label{padding:10px 14px;background:#fff;border:3px solid #fff;outline:2px solid var(--deep);outline-offset:-7px;border-radius:3px;min-width:9.4rem;color:var(--ink)}
.label strong{display:block;font-size:1.75rem;padding-bottom:3px;border-bottom:2px solid var(--rule)}
.label span{display:block;padding-top:3px;color:var(--soft);font-size:.95rem;white-space:nowrap}
.stickers{display:flex;flex:none}
.sticker{filter:drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff)}
.stickers img{width:clamp(46px,14.5vw,76px);height:auto}
.stickers img+img{margin-left:-6px}
.stickers img:nth-child(odd){transform:rotate(-6deg)}
.stickers img:nth-child(2){transform:translateY(8px) rotate(7deg)}
@media(max-width:359px){.stickers img:nth-child(3){display:none}}
@media(min-width:760px){
  .covers{grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:28px}
  .covers a{flex-direction:column;justify-content:flex-start;gap:0;aspect-ratio:3/4.2;padding:12% 8% 8% 14%}
  .label{width:100%;min-width:0;text-align:center;padding:14px 10px}
  .label strong{font-size:clamp(1.6rem,2.4vw,2.2rem)}
  .stickers{position:relative;flex:1;align-self:stretch}
  .stickers img{position:absolute;width:46%;margin:0!important}
  .stickers img:nth-child(1){left:0;top:16%}
  .stickers img:nth-child(2){right:0;top:28%}
  .stickers img:nth-child(3){left:20%;top:58%}
}

/* Herkes için oyunlar */
.top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 24px}
.door{display:inline-flex;align-items:center;min-height:48px;padding:6px 18px;border-radius:6px;background:#fff;font-weight:700}
.door:hover{text-decoration:underline;text-underline-offset:3px}
.top h1{flex:0 1 auto}
h1 small{display:block;font-size:.5em;line-height:1.3}
.home h1 small{color:var(--soft)}
.doors{display:flex;flex-wrap:wrap;gap:10px}
.made{margin:14px 0 0}
.band .from{margin-top:4px;font-size:1rem}
.home .hello a{font-weight:700;color:var(--ink);text-decoration:underline;text-underline-offset:3px}
.home .hello{margin:4px 0 0;color:var(--soft)}
.home .hello a{padding:10px 0}
.home .back{margin-bottom:10px;--deep:var(--ink)}
.home .top+p{margin:4px 0 0}

/* Defterin içi */
.band{background:var(--kap);color:#fff}
.band .wrap{padding-top:14px;padding-bottom:20px}
.band h1{font-size:clamp(1.9rem,1.3rem + 2.6vw,3.25rem)}
.band p{font-size:1.125rem}
.back{display:inline-flex;align-items:center;gap:8px;min-height:48px;margin-bottom:14px;padding:6px 18px 6px 12px;border-radius:6px;background:#fff;color:var(--ink);font-weight:700}
.back::before{content:"";width:10px;height:10px;margin-left:4px;border:solid var(--deep);border-width:0 0 4px 4px;transform:rotate(45deg)}
.back:focus-visible{outline-color:#fff}
.inside{flex:1;background:var(--paper)}

/* Üniteler: kenar çizgili defter sayfası */
.units{--gutter:60px;display:grid;background:linear-gradient(var(--margin),var(--margin)) var(--gutter) 0/2px 100% no-repeat}
.units li{border-bottom:2px solid var(--rule)}
.units a,.units .soon{display:grid;grid-template-columns:var(--gutter) 60px 1fr auto;align-items:center;min-height:84px;padding:10px 0;height:100%}
.no{font-size:1.9rem;text-align:center;color:var(--deep);padding-right:12px}
.units img{width:52px;height:52px;grid-column:2;justify-self:end}
.words{grid-column:3;padding:0 12px 0 14px;min-width:0}
.name{display:block;font-size:1.25rem;overflow-wrap:break-word}
.tr{color:var(--soft)}
.count{color:var(--deep);font-weight:700;white-space:nowrap}
.units a:hover{background:color-mix(in srgb,var(--kap) 10%,transparent)}
.units a:focus-visible{outline-offset:-4px}
@media(max-width:359px){.units .count{grid-column:3;padding:0 14px}}
@media(min-width:900px){
  /* Açık defter: iki sayfa yan yana */
  .units{--gutter:84px;grid-template-rows:repeat(var(--rows),minmax(108px,auto));grid-auto-flow:column;grid-auto-columns:1fr;column-gap:48px;
    background:linear-gradient(var(--margin),var(--margin)) var(--gutter) 0/2px 100% no-repeat,linear-gradient(var(--margin),var(--margin)) calc(50% + 24px + var(--gutter)) 0/2px 100% no-repeat}
  .units a,.units .soon{grid-template-columns:var(--gutter) 92px 1fr auto}
  .units img{width:76px;height:76px}
  .no{font-size:2.6rem;padding-right:0}
  .name{font-size:1.5rem}
}

/* Oyunlar */
.games{display:grid;gap:32px;padding:24px 0 16px}
.games a{display:grid;grid-template-columns:1fr auto;gap:10px 16px;align-items:center;align-content:start;height:100%}
.shot{grid-column:1/-1;display:grid;place-items:center;aspect-ratio:16/9;overflow:hidden;border-radius:10px;background:var(--kap,#1d5fbf)}
.shot img{width:100%;height:100%;object-fit:cover}
.shot img.sticker{width:34%;height:auto}
.about strong{display:block;font-size:1.6rem}
.about em{display:inline-block;margin-top:4px;font-style:normal;font-weight:700;color:var(--soft)}
.text{grid-column:1/-1;color:var(--soft)}
.play{display:grid;place-items:center;min-height:52px;padding:4px 22px 0;border-radius:8px;background:var(--kap,#1d5fbf);color:#fff;font-size:1.3rem}
.games a:hover .shot,.games a:focus-visible .shot{box-shadow:0 0 0 5px var(--kap,#1d5fbf)}
.games a:focus-visible{outline-offset:8px;border-radius:6px}
@media(min-width:760px){.games{grid-template-columns:1fr 1fr;gap:40px 36px;padding-top:32px}}
.trial{padding-top:40px}
.study{margin-top:24px;padding:20px 0 8px;border-top:2px solid var(--rule)}
.study h2{font-size:1.6rem;margin:18px 0 10px;color:var(--deep)}
.wordlist{columns:15rem;column-gap:36px}
.wordlist li{padding:4px 0;break-inside:avoid;overflow-wrap:break-word}
.wordlist b{margin-right:6px}
.lines li{max-width:46rem;padding:6px 0}
.others ul{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,17rem),1fr));gap:0 24px}
.others a,.others b{display:flex;align-items:center;min-height:48px;padding:6px 0;overflow-wrap:anywhere}
.others a{color:var(--deep);text-decoration:underline;text-underline-offset:3px}
.empty{padding:32px 0;font-size:1.125rem}
footer.wrap{padding-bottom:16px}
.home footer.wrap{padding-left:0}
footer a{display:inline-block;margin-right:20px;margin-top:14px;padding:14px 0;color:var(--soft);text-decoration:underline;text-underline-offset:3px}

/* Akıllı tahta: uzaktan okunur, büyük dokunma alanı */
@media(min-width:1700px){html{font-size:125%}.wrap{max-width:1640px}}

@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
</head>
<?php if ($world): ?>
<body>
<main class="wrap home">
<div class="top"><h1><?= e($title) ?> <small>Free English games for kids</small></h1><nav class="doors"><?php if (is_file(__DIR__ . '/topics/index.php')): ?><a class="door" href="topics/">Games by topic</a><?php endif; ?><a class="door" href="index.php?siniflar=1" lang="tr">Türkiye<span>: Sınıflar ve üniteler</span></a></nav></div>
<p>Pick a game and play. No sign-up.</p>
<p class="hello" lang="tr">Bu site Türkiye'de hazırlandı. Öğretmenseniz <a href="ogretmenler.php">buradan başlayın</a></p>
<?php
    if ($open) {
        show_games($open, null, null, true);
    } else {
        echo "<p class=\"empty\">Games are coming soon.</p>\n";
    }
?>
<?php elseif ($grade === null): ?>
<body>
<main class="wrap home">
<a class="back" href="./" lang="en">All games</a>
<h1><?= e($title) ?></h1>
<p class="hello">Türkiye'de, İngilizce dersi müfredatındaki ünitelere göre hazırlandı. <a href="ogretmenler.php">Öğretmenler için</a></p>
<p>Sınıfını seç.</p>
<nav class="covers" aria-label="Sınıflar">
<?php foreach ($grades as $g => $units):
    $names = [];
    foreach ($tree[$g] ?? [] as $list) {
        foreach ($list as $game) {
            $names[$game['name']] = true;
        }
    }
    $stickers = array_slice(array_filter(array_map(static fn($u) => picture("home/units/g{$g}u$u.webp"), array_keys($units))), 0, 3);
?>
<a class="c<?= $cover($g) ?>" href="?sinif=<?= $g ?>" style="view-transition-name:kap<?= $g ?>">
<span class="label"><strong><?= $g ?>. Sınıf</strong><span><?= count($units) ?> ünite, <?= $names ? count($names) . ' oyun' : 'yakında' ?></span></span>
<span class="stickers"><?php foreach ($stickers as $src): ?><img class="sticker" src="<?= e($src) ?>" alt="" width="192" height="192"><?php endforeach; ?></span>
</a>
<?php endforeach; ?>
</nav>
<?php if ($loose): ?>
<section class="trial">
<h2>Deneme oyunları</h2>
<?php show_games($loose); ?>
</section>
<?php endif; ?>
<?php elseif ($unit === null): ?>
<body class="c<?= $cover($grade) ?>">
<header class="band" style="view-transition-name:kap<?= $grade ?>"><div class="wrap">
<a class="back" href="?siniflar=1">Sınıflar</a>
<h1><?= $grade ?>. Sınıf <small>İngilizce oyunları</small></h1>
<?php if ($program !== ''): ?><p class="from">Müfredata göre, Türkiye'de hazırlandı</p><?php endif; ?>
<p>Üniteni seç.</p>
</div></header>
<main class="inside"><div class="wrap">
<ol class="units" style="--rows:<?= (int) ceil(count($grades[$grade]) / 2) ?>">
<?php foreach ($grades[$grade] as $u => [$unitName, $unitTr]):
    $count = count($tree[$grade][$u] ?? []);
    $src = picture("home/units/g{$grade}u$u.webp");
    [$open, $close] = $count ? ["<a href=\"?sinif=$grade&amp;unite=$u\">", '</a>'] : ['<div class="soon">', '</div>'];
?>
<li><?= $open ?>
<span class="no"><?= $u ?></span>
<?php if ($src !== ''): ?><img src="<?= e($src) ?>" alt="" width="192" height="192"><?php endif; ?>
<span class="words"><span class="name"><?= $unitName === '' ? "Ünite $u" : e($unitName) ?></span><?php if ($unitTr !== ''): ?><span class="tr"><?= e($unitTr) ?></span><?php endif; ?></span>
<span class="count"><?= $count ? "$count oyun" : 'Yakında' ?></span>
<?= $close ?></li>
<?php endforeach; ?>
</ol>
<?php show_programme($grade); ?>
</div>
<?php else: ?>
<body class="c<?= $cover($grade) ?>">
<header class="band" style="view-transition-name:kap<?= $grade ?>"><div class="wrap">
<a class="back" href="?sinif=<?= $grade ?>"><?= $grade ?>. Sınıf</a>
<h1><small><?= $grade ?>. Sınıf İngilizce<?= $name === '' ? '' : ", $unit. Ünite" ?></small> <?= $name === '' ? "Ünite $unit" : e($name) ?></h1>
<?php if ($nameTr !== ''): ?><p><?= e($nameTr) ?></p><?php endif; ?>
<?php if ($program !== ''): ?><p class="from">Müfredata göre, Türkiye'de hazırlandı</p><?php endif; ?>
</div></header>
<main class="inside"><div class="wrap">
<?php
    if (isset($tree[$grade][$unit])) {
        show_games($tree[$grade][$unit], $grade, $unit);
    } else {
        echo "<p class=\"empty\">Bu ünitenin oyunları yakında eklenecek.</p>\n";
    }
    show_unit($grade, $unit, $items, $tree[$grade][$unit] ?? []);
    show_others($grade, $unit, $grades[$grade], $tree[$grade] ?? []);
    show_programme($grade);
?>
</div>
<?php endif; ?>
<footer class="wrap">
<?php site_links($world ? 'en' : 'tr', '', !$world); ?>
<?php if (!$world && $grade === null && is_file(__DIR__ . '/dashboard/index.php')): ?>
<a href="dashboard/" rel="nofollow">Öğretmen: yönetim paneli</a>
<?php endif; ?>
</footer>
</main>
</body>
</html>
