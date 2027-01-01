<?php
declare(strict_types=1);

/** Yönetim panelinin menüsü. Yeni bölüm eklemek için buraya bir satır yazılır; her sayfada görünür. */
const PANEL_MENU = [
    'visits' => ['Ziyaretçiler', 'dashboard/'],
    'ideas' => ['Fikirler', 'dashboard/ideas.php'],
    'pins' => ['Pinler', 'dashboard/pins.php'],
    'bank' => ['Kelime bankası', 'bank/'],
    'world' => ['Dünya kelimeleri', 'bank/world.php'],
    'bots' => ['Botlar', 'dashboard/bots.php'],
];

/** $here: açık olan bölüm. Bütün panel sayfaları sitenin bir alt klasöründedir. */
function panel_menu(string $here): void
{
    if (!is_file(dirname(__DIR__) . '/dashboard/index.php')) {
        return;
    }
    echo '<nav class="panel" aria-label="Yönetim paneli">';
    echo '<a class="home" href="../">← Ana sayfa</a>';
    foreach (PANEL_MENU as $id => [$text, $path]) {
        echo '<a href="../', $path, '"', $id === $here ? ' aria-current="page"' : '', '>', $text, '</a>';
    }
    echo '<form method="post" action="../dashboard/"><button name="logout" value="1">Çıkış</button></form></nav>', "\n";
}
