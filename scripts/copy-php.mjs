// Depo kökündeki *.php dosyalarını dist/ klasörüne kopyalar (alt klasörlere inmez).
// Böylece index.php gibi ana sayfa dosyaları, derlenen oyunlarla birlikte yayına girer.
import { copyFile, cp, lstat, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tags } from './share-tags.mjs';

const copied = [];
for (const name of (await readdir('.')).sort()) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.php$/.test(name)) continue;
  if (!(await lstat(name)).isFile()) continue; // sembolik link veya klasör kopyalanmaz
  await copyFile(name, join('dist', name));
  copied.push(name);
}
if (copied.includes('index.php')) {
  // Rust Advanced istemcileri sürümün index.html dosyasını açar. Oyun listesinin görünmesi için
  // index.html, index.php'ye yönlendirir.
  await writeFile(join('dist', 'index.html'),
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta http-equiv="refresh" content="0;url=index.php"><title>English Games</title>' +
    tags({ title: 'English Games', text: 'Free games for learning English: words, listening and sentences. Play in the browser, alone or in teams.', image: 'home/share.jpg' }) + '</head>' +
    '<body><a href="index.php">English Games</a></body></html>\n');
}
console.log('PHP dosyaları dist/ içine kopyalandı: ' + (copied.join(', ') || '(yok)'));

// Her oyunun ana sayfa bilgisi (game.json) ve önizleme resmi; yalnız derlenen oyunlar için.
for (const name of await readdir('games')) {
  for (const file of ['game.json', 'preview.webp', 'preview.png', 'preview.jpg', 'preview-world.webp']) {
    await copyFile(join('games', name, file), join('dist', 'games', name, file)).catch(e => { if (e.code !== 'ENOENT') throw e; });
  }
}

// Ana sayfanın yazı tipi ve ünite resimleri.
await cp('home', 'dist/home', { recursive: true, filter: f => !f.endsWith('share.jpg') });

// Kelime bankası: oyunların okuduğu api.php, panel ve müfredat dosyaları.
await cp('bank','dist/bank',{recursive:true});
