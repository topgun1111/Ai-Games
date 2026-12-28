<?php
declare(strict_types=1);

/**
 * Konu sayfaları: topics/ (liste) ve topics/<konu>/ (bir konu). Yazılar home/search.json içindedir.
 * topics/ klasörünü derleme yazar (scripts/copy-php.mjs); içindeki dosyalar yalnız bu dosyadaki işlevleri çağırır.
 * Yeni konu: search.json içine bir kayıt. Site haritasına ve listeye kendiliğinden girer. Bkz. docs/SEARCH.md
 */
require_once __DIR__ . '/site.php';

const TOPIC_STYLE = '<style>
.card{display:grid;gap:4px 18px;margin:18px 0 26px}
.card img{display:block;width:100%;height:auto;border-radius:10px}
.card h3{margin:8px 0 0;font:800 1.35rem/1.15 Grandstander,Andika,system-ui,sans-serif}
.card p{margin:0}
.go{display:inline-flex;align-items:center;justify-self:start;min-height:48px;margin-top:6px;padding:4px 20px 0;border-radius:8px;background:#1d5fbf;color:#fff;font:800 1.15rem/1.1 Grandstander,Andika,system-ui,sans-serif;text-decoration:none}
@media(min-width:640px){.card{grid-template-columns:17rem 1fr;align-content:start}.card img{grid-row:1/5}.card h3{margin-top:0}}
</style>';

/** @return list<array<string,mixed>> */
function topics(): array
{
    $data = json_decode((string) @file_get_contents(__DIR__ . '/search.json'), true);
    return is_array($data['topics'] ?? null) ? $data['topics'] : [];
}

function topic_list(array $items): void
{
    echo "<ul>\n";
    foreach ($items as $text) {
        echo '<li>', e((string) $text), "</li>\n";
    }
    echo "</ul>\n";
}

function topic_share(string $title, string $about, string $image): string
{
    $url = site()['url'];
    $tag = static fn(string $k, string $v): string => '<meta property="og:' . $k . '" content="' . e($v) . "\">\n";
    return $tag('type', 'website') . $tag('site_name', site()['name']) . $tag('title', $title) . $tag('description', $about)
        . ($url === '' ? '' : $tag('image', $url . '/' . $image) . $tag('image:width', '1200') . $tag('image:height', '630'))
        . '<meta name="twitter:card" content="summary_large_image">' . "\n";
}

function topic_index(): void
{
    $root = '../';
    $title = 'English Games by Topic';
    $about = 'Free ESL games for kids by topic: telling the time, numbers, directions, prepositions, food, body parts, sounds and more.';
    page_start($title, $about, 'topics/', 'en', $root, true, topic_share($title, $about, 'home/share.jpg'));
    echo "<p>Choose what you want to practise. Every page has the games, example sentences and ideas for the lesson.</p>\n<ul>\n";
    foreach (topics() as $t) {
        echo '<li><a href="', e(rawurlencode($t['slug'])), '/">', e($t['name']), "</a></li>\n";
    }
    echo "</ul>\n";
    page_end('en', $root);
}

function topic_page(string $slug): void
{
    $root = '../../';
    $all = topics();
    $found = array_values(array_filter($all, static fn($t) => $t['slug'] === $slug));
    if (!$found) {
        http_response_code(404);
        page_start('Page not found', 'This page does not exist.', '404.php', 'en', $root, false);
        page_end('en', $root);
        return;
    }
    $t = $found[0];
    // Siteden kaldırılan bir oyun konu sayfasında da görünmez.
    $games = [];
    foreach ($t['games'] as $name => $text) {
        $meta = json_decode((string) @file_get_contents(dirname(__DIR__) . "/games/$name/game.json"), true);
        if (is_array($meta) && is_array($meta['world'] ?? null)) {
            $games[$name] = [(string) $meta['title'], $text];
        }
    }
    $first = array_key_first($games);
    $url = site()['url'];
    $crumb = static fn(int $n, string $name, string $path): array => ['@type' => 'ListItem', 'position' => $n, 'name' => $name, 'item' => "$url/$path"];
    $data = $url === '' ? '' : '<script type="application/ld+json">' . json_encode(['@context' => 'https://schema.org', '@graph' => [
        ['@type' => 'BreadcrumbList', 'itemListElement' => [$crumb(1, site()['name'], ''), $crumb(2, 'Games by topic', 'topics/'), $crumb(3, $t['name'], "topics/$slug/")]],
        ['@type' => 'LearningResource', 'name' => $t['title'], 'description' => $t['about'], 'url' => "$url/topics/$slug/", 'inLanguage' => 'en', 'isAccessibleForFree' => true,
            'teaches' => $t['name'], 'learningResourceType' => 'Lesson ideas and games', 'audience' => ['@type' => 'EducationalAudience', 'educationalRole' => 'teacher'],
            'hasPart' => array_map(static fn($g, $n) => ['@type' => 'VideoGame', 'name' => $g[0], 'url' => "$url/games/$n/"], $games, array_keys($games))],
    ]], JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) . "</script>\n";
    page_start($t['title'], $t['about'], "topics/$slug/", 'en', $root, true,
        topic_share($t['title'], $t['about'], $first === null ? 'home/share.jpg' : "games/$first/share.jpg") . $data . TOPIC_STYLE);
    foreach ($t['intro'] as $p) {
        echo '<p>', e($p), "</p>\n";
    }
    echo '<h2>', count($games) === 1 ? 'The game' : 'The games', "</h2>\n";
    foreach ($games as $name => [$title, $text]) {
        $href = e($root . 'games/' . rawurlencode($name) . '/');
        echo '<div class="card"><img src="', $href, 'share.jpg" alt="', e("$title, a game for learning English"), '" width="1200" height="630"', $name === $first ? '' : ' loading="lazy"', '>',
            '<h3>', e($title), '</h3><p>', e($text), '</p><a class="go" href="', $href, '" aria-label="', e("Play $title"), "\">Play</a></div>\n";
    }
    if ($t['levels']) {
        echo '<h2>Levels in ', e($games[$first][0] ?? ''), "</h2>\n";
        topic_list($t['levels']);
    }
    echo "<h2>Example sentences</h2>\n";
    topic_list($t['say']);
    echo "<h2>Ideas for the lesson</h2>\n";
    topic_list($t['tips']);
    echo "<h2>More topics</h2>\n<ul>\n";
    $at = array_search($t, $all, true);
    for ($i = 1; $i <= min(4, count($all) - 1); $i++) {
        $n = $all[($at + $i) % count($all)];
        echo '<li><a href="../', e(rawurlencode($n['slug'])), '/">', e($n['name']), "</a></li>\n";
    }
    echo "<li><a href=\"../\">All topics</a></li>\n</ul>\n";
    page_end('en', $root);
}
