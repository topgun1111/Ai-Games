import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { parts } from './test-part.mjs';

test('every browser test file runs on exactly one machine, new files too', () => {
  const files = [...readdirSync('tests/browser').filter(f => f.endsWith('.spec.ts')), 'brand-new.spec.ts'];
  const all = parts(files, 5);
  assert.deepEqual(all.flatMap(p => p.files).sort(), [...files].sort());
  assert.ok(all.every(p => p.files.length));
});
