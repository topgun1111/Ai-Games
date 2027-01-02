<?php
declare(strict_types=1);

/**
 * Dünya için yazdırılabilir kâğıtlar. Türkiye'nin kartları ayrıdır: home/print.php
 *
 * worksheets/          -> bütün paketler, beceriye göre bölümlerde
 * worksheets/<konu>/   -> bir konunun kartları ve kâğıtları;  ?pdf=ad PDF'i verir
 *
 * Liste print/world.json, dosyalar print/world/<konu>/ içindedir. Konu adı topics/<konu>/ ile aynıdır; böylece oyun, konu ve
 * kâğıt birbirine bağlanır. Liste boşken bu sayfalar yazılmaz ve sitede hiçbir yerde görünmez (scripts/copy-php.mjs).
 *   { "body-parts": { "skill": "vocabulary", "level": 1, "text": "27 cards, 6 worksheets", "about": "...", "intro": "...", "tips": ["..."],
 *       "files": [ { "file": "body-parts-flashcards", "title": "Flashcards", "text": "3 pages", "pages": [ { "title": "Page 1", "text": "9 cards", "picture": "....webp" } ] } ] } }
 */
require_once __DIR__ . '/categories.php';
require_once __DIR__ . '/print.php';

function sheets_top(string $here): void
{
    echo "<body>\n";
    site_menu('en', base(), 'print');
    echo "<div class=\"unit open\">\n<aside class=\"side\">\n";
    world_side(base(), $here);
    echo "</aside>\n<main class=\"wrap home prints\">\n";
}

function sheets_bottom(): void
{
    echo "<footer class=\"wrap\">\n";
    site_links('en', base());
    echo "</footer>\n</main>\n</div>\n</body>\n</html>\n";
}

/** Paket kartları. $sets: [konu => paket] */
function sheets_gallery(array $sets): void
{
    echo "<ul class=\"gallery\">\n";
    foreach ($sets as $slug => $set) {
        echo '<li><a href="', e(base() . "worksheets/$slug/"), '"><img src="', e(media("print/world/$slug/" . print_small($set['files'][0]['pages'][0]['picture']), base())),
            '" alt="" width="360" height="509" loading="lazy"><em>Level ', (int) $set['level'], '</em><strong>', e(topic_name($slug)), '</strong><span>', e($set['text']), "</span></a></li>\n";
    }
    echo "</ul>\n";
}

function sheets_index(): void
{
    base('../');
    $title = 'Free English Worksheets and Flashcards';
    $about = 'Free printable English worksheets and picture flashcards for kids (PDF), by skill and topic, with answer keys and games for the same words.';
    site_headers();
    page_head('en', "$title for Kids (PDF)", $title, $about, 'worksheets/');
    sheets_top('worksheets/');
    echo '<h1>', e($title), "</h1>\n<p>Choose a topic, open the PDF and print. Every topic has online games with the same words.</p>\n";
    $rows = [];
    foreach (categories() as $c) {
        $row = array_filter(world_sheets(), static fn(array $s): bool => $s['skill'] === $c['id']);
        uasort($row, static fn(array $a, array $b): int => $a['level'] <=> $b['level']);
        if ($row) {
            $rows[] = [$c, $row];
        }
    }
    if (count($rows) > 1) {
        echo "<nav aria-label=\"Skills\"><ul class=\"kinds\">\n";
        foreach ($rows as [$c]) {
            echo '<li><a class="k-', e($c['id']), '" href="#', e($c['id']), '">', e($c['name']), "</a></li>\n";
        }
        echo "</ul></nav>\n";
    }
    foreach ($rows as [$c, $row]) {
        echo '<section class="row c2" id="', e($c['id']), '"><div class="title"><h2 class="k-', e($c['id']), '">', e($c['name']), '</h2><p>', e($c['about']), "</p></div>\n";
        sheets_gallery($row);
        echo "</section>\n";
    }
    sheets_bottom();
}

function sheets_page(string $slug): void
{
    base('../../');
    $set = world_sheets()[$slug] ?? null;
    if ($set === null) {
        require dirname(__DIR__) . '/404.php';
        return;
    }
    if (print_send("print/world/$slug/", 'playtown-english-', $set)) {
        return;
    }
    $name = topic_name($slug);
    $title = "$name: Worksheets and Flashcards";
    $url = site()['url'];
    site_headers();
    page_head('en', "$name Worksheets and Flashcards for Kids (Free PDF)", $title, $set['about'], "worksheets/$slug/", $url === '' ? '' : json_ld(['@graph' => [
        ['@type' => 'BreadcrumbList', 'itemListElement' => array_map(static fn($i, $c) => ['@type' => 'ListItem', 'position' => $i + 1, 'name' => $c[0], 'item' => "$url/$c[1]"], [0, 1, 2],
            [[site()['name'], ''], ['Worksheets', 'worksheets/'], [$name, "worksheets/$slug/"]])],
        ['@type' => 'LearningResource', 'name' => $title, 'description' => $set['about'], 'url' => "$url/worksheets/$slug/", 'inLanguage' => 'en', 'isAccessibleForFree' => true, 'teaches' => $name,
            'learningResourceType' => ['Worksheet', 'Flashcards'], 'audience' => ['@type' => 'EducationalAudience', 'educationalRole' => 'teacher'],
            'publisher' => ['@type' => 'Organization', 'name' => site()['name'], 'url' => "$url/"],
            'hasPart' => array_map(static fn($f) => ['@type' => 'DigitalDocument', 'name' => $f['title'], 'encodingFormat' => 'application/pdf', 'url' => "$url/worksheets/$slug/?pdf={$f['file']}"], $set['files'])],
    ]]));
    sheets_top("worksheets/$slug/");
    echo '<nav class="crumbs" aria-label="You are here"><a href="../">Worksheets</a> › Level ', (int) $set['level'], "</nav>\n<h1>", e($title), "</h1>\n<p>", e($set['intro']), "</p>\n<div class=\"c2 sheets\">\n";
    foreach ($set['files'] as $f) {
        print_pack("print/world/$slug/", $name, $f, false);
    }
    echo "</div>\n";
    $topic = array_column(json_decode((string) @file_get_contents(__DIR__ . '/search.json'), true)['topics'] ?? [], null, 'slug')[$slug] ?? null;
    $games = array_intersect_key(world_games(), $topic['games'] ?? []);
    if ($games) {
        $rows = array_merge(...array_column(categories(), 'row'));
        echo "<section class=\"row\"><h2>Play with the same words</h2>\n";
        world_cards(array_intersect_key($rows, $games), $games);
        echo '<p><a class="sheetlink blue" href="', e(base()), 'topics/', e($slug), "/\">Ideas for the lesson</a></p></section>\n";
    }
    if ($set['tips']) {
        echo "<div class=\"prose c2\"><h2>How to use them</h2>\n<ul>\n";
        foreach ($set['tips'] as $tip) {
            echo '<li>', e($tip), "</li>\n";
        }
        echo "</ul></div>\n";
    }
    $more = array_filter(array_diff_key(world_sheets(), [$slug => 1]), static fn(array $s): bool => $s['skill'] === $set['skill']);
    if ($more) {
        echo "<section class=\"row c2\"><h2>More worksheets</h2>\n";
        sheets_gallery(array_slice($more, 0, 4, true));
        echo "</section>\n";
    }
    sheets_bottom();
}
