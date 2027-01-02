// Depo kökündeki *.php dosyalarını dist/ klasörüne kopyalar (alt klasörlere inmez).
// Böylece index.php gibi ana sayfa dosyaları, derlenen oyunlarla birlikte yayına girer.
import { copyFile, cp, lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { search, site, tags } from './share-tags.mjs';
import { writeClassPages } from './class-pages.mjs';

const copied = [];
for (const name of (await readdir('.')).sort()) {
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*\.php$/.test(name)) continue;
  if (!(await lstat(name)).isFile()) continue; // sembolik link veya klasör kopyalanmaz
  await copyFile(name, join('dist', name));
  copied.push(name);
}
// Arama motorlarının "bu site senin mi" dosyaları (Yandex, Google): silinirse onay düşer.
for (const name of await readdir('.')) {
  if (/^(?:yandex_|google)[0-9a-f]{16}\.html$/.test(name)) await copyFile(name, join('dist', name));
}
if (copied.includes('index.php')) {
  // Rust Advanced istemcileri sürümün index.html dosyasını açar. Oyun listesinin görünmesi için
  // index.html, index.php'ye yönlendirir.
  await writeFile(join('dist', 'index.html'),
    '<!doctype html><html lang="en"><head><meta charset="utf-8">' +
    '<meta http-equiv="refresh" content="0;url=index.php"><title>' + site.name.replace(/[&<>]/g, '') + '</title>' +
    tags({ title: site.name, text: 'Free games for learning English: words, listening and sentences. Play in the browser, alone or in teams.', image: 'home/share.jpg' }) + '</head>' +
    '<body><a href="index.php">' + site.name.replace(/[&<>]/g, '') + '</a></body></html>\n');
}
console.log('PHP dosyaları dist/ içine kopyalandı: ' + (copied.join(', ') || '(yok)'));

// Her oyunun ana sayfa bilgisi (game.json) ve önizleme resmi; yalnız derlenen oyunlar için.
for (const name of await readdir('games')) {
  for (const file of ['game.json', 'preview.webp', 'preview.png', 'preview.jpg', 'preview-world.webp', ...(site.url ? ['share.jpg'] : [])]) {
    await copyFile(join('games', name, file), join('dist', 'games', name, file)).catch(e => { if (e.code !== 'ENOENT') throw e; });
  }
}

// Ana sayfanın yazı tipi ve ünite resimleri.
await cp('home', 'dist/home', { recursive: true });
await copyFile('site.json', 'dist/site.json');
// Bing ve Yandex'e haber verirken sitenin bizim olduğunu gösteren dosya (scripts/indexnow.mjs). Anahtar gizli değildir.
if (site.indexnow) await writeFile(`dist/${site.indexnow}.txt`, site.indexnow);
// Konu sayfaları: her biri kendi klasöründe, kısa adresle açılır (home/topics.php).
for (const slug of ['', ...search.topics.map(t => t.slug)]) {
  if (slug && !/^[a-z0-9-]+$/.test(slug)) throw Error('Konu adresi uygun değil: ' + slug);
  await mkdir(join('dist/topics', slug), { recursive: true });
  await writeFile(join('dist/topics', slug, 'index.php'), `<?php\ndeclare(strict_types=1);\nrequire __DIR__ . '/${slug ? '../../' : '../'}home/topics.php';\n${slug ? `topic_page('${slug}')` : 'topic_index()'};\n`);
}
// Kategori sayfaları: /vocabulary-games/ gibi (home/categories.php). Adres düzeni: docs/ADDRESSES.md
for (const { page } of search.categories) {
  if (!page) continue;
  if (!/^[a-z]+-games$/.test(page.slug)) throw Error('Kategori adresi uygun değil: ' + page.slug);
  await mkdir(join('dist', page.slug), { recursive: true });
  await writeFile(join('dist', page.slug, 'index.php'), `<?php\ndeclare(strict_types=1);\nrequire __DIR__ . '/../home/categories.php';\ncategory_page('${page.slug}');\n`);
}
// Türkiye sayfaları: sınıflar, üniteler, kartlar (home/turkiye.php, home/print.php).
await writeClassPages('dist');
// Yazdırılabilir dosyalar. Uygulamalar yayında .pdf kabul etmez; home/print.php .bin dosyasını PDF olarak gönderir.
await mkdir('dist/print', { recursive: true });
await copyFile('print/print.json', 'dist/print/print.json');
await copyFile('print/world.json', 'dist/print/world.json');
const world = Object.keys(JSON.parse(await readFile('print/world.json', 'utf8')));
for (const unit of [...(await readdir('print')).filter(n => /^g\du\d+$/.test(n)), ...world.map(slug => 'world/' + slug)]) {
  await mkdir(join('dist/print', unit), { recursive: true });
  for (const name of await readdir(join('print', unit))) await copyFile(join('print', unit, name), join('dist/print', unit, name.replace(/\.pdf$/, '.bin')));
}
// Dünya için kâğıtlar: /worksheets/ ve /worksheets/<konu>/ (home/worksheets.php). Liste boşken hiçbiri yazılmaz.
for (const slug of world.length ? ['', ...world] : []) {
  if (slug && !search.topics.some(t => t.slug === slug)) throw Error('print/world.json: konu yok: ' + slug);
  await mkdir(join('dist/worksheets', slug), { recursive: true });
  await writeFile(join('dist/worksheets', slug, 'index.php'), `<?php\ndeclare(strict_types=1);\nrequire __DIR__ . '/${slug ? '../../' : '../'}home/worksheets.php';\n${slug ? `sheets_page('${slug}')` : 'sheets_index()'};\n`);
}
// Pinterest: pin resimleri ve pano başına bir RSS (home/rss.php). RSS adresleri değişmez: docs/ADDRESSES.md
await cp('pins', 'dist/pins', { recursive: true });
for (const board of new Set(JSON.parse(await readFile('pins/pins.json', 'utf8')).pins.map(p => p.board))) {
  if (!/^(?:games|reading|worksheets|\d-sinif)$/.test(board)) throw Error('RSS adresi uygun değil: ' + board);
  await mkdir(join('dist/rss', board), { recursive: true });
  await writeFile(join('dist/rss', board, 'index.php'), `<?php\ndeclare(strict_types=1);\nrequire __DIR__ . '/../../home/rss.php';\nrss_page('${board}');\n`);
}
// Telefonda "ana ekrana ekle" için ad ve simge.
await writeFile('dist/home/manifest.json', JSON.stringify({ name: site.name, short_name: site.name, start_url: '../index.php', scope: '../', display: 'standalone',
  background_color: '#dfebf6', theme_color: '#dfebf6', icons: [192, 512].map(n => ({ src: `icons/icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));
await writeFile('dist/robots.txt', 'User-agent: *\nAllow: /\n' + (site.url ? `Sitemap: ${site.url}/sitemap.php\n` : ''));

// Lisanslar: yazı tipi ve yazılım lisansları yayınlanan sitede de bulunmalıdır; credits.php bunları listeler.
await mkdir('dist/licenses', { recursive: true });
await copyFile('node_modules/@babylonjs/core/license.md', 'dist/licenses/babylonjs.txt');
await copyFile('node_modules/three/LICENSE', 'dist/licenses/threejs.txt');
const known = /^(?:andika|grandstander)/;
for (const name of await readdir('games')) {
  const fonts = await readdir(join('games', name, 'fonts')).catch(() => []);
  const licence = fonts.find(f => /OFL\.txt$/.test(f));
  for (const f of licence ? fonts : []) {
    const family = /^(.+?)-(?:latin|\d{3})/.exec(f)?.[1];
    if (family && !known.test(family)) await copyFile(join('games', name, 'fonts', licence), `dist/licenses/font-${family}.txt`);
  }
}

// Kelime bankası: oyunların okuduğu api.php, panel ve müfredat dosyaları.
await cp('bank','dist/bank',{recursive:true});
// Yönetim paneli: ziyaretçiler ve botlar (docs/DASHBOARD.md).
await cp('dashboard','dist/dashboard',{recursive:true});
