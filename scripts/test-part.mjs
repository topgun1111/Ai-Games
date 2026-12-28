// Tarayıcı testlerini makinelere eşit paylaştırır: `node scripts/test-part.mjs 1 8` birinci parçanın dosyalarını yazar.
// Süreler GitHub'da ölçüldü (saniye, 29.12.2026). Listede olmayan yeni test 200 sn sayılır; hiçbir dosya dışarıda kalmaz.
import { readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SECONDS = { train: 642, 'food-truck': 611, freeze: 300, monster: 238, taxi: 229, 'school-life': 227, crane: 209, champions: 202, detective: 153, fixes: 140, luggage: 130, echo: 129, 'free-time': 119, moving: 117, achoo: 113, wheel: 74, clock: 71, cowboy: 53, world: 51, about: 49, match: 48, snake: 32, home: 28, bank: 20, 'school-life-dark': 9, 'no-webgl': 6 };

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
