// Kelime bankası: müfredat dosyaları, gerçek PHP ile api.php ve oyunların kullandığı engine/bank.ts.
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
import {execFileSync,spawn,type ChildProcess} from 'node:child_process';
import {cpSync,existsSync,mkdtempSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Session} from '../engine/content';
import {distractors,listUnits,loadBank,sentenceWords,wordQuestions,type BankUnit,type BankWord,type UnitInfo} from '../engine/bank';
import {firstChoice,levelsOf,isReady} from '../engine/unit-picker';
import {homeUrl,isWorld} from '../engine/world';
// @ts-expect-error düz JavaScript denetleyici
import {checkSeed} from '../scripts/check-bank.mjs';

const seeds=readdirSync('bank/seed').sort();
const seed=(f:string)=>JSON.parse(readFileSync(join('bank/seed',f),'utf8'));

describe('starter content',()=>{
  it('covers grades 1-5 with the official number of units',()=>{
    expect(seeds).toEqual([1,2,3,4,5].map(g=>`grade-${g}.json`));
    expect(seeds.map(f=>seed(f).units.length)).toEqual([6,6,6,10,8]);
  });
  it.each(seeds)('%s is valid',f=>{expect(checkSeed(seed(f))).toEqual([]);});
  it('rejects bad records',()=>{
    const d=seed('grade-2.json');d.units[0].words[1]={...d.units[0].words[0],origin:'x'};
    expect(checkSeed(d).length).toBeGreaterThan(1);
  });
});

type Item={id:string;kind:string;grade:number;unit:number;en:string;tr:string;approved:boolean;deleted:boolean;seed:boolean;edited?:boolean;origin:string};
describe('the approval of 28.12.2026 (bank/approved.json)',()=>{
  const pending=(dir:string)=>JSON.parse(execFileSync('php',['-r',`require '${dir}/lib.php';$b=bank_all(bank_changes())['items'];echo json_encode(array_keys(array_filter($b,fn($x)=>!$x['approved'])));`],
    {encoding:'utf8',maxBuffer:1e7,env:{...process.env,WORD_BANK_SEED_APPROVED:'',WORD_BANK_DIR:join(dir,'none')}})) as string[];
  it('covers only what the teacher saw: changed or new records wait again',()=>{
    const dir=mkdtempSync(join(tmpdir(),'approved-'));
    try{
      cpSync('bank/lib.php',join(dir,'lib.php'));cpSync('bank/approved.json',join(dir,'approved.json'));cpSync('bank/seed',join(dir,'seed'),{recursive:true});
      const ids=Object.keys(JSON.parse(readFileSync('bank/approved.json','utf8')).items),waiting=pending(dir);
      expect(ids.length).toBe(3269);expect(waiting.filter(id=>id==='g2u1-w01')).toEqual([]);
      const d=seed('grade-2.json');d.units[0].words[0].tr+=' (yeni)';d.units[0].words.push({...d.units[0].words[1],id:'g2u1-w99'});
      writeFileSync(join(dir,'seed/grade-2.json'),JSON.stringify(d));
      expect(pending(dir).sort()).toEqual([...waiting,'g2u1-w01','g2u1-w99'].sort());
    }finally{rmSync(dir,{recursive:true,force:true});}
  });
});
describe('bank API with real PHP',()=>{
  const site=mkdtempSync(join(tmpdir(),'word-bank-'));
  // Eşitleyicinin kurduğu klasör düzeni: <site>/game/releases/<sürüm>/bank
  const release='a'.repeat(40),port=20000+Math.floor(Math.random()*20000),host=`http://127.0.0.1:${port}`;
  const url=(r=release)=>`${host}/game/releases/${r}/bank/api.php`,data=join(site,'data/word-bank');
  let php:ChildProcess,cookie='';
  const post=async(action:string,body:object={},headers:Record<string,string>={})=>{
    const r=await fetch(url(),{method:'POST',headers:{'content-type':'application/json','x-word-bank':'1',cookie,...headers},body:JSON.stringify({action,...body})});
    const set=r.headers.get('set-cookie');if(set&&r.ok)cookie=set.split(';')[0];
    return {code:r.status,body:await r.json(),set};
  };
  const all=async()=>(await post('all')).body.items as Item[];
  const find=async(id:string)=>(await all()).find(x=>x.id===id)!;
  const read=async(q:string)=>await(await fetch(url()+q)).json() as {units:BankUnit[]};
  const word={kind:'word',grade:2,unit:1,en:'bell',tr:'zil',type:'noun',group:'Places at school',approved:true};
  beforeAll(async()=>{
    for(const r of [release,'b'.repeat(40)])cpSync('bank',join(site,'game/releases',r,'bank'),{recursive:true});
    php=spawn('php',['-d','display_errors=1','-d','error_reporting=-1','-S',`127.0.0.1:${port}`,'-t',site],{stdio:'ignore',env:{...process.env,WORD_BANK_SEED_APPROVED:'0'}});
    for(let i=0;;i++){try{await fetch(url());break;}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100));}}
  },15000);
  afterAll(()=>{php?.kill();rmSync(site,{recursive:true,force:true});});

  it('gives games nothing until the teacher approves it, and drafts only on request',async()=>{
    expect((await read('?grade=2&unit=1')).units[0].words).toEqual([]);
    const d=(await read('?grade=2&unit=1&drafts=1')).units;
    expect(d).toHaveLength(1);expect(d[0].words.length).toBeGreaterThan(20);expect(d[0].words[0].approved).toBe(false);
    for(const q of ['?grade=0','?grade=x','?grade[]=2','?grade=2&unit=100'])expect((await fetch(url()+q)).status,q).toBe(400);
  });
  it('asks a remote visitor for the setup code, but not the device itself',async()=>{
    for(const h of [{'cf-ray':'1'},{'x-forwarded-for':'1.2.3.4'},{'cdn-loop':'cloudflare'}] as Record<string,string>[]){
      const r=await post('all',{},h);expect(r.code).toBe(401);expect(r.body).toEqual({error:'code',state:'setup'});
      expect((await post('setup',{password:'secret-123'},h)).code).toBe(403);
    }
    expect(readFileSync(join(data,'kurulum-kodu.php'),'utf8')).toMatch(/^<\?php exit; \?>/);
    expect((await post('all')).body).toEqual({error:'',state:'setup'});
    expect((await post('setup',{password:'short'})).code).toBe(400);
    const r=await post('setup',{password:'secret-123'});
    expect(r.code).toBe(200);expect(r.set).toMatch(/HttpOnly/i);expect(r.set).toMatch(/SameSite=Strict/i);
    expect(existsSync(join(data,'kurulum-kodu.php'))).toBe(false);
    expect((await post('setup',{password:'other-1234'})).code).toBe(409);
    expect(readFileSync(join(data,'auth.php'),'utf8')).not.toContain('secret-123');
  });
  it('refuses every change without login or without the panel header',async()=>{
    for(const a of ['all','save','set','reset','unit','unit-delete','export','import','password'])
      for(const c of ['','word_bank=9999999999.'+'0'.repeat(64)])expect((await post(a,{items:[word]},{cookie:c})).code,a).toBe(401);
    expect((await post('save',{items:[word]},{'x-word-bank':''})).code).toBe(405);
    expect((await post('login',{password:'wrong'},{cookie:''})).code).toBe(403);
  });
  it('adds, edits, approves, deletes, restores and resets',async()=>{
    const before=(await all()).length,id=(await post('save',{items:[word]})).body.ids[0];
    expect(id).toMatch(/^own-/);expect(await find(id)).toMatchObject({en:'bell',seed:false,origin:'teacher'});
    expect((await read('?grade=2&unit=1')).units[0].words).toEqual([{id,en:'bell',tr:'zil',type:'noun',group:'Places at school'}]);
    await post('save',{items:[{...word,id,tr:'okul zili',emoji:'🔔'}]});
    expect(await find(id)).toMatchObject({tr:'okul zili',emoji:'🔔'});expect((await all()).length).toBe(before+1);

    await post('set',{ids:['g2u1-w01'],set:{approved:true}});
    expect(await find('g2u1-w01')).toMatchObject({approved:true,seed:true,edited:false,origin:'meb'});
    const x=await find('g2u1-w01');
    await post('save',{items:[{...x,tr:'hoca'}]});
    expect(await find('g2u1-w01')).toMatchObject({tr:'hoca',edited:true,origin:'meb'});
    await post('set',{ids:['g2u1-w01',id],set:{deleted:true}});
    expect((await read('?grade=2&unit=1')).units[0].words).toEqual([]);
    await post('set',{ids:['g2u1-w01',id],set:{deleted:false}});
    expect((await read('?grade=2&unit=1')).units[0].words).toHaveLength(2);
    await post('set',{ids:[id],set:{grade:3,unit:2}});
    expect((await read('?grade=3&unit=2')).units[0].words.map(w=>w.id)).toEqual([id]);
    await post('reset',{ids:['g2u1-w01']});
    expect(await find('g2u1-w01')).toMatchObject({tr:x.tr,approved:false});
    expect((await post('reset',{ids:[id]})).code).toBe(400);
  });
  it('rejects unsafe or incomplete records and saves nothing',async()=>{
    const before=await all();
    for(const bad of [{en:''},{tr:' '},{en:'<b>x</b>'},{unit:77},{grade:'2'},{kind:'x'},{en:'a'.repeat(161)},{id:'missing'}])
      expect([400,404],JSON.stringify(bad)).toContain((await post('save',{items:[word,{...word,...bad}]})).code);
    expect((await post('save',{items:[{...word,kind:'sentence',type:'question',en:'Where?',reply:'Here.'}]})).code).toBe(400);
    expect(await all()).toEqual(before);
  });
  it('manages units',async()=>{
    expect((await post('unit',{grade:2,unit:1,name:'X',new:true})).code).toBe(400);
    expect((await post('unit',{grade:6,unit:1,name:'School Life',nameTr:'Okul',new:true})).code).toBe(200);
    const id=(await post('save',{items:[{...word,grade:6}]})).body.ids[0];
    expect((await post('unit-delete',{grade:6,unit:1})).code).toBe(400);
    await post('set',{ids:[id],set:{grade:2,unit:1}});
    expect((await post('unit-delete',{grade:6,unit:1})).code).toBe(200);
    expect((await post('unit-delete',{grade:2,unit:1})).code).toBe(400);
    await post('unit',{grade:2,unit:1,name:'My School',nameTr:'Okulum'});
    expect((await read('?grade=2&unit=1')).units[0]).toMatchObject({name:'My School',nameTr:'Okulum'});
  });
  it('keeps edits and login when a new release arrives',async()=>{
    const next=await(await fetch(url('b'.repeat(40))+'?grade=2&unit=1')).json();
    expect(next).toEqual(await read('?grade=2&unit=1'));
    expect(existsSync(join(data,'changes.json'))).toBe(true);
    const r=await fetch(url('b'.repeat(40)),{method:'POST',headers:{'x-word-bank':'1',cookie},body:'{"action":"all"}'});
    expect(r.status).toBe(200);
  });
  it('moves edits between devices; the newest edit wins',async()=>{
    const file=(await post('export')).body,id=Object.keys(file.changes.items).find(k=>k.startsWith('own-'))!;
    expect((await post('import',{file})).body.count).toBe(0);
    const at=file.changes.items[id].at;
    file.changes.items[id]={...file.changes.items[id],tr:'eski',at:at-50};
    file.changes.items['own-0123456789ab']={...word,en:'yard',tr:'avlu',at};
    expect((await post('import',{file})).body.count).toBe(1);
    expect((await find(id)).tr).toBe('okul zili');expect((await find('own-0123456789ab')).en).toBe('yard');
    for(const bad of [{},{format:'word-bank',changes:{items:{'../x':word},units:{}}}])expect((await post('import',{file:bad})).code).toBe(400);
  });
  it('answers 304 when nothing changed',async()=>{
    const r=await fetch(url()+'?grade=2'),tag=r.headers.get('etag')!;await r.text();
    expect((await fetch(url()+'?grade=2',{headers:{'if-none-match':tag}})).status).toBe(304);
    await post('set',{ids:['g2u1-w02'],set:{approved:true}});
    expect((await fetch(url()+'?grade=2',{headers:{'if-none-match':tag}})).status).toBe(200);
  });
  it('is readable by games through engine/bank.ts',async()=>{
    const base=url().replace('api.php',''),units=await listUnits({base});
    expect(units).toHaveLength(36);expect(units.filter(x=>x.grade===4)).toHaveLength(10);
    const [u]=await loadBank({grade:2,unit:1,base});
    // The list counts approved records only.
    expect(units.find(x=>x.grade===2&&x.unit===1)).toMatchObject({words:u.words.length,sentences:u.sentences.length});
    expect(units.find(x=>x.grade===5&&x.unit===8)).toMatchObject({words:0,sentences:0});
    expect(u.words.length).toBeGreaterThan(0);expect(u.words.every(w=>w.approved)).toBe(true);
  });
  it('never overwrites a damaged change file',async()=>{
    const file=join(data,'changes.json'),good=readFileSync(file);
    writeFileSync(file,'{broken');
    expect((await post('save',{items:[word]})).code).toBe(500);expect(readFileSync(file,'utf8')).toBe('{broken');
    writeFileSync(file,good);
  });
  it('changing the password signs other devices out; guesses are limited',async()=>{
    const old=cookie;
    expect((await post('password',{old:'nope',password:'new-secret-1'})).code).toBe(403);
    expect((await post('password',{old:'secret-123',password:'new-secret-1'})).code).toBe(200);
    expect((await post('all',{},{cookie:old})).code).toBe(401);
    expect((await post('all')).code).toBe(200);
    let last=0;for(let i=0;i<21;i++)last=(await post('login',{password:'x'},{cookie:''})).code;
    expect(last).toBe(429);
  },30000);
});

describe('password by e-mail (first password and forgotten password)',()=>{
  const site=mkdtempSync(join(tmpdir(),'word-bank-mail-')),port=20000+Math.floor(Math.random()*20000),box=join(site,'mail.txt'),secret=join(site,'data/word-bank/sifirlama.php');
  let php:ChildProcess;
  // Uzaktan gelen istek: Cloudflare başlığı vardır
  const post=async(action:string,body:object={},host='127.0.0.1')=>{
    const r=await fetch(`http://127.0.0.1:${port}/bank/api.php`,{method:'POST',headers:{'content-type':'application/json','x-word-bank':'1','cf-ray':'1','x-test-host':host},body:JSON.stringify({action,...body})});
    return {code:r.status,body:await r.json()};
  };
  const token=()=>readFileSync(box,'utf8').match(/#sifre=([0-9a-f]{64})/)![1];
  const change=(f:(d:Record<string,unknown>)=>void)=>{const [guard,json]=readFileSync(secret,'utf8').split('\n'),d=JSON.parse(json);f(d);writeFileSync(secret,guard+'\n'+JSON.stringify(d));};
  beforeAll(async()=>{
    cpSync('bank',join(site,'bank'),{recursive:true});writeFileSync(join(site,'site.json'),JSON.stringify({name:'Test',url:'https://127.0.0.1',email:'info@example.com'}));
    // Başka adresten açılan panel: fetch Host başlığını değiştiremez, bunu bu küçük dosya yapar.
    writeFileSync(join(site,'host.php'),"<?php $_SERVER['HTTP_HOST']=$_SERVER['HTTP_X_TEST_HOST']??$_SERVER['HTTP_HOST'];");
    php=spawn('php',['-d',`sendmail_path=tee ${box} --`,'-d',`auto_prepend_file=${join(site,'host.php')}`,'-S',`127.0.0.1:${port}`,'-t',site],{stdio:'ignore'});
    for(let i=0;;i++){try{await fetch(`http://127.0.0.1:${port}/bank/api.php?list=1`);break;}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100));}}
  },15000);
  afterAll(()=>{php?.kill();rmSync(site,{recursive:true,force:true});});
  it('sends the first password link to the address in site.json only',async()=>{
    expect(await post('all')).toEqual({code:401,body:{error:'mail',state:'setup'}});
    expect((await post('setup',{password:'secret-123'})).code).toBe(403);
    expect((await post('all',{},'evil.example')).body).toEqual({error:'code',state:'setup'});
    expect((await post('forgot',{},'evil.example')).code).toBe(409);expect(existsSync(box)).toBe(false);
    expect(await post('forgot',{email:'evil@example.com'},'www.127.0.0.1')).toEqual({code:200,body:{ok:true,email:'info@example.com'}});
    const mail=readFileSync(box,'utf8');expect(mail).toMatch(/^To: info@example\.com$/m);expect(mail).toContain('https://127.0.0.1/bank/#sifre=');expect(mail).not.toContain('evil');
    expect(readFileSync(secret,'utf8')).not.toContain(token());
    expect((await post('forgot')).code).toBe(429);
  });
  it('takes the link once and only for an hour',async()=>{
    const first=token();
    expect((await post('new-password',{token:'0'.repeat(64),password:'secret-123'})).code).toBe(403);
    expect((await post('new-password',{password:'secret-123'})).code).toBe(403);
    expect((await post('new-password',{token:first,password:'short'})).code).toBe(400);
    expect((await post('new-password',{token:first,password:'secret-123'})).code).toBe(200);
    expect((await post('new-password',{token:first,password:'secret-456'})).code).toBe(403);
    expect((await post('login',{password:'secret-123'})).code).toBe(200);
    // Unutulan şifre: eski şifre bağlantı kullanılana kadar geçer
    expect((await post('forgot')).code).toBe(200);const second=token();expect(second).not.toBe(first);
    expect((await post('login',{password:'secret-123'})).code).toBe(200);
    change(d=>{d.until=1;});expect((await post('new-password',{token:second,password:'secret-456'})).code).toBe(403);
    change(d=>{d.sent=1;});expect((await post('forgot')).code).toBe(200);
    expect((await post('new-password',{token:token(),password:'secret-456'})).code).toBe(200);
    expect((await post('login',{password:'secret-123'})).code).toBe(403);expect((await post('login',{password:'secret-456'})).code).toBe(200);
  });
});

describe('game helpers',()=>{
  const w=(id:string,en:string,tr:string,group='A',more:Partial<BankWord>={}):BankWord=>({id,en,tr,group,type:'noun',approved:true,...more});
  const words=[w('1','rubber','silgi','A',{alt:['eraser']}),w('2','eraser','silgi (tahta)'),w('3','pen','kalem'),w('4','desk','sıra','B'),w('5','book','kitap')];
  const unit:BankUnit={grade:2,unit:1,name:'T',nameTr:'',topics:[],grammar:[],words,sentences:[]};
  it('never offers a second correct answer',()=>{
    const d=distractors(words[0],words,3);
    expect(d.map(x=>x.id)).not.toContain('2');expect(new Set(d.map(x=>x.id))).toEqual(new Set(['3','4','5']));
    expect(distractors(words[2],words,1)[0].group).toBe('A');
  });
  it('builds a pack the engine accepts',()=>{
    const pack=wordQuestions([unit],{choices:3});
    expect(pack.approval).toBe('teacher-approved');expect(pack.questions).toHaveLength(5);
    const s=new Session(pack);expect(s.choose(s.current!.answer)).toBe('correct');
    expect(wordQuestions([{...unit,words:words.map(x=>({...x,approved:false}))}]).approval).toBe('demo');
    expect(wordQuestions([unit],{direction:'emoji-en'}).questions).toHaveLength(0);
  });
  it('leaves out words a game cannot show',()=>{
    const pack=wordQuestions([unit],{choices:3,filter:x=>x.tr.length<=5});
    expect(pack.questions.map(q=>q.id).sort()).toEqual(['1','3','4','5']);
    for(const q of pack.questions)expect(q.choices).not.toContain('silgi (tahta)');
  });
  it('picks the unit in the link, else the first unit that is ready',()=>{
    const at=(grade:number,n:number,words:number,sentences=0):UnitInfo=>({grade,unit:n,name:'',nameTr:'',words,sentences});
    const units=[at(1,1,0),at(2,1,3),at(2,2,9),at(2,3,9,5),at(3,1,20)];
    expect(firstChoice(units)).toBe(units[2]);expect(firstChoice(units,'?grade=3&unit=1')).toBe(units[4]);
    expect(firstChoice(units,'?grade=2&unit=1')).toBe(units[2]);expect(firstChoice(units,'?grade=x')).toBe(units[2]);
    expect(firstChoice(units,'',{sentences:5})).toBe(units[3]);expect(firstChoice([units[0]])).toBeUndefined();
    expect(isReady(units[1])).toBe(false);
  });
  it('has levels instead of grades and units for the public front page',()=>{
    const at=(grade:number,n:number,words:number):UnitInfo=>({grade,unit:n,name:'',nameTr:'',words,sentences:0});
    expect(levelsOf([at(5,1,9),at(2,1,3),at(2,2,9),at(3,1,0)])).toEqual([2,5]);
    expect(isWorld('?world=1')).toBe(true);expect(isWorld('?grade=2&unit=1')).toBe(false);
    // Kısa adres (games/taxi/) dünya sürümüdür; dünya sürümü olmayan oyun hep sınıf sayfasına aittir.
    expect(isWorld('',true)).toBe(true);expect(isWorld('?test=1',true)).toBe(true);expect(isWorld('?grade=2&unit=1',true)).toBe(false);expect(isWorld('?world=0',true)).toBe(false);expect(isWorld('',false)).toBe(false);
    expect(homeUrl('?world=1')).toBe('../../index.php');expect(homeUrl('')).toBe('../../index.php?siniflar=1');
    expect(homeUrl('?grade=2&unit=1')).toBe('../../index.php?sinif=2&unite=1');expect(homeUrl('?grade=<b>&unit=1')).toBe('../../index.php?siniflar=1');
  });
  it('uses the shipped files only as drafts when PHP is missing',async()=>{
    const get=(async(u:string)=>u.includes('api.php')?new Response('<?php'):new Response(readFileSync('bank/seed/grade-2.json')))as unknown as typeof fetch;
    await expect(loadBank({grade:2,unit:3,fetch:get})).rejects.toThrow();
    const [u]=await loadBank({grade:2,unit:3,drafts:true,fetch:get});
    expect(u.unit).toBe(3);expect(u.words.every(x=>x.approved===false)).toBe(true);
    for(const s of seeds.flatMap(f=>seed(f).units).flatMap((x:BankUnit)=>x.sentences))expect(sentenceWords(s).length).toBeGreaterThan(0);
  });
  it('makes full packs from every starter unit',()=>{
    for(const f of seeds)for(const u of seed(f).units){
      const pack=wordQuestions([u],{choices:4});
      expect(pack.questions.length,`${f} ${u.unit}`).toBe(u.words.length);
      for(const q of pack.questions)expect(q.choices.length,q.id).toBe(4);
    }
  });
});
