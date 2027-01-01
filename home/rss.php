<?php
declare(strict_types=1);

/**
 * Pinterest'in okuduğu RSS 2.0 akışları: her pano için bir adres (rss/games/, rss/4-sinif/). Bkz. docs/PINTEREST.md
 * Pinler: pins/pins.json (scripts/pins/make.py yazar). Klasörleri derleme yazar (scripts/copy-php.mjs).
 * Pinterest bir pini yalnız bir kez yayınlar; guid ve adresler bu yüzden DEĞİŞTİRİLMEZ.
 */
require_once __DIR__ . '/site.php';

function rss_page(string $board): void
{
    $data = json_decode((string) @file_get_contents(dirname(__DIR__) . '/pins/pins.json'), true);
    $pins = array_filter(is_array($data['pins'] ?? null) ? $data['pins'] : [], static fn(array $p): bool => $p['board'] === $board);
    $base = site()['url'];
    if (!$pins || $base === '') { // Pinterest tam adres ister
        http_response_code(404);
        return;
    }
    $tr = $board !== 'games';
    $grade = (int) $board;
    $title = $tr ? "$grade. Sınıf İngilizce" : 'English Games for Kids';
    $about = $tr ? "$grade. sınıf İngilizce kelime kartları ve çalışma kâğıtları, ücretsiz PDF." : 'Free online games for learning English: words, listening and sentences.';
    usort($pins, static fn(array $a, array $b): int => strcmp($b['date'], $a['date'])); // en yeni üstte
    header('Content-Type: application/rss+xml; charset=UTF-8');
    header('Cache-Control: no-cache');
    header('X-Content-Type-Options: nosniff');
    $x = static fn(string $s): string => htmlspecialchars($s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    $day = static fn(string $d): string => gmdate(DATE_RSS, (int) strtotime($d));
    echo '<?xml version="1.0" encoding="UTF-8"?>', "\n<rss version=\"2.0\" xmlns:atom=\"http://www.w3.org/2005/Atom\">\n<channel>\n",
        '<title>', $x("$title | " . site()['name']), "</title>\n<link>", $x($base . ($tr ? '/turkiye/kartlar/' : '/')), "</link>\n<description>", $x($about), "</description>\n",
        '<language>', $tr ? 'tr' : 'en', "</language>\n<lastBuildDate>", $day($pins[0]['date']), "</lastBuildDate>\n",
        '<atom:link href="', $x("$base/rss/$board/"), "\" rel=\"self\" type=\"application/rss+xml\"/>\n";
    foreach ($pins as $p) {
        echo "<item>\n<title>", $x($p['title']), "</title>\n<link>", $x("$base/{$p['link']}"), "</link>\n<description>", $x($p['text']), "</description>\n",
            '<guid isPermaLink="false">playtown-pin:', $x($p['id']), "</guid>\n<pubDate>", $day($p['date']), "</pubDate>\n",
            '<enclosure url="', $x(media("pins/{$p['file']}", "$base/")), '" length="', (int) $p['size'], "\" type=\"image/jpeg\"/>\n</item>\n";
    }
    echo "</channel>\n</rss>\n";
}
