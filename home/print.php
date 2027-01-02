<?php
declare(strict_types=1);

/**
 * Yazdırılabilir kartlar ve çalışma kâğıtları. Liste ve açıklamalar: print/print.json; PDF ve resimler: print/g4u4/
 *
 * turkiye/kartlar/                          -> bütün üniteler
 * turkiye/4-sinif/4-unite/kartlar/          -> kelime kartları;   ?pdf=ad PDF'i verir
 * turkiye/4-sinif/4-unite/calisma-kagidi/   -> çalışma kâğıdı;    ?pdf=ad PDF'i verir
 * turkiye/4-sinif/4-unite/dinleme/          -> dinleme sayfasındaki karekodun adresi; kayıt eklenene kadar üniteyi açar
 *
 * Uygulamalar yayında .pdf uzantısını kabul etmez; derleme PDF'leri .bin adıyla koyar, bu dosya PDF olarak gönderir.
 */
const PRINT_KINDS = ['kartlar' => 'Kartlar', 'calisma-kagidi' => 'Çalışma kâğıdı'];

/** @return array<string,array<string,mixed>> "4-4" => ünitenin dosyaları */
function print_units(): array
{
    static $all = null;
    $all ??= json_decode((string) @file_get_contents(dirname(__DIR__) . '/print/print.json'), true);
    return is_array($all) ? $all : [];
}

/** Ünitede bulunanlar: ['kartlar' => 'Kartlar', ...] */
function print_kinds(int $grade, int $unit): array
{
    return array_intersect_key(PRINT_KINDS, print_units()["$grade-$unit"] ?? []);
}

/** İstenen PDF varsa gönderir ve true döner. $name: inen dosyanın adının başı. */
function print_send(string $folder, string $name, array $set): bool
{
    $want = $_GET['pdf'] ?? null;
    foreach ($set['files'] as $f) {
        if ($want === $f['file'] && site()['media'] !== '') { // dosyalar ayrı depodaysa oraya yollar; bu adres hep aynı kalır
            header('Cache-Control: no-cache');
            header('Location: ' . media("$folder{$f['file']}.pdf"), true, 302);
            return true;
        }
        $file = dirname(__DIR__) . "/$folder{$f['file']}.bin";
        if ($want === $f['file'] && is_file($file)) {
            header('Content-Type: application/pdf');
            header('Content-Length: ' . filesize($file));
            header("Content-Disposition: inline; filename=\"$name{$f['file']}.pdf\"");
            header('Cache-Control: public, max-age=3600');
            header('X-Content-Type-Options: nosniff');
            readfile($file);
            return true;
        }
    }
    return false;
}

/** Resmin küçüğü: galeride görünür, asıl resim büyütülünce iner. */
function print_small(string $picture): string
{
    return preg_replace('/\.webp$/', '-kucuk.webp', $picture) ?? $picture;
}

/**
 * Bir PDF'in kutusu: adı, düğmesi ve sayfalarının galerisi. Küçük resme dokununca sayfa büyür (CSS :target; kod yok),
 * geri tuşu da kapatır.
 */
function print_pack(string $folder, string $about, array $f, bool $tr = true): void
{
    [$open, $pages, $larger, $shut, $back, $next] = $tr ? ['PDF aç', 'sayfalar', 'büyüt', 'Kapat', 'Önceki sayfa', 'Sonraki sayfa'] : ['Open PDF', 'pages', 'larger', 'Close', 'Previous page', 'Next page'];
    $id = $f['file'];
    $last = count($f['pages']);
    echo '<section class="pack" id="', e($id), '"><div class="what"><h2>', e($f['title']), '</h2><span>', e($f['text']), '</span></div><a class="pdf" href="?pdf=', e(rawurlencode($id)), '" aria-label="', e("{$f['title']}: $open"), "\">$open</a>\n<ul class=\"strip\" tabindex=\"0\" aria-label=\"", e("{$f['title']}: $pages"), "\">\n";
    foreach ($f['pages'] as $i => $p) {
        $n = $i + 1;
        echo "<li><a href=\"#", e("$id-$n"), '"><img src="', e(media($folder . print_small($p['picture']), base())), '" alt="', e("{$p['title']}, $larger"), '" width="360" height="509"', $i < 4 ? '' : ' loading="lazy"', '><strong>', e($p['title']), '</strong><span>', e($p['text']), "</span></a></li>\n";
    }
    echo "</ul>\n";
    foreach ($f['pages'] as $i => $p) {
        $n = $i + 1;
        $go = static fn(int $to, string $class, string $text, string $sign): string => $to < 1 || $to > $last ? "<i class=\"$class\"></i>" : '<a class="' . $class . '" href="#' . e("$id-$to") . "\" aria-label=\"$text\">$sign</a>";
        echo '<figure class="big" id="', e("$id-$n"), '"><a class="shut" href="#', e($id), '" aria-label="', $shut, '"><img loading="lazy" src="', e(media($folder . $p['picture'], base())), '" alt="', e("$about {$f['title']}: {$p['title']}"), '" width="1000" height="1414"></a><figcaption>',
            $go($n - 1, 'prev', $back, '‹'), '<b>', e($p['title']), "<small>$n / $last</small></b>", $go($n + 1, 'next', $next, '›'), '<a class="x" href="#', e($id), "\">$shut</a></figcaption></figure>\n";
    }
    echo "</section>\n";
}

/** Ünite sayfasının başında: kartlara ve çalışma kâğıdına resimli iki kapı. Ünitede yoksa çıkmaz. */
function print_doors(int $grade, int $unit): void
{
    $sets = print_units()["$grade-$unit"] ?? [];
    $kinds = print_kinds($grade, $unit);
    if (!$kinds) {
        return;
    }
    echo '<nav class="doors" aria-label="Yazdırılabilir dosyalar">', "\n";
    foreach ($kinds as $kind => $text) {
        $f = $sets[$kind]['files'][0];
        echo '<a href="', e("$kind/"), '"><img src="', e(media("print/g{$grade}u$unit/" . print_small($f['pages'][0]['picture']), base())), '" alt="" width="360" height="509"><span><strong>', e($text), '</strong>', e($f['text']), "<b>Aç ve yazdır</b></span></a>\n";
    }
    echo "</nav>\n";
}

/** turkiye/ : bütün kartlara ve çalışma kâğıtlarına büyük kapı */
function print_banner(): void
{
    $all = print_units();
    if (!$all) {
        return;
    }
    $grades = array_values(array_unique(array_map('intval', array_keys($all))));
    sort($grades);
    $last = array_pop($grades);
    $which = ($grades ? implode(', ', $grades) . ' ve ' : '') . "$last. sınıf";
    echo '<a class="banner" href="', e(base()), 'turkiye/kartlar/"><span><strong>Kartlar ve çalışma kâğıtları</strong>Ücretsiz PDF, ', e($which), '</span><span class="fan">';
    foreach (array_slice($all, 0, 3, true) as $key => $sets) {
        [$g, $u] = explode('-', (string) $key);
        $set = $sets['calisma-kagidi'] ?? reset($sets);
        echo '<img src="', e(media("print/g{$g}u$u/" . print_small($set['files'][0]['pages'][0]['picture']), base())), '" alt="" width="360" height="509">';
    }
    echo "</span></a>\n";
}

/** Bir ünitenin kartları ya da çalışma kâğıdı. */
function print_page(int $grade, int $unit, string $kind): void
{
    base('../../../../');
    $set = print_units()["$grade-$unit"][$kind] ?? null;
    $name = class_tree()[0][$grade][$unit][0] ?? '';
    if (!$set || !isset(class_tree()[0][$grade][$unit])) {
        class_missing();
        return;
    }
    if (print_send("print/g{$grade}u$unit/", "$grade-sinif-$unit-unite-", $set)) {
        return;
    }
    $cards = $kind === 'kartlar';
    $what = $cards ? 'Kelime Kartları' : 'Çalışma Kâğıdı';
    $tag = "$grade. Sınıf İngilizce $unit. Ünite $name $what (PDF)";
    $path = class_path($grade, $unit, $kind);
    site_headers();
    page_head('tr', $tag, "$grade. Sınıf $name: $what", $set['about'], $path, class_data($grade, $unit, $name, $tag, $set['about'], $path, $what));
    unit_top($grade, $unit, "<small>$grade. Sınıf İngilizce, $unit. Ünite</small> " . e("$name: $what"), $kind);
    echo '<p class="lead">', e($set['intro']), "</p>\n";
    foreach ($set['files'] as $f) {
        print_pack("print/g{$grade}u$unit/", "$grade. sınıf İngilizce $unit. ünite $name", $f);
    }
    echo "<div class=\"prose\"><h2>", $cards ? 'Kartlarla ne yapılır?' : 'Derste kullanma', "</h2>\n<ul>\n";
    foreach ($set['tips'] as $tip) {
        echo '<li>', e($tip), "</li>\n";
    }
    echo "</ul></div>\n";
    unit_bottom($grade);
}

/** turkiye/kartlar/ : yazdırılabilir her şey, sınıf sınıf */
function print_index(): void
{
    base('../../');
    $grades = class_tree()[0];
    $title = 'Kartlar ve Çalışma Kâğıtları';
    $about = 'İngilizce kelime kartları ve çalışma kâğıtları: ünite ünite, müfredata göre, ücretsiz PDF. Yazdırıp derste kullanın; cevap anahtarı içinde.';
    site_headers();
    page_head('tr', 'İngilizce Kelime Kartları ve Çalışma Kâğıtları (PDF)', $title, $about, 'turkiye/kartlar/');
    echo "<body>\n";
    site_menu('tr', base(), 'print');
    $units = [];
    foreach (print_units() as $key => $sets) {
        [$g, $u] = array_map('intval', explode('-', (string) $key));
        if (isset($grades[$g][$u])) {
            $units[$g][$u] = array_intersect_key($sets, PRINT_KINDS);
        }
    }
    ksort($units);
    echo "<div class=\"unit open\">\n<aside class=\"side\">\n";
    class_side('turkiye/kartlar/', $grades);
    echo "</aside>\n", '<main class="wrap home prints"><h1>', e($title), "</h1>\n<p>Ünitelere göre, ücretsiz PDF. Yeni üniteler eklendikçe burada görünür.</p>\n";
    if (count($units) > 1) {
        echo "<nav aria-label=\"Sınıflar\"><ul class=\"grades\">\n";
        foreach (array_keys($units) as $g) {
            echo "<li><a href=\"#sinif-$g\" aria-label=\"$g. Sınıf\">$g</a></li>\n";
        }
        echo "</ul></nav>\n";
    }
    foreach ($units as $g => $list) {
        ksort($list);
        echo '<section class="c', cover($g), "\" id=\"sinif-$g\"><h2>$g. Sınıf</h2>\n<ul class=\"gallery\">\n";
        foreach ($list as $u => $sets) {
            foreach (array_intersect_key(PRINT_KINDS, $sets) as $kind => $text) {
                $f = $sets[$kind]['files'][0];
                echo '<li><a href="', e(base() . class_path($g, $u, $kind)), '"><img src="', e(media("print/g{$g}u$u/" . print_small($f['pages'][0]['picture']), base())), '" alt="" width="360" height="509" loading="lazy"><em>', e($text), '</em><strong>', e($grades[$g][$u][0]), "</strong><span>$u. Ünite<br>", e($f['text']), "</span></a></li>\n";
            }
        }
        echo "</ul></section>\n";
    }
    page_bottom();
    echo "</footer>\n</main>\n</div>\n</body>\n</html>\n";
}

/** Basılı dinleme sayfasındaki karekod buraya gelir. Ses kaydı eklenince bu sayfa kaydı çalar; adres hep aynı kalır. */
function print_listening(int $grade, int $unit): void
{
    header('Cache-Control: no-cache');
    header('Location: ../', true, 302);
}
