// index.php'yi gerçek PHP ile, geçici bir örnek sitede dener.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFile, mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('front page groups games by grade and unit', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'games-index-'));
  const game = async (name, meta, index = 'index.html') => {
    await mkdir(join(dir, 'games', name), { recursive: true });
    if (index) await writeFile(join(dir, 'games', name, index), 'x');
    if (meta !== undefined) await writeFile(join(dir, 'games', name, 'game.json'), typeof meta === 'string' ? meta : JSON.stringify(meta));
  };
  await copyFile('index.php', join(dir, 'index.php'));
  await writeFile(join(dir, 'units.php'), "<?php return [2 => [1 => 'Test <b>&</b> Ünite', 3 => ''], 3 => [], 5 => [], 6 => []];");
  await game('two', { title: 'İki Yer', units: [{ grade: 2, unit: 1 }, { grade: 4, unit: 5 }, { grade: 2, unit: 1 }] });
  await game('evil', { title: '<script>alert(1)</script>Kötü "ad"', units: [{ grade: 2, unit: 2 }, { grade: '2', unit: -1 }, 7] });
  await game('demo-game', { title: 'Deneme', status: 'demo' }, 'index.php');
  await game('broken', 'json değil');
  await game('picks', { title: 'Seçmeli', picker: true, units: [{ grade: 4, unit: 5 }] });
  await game('no-index', { title: 'Görünmez' }, null);
  await game('bad name', { title: 'Görünmez' });
  await mkdir(join(dir, 'outside')); await writeFile(join(dir, 'outside', 'index.html'), 'x');
  await symlink(join(dir, 'outside'), join(dir, 'games', 'linked'));

  await mkdir(join(dir, 'games', 'school-life'));
  for (const file of ['index.html', 'game.json']) {
    await copyFile(join('games', 'school-life', file), join(dir, 'games', 'school-life', file));
  }

  const port = 20000 + Math.floor(Math.random() * 20000);
  const php = spawn('php', ['-d', 'display_errors=1', '-d', 'error_reporting=-1', '-S', `127.0.0.1:${port}`, '-t', dir], { stdio: 'ignore' });
  const get = async (q = '') => { const r = await fetch(`http://127.0.0.1:${port}/index.php${q}`); return { code: r.status, body: await r.text() }; };
  try {
    for (let i = 0; ; i++) { try { await get(); break; } catch (e) { if (i > 50) throw e; await new Promise(r => setTimeout(r, 100)); } }
    const home = await get();
    for (const g of [2, 3, 4]) assert.ok(home.body.includes(`href="?sinif=${g}"`), `grade ${g}`);
    assert.match(home.body, /2\. Sınıf<\/strong><span>3 oyun/);
    assert.match(home.body, /6\. Sınıf<\/strong><span>Yakında/);
    assert.ok(home.body.includes('games/demo-game/') && home.body.includes('games/broken/'));
    assert.ok(!home.body.includes('games/two/') && !home.body.includes('Görünmez') && !home.body.includes('linked'));

    const grade2 = home.body.split('data-grade="2"')[1].split('data-grade="3"')[0];
    assert.ok(grade2.includes('href="games/school-life/?grade=2"') && grade2.includes('Schoolyard Express'));
    assert.ok(grade2.includes('Ünite seçmeli'));
    // Kelime bankasından okuyan oyun 1-5. sınıfların hepsinde, seçilen üniteyle açılır.
    assert.equal(home.body.split('games/school-life/').length, 6);
    assert.ok((await get('?sinif=5')).body.includes('href="games/school-life/?grade=5&amp;unit=8"'));
    assert.ok(!(await get('?sinif=6')).body.includes('games/school-life/'));
    const two = await get('?sinif=2');
    assert.equal(two.body.split('games/school-life/').length, 7);
    assert.ok(two.body.split('Ünite 2')[0].includes('href="games/school-life/?grade=2&amp;unit=1"'));
    assert.equal(two.body.match(/games\/two\//g).length, 1);
    assert.ok(two.body.includes('Ünite 1: Test &amp; Ünite'));
    assert.ok(two.body.indexOf('Ünite 1') < two.body.indexOf('Ünite 2') && two.body.indexOf('Ünite 2') < two.body.indexOf('Ünite 3'));
    assert.ok(!two.body.includes('<script') && !two.body.includes('demo-game'));
    assert.ok((await get('?sinif=4')).body.includes('Ünite 5'));
    assert.ok((await get('?sinif=4')).body.includes('href="games/picks/?grade=4&amp;unit=5"'));
  assert.ok((await get('?sinif=6')).body.includes('yakında'));
    for (const q of ['?sinif=9', '?sinif=x', '?sinif[]=2', '?sinif=']) assert.equal((await get(q)).code, 404, q);
    for (const p of [home, two]) assert.ok(!/Warning|Notice|Fatal|Deprecated/.test(p.body));
  } finally { php.kill(); await rm(dir, { recursive: true, force: true }); }
});
