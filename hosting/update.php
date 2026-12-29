<?php
declare(strict_types=1);
/**
 * Siteyi barındırma sunucusunda günceller (AG-075). Sunucunun zamanlanmış görevi çalıştırır; web'den açılmaz.
 * GitHub'daki son yayını okur, yalnız değişen dosyaları indirir, özetlerini doğrular, sonra yerine koyar.
 * data/ klasörüne, barındırmanın kendi dosyalarına ve .htaccess içindeki başka satırlara dokunmaz.
 *
 * Denemek için: PLAYTOWN_HOME (ana klasör), PLAYTOWN_RELEASES ve PLAYTOWN_RAW (adresler) değiştirilebilir.
 */
if (PHP_SAPI !== 'cli' && isset($_SERVER['REQUEST_METHOD'])) { http_response_code(404); exit; }
set_time_limit(0);
ini_set('memory_limit', '256M');

$home = rtrim((string)(getenv('PLAYTOWN_HOME') ?: getenv('HOME') ?: dirname(__DIR__)), '/');
$releases = getenv('PLAYTOWN_RELEASES') ?: 'https://github.com/topgun1111/Ai-Games/releases';
$raw = getenv('PLAYTOWN_RAW') ?: 'https://raw.githubusercontent.com/topgun1111/Ai-Games/main/hosting';
$site = "$home/public_html";
$work = "$home/.playtown";

function say(string $text): void
{
    global $work;
    $line = gmdate('Y-m-d H:i:s') . " $text\n";
    echo $line;
    $log = "$work/log.txt";
    @file_put_contents($log, substr((string)@file_get_contents($log), -20000) . $line);
    status($text);
}

/** Son durum, ana klasörde gizli olmayan bir dosyada: Dosya Yöneticisi'nde hemen görünür, web'den açılmaz. */
function status(string $text): void
{
    global $home;
    @file_put_contents("$home/playtown-durum.txt", date('d.m.Y H:i:s') . "  $text\n");
}

function save_state(string $id, array $files): void
{
    global $work;
    put("$work/durum.json", json_encode(['releaseId' => $id, 'files' => $files], JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES));
}

/** Adresi dosyaya indirir. $range: "0-99" gibi. */
function download(string $url, string $file, string $range = ''): void
{
    for ($try = 1; ; $try++) {
        $out = fopen($file, 'wb');
        $c = curl_init($url);
        curl_setopt_array($c, [CURLOPT_FILE => $out, CURLOPT_FOLLOWLOCATION => true, CURLOPT_MAXREDIRS => 5, CURLOPT_FAILONERROR => true,
            CURLOPT_CONNECTTIMEOUT => 20, CURLOPT_LOW_SPEED_LIMIT => 1000, CURLOPT_LOW_SPEED_TIME => 60, CURLOPT_USERAGENT => 'PlayTown-update']);
        if ($range !== '') curl_setopt($c, CURLOPT_RANGE, $range);
        $ok = curl_exec($c);
        $code = curl_getinfo($c, CURLINFO_RESPONSE_CODE);
        $error = curl_error($c);
        fclose($out);
        if ($ok && ($range === '' || $code === 206)) return;
        if ($try === 4) throw new RuntimeException("İndirilemedi ($code $error): " . basename($url));
        sleep(3 * $try);
    }
}

function text(string $url): string
{
    global $work;
    $file = "$work/indirilen.txt";
    download($url, $file);
    $text = (string)file_get_contents($file);
    unlink($file);
    return $text;
}

function safe_path(string $path): bool
{
    if (strlen($path) > 240) return false;
    $parts = explode('/', $path);
    if (in_array(strtolower($parts[0]), ['data', 'cgi-bin'], true)) return false;
    foreach ($parts as $p) if (!preg_match('/^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/D', $p)) return false;
    return true;
}

function put(string $file, string $content): void
{
    if (!is_dir(dirname($file)) && !mkdir(dirname($file), 0755, true)) throw new RuntimeException('Klasör açılamadı: ' . dirname($file));
    $tmp = "$file.yeni";
    if (file_put_contents($tmp, $content) !== strlen($content) || !rename($tmp, $file)) throw new RuntimeException("Yazılamadı: $file");
}

/** Kendi kurallarımızı işaretli bölüme koyar; dosyadaki diğer satırlar (cPanel'in ayarları) kalır. */
function put_rules(string $file, string $rules): bool
{
    $old = is_file($file) ? (string)file_get_contents($file) : '';
    $rest = trim((string)preg_replace('/# BEGIN PlayTown\n.*?# END PlayTown\n?/s', '', $old));
    $new = "# BEGIN PlayTown\n" . trim($rules) . "\n# END PlayTown\n" . ($rest === '' ? '' : "\n$rest\n");
    if ($new === $old) return false;
    put($file, $new);
    return true;
}

function clear(string $dir): void
{
    foreach (glob("$dir/*") ?: [] as $f) unlink($f);
}

/** Resim, ses ve kod önce; sayfalar sonra: yeni sayfa henüz gelmemiş dosyayı istemesin. */
function rank(string $path): int
{
    return preg_match('/\.(php|html|json)$/', $path) ? 1 : 0;
}

if (!is_dir($work) && !mkdir($work, 0700, true)) { fwrite(STDERR, "Çalışma klasörü açılamadı: $work\n"); exit(1); }
register_shutdown_function(function (): void {
    $e = error_get_last();
    if ($e && in_array($e['type'], [E_ERROR, E_PARSE, E_CORE_ERROR, E_COMPILE_ERROR], true)) say('HATA: ' . $e['message']);
});
$lock = fopen("$work/kilit", 'c');
if (!flock($lock, LOCK_EX | LOCK_NB)) exit(0); // önceki güncelleme sürüyor
try {
    if (!is_dir($site)) throw new RuntimeException("Site klasörü yok: $site");
    if (!function_exists('curl_init')) throw new RuntimeException('PHP curl eklentisi kapalı.');
    if (PHP_VERSION_ID < 80100) throw new RuntimeException('PHP 8.1 ya da üstü gerekli; bu sürüm ' . PHP_VERSION);

    $manifest = json_decode(text("$releases/latest/download/game-manifest.json"), true, 16, JSON_THROW_ON_ERROR);
    $id = (string)($manifest['releaseId'] ?? '');
    if (($manifest['schema'] ?? 0) !== 2 || !preg_match('/^[0-9a-f]{40}$/D', $id)) throw new RuntimeException('Yayın listesi tanınmadı.');
    $state = json_decode((string)@file_get_contents("$work/durum.json"), true) ?: ['releaseId' => '', 'files' => []];

    $files = []; $packs = []; $bytes = 0;
    foreach ($manifest['files'] as $f) {
        if (!safe_path($f['path']) || !preg_match('/^[0-9a-f]{64}$/D', $f['sha256']) || !preg_match('/^pack-[0-9a-f]{64}$/D', $f['asset'])
            || !is_int($f['size']) || !is_int($f['offset']) || $f['size'] < 0 || $f['offset'] < 0) throw new RuntimeException('Yayında beklenmeyen dosya: ' . $f['path']);
        $files[$f['path']] = $f['sha256'];
    }
    if (!isset($files['index.php'])) throw new RuntimeException('Yayında index.php yok.');

    $stage = "$work/yeni";
    if (!is_dir($stage)) mkdir($stage, 0700);
    $changed = [];
    foreach ($manifest['files'] as $f) {
        $target = "$site/{$f['path']}";
        if (($state['files'][$f['path']] ?? '') === $f['sha256'] && is_file($target) && filesize($target) === $f['size']) continue;
        $changed[] = $f['path'];
        // Yarıda kalmış güncellemede inen dosyalar yeniden indirilmez.
        if (is_file("$stage/{$f['sha256']}") && hash_file('sha256', "$stage/{$f['sha256']}") === $f['sha256']) continue;
        // Yerine konmuş ama kaydı yazılamamış dosya
        if (is_file($target) && filesize($target) === $f['size'] && hash_file('sha256', $target) === $f['sha256']) {
            array_pop($changed);
            $state['files'][$f['path']] = $f['sha256'];
            continue;
        }
        $packs[$f['asset']][$f['sha256']] = $f;
        $bytes += $f['size'];
    }
    if ($changed) say(count($changed) . ' dosya değişecek, ' . round($bytes / 1048576, 1) . ' MB inecek.');

    $n = 0;
    foreach ($packs as $asset => $items) {
        status('İndiriliyor: ' . ++$n . '/' . count($packs) . ' paket');
        $url = "$releases/download/game-deploy-$id/$asset";
        $pack = "$work/paket";
        $whole = count($items) > 15; // az dosya için paketin yalnız gereken yerleri iner
        if ($whole) download($url, $pack);
        foreach ($items as $f) {
            $part = "$work/parca";
            if ($f['size'] === 0) file_put_contents($part, '');
            elseif ($whole) {
                $in = fopen($pack, 'rb'); $out = fopen($part, 'wb');
                stream_copy_to_stream($in, $out, $f['size'], $f['offset']);
                fclose($in); fclose($out);
            } else download($url, $part, $f['offset'] . '-' . ($f['offset'] + $f['size'] - 1));
            if (hash_file('sha256', $part) !== $f['sha256']) throw new RuntimeException('Dosya bozuk indi: ' . $f['path']);
            rename($part, "$stage/{$f['sha256']}");
        }
        if ($whole) unlink($pack);
    }

    $rules = text("$raw/htaccess.txt");
    $forever = text("$raw/htaccess-forever.txt");
    if (!str_contains($rules, 'word-bank')) throw new RuntimeException('Sunucu kuralları eksik geldi.');

    // Kurallar sayfalardan önce: kayıt klasörü hiçbir an açık kalmasın.
    $rulesChanged = put_rules("$site/.htaccess", $rules);
    foreach (['assets', 'bank/voices'] as $d) $rulesChanged = put_rules("$site/$d/.htaccess", $forever) || $rulesChanged;
    usort($changed, fn($a, $b) => rank($a) <=> rank($b));
    $uses = array_count_values(array_map(fn($path) => $files[$path], $changed));
    $done = $state['files'];
    foreach ($changed as $i => $path) {
        $target = "$site/$path"; $sha = $files[$path]; $from = "$stage/$sha";
        if (!is_dir(dirname($target)) && !mkdir(dirname($target), 0755, true)) throw new RuntimeException('Klasör açılamadı: ' . dirname($path));
        // Taşımak diski yormaz. Aynı içerik birkaç yerde gerekiyorsa sonuncusuna kadar kopyalanır.
        if (--$uses[$sha] > 0) $ok = copy($from, "$target.yeni") && rename("$target.yeni", $target);
        else {
            $ok = rename($from, $target);
            if (is_file("$target.yeni")) unlink("$target.yeni"); // yarıda kesilmiş eski kopya
        }
        if (!$ok) throw new RuntimeException("Yazılamadı: $path");
        chmod($target, 0644);
        $done[$path] = $sha;
        // Yarıda kesilirse kaldığı yerden sürer. Sürüm kimliği en sona kadar eski kalır.
        if ($i % 100 === 99) { save_state($state['releaseId'], $done); status('Yerleştiriliyor: ' . ($i + 1) . '/' . count($changed) . ' dosya'); }
    }
    $gone = 0;
    foreach ($state['files'] as $path => $_) if (!isset($files[$path]) && safe_path((string)$path) && is_file("$site/$path") && unlink("$site/$path")) $gone++;
    save_state($id, $files);
    clear($stage);
    if ($changed || $gone || $rulesChanged || $state['releaseId'] !== $id) say('Site güncel: ' . substr($id, 0, 7) . ' (' . count($changed) . " dosya yazıldı, $gone silindi, PHP " . PHP_VERSION . ').');
} catch (Throwable $e) {
    say('HATA: ' . $e->getMessage());
    exit(1);
}
