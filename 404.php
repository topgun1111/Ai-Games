<?php
declare(strict_types=1);
require_once __DIR__ . '/home/site.php';
http_response_code(404);
$root = site_folder(); // Bu sayfa herhangi bir adreste görünebilir.
page_start('Page not found', 'This page does not exist.', '404.php', 'en', $root, false);
?>
<p>This page does not exist, or it has moved. All the games are still here:</p>
<p><a href="<?= e($root) ?>">Choose a game</a></p>
<p lang="tr">Aradığınız sayfa yok ya da taşınmış. <a href="<?= e($root) ?>turkiye/">Sınıflar ve üniteler</a></p>
</main>
</body>
</html>
