import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { packageDeployment, safePath } from './game-deployment.mjs';
const rev = 'a'.repeat(40);
test('manifest deduplicates identical files and hashes exact content', async () => {
 const dir=await mkdtemp(join(tmpdir(),'game-release-'));
 try {
  const input=join(dir,'dist'); await mkdir(input); await mkdir(join(input,'assets'));
  await writeFile(join(input,'index.html'),'hello'); await writeFile(join(input,'assets','a.js'),'hello');
  const output=join(dir,'release'), manifest=await packageDeployment(input,output,rev,{packed:false});
  assert.equal(manifest.schema,1); assert.equal(manifest.releaseId,rev); assert.equal(manifest.files.length,2);
  assert.equal(manifest.files[0].sha256,manifest.files[1].sha256);
  assert.equal((await readdir(output)).length,2);
  assert.equal(await readFile(join(output,manifest.files[0].asset),'utf8'),'hello');
  assert.deepEqual(JSON.parse(await readFile(join(output,'game-manifest.json'),'utf8')),manifest);
 } finally {await rm(dir,{recursive:true,force:true});}
});
test('rejects secret paths, traversal, reserved names and mixed case collisions', async () => {
 for (const path of ['../index.html','/index.html','assets/.env','data/private.json','aux.js','assets/x.']) assert.equal(safePath(path),false,path);
 const dir=await mkdtemp(join(tmpdir(),'game-release-'));
 try {
  const input=join(dir,'dist'); await mkdir(input); await writeFile(join(input,'index.html'),'hello');
  await writeFile(join(input,'INDEX.html'),'world');
  await assert.rejects(packageDeployment(input,join(dir,'release'),rev),/duplicate/);
 } finally {await rm(dir,{recursive:true,force:true});}
});
test('accepts PHP but rejects other executable types and symlinks', async () => {
 const dir=await mkdtemp(join(tmpdir(),'game-release-'));
 try {
  const input=join(dir,'dist'); await mkdir(input); await writeFile(join(input,'index.html'),'hello');
  await writeFile(join(input,'index.php'),'<?php');
  const ok=await packageDeployment(input,join(dir,'release'),rev);
  assert.ok(ok.files.some(f=>f.path==='index.php'));
  for (const name of ['x.phtml','x.phar','run.sh','tool.exe','shell.php5']) {
   await rm(join(input,'index.php'),{force:true}); await writeFile(join(input,name),'x');
   await assert.rejects(packageDeployment(input,join(dir,'release-'+name),rev),/Unsupported/,name);
   await rm(join(input,name));
  }
  await symlink(join(input,'index.html'),join(input,'x.html'));
  await assert.rejects(packageDeployment(input,join(dir,'release-link'),rev),/Symlink/);
 } finally {await rm(dir,{recursive:true,force:true});}
});
test('packs hold every file once, at the place the manifest gives', async () => {
 const dir=await mkdtemp(join(tmpdir(),'game-release-'));
 try {
  const input=join(dir,'dist'); await mkdir(join(input,'games','a'),{recursive:true});
  const content={'index.html':'hello','games/a/one.js':'x'.repeat(700),'games/a/two.json':'{}','games/a/copy.js':'x'.repeat(700),'zero.txt':'','last.css':'b{}'};
  for (const [path,text] of Object.entries(content)) await writeFile(join(input,path),text);
  const output=join(dir,'release'), manifest=await packageDeployment(input,output,rev,{packed:true,packSize:704});
  assert.equal(manifest.schema,2); assert.equal(manifest.files.length,6);
  const names=(await readdir(output)).filter(n=>n!=='game-manifest.json'); assert.equal(names.length,2);
  let bytes=0;
  for (const name of names) { const data=await readFile(join(output,name)); bytes+=data.length; assert.equal(name,'pack-'+createHash('sha256').update(data).digest('hex')); }
  assert.equal(bytes,700+5+2+3); // copy.js aynı içerik: bir kez durur
  for (const f of manifest.files) {
   assert.deepEqual(Object.keys(f).sort(),['asset','offset','path','sha256','size']);
   const data=(await readFile(join(output,f.asset))).subarray(f.offset,f.offset+f.size);
   assert.equal(data.toString(),content[f.path],f.path);
  }
 } finally {await rm(dir,{recursive:true,force:true});}
});
test('a site with too many files is packed on its own', async () => {
 const dir=await mkdtemp(join(tmpdir(),'game-release-'));
 try {
  const input=join(dir,'dist'); await mkdir(input);
  for (const name of ['index.html','a.js','b.js']) await writeFile(join(input,name),name);
  assert.equal((await packageDeployment(input,join(dir,'r1'),rev,{packed:false,loose:3})).schema,1);
  assert.equal((await packageDeployment(input,join(dir,'r2'),rev,{packed:false,loose:2})).schema,2);
 } finally {await rm(dir,{recursive:true,force:true});}
});
