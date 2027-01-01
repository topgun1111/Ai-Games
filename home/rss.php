<?php
declare(strict_types=1);

/**
 * Pinterest'in okuduğu RSS 2.0 akışları: her pano için bir adres (rss/games/, rss/4-sinif/). Bkz. docs/PINTEREST.md
 * Pinler: pins/pins.json (scripts/pins/make.py yazar). Hangisi ne zaman verilir: home/pins.php. Klasörleri derleme yazar (scripts/copy-php.mjs).
 * Pinterest bir pini yalnız bir kez yayınlar; guid ve adresler bu yüzden DEĞİŞTİRİLMEZ.
 */
require_once __DIR__ . '/pins.php';

function rss_page(string $board): void
{
    $pins = pins_all();
    $shown = pins_shown($board, $pins, pins_tick());
    $base = site()['url'];
    if (!$shown || $base === '') { // Pinterest tam adres ister
        http_response_code(404);
        return;
    }
    [$title, $lang, $about, $link] = pin_board($board);
    header('Content-Type: application/rss+xml; charset=UTF-8');
    header('Cache-Control: no-cache');
    header('X-Content-Type-Options: nosniff');
    $x = static fn(string $s): string => htmlspecialchars($s, ENT_XML1 | ENT_QUOTES, 'UTF-8');
    $day = static fn(int $t): string => gmdate(DATE_RSS, $t);
    echo '<?xml version="1.0" encoding="UTF-8"?>', "\n<rss version=\"2.0\" xmlns:atom=\"http://www.w3.org/2005/Atom\">\n<channel>\n",
        '<title>', $x("$title | " . site()['name']), "</title>\n<link>", $x("$base/$link"), "</link>\n<description>", $x($about), "</description>\n",
        '<language>', $lang, "</language>\n<lastBuildDate>", $day(max($shown)), "</lastBuildDate>\n",
        '<atom:link href="', $x("$base/rss/$board/"), "\" rel=\"self\" type=\"application/rss+xml\"/>\n";
    foreach ($shown as $id => $time) {
        $p = $pins[$id];
        echo "<item>\n<title>", $x($p['title']), "</title>\n<link>", $x("$base/{$p['link']}"), "</link>\n<description>", $x($p['text']), "</description>\n",
            '<guid isPermaLink="false">playtown-pin:', $x($p['id']), "</guid>\n<pubDate>", $day($time), "</pubDate>\n",
            '<enclosure url="', $x(media("pins/{$p['file']}", "$base/")), '" length="', (int) $p['size'], "\" type=\"image/jpeg\"/>\n</item>\n";
    }
    echo "</channel>\n</rss>\n";
}
