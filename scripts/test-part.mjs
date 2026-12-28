// Tarayıcı testlerini makinelere eşit paylaştırır: `node scripts/test-part.mjs 1 5` birinci parçanın dosyalarını yazar.
// Süreler GitHub'da ölçüldü (saniye, 29.12.2026). Listede olmayan yeni test 200 sn sayılır; hiçbir dosya dışarıda kalmaz.
import { readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SECONDS = { train: 452, monster: 272, freeze: 268, 'food-truck': 251, 'school-life': 216, champions: 208, crane: 200, taxi: 185, echo: 157,
  detective: 152, achoo: 143, 'free-time': 137, fixes: 130, luggage: 124, moving: 115, clock: 70, wheel: 70, cowboy: 52, match: 47, world: 26,
  home: 25, bank: 20, snake: 18, 'school-life-dark': 7 };

export function parts(files, total) {
  const time = f => SECONDS[f.replace('.spec.ts', '')] ?? 200;
  const out = Array.from({ length: total }, () => ({ time: 0, files: [] }));
  for (const f of [...files].sort((a, b) => time(b) - time(a) || a.localeCompare(b))) {
    const p = out.reduce((a, b) => (b.time < a.time ? b : a));
    p.time += time(f);
    p.files.push(f);
  }
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [part, total] = process.argv.slice(2).map(Number);
  const p = parts(readdirSync('tests/browser').filter(f => f.endsWith('.spec.ts')), total)[part - 1];
  if (!p?.files.length) throw Error('Bu parçada test yok: ' + part);
  console.log(p.files.map(f => 'tests/browser/' + f).join(' '));
}
