// Kelime bankası tohum dosyalarını (bank/seed/grade-N.json) denetler.
// Kullanım: node scripts/check-bank.mjs [dosya ...]
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const WORD_TYPES = ['noun', 'verb', 'adjective', 'adverb', 'number', 'phrase', 'other'];
export const SENTENCE_TYPES = ['question', 'statement', 'instruction', 'social'];
const key = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim();

export function checkSeed(data) {
  const errors = [], ids = new Set(), words = new Map(), sentences = new Map();
  const text = (v, where, max = 160) => {
    if (typeof v !== 'string' || !v.trim() || v !== v.trim() || v.length > max || /[<>\u0000-\u001f]/.test(v)) errors.push(`${where}: geçersiz metin ${JSON.stringify(v)}`);
  };
  const keys = (o, allowed, where) => { for (const k of Object.keys(o)) if (!allowed.includes(k)) errors.push(`${where}: bilinmeyen alan ${k}`); };
  const g = data.grade;
  if (!Number.isInteger(g) || g < 1 || g > 12) errors.push('grade geçersiz');
  keys(data, ['grade', 'program', 'year', 'source', 'note', 'units'], 'dosya');
  for (const f of ['program', 'year', 'source']) text(data[f], f, 240);
  (data.units ?? []).forEach((u, i) => {
    const at = `g${g}u${u.unit}`;
    if (u.unit !== i + 1) errors.push(`${at}: ünite sırası bozuk`);
    keys(u, ['unit', 'name', 'nameTr', 'topics', 'grammar', 'source', 'words', 'sentences'], at);
    text(u.name, at + ' name'); text(u.nameTr, at + ' nameTr'); text(u.source, at + ' source', 240);
    for (const f of ['topics', 'grammar']) (u[f] ?? []).forEach(t => text(t, `${at} ${f}`, 240));
    const item = (x, kind, types, seen, extra) => {
      const w = `${at} ${x.id}`;
      keys(x, ['id', 'en', 'tr', 'type', 'group', 'origin', ...extra], w);
      if (!new RegExp(`^${at}-${kind}\\d{2,3}$`).test(x.id ?? '')) errors.push(`${w}: kimlik biçimi`);
      if (ids.has(x.id)) errors.push(`${w}: kimlik tekrarı`); ids.add(x.id);
      text(x.en, w + ' en'); text(x.tr, w + ' tr'); text(x.group, w + ' group', 60);
      if (!types.includes(x.type)) errors.push(`${w}: type ${x.type}`);
      if (!['meb', 'added'].includes(x.origin)) errors.push(`${w}: origin ${x.origin}`);
      // Aynı yazım farklı anlamla gelebilir (orange: renk / meyve); aynı anlamla iki kez gelemez.
      const k = key(x.en ?? '') + '|' + (kind === 'w' ? (x.tr ?? '').toLocaleLowerCase('tr') : '');
      if (seen.has(k)) errors.push(`${w}: "${x.en}" zaten ${seen.get(k)} içinde`); else seen.set(k, x.id);
    };
    (u.words ?? []).forEach(x => {
      item(x, 'w', WORD_TYPES, words, ['alt', 'emoji']);
      if (x.alt !== undefined && (!Array.isArray(x.alt) || !x.alt.length)) errors.push(`${x.id}: alt boş`);
      (x.alt ?? []).forEach(a => text(a, x.id + ' alt'));
      if (x.emoji !== undefined && (!/\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]|\u20E3/u.test(x.emoji) || x.emoji.length > 16)) errors.push(`${x.id}: emoji`);
    });
    (u.sentences ?? []).forEach(x => {
      item(x, 's', SENTENCE_TYPES, sentences, ['reply', 'replyTr']);
      if (!/[.!?…]$/.test(x.en ?? '')) errors.push(`${x.id}: noktalama eksik`);
      if ((x.reply === undefined) !== (x.replyTr === undefined)) errors.push(`${x.id}: reply ve replyTr birlikte olmalı`);
      if (x.reply !== undefined) { text(x.reply, x.id + ' reply'); text(x.replyTr, x.id + ' replyTr'); }
    });
    if (!u.words?.length || !u.sentences?.length) errors.push(`${at}: boş ünite`);
  });
  return errors;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = process.argv.length > 2 ? process.argv.slice(2) : readdirSync('bank/seed').map(f => 'bank/seed/' + f);
  let bad = 0;
  for (const f of files) {
    const d = JSON.parse(readFileSync(f, 'utf8')), errors = checkSeed(d);
    bad += errors.length;
    console.log(`${f}: ${d.units.length} ünite, ${d.units.reduce((n, u) => n + u.words.length, 0)} kelime, ${d.units.reduce((n, u) => n + u.sentences.length, 0)} cümle, ${errors.length} hata`);
    errors.forEach(e => console.log('  - ' + e));
  }
  process.exitCode = bad ? 1 : 0;
}
