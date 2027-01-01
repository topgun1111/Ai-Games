import {spawn,spawnSync,type ChildProcess} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
// Fikir haritasının kaydı ve şifreli kopyası, gerçek PHP ile (dashboard/ideas-lib.php).
const dir=mkdtempSync(join(tmpdir(),'ideas-')),port=40000+Math.floor(Math.random()*9000),url=`http://127.0.0.1:${port}/`,api=url+'dashboard/ideas-api.php';
let php:ChildProcess,cookie='';
const send=async(body:unknown,headers:Record<string,string>={})=>{const r=await fetch(api,{method:'POST',body:JSON.stringify(body),headers:{'X-Word-Bank':'1',cookie,...headers}});return {status:r.status,body:await r.json() as any}};
const idea=(id:string,parent='',more={})=>({id,parent,text:'Gizli fikir '+id,note:'satır 1\nsatır 2',priority:1,status:'idea',...more});
beforeAll(async()=>{
  php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','.'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});
  for(let i=0;;i++){try{await fetch(url+'404.php');break}catch(e){if(i>50)throw e;await new Promise(r=>setTimeout(r,100))}}
  const r=spawnSync('php',['-r',"require 'bank/lib.php'; bank_set_password('teacher-123-panel'); echo bank_token(bank_secret_read('auth.php'), time() + 9999);"],{env:{...process.env,WORD_BANK_DIR:dir},encoding:'utf8'});
  cookie='word_bank='+r.stdout;
});
afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})});
describe('fikir haritası',()=>{
  it('girişsiz ya da başka siteden okunmaz ve yazılmaz',async()=>{
    expect((await send({action:'load'},{cookie:''})).status).toBe(401);expect((await send({action:'save',rev:0,nodes:[]},{cookie:''})).status).toBe(401);
    expect((await send({action:'load'},{'X-Word-Bank':''})).status).toBe(403);expect((await fetch(api+'?copy=1')).status).toBe(404);expect((await fetch(api)).status).toBe(404);
  });
  it('kaydeder; başka cihazda değiştiyse üstüne yazmaz',async()=>{
    expect((await send({action:'save',rev:0,nodes:[idea('aaaaaa'),idea('bbbbbb','aaaaaa')]})).body.rev).toBe(1);
    const late=(await send({action:'save',rev:0,nodes:[]})).body;expect(late).toMatchObject({conflict:true,rev:1});expect(late.nodes).toHaveLength(2);
    expect((await send({action:'load'})).body.nodes[1]).toEqual(idea('bbbbbb','aaaaaa'));
  });
  it('bozuk ağacı kabul etmez',async()=>{
    for(const nodes of [[idea('aaaaaa','yokyok')],[idea('aaaaaa','bbbbbb'),idea('bbbbbb','aaaaaa')],[idea('aaaaaa'),idea('aaaaaa')],[idea('aaaaaa','',{text:' '})],[idea('a"b')],'x',[1],[idea('aaaaaa','',{text:'x'.repeat(121)})]])expect((await send({action:'save',rev:1,nodes})).status,JSON.stringify(nodes).slice(0,80)).toBe(400);
  });
  it('kopya şifreyle açılır, şifresiz okunmaz; kayıt dosyaları web için kapalıdır',async()=>{
    expect((await send({action:'password',password:'kisa'})).status).toBe(400);expect((await send({action:'password',password:'teacher-123-panel'})).status).toBe(400);
    const password='ayrı ve uzun bir şifre';expect((await send({action:'password',password})).status).toBe(200);
    const first=await (await fetch(api+'?copy=1')).text();
    await send({action:'save',rev:1,nodes:[idea('aaaaaa')]});
    const copy=await (await fetch(api+'?copy=1')).text();expect(copy).not.toBe(first);expect(copy).not.toMatch(/Gizli|fikir|nodes/);expect(Object.keys(JSON.parse(copy)).sort()).toEqual(['data','iv','rounds','salt','v']);
    const file=join(dir,'kopya.json');writeFileSync(file,copy);
    const open=(p:string)=>spawnSync('node',['scripts/open-notes.mjs',file],{env:{...process.env,NOTES_PASSWORD:p},encoding:'utf8'});
    expect(JSON.parse(open(password).stdout)).toMatchObject({rev:2,nodes:[idea('aaaaaa')]});expect(open('yanlış şifre').status).toBe(1);
    const all=readdirSync(dir).filter(f=>f.startsWith('ideas'));expect(all.length).toBeGreaterThanOrEqual(4);
    for(const f of all){const t=readFileSync(join(dir,f),'utf8');expect(t.startsWith('<?php exit; ?>'),f).toBe(true);expect(t).not.toContain(password)}
    expect(existsSync(join(dir,'ideas.php'))).toBe(true);
  });
});
