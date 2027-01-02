<?php
declare(strict_types=1);

/**
 * Ana sayfa ile bilgi sayfalarının (about, privacy, credits, 404, sitemap) ortak kodu.
 * Sitenin adı, adresi ve iletişim e-postası site.json dosyasındadır; bkz. docs/PUBLISHING.md
 */

if (!function_exists('e')) {
    function e(string $s): string
    {
        return htmlspecialchars($s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}

/** @return array{name:string,url:string,email:string,media:string} url ve media sonunda / yoktur; ayarlanmadıysa boştur. */
function site(): array
{
    static $site = null;
    if ($site === null) {
        $file = dirname(__DIR__) . '/site.json';
        $data = is_file($file) ? json_decode((string) file_get_contents($file), true) : null;
        $text = static fn(string $k): string => is_string($data[$k] ?? null) ? trim($data[$k]) : '';
        $url = rtrim($text('url'), '/');
        $media = rtrim($text('media'), '/');
        $site = [
            'name' => $text('name') !== '' ? $text('name') : 'English Games',
            'url' => preg_match('~^https?://[A-Za-z0-9.-]+(:\d{1,5})?(/[A-Za-z0-9._/-]*)?$~D', $url) ? $url : '',
            'email' => filter_var($text('email'), FILTER_VALIDATE_EMAIL) ? $text('email') : '',
            'media' => preg_match('~^https://[a-z0-9.-]+(/[A-Za-z0-9._/-]*)?$~D', $media) ? $media : '',
        ];
    }
    return $site;
}

/**
 * Büyük dosyaların (print/ ve pins/) adresi. site.json > media boşsa dosya sitenin kendisindedir: $root . $path
 * Doluysa (R2 gibi ayrı bir depo) oradan gelir. Taşıma adımları: docs/PINTEREST.md
 */
function media(string $path, string $root = ''): string
{
    return (site()['media'] !== '' ? site()['media'] . '/' : $root) . $path;
}

/** Sınıfın dayandığı program, bankanın seed dosyasından. 1. sınıfta MEB'in İngilizce dersi yoktur; boş döner. */
function programme(int $grade): string
{
    $file = dirname(__DIR__) . "/bank/seed/grade-$grade.json";
    $d = $grade > 1 && is_file($file) ? json_decode((string) file_get_contents($file), true) : null;
    return is_string($d['program'] ?? null) ? $d['program'] : '';
}

/** Bu isteğin geldiği klasör, sonunda / ile. 404 sayfası her adreste açıldığı için göreli bağlantı kullanamaz. */
function site_folder(): string
{
    return rtrim(str_replace('\\', '/', dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/'))), '/') . '/';
}

/** Arama motorları ve sitenin simgesi için etiketler. $path: "about.php" gibi; ana sayfada boş. */
function site_tags(string $path, string $root = ''): void
{
    if (site()['url'] !== '') {
        echo '<link rel="canonical" href="', e(site()['url'] . '/' . $path), "\">\n";
    }
    echo '<link rel="icon" href="', e($root), "home/icons/icon-48.png\" sizes=\"48x48\">\n",
        '<link rel="apple-touch-icon" href="', e($root), "home/icons/icon-180.png\">\n",
        '<link rel="manifest" href="', e($root), "home/manifest.json\">\n<meta name=\"theme-color\" content=\"#dfebf6\">\n",
        '<script data-root="', e($root), '">', visit_js(), "</script>\n";
}

require_once __DIR__ . '/bots.php';
bot_watch(preg_replace('~((topics|turkiye|rss)/([a-z0-9-]+/){0,3}|[a-z]+-games/)$~', '', site_folder())); // yalnız botları yazar

/** Ziyaretçi sayacının kodu (home/visits.php); sayfanın içindedir, ayrı bir dosya indirilmez. */
function visit_js(): string
{
    static $code = null;
    return $code ??= (string) @file_get_contents(__DIR__ . '/visit.js');
}

function site_headers(): void
{
    header('Content-Type: text/html; charset=UTF-8');
    header('Cache-Control: no-cache');
    header('X-Content-Type-Options: nosniff');
    header('Referrer-Policy: no-referrer');
    $media = preg_replace('~^(https://[^/]+).*$~', ' $1', site()['media']);
    header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src 'self'$media; font-src 'self'; manifest-src 'self'; connect-src 'self'; script-src 'sha256-" . base64_encode(hash('sha256', visit_js(), true)) . "'; base-uri 'none'; form-action 'none'");
}

/** Bağlantı paylaşınca (WhatsApp vb.) görünen başlık ve resim. */
function share_tags(string $title, string $about, string $image): string
{
    $url = site()['url'];
    $tag = static fn(string $k, string $v): string => '<meta property="og:' . $k . '" content="' . e($v) . "\">\n";
    return $tag('type', 'website') . $tag('site_name', site()['name']) . $tag('title', $title) . $tag('description', $about)
        . ($url === '' ? '' : $tag('image', $url . '/' . $image) . $tag('image:width', '1200') . $tag('image:height', '630'))
        . '<meta name="twitter:card" content="summary_large_image">' . "\n";
}

/** Üst menü her sayfada aynıdır (oyunların içi dışında). Sırası ve adresleri değiştirilmez: docs/ADDRESSES.md */
const MENU_CSS = '.menu{background:#14213d;color:#fff;font-family:Andika,system-ui,sans-serif}
.menu>div{display:grid;grid-template-columns:minmax(max-content,1fr) auto minmax(0,1fr);align-items:center;gap:8px 12px;max-width:1240px;min-height:60px;margin:0 auto;padding:6px 16px}
.menu a{color:#fff;text-decoration:none}
.menu .brand{display:flex;align-items:center;justify-content:center;text-align:center;min-height:48px;padding-top:4px;font:800 1.3rem/1.1 Grandstander,Andika,system-ui,sans-serif}
.menu ul{list-style:none;margin:0;padding:0}
.menu li{margin:0}
.menu .wide{display:none}
.menu li a{display:flex;align-items:center;min-height:48px;padding:4px 14px;border-radius:8px;font-weight:700}
.menu li a:hover{text-decoration:underline;text-underline-offset:4px}
.menu a[aria-current]{background:#fff;color:#14213d}
.menu :focus-visible{outline:4px solid #ffd166;outline-offset:2px}
.menu details{justify-self:start}
.menu summary{display:flex;align-items:center;min-height:44px;padding:4px 16px;border:2px solid #fff;border-radius:8px;font-weight:700;cursor:pointer;list-style:none}
.menu summary::-webkit-details-marker{display:none}
.menu details ul{position:absolute;z-index:9;left:0;right:0;margin-top:8px;padding:8px 12px 14px;background:#14213d;box-shadow:0 10px 18px rgba(20,33,61,.35)}
@media(max-width:339px){.menu>div{gap:8px;padding-inline:10px}.menu .brand{font-size:1.1rem}.menu summary{padding-inline:12px}}
@media(min-width:900px){.menu>div{display:flex;gap:8px 20px}.menu .wide{display:block;flex:1}.menu .wide ul{display:flex;gap:6px}.menu .wide li:last-child{margin-left:auto}.menu details{display:none}}
/* Açık katlanır telefon: bağlantılar düğmede saklanmaz, adın altında ikinci satırda durur. */
@media(min-width:600px) and (max-width:899px) and (min-height:480px){.menu>div{display:flex;flex-wrap:wrap;gap:0;padding-block:4px 6px}.menu .brand{flex:1 0 100%}.menu .wide{display:block;flex:1}.menu .wide ul{display:flex;margin-inline:-9px}.menu .wide li a{padding:4px 9px;font-size:.95rem;white-space:nowrap}.menu .wide li:last-child{margin-left:auto}.menu details{display:none}}
@media(min-width:1700px){.menu>div{max-width:none;padding:6px 32px}}
';

/** Oyunların içinden sahneler (pins/pins.json > scenes): konu ve ünite sayfalarında. Bkz. docs/PINTEREST.md */
const SCENE_CSS = '.scenes{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr));gap:18px;margin:12px 0 26px;padding:0;list-style:none}.scenes li{margin:0}
.scenes figure{margin:0;scroll-margin-top:12px}.scenes img{display:block;width:100%;height:auto;border-radius:10px}
.scenes figcaption{margin-top:6px;font-weight:700;font-size:1.1rem}
.scenes figure:target img{outline:4px solid #1d5fbf}
';

/** @param list<array<string,string>> $scenes */
function scene_list(array $scenes, string $root): void
{
    $group = null;
    foreach ($scenes as $s) {
        if ($s['group'] !== $group) {
            echo $group === null ? '' : "</ul>\n", '<h3>', e($group = $s['group']), "</h3>\n<ul class=\"scenes\">\n";
        }
        echo '<li><figure id="', e($s['name']), '"><img src="', e(media("pins/{$s['file']}", $root)), '" alt="', e($s['alt']), '" width="1200" height="675" loading="lazy"><figcaption lang="en">', e($s['say']), "</figcaption></figure></li>\n";
    }
    echo $scenes ? "</ul>\n" : '';
}

/** Yan menü: oyunların içi dışında her sayfada solda durur (öğretmen, 2.1.2027). Telefonda gizlidir; orada üstteki düğme ve ünite listesi vardır. */
const SIDE_CSS = '.grades{display:flex;gap:6px;list-style:none}
.grades li{flex:1;max-width:64px}
.grades a,.grades b{display:grid;place-items:center;min-height:48px;padding-top:4px;border-radius:8px;background:#fff;color:var(--ink,#14213d);font:800 1.25rem/1 Grandstander,Andika,system-ui,sans-serif}
.grades a:hover{text-decoration:underline;text-underline-offset:3px}
.grades [aria-current]{background:var(--kap,#1d5fbf);color:#fff}
.band .grades{margin-top:14px}.band .grades [aria-current]{background:var(--ink,#14213d)}
.side h2{color:var(--deep,#1a55ab);font-family:Grandstander,Andika,system-ui,sans-serif;font-weight:800;line-height:1.12;margin:20px 8px 8px;font-size:1.15rem}
.list a,.list b,.list span{display:flex;gap:10px;align-items:center;min-height:46px;padding:6px 10px;border-radius:8px;font-weight:400;overflow-wrap:anywhere}
.list i{flex:0 0 1.5rem;font-style:normal;font-weight:700;text-align:right;color:var(--deep,#1a55ab)}
.list a:hover{background:#fff}
.list [aria-current]{background:var(--kap,#1d5fbf);color:#fff;font-weight:700}
.list [aria-current] i{color:#fff}
.list span{color:var(--soft,#4c5b76)}
.unit{flex:1;background:var(--paper,#fff)}
.side{display:none}
.side ul{list-style:none;margin:0;padding:0}.side li{margin:0}.side a{color:inherit;text-decoration:none}.side a:hover{text-decoration:underline;text-underline-offset:3px}';
const SIDE_WIDE_CSS = '/* Açık katlanır telefon ve tablet: yan menü dar durur ve kaydırınca yerinde kalır. Yan tutulan normal telefon (alçak ekran) düğmeyi kullanır. */
@media(min-width:540px) and (max-width:999px) and (min-height:480px){
  .unit{display:grid;grid-template-columns:clamp(10.25rem,26vw,14rem) minmax(0,1fr)}
  .side{display:block;padding:12px 8px 24px;background:#eef5fb}
  .side h2{margin:14px 6px 6px;font-size:1rem}
  .side .list{position:sticky;top:8px}
  .side .list a,.side .list span{gap:6px;padding:5px 4px;font-size:.9rem;line-height:1.2}
  .side .list i{flex-basis:1.1rem}
  .side .grades{flex-wrap:wrap}.side .grades li{flex:1 0 2.6rem}
  .unit>.wrap{padding-inline:16px}
}
@media(min-width:1000px){
  .unit{display:grid;grid-template-columns:19rem minmax(0,1fr)}
  .side{display:block;padding:20px 16px 32px;background:#eef5fb}
  .unit>.wrap{max-width:1180px;margin:0;padding:14px 32px}
}';

/** Dünya için yazdırılabilir kâğıtlar: print/world.json, [konu => paket]. Boşsa menüde, ana sayfada ve site haritasında hiçbir iz yoktur. @return array<string,array<string,mixed>> */
function world_sheets(): array
{
    static $all = null;
    $all ??= json_decode((string) @file_get_contents(dirname(__DIR__) . '/print/world.json'), true);
    return is_array($all) ? $all : [];
}

/** Yan menünün bir bölümü. $links: [[sitenin kökünden adres, ad, numara]], $here: açık sayfanın adresi. */
function side_list(string $title, array $links, string $root, ?string $here): void
{
    echo $title === '' ? '' : '<h2>' . e($title) . "</h2>\n", '<nav aria-label="', e($title), "\"><ul class=\"list\">\n";
    foreach ($links as [$path, $text]) {
        echo '<li><a href="', e($root . $path === '' ? './' : $root . $path), '"', $path === $here ? ' aria-current="page"' : '', '>', e($text), "</a></li>\n";
    }
    echo "</ul></nav>\n";
}

/** $here: açık olan bölüm (games, topics, print, teachers) ya da boş. */
function site_menu(string $lang, string $root, string $here = ''): void
{
    $tr = $lang === 'tr';
    $items = $tr
        ? [['games', 'turkiye/', 'Oyunlar', ''], ['print', 'turkiye/kartlar/', 'Kartlar ve Çalışma Kâğıtları', ''], ['teachers', 'turkiye/ogretmenler/', 'Öğretmenler İçin', ''], ['', '', 'English', 'en']]
        : [['games', '', 'Games', ''], ['topics', 'topics/', 'Topics', ''], ...(world_sheets() ? [['print', 'worksheets/', 'Worksheets', '']] : []), ['', 'turkiye/', 'Türkiye', 'tr']];
    $list = '';
    foreach ($items as [$key, $path, $text, $other]) {
        $list .= '<li><a href="' . e($root . $path === '' ? './' : $root . $path) . '"' . ($key !== '' && $key === $here ? ' aria-current="page"' : '')
            . ($other === '' ? '' : " lang=\"$other\" hreflang=\"$other\"") . '>' . e($text) . "</a></li>\n";
    }
    // Telefonda düğme en solda, ad ortada durur (öğretmen, 2.1.2027). Geniş ekranda düğme yoktur, ad soldadır.
    echo '<header class="menu"><div><details><summary>', $tr ? 'Menü' : 'Menu', "</summary><nav><ul>\n$list</ul></nav></details>\n",
        '<a class="brand" href="', e($root === '' ? './' : $root), '">', e(site()['name']), "</a>\n",
        '<nav class="wide" aria-label="', $tr ? 'Ana menü' : 'Main menu', "\"><ul>\n$list</ul></nav></div></header>\n";
}

/** Yazıdan oluşan bir sayfanın başı. Sonunda page_end() çağrılır. */
function page_start(string $title, string $about, string $path, string $lang = 'en', string $root = '', bool $index = true, string $more = '', string $side = ''): void
{
    site_headers();
    $name = site()['name'];
    ?>
<!doctype html>
<html lang="<?= e($lang) ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="only light">
<title><?= e("$title – $name") ?></title>
<meta name="description" content="<?= e($about) ?>">
<?= $index ? '' : "<meta name=\"robots\" content=\"noindex\">\n" ?>
<?php if ($index) {
    site_tags($path, $root);
} ?>
<?= $more ?>
<style>
@font-face{font-family:Grandstander;src:url(<?= e($root) ?>home/fonts/grandstander-latin-ext-800-normal.woff2) format("woff2");font-weight:800;font-display:swap;unicode-range:U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20C0}
@font-face{font-family:Grandstander;src:url(<?= e($root) ?>home/fonts/grandstander-latin-800-normal.woff2) format("woff2");font-weight:800;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F}
@font-face{font-family:Andika;src:url(<?= e($root) ?>bank/fonts/andika-latin-ext-400-normal.woff2) format("woff2");font-weight:400;font-display:swap;unicode-range:U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20C0}
@font-face{font-family:Andika;src:url(<?= e($root) ?>bank/fonts/andika-latin-400-normal.woff2) format("woff2");font-weight:400;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F}
@font-face{font-family:Andika;src:url(<?= e($root) ?>bank/fonts/andika-latin-700-normal.woff2) format("woff2");font-weight:700;font-display:swap;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+2000-206F}
*{box-sizing:border-box}
body{margin:0;background:#dfebf6;color:#14213d;font:400 1.0625rem/1.55 Andika,system-ui,sans-serif}
main{max-width:46rem;margin:0 auto;padding:24px 16px 48px}
h1,h2{font-family:Grandstander,Andika,system-ui,sans-serif;font-weight:800;line-height:1.15}
h1{margin:14px 0 8px;font-size:clamp(1.9rem,1.4rem + 2.4vw,3rem)}
h2{margin:28px 0 6px;font-size:1.4rem}
p{margin:0 0 12px}
ul{margin:0 0 12px;padding-left:1.3rem}
li{margin:4px 0;overflow-wrap:anywhere}
a{color:#1a55ab;text-underline-offset:3px}
.back{display:inline-flex;align-items:center;min-height:48px;padding:6px 18px;border-radius:6px;background:#fff;color:inherit;font-weight:700;text-decoration:none}
:focus-visible{outline:4px solid #14213d;outline-offset:3px}
footer{margin-top:32px;padding-top:12px;border-top:2px solid #c4d9ec}
footer a{display:inline-block;margin-right:18px;padding:10px 0;color:#4c5b76}
@media(min-width:1700px){html{font-size:125%}}
<?= MENU_CSS ?>
<?= $side === '' ? '' : SIDE_CSS . "\n" . SIDE_WIDE_CSS . "\n.unit{background:none}.unit>main{width:100%;padding-inline:20px}.side h2{font-size:1.15rem}" ?>
</style>
</head>
<body>
<?php site_menu($lang, $root, str_starts_with($path, 'topics/') ? 'topics' : ($path === 'turkiye/ogretmenler/' ? 'teachers' : '')); ?>
<?= $side === '' ? '' : "<div class=\"unit\">\n<aside class=\"side\">\n$side</aside>\n" ?>
<main>
<h1><?= e($title) ?></h1>
<?php
}

function page_end(string $lang = 'en', string $root = '', bool $side = false): void
{
    echo "<footer>\n";
    site_links($lang, $root);
    echo "</footer>\n</main>\n", $side ? "</div>\n" : '', "</body>\n</html>\n";
}

/** $topics: konu listesine bağlantı; ana sayfada yukarıda durduğu için altta yazılmaz. */
function site_links(string $lang = 'en', string $root = '', bool $topics = true): void
{
    $tr = $lang === 'tr';
    if ($tr) {
        echo '<a href="', e($root), "turkiye/ogretmenler/\">Öğretmenler için</a>\n";
    }
    if ($topics && !$tr && is_file(dirname(__DIR__) . '/topics/index.php')) { // derleme yazar; bkz. home/topics.php
        echo '<a href="', e($root), "topics/\">Games by topic</a>\n";
    }
    foreach ([['about.php', 'About'], ['privacy.php' . ($tr ? '?lang=tr' : ''), $tr ? 'Gizlilik' : 'Privacy'], ['credits.php', 'Credits']] as [$href, $text]) {
        if (!$tr || $text === 'Gizlilik') {
            echo '<a href="', e($root . $href), '">', $text, "</a>\n";
        }
    }
    // Telif satırı (LICENSE.md). Site sahibinin kendi adı yazılmaz; site adı site.json'dan gelir.
    echo '<p class="rights">© 2026–', max(2027, (int)date('Y')), ' ', e(site()['name']), '. ', $tr ? 'Tüm hakları saklıdır.' : 'All rights reserved.', "</p>\n";
}

/** Yönetim paneline giriş: yalnız simge görünür, adı ekran okuyucular içindir. Panel yoksa hiçbir şey yazmaz. */
function panel_link(string $lang = 'en', string $root = ''): void
{
    if (is_file(dirname(__DIR__) . '/dashboard/index.php')) {
        $name = $lang === 'tr' ? 'Yönetim paneli' : 'Teacher panel';
        echo '<a class="gear" href="', e($root), 'dashboard/" rel="nofollow" aria-label="', $name, '" title="', $name, '">',
            '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">',
            '<circle cx="12" cy="12" r="5.5" stroke-width="3.5"/><circle cx="12" cy="12" r="9" stroke-width="4" pathLength="16" stroke-dasharray="1 1" stroke-dashoffset=".5"/></svg></a>', "\n";
    }
}

/** İletişim satırı; e-posta ayarlanmadıysa hiçbir şey yazmaz. */
function contact(string $before): void
{
    if (site()['email'] !== '') {
        // email_off: Cloudflare adresi gizleyip yerine "[email protected]" yazmasın; sayfa kuralları onun kodunu çalıştırmaz.
        echo '<p>', e($before), ' <!--email_off--><a href="mailto:', e(site()['email']), '">', e(site()['email']), "</a><!--/email_off--></p>\n";
    }
}
