// Dünya kelime havuzunun öğretmen sayfası. Kelimeler oyunlarla birlikte gelir (docs/WORLD_WORDS.md); burada dinlenir ve gizlenir.
import { SoundEngine } from './voice.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const voice = new SoundEngine({ base: 'voices/' });
// Etiket: kelimenin oyunlarda ne işe yarayacağı (scripts/world/tags.json). Bir kelimenin birden çok etiketi olabilir.
const TAGS = { food: 'Yiyecek', fruit: 'Meyve', vegetable: 'Sebze', drink: 'İçecek', meal: 'Öğün', tableware: 'Mutfak eşyası', place: 'Gidilecek yer', town: 'Şehirde yer', 'nature-place': 'Doğada yer', room: 'Oda', furniture: 'Mobilya', thing: 'Taşınabilir eşya', 'school-thing': 'Okul eşyası', toy: 'Oyuncak', container: 'İçine konur', vehicle: 'Taşıt', instrument: 'Çalgı', clothes: 'Giysi', accessory: 'Aksesuar', 'body-part': 'Vücut', 'animal-part': 'Hayvanın bölümü', look: 'Dış görünüş', person: 'Kişi', 'family-member': 'Aile', job: 'Meslek', character: 'Masal kişisi', pet: 'Evcil hayvan', 'farm-animal': 'Çiftlik hayvanı', 'wild-animal': 'Vahşi hayvan', 'sea-animal': 'Deniz hayvanı', 'small-animal': 'Böcek', colour: 'Renk', shape: 'Şekil', size: 'Boyut', feeling: 'Duygu', 'character-trait': 'Kişilik', taste: 'Tat', weather: 'Hava', day: 'Gün', month: 'Ay', season: 'Mevsim', 'day-part': 'Günün bölümü', subject: 'Ders', ability: '"Can" ile söylenir', sport: 'Spor', daily: 'Günlük iş', chore: 'Ev işi', 'free-time': 'Boş zaman', preposition: 'Yer edatı', direction: 'Yön', 'place-to-visit': 'Ülke (gezilir)' };
const USES = { order: 'Sipariş', like: 'Sevmek', where: 'Nerede?', place: 'Yerleştirme', direction: 'Yol tarifi', person: 'Kişi tarifi', find: 'Bulma', count: 'Sayma', opposite: 'Zıt anlam', weather: 'Hava', day: 'Gün', can: 'Can', now: 'Şu an', story: 'Hikâye', travel: 'Seyahat', time: 'Saat' };
const GAME = { starter: 'Başlangıç paketi', core: 'Ortak kalıplar' }, open = new Set();
const fold = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
let pool = { topics: [], words: [], sentences: [], patterns: [] }, pictures = null, hidden = new Set(), topic = '', kind = 'words', heard = 0;

async function json(path, options) {
  const r = await fetch(path, { cache: 'no-cache', ...options });
  const body = await r.json().catch(() => { throw Error('Sunucu beklenmeyen bir cevap verdi. PHP çalışıyor mu?'); });
  if (body.state) { gate(); throw Object.assign(Error(''), { gate: true }); }
  if (!r.ok) throw Error(body.error ?? 'Sunucuya ulaşılamadı.');
  return body;
}
const api = (action, data = {}) => json('api.php', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Word-Bank': '1' }, body: JSON.stringify({ action, ...data }) });
function gate(text = 'Bu sayfa da kelime bankasının parolasıyla açılır. Önce oradan giriş yapın, sonra bu sayfaya dönün.') {
  $('app').hidden = true; $('gate').hidden = false; $('gate-text').textContent = text;
}
let toastTimer;
function toast(text, undo) {
  $('toast-text').textContent = text; $('toast-undo').hidden = !undo; $('toast-undo').onclick = undo ? () => { $('toast').hidden = true; undo(); } : null;
  $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 6000);
}
function paint(node, name) {
  for (const s of Object.values(pictures?.sheets ?? {})) {
    const i = s.pictures.indexOf(name); if (i < 0) continue;
    const x = i % pictures.cols, y = Math.floor(i / pictures.cols);
    node.classList.add('img'); node.style.backgroundImage = `url("world/${s.file}")`; node.style.backgroundSize = `${pictures.cols * 100}% ${s.rows * 100}%`;
    node.style.backgroundPosition = `${x / (pictures.cols - 1) * 100}% ${s.rows > 1 ? y / (s.rows - 1) * 100 : 0}%`; return true;
  }
  return false;
}
async function listen(x, button) {
  const turn = ++heard; button.classList.add('busy');
  try { for (const [text, who] of [[x.en, 'main'], ...x.reply ? [[x.reply, 'second']] : []]) { const got = await voice.say(text, { voice: who }); if (turn !== heard) return; if (got === 'device') toast('Bu metnin kaydı yok; cihazın sesiyle okundu.'); if (got === 'none') return; } }
  finally { button.classList.remove('busy'); }
}
async function hide(x, on) {
  try {
    await api('world-set', { ids: [x.id], hidden: on }); on ? hidden.add(x.id) : hidden.delete(x.id); render();
    toast(on ? `“${x.en}” artık oyunlarda çıkmaz.` : `“${x.en}” yeniden oyunlarda.`, on ? () => hide(x, false) : undefined);
  } catch (e) { if (!e.gate) toast(e.message); }
}
const tagged = x => (x.tags ?? (x.words ?? []).flatMap(id => pool.words.find(w => w.id === id)?.tags ?? [])).includes($('tag').value);
const name = id => pool.words.find(w => w.id === id)?.en ?? id;
/** Kalıp: boşluklu cümle; dokununca ondan kurulan cümleler açılır. */
function patternRow(p, all) {
  const off = hidden.has(p.id), blank = t => t.replace(/\{is:\d\}/g, "'s").replace(/\{[^}]+\}/g, '___');
  const more = el('button', { textContent: `${p.lines.length} cümle ${open.has(p.id) ? '▴' : '▾'}`, onclick: () => { open.has(p.id) ? open.delete(p.id) : open.add(p.id); render(); } }); more.setAttribute('aria-expanded', String(all || open.has(p.id)));
  const act = el('button', { textContent: off ? 'Yeniden göster' : 'Gizle', className: off ? 'ask' : '', onclick: () => hide({ id: p.id, en: blank(p.en) }, !off) }); act.setAttribute('aria-label', `${act.textContent}: ${blank(p.en)}`);
  const n = el('div', { className: 'row pattern sentence' + (off ? ' off' : '') }, el('span', { className: 'pic' }), el('span', { className: 'en ruled', textContent: blank(p.en), lang: 'en' }), el('span', { className: 'tr', textContent: [p.reply ? `Cevap: ${blank(p.reply)}` : '', p.ask ? `Sorusu: ${p.ask}` : '', USES[p.use] ?? p.use, `Seviye ${p.level}+`, p.games.map(g => 'oyun: ' + (GAME[g] ?? g)).join(', ')].filter(Boolean).join(' · ') }), el('span', { className: 'acts' }, more, act));
  n.dataset.id = p.id; return [n, ...all || open.has(p.id) ? p.lines.map(l => { const r = row({ ...l, words: l.fill.filter(f => pool.words.some(w => w.id === f)) }); r.classList.add('made', 'sentence'); return r; }) : []];
}
function row(x) {
  const off = hidden.has(x.id), pic = el('span', { className: 'pic' }), zoomable = kind === 'words' && paint(pic, x.pic);
  const hear = el('button', { className: 'hear', textContent: '🔊' }); hear.setAttribute('aria-label', 'Dinle: ' + x.en); hear.onclick = () => listen(x, hear);
  const text = [el('span', { className: 'en ruled', textContent: x.en, lang: 'en' }), el('span', { className: 'tr', textContent: [x.reply ? `Cevap: ${x.reply}` : '', `Seviye ${x.level}`, x.tags?.map(t => TAGS[t] ?? t).join(', '), x.opposite ? `zıttı: ${name(x.opposite)}` : '', x.words?.length ? `kelimeleri: ${x.words.map(name).join(', ')}` : '', (x.games ?? []).filter(g => g !== 'starter').map(g => 'oyun: ' + (GAME[g] ?? g)).join(', ')].filter(Boolean).join(' · ') })];
  if (zoomable) pic.onclick = () => { const big = el('div'), d = el('dialog', { className: 'zoom' }, big, el('p', { textContent: x.en, lang: 'en' }), el('button', { textContent: 'Kapat', type: 'button' })); paint(big, x.pic); big.classList.remove('img'); d.onclick = () => d.close(); d.onclose = () => d.remove(); document.body.append(d); d.showModal(); };
  const act = el('button', { textContent: off ? 'Yeniden göster' : 'Gizle', className: off ? 'ask' : '', onclick: () => hide(x, !off) }); act.setAttribute('aria-label', `${act.textContent}: ${x.en}`);
  const n = el('div', { className: 'row' + (kind === 'sentences' ? ' sentence' : '') + (off ? ' off' : '') }, pic, ...text, hear, el('span', { className: 'acts' }, act)); n.dataset.id = x.id; return n;
}
function render() {
  const tag = $('tag').value, q = fold($('search').value.trim()), game = $('game').value, only = $('filter').value === 'hidden';
  const fits = x => (!game || x.games.includes(game)) && (!only || hidden.has(x.id)) && (!tag || tagged(x)), here = k => k === 'patterns' ? patterns() : pool[k].filter(x => fits(x) && (tag && !q || (q ? fold([x.en, x.reply ?? '', ...x.alt ?? []].join(' ')).includes(q) : x.topic === topic)));
  // Aramada ve gizlenenlerde kalıbın yalnız uyan cümleleri görünür.
  const patterns = () => pool.patterns.filter(p => (!game || p.games.includes(game)) && (q || only || tag || p.topic === topic)).map(p => { const own = !q && !tag && only && hidden.has(p.id); return { ...p, lines: own ? p.lines : p.lines.filter(l => (!only || hidden.has(l.id)) && (!tag || tagged({ words: l.fill })) && (!q || fold(l.en + ' ' + (l.reply ?? '')).includes(q))), own }; }).filter(p => p.own || p.lines.length);
  $('topics').hidden = !!q || !!tag;
  $('topics').replaceChildren(...pool.topics.map(t => { const n = pool.words.filter(w => w.topic === t.id && fits(w)).length, b = el('button', { onclick: () => { topic = t.id; render(); } }, el('span', { textContent: t.name, lang: 'en' }), el('small', { textContent: String(n) })); if (t.id === topic) b.setAttribute('aria-current', 'true'); return b; }));
  $('title').textContent = q ? 'Arama sonuçları' : tag ? TAGS[tag] ?? tag : pool.topics.find(t => t.id === topic)?.name ?? ''; $('title').lang = q || tag ? 'tr' : 'en';
  $('about').textContent = `Havuzda ${pool.words.length} kelime ve ${pool.sentences.length} cümle var; ${pool.patterns.length} kalıptan ${pool.patterns.reduce((n, p) => n + p.lines.length, 0)} cümle daha kurulur. Bütün dünyaya açık oyunlar bunları kullanır.`;
  $('tabs').replaceChildren(...[['words', 'Kelimeler'], ['sentences', 'Cümleler'], ['patterns', 'Kalıplar']].map(([k, t]) => { const b = el('button', { textContent: `${t} (${here(k).length})`, onclick: () => { kind = k; render(); } }); b.setAttribute('aria-pressed', String(kind === k)); return b; }));
  const list = here(kind).sort((a, b) => a.level - b.level), nodes = [];
  for (const l of [1, 2, 3]) { const some = list.filter(x => x.level === l); if (some.length) nodes.push(el('h3', { className: 'group', textContent: `Seviye ${l}` }), ...some.flatMap(x => kind === 'patterns' ? patternRow(x, !!q || only) : [row(x)])); }
  $('list').replaceChildren(...nodes.length ? nodes : [el('p', { className: 'empty', textContent: only ? 'Burada gizlenen kayıt yok.' : 'Buna uyan kayıt yok.' })]);
}
for (const [id, e] of [['search', 'input'], ['tag', 'change'], ['game', 'change'], ['filter', 'change']]) $(id).addEventListener(e, render);
try {
  const [h, p, m, s] = await Promise.all([api('world'), json('world/words.json'), json('world/patterns.json'), json('world/pictures.json').catch(() => null)]);
  hidden = new Set(h.hidden); pool = { ...p, patterns: m.patterns }; pictures = s; topic = pool.topics[0]?.id ?? '';
  $('game').replaceChildren(el('option', { value: '', textContent: 'Bütün oyunlar' }), ...[...new Set([...pool.words, ...pool.patterns].flatMap(w => w.games))].map(g => el('option', { value: g, textContent: GAME[g] ?? g })));
  const used = new Set(pool.words.flatMap(w => w.tags ?? [])); $('tag').replaceChildren(el('option', { value: '', textContent: 'Bütün etiketler' }), ...[...used].map(t => el('option', { value: t, textContent: TAGS[t] ?? t })).sort((a, b) => a.textContent.localeCompare(b.textContent, 'tr')));
  $('app').hidden = false; render();
} catch (e) { if (!e.gate) gate(e.message || 'Havuz okunamadı.'); }
