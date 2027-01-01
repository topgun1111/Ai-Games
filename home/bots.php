<?php
declare(strict_types=1);

/**
 * Arama motoru botlarının ziyaret kaydı (dashboard/bots.php gösterir). Bkz. docs/SEARCH.md
 * Yalnız home/bots.json içindeki kalıba uyan botlar yazılır; insanların ziyareti hiçbir biçimde kaydedilmez.
 * Kayıt: data/word-bank/bots.json (web'den kapalı, yeni sürümde silinmez). IP adresi yazılmaz.
 * Sayfa herkese açık olduğu için dışarıdan gelen yazı saklanmaz: bot adları listeden, adresler bilinen biçimlerden gelir.
 */
const BOT_PAGES = 8;   // bot başına gösterilen son sayfa
const BOT_DAYS = 30;   // günlük sayıların saklandığı süre

function bot_list(): array
{
    $data = json_decode((string) @file_get_contents(__DIR__ . '/bots.json'), true);
    return is_array($data['bots'] ?? null) ? $data : ['pattern' => '', 'bots' => []];
}

/** Tarayıcı kimliğine göre listedeki bot; bot değilse null. */
function bot_find(string $agent): ?array
{
    $list = bot_list();
    if ($agent === '' || $list['pattern'] === '' || !preg_match('~' . $list['pattern'] . '~i', $agent)) {
        return null;
    }
    foreach ($list['bots'] as $bot) {
        if ($bot['match'] === '' || preg_match('~' . $bot['match'] . '~i', $agent)) {
            return $bot;
        }
    }
    return null;
}

/** Açılan sayfanın sitedeki adresi: yalnız sitenin kendi sayfaları ve bilinen parametreler. Başkaysa boş. */
function bot_page(string $uri, string $root): string
{
    $path = (string) parse_url($uri, PHP_URL_PATH);
    $path = str_starts_with($path, $root) ? substr($path, strlen($root)) : ltrim($path, '/');
    if (!preg_match('~^(|(index|about|privacy|credits|sitemap)\.php|robots\.txt|[a-z]{1,20}-games/|topics/([a-z0-9-]{1,60}/)?|turkiye/((kartlar|ogretmenler|\d-sinif(/\d{1,2}-unite(/(kartlar|calisma-kagidi))?)?)/)?|rss/[a-z0-9-]{1,20}/|games/[A-Za-z0-9][A-Za-z0-9_-]{0,63}/)$~D', $path)) {
        return '';
    }
    parse_str((string) parse_url($uri, PHP_URL_QUERY), $q);
    $keep = [];
    foreach (['siniflar', 'sinif', 'unite', 'grade', 'unit'] as $k) {
        if (is_string($q[$k] ?? null) && preg_match('/^\d{1,2}$/D', $q[$k])) {
            $keep[$k] = $q[$k];
        }
    }
    if (($q['lang'] ?? '') === 'tr') {
        $keep['lang'] = 'tr';
    }
    return '/' . ($path === 'index.php' && !$keep ? '' : $path) . ($keep ? '?' . http_build_query($keep) : '');
}

/** Adres gerçekten o şirketin mi? true: evet, false: taklit, null: anlaşılamadı. */
function bot_real(string $ip, array $hosts): ?bool
{
    if (!$hosts || !filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE) || !function_exists('gethostbyaddr')) {
        return null;
    }
    $name = @gethostbyaddr($ip);
    if (!is_string($name) || $name === $ip) {
        return null;
    }
    foreach ($hosts as $h) {
        if (str_ends_with(strtolower($name), '.' . $h)) {
            $six = str_contains($ip, ':');
            $back = $six ? array_column(@dns_get_record($name, DNS_AAAA) ?: [], 'ipv6') : (@gethostbynamel($name) ?: []);
            return $back ? in_array(inet_pton($ip), array_map('inet_pton', $back), true) : null;
        }
    }
    return false;
}

function bot_file(): ?string
{
    $lib = dirname(__DIR__) . '/bank/lib.php';
    if (!is_file($lib)) {
        return null;
    }
    require_once $lib;
    return bank_dir() . '/bots.json';
}

function bot_log(): array
{
    $file = bot_file();
    $data = $file !== null && is_file($file) ? json_decode((string) file_get_contents($file), true) : null;
    return is_array($data) && is_array($data['bots'] ?? null) ? $data + ['since' => 0, 'ips' => []] : ['since' => 0, 'bots' => [], 'ips' => []];
}

function bot_save(array $bot, string $page, int $status, string $ip, int $now): void
{
    if (bot_file() === null) {
        return;
    }
    $dir = bank_ready_dir();
    $key = substr(hash('sha256', $bot['name'] . ' ' . $ip), 0, 16);
    $known = bot_log()['ips'][$key] ?? null; // aynı adres bir gün boyunca yeniden sorulmaz
    $real = $known && $known[1] > $now - 86400 ? $known[0] : bot_real($ip, $bot['hosts'] ?? []);
    $lock = @fopen($dir . '/bots.lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) {
        return;
    }
    try {
        $log = bot_log();
        $log['since'] = $log['since'] ?: $now;
        if (!empty($bot['hosts'])) {
            $log['ips'] = array_filter($log['ips'], static fn($x) => $x[1] > $now - 86400);
            $log['ips'][$key] ??= [$real, $now];
            $log['ips'] = array_slice($log['ips'], -300, null, true);
        }
        $b = $log['bots'][$bot['name']] ?? ['first' => 0, 'last' => 0, 'total' => 0, 'errors' => 0, 'fake' => 0, 'real' => false, 'days' => [], 'pages' => []];
        if ($real === false) {
            $b['fake']++;
        } else {
            $day = bot_date($now, 'Y-m-d');
            $b['first'] = $b['first'] ?: $now;
            $b['last'] = $now;
            $b['total']++;
            $b['real'] = $b['real'] || $real === true;
            $b['days'][$day] = ($b['days'][$day] ?? 0) + 1;
            $b['days'] = array_slice($b['days'], -BOT_DAYS, null, true);
            if ($status >= 400) {
                $b['errors']++;
            } elseif ($page !== '') {
                unset($b['pages'][$page]);
                $b['pages'] = array_slice([$page => $now] + $b['pages'], 0, BOT_PAGES, true);
            }
        }
        $log['bots'][$bot['name']] = $b;
        bank_write($dir . '/bots.json', bank_json($log));
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

function bot_date(int $time, string $format): string
{
    return (new DateTimeImmutable('@' . $time))->setTimezone(new DateTimeZone('Europe/Istanbul'))->format($format);
}

/** Sayfa gönderildikten sonra yazar; kayıtta bir sorun olursa sayfa yine de açılır. */
function bot_watch(string $root): void
{
    $bot = bot_find(substr((string) ($_SERVER['HTTP_USER_AGENT'] ?? ''), 0, 600));
    if ($bot === null) {
        return;
    }
    register_shutdown_function(static function () use ($bot, $root): void {
        $status = (int) http_response_code();
        foreach (['litespeed_finish_request', 'fastcgi_finish_request'] as $f) {
            if (function_exists($f)) {
                $f();
                break;
            }
        }
        try {
            bot_save($bot, bot_page((string) ($_SERVER['REQUEST_URI'] ?? '/'), $root), $status,
                (string) ($_SERVER['HTTP_CF_CONNECTING_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? ''), time());
        } catch (Throwable) {
        }
    });
}
