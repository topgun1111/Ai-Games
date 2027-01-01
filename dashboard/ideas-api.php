<?php
declare(strict_types=1);
require __DIR__ . '/ideas-lib.php';

/**
 * GET ?copy=1 : şifreli kopya, herkese açık (GitHub alır; aynısı orada da herkese açıktır).
 * POST {"action": "load" | "save" | "password"} ve "X-Word-Bank: 1" başlığı: fikir haritası. Panel girişi ister.
 */
header('Content-Type: application/json; charset=UTF-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');
try {
    if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
        $copy = isset($_GET['copy']) ? bank_secret_read('ideas-copy.php') : null;
        if (!$copy) {
            throw new BankError('Kopya yok.', 404);
        }
        echo bank_json($copy);
        exit;
    }
    if (($_SERVER['HTTP_X_WORD_BANK'] ?? '') !== '1') {
        throw new BankError('İstek kabul edilmedi.', 403);
    }
    if (!bank_logged_in()) {
        throw new BankError('Giriş süresi doldu.', 401);
    }
    $in = json_decode((string) file_get_contents('php://input', false, null, 0, 6000000), true);
    $out = match ($in['action'] ?? '') {
        'load' => ideas_read(),
        'save' => ideas_save($in['rev'] ?? null, $in['nodes'] ?? null),
        'password' => (static function () use ($in) { ideas_copy_password($in['password'] ?? null); return ['ok' => true]; })(),
        default => throw new BankError('Bilinmeyen istek.'),
    };
    echo bank_json($out + ['copy' => bank_secret_read('ideas-copy.php')['iv'] ?? '']);
} catch (BankError $e) {
    http_response_code($e->status);
    echo bank_json(['error' => $e->getMessage()]);
}
