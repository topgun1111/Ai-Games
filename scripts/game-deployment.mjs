import { createHash } from 'node:crypto';
import { createReadStream, constants } from 'node:fs';
import { copyFile, lstat, mkdir, readdir, realpath, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';

const MAX_FILES = 800, MAX_FILE = 512 * 1024 * 1024, MAX_TOTAL = 2 * 1024 * 1024 * 1024;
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
export async function packageDeployment(input, output, releaseId) {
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
      if (!assets.has(asset)) assets.set(asset, full);
    }
  }
  await walk(root);
  if (!files.some(x => x.path === 'index.html')) throw Error('Missing index.html');
  await mkdir(destination);
  for (const [asset, source] of assets) {
    const target = join(destination, asset);
    await copyFile(source, target, constants.COPYFILE_EXCL);
    if ('file-' + await digest(target) !== asset) throw Error('Build changed while packaging');
  }
  const manifest = {schema: 1, releaseId, files: files.sort((a,b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)};
  await writeFile(join(destination, 'game-manifest.json'), JSON.stringify(manifest) + '\n', {flag:'wx'});
  return manifest;
}
if (process.argv[1] && resolve(process.argv[1]) === resolve(new URL(import.meta.url).pathname)) {
  const [input, output, releaseId] = process.argv.slice(2);
  if (!input || !output || !releaseId) throw Error('Usage: node scripts/game-deployment.mjs dist output COMMIT_SHA');
  const manifest = await packageDeployment(input, output, releaseId);
  console.log('Verified deployment ' + manifest.releaseId + ': ' + manifest.files.length + ' files');
}
