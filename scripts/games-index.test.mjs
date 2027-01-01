// Ana sayfayı ve Türkiye sayfalarını gerçek PHP ile, geçici bir örnek sitede dener: sınıf -> ünite -> oyunlar.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFile, cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeClassPages } from './class-pages.mjs';

test('front page goes from grades to units to games with previews', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'games-index-'));
  const game = async (name, meta, index = 'index.html') => {
    await mkdir(join(dir, 'games', name), { recursive: true });
    if (index) await writeFile(join(dir, 'games', name, index), 'x');
    if (meta !== undefined) await writeFile(join(dir, 'games', name, 'game.json'), typeof meta === 'string' ? meta : JSON.stringify(meta));
  };
  for (const f of ['index.php', '404.php']) await copyFile(f, join(dir, f));
  await writeClassPages(dir);
  await mkdir(join(dir, 'bank'));
  await copyFile('bank/lib.php', join(dir, 'bank', 'lib.php'));
  await cp('bank/seed', join(dir, 'bank', 'seed'), { recursive: true });
  await cp('home', join(dir, 'home'), { recursive: true });
  // Öğretmen panelde bir ünitenin adını değiştirdi, bir de yeni ünite ekledi.
  const bank = join(dir, 'data', 'word-bank');
  await mkdir(bank, { recursive: true });
  await writeFile(join(bank, 'changes.json'), JSON.stringify({ schema: 1, rev: 1, items: {}, units: {
    '2-1': { grade: 2, unit: 1, name: 'Test <b>&</b> Unit', nameTr: 'Deneme Ünitesi' },
    '2-9': { grade: 2, unit: 9, name: 'Empty Unit', nameTr: 'Boş' },
  } }));
  await game('two', { title: 'İki Yer', units: [{ grade: 2, unit: 1 }, { grade: 4, unit: 5 }, { grade: 2, unit: 1 }] });
  await writeFile(join(dir, 'games', 'two', 'preview.webp'), 'x');
  await game('evil', { title: '<script>alert(1)</script>Kötü "ad"', units: [{ grade: 2, unit: 2 }, { grade: '2', unit: -1 }, 7] });
  await game('demo-game', { title: 'Deneme', status: 'demo' }, 'index.php');
  await game('broken', 'json değil');
  await game('picks', { title: 'Seçmeli', description: 'Türkçe', picker: true, world: { description: 'For <i>all</i>' }, units: [{ grade: 4, unit: 5 }] });
  await game('far', { title: 'Uzak', units: [{ grade: 7, unit: 3 }] });
  await game('no-index', { title: 'Görünmez' }, null);
  await game('bad name', { title: 'Görünmez' });
  await mkdir(join(dir, 'outside')); await writeFile(join(dir, 'outside', 'index.html'), 'x');
  await symlink(join(dir, 'outside'), join(dir, 'games', 'linked'));

  const port = 20000 + Math.floor(Math.random() * 20000);
  const php = spawn('php', ['-d', 'display_errors=1', '-d', 'error_reporting=-1', '-S', `127.0.0.1:${port}`, '-t', dir], { stdio: 'ignore', env: { ...process.env, WORD_BANK_DIR: '' } });
  const get = async (q = '') => {
    const r = await fetch(`http://127.0.0.1:${port}/${q}`, { redirect: 'manual' }), body = await r.text();
    assert.ok(!/Warning|Notice|Fatal|Deprecated/.test(body), q);
    return { code: r.status, body, to: r.headers.get('location') };
  };
  try {
    for (let i = 0; ; i++) { try { await fetch(`http://127.0.0.1:${port}/`); break; } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)); } }

    // Ana sayfa: yalnız herkese açık oyunlar, İngilizce; sınıflar bir düğmenin arkasında.
    const front = (await get()).body;
    assert.ok(front.includes('<html lang="en">') && front.includes('href="games/picks/"') && front.includes('For all'));
    assert.ok(front.includes('href="turkiye/"') && !front.includes('?sinif=') && !front.includes('Oyna<') && !front.includes('>Türkçe<'));
    assert.ok(!front.includes('games/two/') && !front.includes('games/demo-game/') && !front.includes('bank/"'));
    assert.ok(!/<h1[\s\S]*(Türkçe|Sınıf )/.test(front));

    // Türkiye: yalnız sınıflar (ve üniteye bağlanmamış denemeler).
    const home = (await get('turkiye/')).body;
    assert.ok(home.includes('<html lang="tr">') && home.includes('href="../turkiye/"'));
    for (const g of [1, 2, 3, 4, 5, 7]) assert.ok(home.includes(`href="${g}-sinif/"`), `grade ${g}`);
    assert.match(home, /2\. Sınıf<\/strong><span>7 ünite, 2 oyun/);
    assert.match(home, /3\. Sınıf<\/strong><span>6 ünite, yakında/);
    assert.ok(home.includes('games/demo-game/') && home.includes('games/broken/'));
    assert.ok(!home.includes('games/two/') && !home.includes('Görünmez') && !home.includes('linked'));

    // Sınıf: adlarıyla üniteler, oyun yok.
    const grade2 = (await get('turkiye/2-sinif/')).body;
    assert.ok(grade2.includes('Test &amp; Unit') && grade2.includes('Deneme Ünitesi') && grade2.includes('Classroom Life'));
    assert.ok(grade2.includes('href="1-unite/"') && grade2.indexOf('"1-unite/') < grade2.indexOf('"2-unite/'));
    assert.ok(!grade2.includes('9-unite') && /Empty Unit[\s\S]*Yakında/.test(grade2));
    assert.ok(!grade2.includes('/games/') && grade2.includes('home/units/g2u1.webp'));
    // Bankada olmayan sınıfın oyunu da bulunur.
    assert.ok((await get('turkiye/7-sinif/')).body.includes('Ünite 3'));
    assert.ok((await get('turkiye/7-sinif/3-unite/')).body.includes('games/far/'));

    // Ünite: oyunlar, önizleme resmi; resmi olmayan oyunda ünitenin resmi.
    const unit = (await get('turkiye/2-sinif/1-unite/')).body;
    assert.equal(unit.match(/href="\.\.\/\.\.\/\.\.\/games\/two\/"/g).length, 1);
    assert.match(unit, /src="\.\.\/\.\.\/\.\.\/games\/two\/preview\.webp\?v=\d+"/);
    assert.ok(unit.includes('href="../../../turkiye/2-sinif/"') && !unit.includes('games/evil/'));
    const evil = (await get('turkiye/2-sinif/2-unite/')).body;
    assert.ok(evil.includes('games/evil/') && !evil.includes('<script>alert') && evil.includes('home/units/g2u2.webp'));
    assert.ok((await get('turkiye/4-sinif/5-unite/')).body.includes('href="../../../games/picks/?grade=4&amp;unit=5"'));
    assert.equal((await get('turkiye/2-sinif/9-unite/')).code, 200);
    for (const q of ['turkiye/6-sinif/', 'turkiye/2-sinif/11-unite/']) assert.equal((await get(q)).code, 404, q);

    // Eski adresler hep çalışır: basılı karekodlar ve paylaşılmış bağlantılar.
    for (const [q, to] of [['?siniflar=1', '/turkiye/'], ['index.php?siniflar=1', '/turkiye/'], ['index.php?sinif=2', '/turkiye/2-sinif/'], ['index.php?sinif=4&unite=4', '/turkiye/4-sinif/4-unite/']]) {
      const r = await get(q);
      assert.deepEqual([r.code, r.to], [301, to], q);
    }

    for (const q of ['?sinif=99', '?sinif=x', '?sinif[]=2', '?sinif=', '?sinif=2&unite=77', '?sinif=2&unite[]=1', '?unite=1', '?sinif=../x']) assert.equal((await get(q)).code, 404, q);

    // Bozuk kayıt dosyası ya da eksik banka sayfayı kapatmaz.
    await writeFile(join(bank, 'changes.json'), 'bozuk');
    assert.ok((await get('turkiye/2-sinif/')).body.includes('School Life'));
    await rm(join(dir, 'bank'), { recursive: true });
    assert.ok((await get('turkiye/2-sinif/1-unite/')).body.includes('games/two/'));
  } finally { php.kill(); await rm(dir, { recursive: true, force: true }); }
});

test('every game has a preview picture for the front page', async () => {
  for (const name of ['match', 'school-life']) {
    const head = (await readFile(join('games', name, 'preview.webp'))).subarray(0, 12).toString('latin1');
    assert.ok(head.startsWith('RIFF') && head.endsWith('WEBP'), name);
  }
});
