// Oyunların içinden resim çekerken her oyunun nasıl oynanacağı (AG-107). shoot.mjs kullanır.
// Yeni oyun için çoğu zaman BURAYA BİR ŞEY YAZMAK GEREKMEZ: oyun ?test=1 ile açılınca window.<ad>.state = {screen, busy, text} veriyorsa
// ortak yol yeter: #level-N seçilir, #play'e basılır, sıra oyuncuya gelince resim çekilir, cümle state'ten okunur.
// Daha güzel bir an için act yazılır. act, ekrandaki İngilizce cümleyi döndürür (döndürmezse state'teki cümle alınır).
//   again: pencere pin boyuna geçince yapılacak (fareyi yeniden yerine götürmek gibi)
//   q: adrese eklenenler, key + set: kayıtlı ayarlar, play: sahnenin scenes.json içindeki "play" bilgisi
const tap = (p, at) => p.mouse.click(at.x, at.y);
const words = s => [...s.train, ...s.siding];
const clean = t => t.replace(/\s+/g, ' ').trim();
const until = async (ok, ms = 60000) => { for (const t = Date.now(); ;) { if (await ok()) return; if (Date.now() - t > ms) throw Error('Beklenen an gelmedi: ' + ok); await new Promise(r => setTimeout(r, 80)); } };

export const games = {
  champions: {key: 'champions-world'},
  echo: {key: 'echo-cave-world', act: async (p, g) => { const f = (await g.state()).fork; return f.signs.join(' or ') + '?'; }},
  freeze: {key: 'freeze-world', act: async (p, g) => { // el feneri aranan heykelin üstünde
    const s = await g.state(), b = await p.evaluate(i => freeze.box(i), s.targets[0]); await p.mouse.move(b.x + (b.w ?? 0) / 2, b.y + (b.h ?? 0) / 2, {steps: 6}); await p.waitForTimeout(2200); return s.text;
  }, again: async (p, g) => { const s = await g.state(), b = await p.evaluate(i => freeze.box(i), s.targets[0]); await p.mouse.move(b.x + b.w / 2, b.y + b.h / 2, {steps: 6}); }},
  clock: {act: async (p, g, play) => {
    for (let i = 0; i <= (play.at ?? 0); i++) {
      await g.ready(s => s.at === i); const s = await g.state(), k = s.tasks[i];
      if (k.kind === 'read') { if (i === play.at) break; await p.locator('#options button').nth(s.answers.indexOf(k.at)).click(); continue; }
      await p.evaluate(v => clock.set(v), k.at); await p.waitForTimeout(900); if (i < (play.at ?? 0)) await p.click('#ding');
    }
    return clean(await p.locator('#card').innerText()).match(/^[^.]+\./)[0];
  }},
  monster: {act: async (p, g) => {
    const suits = (x, w) => x.kind === w.kind && (!w.size || x.size === w.size) && (!w.colour || x.colour === w.colour);
    for (let n = 0; n < 24; n++) {
      const s = await g.state(), v = s.verdict; if (v.ok) break;
      const was = JSON.stringify([s.parts, v]);
      if (v.wrong.length) { await p.waitForTimeout(300); await tap(p, await p.evaluate(i => monster.spot(i), v.wrong.at(-1))); }
      else await tap(p, await p.evaluate(i => monster.tray(i), s.trays.findIndex(x => suits(x, v.need[0].want))));
      await until(async () => { const q = await g.state(); return JSON.stringify([q.parts, q.verdict]) !== was; }, 9000);
    }
    await p.waitForTimeout(900); return (await g.state()).order.text;
  }},
  'food-truck': {act: async (p, g) => {
    const put = async id => { const s = await g.state(); await tap(p, await p.evaluate(x => foodtruck.tub(x), id)); await until(async () => { const q = await g.state(); return q.settled && (s.base ? q.items.length === s.items.length + 1 : q.base === id); }); };
    await until(async () => (await g.state()).settled); let s = await g.state(); if (!s.base) await put(s.order.base);
    s = await g.state(); for (const m of s.check.missing) for (let k = 0; k < m.count; k++) await put(m.item);
    await p.waitForTimeout(500); return (await g.state()).order.text;
  }},
  moving: {act: async (p, g) => { // eşya, söylenen yerin üstünde tutulur
    const s = await g.state(), a = await p.evaluate(() => moving.hand()), b = await p.evaluate(x => moving.at(x), s.right[0]);
    await p.mouse.move(a.x, a.y); await p.mouse.down(); for (let i = 1; i <= 8; i++) await p.mouse.move(a.x + (b.x - a.x) * i / 8, a.y + (b.y - a.y) * i / 8);
    await until(async () => (await g.state()).focus === s.right[0], 9000); await p.waitForTimeout(700); return s.task.text;
  }, again: async (p, g) => { const b = await p.evaluate(x => moving.at(x), (await g.state()).right[0]); await p.mouse.move(b.x + 6, b.y + 6); await p.mouse.move(b.x, b.y, {steps: 4}); }},
  train: {act: async (p, g) => { // son kelime dışında hepsi bağlanır
    const s = await g.state(), way = s.ways[0];
    for (const w of way.slice(0, -1)) { const n = (await g.state()).train.length; await tap(p, await p.evaluate(x => train.at(x, false), w)); await until(async () => { const q = await g.state(); return q.train.length === n + 1 && !q.flying; }, 15000); }
    await p.waitForTimeout(500); return s.text;
  }},
  taxi: {ready: s => s.move && !s.busy, text: s => s.line},
  cowboy: {hook: 'cowboy', play: '#start', ready: s => s.open, act: async (p, g, play) => {
    for (let i = 0; i < (play.at ?? 0); i++) { await p.waitForFunction(n => cowboy.open && cowboy.at === n, i, {timeout: 60000}); await p.evaluate(() => cowboy.shot(cowboy.ask.answer)); await p.waitForFunction(n => cowboy.at > n && cowboy.open, i, {timeout: 120000}); }
    await p.waitForFunction(() => cowboy.open && cowboy.stage.targets.every(t => t.state !== 'up' || t.show > .9), null, {timeout: 60000});
    // Silah resme girmez: Pinterest çocuk içeriğinde silahı geri çevirebilir.
    await p.evaluate(() => { const s = cowboy.stage; s.raise(false); s.gun?.setEnabled?.(false); }); await p.addStyleTag({content: '#aim,#cross{display:none!important}'}); await p.waitForTimeout(900);
    const a = await p.evaluate(() => cowboy.ask); return a.kind === 'hear' ? a.say : a.text;
  }},
  match: {key: 'word-match-world', play: '#dive', hook: 'game', ready: s => s.match && !s.busy, act: async (p, g, play) => {
    let word = '';
    for (let n = 0; n < (play.pairs ?? 1); n++) { // son çift açılınca kelime ve resmi ortada büyük durur
      await p.waitForFunction(() => game.match && !game.busy, null, {timeout: 30000});
      const [a, b, en] = await p.evaluate(() => { const c = game.match.closed[0], d = game.match.closed.find(x => x.pair === c.pair && x !== c); return [c.id, d.id, c.word.en]; });
      for (const id of [a, b]) await p.locator(`.clam[data-id="${id}"]`).click({force: true}); word = en; await p.locator('#tray.pair').waitFor({timeout: 20000}); await p.waitForTimeout(500);
    }
    return word;
  }},
  wheel: {key: 'word-wheel-world', play: '#start', hook: 'game', ready: s => !s.busy, act: async (p, g, play) => {
    await p.locator('.spin:enabled').first().waitFor({timeout: 60000}); if (play.wheel) { await p.waitForTimeout(1200); return 'Spin the wheel!'; } await p.evaluate(() => game.force(2)); await p.locator('.spin:enabled').first().click({force: true});
    await p.locator('#quiz').waitFor({timeout: 60000}); await p.waitForTimeout(1200); return clean(await p.locator('#quiz').innerText());
  }},
  snake: {key: 'word-snake-world', play: '#start', hook: '__snake', ready: s => s.game?.running, act: async (p, g, play) => {
    await p.waitForTimeout(play.wait ?? 2500); return 'Find the ' + await p.evaluate(() => __snake.game.target.en) + '.';
  }},
  achoo: {key: 'achoo', act: async (p, g, play) => {
    const PAIR = ['eye', 'ear', 'arm', 'hand', 'leg', 'foot'];
    for (let i = 0; i < (play.at ?? 4); i++) { await g.ready(); const s = await g.state(); if (s.wanted || !s.asked) break; const [a, b] = await p.evaluate(([k, id]) => [achoo.tile(k), achoo.slot(id, k)], [s.asked, PAIR.includes(s.asked) ? s.asked + 'R' : s.asked]); await tap(p, a); await tap(p, b); await until(async () => (await g.state()).marks.length > i); }
    await g.ready(); await p.waitForTimeout(600); return clean(await p.locator('#card,#say,#ask').first().innerText());
  }},
  'body-words': {key: 'body-words', act: async (p, g, play) => {
    for (let i = 0; i < (play.at ?? 4); i++) { await g.ready(); const s = await g.state(), x = s.slots.find(x => !x.on); await p.click(`.word[data-word="${x.en}"]`); await p.click(`.slot[data-slot="${x.en}"]`); await until(async () => (await g.state()).at > i); if (i === play.at - 1) { await p.waitForTimeout(700); return clean((await g.state()).say); } }
  }},
  'hot-or-cold': {play: '#play', act: async (p, g, play) => {
    for (let i = 0; i < (play.at ?? 0); i++) { await g.ready(s => s.at === i); const s = await g.state(); await p.locator(`.sky[data-sky="${s.want}"]`).click(); await until(async () => (await g.state()).at > i); }
    await g.ready(s => s.at === (play.at ?? 0)); await p.waitForTimeout(900); return clean(await p.locator('#say').innerText());
  }},
  'crazy-weather': {key: 'crazy-weather', act: async (p, g, play) => {
    for (let i = 0; i < 40; i++) { await g.ready(); const s = await g.state(); if (!s.ask && s.at >= (play.at ?? 3)) return clean(await p.locator('#say').innerText());
      if (s.ask) { await p.click(`.face[data-face="${s.ask}"]`); await until(async () => (await g.state()).ask !== s.ask); } else { await p.click(`.item[data-item="${s.want}"]`); await until(async () => (await g.state()).at > s.at); } }
  }},
  'free-time': {key: 'free-time', act: async (p, g) => {
    const s = await g.state(); if (s.asked) return clean(await p.locator('#card,#say').first().innerText());
    if (await p.locator('.tray .tile').count()) { const way = ['I', 'like', s.like, 'but', 'I', "don't", 'like', s.not]; for (const w of way.slice(0, -1)) { await p.locator(`.tray .tile[data-w="${w}"]`).first().click(); await p.waitForTimeout(250); } return `I like ${s.like}, but I don't like ${s.not}.`; }
    await p.locator(`.pcard[data-act="${s.like}"]`).click(); await p.locator('[data-box=like]').click(); await p.waitForTimeout(900); return `I like ${s.like}, but I don't like ${s.not}.`;
  }},
  'secret-friend': {key: 'secret-friend', act: async (p, g, play) => {
    for (let i = 0; i < 60; i++) { await g.ready(s => !s.busy || s.phase === 'found'); const s = await g.state();
      if (s.phase === (play.phase ?? 'close') && s.asked.length >= (play.asked ?? 1)) { await p.waitForTimeout(900); return `Do you like ${s.asked.at(-1)?.[0]}?`; }
      if (s.phase === 'ask') await p.click(`.act[data-act="${s.acts.find(a => !s.asked.some(x => x[0] === a))}"]`); else if (s.phase === 'help') await p.click(`[data-help=${s.sound}]`); else if (s.phase === 'close') await p.click(`.win[data-kid="${s.need[0]}"]`); await p.waitForTimeout(400); }
  }},
  'balloon-battle': {key: 'balloon-battle', ready: s => s.screen === 'play', act: async (p, g) => { await p.waitForTimeout(1500); const s = await g.state(); return s.players.flatMap(x => x.balls).filter(b => b.y > 60 && b.y < 600).map(b => b.en).slice(0, 5).join(', '); }},
  'school-life': {hook: 'location', ready: () => true, act: async (p, g, play) => {
    await p.selectOption('#pace', 'easy'); await p.check('#open-all', {force: true}); await p.click(`[data-route="${play.route ?? 0}"]`); await p.waitForFunction(() => document.querySelectorAll('#choices button').length === 3, null, {timeout: 60000}); await p.waitForTimeout(3000);
    return clean(await p.locator('#word,#prompt,#question,#target').first().innerText().catch(() => '')) + ' | ' + clean(await p.locator('#choices').innerText());
  }}
};
