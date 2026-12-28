<?php
declare(strict_types=1);

/**
 * Kelime ve cümle bankasının ortak kodu.
 *
 * seed/grade-N.json : müfredattan hazırlanan başlangıç içeriği. Sürümle gelir, panel bunu DEĞİŞTİRMEZ.
 * approved.json     : öğretmenin toplu onayladığı müfredat kayıtları (kayıt kimliği => onaylanan metnin özeti).
 * data/word-bank/   : paneldeki bütün değişiklikler. Sitenin ana klasöründedir; yeni sürüm gelince silinmez.
 *   changes.json    : eklenen, düzenlenen, onaylanan ve silinen kayıtlar (kayıt kimliğine göre);
 *                     "world": dünya kelime havuzunda (world/) panelden gizlenen kayıtlar
 *   auth.php        : parola özeti (parolanın kendisi saklanmaz)
 *   backup-*.json   : otomatik yedekler
 *
 * Gösterilen banka = seed + changes. mbstring gerektirmez.
 */

const BANK_WORD_TYPES = ['noun', 'verb', 'adjective', 'adverb', 'number', 'phrase', 'other'];
const BANK_SENTENCE_TYPES = ['question', 'statement', 'instruction', 'social'];
const BANK_BACKUPS = 30;
const BANK_GUARD = "<?php exit; ?>\n"; // Dosya yanlışlıkla web'den açılırsa içeriği görünmez.

class BankError extends RuntimeException
{
    public function __construct(string $message, public int $status = 400, public string $state = '')
    {
        parent::__construct($message);
    }
}

function bank_site_root(string $dir): string
{
    $root = str_replace('\\', '/', $dir);
    // Eşitlenen sürümler <site>/game/releases/<40 hane>/ altındadır; değişiklikler <site> içinde durmalı.
    return preg_replace('~/game/releases/[0-9a-f]{40}$~', '', $root) ?? $root;
}

function bank_dir(): string
{
    $custom = getenv('WORD_BANK_DIR');
    return is_string($custom) && $custom !== '' ? $custom : bank_site_root(dirname(__DIR__)) . '/data/word-bank';
}

function bank_ready_dir(): string
{
    $dir = bank_dir();
    if (!is_dir($dir) && !@mkdir($dir, 0750, true) && !is_dir($dir)) {
        throw new BankError('Kayıt klasörü oluşturulamadı: data/word-bank. Sunucunun bu klasöre yazma izni olmalı.', 500);
    }
    if (!is_file($dir . '/.htaccess')) {
        @file_put_contents($dir . '/.htaccess', "Require all denied\n");
    }
    return $dir;
}

/** Yarım dosya kalmasın: önce geçici dosyaya yaz, sonra yerine koy. */
function bank_write(string $file, string $content): void
{
    $tmp = $file . '.' . bin2hex(random_bytes(4)) . '.tmp';
    if (@file_put_contents($tmp, $content) !== strlen($content) || !@rename($tmp, $file)) {
        @unlink($tmp);
        throw new BankError('Dosya yazılamadı. Boş alanı ve yazma iznini kontrol edin.', 500);
    }
}

function bank_json(mixed $value): string
{
    return json_encode($value, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR);
}

function bank_locked(callable $work): mixed
{
    $lock = @fopen(bank_ready_dir() . '/lock', 'c');
    if (!$lock || !flock($lock, LOCK_EX)) {
        throw new BankError('Kayıt klasörü kilitlenemedi. Yazma iznini kontrol edin.', 500);
    }
    try {
        return $work();
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}

// ---- İçerik ----

/** @return array<int,string> sınıf => dosya */
function bank_seed_files(): array
{
    $files = [];
    foreach (glob(__DIR__ . '/seed/grade-*.json') ?: [] as $file) {
        if (preg_match('/grade-(\d{1,2})\.json$/', $file, $m)) {
            $files[(int) $m[1]] = $file;
        }
    }
    ksort($files);
    return $files;
}

/** Öğretmenin toplu onayı: [kimlik => özet]. Testler WORD_BANK_SEED_APPROVED=0 ile onaysız bankayı dener. */
function bank_approved(): array
{
    $data = getenv('WORD_BANK_SEED_APPROVED') === '0' ? null : json_decode((string) @file_get_contents(__DIR__ . '/approved.json'), true);
    return is_array($data['items'] ?? null) ? $data['items'] : [];
}

/** Metin değiştiyse eski onay geçmez. */
function bank_text_hash(array $x): string
{
    return hash('crc32b', implode('|', [$x['en'], $x['tr'], $x['reply'] ?? '', $x['replyTr'] ?? '']));
}

function bank_changes(): array
{
    $file = bank_dir() . '/changes.json';
    if (!is_file($file)) {
        return ['schema' => 1, 'rev' => 0, 'items' => [], 'units' => [], 'world' => []];
    }
    $data = json_decode((string) file_get_contents($file), true);
    if (!is_array($data) || !is_array($data['items'] ?? null) || !is_array($data['units'] ?? null)) {
        // Bozuk dosyanın üstüne yazıp değişiklikleri kaybetmektense dur.
        throw new BankError('changes.json okunamadı. data/word-bank içindeki son yedeği geri koyun.', 500);
    }
    return $data + ['world' => []];
}

/**
 * Bankanın tamamı: ['grades' => [...], 'units' => ['2-1' => ...], 'items' => [id => kayıt]].
 * Her kayıtta: kind, grade, unit, approved, deleted ve seed (müfredat kaydı mı) alanları bulunur.
 */
function bank_all(array $changes): array
{
    $grades = $units = $items = [];
    $approved = bank_approved();
    foreach (bank_seed_files() as $grade => $file) {
        $seed = json_decode((string) file_get_contents($file), true);
        if (!is_array($seed) || !is_array($seed['units'] ?? null)) {
            throw new BankError("seed/grade-$grade.json okunamadı.", 500);
        }
        $grades[$grade] = array_intersect_key($seed, array_flip(['program', 'year', 'source', 'note']));
        foreach ($seed['units'] as $u) {
            $units["$grade-{$u['unit']}"] = [
                'grade' => $grade, 'unit' => $u['unit'], 'name' => $u['name'], 'nameTr' => $u['nameTr'],
                'topics' => $u['topics'] ?? [], 'grammar' => $u['grammar'] ?? [], 'source' => $u['source'] ?? '', 'seed' => true,
            ];
            foreach (['word' => $u['words'], 'sentence' => $u['sentences']] as $kind => $list) {
                foreach ($list as $x) {
                    $items[$x['id']] = $x + ['kind' => $kind, 'grade' => $grade, 'unit' => $u['unit'], 'approved' => ($approved[$x['id']] ?? '') === bank_text_hash($x), 'deleted' => false, 'seed' => true];
                }
            }
        }
    }
    foreach ($changes['units'] as $key => $u) {
        $units[$key] = $u + ($units[$key] ?? ['topics' => [], 'grammar' => [], 'source' => '', 'seed' => false]);
    }
    foreach ($changes['items'] as $id => $x) {
        $old = $items[$id] ?? null;
        $edited = false; // Müfredat kaydının metni ya da yeri değişti mi? (Yalnız onaylamak düzenleme sayılmaz.)
        foreach ($old ? ['en', 'tr', 'type', 'group', 'emoji', 'alt', 'reply', 'replyTr', 'grade', 'unit'] : [] as $f) {
            $edited = $edited || ($old[$f] ?? null) !== ($x[$f] ?? null);
        }
        $items[$id] = $x + ['seed' => $old !== null, 'changed' => true, 'edited' => $edited];
    }
    uasort($units, static fn($a, $b) => [$a['grade'], $a['unit']] <=> [$b['grade'], $b['unit']]);
    return ['grades' => $grades, 'units' => $units, 'items' => $items];
}

/** Dünya havuzunun kayıt kimlikleri: kelime, cümle, kalıp ve kalıptan kurulan cümle (world/words.json, patterns.json). */
function bank_world_ids(): array
{
    $pool = json_decode((string) @file_get_contents(__DIR__ . '/world/words.json'), true);
    $made = json_decode((string) @file_get_contents(__DIR__ . '/world/patterns.json'), true)['patterns'] ?? [];
    $ids = is_array($pool) ? array_column([...$pool['words'] ?? [], ...$pool['sentences'] ?? [], ...$made], 'id') : [];
    foreach ($made as $p) {
        array_push($ids, ...array_column($p['lines'] ?? [], 'id'));
    }
    return $ids;
}

/** Havuzda gizlenen kayıtlar. */
function bank_world_hidden(array $changes): array
{
    return array_values(array_map('strval', array_keys(array_filter($changes['world'] ?? [], static fn($x) => ($x['hidden'] ?? false) === true))));
}

function bank_text(mixed $v, string $label, int $max, bool $required = true): string
{
    $v = is_string($v) ? trim(preg_replace('/\s+/u', ' ', $v) ?? '') : '';
    if ($v === '' && $required) {
        throw new BankError("$label boş olamaz.");
    }
    if (preg_match('/[<>\x00-\x1f\x7f]/', $v)) {
        throw new BankError("$label içinde < ya da > kullanılamaz.");
    }
    if (!preg_match('/^.{0,' . $max . '}$/us', $v)) {
        throw new BankError("$label en fazla $max karakter olabilir.");
    }
    return strtr($v, ['’' => "'", '‘' => "'"]);
}

function bank_place(array $x): array
{
    $g = $x['grade'] ?? null;
    $u = $x['unit'] ?? null;
    if (!is_int($g) || !is_int($u) || $g < 1 || $g > 12 || $u < 1 || $u > 99) {
        throw new BankError('Sınıf 1-12, ünite 1-99 arasında olmalı.');
    }
    return [$g, $u];
}

/** Panelden gelen kaydı denetler ve yalnız bilinen alanları bırakır. */
function bank_clean(mixed $x): array
{
    if (!is_array($x)) {
        throw new BankError('Kayıt okunamadı.');
    }
    $kind = $x['kind'] ?? '';
    if ($kind !== 'word' && $kind !== 'sentence') {
        throw new BankError('Kayıt türü kelime ya da cümle olmalı.');
    }
    [$grade, $unit] = bank_place($x);
    $types = $kind === 'word' ? BANK_WORD_TYPES : BANK_SENTENCE_TYPES;
    $out = [
        'kind' => $kind, 'grade' => $grade, 'unit' => $unit,
        'en' => bank_text($x['en'] ?? '', 'İngilizcesi', 160), 'tr' => bank_text($x['tr'] ?? '', 'Türkçesi', 160),
        'type' => in_array($x['type'] ?? '', $types, true) ? $x['type'] : ($kind === 'word' ? 'other' : 'statement'),
        'group' => bank_text($x['group'] ?? '', 'Grup', 60, false),
        'origin' => ($x['origin'] ?? '') === 'meb' ? 'meb' : (($x['origin'] ?? '') === 'added' ? 'added' : 'teacher'),
        'approved' => ($x['approved'] ?? false) === true, 'deleted' => ($x['deleted'] ?? false) === true,
    ];
    if ($kind === 'word') {
        $emoji = bank_text($x['emoji'] ?? '', 'Emoji', 16, false);
        $alt = [];
        foreach (is_array($x['alt'] ?? null) ? array_slice($x['alt'], 0, 8) : [] as $a) {
            $a = bank_text($a, 'Diğer yazım', 160, false);
            if ($a !== '') {
                $alt[] = $a;
            }
        }
        $out += ($emoji !== '' ? ['emoji' => $emoji] : []) + ($alt ? ['alt' => $alt] : []);
    } else {
        $reply = bank_text($x['reply'] ?? '', 'Cevap', 160, false);
        $replyTr = bank_text($x['replyTr'] ?? '', 'Cevabın Türkçesi', 160, false);
        if (($reply === '') !== ($replyTr === '')) {
            throw new BankError('Cevabın İngilizcesini ve Türkçesini birlikte yazın.');
        }
        $out += $reply !== '' ? ['reply' => $reply, 'replyTr' => $replyTr] : [];
    }
    return $out;
}

/** Değişiklikleri kilit altında okur, $edit ile değiştirir, yedekler ve yazar. */
function bank_edit(callable $edit): mixed
{
    return bank_locked(static function () use ($edit) {
        $changes = bank_changes();
        $result = $edit($changes);
        $changes['rev'] = (int) ($changes['rev'] ?? 0) + 1;
        $dir = bank_dir();
        $file = $dir . '/changes.json';
        $backups = glob($dir . '/backup-*.json') ?: [];
        sort($backups);
        // Saatte en çok bir yedek; en yeni 30 yedek kalır.
        if (is_file($file) && (!$backups || filemtime(end($backups)) < time() - 3600)) {
            @copy($file, $dir . '/backup-' . date('Ymd-His') . '.json');
            foreach (array_slice($backups, 0, max(0, count($backups) + 1 - BANK_BACKUPS)) as $old) {
                @unlink($old);
            }
        }
        // Boş diziler JSON'da nesne kalsın; okuyan kod için fark etmez, dosya tutarlı olur.
        bank_write($file, bank_json(['schema' => 1, 'rev' => $changes['rev'], 'items' => (object) $changes['items'], 'units' => (object) $changes['units'],
            'world' => (object) ($changes['world'] ?? [])]));
        return $result;
    });
}

// ---- Parola ----

function bank_secret_read(string $name): ?array
{
    $file = bank_dir() . '/' . $name;
    if (!is_file($file)) {
        return null;
    }
    $data = json_decode(substr((string) file_get_contents($file), strlen(BANK_GUARD)), true);
    if (!is_array($data)) {
        throw new BankError("$name okunamadı.", 500);
    }
    return $data;
}

function bank_secret_write(string $name, array $data): void
{
    bank_write(bank_ready_dir() . '/' . $name, BANK_GUARD . bank_json($data));
}

function bank_set_password(mixed $password): void
{
    if (!is_string($password) || strlen($password) < 8 || strlen($password) > 72) {
        throw new BankError('Parola en az 8, en çok 72 karakter olmalı.');
    }
    // Yeni anahtar, başka cihazlardaki eski girişleri de kapatır.
    bank_secret_write('auth.php', ['hash' => password_hash($password, PASSWORD_DEFAULT), 'key' => bin2hex(random_bytes(32))]);
}

/**
 * İstek sunucunun çalıştığı cihazdan mı geliyor? Cloudflare tüneli de 127.0.0.1'den bağlanır;
 * o yüzden adres satırı localhost olmalı ve hiçbir vekil başlığı bulunmamalı.
 */
function bank_is_local(array $server): bool
{
    foreach (['HTTP_CF_RAY', 'HTTP_CF_VISITOR', 'HTTP_CF_CONNECTING_IP', 'HTTP_CF_IPCOUNTRY', 'HTTP_CDN_LOOP', 'HTTP_FORWARDED',
        'HTTP_VIA', 'HTTP_X_FORWARDED_FOR', 'HTTP_X_FORWARDED_HOST', 'HTTP_X_FORWARDED_PROTO', 'HTTP_X_REAL_IP'] as $h) {
        if (isset($server[$h])) {
            return false;
        }
    }
    return in_array($server['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)
        && preg_match('/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i', $server['HTTP_HOST'] ?? '') === 1;
}

/** Barındırma hizmetinde ilk parola için: dosyayı yalnız sitenin sahibi (FTP / dosya yöneticisi) okuyabilir. */
function bank_setup_code(): string
{
    $data = bank_secret_read('kurulum-kodu.php');
    if (!is_string($data['kod'] ?? null)) {
        $data = ['kod' => strtoupper(bin2hex(random_bytes(5)))];
        bank_secret_write('kurulum-kodu.php', $data);
    }
    return $data['kod'];
}

/** Yanlış denemeleri sayar: 10 dakikada 20 yanlıştan sonra bekletir. */
function bank_guess(callable $check): void
{
    bank_locked(static function () use ($check) {
        $file = bank_dir() . '/guesses.json';
        $recent = array_values(array_filter(
            (array) json_decode(is_file($file) ? (string) file_get_contents($file) : '[]', true),
            static fn($t) => is_int($t) && $t > time() - 600
        ));
        if (count($recent) >= 20) {
            throw new BankError('Çok fazla yanlış deneme oldu. 10 dakika sonra tekrar deneyin.', 429);
        }
        if (!$check()) {
            bank_write($file, bank_json([...$recent, time()]));
            throw new BankError('Parola ya da kod yanlış.', 403);
        }
        @unlink($file);
    });
}

function bank_token(array $auth, int $expires): string
{
    return $expires . '.' . hash_hmac('sha256', 'bank|' . $expires, $auth['key']);
}

function bank_logged_in(): bool
{
    $auth = bank_secret_read('auth.php');
    $cookie = $_COOKIE['word_bank'] ?? '';
    return $auth && is_string($cookie) && preg_match('/^(\d{10})\.[0-9a-f]{64}$/D', $cookie, $m)
        && (int) $m[1] > time() && hash_equals(bank_token($auth, (int) $m[1]), $cookie);
}

function bank_cookie(bool $login): void
{
    $expires = $login ? time() + 30 * 86400 : 1;
    setcookie('word_bank', $login ? bank_token(bank_secret_read('auth.php'), $expires) : '', [
        // Sürüm klasörü her güncellemede değişir; giriş bozulmasın diye yol "/".
        'expires' => $expires, 'path' => '/', 'httponly' => true, 'samesite' => 'Strict',
        'secure' => ($_SERVER['HTTPS'] ?? 'off') !== 'off' && ($_SERVER['HTTPS'] ?? '') !== ''
            || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https'
            || str_contains($_SERVER['HTTP_CF_VISITOR'] ?? '', '"https"'),
    ]);
}
