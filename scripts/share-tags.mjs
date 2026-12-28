// WhatsApp, Telegram, Facebook gibi uygulamalar bağlantıyı paylaşınca başlığı, açıklamayı ve resmi bu etiketlerden okur.
// Resmin adresi tam olmalıdır; site her sunucuda başka adreste durabildiği için resim herkese açık depodan gösterilir.
// Resimler: scripts/art/share.py (1200x630, en çok 300 KB). Bkz. docs/GAME_DEPLOYMENT.md
import {existsSync, readFileSync} from 'node:fs';
/** Sitenin adı ve adresi (site.json). Adres boşsa resim herkese açık depodan gösterilir. */
export const site = JSON.parse(readFileSync('site.json', 'utf8'));
site.url = site.url.replace(/\/+$/, '');
/** Arama sonuçlarında görünen başlıklar ve konu sayfaları (docs/SEARCH.md). */
export const search = JSON.parse(readFileSync('home/search.json', 'utf8'));
export const IMAGES = site.url ? site.url + '/' : 'https://raw.githubusercontent.com/topgun1111/Ai-Games/main/';
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function tags({title, text, image, locale = 'en_US'}) {
  const p = (k, v) => `<meta property="${k}" content="${esc(v)}">`;
  return [p('og:type', 'website'), p('og:site_name', site.name), p('og:locale', locale), p('og:title', title), p('og:description', text),
    p('og:image', IMAGES + image), p('og:image:type', 'image/jpeg'), p('og:image:width', '1200'), p('og:image:height', '630'), p('og:image:alt', title),
    '<meta name="twitter:card" content="summary_large_image">'].join('\n');
}
export function gameTags(name) {
  const m = JSON.parse(readFileSync(`games/${name}/game.json`, 'utf8')), image = `games/${name}/share.jpg`;
  return existsSync(image) ? tags({title: m.title, text: m.world?.description ?? m.description, image, locale: m.world ? 'en_US' : 'tr_TR'}) : '';
}
/** Arama motorları için: açıklama (sayfada yoksa) ve sayfanın asıl adresi. */
export function searchTags(name, html) {
  const m = JSON.parse(readFileSync(`games/${name}/game.json`, 'utf8'));
  return [/<meta name="description"/i.test(html) ? '' : `<meta name="description" content="${esc(m.world?.description ?? m.description)}">`,
    m.world && '<meta name="game-door" content="world">', // engine/world.ts
    site.url && `<link rel="canonical" href="${esc(site.url)}/games/${name}/">`].filter(Boolean).join('\n');
}
const NOSCRIPT = '<noscript><p style="position:fixed;z-index:9999;inset:0 0 auto;margin:0;padding:16px;background:#fff;color:#14213d;font:18px sans-serif">This game needs JavaScript. Please turn it on in your browser.</p></noscript>';
/** Vite: her oyunun index.html dosyasına etiketleri ekler. */
export const shareTags = () => ({name: 'share-tags', transformIndexHtml(html, ctx) {
  const name = /games\/([A-Za-z0-9_-]+)\/index\.html$/.exec(ctx.filename.replace(/\\/g, '/'))?.[1];
  if (!name || !existsSync(`games/${name}/game.json`)) return html;
  return html.replace(/<title>([^<]*)<\/title>/i, (_, t) => `<title>${esc(search.games[name] ?? 'Game for learning English')} | ${t}</title>\n` + gameTags(name) + '\n' + searchTags(name, html))
    .replace(/<body[^>]*>/i, b => b + NOSCRIPT);
}});
