<?php
declare(strict_types=1);

/**
 * Konu sayfaları: topics/ (liste) ve topics/<konu>/ (bir konu). Yazılar home/search.json içindedir.
 * topics/ klasörünü derleme yazar (scripts/copy-php.mjs); içindeki dosyalar yalnız bu dosyadaki işlevleri çağırır.
 * Oyundan sahneler (resim ve cümlesi) pins/pins.json > scenes içinden gelir: Google Görseller bunları bulur. Bkz. docs/PINTEREST.md
 * Yeni konu: search.json içine bir kayıt. Site haritasına ve listeye kendiliğinden girer. Bkz. docs/SEARCH.md
 */
require_once __DIR__ . '/categories.php';

function topic_side(string $root, string $here): string
{
    ob_start();
    world_side($root, $here);
    return (string) ob_get_clean();
}

const TOPIC_STYLE = '<style>
.card{display:grid;gap:4px 18px;margin:18px 0 26px}
.card img{display:block;width:100%;height:auto;border-radius:10px}
.card h3{margin:8px 0 0;font:800 1.35rem/1.15 Grandstander,Andika,system-ui,sans-serif}
.card p{margin:0}
.go{display:inline-flex;align-items:center;justify-self:start;min-height:48px;margin-top:6px;padding:4px 20px 0;border-radius:8px;background:#1d5fbf;color:#fff;font:800 1.15rem/1.1 Grandstander,Andika,system-ui,sans-serif;text-decoration:none}
@media(min-width:860px){.card{grid-template-columns:17rem 1fr;align-content:start}.card img{grid-row:1/5}.card h3{margin-top:0}}
.scenes{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,15rem),1fr));gap:18px;margin:12px 0 26px;padding:0;list-style:none}
.scenes figure{margin:0;scroll-margin-top:12px}.scenes img{display:block;width:100%;height:auto;border-radius:10px}
.scenes figcaption{margin-top:6px;font-weight:700;font-size:1.1rem}
.scenes figure:target img{outline:4px solid #1d5fbf}
</style>';

/** @return list<array<string,mixed>> */
function topics(): array
{
    $data = json_decode((string) @file_get_contents(__DIR__ . '/search.json'), true);
    return is_array($data['topics'] ?? null) ? $data['topics'] : [];
}

/** Bu konunun oyun sahneleri. @return list<array<string,string>> */
function topic_scenes(string $slug): array
{
    $data = json_decode((string) @file_get_contents(dirname(__DIR__) . '/pins/pins.json'), true);
    return array_values(array_filter(is_array($data['scenes'] ?? null) ? $data['scenes'] : [], static fn(array $s): bool => $s['topic'] === $slug));
}

function topic_list(array $items): void
{
    echo "<ul>\n";
    foreach ($items as $text) {
        echo '<li>', e((string) $text), "</li>\n";
    }
    echo "</ul>\n";
}

function topic_index(): void
{
    $root = '../';
    $title = 'English Games by Topic';
    $about = 'Free ESL games for kids by topic: telling the time, numbers, directions, prepositions, food, body parts, sounds and more.';
    page_start($title, $about, 'topics/', 'en', $root, true, share_tags($title, $about, 'home/share.jpg'), topic_side($root, 'topics/'));
    echo "<p>Choose what you want to practise. Every page has the games, example sentences and ideas for the lesson.</p>\n<ul>\n";
    foreach (topics() as $t) {
        echo '<li><a href="', e(rawurlencode($t['slug'])), '/">', e($t['name']), "</a></li>\n";
    }
    echo "</ul>\n";
    page_end('en', $root, true);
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
        share_tags($t['title'], $t['about'], $first === null ? 'home/share.jpg' : "games/$first/share.jpg") . $data . TOPIC_STYLE, topic_side($root, "topics/$slug/"));
    foreach ($t['intro'] as $p) {
        echo '<p>', e($p), "</p>\n";
    }
    if (isset(world_sheets()[$slug])) {
        echo '<p><a class="go" href="', $root, 'worksheets/', e($slug), "/\">Worksheets and flashcards (PDF)</a></p>\n";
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
    $group = null;
    foreach ($scenes = topic_scenes($slug) as $i => $s) {
        if ($i === 0) {
            echo "<h2>Read the pages of the book</h2>\n<p>Show a picture on the board and read the sentence together. Who can point to the right thing?</p>\n";
        }
        if ($s['group'] !== $group) {
            echo $group === null ? '' : "</ul>\n", '<h3>', e($group = $s['group']), "</h3>\n<ul class=\"scenes\">\n";
        }
        echo '<li><figure id="', e($s['name']), '"><img src="', e(media("pins/{$s['file']}", $root)), '" alt="', e($s['alt']), '" width="1200" height="675" loading="lazy"><figcaption>', e($s['say']), "</figcaption></figure></li>\n";
    }
    echo $scenes ? "</ul>\n" : '', "<h2>Example sentences</h2>\n";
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
    page_end('en', $root, true);
}
