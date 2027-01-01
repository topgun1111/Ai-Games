import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {expect,it} from 'vitest';
import {rules} from '../scripts/host.mjs';
import {pages} from '../scripts/indexnow.mjs';
import {gameData,guide,guides,search,shareTags,site} from '../scripts/share-tags.mjs';
it('site.json: ad vardır, adres boş ya da tamdır',()=>{
  expect(site.name).not.toBe('');expect(site.url).toMatch(/^$|^https?:\/\/[^\s?#]+[^/]$/);
});
it('barındırma ayarları alt klasörü ve https\'i tanır',()=>{
  const sub=rules({url:'https://example.com/oyun'});
  expect(sub).toContain('ErrorDocument 404 /oyun/404.php');expect(sub).toContain('RewriteEngine On');expect(sub).toContain('word-bank');
  expect(rules({url:'https://example.com'})).toContain('ErrorDocument 404 /404.php');
  expect(sub).toContain('RewriteCond %{HTTP_HOST} ^www\\.example\\.com(:[0-9]+)?$ [NC]');expect(sub).toContain('RewriteRule ^ https://example.com%{REQUEST_URI} [R=301,L]');
  expect(rules({url:''})).not.toMatch(/ErrorDocument|RewriteEngine/);
});
it('IndexNow: anahtar uygundur, yalnız o günden beri değişen sayfalar bildirilir',()=>{
  expect(site.indexnow).toMatch(/^[0-9a-f]{32}$/);
  const xml='<url><loc>https://a.b/</loc><lastmod>2027-01-02</lastmod></url>\n<url><loc>https://a.b/index.php?sinif=1&amp;unite=2</loc><lastmod>2027-01-01</lastmod></url>\n<url><loc>https://a.b/x</loc><image:image><image:loc>https://a.b/y.webp</image:loc></image:image></url>';
  expect(pages(xml)).toEqual(['https://a.b/','https://a.b/index.php?sinif=1&unite=2','https://a.b/x']);expect(pages(xml,'2027-01-02')).toEqual(['https://a.b/']);expect(pages(xml,'2027-01-03')).toEqual([]);
});
it('Yandex onay dosyası yerindedir ve değişmemiştir',()=>{
  expect(readFileSync('yandex_20a11d0918b8394e.html','utf8')).toContain('<body>Verification: 20a11d0918b8394e</body>');
});
it('Pinterest onay etiketi ana sayfadadır ve değişmemiştir',()=>{
  expect(readFileSync('index.php','utf8')).toContain('<meta name="p:domain_verify" content="ff29c87e2ea2843e3c17c4afbeca4422">');
});
it('her oyunda tek açıklama, tek başlık ve JavaScript uyarısı vardır',()=>{
  for(const g of readdirSync('games')){
    const html=shareTags().transformIndexHtml(readFileSync(`games/${g}/index.html`,'utf8'),{filename:`/x/games/${g}/index.html`});
    expect(html.match(/<meta name="description" content="[^"]+"/g),g).toHaveLength(1);expect(html.match(/<title>/g),g).toHaveLength(1);
    expect(html,g).toContain('<noscript>');expect(html,g).not.toContain('claude:search');expect(html.match(/<h1\b/g),g).toHaveLength(1);
  }
});
it('arama başlıkları ve konu sayfaları: hepsi farklı, uzunluğu uygun, oyunları sitede',()=>{
  const games=readdirSync('games'),titles=[...Object.values(search.games) as string[],...search.topics.map((t:{title:string})=>t.title),...search.categories.flatMap(c=>c.page?.title??[])];
  expect(new Set(titles).size).toBe(titles.length);for(const t of titles)expect(t.length,t).toBeLessThanOrEqual(60);
  expect(new Set(search.topics.map((t:{slug:string})=>t.slug)).size).toBe(search.topics.length);
  for(const t of search.topics){expect(t.slug).toMatch(/^[a-z0-9-]+$/);expect(t.about.length,t.slug).toBeLessThanOrEqual(160);expect(Object.keys(t.games).filter(g=>games.includes(g)),t.slug).not.toHaveLength(0);}
  const html=shareTags().transformIndexHtml(readFileSync('games/taxi/index.html','utf8'),{filename:'/x/games/taxi/index.html'});
  expect(html).toContain('<title>Giving Directions Game for ESL Kids | Taxi Town</title>');
});
it('her dünya oyunu ana sayfada tek sıradadır; kategori sayfalarının oyunları ve konuları sitede',()=>{
  const world=readdirSync('games').filter(g=>JSON.parse(readFileSync(`games/${g}/game.json`,'utf8')).world),slugs=search.topics.map((t:{slug:string})=>t.slug);
  expect(search.categories.flatMap(c=>Object.keys(c.row)).sort()).toEqual(world.sort());
  for(const {page} of search.categories){if(!page)continue;
    expect(page.slug).toMatch(/^[a-z]+-games$/);expect(page.about.length,page.slug).toBeLessThanOrEqual(160);expect(Object.keys(page.games).length).toBeGreaterThan(2);
    for(const g of Object.keys(page.games))expect(world).toContain(g);for(const t of page.topics)expect(slugs).toContain(t);
  }
});
it('her oyunun tanıtımı var: açıklama kısa ve farklı, düğme ana başlığı ikiye çıkarmaz, veri okunur',()=>{
  const games=readdirSync('games').filter(g=>existsSync(`games/${g}/game.json`)),abouts=games.map(g=>guides[g]?.about);
  expect(Object.keys(guides).sort()).toEqual(games.sort());expect(new Set(abouts).size).toBe(games.length);
  for(const g of games){
    const html=shareTags().transformIndexHtml(readFileSync(`games/${g}/index.html`,'utf8'),{filename:`/x/games/${g}/index.html`});
    expect(guides[g]!.about.length,g).toBeLessThanOrEqual(160);expect(html.match(/<meta name="description"/g),g).toHaveLength(1);
    expect(html).toContain('id="about-game"');expect(html.indexOf('id="about-game"')).toBeLessThan(html.lastIndexOf('</body>'));
    expect(guide(g,'<h1>x</h1>')).not.toContain('<h1>');expect(guide(g,'')).toContain('<h1>');
    const data=JSON.parse(gameData(g).replace(/<\/?script[^>]*>/g,''));expect(data.url).toBe(`${site.url}/games/${g}/`);expect(data.teaches).toBeTruthy();
    if(search.topics.some(t=>t.games[g]))expect(guide(g,'')).toContain('../../topics/');
  }
});
it('Türkiye oyunlarının tanıtımı ünitesini söyler; ortak oyunun Türkçe tanıtımı da vardır',()=>{
  expect(guide('free-time','')).toContain('4. sınıf 4. ünite (Free Time)');
  for(const g of readdirSync('games')){const m=JSON.parse(readFileSync(`games/${g}/game.json`,'utf8'));if(m.world&&m.units?.length){expect((guides[g] as {tr?:unknown}).tr,g).toBeTruthy();const h=guide(g,'');expect(h.match(/<h1>/g),g).toHaveLength(1);expect(h,g).toContain('<template><div lang="tr">');}}
});
