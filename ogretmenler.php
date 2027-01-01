<?php
declare(strict_types=1);

/** Öğretmen sayfasının 1 Ocak 2027'den önceki adresi. Bu yönlendirme kaldırılmaz (docs/ADDRESSES.md). */
require_once __DIR__ . '/home/site.php';
header('Location: ' . site_folder() . 'turkiye/ogretmenler/', true, 301);
