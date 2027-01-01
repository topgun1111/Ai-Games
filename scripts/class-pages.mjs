// turkiye/ klasörünün dosyalarını yazar. Her dosya yalnız home/ içindeki bir işlevi çağırır; adres düzeni: docs/ADDRESSES.md
// Öğretmen panelden yeni ünite ekleyebilsin diye 8 sınıf ve 12 üniteye yer vardır; bankada olmayan ünite 404 verir.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const GRADES = 8, UNITS = 12;
export async function writeClassPages(out, printFile = 'print/print.json') {
  const page = async (path, call, file = 'turkiye') => {
    await mkdir(join(out, path), { recursive: true });
    await writeFile(join(out, path, 'index.php'), `<?php\ndeclare(strict_types=1);\nrequire __DIR__ . '/${'../'.repeat(path.split('/').length)}home/${file}.php';\n${call};\n`);
  };
  await page('turkiye', 'grades_page()');
  await page('turkiye/kartlar', 'print_index()');
  await page('turkiye/ogretmenler', 'teachers_page()', 'ogretmenler');
  for (let g = 1; g <= GRADES; g++) {
    await page(`turkiye/${g}-sinif`, `grade_page(${g})`);
    for (let u = 1; u <= UNITS; u++) await page(`turkiye/${g}-sinif/${u}-unite`, `unit_page(${g}, ${u})`);
  }
  const print = JSON.parse(await readFile(printFile, 'utf8').catch(() => '{}'));
  for (const [key, sets] of Object.entries(print)) {
    const [g, u] = key.split('-').map(Number), at = `turkiye/${g}-sinif/${u}-unite`;
    if (!(g >= 1 && g <= GRADES && u >= 1 && u <= UNITS)) throw Error('print.json: ' + key);
    for (const kind of ['kartlar', 'calisma-kagidi']) if (sets[kind]) await page(`${at}/${kind}`, `print_page(${g}, ${u}, '${kind}')`);
    if (sets['calisma-kagidi']) await page(`${at}/dinleme`, `print_listening(${g}, ${u})`);
  }
}
