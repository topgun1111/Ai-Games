<?php
declare(strict_types=1);

/**
 * Pin sırası (AG-102): site Pinterest'e günde en çok 3 yeni pin verir; hız panelden seçilir (AG-105). Bkz. docs/PINTEREST.md
 * Pinler pins/pins.json içindedir. Öğretmenin seçimleri ve verilenler: data/word-bank/pins.php
 *   {on: [pano], out: {pin: zaman}, skip: [pin], first: [pin], day: günde kaç pin}
 * Pin, akış okununca ya da panel açılınca verilir; uzun aradan sonra da bir günde verilen sayı aşılmaz.
 */
require_once __DIR__ . '/site.php';
require_once dirname(__DIR__) . '/bank/lib.php';

const PIN_SPEEDS = [1, 3, 5];    // günde kaç pin; seçilmemişse 3
const PIN_GAP = 86400 - 3600;   // bir "gün" (bir saat pay: Pinterest her gün tam aynı saatte gelmez)
const PIN_SAME_PAGE = 3 * 86400; // aynı sayfaya giden iki pin arası

/** @return array{string,string,string,string} pano adı, dil, tanıtım, bağlantı */
function pin_board(string $board): array
{
    $g = (int) $board;
    return match ($board) {
        'games' => ['English Games for Kids', 'en', 'Free online games for learning English: words, listening and sentences.', ''],
        'reading' => ['English Reading for Kids', 'en', 'Free reading cards and reading games for children who learn English.', 'topics/reading-sentences/'],
        'worksheets' => ['English Worksheets for Kids', 'en', 'Free printable English worksheets and flashcards for children who learn English.', 'worksheets/'],
        default => ["$g. Sınıf İngilizce", 'tr', "$g. sınıf İngilizce kelime kartları ve çalışma kâğıtları, ücretsiz PDF.", 'turkiye/kartlar/'],
    };
}

/** @return array<string,array<string,mixed>> pin adı => pin, listedeki sırayla */
function pins_all(): array
{
    $data = json_decode((string) @file_get_contents(dirname(__DIR__) . '/pins/pins.json'), true);
    return array_column(is_array($data['pins'] ?? null) ? $data['pins'] : [], null, 'id');
}

function pins_state(): array
{
    return (bank_secret_read('pins.php') ?? []) + ['on' => [], 'out' => [], 'skip' => [], 'first' => [], 'day' => 3];
}

/** Sıradaki pin. Önce öne alınanlar; sonra en uzun süredir pin almayan pano. Aynı sayfaya giden pinler ayrı günlere düşer. */
function pins_next(array $pins, array $state, int $now): ?string
{
    $page = static fn(array $p): string => strtok($p['link'], '?#');
    $pages = $last = [];
    foreach ($state['out'] as $id => $time) {
        if (isset($pins[$id])) {
            $p = $pins[$id];
            $pages[$page($p)] = max($pages[$page($p)] ?? 0, $time);
            $last[$p['board']] = max($last[$p['board']] ?? 0, $time);
        }
    }
    $free = array_filter($pins, static fn(array $p): bool => in_array($p['board'], $state['on'], true) && !isset($state['out'][$p['id']])
        && !in_array($p['id'], $state['skip'], true) && $now - ($pages[$page($p)] ?? 0) >= PIN_SAME_PAGE - 7200);
    foreach ($state['first'] as $id) {
        if (isset($free[$id])) {
            return $id;
        }
    }
    uasort($free, static fn(array $a, array $b): int => ($last[$a['board']] ?? 0) <=> ($last[$b['board']] ?? 0)); // sıralama kararlıdır: pano içinde liste sırası kalır
    return array_key_first($free);
}

function pins_give(array $state, string $id, int $now): array
{
    $state['out'][$id] = $now;
    $state['first'] = array_values(array_diff($state['first'], [$id]));
    return $state;
}

/** Son bir günde verilenler sınırın altındaysa sınıra kadar pin verir. */
function pins_day(array $pins, array $state, int $now): array
{
    $left = $state['on'] ? $state['day'] - count(array_filter($state['out'], static fn(int $t): bool => $now - $t < PIN_GAP)) : 0;
    while ($left-- > 0 && ($id = pins_next($pins, $state, $now)) !== null) {
        $state = pins_give($state, $id, $now);
    }
    return $state;
}

/** Günü geldiyse pinleri verir. Kayıt yazılamazsa akış eskisi gibi kalır. */
function pins_tick(?int $now = null): array
{
    $now ??= time();
    try {
        $pins = pins_all();
        $state = pins_state();
        if (pins_day($pins, $state, $now) === $state) {
            return $state;
        }
        return bank_locked(static function () use ($now, $pins) {
            $old = pins_state();
            $state = pins_day($pins, $old, $now);
            if ($state !== $old) {
                bank_secret_write('pins.php', $state);
            }
            return $state;
        });
    } catch (BankError) {
        return pins_state();
    }
}

/** Gelecek pinler ve tahmini günleri; gerçek sırayla aynı kuralla hesaplanır. @return array<string,int> */
function pins_plan(array $pins, array $state, int $now): array
{
    $plan = [];
    $recent = array_values($state['out']);
    rsort($recent);
    $t = max($now, ($recent[$state['day'] - 1] ?? 0) + 86400); // sınır dolduysa en eskisinin günü geçince
    for ($i = 0; $i < 1000 && $state['on']; $i++, $t += 86400) {
        $new = pins_day($pins, $state, $t);
        if ($new['out'] !== $state['out']) {
            $plan += array_diff_key($new['out'], $state['out']);
            $state = $new;
        } elseif (!array_filter($pins, static fn(array $p): bool => in_array($p['board'], $state['on'], true) && !isset($state['out'][$p['id']]) && !in_array($p['id'], $state['skip'], true))) {
            break;
        }
    }
    return $plan;
}

/** Panelin düğmeleri. Pano başlayınca ilk pini hemen verilir: Pinterest boş akışı bağlamaz. */
function pins_change(string $do, string $what, ?int $now = null): void
{
    $now ??= time();
    bank_locked(static function () use ($do, $what, $now) {
        $pins = pins_all();
        $s = pins_state();
        $board = in_array($what, array_column($pins, 'board'), true);
        $waiting = isset($pins[$what]) && !isset($s['out'][$what]);
        if ($do === 'start' && $board) {
            $s['on'] = array_values(array_unique([...$s['on'], $what]));
            if (!array_filter(array_keys($s['out']), static fn($id): bool => ($pins[$id]['board'] ?? '') === $what) && ($id = pins_shown($what, $pins, $s)) ) {
                $s = pins_give($s, array_key_first($id), $now);
            }
        } elseif ($do === 'stop' && $board) {
            $s['on'] = array_values(array_diff($s['on'], [$what]));
        } elseif ($do === 'stop' && $what === 'all') {
            $s['on'] = [];
        } elseif ($do === 'speed' && in_array((int) $what, PIN_SPEEDS, true)) {
            $s['day'] = (int) $what;
        } elseif ($do === 'skip' && $waiting) {
            $s['skip'] = array_values(array_unique([...$s['skip'], $what]));
            $s['first'] = array_values(array_diff($s['first'], [$what]));
        } elseif ($do === 'back' && $waiting) {
            $s['skip'] = array_values(array_diff($s['skip'], [$what]));
        } elseif ($do === 'first' && $waiting) {
            $s['skip'] = array_values(array_diff($s['skip'], [$what]));
            $s['first'] = [$what, ...array_values(array_diff($s['first'], [$what]))];
        } else {
            throw new BankError('Bu düğme artık geçerli değil. Sayfayı yenileyin.');
        }
        bank_secret_write('pins.php', $s);
    });
}

/** Panonun akışında görünen pinler, pin => zaman, en yeni üstte. Başlamamış pano yalnız ilk pinini gösterir; Pinterest böylece akışı bağlayabilir. */
function pins_shown(string $board, array $pins, array $state): array
{
    $own = array_filter($pins, static fn(array $p): bool => $p['board'] === $board);
    $out = array_intersect_key($state['out'], $own);
    if (!$out) {
        foreach ($own as $id => $p) {
            if (!in_array($id, $state['skip'], true)) {
                return [$id => (int) strtotime($p['date'])];
            }
        }
    }
    arsort($out);
    return $out;
}
