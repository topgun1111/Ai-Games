<?php
declare(strict_types=1);

/**
 * Oyun sayfaları ve robots.txt PHP değildir; ziyaretleri görülmez. Sunucu kuralları (scripts/host.mjs) yalnız botları
 * buraya yollar: aynı dosya olduğu gibi gönderilir, ziyaret kaydedilir. Botlar da insanlarla aynı içeriği görür.
 */
require __DIR__ . '/bots.php';
$path = (string) parse_url((string) ($_SERVER['REQUEST_URI'] ?? ''), PHP_URL_PATH);
$root = rtrim(str_replace('\\', '/', dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/home/serve.php'), 2)), '/') . '/';
$file = preg_match('~/(robots\.txt|games/[A-Za-z0-9][A-Za-z0-9_-]{0,63}/)$~D', $path, $m) ? dirname(__DIR__) . '/' . $m[1] . (str_ends_with($m[1], '/') ? 'index.html' : '') : '';
if ($file === '' || !is_file($file)) {
    http_response_code(404);
    exit;
}
bot_watch($root);
header('Content-Type: ' . (str_ends_with($file, '.txt') ? 'text/plain' : 'text/html') . '; charset=UTF-8');
header('Cache-Control: no-cache');
readfile($file);
