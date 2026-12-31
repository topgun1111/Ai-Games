// WhatsApp, Telegram, Facebook gibi uygulamalar bağlantıyı paylaşınca başlığı, açıklamayı ve resmi bu etiketlerden okur.
// Resmin adresi tam olmalıdır; site her sunucuda başka adreste durabildiği için resim herkese açık depodan gösterilir.
// Resimler: scripts/art/share.py (1200x630, en çok 300 KB). Bkz. docs/GAME_DEPLOYMENT.md
import {existsSync, readFileSync} from 'node:fs';
/** Sitenin adı ve adresi (site.json). Adres boşsa resim herkese açık depodan gösterilir. */
export const site = JSON.parse(readFileSync('site.json', 'utf8'));
site.url = site.url.replace(/\/+$/, '');
/** Arama sonuçlarında görünen başlıklar ve konu sayfaları (docs/SEARCH.md). */
export const search = JSON.parse(readFileSync('home/search.json', 'utf8'));
/** Oyunların tanıtımı: açıklama, nasıl oynanır, bilinmesi iyi olanlar (docs/SEARCH.md). */
export const guides = JSON.parse(readFileSync('home/games.json', 'utf8'));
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
  return [/<meta name="description"/i.test(html) ? '' : `<meta name="description" content="${esc(guides[name]?.about ?? m.world?.description ?? m.description)}">`,
    m.world && '<meta name="game-door" content="world">', // engine/world.ts
    site.url && `<link rel="canonical" href="${esc(site.url)}/games/${name}/">`].filter(Boolean).join('\n');
}
/** Arama motorlarına oyunun ne öğrettiğini söyler (schema.org). */
export function gameData(name) {
  const m = JSON.parse(readFileSync(`games/${name}/game.json`, 'utf8')), g = guides[name], world = !!m.world;
  if (!site.url || !g) return '';
  const grades = [...new Set((m.units ?? []).map(u => u.grade))].filter(Number.isInteger), url = `${site.url}/games/${name}/`;
  return `<script type="application/ld+json">${JSON.stringify({'@context': 'https://schema.org', '@type': ['VideoGame', 'LearningResource'], name: m.title, url, description: g.about,
    image: IMAGES + `games/${name}/share.jpg`, inLanguage: 'en', isAccessibleForFree: true, learningResourceType: 'Game', educationalUse: 'Practice', teaches: g.teaches,
    gamePlatform: 'Web browser', applicationCategory: 'Game', operatingSystem: 'Any', playMode: ['SinglePlayer', ...(name === 'snake' ? [] : ['MultiPlayer'])],
    audience: {'@type': 'EducationalAudience', educationalRole: 'student'},
    // Yaş yalnız Türkiye oyunlarında yazılır: sınıfı bellidir (1. sınıf 6-7 yaş).
    ...(!world && grades.length ? {typicalAgeRange: `${Math.min(...grades) + 5}-${Math.max(...grades) + 6}`} : {}),
    publisher: {'@type': 'Organization', name: site.name, url: site.url + '/'}}).replace(/</g, '\\u003c')}</script>`;
}
// Ev ya da geri düğmesi sol üstte duran oyunlarda "i" düğmesi onun altına gelir.
const LOWER = new Set(['cowboy', 'match', 'school-life', 'snake', 'taxi', 'wheel']);
const CLASS = ['<li><a href="../../index.php?siniflar=1">Sınıflar ve üniteler</a></li>', '<li><a href="../../ogretmenler.php">Öğretmenler için</a></li>'];
/** Oyunun müfredattaki yeri; öğretmen "i" düğmesinde görür. */
function unitsOf(m) {
  const names = u => JSON.parse(readFileSync(`bank/seed/grade-${u.grade}.json`, 'utf8')).units.find(x => x.unit === u.unit)?.name;
  const units = (m.units ?? []).length > 12 ? '1-5. sınıfın bütün üniteleri' : (m.units ?? []).map(u => `${u.grade}. sınıf ${u.unit}. ünite${names(u) ? ` (${esc(names(u))})` : ''}`).join(', ');
  return `Türkiye'de, İngilizce dersi müfredatına göre hazırlandı. ${units ? `Yeri: ${units}.` : ''}`;
}
/** Açılış ekranındaki "i" düğmesi: oyunun tanıtımı ve konu sayfalarına bağlantılar. Oyun başlayınca görünmez. Oyunun biçimleri içine sızmaz. */
export function guide(name, html) {
  const g = guides[name];
  if (!g) return '';
  const m = JSON.parse(readFileSync(`games/${name}/game.json`, 'utf8')), en = !!m.world, tr = en && g.tr, h = /<h1\b/i.test(html) ? 'h2' : 'h1';
  const list = (tag, items) => `<${tag}>${items.map(x => `<li>${esc(x)}</li>`).join('')}</${tag}>`;
  const links = en ? search.topics.filter(t => t.games[name]).map(t => `<li><a href="../../topics/${t.slug}/">${esc(t.title)}</a></li>`)
    : CLASS;
  const id = '#about-game', top = LOWER.has(name) ? 62 : 6;
  return `<style>${id},${id} :not(svg,svg *){all:revert;box-sizing:border-box}
${id}{display:none}
body:has(:is(section#title,main#menu,main#home):not([hidden])) ${id}{display:block}
html[data-no3d] ${id}{display:block}
html[data-no3d] ${id}>summary{display:none!important}
html[data-no3d] ${id}>div{padding-top:28px}
${id}>summary{position:fixed;z-index:9001;left:max(6px,env(safe-area-inset-left));top:calc(${top}px + env(safe-area-inset-top));width:44px;height:44px;display:grid;place-items:center;list-style:none;cursor:pointer;border-radius:50%;touch-action:manipulation}
${id}>summary::-webkit-details-marker{display:none}
${id}>summary svg{width:34px;height:34px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round}
${id}>summary circle{fill:#14213d;stroke:#fff}
${id} .x,${id}[open] .i{display:none}
${id}[open] .x{display:inline}
${id}>summary:focus-visible{outline:3px solid #fff;box-shadow:0 0 0 6px #14213d}
${id}>div{position:fixed;z-index:9000;inset:0;overflow:auto;overscroll-behavior:contain;touch-action:pan-y;user-select:text;-webkit-user-select:text;background:#fff;color:#14213d;text-align:start;font:18px/1.55 Andika,system-ui,sans-serif;letter-spacing:normal;text-shadow:none;padding:${top + 58}px 16px 32px}
${id}>div>*{max-width:40rem;margin-inline:auto}
${id} h1,${id} h2{margin-block:0 12px;font:800 1.7rem/1.2 Grandstander,Andika,system-ui,sans-serif}
${id} h3{margin-block:22px 6px;font:800 1.2rem/1.2 Grandstander,Andika,system-ui,sans-serif}
${id} p{margin-block:0 12px}
${id} :is(ul,ol){padding-inline-start:1.4em;margin-block:0}
${id} li{margin-block:4px}
${id} a{color:#1a55ab;display:inline-block;vertical-align:top;padding-block:4px}
</style><details id="about-game" lang="${en ? 'en' : 'tr'}"><summary aria-label="${en ? 'About this game' : 'Bu oyun hakkında'}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.6" stroke-width="1.6"/><path class="i" d="M12 11v6M12 7v.01"/><path class="x" d="m8 8 8 8m0-8-8 8"/></svg></summary><div>
<${h}>${esc(m.title)}</${h}>
<p>${esc(g.intro)}</p>
<h3>${en ? 'How to play' : 'Nasıl oynanır?'}</h3>
${list('ol', g.play)}
<h3>${en ? 'Good to know' : 'Bilmekte yarar var'}</h3>
${list('ul', g.good)}
<h3>${en ? 'For teachers and parents' : 'Öğretmenler için'}</h3>
${en ? '' : `<p>${unitsOf(m)}</p>`}<ul>${links.join('')}</ul>
</div>${tr ? `<template><div lang="tr">
<h2>${esc(m.title)}</h2>
<p>${esc(tr.intro)}</p>
<h3>Nasıl oynanır?</h3>
${list('ol', tr.play)}
<h3>Bilmekte yarar var</h3>
${list('ul', tr.good)}
<h3>Öğretmenler için</h3>
<p>${unitsOf(m)}</p><ul>${CLASS.join('')}</ul>
</div></template>` : ''}</details><script>${tr ? `if(/[?&](grade|unit)=|[?&]world=0/.test(location.search)&&!/[?&]world=1/.test(location.search)){const d=document.getElementById('about-game'),t=d.querySelector('template');d.lang='tr';d.firstElementChild.setAttribute('aria-label','Bu oyun hakkında');d.querySelector('div').replaceWith(t.content);t.remove()}` : ''}for(const t of['keydown','keyup'])document.getElementById('about-game').addEventListener(t,e=>e.stopPropagation())</script>`; // Enter ve boşluk oyuna gitmesin
}
// Ziyaretçi sayacı (home/visits.php): sayfa açıldıktan sonra çalışır.
const VISIT = `<script data-root="../../">${readFileSync('home/visit.js', 'utf8')}</script>`;
const NOSCRIPT = '<noscript><p style="position:fixed;z-index:9999;inset:0 0 auto;margin:0;padding:16px;background:#fff;color:#14213d;font:18px sans-serif">This game needs JavaScript. Please turn it on in your browser.</p></noscript>';
/** Vite: her oyunun index.html dosyasına etiketleri ekler. */
export const shareTags = () => ({name: 'share-tags', transformIndexHtml(html, ctx) {
  const name = /games\/([A-Za-z0-9_-]+)\/index\.html$/.exec(ctx.filename.replace(/\\/g, '/'))?.[1];
  if (!name || !existsSync(`games/${name}/game.json`)) return html;
  // Uzun ya da genel açıklama yerine arama için yazılmış olan (en çok 160 harf).
  if (guides[name]) html = html.replace(/<meta name="description" content="[^"]*">/i, () => `<meta name="description" content="${esc(guides[name].about)}">`);
  const about = guide(name, html);
  return html.replace(/<title>([^<]*)<\/title>/i, (_, t) => `<title>${esc(search.games[name] ?? 'Game for learning English')} | ${t}</title>\n` + gameTags(name) + '\n' + searchTags(name, html) + '\n' + gameData(name))
    .replace(/<body[^>]*>/i, b => b + NOSCRIPT).replace(/<\/body>(?![\s\S]*<\/body>)/i, () => about + '\n' + VISIT + '\n</body>');
}});
