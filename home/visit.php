<?php
declare(strict_types=1);

/** Sayfadaki küçük kodun (home/visit.js) gönderdiği ziyareti yazar. Kurallar: home/visits.php. Cevap her zaman boştur. */
require __DIR__ . '/visits.php';
http_response_code(204);
header('Cache-Control: no-store');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST' || !in_array($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin', ['same-origin', ''], true)) {
    exit;
}
$in = json_decode((string) file_get_contents('php://input', false, null, 0, 1000), true);
if (is_array($in)) {
    try {
        visit_add($in, $_SERVER, time());
    } catch (Throwable $e) {
        error_log('visit: ' . $e->getMessage());
    }
}
