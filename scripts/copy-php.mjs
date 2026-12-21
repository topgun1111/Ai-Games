// Depo kökündeki *.php dosyalarını dist/ klasörüne kopyalar (alt klasörlere inmez).
// Böylece index.php gibi ana sayfa dosyaları, derlenen oyunlarla birlikte yayına girer.
import { copyFile, lstat, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const copied = [];
for (const name of (await readdir('.')).sort()) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.php$/.test(name)) continue;
  if (!(await lstat(name)).isFile()) continue; // sembolik link veya klasör kopyalanmaz
  await copyFile(name, join('dist', name));
  copied.push(name);
}
console.log('PHP dosyaları dist/ içine kopyalandı: ' + (copied.join(', ') || '(yok)'));
