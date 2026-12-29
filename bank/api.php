<?php
declare(strict_types=1);

/**
 * OYUNLAR İÇİN (herkese açık, yalnız okur):
 *   api.php?grade=2&unit=1   -> o ünitenin onaylı kelime ve cümleleri
 *   api.php?grade=2          -> sınıfın bütün üniteleri
 *   api.php?list=1           -> ünite seçimi için: üniteler ve kayıt sayıları (kelimeler gelmez)
 *   ...&drafts=1             -> onay bekleyenler de gelir (deneme için)
 *   api.php?world=1          -> dünya kelime havuzunda gizlenen kayıtlar (havuzun kendisi: world/words.json)
 *
 * PANEL İÇİN: POST, JSON gövde {"action": "..."} ve "X-Word-Bank: 1" başlığı. Şifre ister.
 */

require __DIR__ . '/lib.php';

function out(array $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=UTF-8');
    header('X-Content-Type-Options: nosniff');
    echo bank_json($data);
    exit;
}

function public_read(): never
{
    $number = static function (string $name, int $max): ?int {
        $v = $_GET[$name] ?? null;
        if ($v === null) {
            return null;
        }
        if (!is_string($v) || !preg_match('/^[1-9]\d?$/D', $v) || (int) $v > $max) {
            throw new BankError("$name geçersiz.");
        }
        return (int) $v;
    };
    if (($_GET['world'] ?? '') === '1') {
        header('Cache-Control: no-cache');
        out(['schema' => 1, 'hidden' => bank_world_hidden(bank_changes())]);
    }
    $grade = $number('grade', 12);
    $unit = $number('unit', 99);
    $drafts = ($_GET['drafts'] ?? '') === '1';
    $list = ($_GET['list'] ?? '') === '1';
    $changes = bank_changes();
    $seedTimes = array_map('filemtime', bank_seed_files());
    $etag = '"' . md5(bank_json([$changes['rev'], (int) @filemtime(bank_dir() . '/changes.json'), $seedTimes, (int) @filemtime(__DIR__ . '/approved.json'), $grade, $unit, $drafts, $list, 3])) . '"';
    header('Cache-Control: no-cache');
    header('ETag: ' . $etag);
    if (trim((string) ($_SERVER['HTTP_IF_NONE_MATCH'] ?? '')) === $etag) {
        http_response_code(304);
        exit;
    }
    $bank = bank_all($changes);
    $units = [];
    foreach ($bank['units'] as $key => $u) {
        if (($grade === null || $u['grade'] === $grade) && ($unit === null || $u['unit'] === $unit)) {
            $units[$key] = array_diff_key($u, ['seed' => 1, 'source' => 1, 'at' => 1]) + ['words' => [], 'sentences' => []];
        }
    }
    foreach ($bank['items'] as $id => $x) {
        $key = $x['grade'] . '-' . $x['unit'];
        if (!isset($units[$key]) || $x['deleted'] || (!$x['approved'] && !$drafts)) {
            continue;
        }
        $public = ['id' => (string) $id] + array_intersect_key($x, array_flip(['en', 'tr', 'type', 'group', 'emoji', 'alt', 'reply', 'replyTr']));
        if ($drafts) {
            $public['approved'] = $x['approved'];
        }
        $units[$key][$x['kind'] === 'word' ? 'words' : 'sentences'][] = $public;
    }
    if ($list) {
        $units = array_map(static fn($u) => ['grade' => $u['grade'], 'unit' => $u['unit'], 'name' => $u['name'], 'nameTr' => $u['nameTr'],
            'words' => count($u['words']), 'sentences' => count($u['sentences'])], $units);
    }
    out(['schema' => 1, 'rev' => $changes['rev'], 'units' => array_values($units)]);
}

function ids(array $in): array
{
    $ids = $in['ids'] ?? null;
    if (!is_array($ids) || !$ids || count($ids) > 5000 || array_filter($ids, static fn($i) => !is_string($i))) {
        throw new BankError('Önce kayıt seçin.');
    }
    return $ids;
}

/** Değişecek kaydın bugünkü tam hâli (müfredat kaydı da olsa). */
function current_item(array $bank, string $id): array
{
    $x = $bank['items'][$id] ?? throw new BankError('Kayıt bulunamadı. Sayfayı yenileyin.', 404);
    return array_diff_key($x, ['seed' => 1, 'changed' => 1, 'edited' => 1, 'id' => 1]);
}

function need_unit(array $bank, array $x): void
{
    if (!isset($bank['units'][$x['grade'] . '-' . $x['unit']])) {
        throw new BankError("{$x['grade']}. sınıfta {$x['unit']}. ünite yok. Önce üniteyi ekleyin.");
    }
}

function snapshot(): array
{
    $changes = bank_changes();
    $bank = bank_all($changes);
    $items = [];
    foreach ($bank['items'] as $id => $x) {
        $items[] = ['id' => (string) $id] + $x;
    }
    return ['rev' => $changes['rev'], 'grades' => (object) $bank['grades'], 'units' => array_values($bank['units']), 'items' => $items];
}

function admin(array $in): never
{
    $action = $in['action'] ?? '';
    $auth = bank_secret_read('auth.php');

    if ($action === 'forgot') { // Hem ilk şifre hem unutulan şifre için
        $site = bank_mail_site($_SERVER) ?? throw new BankError('Bu adresten e-posta gönderilemiyor. Sunucudaki data/word-bank/auth.php dosyasını silin, panel yeni şifre ister; kelimeler etkilenmez.', 409);
        bank_reset_send($site);
        out(['ok' => true, 'email' => $site['email']]);
    }
    if ($action === 'new-password') {
        bank_reset_use($in['token'] ?? null, $in['password'] ?? null);
        bank_cookie(true);
        out(['ok' => true]);
    }
    if ($action === 'setup') {
        if ($auth) {
            throw new BankError('Şifre zaten belirlenmiş.', 409);
        }
        if (!bank_is_local($_SERVER)) {
            $code = strtoupper(trim(is_string($in['code'] ?? null) ? $in['code'] : ''));
            bank_guess(static fn() => hash_equals(bank_setup_code(), $code), 'Kurulum kodu yanlış.');
        }
        bank_set_password($in['password'] ?? null);
        @unlink(bank_dir() . '/kurulum-kodu.php');
        bank_cookie(true);
        out(['ok' => true]);
    }
    if (!$auth) {
        $local = bank_is_local($_SERVER);
        if (!$local) {
            bank_locked('bank_setup_code');
        }
        throw new BankError($local ? '' : (bank_mail_site($_SERVER) ? 'mail' : 'code'), 401, 'setup');
    }
    if ($action === 'login') {
        bank_guess(static fn() => is_string($in['password'] ?? null) && password_verify($in['password'], $auth['hash']));
        bank_cookie(true);
        out(['ok' => true]);
    }
    if (!bank_logged_in()) {
        throw new BankError('', 401, 'login');
    }

    $now = time();
    switch ($action) {
        case 'all':
            out(snapshot());
        case 'logout':
            bank_cookie(false);
            out(['ok' => true]);
        case 'password':
            bank_guess(static fn() => is_string($in['old'] ?? null) && password_verify($in['old'], $auth['hash']));
            bank_set_password($in['password'] ?? null);
            bank_cookie(true);
            out(['ok' => true]);

        case 'save': // Bir ya da çok kayıt ekler / düzenler. id yoksa yeni kayıttır.
            $list = $in['items'] ?? null;
            if (!is_array($list) || !$list || count($list) > 1000) {
                throw new BankError('Kaydedilecek satır yok.');
            }
            out(bank_edit(static function (array &$changes) use ($list, $now): array {
                $bank = bank_all($changes);
                $saved = [];
                foreach ($list as $raw) {
                    $x = bank_clean($raw);
                    need_unit($bank, $x);
                    $id = $raw['id'] ?? null;
                    if ($id === null) {
                        $id = 'own-' . bin2hex(random_bytes(6));
                    } else {
                        $x['origin'] = current_item($bank, is_string($id) ? $id : '')['origin'];
                    }
                    $changes['items'][$id] = $x + ['at' => $now];
                    $saved[] = $id;
                }
                return ['ok' => true, 'ids' => $saved];
            }));

        case 'set': // Toplu işlem: onay, silme / geri alma, başka üniteye taşıma.
            $ids = ids($in);
            $set = is_array($in['set'] ?? null) ? $in['set'] : [];
            $new = [];
            foreach (['approved', 'deleted'] as $f) {
                if (is_bool($set[$f] ?? null)) {
                    $new[$f] = $set[$f];
                }
            }
            if (isset($set['grade']) || isset($set['unit'])) {
                [$new['grade'], $new['unit']] = bank_place($set);
            }
            if (!$new) {
                throw new BankError('Yapılacak işlem belirtilmedi.');
            }
            out(bank_edit(static function (array &$changes) use ($ids, $new, $now): array {
                $bank = bank_all($changes);
                foreach ($ids as $id) {
                    $x = $new + current_item($bank, $id);
                    need_unit($bank, $x);
                    $changes['items'][$id] = ['at' => $now] + $x;
                }
                return ['ok' => true];
            }));

        case 'reset': // Müfredat kaydını ilk hâline döndürür (onayı da müfredattaki hâline döner; bkz. approved.json).
            $ids = ids($in);
            out(bank_edit(static function (array &$changes) use ($ids): array {
                $bank = bank_all($changes);
                foreach ($ids as $id) {
                    current_item($bank, $id);
                    if (!$bank['items'][$id]['seed']) {
                        throw new BankError('Bu kayıt sizin eklediğiniz bir kayıt; ilk hâli yok.');
                    }
                    unset($changes['items'][$id]);
                }
                return ['ok' => true];
            }));

        case 'world': // Dünya havuzu: gizlenenler
            out(['hidden' => bank_world_hidden(bank_changes())]);

        case 'world-set': // Havuzdaki kaydı oyunlardan gizler ya da geri açar.
            $ids = ids($in);
            $hidden = $in['hidden'] ?? null;
            if (!is_bool($hidden) || array_diff($ids, bank_world_ids())) {
                throw new BankError('Kayıt bulunamadı. Sayfayı yenileyin.', 404);
            }
            out(bank_edit(static function (array &$changes) use ($ids, $hidden, $now): array {
                foreach ($ids as $id) {
                    $changes['world'][$id] = ['hidden' => $hidden, 'at' => $now];
                }
                return ['ok' => true];
            }));

        case 'unit':
            [$g, $u] = bank_place($in);
            $unit = ['grade' => $g, 'unit' => $u, 'name' => bank_text($in['name'] ?? '', 'Ünite adı', 80), 'nameTr' => bank_text($in['nameTr'] ?? '', 'Türkçe adı', 80, false)];
            $isNew = ($in['new'] ?? false) === true;
            out(bank_edit(static function (array &$changes) use ($unit, $g, $u, $isNew, $now): array {
                if ($isNew && isset(bank_all($changes)['units']["$g-$u"])) {
                    throw new BankError("$g. sınıfta $u. ünite zaten var.");
                }
                $changes['units']["$g-$u"] = $unit + ['at' => $now];
                return ['ok' => true];
            }));

        case 'unit-delete':
            [$g, $u] = bank_place($in);
            out(bank_edit(static function (array &$changes) use ($g, $u): array {
                $bank = bank_all($changes);
                $unit = $bank['units']["$g-$u"] ?? throw new BankError('Ünite bulunamadı.', 404);
                if ($unit['seed']) {
                    throw new BankError('Müfredat ünitesi silinemez; adını değiştirebilirsiniz.');
                }
                foreach ($bank['items'] as $x) {
                    if ($x['grade'] === $g && $x['unit'] === $u) {
                        throw new BankError('Ünitede kayıt var (silinenler dahil). Önce başka üniteye taşıyın.');
                    }
                }
                unset($changes['units']["$g-$u"]);
                return ['ok' => true];
            }));

        case 'export':
            out(['format' => 'word-bank', 'date' => date('c'), 'changes' => (static function () {
                $c = bank_changes();
                return ['items' => (object) $c['items'], 'units' => (object) $c['units'], 'world' => (object) $c['world']];
            })()]);

        case 'import': // Başka cihazdan gelen dosya. Aynı kayıt iki yerde varsa son düzenlenen kalır.
            $file = $in['file'] ?? null;
            if (!is_array($file) || ($file['format'] ?? '') !== 'word-bank' || !is_array($file['changes']['items'] ?? null) || !is_array($file['changes']['units'] ?? null)) {
                throw new BankError('Bu dosya bir kelime bankası yedeği değil.');
            }
            out(bank_edit(static function (array &$changes) use ($file, $now): array {
                $at = static fn(array $x): int => is_int($x['at'] ?? null) ? min($x['at'], $now) : 0;
                foreach ($file['changes']['units'] as $u) {
                    [$g, $n] = bank_place(is_array($u) ? $u : []);
                    if (!isset($changes['units']["$g-$n"]) || $at($u) > $at($changes['units']["$g-$n"])) {
                        $changes['units']["$g-$n"] = ['grade' => $g, 'unit' => $n, 'name' => bank_text($u['name'] ?? '', 'Ünite adı', 80),
                            'nameTr' => bank_text($u['nameTr'] ?? '', 'Türkçe adı', 80, false), 'at' => $at($u)];
                    }
                }
                $bank = bank_all($changes);
                $count = 0;
                foreach ($file['changes']['items'] as $id => $x) {
                    if (!preg_match('/^(?:g\d{1,2}u\d{1,2}-[ws]\d{2,3}|own-[0-9a-f]{12})$/D', (string) $id)) {
                        throw new BankError('Yedekte tanınmayan bir kayıt var; hiçbir şey değiştirilmedi.');
                    }
                    $clean = bank_clean($x);
                    need_unit($bank, $clean);
                    if (!isset($changes['items'][$id]) || $at($x) > $at($changes['items'][$id])) {
                        $changes['items'][$id] = $clean + ['at' => $at($x)];
                        $count++;
                    }
                }
                foreach (is_array($file['changes']['world'] ?? null) ? $file['changes']['world'] : [] as $id => $x) {
                    if (!preg_match('/^[a-z0-9][a-z0-9-]{0,79}$/D', (string) $id) || !is_bool($x['hidden'] ?? null)) {
                        throw new BankError('Yedekte tanınmayan bir kayıt var; hiçbir şey değiştirilmedi.');
                    }
                    if (!isset($changes['world'][$id]) || $at($x) > $at($changes['world'][$id])) {
                        $changes['world'][$id] = ['hidden' => $x['hidden'], 'at' => $at($x)];
                        $count++;
                    }
                }
                return ['ok' => true, 'count' => $count];
            }));
    }
    throw new BankError('Bilinmeyen işlem.');
}

try {
    if ($_SERVER['REQUEST_METHOD'] === 'GET' || $_SERVER['REQUEST_METHOD'] === 'HEAD') {
        public_read();
    }
    header('Cache-Control: no-store');
    // Özel başlık başka sitelerden gönderilemez; SameSite çerezle birlikte sahte istekleri engeller.
    if ($_SERVER['REQUEST_METHOD'] !== 'POST' || ($_SERVER['HTTP_X_WORD_BANK'] ?? '') !== '1') {
        throw new BankError('İstek reddedildi.', 405);
    }
    $in = json_decode((string) file_get_contents('php://input'), true, 16);
    admin(is_array($in) ? $in : throw new BankError('İstek okunamadı.'));
} catch (BankError $e) {
    out(['error' => $e->getMessage()] + ($e->state !== '' ? ['state' => $e->state] : []), $e->status);
} catch (Throwable $e) {
    error_log('word-bank: ' . $e->getMessage());
    out(['error' => 'Sunucuda beklenmeyen bir hata oldu.'], 500);
}
