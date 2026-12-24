// Dünya kelime havuzunun öğretmen sayfası. Kelimeler oyunlarla birlikte gelir (docs/WORLD_WORDS.md); burada dinlenir ve gizlenir.
import { SoundEngine } from './voice.js';

const $ = id => document.getElementById(id);
const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const voice = new SoundEngine({ base: 'voices/' });
const fold = s => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
let pool = { topics: [], words: [], sentences: [] }, pictures = null, hidden = new Set(), topic = '', kind = 'words', heard = 0;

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
function row(x) {
  const off = hidden.has(x.id), pic = el('span', { className: 'pic' }), zoomable = kind === 'words' && paint(pic, x.pic);
  const hear = el('button', { className: 'hear', textContent: '🔊' }); hear.setAttribute('aria-label', 'Dinle: ' + x.en); hear.onclick = () => listen(x, hear);
  const text = [el('span', { className: 'en ruled', textContent: x.en, lang: 'en' }), el('span', { className: 'tr', textContent: [x.reply ? `Cevap: ${x.reply}` : '', `Seviye ${x.level}`, x.games.filter(g => g !== 'starter').map(g => 'oyun: ' + g).join(', ')].filter(Boolean).join(' · ') })];
  if (zoomable) pic.onclick = () => { const big = el('div'), d = el('dialog', { className: 'zoom' }, big, el('p', { textContent: x.en, lang: 'en' }), el('button', { textContent: 'Kapat', type: 'button' })); paint(big, x.pic); big.classList.remove('img'); d.onclick = () => d.close(); d.onclose = () => d.remove(); document.body.append(d); d.showModal(); };
  const act = el('button', { textContent: off ? 'Yeniden göster' : 'Gizle', className: off ? 'ask' : '', onclick: () => hide(x, !off) }); act.setAttribute('aria-label', `${act.textContent}: ${x.en}`);
  const n = el('div', { className: 'row' + (kind === 'sentences' ? ' sentence' : '') + (off ? ' off' : '') }, pic, ...text, hear, el('span', { className: 'acts' }, act)); n.dataset.id = x.id; return n;
}
function render() {
  const q = fold($('search').value.trim()), game = $('game').value, only = $('filter').value === 'hidden';
  const fits = x => (!game || x.games.includes(game)) && (!only || hidden.has(x.id)), here = k => pool[k].filter(x => fits(x) && (q ? fold([x.en, x.reply ?? '', ...x.alt ?? []].join(' ')).includes(q) : x.topic === topic));
  $('topics').hidden = !!q;
  $('topics').replaceChildren(...pool.topics.map(t => { const n = pool.words.filter(w => w.topic === t.id && fits(w)).length, b = el('button', { onclick: () => { topic = t.id; render(); } }, el('span', { textContent: t.name, lang: 'en' }), el('small', { textContent: String(n) })); if (t.id === topic) b.setAttribute('aria-current', 'true'); return b; }));
  $('title').textContent = q ? 'Arama sonuçları' : pool.topics.find(t => t.id === topic)?.name ?? ''; $('title').lang = q ? 'tr' : 'en';
  $('about').textContent = `Havuzda ${pool.words.length} kelime ve ${pool.sentences.length} cümle var. Bütün dünyaya açık oyunlar bunları kullanır.`;
  $('tabs').replaceChildren(...[['words', 'Kelimeler'], ['sentences', 'Cümleler']].map(([k, t]) => { const b = el('button', { textContent: `${t} (${here(k).length})`, onclick: () => { kind = k; render(); } }); b.setAttribute('aria-pressed', String(kind === k)); return b; }));
  const list = here(kind).sort((a, b) => a.level - b.level), nodes = [];
  for (const l of [1, 2, 3]) { const some = list.filter(x => x.level === l); if (some.length) nodes.push(el('h3', { className: 'group', textContent: `Seviye ${l}` }), ...some.map(row)); }
  $('list').replaceChildren(...nodes.length ? nodes : [el('p', { className: 'empty', textContent: only ? 'Burada gizlenen kayıt yok.' : 'Buna uyan kayıt yok.' })]);
}
for (const [id, e] of [['search', 'input'], ['game', 'change'], ['filter', 'change']]) $(id).addEventListener(e, render);
try {
  const [h, p, s] = await Promise.all([api('world'), json('world/words.json'), json('world/pictures.json').catch(() => null)]);
  hidden = new Set(h.hidden); pool = p; pictures = s; topic = pool.topics[0]?.id ?? '';
  $('game').replaceChildren(el('option', { value: '', textContent: 'Bütün oyunlar' }), ...[...new Set(pool.words.flatMap(w => w.games))].map(g => el('option', { value: g, textContent: g === 'starter' ? 'Başlangıç paketi' : g })));
  $('app').hidden = false; render();
} catch (e) { if (!e.gate) gate(e.message || 'Havuz okunamadı.'); }
