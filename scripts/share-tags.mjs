// WhatsApp, Telegram, Facebook gibi uygulamalar bağlantıyı paylaşınca başlığı, açıklamayı ve resmi bu etiketlerden okur.
// Resmin adresi tam olmalıdır; site her sunucuda başka adreste durabildiği için resim herkese açık depodan gösterilir.
// Resimler: scripts/art/share.py (1200x630, en çok 300 KB). Bkz. docs/GAME_DEPLOYMENT.md
import {existsSync, readFileSync} from 'node:fs';
export const IMAGES = 'https://raw.githubusercontent.com/topgun1111/Ai-Games/main/';
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export function tags({title, text, image, locale = 'en_US'}) {
  const p = (k, v) => `<meta property="${k}" content="${esc(v)}">`;
  return [p('og:type', 'website'), p('og:site_name', 'English Games'), p('og:locale', locale), p('og:title', title), p('og:description', text),
    p('og:image', IMAGES + image), p('og:image:type', 'image/jpeg'), p('og:image:width', '1200'), p('og:image:height', '630'), p('og:image:alt', title),
    '<meta name="twitter:card" content="summary_large_image">'].join('\n');
}
export function gameTags(name) {
  const m = JSON.parse(readFileSync(`games/${name}/game.json`, 'utf8')), image = `games/${name}/share.jpg`;
  return existsSync(image) ? tags({title: m.title, text: m.world?.description ?? m.description, image, locale: m.world ? 'en_US' : 'tr_TR'}) : '';
}
/** Vite: her oyunun index.html dosyasına etiketleri ekler. */
export const shareTags = () => ({name: 'share-tags', transformIndexHtml(html, ctx) {
  const name = /games\/([A-Za-z0-9_-]+)\/index\.html$/.exec(ctx.filename.replace(/\\/g, '/'))?.[1];
  return name ? html.replace(/<\/title>/i, m => m + '\n' + gameTags(name)) : html;
}});
