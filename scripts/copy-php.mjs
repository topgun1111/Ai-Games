// Depo kökündeki *.php dosyalarını dist/ klasörüne kopyalar (alt klasörlere inmez).
// Böylece index.php gibi ana sayfa dosyaları, derlenen oyunlarla birlikte yayına girer.
import { copyFile, cp, lstat, readdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const copied = [];
for (const name of (await readdir('.')).sort()) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.php$/.test(name)) continue;
  if (!(await lstat(name)).isFile()) continue; // sembolik link veya klasör kopyalanmaz
  await copyFile(name, join('dist', name));
  copied.push(name);
}
if (copied.includes('index.php')) {
  // Rust Advanced istemcileri sürümün index.html dosyasını açar. Oyun listesinin görünmesi için
  // index.html, index.php'ye yönlendirir; motor demosu engine-lab.html adıyla kalır.
  await rename(join('dist', 'index.html'), join('dist', 'engine-lab.html'));
  await writeFile(join('dist', 'index.html'),
    '<!doctype html><html lang="tr"><head><meta charset="utf-8">' +
    '<meta http-equiv="refresh" content="0;url=index.php"><title>İngilizce Oyunları</title></head>' +
    '<body><a href="index.php">İngilizce Oyunları</a></body></html>\n');
}
console.log('PHP dosyaları dist/ içine kopyalandı: ' + (copied.join(', ') || '(yok)'));

// Her oyunun ana sayfa bilgisi (game.json); yalnız derlenen oyunlar için.
for (const name of await readdir('games')) {
  await copyFile(join('games', name, 'game.json'), join('dist', 'games', name, 'game.json')).catch(e => { if (e.code !== 'ENOENT') throw e; });
}

// Kelime bankası: oyunların okuduğu api.php, panel ve müfredat dosyaları.
await cp('bank','dist/bank',{recursive:true});
