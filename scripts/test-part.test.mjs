import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { parts, testLines } from './test-part.mjs';

test('every browser test file runs on exactly one machine, new files too', () => {
  const files = [...readdirSync('tests/browser').filter(f => f.endsWith('.spec.ts')), 'brand-new.spec.ts'];
  const all = parts(files, 8);
  const out = all.flatMap(p => p.files), split = out.filter(f => f.includes(':'));
  assert.equal(new Set(out).size, out.length);
  assert.deepEqual([...new Set(out.map(f => f.split(':')[0]))].sort(), [...files].sort());
  // Bölünen dosyalarda hiçbir test dışarıda kalmaz.
  for (const f of new Set(split.map(x => x.split(':')[0]))) {
    const text = readFileSync('tests/browser/' + f, 'utf8');
    assert.equal(testLines(text).length, text.match(/(?<![.\w])test\(/g).length, f);
    assert.equal(split.filter(x => x.startsWith(f + ':')).length, testLines(text).length, f);
  }
  assert.ok(all.every(p => p.files.length));
});
