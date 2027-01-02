// Oyunların içinden sahne çeker (AG-102, AG-107). Kendi başına çalıştırmaya gerek yoktur: npm run pins
//   node scripts/pins/shoot.mjs            resmi eksik olan bütün sahneler
//   node scripts/pins/shoot.mjs taxi train bu oyunlar baştan
// Sitenin derlenmiş hâlini (dist) PHP ile açar, oyunu scripts/pins/play.mjs'te yazdığı gibi oynar, geniş (1200x675) ve pin için (1000x930)
// iki resim alır: scripts/pins/shots/<oyun>/ (depoya girmez). Resimleri make.py çizer.
// Ekrandaki cümle scenes.json'daki "see" ile aynı değilse durur: resim ve yazı hep birbirini tutar.
// scenes.json'da hiç sahnesi olmayan yeni oyun için üç sahne kendiliğinden seçilir ve oraya yazılır.
import {chromium} from '@playwright/test';
import {spawn} from 'node:child_process';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {games} from './play.mjs';

const read = f => JSON.parse(readFileSync(f, 'utf8')), file = 'scripts/pins/scenes.json', all = read(file), args = process.argv.slice(2).filter(a => !a.startsWith('-'));
const slug = t => t.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').split('-').slice(0, 9).join('-');
const plan = process.env.PLAN ? read(process.env.PLAN) : null; // deneme: başka bir liste, yazı denetimi yok
const info = g => read(`games/${g}/game.json`);

/** Yeni oyunun kaydı: konusu arama sayfasından ya da ünitesinden gelir, sahneleri çekerken dolar. */
function fresh(g) {
  const meta = info(g), search = read('home/search.json'), title = search.games[g] ?? meta.title, u = meta.units?.[0];
  const topic = search.topics.find(t => Object.keys(t.games)[0] === g) ?? search.topics.find(t => g in t.games);
  const where = meta.world ? {topic: topic?.slug, board: 'games', line: search.categories.flatMap(c => c.row?.[g] ?? [])[0] ?? title} : {unit: `${u.grade}-${u.unit}`, board: `${u.grade}-sinif`, line: title};
  if (meta.world && !topic) throw Error(`${g}: home/search.json içinde hiçbir konuda yok`);
  return {...where, title, auto: true, scenes: [1, 2, 3].map(level => ({play: {level, seed: level * 7}}))};
}
for (const g of readdirSync('games')) if (existsSync(`games/${g}/game.json`) && !all[g] && !plan) all[g] = fresh(g);
const need = (g, s) => args.length ? args.includes(g) : !s.name || !existsSync(`pins/${g}/${s.name}.webp`) || !existsSync(`pins/${g}/${s.name}-pin.jpg`);
const work = Object.entries(plan ?? all).filter(([g, d]) => Array.isArray(d.scenes) && d.scenes.some(s => need(g, s)));
if (!work.length) { console.log('Eksik sahne yok.'); process.exit(0); }
if (!existsSync('dist/index.php')) throw Error('Önce npm run build');

const port = 33000 + Math.floor(Math.random() * 7000), root = `http://127.0.0.1:${port}/`;
const php = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', 'dist'], {stdio: 'ignore', env: {...process.env, WORD_BANK_DIR: mkdtempSync(join(tmpdir(), 'pins-')), WORD_BANK_SEED_APPROVED: '1'}});
for (let i = 0; ; i++) try { await fetch(root); break; } catch (e) { if (i > 60) throw e; await new Promise(r => setTimeout(r, 100)); }
const browser = await chromium.launch({executablePath: process.env.CHROME || process.env.CHROMIUM_PATH, args: ['--no-sandbox', '--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--mute-audio']});

/** Bir sahneyi açar ve çeker; ekrandaki cümleyi döndürür. */
async function shoot(g, d, s, temp) {
  const how = games[g] ?? {}, play = s.play ?? {}, unit = play.unit ?? d.unit, page = await browser.newPage({viewport: {width: 1200, height: 675}, reducedMotion: play.calm ? 'reduce' : undefined});
  try {
    await page.addInitScript(([key, set]) => { // rastgelelik sabit: aynı sahne her çekişte aynıdır
      let a = 1, b = 1, drawing = false; window.__seed = n => { a = n; }; // çizimin rastgeleliği ayrıdır; yavaş bilgisayar soruyu değiştirmez
      const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(t => { drawing = true; try { f(t); } finally { drawing = false; } });
      Math.random = () => { if (drawing) { b = Math.imul(b, 48271) >>> 0; return (b >>> 1) / 2147483648; } a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
      if (key) localStorage.setItem(key, JSON.stringify(set));
    }, [how.key, {sound: 0, quality: 'high', ...play.set}]);
    if (g === 'paper-book') return await book(page, s, temp);
    await page.goto(`${root}games/${g}/?test=${play.test ?? 1}${unit ? `&grade=${unit.split('-')[0]}&unit=${unit.split('-')[1]}` : ''}${play.q ?? ''}`);
    const go = page.locator(how.play ?? '#play'); await go.waitFor({timeout: 90000}); await page.waitForTimeout(700);
    if (play.level) { const l = page.locator(`#level-${play.level}:visible,#levels button:nth-child(${play.level}):visible`).first(); if (await l.count()) await l.click(); }
    for (const q of play.click ?? []) await page.locator(q).first().click({force: true});
    await page.evaluate(n => __seed(n), play.seed ?? 7); await go.click();
    const hook = how.hook ?? await page.waitForFunction(() => Object.keys(window).find(k => { try { const o = window[k]; if (o === window) return false; const t = o?.state; return typeof t?.screen === 'string' || typeof t?.busy === 'boolean'; } catch { return false; } }), null, {timeout: 60000}).then(h => h.jsonValue());
    const state = () => page.evaluate(h => { const o = window[h]; return JSON.parse(JSON.stringify(o.state ?? o)); }, hook);
    const fine = how.ready ? () => page.evaluate(([h, f]) => { const o = window[h]; return !!(0, eval)(f)(o.state ?? o); }, [hook, String(how.ready)]) : async () => { const s = await state(); return !s.busy && (s.screen ?? 'play') === 'play'; };
    const ready = async (more = () => true, t = Date.now()) => { for (;;) { if (await fine() && more(how.ready && how.hook ? {} : await state())) return; if (Date.now() - t > 60000) throw Error('Oyun hazır olmadı'); await page.waitForTimeout(100); } };
    await ready(); const said = await how.act?.(page, {state, ready}, play), s0 = said ? null : await state();
    const text = said ?? how.text?.(s0) ?? s0.text ?? s0.clue ?? s0.task?.text ?? s0.order?.text ?? s0.line ?? '';
    await page.addStyleTag({content: '#home,#sound,#leave,#audio,#fullscreen,#full{visibility:hidden!important}'}); await page.waitForTimeout(how.act ? 100 : 1200);
    await page.screenshot({path: temp + '-wide.png'});
    await page.setViewportSize({width: 1000, height: 930}); await page.waitForTimeout(1500); await how.again?.(page, {state}); await page.waitForTimeout(how.again ? 1500 : 300); await page.screenshot({path: temp + '-pin.png'});
    return String(text);
  } finally { await page.close(); }
}
/** The Paper Book sayfa sayfa açılır. */
async function book(page, s, temp) {
  const d = all['paper-book'], n = d.scenes.indexOf(s); await page.goto(root + 'games/paper-book/?test=1'); await page.waitForFunction('window.paperBook', null, {timeout: 90000});
  await page.addStyleTag({content: '#note,#top{display:none!important}'}); await page.evaluate(([c, i]) => { paperBook.speed(4); paperBook.go(c, i); }, [n > 7 ? 1 : 0, n % 8]);
  await page.waitForFunction('paperBook.ready()', null, {timeout: 90000}); if (await page.evaluate('paperBook.page()') !== s.id) throw Error('Başka sayfa açıldı: ' + s.id); await page.waitForTimeout(1500); await page.screenshot({path: temp + '-wide.png'}); await page.setViewportSize({width: 1000, height: 930}); await page.waitForTimeout(2500); await page.screenshot({path: temp + '-pin.png'}); return s.say;
}

let bad = 0;
for (const [g, d] of work) {
  const dir = plan ? process.env.OUT : `scripts/pins/shots/${g}`; mkdirSync(dir, {recursive: true});
  for (const [i, s] of d.scenes.entries()) {
    if (!need(g, s)) continue;
    try {
      const temp = join(dir, `${g}-${i}`), said = await shoot(g, d, s, temp);
      if (plan) { console.log(g, i, JSON.stringify(said)); continue; }
      if (d.auto && !s.say) { const title = info(g).title; Object.assign(s, {id: 's' + (i + 1), name: slug(said) || `${g}-${i + 1}`, say: said, see: said, alt: `${said} ${title}, ${d.title}`}); }
      if (!said.toLowerCase().includes((s.see ?? s.say).toLowerCase())) throw Error(`Ekranda "${said}" var, beklenen "${s.see ?? s.say}"`);
      const {renameSync} = await import('node:fs'); for (const k of ['wide', 'pin']) renameSync(`${temp}-${k}.png`, join(dir, `${s.name}-${k}.png`));
      console.log(g, s.name, '|', said);
    } catch (e) { bad++; console.log('HATA', g, s.name ?? i, String(e).split('\n')[0]); }
  }
  if (d.auto && d.scenes.every(s => s.say)) { delete d.auto; d.pins = d.scenes.map(s => s.id); }
}
const text = JSON.stringify(all, null, 1) + '\n';
if (!plan && text !== readFileSync(file, 'utf8')) writeFileSync(file, text); // yeni oyunun bulunan sahneleri
await browser.close(); php.kill(); process.exit(bad ? 1 : 0);
