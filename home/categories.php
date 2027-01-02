<?php
declare(strict_types=1);

/**
 * Dünya oyunlarının kategorileri: ana sayfadaki sıralar ve /vocabulary-games/ gibi kategori sayfaları.
 * Yazılar ve oyunların yeri home/search.json içindeki "categories" bölümündedir. Sayfaların klasörünü derleme yazar
 * (scripts/copy-php.mjs). Yayınlanan adres ("page.slug") değiştirilmez: docs/ADDRESSES.md
 *   "row"  : ana sayfadaki sıra; her dünya oyunu tek bir sırada durur
 *   "page" : kategori sayfası (isteğe bağlı); bir oyun birden çok sayfada olabilir
 */
require_once __DIR__ . '/catalogue.php';

/** @return list<array<string,mixed>> */
function categories(): array
{
    $data = json_decode((string) @file_get_contents(__DIR__ . '/search.json'), true);
    return is_array($data['categories'] ?? null) ? $data['categories'] : [];
}

/** Dünya oyunları: [klasör adı => oyun]. @return array<string,array<string,mixed>> */
function world_games(): array
{
    return array_column(array_filter(find_games(), static fn($g) => $g['world'] !== null), null, 'name');
}

/** Küçük oyun kartları. $texts: [oyun => kısa açıklama]; sitede olmayan oyun atlanır. */
function world_cards(array $texts, array $games, string $class = ''): void
{
    echo '<ul class="tiles', $class === '' ? '' : " $class", "\">\n";
    foreach ($texts as $name => $text) {
        if (!isset($games[$name])) {
            continue;
        }
        $src = preview($name, true);
        echo '<li><a href="', e(base() . 'games/' . rawurlencode($name)), '/"><span class="shot">',
            $src === '' ? '' : '<img src="' . e($src) . '" alt="" width="1280" height="720" loading="lazy">',
            '</span><strong>', e($games[$name]['title']), '</strong><span>', e((string) $text), "</span></a></li>\n";
    }
    echo "</ul>\n";
}

/** Dünya sayfalarının yan menüsü: beceriler, kâğıtlar (varsa), konular. $here: açık sayfanın sitenin kökünden adresi. */
function world_side(string $root, string $here): void
{
    $links = [['', 'All games']];
    foreach (categories() as $c) {
        if (isset($c['page'])) {
            $links[] = [$c['page']['slug'] . '/', $c['page']['name']];
        }
    }
    side_list('Games', $links, $root, $here);
    if (world_sheets()) {
        side_list('Worksheets', [['worksheets/', 'All worksheets'], ...array_map(static fn(string $slug): array => ["worksheets/$slug/", topic_name($slug)], str_starts_with($here, 'worksheets/') ? array_keys(world_sheets()) : [])], $root, $here);
    }
    if (!str_starts_with($here, 'worksheets/')) {
        side_list('Topics', array_map(static fn(array $t): array => ["topics/{$t['slug']}/", $t['name']], json_decode((string) @file_get_contents(__DIR__ . '/search.json'), true)['topics'] ?? []), $root, $here);
    }
}

function topic_name(string $slug): string
{
    return array_column(json_decode((string) @file_get_contents(__DIR__ . '/search.json'), true)['topics'] ?? [], 'name', 'slug')[$slug] ?? $slug;
}

/** Kategori sayfalarına giden düğmeler. */
function category_links(string $skip = ''): void
{
    echo "<ul class=\"kinds\">\n";
    foreach (categories() as $c) {
        if (isset($c['page']) && $c['page']['slug'] !== $skip) {
            echo '<li><a class="k-', e($c['id']), '" href="', e(base() . $c['page']['slug']), '/">', e($c['page']['name']), "</a></li>\n";
        }
    }
    echo "</ul>\n";
}

/** Haftanın oyunu: her hafta kendiliğinden sıradaki oyuna geçer. */
function game_of_the_week(array $games): void
{
    $names = array_keys($games);
    $name = $names[intdiv(time(), 7 * 86400) % count($names)];
    $src = preview($name, true);
    if ($src !== '') {
        echo '<a class="week" href="', e(base() . 'games/' . rawurlencode($name)), '/"><img src="', e($src), '" alt="', e($games[$name]['title']), '" width="1280" height="720">',
            "<span>Game of the week</span><b>Play</b></a>\n";
    }
}

function category_rows(array $games): void
{
    $left = $games;
    foreach (categories() as $c) {
        $row = array_intersect_key($c['row'], $games);
        $left = array_diff_key($left, $row);
        if (!$row) {
            continue;
        }
        echo '<section class="row"><div class="title"><h2 class="k-', e($c['id']), '">', e($c['name']), '</h2><p>', e($c['about']), '</p>';
        if (isset($c['page'])) {
            echo '<a href="', e(base() . $c['page']['slug']), '/">All ', e(lcfirst($c['page']['name'])), '</a>';
        }
        echo "</div>\n";
        world_cards($row, $games);
        echo "</section>\n";
    }
    if ($left) { // Sırası yazılmamış yeni oyun kaybolmasın.
        echo "<section class=\"row\"><div class=\"title\"><h2>More games</h2></div>\n";
        world_cards(array_map(static fn($g) => $g['world'], $left), $games);
        echo "</section>\n";
    }
}

/** Konu sayfalarına giden düğmeler. $slugs boşsa hepsi. */
function topic_links(array $slugs = []): void
{
    $topics = array_column(json_decode((string) @file_get_contents(__DIR__ . '/search.json'), true)['topics'] ?? [], 'name', 'slug');
    echo "<ul class=\"kinds small\">\n";
    foreach ($slugs ?: array_keys($topics) as $slug) {
        if (isset($topics[$slug])) {
            echo '<li><a href="', e(base() . "topics/$slug"), '/">', e($topics[$slug]), "</a></li>\n";
        }
    }
    echo "</ul>\n";
}

/** /vocabulary-games/ ve benzerleri */
function category_page(string $slug): void
{
    base('../');
    $found = array_values(array_filter(categories(), static fn($c) => ($c['page']['slug'] ?? '') === $slug));
    if (!$found) {
        require dirname(__DIR__) . '/404.php';
        return;
    }
    $c = $found[0];
    $p = $c['page'];
    $games = world_games();
    $shown = array_intersect_key($p['games'], $games);
    $url = site()['url'];
    site_headers();
    page_head('en', $p['title'] . ' | ' . site()['name'], $p['title'], $p['about'], "$slug/", $url === '' ? '' : json_ld(['@graph' => [
        ['@type' => 'BreadcrumbList', 'itemListElement' => [
            ['@type' => 'ListItem', 'position' => 1, 'name' => site()['name'], 'item' => "$url/"],
            ['@type' => 'ListItem', 'position' => 2, 'name' => $p['name'], 'item' => "$url/$slug/"]]],
        ['@type' => 'CollectionPage', 'name' => $p['title'], 'description' => $p['about'], 'url' => "$url/$slug/", 'inLanguage' => 'en', 'isAccessibleForFree' => true,
            'mainEntity' => ['@type' => 'ItemList', 'itemListElement' => array_map(static fn($i, $n) => ['@type' => 'ListItem', 'position' => $i + 1,
                'name' => $games[$n]['title'], 'url' => "$url/games/$n/"], array_keys(array_keys($shown)), array_keys($shown))]],
    ]]));
    echo "<body>\n";
    site_menu('en', base(), 'games');
    echo '<div class="kind k-', e($c['id']), '"><div class="wrap"><nav aria-label="You are here"><a href="../">All games</a> <span aria-hidden="true">/</span> ', e($p['name']), "</nav>\n",
        '<h1>', e($p['title']), '</h1><p>', e($p['intro']), "</p></div></div>\n<div class=\"unit open\">\n<aside class=\"side\">\n";
    world_side(base(), "$slug/");
    echo "</aside>\n<main class=\"wrap home world\">\n";
    world_cards($p['games'], $games, 'large');
    echo "<div class=\"help\">\n";
    foreach ($p['help'] as [$title, $text]) {
        echo '<section><h2>', e($title), '</h2><p>', e($text), "</p></section>\n";
    }
    echo "</div>\n<section class=\"row\"><h2>Games by topic</h2>\n";
    topic_links($p['topics']);
    echo "</section>\n<section class=\"row\"><h2>More English games</h2>\n";
    category_links($slug);
    echo "</section>\n<footer class=\"wrap\">\n";
    site_links('en', base());
    echo "</footer>\n</main>\n</div>\n</body>\n</html>\n";
}
