<?php
declare(strict_types=1);
require __DIR__ . '/home/site.php';
page_start('Credits', 'Pictures, voices, fonts and software used on this site, with their licences.', 'credits.php');
?>
<p>The games, their scenes, characters, music and sound effects were made for this site. It also uses the work of others, with thanks:</p>
<h2>Pictures</h2>
<ul>
<li>Fluent Emoji by Microsoft, <a href="bank/pictures/LICENSE.txt">MIT licence</a></li>
<li>Line drawings to colour on some worksheets: <a href="https://lucide.dev">Lucide</a>, ISC licence</li>
<li>Some word pictures use models from KayKit Furniture Bits, Restaurant Bits and City Builder Bits by Kay Lousberg, CC0 1.0</li>
</ul>
<h2>Voices</h2>
<p>All voices are made by a computer. No real person’s voice was recorded.</p>
<ul>
<li>Kokoro-82M by hexgrad, Apache 2.0</li>
<li>Supertonic 2 by Supertone, OpenRAIL-M</li>
</ul>
<h2>Software</h2>
<ul>
<li>Babylon.js, <a href="licenses/babylonjs.txt">Apache 2.0</a>, for the 3D games</li>
<li>three.js, <a href="licenses/threejs.txt">MIT licence</a>, for The Paper Book</li>
</ul>
<h2>Fonts</h2>
<p>All fonts are under the SIL Open Font License 1.1.</p>
<ul>
<li><a href="bank/fonts/OFL.txt">Andika</a>, <a href="home/fonts/OFL.txt">Grandstander</a></li>
<?php
// Derlemede her oyunun yazı tipi lisansı licenses/ klasörüne kopyalanır (scripts/copy-php.mjs).
$fonts = [];
foreach (glob(__DIR__ . '/licenses/font-*.txt') ?: [] as $file) {
    $fonts[] = '<a href="licenses/' . e(rawurlencode(basename($file))) . '">' . e(ucwords(str_replace('-', ' ', substr(basename($file, '.txt'), 5)))) . '</a>';
}
echo $fonts ? '<li>' . implode(', ', $fonts) . "</li>\n" : '';
?>
</ul>
<h2 id="copyright">Copyright</h2>
<p>© 2026–<?= max(2027, (int)date('Y')) ?> <?= e(site()['name']) ?>. All rights reserved. This covers the games, their code, pictures, sounds and texts, except the work of others listed above, which stays under its own licence.</p>
<p>You may play the games and use them in lessons, print the cards and worksheets for your own students, and share links to this site. Please do not copy the games or the printables to another site or app, sell them, or publish changed versions without written permission.</p>
<?php
contact('To ask for permission, write to us:');
page_end();
