<?php
declare(strict_types=1);

/** turkiye/ogretmenler/ : site nedir, hangi müfredata göredir, sınıfta nasıl kullanılır. Üniteler ve oyunlar dosyalardan okunur. */
require_once __DIR__ . '/site.php';
require_once __DIR__ . '/turkiye.php';

/** Yalnız belli ünitelere yapılmış oyunlar (her ünitede oynananlar ayrı yazılır). @return array{0:list<array{string,string,int,int}>,1:list<string>} */
function class_games(): array
{
    $own = [];
    $all = [];
    foreach (glob(dirname(__DIR__) . '/games/*/game.json') ?: [] as $file) {
        $d = json_decode((string) file_get_contents($file), true);
        $units = is_array($d['units'] ?? null) ? $d['units'] : [];
        if (!is_string($d['title'] ?? null) || !$units) {
            continue;
        }
        if (count($units) > 12) {
            $all[] = $d['title'];
            continue;
        }
        foreach ($units as $u) {
            if (is_int($u['grade'] ?? null) && is_int($u['unit'] ?? null)) {
                $own[] = [$d['title'], basename(dirname($file)), $u['grade'], $u['unit']];
            }
        }
    }
    usort($own, static fn($a, $b) => [$a[2], $a[3], $a[0]] <=> [$b[2], $b[3], $b[0]]);
    sort($all);
    return [$own, $all];
}
function teachers_page(): void
{
$root = '../../';
[$own, $all] = class_games();
$names = [];
$count = [];
foreach (range(1, 5) as $g) {
    $d = json_decode((string) @file_get_contents(dirname(__DIR__) . "/bank/seed/grade-$g.json"), true);
    foreach (is_array($d['units'] ?? null) ? $d['units'] : [] as $u) {
        $names[$g][$u['unit']] = $u['name'];
    }
    $count[$g] = count($names[$g] ?? []);
}
$title = 'İngilizce Öğretmenleri İçin';
$about = 'Türkiye\'de, müfredattaki ünitelere göre hazırlanan ücretsiz İngilizce oyunları: 1-5. sınıf, akıllı tahtada ve telefonda. Üyelik ve reklam yok.';
base($root);
ob_start();
class_side('turkiye/ogretmenler/', class_tree()[0]);
page_start($title, $about, 'turkiye/ogretmenler/', 'tr', $root, true, share_tags($title, $about, 'home/share.jpg'), (string) ob_get_clean());
?>
<p><?= e(site()['name']) ?> Türkiye'de hazırlandı. Oyunlar, kelimeler ve cümleler İngilizce dersi müfredatındaki sınıflara ve ünitelere göre dizilidir. Ücretsizdir; üyelik, kurulum ve reklam yoktur.</p>

<h2>Hangi müfredat?</h2>
<ul>
<?php foreach (range(1, 5) as $g): if (!$count[$g]) { continue; } ?>
<li><a href="../<?= $g ?>-sinif/"><?= $g ?>. sınıf, <?= $count[$g] ?> ünite</a>: <?= $g === 1
    ? 'bu sınıfta İngilizce dersi yoktur; üniteler başlangıç içindir, kelimeleri 2. sınıf programından seçilmiştir.'
    : e(programme($g)) . '.' ?></li>
<?php endforeach; ?>
</ul>
<p>Hedef kelimeler programdaki listelerden alındı. Türkçe karşılıkları ve örnek cümlelerin bir bölümünü biz yazdık. Site bağımsızdır, Millî Eğitim Bakanlığının sitesi değildir.</p>

<h2>Ünitenin sayfasında ne var?</h2>
<ul>
<li>O ünitenin kelimeleriyle açılan oyunlar.</li>
<li>Kelimeler ve Türkçeleri, örnek cümleler.</li>
<li>Oyunu derste nasıl kullanacağınıza dair kısa notlar.</li>
<?php if (print_units()): ?><li>Bazı ünitelerde yazdırılabilir <a href="../kartlar/">kelime kartları ve çalışma kâğıtları</a>.</li><?php endif; ?>

</ul>
<?php if ($all): ?>
<p>Her ünitede oynananlar: <?= e(implode(', ', $all)) ?>.</p>
<?php endif; ?>
<?php if ($own): ?>
<h2>Belli bir ünite için yapılmış oyunlar</h2>
<ul>
<?php foreach ($own as [$title, $dir, $g, $u]): ?>
<li><a href="../<?= $g ?>-sinif/<?= $u ?>-unite/"><?= $g ?>. sınıf, <?= $u ?>. ünite<?= isset($names[$g][$u]) ? ' (' . e($names[$g][$u]) . ')' : '' ?></a>: <?= e($title) ?></li>
<?php endforeach; ?>
</ul>
<?php endif; ?>

<h2>Akıllı tahtada</h2>
<ul>
<li>Sayfayı tahtanın tarayıcısında açın; bir şey yüklemeniz gerekmez.</li>
<li>Sesi açın, oyunların çoğu dinlemeye dayanır.</li>
<li>Tahta eskiyse giriş ekranında daha düşük grafik seçin.</li>
<li>Ünite sayfasının adresini öğrencilerinize gönderebilirsiniz; evde telefonda da açılır.</li>
</ul>

<p><a class="back" href="../">Sınıfını seç ve başla</a></p>
<?php
contact('Yanlış bir kelime mi gördünüz, öneriniz mi var? Bize yazın:');
page_end('tr', $root, true);
}
