import { createHash } from 'node:crypto';
import { createReadStream, constants } from 'node:fs';
import { copyFile, lstat, mkdir, open, readdir, realpath, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';

// Paketli yayın (şema 2) Rust Web Server Advanced 0.2.20 ister; öğretmen 25.12.2026 tarihinde kurduğunu söyledi.
// false yapılırsa eski biçime dönülür; o zaman da 800 dosyayı aşan site paketli yayınlanır; eski uygulamalar o yayını almaz, önceki sürümde kalır.
export const PACKED = true;
const MAX_LOOSE = 800, MAX_FILES = 20000, MAX_FILE = 512 * 1024 * 1024, MAX_TOTAL = 4 * 1024 * 1024 * 1024, PACK = 64 * 1024 * 1024;
const extensions = new Set('html htm js mjs css json wasm png jpg jpeg gif webp avif svg ico mp3 wav ogg oga opus m4a aac mp4 webm glb gltf bin ktx ktx2 basis woff woff2 ttf otf txt php'.split(' '));
const forbidden = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i;
const privateDir = /^(?:data|sessions|node_modules|\.git|backups?)$/i;
export function safePath(path) {
  const parts = path.split('/');
  return path.length <= 240 && parts.every(p => /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/.test(p) && !p.endsWith('.') && !forbidden.test(p) && !privateDir.test(p));
}
async function digest(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}
/** Dosyaları sırayla arka arkaya ekler; paket adı içeriğinin özetidir. Dönen: sha256 -> {asset, offset}. */
async function pack(items, destination, packSize) {
  const places = new Map();
  let current = null;
  const close = async () => {
    if (!current) return;
    await current.out.close();
    const asset = 'pack-' + current.hash.digest('hex');
    await rename(current.path, join(destination, asset));
    for (const [sha256, offset] of current.inside) places.set(sha256, {asset, offset});
    current = null;
  };
  for (const {source, size, sha256} of items) {
    if (current && current.size + size > packSize) await close();
    current ??= {path: join(destination, 'packing'), out: await open(join(destination, 'packing'), 'wx'), hash: createHash('sha256'), size: 0, inside: []};
    const own = createHash('sha256');
    let written = 0;
    for await (const chunk of createReadStream(source)) { own.update(chunk); current.hash.update(chunk); await current.out.writeFile(chunk); written += chunk.length; }
    if (written !== size || own.digest('hex') !== sha256) throw Error('Build changed while packaging');
    current.inside.push([sha256, current.size]);
    current.size += size;
  }
  await close();
  return places;
}
export async function packageDeployment(input, output, releaseId, {packed = PACKED, packSize = PACK, loose = MAX_LOOSE} = {}) {
  if (!/^[a-f0-9]{40}$/.test(releaseId)) throw Error('Invalid release ID');
  if (!(await lstat(input)).isDirectory() || (await lstat(input)).isSymbolicLink()) throw Error('Build must be a real directory');
  const root = await realpath(input);
  const outputParent = await realpath(dirname(resolve(output)));
  const destination = join(outputParent, resolve(output).split(sep).at(-1));
  if (destination === root || destination.startsWith(root + sep) || root.startsWith(destination + sep)) throw Error('Output must be separate from build');
  const files = [], seen = new Set(), assets = new Map();
  let total = 0;
  async function walk(directory, prefix = '') {
    for (const name of (await readdir(directory)).sort()) {
      const path = prefix + name;
      if (!safePath(path) || seen.has(path.toLowerCase())) throw Error('Unsafe or duplicate path: ' + path);
      seen.add(path.toLowerCase());
      const full = join(directory, name), info = await lstat(full);
      if (info.isSymbolicLink()) throw Error('Symlink rejected: ' + path);
      if (info.isDirectory()) { await walk(full, path + '/'); continue; }
      if (!info.isFile() || !extensions.has(name.split('.').at(-1).toLowerCase()) || !name.includes('.')) throw Error('Unsupported file: ' + path);
      if (info.size > MAX_FILE || files.length >= MAX_FILES || (total += info.size) > MAX_TOTAL) throw Error('Deployment exceeds limits');
      const sha256 = await digest(full), asset = 'file-' + sha256;
      files.push({path, size: info.size, sha256, asset});
      if (!assets.has(asset)) assets.set(asset, {source: full, size: info.size, sha256});
    }
  }
  await walk(root);
  if (!files.some(x => x.path === 'index.html')) throw Error('Missing index.html');
  await mkdir(destination);
  files.sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0);
  const schema = packed || files.length > loose ? 2 : 1;
  if (schema === 1) for (const [asset, {source}] of assets) {
    const target = join(destination, asset);
    await copyFile(source, target, constants.COPYFILE_EXCL);
    if ('file-' + await digest(target) !== asset) throw Error('Build changed while packaging');
  }
  else {
    const places = await pack([...new Set(files.map(f => f.asset))].map(a => assets.get(a)), destination, packSize);
    for (const f of files) Object.assign(f, places.get(f.sha256));
  }
  const manifest = {schema, releaseId, files};
  await writeFile(join(destination, 'game-manifest.json'), JSON.stringify(manifest) + '\n', {flag:'wx'});
  return manifest;
}
if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  const [input, output, releaseId] = process.argv.slice(2);
  if (!input || !output || !releaseId) throw Error('Usage: node scripts/game-deployment.mjs dist output COMMIT_SHA');
  const manifest = await packageDeployment(input, output, releaseId);
  console.log('Verified deployment ' + manifest.releaseId + ': ' + manifest.files.length + ' files' + (manifest.schema === 2 ? ' in ' + new Set(manifest.files.map(f => f.asset)).size + ' packs' : ''));
}
