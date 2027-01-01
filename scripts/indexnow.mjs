// Değişen sayfaları Bing ve Yandex'e bildirir (IndexNow); biri öğrenince öbürleri de öğrenir. Google katılmıyor.
// Kullanım: node scripts/indexnow.mjs 2027-01-01   (o günden beri değişenler)   |   node scripts/indexnow.mjs all
// Yayından sonra .github/workflows/hosting.yml çalıştırır. Yalnız sayfa adresleri gider.
import { site } from './share-tags.mjs';

/** Site haritasındaki sayfalar; `since` verilirse yalnız o günden beri değişenler. */
export function pages(xml, since = '') {
  return [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?(?:<image:.*?)?<\/url>/g)]
    .filter(m => !since || (m[2] ?? '') >= since)
    .map(m => m[1].replace(/&(amp|#0?39|apos|quot|lt|gt);/g, (_, x) => ({ amp: '&', quot: '"', lt: '<', gt: '>' })[x] ?? "'"));
}

async function get(url) {
  const r = await fetch(url, { headers: { 'User-Agent': 'PlayTown publisher' }, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw Error(`${url}: ${r.status}`);
  return r.text();
}

async function main(since) {
  if (since !== 'all' && !/^\d{4}-\d\d-\d\d$/.test(since ?? '')) throw Error('Gün (2027-01-01) ya da "all" verin.');
  const key = site.indexnow, keyLocation = `${site.url}/${key}.txt`;
  if ((await get(keyLocation)).trim() !== key) throw Error('Anahtar dosyası sitede yok ya da farklı.');
  const urlList = pages(await get(`${site.url}/sitemap.php`), since === 'all' ? '' : since);
  if (!urlList.length) return console.log('Değişen sayfa yok.');
  const r = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, signal: AbortSignal.timeout(30000),
    body: JSON.stringify({ host: new URL(site.url).host, key, keyLocation, urlList }),
  });
  if (r.status !== 200 && r.status !== 202) throw Error(`IndexNow kabul etmedi: ${r.status} ${(await r.text()).slice(0, 300)}`);
  console.log(`${urlList.length} sayfa bildirildi (${r.status}).`);
}

if (import.meta.url === new URL(process.argv[1] ?? '', 'file://' + process.cwd() + '/').href) {
  main(process.argv[2]).catch(e => { console.log('::warning::IndexNow: ' + e.message); process.exitCode = 1; });
}
