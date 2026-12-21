import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, readdir, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { packageDeployment, safePath } from './game-deployment.mjs';
const rev = 'a'.repeat(40);
test('manifest deduplicates identical files and hashes exact content', async () => {
 const dir=await mkdtemp(join(tmpdir(),'game-release-'));
 try {
  const input=join(dir,'dist'); await mkdir(input); await mkdir(join(input,'assets'));
  await writeFile(join(input,'index.html'),'hello'); await writeFile(join(input,'assets','a.js'),'hello');
  const output=join(dir,'release'), manifest=await packageDeployment(input,output,rev);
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
