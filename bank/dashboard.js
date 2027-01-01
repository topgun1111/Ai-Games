// Kelime bankası paneli. Bütün banka bir kez yüklenir; arama ve süzme cihazda yapılır.
import { SoundEngine } from './voice.js';

const voice = new SoundEngine({ base: 'voices/' });
/** Öğrencinin oyunda duyacağı sesle okur. */
const NO_SOUND = {
  files: () => `Ses dosyası indirilemedi${voice.detail ? ` (${voice.detail})` : ''}. Sunucu uygulamasını ve bağlantıyı denetleyin.`,
  locked: () => 'Tarayıcı ses çıkışını açmadı. Sayfayı yenileyip yeniden dokunun.',
  decode: () => 'Tarayıcı ses dosyasını açamadı. Chrome ile deneyin.',
  missing: () => 'Bu metnin insan sesi kaydı yok.',
};
let heard = 0, ready = '';
/** Satırı okur. İndirme ve okuma sürerken düğme renklenir; ses çıkmazsa nedeni yazılır. */
async function listen(lines, button) {
  const turn = ++heard;
  if (button) button.classList.add('busy');
  try {
    for (const [text, who] of lines) {
      const got = await voice.say(text, { voice: who });
      if (turn !== heard) return;
      const why = NO_SOUND[voice.problem]?.();
      if (why) toast(got === 'device' ? why + ' Cihazın sesiyle okundu.' : why);
      if (got === 'none') return;
    }
  } finally { button?.classList.remove('busy'); }
}

const $ = id => document.getElementById(id);

// Kelime resimleri: oyunlardaki eşlemenin aynısı (engine/pictures.ts). Sayfalar ancak ekrana gelince iner.
const pictures = { index: null, words: null };
async function loadPictureLists() {
  const read = async name => { try { const x = await (await fetch('pictures/' + name, { cache: 'no-cache' })).json(); return x.v === 1 ? x : null; } catch { return null; } };
  [pictures.index, pictures.words] = await Promise.all([read('index.json'), read('words.json')]);
}
/** Kaydın resmi: { file, x, y, cols, rows } ya da null. */
function pictureFor(x) {
  if (x.kind !== 'word') return null;
  const find = (sheets, name, cols) => {
    for (const s of sheets) { const i = s?.pictures.indexOf(name) ?? -1; if (i >= 0) return { file: s.file, x: i % cols, y: Math.floor(i / cols), cols, rows: s.rows }; }
    return null;
  };
  const w = pictures.words, key = x.en.trim().toLowerCase();
  const own = !w ? null : Object.hasOwn(w.ids, x.id) ? w.ids[x.id] : x.emoji || x.type === 'number' ? null : Object.hasOwn(w.en, key) ? w.en[key] : null;
  if (own) return find(Object.values(w.sheets), own, w.cols);
  const e = pictures.index;
  return x.emoji && e ? find([e.units[`g${x.grade}u${x.unit}`], ...Object.values(e.units)], x.emoji, e.cols) : null;
}
function paint(node, p) {
  node.style.backgroundImage = `url("pictures/${p.file}")`;
  node.style.backgroundSize = `${p.cols * 100}% ${p.rows * 100}%`;
  node.style.backgroundPosition = `${p.x / (p.cols - 1) * 100}% ${p.rows > 1 ? p.y / (p.rows - 1) * 100 : 0}%`;
}
/** Resmi büyük gösterir; dokununca kapanır. */
function zoom(x, p) {
  const big = el('div'), d = el('dialog', { className: 'zoom' }, big, el('p', { textContent: x.en, lang: 'en' }), el('button', { textContent: 'Kapat', type: 'button' }));
  paint(big, p);
  d.onclick = () => d.close();
  d.onclose = () => d.remove();
  document.body.append(d);
  d.showModal();
}
const el = (tag, props = {}, ...children) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...children);
  return n;
};
const WORD_TYPES = { noun: 'İsim', verb: 'Fiil', adjective: 'Sıfat', adverb: 'Zarf', number: 'Sayı', phrase: 'Kalıp', other: 'Diğer' };
const SENTENCE_TYPES = { question: 'Soru', statement: 'Düz cümle', instruction: 'Yönerge', social: 'Günlük ifade' };
const ORIGINS = {
  meb: 'Müfredatta geçiyor.',
  added: 'Müfredattaki konu ve yapılara göre hazırlandı; müfredat metninde aynen geçmez.',
  teacher: 'Siz eklediniz.',
};

let bank = { units: [], items: [], grades: {} };
let grade = 2, unit = 1, kind = 'word';
let selecting = false, selected = new Set(), editing = null, unitMode = null;

// ---- Sunucu ----
async function api(action, data = {}) {
  let r, body;
  try {
    r = await fetch('api.php', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Word-Bank': '1' }, body: JSON.stringify({ action, ...data }) });
    body = await r.json();
  } catch {
    throw Error(r ? 'Sunucu beklenmeyen bir cevap verdi. PHP çalışıyor mu?' : 'Sunucuya ulaşılamadı. Bağlantıyı kontrol edip tekrar deneyin.');
  }
  if (body.state) { gate(body.state, body.error); throw Object.assign(Error(''), { gate: true }); }
  if (!r.ok) throw Error(body.error);
  return body;
}
// Panelin başka sayfasından girişe gelindiyse oraya dönülür (dashboard/page.php).
const NEXT = { visits: '../dashboard/', bots: '../dashboard/bots.php', ideas: '../dashboard/ideas.php', pins: '../dashboard/pins.php' }[new URLSearchParams(location.search).get('next')];
async function load() {
  if (NEXT) { await api('world'); location.replace(NEXT); return; }
  [bank] = await Promise.all([api('all'), pictures.words ? null : loadPictureLists()]);
  $('gate').hidden = true;
  $('app').hidden = false;
  if (!unitOf(grade, unit)) { const u = bank.units.find(u => u.grade === grade) ?? bank.units[0]; if (u) ({ grade, unit } = u); }
  render();
}
/** Kaydet, bankayı tazele, sonucu bildir. */
async function change(action, data, message, undo) {
  const result = await api(action, data);
  await load();
  toast(typeof message === 'function' ? message(result) : message, undo);
  return result;
}
const guard = (errorBox, work) => async event => {
  event?.preventDefault();
  const button = event?.submitter ?? event?.currentTarget;
  if (button) button.disabled = true;
  if (errorBox) $(errorBox).textContent = '';
  try { await work(event); }
  catch (e) { if (!e.gate) { if (errorBox) $(errorBox).textContent = e.message; else toast(e.message); } }
  finally { if (button) button.disabled = false; }
};

// ---- Giriş ----
// login: şifre sorar. setup: ilk şifre ('mail': bağlantı e-postayla, 'code': dosyadaki kodla, boş: sunucunun kendi cihazı).
// new-password: e-postadaki bağlantıyla gelindi.
let gateState = 'login', resetToken = '';
function gate(state, error) {
  document.querySelectorAll('dialog[open]').forEach(d => d.close());
  if (resetToken) { state = 'new-password'; $('gate-sent').hidden = true; }
  gateState = state;
  $('app').hidden = true;
  $('gate').hidden = false;
  const login = state === 'login', code = state === 'setup' && error === 'code', mail = state === 'setup' && error === 'mail';
  $('gate-code-row').hidden = !code;
  $('gate-code').required = code;
  $('gate-password-row').hidden = $('gate-button').hidden = mail;
  $('gate-password').required = !mail;
  $('gate-text').textContent = login ? 'Düzenlemek için şifrenizi yazın.'
    : mail ? 'İlk kurulum. Şifrenizi belirlemeniz için sitenin e-posta adresine bir bağlantı gönderelim.'
    : code ? 'İlk kurulum. Kurulum kodu, sitenin ana klasöründeki data/word-bank/kurulum-kodu.php dosyasındadır. Sunucu bu telefonda ya da bilgisayarda çalışıyorsa koda gerek yok: paneli o cihazda localhost adresiyle açın.'
    : state === 'setup' ? 'İlk kurulum. Bu panel için bir şifre belirleyin.' : 'Yeni şifrenizi yazın.';
  $('gate-label').textContent = login ? 'Şifre' : 'Yeni şifre (en az 8 karakter)';
  $('gate-password').autocomplete = login ? 'current-password' : 'new-password';
  $('gate-password').minLength = login ? 0 : 8;
  $('gate-button').textContent = login ? 'Giriş yap' : 'Şifreyi kaydet';
  $('gate-forgot').hidden = !login && !mail;
  $('gate-forgot').textContent = mail ? 'E-postama bağlantı gönder' : 'Şifremi unuttum';
  $('gate-forgot').className = mail ? 'primary' : 'plain';
  $('gate-by-code').hidden = !mail;
}
$('gate-form').addEventListener('submit', guard('gate-error', async () => {
  if ($('gate-button').hidden) return;
  try { await api(gateState, { password: $('gate-password').value, code: $('gate-code').value, token: resetToken }); }
  catch (e) {
    // Bağlantı artık geçmiyor: olağan girişe dön, yenisi oradan istenir.
    if (resetToken && /bağlantı/i.test(e.message)) { resetToken = ''; await load().catch(() => {}); }
    throw e;
  }
  resetToken = '';
  $('gate-password').value = '';
  $('gate-sent').hidden = true;
  await load();
}));
$('gate-by-code').addEventListener('click', () => { $('gate-error').textContent = ''; $('gate-sent').hidden = true; gate('setup', 'code'); });
$('gate-forgot').addEventListener('click', guard('gate-error', async () => {
  const { email } = await api('forgot');
  $('gate-sent').textContent = `${email} adresine bir bağlantı gönderildi. E-postayı açıp bağlantıya dokunun, yeni şifrenizi yazın. Gelmediyse istenmeyen kutusuna bakın.`;
  $('gate-sent').hidden = false;
}));

// ---- Yardımcılar ----
const unitOf = (g, u) => bank.units.find(x => x.grade === g && x.unit === u);
const fold = s => s.toLocaleLowerCase('tr').replace(/[’‘]/g, "'").replace(/ı/g, 'i').normalize('NFD').replace(/\p{M}/gu, '');
const live = x => !x.deleted;
const noun = k => k === 'word' ? 'kelime' : 'cümle';
const unitLabel = u => `${u.grade}. sınıf, ${u.unit}. ünite: ${u.name}`;
function placeOptions(select, g, u) {
  select.replaceChildren(...[...new Set(bank.units.map(x => x.grade))].map(gr => el('optgroup', { label: gr + '. sınıf' },
    ...bank.units.filter(x => x.grade === gr).map(x => el('option', { value: `${x.grade}-${x.unit}`, textContent: `${x.unit}. ${x.name}` })))));
  select.value = `${g}-${u}`;
}
const place = value => { const [g, u] = value.split('-').map(Number); return { grade: g, unit: u }; };
let toastTimer;
function toast(text, undo) {
  $('toast-text').textContent = text;
  $('toast-undo').hidden = !undo;
  $('toast-undo').onclick = undo ? guard(null, async () => { $('toast').hidden = true; await undo(); }) : null;
  $('toast').hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').hidden = true; }, undo ? 9000 : 4500);
}

// ---- Liste ----
function visible() {
  const q = fold($('search').value.trim()), filter = $('filter').value;
  return bank.items.filter(x => {
    if (x.kind !== kind) return false;
    if (filter === 'deleted' ? !x.deleted : x.deleted) return false;
    if (filter === 'waiting' && x.approved || filter === 'approved' && !x.approved || filter === 'mine' && x.seed && !x.edited) return false;
    return q ? fold([x.en, x.tr, x.reply ?? '', x.replyTr ?? '', ...(x.alt ?? [])].join(' ')).includes(q) : x.grade === grade && x.unit === unit;
  });
}

function render() {
  const searching = $('search').value.trim() !== '';
  const waiting = x => live(x) && !x.approved;
  const grades = [...new Set(bank.units.map(u => u.grade))];
  $('grades').replaceChildren(...grades.map(g => {
    const b = el('button', { textContent: g + '. sınıf', onclick: () => { grade = g; unit = bank.units.find(u => u.grade === g).unit; go(); } });
    if (g === grade && !searching) b.setAttribute('aria-current', 'true');
    return b;
  }));
  $('units').hidden = searching;
  $('units').replaceChildren(...bank.units.filter(u => u.grade === grade).map(u => {
    const n = bank.items.filter(x => x.grade === u.grade && x.unit === u.unit && waiting(x)).length;
    const b = el('button', { onclick: () => { unit = u.unit; go(); } }, el('b', { textContent: u.unit }), el('span', { textContent: u.name, lang: 'en' }));
    if (n) b.append(el('small', { textContent: n + ' bekliyor' }));
    if (u.unit === unit) b.setAttribute('aria-current', 'true');
    return b;
  }));

  const u = unitOf(grade, unit), items = visible();
  // Ünite açılınca sesleri hemen iner; dokununca beklenmez.
  if (`${grade}.${unit}` !== ready) { ready = `${grade}.${unit}`; void voice.prepare([{ grade, unit }]); }
  $('title').textContent = searching ? 'Arama sonuçları' : u ? u.name : 'Henüz ünite yok';
  $('title').lang = searching || !u ? 'tr' : 'en';
  $('title-tr').textContent = searching ? 'Bütün sınıflar' : u?.nameTr ?? '';
  const about = bank.grades[grade];
  $('info').hidden = searching || !u || !(u.topics.length + u.grammar.length || about);
  if (u) $('info-body').replaceChildren(
    ...about?.note ? [el('p', { className: 'note', textContent: about.note })] : [],
    ...[['Konular', u.topics], ['Dil yapıları', u.grammar]].filter(([, l]) => l.length).flatMap(([t, l]) =>
      [el('strong', { textContent: t }), el('ul', { lang: 'en' }, ...l.map(s => el('li', { textContent: s })))]),
    el('p', { className: 'muted small', textContent: about ? `${about.program}, ${about.year}` : '' }));
  const here = bank.items.filter(x => x.grade === grade && x.unit === unit && waiting(x));
  $('approve').hidden = searching || !here.length;
  const n = k => here.filter(x => x.kind === k).length;
  $('approve-text').textContent = `${n('word')} kelime ve ${n('sentence')} cümle onay bekliyor. Oyunlar yalnız onaylı olanları kullanır.`;

  const count = k => bank.items.filter(x => x.kind === k && live(x) && x.grade === grade && x.unit === unit).length;
  $('tabs').replaceChildren(...['word', 'sentence'].map(k => {
    const b = el('button', { textContent: (k === 'word' ? 'Kelimeler' : 'Cümleler') + (searching ? '' : ` (${count(k)})`), onclick: () => { kind = k; stopSelecting(); render(); } });
    b.setAttribute('aria-pressed', String(kind === k));
    return b;
  }));
  $('add-button').textContent = kind === 'word' ? 'Kelime ekle' : 'Cümle ekle';

  const groups = new Map();
  for (const x of items) {
    const key = searching ? unitLabel(unitOf(x.grade, x.unit) ?? { ...x, name: '' }) : x.group || 'Diğer';
    groups.set(key, [...groups.get(key) ?? [], x]);
  }
  const nodes = [...groups].flatMap(([g, list]) => [el('h3', { className: 'group', textContent: g, lang: searching ? 'tr' : 'en' }), ...list.map(row)]);
  $('list').replaceChildren(...nodes.length ? nodes : [el('p', { className: 'empty', textContent:
    searching ? `Aramaya uyan ${noun(kind)} yok. Diğer sekmeye de bakın.`
      : $('filter').value !== 'all' ? `Bu süzgeçte ${noun(kind)} yok.`
      : `Bu ünitede henüz ${noun(kind)} yok. Aşağıdan ekleyin.` })]);
  renderSelection(items);
}
function row(x) {
  const p = pictureFor(x), pic = el('span', { className: p ? 'pic img' : 'pic', textContent: p ? '' : x.emoji ?? '' });
  if (p) paint(pic, p);
  const text = [
    pic,
    el('span', { className: 'en ruled', textContent: x.en, lang: 'en' }),
    el('span', { className: 'tr', textContent: x.tr + (x.reply ? `  (Cevap: ${x.reply})` : '') })];
  const kindClass = x.kind === 'sentence' ? ' sentence' : '';
  if (selecting) {
    const b = el('button', { className: 'row pick' + kindClass, onclick: () => { if (!selected.delete(x.id)) selected.add(x.id); render(); } },
      el('span', { className: 'box', textContent: selected.has(x.id) ? '✓' : '' }), ...text,
      el('span', { className: 'state' + (x.approved ? '' : ' wait'), textContent: x.deleted ? 'Silindi' : x.approved ? 'Onaylı' : 'Bekliyor' }));
    b.setAttribute('aria-pressed', String(selected.has(x.id)));
    return b;
  }
  // Her satırda üç düğme: onayla, düzenle, sil. Silinenlerde yalnız geri alma vardır.
  const act = (name, label, work, className = '') => {
    const b = el('button', { textContent: label, className });
    b.dataset.act = name;
    b.setAttribute('aria-label', `${label}: ${x.en}`);
    b.addEventListener('click', guard(null, work));
    return b;
  };
  const set = (values, message, back) => mark([x.id], values, message, back);
  const approve = act('approve', x.approved ? 'Onaylı ✓' : 'Onayla', () => set({ approved: !x.approved }), x.approved ? 'on' : 'ask');
  approve.setAttribute('aria-pressed', String(x.approved));
  const hear = el('button', { className: 'hear', textContent: '🔊' });
  hear.setAttribute('aria-label', 'Dinle: ' + x.en);
  hear.onclick = () => listen([[x.en, 'main'], ...x.reply ? [[x.reply, 'second']] : []], hear);
  // Kelimenin ya da resmin kendisine dokunmak da okutur. Klavye ve ekran okuyucu 🔊 düğmesini kullanır.
  for (const n of text) n.onclick = () => { if (!getSelection()?.toString()) hear.click(); };
  if (p) pic.addEventListener('click', () => zoom(x, p));
  const buttons = x.deleted ? [act('restore', 'Geri al', () => set({ deleted: false }, `“${x.en}” geri alındı.`))]
    : [approve, act('edit', 'Düzenle', () => openEditor(x)), act('delete', 'Sil', () => set({ deleted: true }, `“${x.en}” silindi.`, { deleted: false }), 'danger')];
  const node = el('div', { className: 'row' + kindClass }, ...text, hear, el('span', { className: 'acts' }, ...buttons));
  node.dataset.id = x.id;
  return node;
}
/** Onay ve silme çok sık kullanılır; bütün banka yeniden indirilmez, yalnız bu kayıtlar güncellenir. */
async function mark(ids, values, message, back) {
  const at = document.activeElement, id = at?.closest?.('.row')?.dataset.id, name = at?.dataset?.act;
  await api('set', { ids, set: values });
  const changed = new Set(ids);
  for (const x of bank.items) if (changed.has(x.id)) Object.assign(x, values, { changed: true });
  render();
  if (id && name) document.querySelector(`.row[data-id="${id}"] [data-act="${name}"]`)?.focus({ preventScroll: true });
  if (message) toast(message, back && (() => mark(ids, back, 'Geri alındı.')));
  else $('toast').hidden = true; // Önceki işlemin "Geri al" düğmesi kalmasın.
}
function go() { $('search').value = ''; stopSelecting(); render(); }
$('search').addEventListener('input', () => { selected.clear(); render(); });
$('filter').addEventListener('change', () => { selected.clear(); render(); });
$('approve-button').addEventListener('click', guard(null, async () => {
  const ids = bank.items.filter(x => x.grade === grade && x.unit === unit && live(x) && !x.approved).map(x => x.id);
  await mark(ids, { approved: true }, `${ids.length} kayıt onaylandı.`, { approved: false });
}));

// ---- Seçim ----
function stopSelecting() { selecting = false; selected.clear(); }
function renderSelection(items) {
  $('select-button').textContent = selecting ? 'Seçimi bitir' : 'Seç';
  $('select-button').setAttribute('aria-pressed', String(selecting));
  $('dock').hidden = selecting;
  $('select-dock').hidden = !selecting;
  const none = !selected.size, trash = $('filter').value === 'deleted';
  $('select-count').textContent = none ? 'Listeden kayıt seçin' : `${selected.size} kayıt seçildi`;
  $('select-all').hidden = !items.length || items.every(x => selected.has(x.id));
  for (const id of ['select-approve', 'select-move', 'select-delete']) { $(id).hidden = trash; $(id).disabled = none; }
  $('select-restore').hidden = !trash;
  $('select-restore').disabled = none;
}
$('select-button').onclick = () => { if (selecting) stopSelecting(); else selecting = true; render(); };
$('select-all').onclick = () => { visible().forEach(x => selected.add(x.id)); render(); };
const bulk = (set, message, back) => guard(null, async () => {
  const ids = [...selected];
  await mark(ids, set, `${ids.length} kayıt ${message}.`, back);
  stopSelecting();
  render();
});
$('select-approve').addEventListener('click', bulk({ approved: true }, 'onaylandı'));
$('select-delete').addEventListener('click', bulk({ deleted: true }, 'silindi', { deleted: false }));
$('select-restore').addEventListener('click', bulk({ deleted: false }, 'geri alındı'));
$('select-move').onclick = () => { placeOptions($('move-place'), grade, unit); $('move-error').textContent = ''; $('move').showModal(); };
$('move-form').addEventListener('submit', guard('move-error', async () => {
  const to = place($('move-place').value), ids = [...selected];
  await change('set', { ids, set: to }, `${ids.length} kayıt ${to.grade}. sınıf ${to.unit}. üniteye taşındı.`);
  $('move').close();
  stopSelecting();
  render();
}));

// ---- Tek kayıt ----
function openEditor(x) {
  editing = x ?? { kind, grade, unit, en: '', tr: '', type: kind === 'word' ? 'noun' : 'statement', group: '', approved: true };
  const word = editing.kind === 'word';
  $('editor-title').textContent = x ? (word ? 'Kelimeyi düzenle' : 'Cümleyi düzenle') : (word ? 'Kelime ekle' : 'Cümle ekle');
  $('sentence-fields').hidden = word;
  $('word-fields').hidden = !word;
  $('f-type').replaceChildren(...Object.entries(word ? WORD_TYPES : SENTENCE_TYPES).map(([value, textContent]) => el('option', { value, textContent })));
  for (const [id, key] of [['f-en', 'en'], ['f-tr', 'tr'], ['f-type', 'type'], ['f-group', 'group'], ['f-emoji', 'emoji'], ['f-reply', 'reply'], ['f-reply-tr', 'replyTr']]) $(id).value = editing[key] ?? '';
  $('f-alt').value = (editing.alt ?? []).join(', ');
  $('f-approved').checked = editing.approved;
  placeOptions($('f-place'), editing.grade, editing.unit);
  $('groups').replaceChildren(...[...new Set(bank.items.filter(i => i.kind === editing.kind && i.grade === editing.grade && i.unit === editing.unit).map(i => i.group))].filter(Boolean).map(value => el('option', { value })));
  $('origin').textContent = x ? ORIGINS[x.origin] ?? '' : '';
  $('editor-reset').hidden = !(x?.seed && x.changed);
  $('editor-delete').hidden = !x;
  $('editor-delete').textContent = x?.deleted ? 'Geri al' : 'Sil';
  $('editor-save').hidden = !!x?.deleted;
  $('editor-error').textContent = '';
  checkSame();
  $('editor').showModal();
  if (!x) $('f-en').focus();
}
$('add-button').onclick = () => openEditor(null);
function checkSame() {
  const en = fold($('f-en').value.trim());
  const twin = en && en !== fold(editing.en) && bank.items.find(i => i.id !== editing.id && live(i) && i.kind === editing.kind && fold(i.en) === en);
  $('same').hidden = !twin;
  if (twin) $('same').textContent = `Bankada zaten var: ${twin.en} (${twin.tr}), ${twin.grade}. sınıf ${twin.unit}. ünite.`;
}
$('f-en').addEventListener('input', checkSame);
$('speak').onclick = () => listen([[$('f-en').value, 'main']]);
$('editor-form').addEventListener('submit', guard('editor-error', async () => {
  const word = editing.kind === 'word';
  const item = {
    ...(editing.id ? { id: editing.id } : {}), kind: editing.kind, ...place($('f-place').value),
    en: $('f-en').value, tr: $('f-tr').value, type: $('f-type').value, group: $('f-group').value, approved: $('f-approved').checked,
    ...(word ? { emoji: $('f-emoji').value, alt: $('f-alt').value.split(',') } : { reply: $('f-reply').value, replyTr: $('f-reply-tr').value }),
  };
  await change('save', { items: [item] }, editing.id ? 'Kaydedildi.' : (word ? 'Kelime eklendi.' : 'Cümle eklendi.'));
  $('editor').close();
}));
$('editor-delete').addEventListener('click', guard('editor-error', async () => {
  const { id, deleted, en } = editing;
  await mark([id], { deleted: !deleted }, `“${en}” ${deleted ? 'geri alındı' : 'silindi'}.`, deleted ? undefined : { deleted: false });
  $('editor').close();
}));
$('editor-reset').addEventListener('click', guard('editor-error', async () => {
  await change('reset', { ids: [editing.id] }, 'İlk hâline döndü.');
  $('editor').close();
}));

// ---- Liste yapıştırma ----
function parseMany() {
  const lines = $('many-text').value.split('\n').map(l => l.trim()).filter(Boolean), good = [], bad = [];
  for (const line of lines) {
    const parts = line.split(/\s*(?:=|\t|;)\s*/);
    if (parts.length >= 2 && parts[0] && parts[1]) good.push({ kind, grade, unit, en: parts[0], tr: parts[1], group: parts[2] ?? '',
      type: kind === 'word' ? (/^to /i.test(parts[0]) ? 'verb' : 'other') : /\?$/.test(parts[0]) ? 'question' : 'statement', approved: $('many-approved').checked });
    else bad.push(line);
  }
  return { good, bad };
}
function previewMany() {
  const { good, bad } = parseMany();
  $('many-preview').textContent = !good.length && !bad.length ? '' : `${good.length} ${noun(kind)} eklenecek.` + (bad.length ? ` Türkçesi eksik ${bad.length} satır var: “${bad[0]}”` : '');
}
$('many-button').onclick = () => {
  $('many-title').textContent = `${grade}. sınıf ${unit}. üniteye ${noun(kind)} listesi ekle`;
  $('many-help').textContent = kind === 'word' ? 'Her satıra bir kelime yazın: apple = elma. Grup eklemek isterseniz: apple = elma = Food'
    : "Her satıra bir cümle yazın: I like apples. = Elma severim.";
  $('many-text').value = ''; $('many-error').textContent = '';
  previewMany();
  $('many').showModal();
};
$('many-text').addEventListener('input', () => { $('many-error').textContent = ''; previewMany(); });
$('many-form').addEventListener('submit', guard('many-error', async () => {
  const { good, bad } = parseMany();
  if (bad.length) throw Error(`Şu satırda Türkçesi eksik: “${bad[0]}”. Düzeltin ya da silin.`);
  if (!good.length) throw Error('Önce listeyi yapıştırın.');
  await change('save', { items: good }, `${good.length} ${noun(kind)} eklendi.`);
  $('many').close();
}));

// ---- Ünite ve ayarlar ----
function openUnit(u) {
  unitMode = u;
  $('unit-title').textContent = u ? `${u.grade}. sınıf ${u.unit}. ünite` : 'Yeni ünite ekle';
  $('unit-place').hidden = !!u;
  $('u-grade').value = u?.grade ?? grade;
  $('u-unit').value = u?.unit ?? Math.max(0, ...bank.units.filter(x => x.grade === grade).map(x => x.unit)) + 1;
  $('u-name').value = u?.name ?? '';
  $('u-name-tr').value = u?.nameTr ?? '';
  $('unit-delete').hidden = !u || u.seed;
  $('unit-error').textContent = '';
  $('menu').close();
  $('unit').showModal();
}
$('unit-form').addEventListener('submit', guard('unit-error', async () => {
  const to = { grade: Number($('u-grade').value), unit: Number($('u-unit').value) };
  await api('unit', { ...to, name: $('u-name').value, nameTr: $('u-name-tr').value, new: !unitMode });
  ({ grade, unit } = to);
  $('search').value = '';
  await load();
  toast(unitMode ? 'Ünite adı kaydedildi.' : 'Ünite eklendi.');
  $('unit').close();
}));
$('unit-delete').addEventListener('click', guard('unit-error', async () => {
  await change('unit-delete', { grade: unitMode.grade, unit: unitMode.unit }, 'Ünite silindi.');
  $('unit').close();
}));
$('menu-button').onclick = () => { $('menu-error').textContent = ''; $('menu-unit-edit').hidden = !unitOf(grade, unit); $('menu').showModal(); };
$('menu-unit-edit').onclick = () => openUnit(unitOf(grade, unit));
$('menu-unit-new').onclick = () => openUnit(null);
$('menu-export').addEventListener('click', guard('menu-error', async () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(await api('export'), null, 1)], { type: 'application/json' }));
  el('a', { href: url, download: `kelime-bankasi-${new Date().toISOString().slice(0, 10)}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}));
$('menu-import').onclick = () => $('import-file').click();
$('import-file').addEventListener('change', guard('menu-error', async () => {
  const file = $('import-file').files[0];
  $('import-file').value = '';
  if (!file) return;
  let data;
  try { data = JSON.parse(await file.text()); } catch { throw Error('Bu dosya bir kelime bankası yedeği değil.'); }
  await change('import', { file: data }, r => r.count ? `${r.count} kayıt yüklendi.` : 'Yedekte daha yeni bir kayıt yok; bir şey değişmedi.');
  $('menu').close();
}));
$('password-form').addEventListener('submit', guard('menu-error', async () => {
  await api('password', { old: $('p-old').value, password: $('p-new').value });
  $('password-form').reset();
  $('menu').close();
  toast('Şifre değişti. Diğer cihazlarda yeniden giriş gerekir.');
}));
$('menu-logout').addEventListener('click', guard('menu-error', async () => { await api('logout'); gate('login'); }));
document.querySelectorAll('[data-close]').forEach(b => { b.onclick = () => b.closest('dialog').close(); });

// Bağlantıdaki anahtar adres satırında ve geçmişte kalmasın.
function readLink() {
  const token = location.hash.match(/^#sifre=([0-9a-f]{64})$/)?.[1];
  if (!token) return false;
  resetToken = token;
  history.replaceState(null, '', location.pathname + location.search);
  gate('new-password');
  return true;
}
addEventListener('hashchange', readLink);
if (!readLink()) guard('gate-error', async () => { try { await load(); } catch (e) { if (!e.gate) gate('login'); throw e; } })();
