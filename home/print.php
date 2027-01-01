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

/** İstenen PDF varsa gönderir ve true döner. */
function print_send(int $grade, int $unit, array $set): bool
{
    $want = $_GET['pdf'] ?? null;
    foreach ($set['files'] as $f) {
        $file = dirname(__DIR__) . "/print/g{$grade}u$unit/{$f['file']}.bin";
        if ($want === $f['file'] && is_file($file)) {
            header('Content-Type: application/pdf');
            header('Content-Length: ' . filesize($file));
            header("Content-Disposition: inline; filename=\"$grade-sinif-$unit-unite-{$f['file']}.pdf\"");
            header('Cache-Control: public, max-age=3600');
            header('X-Content-Type-Options: nosniff');
            readfile($file);
            return true;
        }
    }
    return false;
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
    if (print_send($grade, $unit, $set)) {
        return;
    }
    $cards = $kind === 'kartlar';
    $what = $cards ? 'Kelime Kartları' : 'Çalışma Kâğıdı';
    $tag = "$grade. Sınıf İngilizce $unit. Ünite $name $what (PDF)";
    $path = class_path($grade, $unit, $kind);
    site_headers();
    page_head('tr', $tag, "$grade. Sınıf $name: $what", $set['about'], $path, class_data($grade, $unit, $name, $tag, $set['about'], $path, $what));
    unit_top($grade, $unit, "<small>$grade. Sınıf İngilizce, $unit. Ünite</small> " . e("$name: $what"), $kind);
    echo '<div class="prose"><p>', e($set['intro']), "</p></div>\n<ul class=\"files\">\n";
    foreach ($set['files'] as $f) {
        echo '<li><div><strong>', e($f['title']), '</strong>', e($f['text']), '</div><a class="pdf" href="?pdf=', e(rawurlencode($f['file'])), '" aria-label="', e("{$f['title']}: PDF aç"), "\">PDF aç</a></li>\n";
    }
    echo "</ul>\n<ul class=\"sheets\">\n";
    foreach ($set['pages'] as $i => $p) {
        echo '<li><img src="', e(base() . "print/g{$grade}u$unit/{$p['picture']}"), '" alt="', e("$grade. sınıf İngilizce $unit. ünite $name " . ($cards ? 'kelime kartları' : 'çalışma kâğıdı') . ": {$p['title']}"), '" width="1000" height="1414"', $i < 2 ? '' : ' loading="lazy"', '><strong>', e($p['title']), '</strong><span>', e($p['text']), "</span></li>\n";
    }
    echo "</ul>\n<div class=\"prose\"><h2>", $cards ? 'Kartlarla ne yapılır?' : 'Derste kullanma', "</h2>\n<ul>\n";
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
    echo '<main class="wrap home prints"><h1>', e($title), "</h1>\n<p>Ünitelere göre hazırlanmış, ücretsiz PDF'ler. Yeni üniteler eklendikçe burada görünür.</p>\n";
    $last = 0;
    foreach (print_units() as $key => $sets) {
        [$g, $u] = array_map('intval', explode('-', (string) $key));
        if (!isset($grades[$g][$u])) {
            continue;
        }
        echo $g === $last ? '' : ($last ? "</ul>\n" : '') . "<h2>$g. Sınıf</h2>\n<ul class=\"sheets\">\n";
        $last = $g;
        foreach (array_intersect_key(PRINT_KINDS, $sets) as $kind => $text) {
            $p = $sets[$kind]['pages'][0];
            $name = "$u. Ünite: {$grades[$g][$u][0]}";
            echo '<li><a href="', e(base() . class_path($g, $u, $kind)), '"><img src="', e(base() . "print/g{$g}u$u/{$p['picture']}"), '" alt="', e("$g. sınıf İngilizce $name, $text"), '" width="1000" height="1414"><strong>', e($name), '</strong><span>', e($text), "</span></a></li>\n";
        }
    }
    echo $last ? "</ul>\n" : '';
    page_bottom();
    echo "</footer>\n</main>\n</body>\n</html>\n";
}

/** Basılı dinleme sayfasındaki karekod buraya gelir. Ses kaydı eklenince bu sayfa kaydı çalar; adres hep aynı kalır. */
function print_listening(int $grade, int $unit): void
{
    header('Cache-Control: no-cache');
    header('Location: ../', true, 302);
}
