// Sıradan (Apache / LiteSpeed) barındırma için sunucu ayarlarını derlenmiş siteye ekler:  npm run build && node scripts/host.mjs
// Rust sunucusunun paketine konmaz: paketleyici noktayla başlayan dosyaları kabul etmez, o sunucunun da buna ihtiyacı yoktur.
import {readFileSync} from 'node:fs';
import {mkdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {site} from './share-tags.mjs';

const BOTS = JSON.parse(readFileSync('home/bots.json', 'utf8')).pattern;
export function rules({url}) {
  const host = url ? new URL(url).hostname : '', dots = host.replace(/\./g, '\\.');
  const path = url ? new URL(url).pathname.replace(/\/+$/, '') : '', https = url.startsWith('https:');
  return `# scripts/host.mjs yazar; elle değiştirmeyin.
Options -Indexes
DirectoryIndex index.php index.html
${url ? `ErrorDocument 404 ${path}/404.php\n` : ''}
# Öğretmenin kayıtları ve parola özeti web'den açılamaz.
RedirectMatch 404 "/data/word-bank(/|$)"
RedirectMatch 404 "/\\.(?!well-known)"

<IfModule mod_mime.c>
AddType model/gltf-binary .glb
AddType image/webp .webp
AddType font/woff2 .woff2
AddType audio/mpeg .mp3
AddType text/javascript .js
AddType application/json .json
</IfModule>
${https ? `
<IfModule mod_rewrite.c>
RewriteEngine On
# www ile gelen, asıl adrese gider: arama motorları siteyi iki kez görmesin.
RewriteCond %{HTTP_HOST} ^www\\.${dots}(:[0-9]+)?$ [NC]
RewriteCond %{REQUEST_URI} !/\\.well-known/
RewriteRule ^ ${new URL(url).origin}%{REQUEST_URI} [R=301,L]
RewriteCond %{HTTPS} !=on
RewriteCond %{HTTP:X-Forwarded-Proto} !=https
RewriteCond %{REQUEST_URI} !/\\.well-known/
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]
# Yalnız botlar: aynı dosyayı home/serve.php gönderir ve ziyareti yazar (dashboard/bots.php sayfası).
RewriteCond %{HTTP_USER_AGENT} "${BOTS.replace(/\\/g, '\\')}" [NC]
RewriteCond %{DOCUMENT_ROOT}${path}/home/serve.php -f
RewriteRule ^(robots\\.txt|games/[A-Za-z0-9_-]+/)$ home/serve.php [L]
</IfModule>
` : ''}
<IfModule mod_deflate.c>
AddOutputFilterByType DEFLATE text/html text/css text/plain text/javascript application/javascript application/json application/xml model/gltf-binary
</IfModule>

<IfModule mod_headers.c>
Header setifempty X-Content-Type-Options nosniff
Header setifempty Referrer-Policy strict-origin-when-cross-origin
Header setifempty Permissions-Policy "camera=(), microphone=(), geolocation=()"
<FilesMatch "\\.(webp|png|jpg|mp3|woff2)$">
Header set Cache-Control "public, max-age=604800"
</FilesMatch>
<FilesMatch "\\.(html|json|js|css)$">
Header set Cache-Control "no-cache"
</FilesMatch>
</IfModule>
`;
}
// Bu klasörlerde dosyanın adı içeriğiyle birlikte değişir; tarayıcı bir kez indirir.
export const FOREVER = `<IfModule mod_headers.c>
<FilesMatch "-[A-Za-z0-9_-]{8,}\\.[a-z0-9]+$">
Header set Cache-Control "public, max-age=31536000, immutable"
</FilesMatch>
</IfModule>
`;
export async function prepare(dir = 'dist') {
  await writeFile(join(dir, '.htaccess'), rules(site));
  for (const d of ['assets', 'bank/voices']) { await mkdir(join(dir, d), {recursive: true}); await writeFile(join(dir, d, '.htaccess'), FOREVER); }
}
// hosting/update.php sunucuda bu dosyaları okur (AG-075); testi: scripts/hosting.test.mjs
export async function writeTexts(dir = 'hosting') {
  await writeFile(join(dir, 'htaccess.txt'), rules(site));
  await writeFile(join(dir, 'htaccess-forever.txt'), FOREVER);
}
if (import.meta.url === new URL(process.argv[1] ?? '', 'file://' + process.cwd() + '/').href) {
  if (process.argv[2] === '--texts') { await writeTexts(); process.exit(); }
  await prepare(process.argv[2]);
  console.log('Barındırma ayarları yazıldı.' + (site.url ? ' Adres: ' + site.url : ' UYARI: site.json içinde "url" boş; hata sayfası, https yönlendirmesi ve asıl adres etiketleri kapalı.'));
}
