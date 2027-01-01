// Tarayıcı testlerini makinelere eşit paylaştırır: `node scripts/test-part.mjs 1 8` birinci parçanın dosyalarını yazar.
// Süreler GitHub'da ölçüldü (saniye, 29.12.2026). Listede olmayan yeni test 200 sn sayılır; hiçbir dosya dışarıda kalmaz.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const SECONDS = { 'balloon-battle': 150, 'secret-friend': 170, 'paper-book': 90, 'body-words': 170, 'crazy-weather': 330, freeze: 300, monster: 238, taxi: 229, 'school-life': 227, crane: 209, champions: 202, detective: 153, fixes: 140, luggage: 130, echo: 129, 'free-time': 119, moving: 117, achoo: 113, wheel: 74, clock: 71, cowboy: 53, world: 51, about: 49, match: 48, snake: 32, home: 28, dashboard: 20, ideas: 20, pins: 15, bank: 20, 'school-life-dark': 9, 'no-webgl': 6 };

// Çok uzun dosyalar tek makinede kalmaz: içindeki her test ayrı dağıtılır ("train.spec.ts:35"). Süreler dosyadaki sırayla.
const SPLIT = { train: [250, 90, 75, 130, 97], 'food-truck': [330, 150, 55, 76] };
const UNIT = 100; // SPLIT içinde süresi olmayan yeni test

/** Bölünen dosyadaki testlerin satırları; Playwright "dosya:satır" ile yalnız o testi çalıştırır. */
export const testLines = text => text.split('\n').flatMap((l, i) => (/^(?:test|\] as const\)test)\(/.test(l) ? [i + 1] : []));

export function parts(all, total, dir = 'tests/browser') {
  const times = {}, files = all.flatMap(f => {
    const name = f.replace('.spec.ts', '');
    if (!SPLIT[name] || !existsSync(`${dir}/${f}`)) return [f];
    return testLines(readFileSync(`${dir}/${f}`, 'utf8')).map((line, i) => (times[`${f}:${line}`] = SPLIT[name][i] ?? UNIT, `${f}:${line}`));
  });
  const time = f => times[f] ?? SECONDS[f.replace('.spec.ts', '')] ?? 200;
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
