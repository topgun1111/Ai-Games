<?php
declare(strict_types=1);

/**
 * Fikir haritasının kaydı (AG-097). Bkz. docs/DASHBOARD.md
 *   data/word-bank/ideas.php          : {rev, at, nodes: [{id, parent, text, note, priority, status}]}; web'den açılsa da boş görünür
 *   data/word-bank/ideas-GGGGAAGG.php : o günün ilk değişikliğinden önceki hâli, en yeni 30 gün
 *   data/word-bank/ideas-key.php      : şifreli kopyanın anahtarı (kopya şifresinin kendisi saklanmaz)
 *   data/word-bank/ideas-copy.php     : şifreli kopya; GitHub bunu alır (.github/workflows/notes-copy.yml)
 * Depo herkese açıktır: fikirler depoya yalnız şifrelenmiş olarak girer.
 */
require_once dirname(__DIR__) . '/bank/lib.php';

const IDEA_STATUS = ['idea', 'doing', 'done'];
const IDEA_LIMIT = 1000;
const COPY_ROUNDS = 600000;

function ideas_read(): array
{
    return bank_secret_read('ideas.php') ?? ['rev' => 0, 'at' => 0, 'nodes' => []];
}

function idea_text(mixed $v, int $max, bool $lines = false): string
{
    if (!is_string($v) || !preg_match('/^.{0,' . $max . '}$/Dus', $v)) {
        throw new BankError("Yazı en fazla $max karakter olabilir.");
    }
    return trim(preg_replace($lines ? '/[^\P{Cc}\n]+/u' : '/[\p{Cc}\s]+/u', $lines ? '' : ' ', $v) ?? '');
}

/** Yalnız bilinen alanlar kalır; her fikrin üstü listede olmalı ve kendi altına bağlanmamalı. */
function ideas_clean(mixed $nodes): array
{
    if (!is_array($nodes) || count($nodes) > IDEA_LIMIT) {
        throw new BankError('Haritada en çok ' . IDEA_LIMIT . ' fikir olabilir.');
    }
    $out = [];
    foreach ($nodes as $n) {
        $id = $n['id'] ?? null;
        if (!is_string($id) || !preg_match('/^[a-z0-9]{6,16}$/D', $id) || isset($out["_$id"])) {
            throw new BankError('Fikir okunamadı.');
        }
        $text = idea_text($n['text'] ?? '', 120);
        if ($text === '') {
            throw new BankError('Fikrin adı boş olamaz.');
        }
        $out["_$id"] = ['id' => $id, 'parent' => is_string($n['parent'] ?? null) ? $n['parent'] : '', 'text' => $text, 'note' => idea_text($n['note'] ?? '', 2000, true),
            'priority' => in_array($n['priority'] ?? 0, [1, 2, 3], true) ? $n['priority'] : 0,
            'status' => in_array($n['status'] ?? '', IDEA_STATUS, true) ? $n['status'] : 'idea'];
    }
    foreach ($out as $n) {
        for ($up = $n['parent'], $i = 0; $up !== ''; $up = $out["_$up"]['parent'], $i++) {
            if (!isset($out["_$up"]) || $i > count($out)) {
                throw new BankError('Bir fikrin bağlı olduğu dal bulunamadı.');
            }
        }
    }
    return array_values($out);
}

function ideas_save(mixed $rev, mixed $nodes): array
{
    $nodes = ideas_clean($nodes);
    return bank_locked(static function () use ($rev, $nodes) {
        $old = ideas_read();
        if ($rev !== $old['rev']) {
            return ['conflict' => true] + $old;
        }
        $backup = 'ideas-' . date('Ymd') . '.php';
        if ($old['rev'] && !is_file(bank_dir() . "/$backup")) {
            bank_secret_write($backup, $old);
            $all = glob(bank_dir() . '/ideas-[0-9]*.php') ?: [];
            sort($all);
            foreach (array_slice($all, 0, -30) as $f) {
                @unlink($f);
            }
        }
        $new = ['rev' => $old['rev'] + 1, 'at' => time(), 'nodes' => $nodes];
        bank_secret_write('ideas.php', $new);
        ideas_copy($new);
        return ['rev' => $new['rev']];
    });
}

/** Kopyayı AES-256-GCM ile şifreler. Tarayıcı ve scripts/open-notes.mjs aynı yolla açar. */
function ideas_copy(array $ideas): void
{
    $key = bank_secret_read('ideas-key.php');
    if (!$key) {
        return;
    }
    $iv = random_bytes(12);
    $data = openssl_encrypt(bank_json($ideas), 'aes-256-gcm', base64_decode($key['key']), OPENSSL_RAW_DATA, $iv, $tag);
    if ($data === false) {
        throw new BankError('Şifreli kopya hazırlanamadı.', 500);
    }
    bank_secret_write('ideas-copy.php', ['v' => 1, 'rounds' => COPY_ROUNDS, 'salt' => $key['salt'], 'iv' => base64_encode($iv), 'data' => base64_encode($data . $tag)]);
}

/** Kopya herkese açık yerde durduğu için şifresi uzun olmalı ve panel şifresinden ayrı olmalı. */
function ideas_copy_password(mixed $password): void
{
    if (!extension_loaded('openssl')) {
        throw new BankError('Bu sunucuda şifreleme eklentisi (openssl) kapalı.', 500);
    }
    if (!is_string($password) || strlen($password) < 16 || strlen($password) > 200) {
        throw new BankError('Kopya şifresi en az 16 karakter olmalı.');
    }
    if (password_verify($password, (string) (bank_secret_read('auth.php')['hash'] ?? ''))) {
        throw new BankError('Kopya şifresi panel şifresiyle aynı olamaz.');
    }
    $salt = random_bytes(16);
    $key = hash_pbkdf2('sha256', $password, $salt, COPY_ROUNDS, 32, true);
    bank_locked(static function () use ($salt, $key) {
        bank_secret_write('ideas-key.php', ['salt' => base64_encode($salt), 'key' => base64_encode($key)]);
        ideas_copy(ideas_read());
    });
}
