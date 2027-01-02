<?php
declare(strict_types=1);

/**
 * Ziyaretçi sayacı. Yönetim paneli (dashboard/) gösterir. Bkz. docs/DASHBOARD.md
 *
 * Sayfayı yavaşlatmaz: home/visit.js sayfanın içine yazılır (ayrı dosya inmez), sayfa açılıp bittikten sonra
 * arka planda tek bir küçük istek gönderir; sayfa kapanırken de kaç saniye açık kaldığını.
 *
 * Kimseyi tanımaz: ziyaretçiye çerez yok, IP adresi yazılmaz. IP ile tarayıcı adı, her gün değişen gizli bir anahtarla özetlenir;
 * eski anahtar silindiği için aynı kişi ertesi gün tanınamaz. Gün bitince özetler de silinir, yalnız toplamlar kalır.
 *   data/word-bank/visits-YYYY-MM-DD.php : bugünün satırları (saat, özet, sayfa, saniye, geldiği site, ülke, cihaz)
 *   data/word-bank/visit-days.json       : biten günlerin toplamları
 *   data/word-bank/visit-key.php         : bugünün anahtarı
 */
require_once __DIR__ . '/bots.php';
require_once dirname(__DIR__) . '/bank/lib.php';

const VISIT_MAX_BYTES = 10_000_000; // bir günün dosyası bundan büyük olamaz (kötü niyetli istekler diski doldurmasın)
const VISIT_KEEP_DAYS = 800;
const VISIT_DAY = ['visitors' => 0, 'views' => 0, 'hours' => [], 'pages' => [], 'from' => [], 'countries' => [], 'devices' => []];

function visit_file(string $day): string
{
    return bank_dir() . "/visits-$day.php";
}

/** Bugünün anahtarı. Yeni günün ilk ziyaretinde değişir; o sırada biten günler toplanır. */
function visit_key(string $day): string
{
    $now = bank_secret_read('visit-key.php');
    if (($now['day'] ?? '') === $day) {
        return $now['key'];
    }
    return bank_locked(static function () use ($day): string {
        $now = bank_secret_read('visit-key.php'); // beklerken başkası yazmış olabilir
        if (($now['day'] ?? '') !== $day) {
            $now = ['day' => $day, 'key' => bin2hex(random_bytes(32))];
            bank_secret_write('visit-key.php', $now);
            visit_close_days($day);
        }
        return $now['key'];
    });
}

function visit_device(string $agent): string
{
    return match (true) {
        preg_match('/iPad|Tablet|Android(?!.*Mobile)/i', $agent) === 1 => 'tablet',
        preg_match('/Mobi/i', $agent) === 1 => 'phone',
        default => 'computer',
    };
}

/** $in: {"p": sayfa, "r": geldiği site} ya da {"p": sayfa, "s": açık kaldığı saniye}. Tanınmayan hiçbir yazı saklanmaz. */
function visit_add(array $in, array $server, int $now): void
{
    $agent = substr((string) ($server['HTTP_USER_AGENT'] ?? ''), 0, 600);
    if ($agent === '' || bot_find($agent) !== null || ($_COOKIE['own_device'] ?? '') === '1' || bank_logged_in()) { // öğretmenin kendi cihazları sayılmaz
        return;
    }
    $root = rtrim(str_replace('\\', '/', dirname((string) ($server['SCRIPT_NAME'] ?? '/home/visit.php'), 2)), '/') . '/';
    $page = is_string($in['p'] ?? null) ? bot_page(preg_replace('~/index\.html(?=\?|$)~', '/', $in['p']) ?? '', $root) : '';
    if ($page === '' || (preg_match('~^/(games/[^/]+)/~', $page, $m) && !is_file(dirname(__DIR__) . "/$m[1]/game.json"))) {
        return;
    }
    $seconds = '';
    $from = $country = $device = '';
    if (isset($in['s'])) {
        if (!is_int($in['s']) || $in['s'] < 1) {
            return;
        }
        $seconds = (string) min($in['s'], 7200); // açık unutulan sekme ortalamayı bozmasın
    } else {
        $from = is_string($in['r'] ?? null) ? preg_replace('/^www\.|:\d+$/', '', strtolower($in['r'])) : '';
        $from = preg_match('/^(?=.{4,80}$)[a-z0-9-]+(\.[a-z0-9-]+)+$/D', $from) ? $from : '';
        $country = (string) ($server['HTTP_CF_IPCOUNTRY'] ?? '');
        $country = preg_match('/^[A-Z]{2}$/D', $country) && $country !== 'XX' ? $country : '';
        $device = visit_device($agent);
    }
    $day = bot_date($now, 'Y-m-d');
    $key = visit_key($day);
    $ip = (string) ($server['HTTP_CF_CONNECTING_IP'] ?? $server['REMOTE_ADDR'] ?? '');
    $id = substr(hash_hmac('sha256', "$ip|$agent", $key), 0, 16);
    $file = visit_file($day);
    $size = is_file($file) ? (int) filesize($file) : 0;
    if ($size < VISIT_MAX_BYTES) {
        file_put_contents($file, ($size ? '' : BANK_GUARD) . implode("\t", [bot_date($now, 'G'), $id, $page, $seconds, $from, $country, $device]) . "\n", FILE_APPEND | LOCK_EX);
    }
}

/** Bir günün satırlarından toplamlar. Kaynak, ülke ve cihaz ziyaretçi başına bir kez sayılır. */
function visit_sum(string $file): array
{
    $day = VISIT_DAY;
    $people = [];
    $in = @fopen($file, 'r');
    while ($in && ($line = fgets($in)) !== false) {
        $x = explode("\t", rtrim($line, "\n"));
        if (count($x) !== 7) {
            continue;
        }
        [$hour, $id, $page, $seconds, $from, $country, $device] = $x;
        $day['pages'][$page] ??= [0, 0];
        if ($seconds !== '') {
            $day['pages'][$page][1] += (int) $seconds;
            continue;
        }
        $day['views']++;
        $day['pages'][$page][0]++;
        if (!isset($people[$id])) {
            $people[$id] = [$from, $country, $device];
            $day['hours'][(int) $hour] = ($day['hours'][(int) $hour] ?? 0) + 1;
        } elseif ($people[$id][0] === '') {
            $people[$id][0] = $from;
        }
    }
    $day['visitors'] = count($people);
    foreach ($people as [$from, $country, $device]) {
        $day['from'][$from] = ($day['from'][$from] ?? 0) + 1;
        $day['countries'][$country] = ($day['countries'][$country] ?? 0) + 1;
        $day['devices'][$device] = ($day['devices'][$device] ?? 0) + 1;
    }
    foreach (['pages' => 100, 'from' => 40, 'countries' => 60] as $k => $max) {
        arsort($day[$k]);
        $day[$k] = array_slice($day[$k], 0, $max, true);
    }
    return $day;
}

function visit_days(): array
{
    $file = bank_dir() . '/visit-days.json';
    $days = is_file($file) ? json_decode((string) file_get_contents($file), true) : [];
    if (!is_array($days)) {
        throw new BankError('visit-days.json okunamadı.', 500); // bozuk dosyanın üstüne yazılmaz
    }
    return $days;
}

/** Biten günlerin satırlarını toplar ve siler. Kilit altında çağrılır. */
function visit_close_days(string $today): void
{
    $old = array_filter(glob(bank_dir() . '/visits-*.php') ?: [], static fn($f) => $f !== visit_file($today));
    if (!$old) {
        return;
    }
    $days = visit_days();
    foreach ($old as $file) {
        $days[substr(basename($file, '.php'), 7)] ??= visit_sum($file);
    }
    ksort($days);
    bank_write(bank_dir() . '/visit-days.json', bank_json(array_slice($days, -VISIT_KEEP_DAYS, null, true)));
    array_map('unlink', $old);
}

/** Bugün dahil son $count gün: ['2026-12-31' => toplamlar, ...]. Ziyaretsiz günler de vardır. */
function visit_range(int $count, int $now): array
{
    $today = bot_date($now, 'Y-m-d');
    if (glob(bank_dir() . '/visits-*.php')) {
        bank_locked(static fn() => visit_close_days($today));
    }
    $days = visit_days();
    $out = [];
    for ($i = $count - 1; $i >= 0; $i--) {
        $d = (new DateTimeImmutable($today))->modify("-$i day")->format('Y-m-d');
        $out[$d] = $d === $today ? visit_sum(visit_file($today)) : ($days[$d] ?? VISIT_DAY);
    }
    return $out;
}
