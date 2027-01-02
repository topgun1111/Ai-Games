<?php
declare(strict_types=1);

/**
 * Türkiye sayfaları: sınıflar, üniteler, öğretmen sayfası. Kartlar ve çalışma kâğıtları: home/print.php
 *
 * turkiye/                    -> sınıflar (kaplı defterler)
 * turkiye/2-sinif/            -> 2. sınıfın üniteleri
 * turkiye/2-sinif/1-unite/    -> o ünitenin oyunları, kelimeleri, cümleleri
 *
 * Klasörleri derleme yazar (scripts/class-pages.mjs); içlerindeki dosyalar yalnız buradaki işlevleri çağırır.
 * Adreslerde ünite adı yoktur, çünkü müfredat değişince ad değişir. Adres düzeni DEĞİŞTİRİLMEZ: docs/ADDRESSES.md
 * Ünite adları kelime bankasından gelir (bank/); panelde değişen ad burada da değişir.
 * home/units/g2u1.webp : ünite resmi (scripts/art/unit_pictures.py). Yoksa yalnız numara görünür.
 */
require_once __DIR__ . '/catalogue.php';
require_once __DIR__ . '/print.php';

/** Bir sınıfın ya da ünitenin adresi, sitenin kökünden. */
function class_path(?int $grade = null, ?int $unit = null, string $sub = ''): string
{
    return 'turkiye/' . ($grade === null ? '' : "$grade-sinif/") . ($unit === null ? '' : "$unit-unite/") . ($sub === '' ? '' : "$sub/");
}

/** @return array{0:array<int,array<int,array{string,string}>>,1:array<int,array<int,list<array>>>,2:list<array>} sınıflar, [sınıf][ünite] oyunları, üniteye bağlanmamış oyunlar */
function class_tree(): array
{
    static $all = null;
    if ($all !== null) {
        return $all;
    }
    $grades = load_units();
    $tree = $loose = [];
    foreach (find_games() as $game) {
        foreach ($game['places'] as [$g, $u]) {
            $tree[$g][$u][] = $game;
            $grades[$g][$u] ??= ['', '']; // bankada olmayan ünitenin oyunu da kaybolmaz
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
    return $all = [$grades, $tree, $loose];
}

function cover(int $grade): int
{
    return ($grade - 1) % 5 + 1; // defter kabının rengi
}

function class_missing(): void
{
    http_response_code(404);
    page_start('Sayfa bulunamadı', 'Bu sayfa yok.', '404.php', 'tr', base(), false);
    echo '<p>Bu sınıf ya da ünite sitede yok. <a href="', e(base()), "turkiye/\">Sınıflar ve üniteler</a></p>\n";
    page_end('tr', base());
}

/** Ünite ve alt sayfaları için arama motoru verisi. */
function class_data(int $grade, ?int $unit, string $name, string $tag, string $about, string $path, string $sub = ''): string
{
    $url = site()['url'];
    if ($url === '') {
        return '';
    }
    $program = programme($grade);
    $crumbs = [['İngilizce Oyunları', class_path()], ["$grade. Sınıf", class_path($grade)]];
    if ($unit !== null) {
        $crumbs[] = ["$unit. Ünite" . ($name === '' ? '' : ": $name"), class_path($grade, $unit)];
    }
    if ($sub !== '') {
        $crumbs[] = [$sub, $path];
    }
    return json_ld(['@graph' => [
        ['@type' => 'BreadcrumbList', 'itemListElement' => array_map(static fn($i, $c) => ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $c[0], 'item' => "$url/$c[1]"], array_keys($crumbs), $crumbs)],
        ['@type' => ['CollectionPage', 'LearningResource'], 'name' => $tag, 'description' => $about, 'url' => "$url/$path", 'inLanguage' => 'tr', 'isAccessibleForFree' => true,
            'educationalLevel' => "$grade. Sınıf", 'teaches' => 'İngilizce' . ($name === '' ? '' : ": $name"), 'audience' => ['@type' => 'EducationalAudience', 'educationalRole' => 'teacher'],
            'publisher' => ['@type' => 'Organization', 'name' => site()['name'], 'url' => "$url/"]]
            + ($program === '' ? [] : ['educationalAlignment' => ['@type' => 'AlignmentObject', 'alignmentType' => 'teaches', 'educationalFramework' => $program, 'targetName' => "$grade. Sınıf" . ($unit === null ? '' : ", $unit. Ünite")]]),
    ]]);
}

function page_bottom(): void
{
    echo "<footer class=\"wrap\">\n";
    site_links('tr', base());
}

/** Türkiye sayfalarının yan menüsü: sınıflar, yazdırılabilirler, öğretmenler. $here: açık sayfanın sitenin kökünden adresi. */
function class_side(string $here, array $grades): void
{
    side_list('Sınıflar', array_map(static fn(int $g): array => [class_path($g), "$g. Sınıf"], array_keys($grades)), base(), $here);
    class_side_more($here);
}

/** Her Türkiye sayfasının yan menüsünün sonu: kartlar, çalışma kâğıtları ve öğretmen sayfası. */
function class_side_more(string $here = ''): void
{
    side_list('Öğretmenler', [...(print_units() ? [['turkiye/kartlar/', 'Kartlar ve çalışma kâğıtları']] : []), ['turkiye/ogretmenler/', 'Öğretmenler için']], base(), $here);
}

/** turkiye/ : sınıflar */
function grades_page(): void
{
    base('../');
    [$grades, $tree, $loose] = class_tree();
    site_headers();
    page_head('tr', '1-5. Sınıf İngilizce Oyunları: Müfredata Göre Ünite Ünite', 'İngilizce Oyunları',
        'Türkiye\'de, müfredattaki ünitelere göre hazırlanan ücretsiz İngilizce oyunları. Telefonda ve akıllı tahtada oynanır.', class_path(), two_doors());
    ?>
<body>
<?php site_menu('tr', base(), 'games'); ?>
<div class="unit open">
<aside class="side">
<?php class_side(class_path(), $grades); ?>
</aside>
<main class="wrap home">
<h1>İngilizce Oyunları</h1>
<p class="hello">Türkiye'de, İngilizce dersi müfredatındaki ünitelere göre hazırlandı. <a href="ogretmenler/">Öğretmenler için</a></p>
<?php print_banner(); ?>
<p>Oyunlar için sınıfını seç.</p>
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
<a class="c<?= cover($g) ?>" href="<?= $g ?>-sinif/" style="view-transition-name:kap<?= $g ?>">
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
<?php page_bottom(); ?>
<?php panel_link('tr', base()); ?>
</footer>
</main>
</div>
</body>
</html>
<?php
}

/** Sınıf numaraları; sınıf ve ünite sayfalarında aynı yerde durur. */
function grade_numbers(array $grades, int $grade): void
{
    echo "<nav aria-label=\"Sınıflar\"><ul class=\"grades\">\n";
    foreach (array_keys($grades) as $g) {
        echo '<li><a href="', e(base() . class_path($g)), '"', $g === $grade ? ' aria-current="true"' : '', " aria-label=\"$g. Sınıf\">$g</a></li>\n";
    }
    echo "</ul></nav>\n";
}

/** turkiye/4-sinif/ : sınıfın üniteleri */
function grade_page(int $grade): void
{
    base('../../');
    [$grades, $tree] = class_tree();
    if (!isset($grades[$grade])) {
        class_missing();
        return;
    }
    $program = programme($grade);
    $tag = "$grade. Sınıf İngilizce Oyunları: Ünite Ünite";
    $about = "$grade. sınıf İngilizce üniteleri için ücretsiz oyunlar, kelimeler ve cümleler." . ($program === '' ? '' : ' Müfredata göre, Türkiye\'de hazırlandı.') . ' Akıllı tahtada oynanır.';
    site_headers();
    page_head('tr', $tag, "$grade. Sınıf", $about, class_path($grade), class_data($grade, null, '', $tag, $about, class_path($grade)));
    ?>
<body class="c<?= cover($grade) ?>">
<?php site_menu('tr', base(), 'games'); ?>
<div class="band" style="view-transition-name:kap<?= $grade ?>"><div class="wrap">
<h1><?= $grade ?>. Sınıf <small>İngilizce oyunları</small></h1>
<?php if ($program !== ''): ?><p class="from">Müfredata göre, Türkiye'de hazırlandı</p><?php endif; ?>
<?php grade_numbers($grades, $grade); ?>
</div></div>
<div class="unit">
<aside class="side">
<?php class_side(class_path($grade), $grades); ?>
</aside>
<main class="inside"><div class="wrap">
<ol class="units" style="--rows:<?= (int) ceil(count($grades[$grade]) / 2) ?>">
<?php foreach ($grades[$grade] as $u => [$unitName, $unitTr]):
    $count = count($tree[$grade][$u] ?? []);
    $src = picture("home/units/g{$grade}u$u.webp");
    [$open, $close] = $count ? ["<a href=\"$u-unite/\">", '</a>'] : ['<div class="soon">', '</div>'];
?>
<li><?= $open ?>
<span class="no"><?= $u ?></span>
<?php if ($src !== ''): ?><img src="<?= e($src) ?>" alt="" width="192" height="192"><?php endif; ?>
<span class="words"><span class="name"><?= $unitName === '' ? "Ünite $u" : e($unitName) ?></span><?php if ($unitTr !== ''): ?><span class="tr"><?= e($unitTr) ?></span><?php endif; ?></span>
<span class="count"><?= $count ? "$count oyun" : 'Yakında' ?></span>
<?= $close ?>
<?php if ($kinds = print_kinds($grade, $u)): ?><div class="get"><?php foreach ($kinds as $kind => $text): ?><a href="<?= e("$u-unite/$kind/") ?>" aria-label="<?= e("$u. ünite: $text") ?>"><?= e($text) ?></a><?php endforeach; ?></div><?php endif; ?></li>
<?php endforeach; ?>
</ol>
<?php show_programme($grade); ?>
</div>
<?php page_bottom(); ?>
</footer>
</main>
</div>
</body>
</html>
<?php
}

/** Aynı sınıfın üniteleri: geniş ekranda solda durur, telefonda düğmeyle açılır. */
function unit_list(array $units, array $games, int $grade, int $unit): void
{
    echo "<ul class=\"list\">\n";
    foreach ($units as $u => [$name]) {
        $text = "<i>$u</i>" . ($name === '' ? "Ünite $u" : e($name));
        echo '<li>', $u === $unit || isset($games[$u]) ? '<a href="' . e(base() . class_path($grade, $u)) . '"' . ($u === $unit ? ' aria-current="true"' : '') . ">$text</a>" : "<span>$text</span>", "</li>\n";
    }
    echo "</ul>\n";
}

/** Ünite sayfası ile alt sayfalarının (kartlar, çalışma kâğıdı) ortak başı: menüler, ad, sekmeler. $here: '' ya da alt sayfa. */
function unit_top(int $grade, int $unit, string $h1, string $here = ''): void
{
    [$grades, $tree] = class_tree();
    $nameTr = $grades[$grade][$unit][1];
    $tabs = [['', '', 'Oyunlar']];
    if ($here !== '' || unit_items($grade, $unit)['word']) {
        $tabs[] = ['words', '#kelimeler', 'Kelimeler'];
    }
    foreach (print_kinds($grade, $unit) as $kind => $text) {
        $tabs[] = [$kind, "$kind/", $text];
    }
    ?>
<body class="c<?= cover($grade) ?>">
<?php site_menu('tr', base(), $here === '' ? 'games' : 'print'); ?>
<div class="unit">
<aside class="side">
<?php grade_numbers($grades, $grade); ?>
<h2><?= $grade ?>. Sınıf üniteleri</h2>
<nav aria-label="<?= $grade ?>. Sınıf üniteleri">
<?php unit_list($grades[$grade], $tree[$grade] ?? [], $grade, $unit); ?>
</nav>
<?php class_side_more(); ?>
</aside>
<main class="wrap">
<div class="head">
<nav class="crumbs" aria-label="Neredesin"><a href="<?= e(base() . class_path()) ?>">Sınıflar</a> › <a href="<?= e(base() . class_path($grade)) ?>"><?= $grade ?>. Sınıf</a></nav>
<h1><?= $h1 ?></h1>
<?php if ($nameTr !== ''): ?><p><?= e($nameTr) ?></p><?php endif; ?>
</div>
<details class="pick"><summary><?= $grade ?>. Sınıf üniteleri</summary><div>
<?php unit_list($grades[$grade], $tree[$grade] ?? [], $grade, $unit); ?>
</div></details>
<nav class="tabs" aria-label="Bu ünitede">
<?php foreach ($tabs as [$key, $path, $text]): ?>
<a href="<?= e($key === $here ? './' : ($here === '' ? $path : base() . class_path($grade, $unit) . $path)) ?>"<?= $key === $here ? ' aria-current="page"' : '' ?>><?= e($text) ?></a>
<?php endforeach; ?>
</nav>
<?php
}

function unit_bottom(int $grade): void
{
    show_programme($grade);
    page_bottom();
    echo "</footer>\n</main>\n</div>\n</body>\n</html>\n";
}

/** turkiye/4-sinif/4-unite/ : ünitenin oyunları ve kelimeleri */
function unit_page(int $grade, int $unit): void
{
    base('../../../');
    [$grades, $tree] = class_tree();
    if (!isset($grades[$grade][$unit])) {
        class_missing();
        return;
    }
    $name = $grades[$grade][$unit][0];
    $items = unit_items($grade, $unit);
    $title = "$grade. Sınıf, Ünite $unit" . ($name === '' ? '' : ": $name");
    // Arama sonuçlarındaki başlık: "4. Sınıf İngilizce 4. Ünite Free Time Kelimeleri ve Anlamları, Oyunlar" (öğretmenler böyle arıyor, docs/SEARCH.md)
    $tag = "$grade. Sınıf İngilizce $unit. Ünite " . ($name === '' ? '' : "$name ") . ($items['word'] ? 'Kelimeleri ve Anlamları, Oyunlar' : 'Oyunları');
    $about = ($items['word'] ? "$grade. sınıf İngilizce $unit. ünite" . ($name === '' ? '' : " $name") . ': ' . count($items['word']) . ' kelime ve anlamı, cümleler, akıllı tahtada ücretsiz oyunlar.'
        : "$title için ücretsiz oyunlar, kelimeler ve cümleler.") . (programme($grade) === '' ? '' : ' Müfredata göre, Türkiye\'de hazırlandı.') . ($items['word'] ? '' : ' Akıllı tahtada oynanır.');
    site_headers();
    page_head('tr', $tag, $title, $about, class_path($grade, $unit), class_data($grade, $unit, $name, $tag, $about, class_path($grade, $unit)));
    unit_top($grade, $unit, "<small>$grade. Sınıf İngilizce" . ($name === '' ? '' : ", $unit. Ünite") . '</small> ' . ($name === '' ? "Ünite $unit" : e($name)));
    print_doors($grade, $unit);
    $games = $tree[$grade][$unit] ?? [];
    if ($games) {
        show_games($games, $grade, $unit);
    } else {
        echo "<p class=\"empty\">Bu ünitenin oyunları yakında eklenecek.</p>\n";
    }
    show_scenes($grade, $unit);
    show_unit($grade, $unit, $items, $games);
    unit_bottom($grade);
}

/** Ünitenin oyunlarından resimler ve cümleleri. @return list<array<string,string>> */
function unit_scenes(int $grade, int $unit): array
{
    $data = json_decode((string) @file_get_contents(dirname(__DIR__) . '/pins/pins.json'), true);
    return array_values(array_filter(is_array($data['scenes'] ?? null) ? $data['scenes'] : [], static fn(array $s): bool => ($s['unit'] ?? '') === "$grade-$unit"));
}

function show_scenes(int $grade, int $unit): void
{
    $scenes = unit_scenes($grade, $unit);
    if ($scenes) {
        echo '<section class="study"><h2>Oyunlardan resimler</h2>', "\n<p>Resmi tahtada gösterin, cümleyi birlikte okuyun.</p>\n";
        scene_list($scenes, base());
        echo "</section>\n";
    }
}

/** Oyunların altındaki bölüm: kelimeler, örnek cümleler, sınıfta kullanım. Onaylı kelime yoksa çıkmaz. */
function show_unit(int $grade, int $unit, array $items, array $games): void
{
    if (!$items['word']) {
        return;
    }
    echo '<section class="study" id="kelimeler"><h2>', $grade, '. Sınıf ', $unit, ". Ünite kelimeleri ve anlamları</h2>\n<ul class=\"wordlist\">\n";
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
    $notes = json_decode((string) @file_get_contents(__DIR__ . '/search.json'), true)['class'] ?? [];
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
