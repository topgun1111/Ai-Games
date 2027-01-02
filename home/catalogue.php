<?php
declare(strict_types=1);

/**
 * Oyun listesi gösteren sayfaların ortak kodu: İngilizce ana sayfa (index.php) ve Türkiye sayfaları (home/turkiye.php).
 * Sayfalar farklı klasörlerde durur; sitenin köküne giden yol base() ile verilir ("", "../", "../../" ...).
 */
require_once __DIR__ . '/site.php'; // e(), site(), site_tags(), site_menu()

const SITE_DIR = __DIR__ . '/..';
// Bağlantı paylaşınca (WhatsApp vb.) görünen resim; tam adres olmalı. Bkz. scripts/share-tags.mjs
const SHARE_IMAGE = 'https://raw.githubusercontent.com/topgun1111/Ai-Games/main/home/share.jpg';
const MAX_JSON_BYTES = 16384;

/** Açılan sayfadan sitenin köküne giden yol; sayfa en başta bir kez verir. */
function base(?string $set = null): string
{
    static $base = '';
    return $set === null ? $base : $base = $set;
}

/** Düz ve kısa metin. mbstring eklentisi olmayan sunucularda da çalışır. */
function plain(mixed $v, int $max): string
{
    return is_string($v) && preg_match('/^.{0,' . $max . '}/us', trim(strip_tags($v)), $m) ? $m[0] : '';
}

/** Kelime bankasındaki üniteler: [sınıf => [ünite no => [ad, Türkçe ad]]]. Banka okunamazsa sayfa yine açılır. */
function load_units(): array
{
    $lib = SITE_DIR . '/bank/lib.php';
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

/** Sitedeki bir resmin adresi. Dosya değişince adres de değişir; tarayıcı eskisini göstermez. */
function picture(string $path): string
{
    $file = SITE_DIR . '/' . $path;
    return is_file($file) && !is_link($file) ? base() . $path . '?v=' . filemtime($file) : '';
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
    foreach (is_dir((SITE_DIR . '/games')) ? (scandir((SITE_DIR . '/games')) ?: []) : [] as $name) {
        $name = (string) $name;
        $dir = (SITE_DIR . '/games') . '/' . $name;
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
    $names = json_decode((string) @file_get_contents(__DIR__ . '/search.json'), true)['games'] ?? [];
    echo "<ul class=\"games\">\n";
    foreach ($games as $i => $g) {
        $alt = $world ? ($names[$g['name']] ?? 'Game for learning English') : $g['title'] . ' oyunu';
        $later = $i < 2 ? '' : ' loading="lazy"'; // ekranda görünmeyen resimler kaydırınca iner
        $src = preview($g['name'], $world);
        $sticker = $src === '' && $grade ? picture("home/units/g{$grade}u$unit.webp") : '';
        echo '<li><a href="', e(base()), 'games/', e(rawurlencode($g['name'])), '/', !$world && $g['picker'] && $grade ? "?grade=$grade&amp;unit=$unit" : '', '">';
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

/** Sayfanın başındaki ortak etiketler. $path: canonical adres. */
function page_head(string $lang, string $tag, string $title, string $about, string $path, string $more = ''): void
{
    $url = site()['url'];
    ?>
<!doctype html>
<html lang="<?= e($lang) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="only light">
<title><?= e($tag) ?></title>
<meta name="description" content="<?= e($about) ?>">
<?php site_tags($path, base()); ?>
<meta property="og:locale" content="<?= $lang === 'tr' ? 'tr_TR' : 'en_US' ?>">
<meta property="og:type" content="website">
<meta property="og:site_name" content="<?= e(site()['name']) ?>">
<meta property="og:title" content="<?= e($title) ?>">
<meta property="og:description" content="<?= e($about) ?>">
<meta property="og:image" content="<?= e($url === '' ? SHARE_IMAGE : "$url/home/share.jpg") ?>">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<?= $more ?>
<style>
<?php page_css(); ?>
</style>
</head>
<?php
}

/** Arama motorları için veri (schema.org). */
function json_ld(array $data): string
{
    return '<script type="application/ld+json">' . json_encode(['@context' => 'https://schema.org'] + $data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "</script>\n";
}

/** Ana sayfa ile Türkiye sayfası aynı sitenin iki dildeki girişidir. */
function two_doors(): string
{
    $url = e(site()['url']);
    return $url === '' ? '' : "<link rel=\"alternate\" hreflang=\"tr\" href=\"$url/turkiye/\">\n<link rel=\"alternate\" hreflang=\"x-default\" href=\"$url/\">\n";
}

function page_css(): void
{
    ?>
@font-face{font-family:Grandstander;src:url(<?= e(base()) ?>home/fonts/grandstander-latin-ext-800-normal.woff2) format("woff2");font-weight:800;font-display:swap;unicode-range:U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20C0}
@font-face{font-family:Grandstander;src:url(<?= e(base()) ?>home/fonts/grandstander-latin-800-normal.woff2) format("woff2");font-weight:800;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F}
@font-face{font-family:Andika;src:url(<?= e(base()) ?>bank/fonts/andika-latin-ext-400-normal.woff2) format("woff2");font-weight:400;font-display:swap;unicode-range:U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20C0}
@font-face{font-family:Andika;src:url(<?= e(base()) ?>bank/fonts/andika-latin-400-normal.woff2) format("woff2");font-weight:400;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F}
@font-face{font-family:Andika;src:url(<?= e(base()) ?>bank/fonts/andika-latin-ext-700-normal.woff2) format("woff2");font-weight:700;font-display:swap;unicode-range:U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20C0}
@font-face{font-family:Andika;src:url(<?= e(base()) ?>bank/fonts/andika-latin-700-normal.woff2) format("woff2");font-weight:700;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F}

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
.covers{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}
.covers a{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:116px;padding:14px 14px 14px 30px;
  border-radius:4px 12px 12px 4px;background:var(--kap);box-shadow:3px 3px 0 #fff,4px 4px 0 #a9bfd4,7px 7px 0 #fff,8px 8px 0 #a9bfd4;transition:transform .15s}
.covers a::before{content:"";position:absolute;inset:0 auto 0 0;width:14px;border-radius:4px 0 0 4px;background:rgba(0,0,0,.2)}
.covers a:hover{transform:translate(-2px,-3px)}
.covers a:active{transform:translate(3px,3px)}
.label{padding:10px 14px;background:#fff;border:3px solid #fff;outline:2px solid var(--deep);outline-offset:-7px;border-radius:3px;min-width:9.4rem;color:var(--ink)}
.label strong{display:block;font-size:1.75rem;padding-bottom:3px;border-bottom:2px solid var(--rule)}
.label span{display:block;padding-top:3px;color:var(--soft);font-size:.95rem;white-space:nowrap}
.stickers{display:flex;flex:0 1 auto;align-items:center;justify-content:flex-end;min-width:0}
.sticker{filter:drop-shadow(2px 0 0 #fff) drop-shadow(-2px 0 0 #fff) drop-shadow(0 2px 0 #fff) drop-shadow(0 -2px 0 #fff)}
.stickers img{flex:0 1 auto;width:clamp(46px,14.5vw,76px);min-width:0;height:auto}
.stickers img+img{margin-left:-6px}
.stickers img:nth-child(odd){transform:rotate(-6deg)}
.stickers img:nth-child(2){transform:translateY(8px) rotate(7deg)}
@media(max-width:359px){.stickers img:nth-child(3){display:none}}
@media(max-width:319px){.stickers img:nth-child(2){display:none}}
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
h1 small{display:block;font-size:.5em;line-height:1.3}
.home h1 small{color:var(--soft)}
.made{margin:14px 0 0}
.band .from{margin-top:4px;font-size:1rem}
.home .hello a{font-weight:700;color:var(--ink);text-decoration:underline;text-underline-offset:3px}
.home .hello{margin:4px 0 0;color:var(--soft)}
.home .hello a{padding:10px 0}

/* Dünya oyunları: ana sayfadaki sıralar ve kategori sayfaları (home/categories.php). Renkler açık, yazı koyudur. */
.k-vocabulary{background:#ffd166}.k-grammar{background:#a5dfa0}.k-everyday{background:#ffb9a8}.k-listening{background:#cfc0f7}
.k-spelling{background:#9fd8ee}.k-reading{background:#f6b8d3}.k-phonics{background:#d9e28a}
.front{display:flex;flex-wrap:wrap;align-items:center;gap:20px 40px;margin-bottom:24px}
.front>div{flex:1 1 280px;min-width:0}.front p{margin:4px 0 0;color:var(--soft)}
.week{position:relative;flex:1 1 300px;max-width:620px;min-width:0;border-radius:14px;overflow:hidden}
.week img{width:100%;height:auto}
.week span,.week b{position:absolute;bottom:12px;color:var(--ink);background:#ffd166;border-radius:8px}
.week span{left:12px;padding:3px 12px;font-weight:700}
.week b{right:12px;display:grid;place-items:center;min-height:52px;padding:4px 24px 0;background:#1d5fbf;color:#fff;font:800 1.3rem/1.1 Grandstander,Andika,system-ui,sans-serif}
.kinds{display:flex;flex-wrap:wrap;gap:10px}
.kinds a{display:flex;align-items:center;min-height:50px;padding:2px 18px;border-radius:10px;color:var(--ink);font-weight:700}
.kinds.small a{min-height:48px;padding:2px 16px;background:#fff}
.kinds a:hover,.title a{text-decoration:underline;text-underline-offset:3px}
.row{margin-top:32px}
.row h2{font-size:1.5rem}.row>h2{margin-bottom:12px}
.title{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin-bottom:12px}
.title h2{padding:8px 16px 4px;border-radius:10px}
.title a{display:flex;align-items:center;min-height:48px;margin-left:auto;font-weight:700}
.tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(max(132px,18%),1fr));gap:20px 16px}
.tiles a{display:flex;flex-direction:column;height:100%;padding-bottom:10px;border-radius:12px;background:#fff}
.tiles .shot{border-radius:12px 12px 0 0}
.tiles strong{margin:10px 12px 2px;font:800 1.2rem/1.15 Grandstander,Andika,system-ui,sans-serif;overflow-wrap:anywhere}
.tiles a>span:last-child{margin:0 12px;color:var(--soft);line-height:1.35}
.tiles a:hover{box-shadow:0 0 0 4px #1d5fbf}
.tiles.large{grid-template-columns:repeat(auto-fill,minmax(min(100%,250px),1fr))}
.tiles.large strong{font-size:1.4rem}
.kind .wrap{padding-top:10px;padding-bottom:24px}
.kind nav a{display:inline-block;padding:10px 0;font-weight:700;text-decoration:underline;text-underline-offset:3px}
.kind h1{margin:4px 0 10px;font-size:clamp(1.9rem,1.3rem + 2.6vw,3.25rem)}
.kind p{max-width:40rem;font-size:1.125rem}
.help{display:flex;flex-wrap:wrap;gap:24px 48px;margin-top:32px;padding-top:24px;border-top:2px solid var(--rule)}
.help section{flex:1 1 280px;min-width:0}
.help h2{margin-bottom:8px;font-size:1.5rem}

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
.units li{display:flex;flex-direction:column}.units li>:first-child{flex:1}
.units .get{display:flex;flex-wrap:wrap;gap:8px;padding:0 0 12px calc(var(--gutter) + 14px)}
.units .get a{display:flex;min-height:44px;height:auto;padding:4px 14px 2px;border:2px solid #12794a;border-radius:8px;background:#fff;color:#12794a;font-weight:700}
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
/* 560: açılmış katlanır telefon da iki sütun gösterir */
@media(min-width:560px){.games{grid-template-columns:1fr 1fr;gap:32px 24px}}
@media(min-width:760px){.games{gap:40px 36px;padding-top:32px}}
.trial{padding-top:40px}
.study{margin-top:24px;padding:20px 0 8px;border-top:2px solid var(--rule)}
.study h2{font-size:1.6rem;margin:18px 0 10px;color:var(--deep)}
.wordlist{columns:15rem;column-gap:36px}
.wordlist li{padding:4px 0;break-inside:avoid;overflow-wrap:break-word}
.wordlist b{margin-right:6px}
.lines li{max-width:46rem;padding:6px 0}
.empty{padding:32px 0;font-size:1.125rem}
/* Ünite sayfası: solda sınıflar ve üniteler, sağda içerik. Telefonda liste düğmeyle açılır. */
.grades{display:flex;gap:6px;list-style:none}
.grades li{flex:1;max-width:64px}
.grades a,.grades b{display:grid;place-items:center;min-height:48px;padding-top:4px;border-radius:8px;background:#fff;color:var(--ink);font:800 1.25rem/1 Grandstander,Andika,system-ui,sans-serif}
.grades a:hover{text-decoration:underline;text-underline-offset:3px}
.grades [aria-current]{background:var(--kap);color:#fff}
.band .grades{margin-top:14px}.band .grades [aria-current]{background:var(--ink)}
.side h2,.pick summary{font-family:Grandstander,Andika,system-ui,sans-serif;font-weight:800;color:var(--deep)}
.side h2{margin:20px 8px 8px;font-size:1.15rem}
.list a,.list b,.list span{display:flex;gap:10px;align-items:center;min-height:46px;padding:6px 10px;border-radius:8px;font-weight:400;overflow-wrap:anywhere}
.list i{flex:0 0 1.5rem;font-style:normal;font-weight:700;text-align:right;color:var(--deep)}
.list a:hover{background:#fff}
.list [aria-current]{background:var(--kap);color:#fff;font-weight:700}
.list [aria-current] i{color:#fff}
.list span{color:var(--soft)}
.unit{flex:1;background:var(--paper)}
.side{display:none}
.crumbs{color:var(--soft)}
.crumbs a{display:inline-block;padding:10px 0;text-decoration:underline;text-underline-offset:3px}
.head h1{font-size:clamp(2rem,1.4rem + 2.6vw,3.25rem);color:var(--deep)}
.head h1 small{font-size:1.1rem;color:var(--soft)}
.head p{color:var(--soft)}
.pick{margin-top:12px;border:2px solid var(--kap);border-radius:8px}
.pick summary{display:flex;align-items:center;justify-content:space-between;min-height:48px;padding:6px 14px 2px;font-size:1.1rem;cursor:pointer;list-style:none}
.pick summary::-webkit-details-marker{display:none}
.pick summary::after{content:"";width:9px;height:9px;margin-top:-6px;border:solid currentColor;border-width:0 3px 3px 0;transform:rotate(45deg)}
.pick[open] summary::after{margin-top:4px;transform:rotate(225deg)}
.pick>div{padding:8px 10px 12px;background:#eef5fb;border-radius:0 0 7px 7px}
.tabs{display:flex;flex-wrap:wrap;gap:0 4px;margin-top:16px;border-bottom:3px solid var(--rule)}
.tabs a{display:flex;align-items:center;min-height:48px;margin-bottom:-3px;padding:6px 10px;border-bottom:5px solid transparent;color:var(--soft);font-weight:700}
.tabs a:hover{color:var(--ink);border-color:var(--rule)}
.tabs [aria-current]{color:var(--deep);border-color:var(--kap)}
@media(max-width:480px){.tabs{gap:0 2px}.tabs a{padding:6px 5px;font-size:.95rem}}
/* Açık katlanır telefon ve tablet: yan menü dar durur ve kaydırınca yerinde kalır. Yan tutulan normal telefon (alçak ekran) düğmeyi kullanır. */
@media(min-width:600px) and (max-width:999px) and (min-height:480px){
  .unit{display:grid;grid-template-columns:clamp(10.25rem,26vw,14rem) minmax(0,1fr)}
  .side{display:block;padding:12px 8px 24px;background:#eef5fb}
  .side h2{margin:14px 6px 6px;font-size:1rem}
  .side .list{position:sticky;top:8px}
  .side .list a,.side .list span{gap:6px;padding:5px 4px;font-size:.9rem;line-height:1.2}
  .side .list i{flex-basis:1.1rem}
  .side .grades{flex-wrap:wrap}.side .grades li{flex:1 0 2.6rem}
  .pick{display:none}
  .unit>.wrap{padding-inline:16px}
}
@media(min-width:1000px){
  .unit{display:grid;grid-template-columns:19rem minmax(0,1fr)}
  .side{display:block;padding:20px 16px 32px;background:#eef5fb}
  .pick{display:none}
  .unit>.wrap{max-width:1180px;margin:0;padding:14px 32px}
  .tabs a{padding:6px 18px}
}
@media(min-width:1700px){.unit>.wrap{max-width:1500px}}

/* Yazdırılabilir kartlar ve kâğıtlar */
.lead{max-width:46rem;margin:18px 0 4px}
.pdf{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:4px 18px 0;border-radius:8px;background:var(--kap);color:#fff;font:800 1.1rem/1.1 Grandstander,Andika,system-ui,sans-serif;white-space:nowrap}
.pack{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:0 12px;margin:16px 0;padding:14px 14px 10px;border:2px solid var(--rule);border-radius:12px;scroll-margin-top:12px}
.what h2{font-size:1.3rem;color:var(--ink)}
.what span,.strip span,.gallery span{color:var(--soft)}
.strip{grid-column:1/-1;display:flex;gap:12px;margin:12px -14px 0;padding:2px 14px 10px;overflow-x:auto;scroll-snap-type:x proximity;scroll-padding:0 14px;-webkit-overflow-scrolling:touch}
.strip li{flex:0 0 clamp(7.6rem,31vw,10rem);scroll-snap-align:start}
.strip a,.gallery a{display:block}
.strip img,.gallery img{width:100%;height:auto;border:1px solid var(--rule);border-radius:6px;background:#fff}
.strip strong{display:block;margin-top:6px;font-size:.95rem;line-height:1.2}
.strip span{display:block;font-size:.85rem;line-height:1.25}
.strip a:hover img,.gallery a:hover img{border-color:var(--kap);box-shadow:0 0 0 2px var(--kap)}
@media(min-width:760px){.strip{display:grid;grid-template-columns:repeat(auto-fill,minmax(8.5rem,1fr));gap:18px 16px;overflow:visible}}
/* Büyütülmüş sayfa: adresteki #ad ile açılır */
.big{display:none;margin:0}
.big:target{position:fixed;z-index:20;inset:0;display:flex;flex-direction:column;background:#14213d}
.big .shut{flex:1;min-height:0;display:grid;place-items:center;padding:10px;cursor:zoom-out}
.big img{width:auto;height:auto;max-width:100%;max-height:100%;min-height:0;border-radius:4px;background:#fff}
.big figcaption{display:grid;grid-template-columns:56px minmax(0,1fr) 56px auto;align-items:center;gap:6px;padding:6px 10px calc(8px + env(safe-area-inset-bottom));color:#fff;text-align:center}
.big small{display:block;font-weight:400}
.big .prev,.big .next,.big .x{display:grid;place-items:center;min-height:52px;border-radius:8px;background:#fff;color:#14213d;font-weight:700}
.big .prev,.big .next{font-size:2rem;line-height:1;padding-bottom:6px}
.big i{visibility:hidden}
.big .x{padding:0 16px}
.big :focus-visible{outline-color:#ffd166}
/* Dar dış ekran: ad üstte, düğmeler altında. Yan tutulan telefon: sayfa enine sığar, aşağı kaydırılır. */
@media(max-width:400px){.big figcaption{grid-template-columns:56px minmax(0,1fr) 56px}.big b{grid-column:1/-1;grid-row:1}.big .prev{grid-area:2/1}.big .x{grid-area:2/2}.big .next{grid-area:2/3}.big i{display:none}}
@media(max-height:520px) and (orientation:landscape){.big .shut{display:block;overflow:auto;text-align:center}.big img{display:inline-block;width:min(100%,760px);max-height:none}.big figcaption{padding-top:4px;padding-bottom:4px}.big .prev,.big .next,.big .x{min-height:44px}}
.gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(10rem,44%),1fr));gap:20px 16px}
.gallery em{display:inline-block;margin:8px 0 4px;padding:3px 10px 1px;border-radius:5px;background:var(--kap);color:#fff;font-style:normal;font-size:.9rem;font-weight:700}
.gallery strong{display:block;font:800 1.2rem/1.15 Grandstander,Andika,system-ui,sans-serif}
.gallery span{display:block;font-size:.95rem;line-height:1.3}
@media(min-width:760px){.gallery{grid-template-columns:repeat(auto-fill,minmax(13rem,1fr));gap:28px 24px}}
.sheetlink{display:inline-flex;align-items:center;min-height:48px;margin-top:8px;padding:6px 18px 4px;border-radius:10px;background:#12794a;color:#fff;font-weight:700}
.home .banner{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:14px 0 18px;padding:14px 16px 14px 20px;border-radius:12px;background:#fff;color:var(--soft);border:3px solid #12794a;overflow:hidden}
.banner strong{display:block;margin-bottom:4px;color:#12794a;font:800 clamp(1.3rem,1.1rem + 1vw,1.9rem)/1.12 Grandstander,Andika,system-ui,sans-serif}
.fan{display:flex;flex:none;padding-left:26px}.fan img{width:64px;height:auto;margin-left:-26px;border:1px solid var(--rule);border-radius:4px;background:#fff;rotate:-5deg}.fan img:nth-child(2){rotate:2deg}.fan img:nth-child(3){rotate:8deg}
.banner:hover,.doors a:hover{box-shadow:0 0 0 3px #12794a}
@media(max-width:519px){.fan img:nth-child(3){display:none}.fan img{width:58px}.home .banner{padding:12px 14px;gap:6px}.banner strong{font-size:1.25rem}}
@media(max-width:359px){.fan{display:none}.units .get{padding-left:calc(var(--gutter) + 8px);gap:6px}.units .get a{padding:4px 9px 2px}}
.doors{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,7.6rem),1fr));gap:12px;margin:18px 0 8px;max-width:46rem}
.doors a{display:flex;align-items:center;gap:12px;padding:10px;border:3px solid #12794a;border-radius:12px;background:#fff;color:var(--soft);font-size:.95rem;line-height:1.3}
.doors img{flex:none;width:86px;height:auto;border:1px solid var(--rule);border-radius:4px}
.doors strong{display:block;color:var(--ink);font:800 1.2rem/1.12 Grandstander,Andika,system-ui,sans-serif}
.doors b{display:block;width:max-content;max-width:100%;margin-top:8px;padding:6px 10px 4px;border-radius:7px;background:#12794a;color:#fff}
@media(max-width:519px){.doors a{flex-direction:column;align-items:stretch;gap:8px}.doors img{width:100%;aspect-ratio:3/2.1;object-fit:cover;object-position:top}.doors b{width:auto;text-align:center}}
/* Yan menünün yanında kalan dar yer (açık katlanır telefon) */
@media(min-width:600px) and (max-width:799px) and (min-height:480px){.unit .games{grid-template-columns:repeat(2,minmax(0,1fr));gap:28px 16px}.unit .games a{grid-template-columns:minmax(0,1fr)}.unit .tabs{gap:0}.unit .tabs a{padding:6px 6px;font-size:.95rem}.doors a{flex-direction:column;align-items:stretch;gap:8px}.doors img{width:100%;aspect-ratio:3/2.1;object-fit:cover;object-position:top}.doors b{width:auto;text-align:center}}
.prints section{scroll-margin-top:12px}
.prints section h2{margin:22px 0 10px;font-size:1.6rem;color:var(--deep)}
.prose{max-width:46rem;margin-top:16px}
.prose h2{margin:24px 0 6px;font-size:1.5rem;color:var(--deep)}
.prose ul{list-style:disc;padding-left:1.3rem}
.prose p,.prose li{margin-bottom:8px}

footer.wrap{padding-bottom:16px}
.home footer.wrap{padding-left:0}
footer a{display:inline-block;margin-right:20px;margin-top:14px;padding:14px 0;color:var(--soft);text-decoration:underline;text-underline-offset:3px}
footer .gear{display:inline-grid;place-items:center;width:48px;height:48px;margin:0 0 0 -11px;padding:0}

/* Akıllı tahta: uzaktan okunur, büyük dokunma alanı */
@media(min-width:1700px){html{font-size:125%}.wrap{max-width:1640px}}

@media(prefers-reduced-motion:no-preference){@view-transition{navigation:auto}}
@media(prefers-reduced-motion:reduce){*{transition:none!important}}
<?php
    echo MENU_CSS;
}
