<?php
declare(strict_types=1);

/**
 * Ana sayfa: bütün dünyadaki oyuncular için oyunlar, beceriye göre sıralarda (home/categories.php). İngilizcedir; sınıf ve ünite yoktur.
 * Türkiye sayfaları (sınıflar, üniteler, kartlar) turkiye/ klasöründedir: home/turkiye.php. Adres düzeni: docs/ADDRESSES.md
 *
 * games/<oyun-adi>/          : her oyunun kendi klasörü (index.html veya index.php)
 * games/<oyun-adi>/game.json : başlık, açıklama ve oyunun ait olduğu üniteler. Örnek:
 *   { "title": "Oyun adı", "units": [ { "grade": 2, "unit": 1 }, { "grade": 3, "unit": 4 } ] }
 *   "world": { "description": "..." } -> oyun bu sayfada da görünür (games/<oyun-adi>/). O kipte
 *   Türkçe göstermemeli, ünite sormamalıdır; bkz. engine/world.ts. Olmayan oyun yalnız ünitelerde görünür.
 *   "picker": true -> oyunda ünite seçilebilir; ünite sayfasındaki bağlantı o üniteyi hazır açar.
 * games/<oyun-adi>/preview.webp (ya da .png, .jpg) : 1280x720 önizleme. Yoksa ünitenin resmi görünür.
 * games/<oyun-adi>/preview-world.webp : asıl önizlemede Türkçe görünüyorsa bu sayfa için İngilizcesi.
 *
 * Veritabanı, oturum ve çerez kullanmaz. Ziyaretler adsız sayılır: home/visits.php
 */
require_once __DIR__ . '/home/categories.php';

// Türkiye sayfalarının 1 Ocak 2027'den önceki adresleri (index.php?sinif=4&unite=4). Basılı karekodlarda ve
// paylaşılmış bağlantılarda durur: bu yönlendirme hiç kaldırılmaz.
if (array_intersect_key($_GET, ['siniflar' => 1, 'sinif' => 1, 'unite' => 1])) {
    $n = static fn(string $k): string => is_string($_GET[$k] ?? null) && preg_match('/^[1-9]\d?$/D', $_GET[$k]) ? $_GET[$k] : '';
    $to = match (true) {
        isset($_GET['unite']) => $n('sinif') !== '' && $n('unite') !== '' ? "turkiye/{$n('sinif')}-sinif/{$n('unite')}-unite/" : '',
        isset($_GET['sinif']) => $n('sinif') !== '' ? "turkiye/{$n('sinif')}-sinif/" : '',
        default => 'turkiye/',
    };
    if ($to !== '' && is_file(__DIR__ . "/{$to}index.php")) {
        header('Location: ' . site_folder() . $to, true, 301);
        exit;
    }
    require __DIR__ . '/404.php';
    exit;
}

$games = world_games();
$open = array_values($games);
$title = site()['name'];
$about = 'Free games for learning English: words, listening, sentences and telling the time. Play in the browser, alone or in teams. No sign-up.';
$url = site()['url'];
// Sitenin bizim olduğunu Pinterest'e gösterir; silinirse onay düşer (docs/SEARCH.md).
$pinterest = '<meta name="p:domain_verify" content="ff29c87e2ea2843e3c17c4afbeca4422">' . "\n";
site_headers();
page_head('en', "$title: free ESL games for kids", $title, $about, '', $pinterest . two_doors() . ($url === '' ? '' : json_ld(['@type' => 'WebSite', 'name' => $title, 'url' => "$url/",
    'description' => $about, 'inLanguage' => 'en', 'isAccessibleForFree' => true, 'hasPart' => array_map(static fn($g) => ['@type' => ['VideoGame', 'LearningResource'],
        'name' => $g['title'], 'description' => $g['world'], 'url' => "$url/games/" . rawurlencode($g['name']) . '/'], $open)])));
?>
<body>
<?php site_menu('en', '', 'games'); ?>
<div class="unit open">
<aside class="side">
<?php world_side('', ''); ?>
</aside>
<main class="wrap home world">
<div class="front">
<div>
<h1><?= e($title) ?> <small>Free English games for kids</small></h1>
<p>Pick a game and play. No sign-up.</p>
<p class="hello" lang="tr">Bu site Türkiye'de hazırlandı. Öğretmenseniz <a href="turkiye/ogretmenler/">buradan başlayın</a></p>
<?php if (world_sheets()): ?><p><a class="sheetlink" href="worksheets/">Free worksheets and flashcards (PDF)</a></p>
<?php endif; ?>
</div>
<?php
if ($games) {
    game_of_the_week($games);
    echo "</div>\n<nav aria-label=\"Kinds of games\">\n";
    category_links();
    echo "</nav>\n";
    category_rows($games);
    echo "<section class=\"row\"><h2>Games by topic</h2>\n";
    topic_links();
    echo "</section>\n";
} else {
    echo "</div>\n<p class=\"empty\">Games are coming soon.</p>\n";
}
?>
<footer class="wrap">
<?php site_links('en', '', false); ?>
<?php panel_link(); ?>
</footer>
</main>
</div>
</body>
</html>
