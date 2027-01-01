// Fikir haritası (AG-097). Fikirler bir ağaçtır: her fikrin bir üst dalı vardır ('' = ortadaki kök).
// Dallar kendiliğinden yerleşir ve önceliğe göre sıralanır; elle konum yoktur, telefon ile tahtada aynı harita görünür.
'use strict';
const $ = id => document.getElementById(id);
const ROOT = 'PlayTown English';
const LABEL = { 1: 'Önce', 2: 'Sonra', 3: 'Bir gün', 0: 'Önceliği yok' };
const COPY = 'https://raw.githubusercontent.com/topgun1111/Ai-Games/notes-copy/notes.json';
const el = (tag, props = {}, ...children) => { const n = Object.assign(document.createElement(tag), props); n.append(...children); return n; };
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => (b % 36).toString(36)).join('');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

let nodes = [], base = [], rev = 0, copyMark = '', zoom = 1, editing = null, loaded = false;
const closed = new Set();

// ---- Sunucu ----
async function api(action, data = {}) {
  let r, body;
  try {
    r = await fetch('ideas-api.php', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Word-Bank': '1' }, body: JSON.stringify({ action, ...data }) });
    body = await r.json();
  } catch { throw Error('Sunucuya ulaşılamadı.'); }
  if (r.status === 401) throw Error('Giriş süresi doldu. Başka bir sekmede yeniden giriş yapın.');
  if (!r.ok) throw Error(body.error);
  copyMark = body.copy;
  return body;
}
/** Başka cihazda da değiştiyse: onunkini al, burada değişenleri üstüne koy. */
function merge(theirs) {
  const before = new Map(base.map(n => [n.id, n])), mine = new Map(nodes.map(n => [n.id, n])), all = new Map(theirs.map(n => [n.id, n]));
  for (const [id, n] of mine) if (!same(n, before.get(id))) all.set(id, n);
  for (const id of before.keys()) if (!mine.has(id)) all.delete(id);
  return repair([...all.values()]);
}
/** Üst dalı silinmiş ya da kendi altına düşmüş fikir köke bağlanır; hiçbir fikir kaybolmaz. */
function repair(list) {
  const out = new Map(list.map(n => [n.id, { ...n }]));
  for (const n of out.values()) {
    const seen = new Set([n.id]);
    for (let up = n.parent; up; up = out.get(up).parent) if (!out.has(up) || seen.has(up)) { n.parent = ''; break; } else seen.add(up);
  }
  return [...out.values()];
}
let saving = null, again = false;
const dirty = () => loaded && !same(nodes, base);
function save() {
  if (saving) { again = true; return saving; }
  $('state').textContent = 'Kaydediliyor…';
  return saving = (async () => {
    try {
      do {
        again = false;
        const sent = nodes, r = await api('save', { rev, nodes: sent });
        if (r.conflict) { nodes = merge(r.nodes); base = r.nodes; rev = r.rev; again = true; draw(); }
        else { rev = r.rev; base = sent; }
      } while (again);
      $('state').textContent = 'Kaydedildi';
    } catch (e) {
      $('state').replaceChildren('Kaydedilemedi. ' + e.message + ' ', el('button', { textContent: 'Tekrar dene', onclick: () => save() }));
    } finally { saving = null; }
  })();
}
addEventListener('beforeunload', e => { if (dirty()) e.preventDefault(); });
function change(next, message) {
  const old = nodes;
  nodes = next;
  draw();
  save();
  if (message) toast(message, () => change(old));
}
let timer;
function toast(text, undo) {
  clearTimeout(timer);
  $('toast').replaceChildren(text, ...(undo ? [el('button', { textContent: 'Geri al', onclick: () => { $('toast').hidden = true; undo(); } })] : []));
  $('toast').hidden = false;
  timer = setTimeout(() => { $('toast').hidden = true; }, 8000);
}

// ---- Ağaç ----
const rank = n => (n.status === 'done' ? 10 : 0) + (n.priority || 4);
const shown = n => $('done').checked || n.status !== 'done';
const under = (id, list = nodes) => list.filter(n => n.parent === id);
const kids = id => under(id).filter(shown).sort((a, b) => rank(a) - rank(b));
function family(id) {
  const ids = new Set([id]);
  for (const x of ids) for (const n of under(x)) ids.add(n.id);
  return ids;
}
const path = n => { const p = []; for (let up = n.parent; up;) { const x = nodes.find(y => y.id === up); p.unshift(x.text); up = x.parent; } return p.join(' › '); };
const info = n => [LABEL[n.priority || 0], n.status === 'doing' ? 'yapılıyor' : n.status === 'done' ? 'bitti' : '', n.note ? 'not var' : ''].filter((t, i) => t && (i || n.priority)).join(', ');

function draw() {
  const list = $('as-list').getAttribute('aria-pressed') === 'true';
  $('map').hidden = document.querySelector('.zoom').hidden = list;
  $('list').hidden = !list;
  list ? drawList() : drawMap();
}
function drawMap() {
  const tree = $('tree'), boxes = [], narrow = innerWidth < 900, gapX = narrow ? 34 : 56, gapY = 12;
  const focus = document.activeElement?.dataset?.id;
  tree.replaceChildren();
  const make = (n, depth) => {
    const text = info(n), b = el('button', { className: `node q${n.priority}${depth === 1 ? ' top1' : ''}${n.status === 'done' ? ' is-done' : ''}`, onclick: () => edit(n) }, el('span', { textContent: n.text }));
    if (text) b.append(el('small', { textContent: text }));
    b.dataset.id = n.id;
    tree.append(b);
    const all = kids(n.id), box = { n, el: b, all, kids: closed.has(n.id) ? [] : all.map(k => make(k, depth + 1)) };
    boxes.push(box);
    return box;
  };
  const rootEl = el('button', { className: 'node root', textContent: ROOT, onclick: () => edit(null, '') });
  rootEl.setAttribute('aria-label', ROOT + ': yeni dal ekle');
  tree.append(rootEl);
  const top = kids('').map(n => make(n, 1));
  // Önce bütün boylar okunur, sonra yerleştirilir: tarayıcı sayfayı bir kez hesaplar.
  const W = rootEl.offsetWidth, rootH = rootEl.offsetHeight;
  for (const b of boxes) b.h = b.el.offsetHeight;
  const size = b => b.full = Math.max(b.h, b.kids.reduce((s, k) => s + size(k) + gapY, -gapY));
  top.forEach(size);
  const right = [], left = [];
  let hr = 0, hl = 0;
  for (const b of top) if (narrow || hr <= hl) { right.push(b); hr += b.full + gapY * 2; } else { left.push(b); hl += b.full + gapY * 2; }
  const H = Math.max(hr, hl, rootH), lines = [];
  const place = (b, x, y, side, fromX, fromY) => {
    b.x = x; b.y = y + (b.full - b.h) / 2;
    const cy = b.y + b.h / 2, near = side > 0 ? x : x + W, mid = (fromX + near) / 2;
    lines.push(`M${fromX} ${fromY}C${mid} ${fromY} ${mid} ${cy} ${near} ${cy}`);
    let ky = y + (b.full - b.kids.reduce((s, k) => s + k.full + gapY, -gapY)) / 2;
    b.side = side;
    for (const k of b.kids) { place(k, x + side * (W + gapX), ky, side, side > 0 ? x + W : x, cy); ky += k.full + gapY; }
  };
  for (const [side, group, h] of [[1, right, hr], [-1, left, hl]]) {
    let y = (H - h) / 2 + gapY;
    for (const b of group) { place(b, side * (W + gapX), y, side, side > 0 ? W : 0, H / 2); y += b.full + gapY * 2; }
  }
  const pad = narrow ? 10 : 24, minX = Math.min(0, ...boxes.map(b => b.x - (b.all.length ? 34 : 0))) - pad, maxX = Math.max(W, ...boxes.map(b => b.x + W + (b.all.length ? 34 : 0))) + pad, width = maxX - minX, height = H + pad * 2;
  const at = (e, x, y) => { e.style.left = x - minX + 'px'; e.style.top = y + pad + 'px'; };
  at(rootEl, 0, (H - rootH) / 2);
  for (const b of boxes) {
    at(b.el, b.x, b.y);
    if (!b.all.length) continue;
    const shut = closed.has(b.n.id), f = el('button', { className: 'fold', onclick: () => { shut ? closed.delete(b.n.id) : closed.add(b.n.id); draw(); } }, el('span', { textContent: shut ? '+' + (family(b.n.id).size - 1) : '−' }));
    f.setAttribute('aria-label', b.n.text + (shut ? ': dalı aç' : ': dalı kapat'));
    f.setAttribute('aria-expanded', String(!shut));
    at(f, b.side > 0 ? b.x + W - 8 : b.x - 36, b.y + b.h / 2 - 22);
    tree.append(f);
  }
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(svg.namespaceURI, 'path');
  svg.setAttribute('viewBox', `${minX} ${-pad} ${width} ${height}`); svg.setAttribute('width', width); svg.setAttribute('height', height);
  p.setAttribute('d', lines.join(''));
  svg.append(p);
  tree.prepend(svg);
  tree.style.width = width + 'px'; tree.style.height = height + 'px';
  tree.size = { width, height, root: [W / 2 - minX, H / 2 + pad] };
  scale(zoom);
  if (focus) tree.querySelector(`[data-id="${focus}"]`)?.focus({ preventScroll: true });
}
/** Yakınlaştırırken ekranın ortasındaki yer ortada kalır. */
function scale(z, center) {
  const map = $('map'), { width, height } = $('tree').size, old = zoom;
  const cx = (map.scrollLeft + map.clientWidth / 2 - (parseFloat($('tree').style.marginLeft) || 0)) / old, cy = (map.scrollTop + map.clientHeight / 2 - (parseFloat($('tree').style.marginTop) || 0)) / old;
  zoom = Math.min(2, Math.max(.3, z));
  const mx = Math.max(0, (map.clientWidth - width * zoom) / 2), my = Math.max(0, (map.clientHeight - height * zoom) / 2);
  $('space').style.width = Math.max(width * zoom, map.clientWidth) + 'px'; $('space').style.height = Math.max(height * zoom, map.clientHeight) + 'px';
  Object.assign($('tree').style, { transform: `scale(${zoom})`, marginLeft: mx + 'px', marginTop: my + 'px' });
  const [x, y] = center ?? [cx, cy];
  map.scrollTo(x * zoom + mx - map.clientWidth / 2, y * zoom + my - map.clientHeight / 2);
}
function fit() {
  const { width, height } = $('tree').size, map = $('map');
  scale(Math.min(1, map.clientWidth / width, map.clientHeight / height), [width / 2, height / 2]);
}
function drawList() {
  const box = $('list');
  box.replaceChildren();
  const all = nodes.filter(shown);
  const groups = [['Yapılıyor', all.filter(n => n.status === 'doing')], ...[1, 2, 3, 0].map(p => [LABEL[p], all.filter(n => n.status === 'idea' && n.priority === p && (p || !under(n.id).length))]), ['Bitti', all.filter(n => n.status === 'done')]];
  for (const [name, items] of groups) if (items.length) box.append(el('h2', { textContent: `${name} (${items.length})` }), ...items.map(n =>
    el('button', { className: `idea q${n.priority}${n.status === 'done' ? ' is-done' : ''}`, onclick: () => edit(n) }, el('b', { textContent: n.text }), el('small', { textContent: [path(n), n.note.split('\n')[0]].filter(Boolean).join(' · ') }))));
  if (!box.children.length) box.append(el('p', { textContent: 'Henüz fikir yok. "Fikir ekle" ile başlayın.' }));
}

// ---- Fikir penceresi ----
function edit(n, parent = '') {
  editing = n;
  const d = $('edit'), away = n ? family(n.id) : new Set();
  d.querySelector('h2').textContent = n ? 'Fikir' : 'Yeni fikir';
  $('e-text').value = n?.text ?? '';
  $('e-note').value = n?.note ?? '';
  d.querySelector(`[name=priority][value="${n?.priority ?? 0}"]`).checked = true;
  $('e-status').value = n?.status ?? 'idea';
  const options = [el('option', { value: '', textContent: ROOT })];
  const walk = (id, depth) => { for (const k of under(id)) if (!away.has(k.id)) { options.push(el('option', { value: k.id, textContent: '\u2003'.repeat(depth) + k.text })); walk(k.id, depth + 1); } };
  walk('', 1);
  $('e-parent').replaceChildren(...options);
  $('e-parent').value = n?.parent ?? parent;
  $('e-delete').hidden = $('e-under').hidden = !n;
  if (!d.open) d.showModal();
  (n ? d.querySelector('h2') : $('e-text')).focus(); // var olan fikirde telefon klavyesi açılmasın
}
/** Penceredeki fikri kaydeder; adı boşsa null döner. */
function keep() {
  const text = $('e-text').value.replace(/\s+/g, ' ').trim();
  if (!text) { $('e-text').value = ''; $('e-text').reportValidity(); return null; }
  const n = { id: editing?.id ?? newId(), parent: $('e-parent').value, text, note: $('e-note').value.trim(), priority: +$('edit').querySelector('[name=priority]:checked').value, status: $('e-status').value };
  closed.delete(n.parent);
  if (!editing) change([...nodes, n]);
  else if (!same(n, nodes.find(x => x.id === n.id))) change(nodes.some(x => x.id === n.id) ? nodes.map(x => x.id === n.id ? n : x) : [...nodes, n]);
  return n;
}
$('edit').querySelector('form').onsubmit = e => { e.preventDefault(); if (keep()) $('edit').close(); };
$('e-under').onclick = () => { const n = keep(); if (n) edit(null, n.id); };
$('e-delete').onclick = () => {
  const gone = family(editing.id);
  $('edit').close();
  change(nodes.filter(n => !gone.has(n.id)), gone.size > 1 ? `${gone.size} fikir silindi (altındakilerle).` : 'Fikir silindi.');
};
for (const b of document.querySelectorAll('dialog .close')) b.onclick = () => b.closest('dialog').close();

// ---- Metin olarak ekle ve al ----
function toText(id = '', depth = 0) {
  return under(id).sort((a, b) => rank(a) - rank(b)).map(n => '  '.repeat(depth) + { done: '[x] ', doing: '[~] ', idea: '' }[n.status] + n.text + (n.priority ? ' !' + n.priority : '') + '\n'
    + n.note.split('\n').filter(Boolean).map(l => '  '.repeat(depth + 1) + 'not: ' + l + '\n').join('') + toText(n.id, depth + 1)).join('');
}
function fromText(text) {
  const list = nodes.map(n => ({ ...n })), stack = [];
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const indent = /^\s*/.exec(raw)[0].replace(/\t/g, '  ').length;
    let line = raw.trim().replace(/^[-*•]\s+/, '');
    while (stack.length && stack.at(-1).indent >= indent) stack.pop();
    const up = stack.at(-1)?.n;
    const note = /^not:\s*(.*)$/i.exec(line);
    if (note && up) { if (!up.note.split('\n').includes(note[1])) up.note = (up.note ? up.note + '\n' : '') + note[1]; if (up.note.length > 2000) throw Error(`"${up.text}" için not çok uzun.`); continue; }
    const mark = /^\[([ x~])\]\s*/i.exec(line), pri = /\s*!([123])$/.exec(line);
    line = line.replace(/^\[[ x~]\]\s*/i, '').replace(/\s*!([123])$/, '').replace(/\s+/g, ' ').trim();
    if (!line) continue;
    if (line.length > 120) throw Error(`Bu satır çok uzun: "${line.slice(0, 40)}…". Ayrıntıyı altına "not:" ile yazın.`);
    const parent = up?.id ?? '';
    let n = list.find(x => x.parent === parent && x.text.toLocaleLowerCase('tr') === line.toLocaleLowerCase('tr'));
    if (!n) list.push(n = { id: newId(), parent, text: line, note: '', priority: 0, status: 'idea' });
    if (pri) n.priority = +pri[1];
    if (mark) n.status = { x: 'done', '~': 'doing', ' ': 'idea' }[mark[1].toLowerCase()];
    stack.push({ indent, n });
  }
  return list;
}
$('text').onclick = () => { $('b-text').value = ''; $('bulk').showModal(); };
$('b-fill').onclick = async () => { $('b-text').value = toText(); $('b-text').select(); try { await navigator.clipboard.writeText($('b-text').value); toast('Kopyalandı.'); } catch { /* seçili duruyor, elle kopyalanır */ } };
$('bulk').querySelector('form').onsubmit = e => {
  e.preventDefault();
  try { const next = fromText($('b-text').value), more = next.length - nodes.length; $('bulk').close(); if (!same(next, nodes)) { change(next, more ? `${more} fikir eklendi.` : 'Fikirler güncellendi.'); fit(); } }
  catch (x) { $('b-text').setCustomValidity(x.message); $('b-text').reportValidity(); }
};
$('b-text').oninput = () => $('b-text').setCustomValidity('');

// ---- Şifreli kopya ----
const bytes = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));
async function unlock(copy, password) {
  const raw = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(copy.salt), iterations: copy.rounds }, raw, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  try { return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(copy.iv) }, key, bytes(copy.data)))); }
  catch { throw Error('Şifre yanlış ya da kopya bozuk.'); }
}
async function onGithub() {
  const r = await fetch(COPY, { cache: 'no-cache' }).catch(() => { throw Error('GitHub\'a ulaşılamadı.'); });
  if (r.status === 404) return null;
  if (!r.ok) throw Error('GitHub\'a ulaşılamadı.');
  return r.json();
}
async function copyState() {
  const say = t => { $('s-state').textContent = t; };
  if (!copyMark) return say('Şifreli kopya henüz kapalı. Açmak için bir kopya şifresi belirleyin.');
  say('GitHub\'daki kopyaya bakılıyor…');
  try {
    const c = await onGithub();
    say(c?.iv === copyMark ? 'GitHub\'daki kopya güncel.' : (c ? 'GitHub\'da eski bir kopya var.' : 'GitHub\'da henüz kopya yok.') + ' Son hâli birkaç saat içinde kendiliğinden gider.');
  } catch (e) { say(e.message); }
}
$('copy').onclick = () => { $('s-error').textContent = ''; $('s-password').value = $('s-old').value = ''; $('safe').showModal(); copyState(); };
$('s-suggest').onclick = () => {
  const letters = 'abcdefghjkmnpqrstuvwxyz23456789', out = [];
  while (out.length < 25) { const b = crypto.getRandomValues(new Uint8Array(1))[0]; if (b < 248) out.push(letters[b % 31]); }
  $('s-password').value = out.join('').match(/.{5}/g).join('-');
  $('s-password').select();
};
const attempt = work => async e => {
  e.preventDefault();
  const b = e.target.querySelector('button');
  b.disabled = true; $('s-error').textContent = '';
  try { await work(); } catch (x) { $('s-error').textContent = x.message; } finally { b.disabled = false; }
};
$('s-new').onsubmit = attempt(async () => { await api('password', { password: $('s-password').value }); toast('Kopya şifresi kaydedildi. Şifreyi bir yere yazmayı unutmayın.'); await copyState(); });
$('s-open').onsubmit = attempt(async () => {
  const c = await onGithub();
  if (!c) throw Error('GitHub\'da henüz kopya yok.');
  const old = await unlock(c, $('s-old').value);
  $('safe').close();
  change(repair(old.nodes), 'Kopya geri yüklendi.');
  fit();
});

// ---- Görünüm ----
for (const [id, other] of [['as-map', 'as-list'], ['as-list', 'as-map']]) $(id).onclick = () => { $(id).setAttribute('aria-pressed', 'true'); $(other).setAttribute('aria-pressed', 'false'); draw(); };
$('add').onclick = () => edit(null, '');
$('done').onchange = draw;
$('in').onclick = () => scale(zoom * 1.25);
$('out').onclick = () => scale(zoom / 1.25);
$('fit').onclick = fit;
$('map').addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); scale(zoom * (e.deltaY < 0 ? 1.1 : 1 / 1.1)); } }, { passive: false });
let hold = null; // Fareyle boş yerden tutup kaydırma; parmakla kaydırmayı tarayıcı yapar.
$('map').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0 && !e.target.closest('button')) { hold = [e.clientX + $('map').scrollLeft, e.clientY + $('map').scrollTop]; $('map').classList.add('drag'); } });
addEventListener('pointermove', e => { if (hold) $('map').scrollTo(hold[0] - e.clientX, hold[1] - e.clientY); });
addEventListener('pointerup', () => { hold = null; $('map').classList.remove('drag'); });
let lastWidth = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lastWidth) { lastWidth = innerWidth; draw(); } });

(async () => {
  $('state').textContent = 'Açılıyor…';
  for (const id of ['add', 'text', 'copy']) $(id).disabled = true;
  try {
    const r = await api('load');
    nodes = base = r.nodes; rev = r.rev; loaded = true;
    for (const id of ['add', 'text', 'copy']) $(id).disabled = false;
    $('state').textContent = '';
    draw();
    const { root, width } = $('tree').size;
    innerWidth < 900 ? scale(1, [Math.min(width, $('map').clientWidth) / 2, root[1]]) : fit();
  } catch (e) { $('state').textContent = e.message; }
})();
