import {spawn,spawnSync,type ChildProcess} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterAll,beforeAll,describe,expect,it} from 'vitest';
// Ziyaretçi sayacı gerçek PHP ile (home/visits.php).
const dir=mkdtempSync(join(tmpdir(),'visits-')),port=20000+Math.floor(Math.random()*20000),url=`http://127.0.0.1:${port}/`;
const UA='Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile Safari/537.36';
let php:ChildProcess;
const send=(body:unknown,headers:Record<string,string>={})=>fetch(url+'home/visit.php',{method:'POST',body:typeof body==='string'?body:JSON.stringify(body),headers:{'user-agent':UA,'cf-connecting-ip':'203.0.113.7','cf-ipcountry':'TR',...headers}});
const call=(code:string)=>{const r=spawnSync('php',['-r',`require 'home/visits.php'; ${code}`],{env:{...process.env,WORD_BANK_DIR:dir},encoding:'utf8'});expect(r.stderr+r.stdout).not.toMatch(/Warning|Fatal/);return JSON.parse(r.stdout||'null')};
const today=()=>Object.values(call('echo json_encode(visit_range(1, time()));'))[0] as any;
beforeAll(async()=>{
  php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','.'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});
  for(let i=0;;i++){try{await fetch(url+'404.php');break}catch(e){if(i>50)throw e;await new Promise(r=>setTimeout(r,100))}}
});
afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})});
describe('ziyaretçi sayacı',()=>{
  it('ziyareti sayar, aynı kişiyi günde bir kez; IP ve tarayıcı adı yazılmaz',async()=>{
    expect((await send({p:'/games/taxi/',r:'www.google.com'})).status).toBe(204);
    await send({p:'/index.php',r:''});await send({p:'/games/taxi/index.html',s:90});
    await send({p:'/games/snake/?grade=2&unit=1&ad=Ali',r:'example.org'},{'cf-connecting-ip':'203.0.113.8','cf-ipcountry':'XX','user-agent':'Mozilla/5.0 (Windows NT 10.0) Chrome/130'});
    expect(today()).toMatchObject({visitors:2,views:3,pages:{'/games/taxi/':[1,90],'/':[1,0],'/games/snake/?grade=2&unit=1':[1,0]},from:{'google.com':1,'example.org':1},countries:{TR:1,'':1},devices:{phone:1,computer:1}});
    const raw=readdirSync(dir).map(f=>readFileSync(join(dir,f),'utf8')).join('\n');
    expect(raw).not.toMatch(/203\.0\.113|Mozilla|Android|Ali/);
  });
  it('bot, bilinmeyen sayfa, başka site ve bozuk istek yazılmaz',async()=>{
    const before=today();
    await send({p:'/games/taxi/'},{'user-agent':'Googlebot/2.1'});await send({p:'/games/olmayan/'});await send({p:'/<b>x'});await send({p:'/games/taxi/'},{'sec-fetch-site':'cross-site'});
    await send({p:'/games/taxi/',s:-5});await send({p:['x']});await send('{');await send('x'.repeat(5000));expect((await fetch(url+'home/visit.php')).status).toBe(204);
    expect(today()).toEqual(before);
    await send({p:'/about.php',r:'kötü\tsite<b>.com'});expect(today().from).toEqual(before.from);
  });
  it('öğretmenin cihazı, girişin süresi bitse de sayılmaz; çıkış yapınca yeniden sayılır',async()=>{
    const api=(body:unknown,cookie='')=>fetch(url+'bank/api.php',{method:'POST',body:JSON.stringify(body),headers:{'content-type':'application/json','x-word-bank':'1',cookie}});
    const set=await api({action:'setup',password:'teacher-123'}),cookies=set.headers.getSetCookie();expect(set.status).toBe(200);
    const own=cookies.find(c=>c.startsWith('own_device='))!,login=cookies.find(c=>c.startsWith('word_bank='))!.split(';')[0]!;
    expect(own).toMatch(/^own_device=1;.*HttpOnly/i);
    const before=today(),headers={'cf-connecting-ip':'203.0.113.99'};
    await send({p:'/games/taxi/'},{...headers,cookie:own.split(';')[0]!});expect(today()).toEqual(before);
    expect((await fetch(url+'dashboard/',{headers:{cookie:'own_device=1'},redirect:'manual'})).status).toBe(303); // yetki vermez
    expect((await fetch(url+'dashboard/',{headers:{cookie:login}})).headers.getSetCookie().join()).toMatch(/own_device=1/);
    expect((await api({action:'logout'},login)).headers.getSetCookie().join()).toMatch(/own_device=deleted/);
  });
  it('gün bitince satırlar ve anahtar silinir, toplam kalır',async()=>{
    const names=()=>readdirSync(dir).filter(f=>f.startsWith('visits-')),key=()=>readFileSync(join(dir,'visit-key.php'),'utf8'),old=key(),day=names()[0]!;
    call(`visit_add(['p' => '/games/taxi/'], ['HTTP_USER_AGENT' => 'x', 'SCRIPT_NAME' => '/home/visit.php', 'REMOTE_ADDR' => '203.0.113.7'], time() + 86400);`);
    expect(names()).toHaveLength(1);expect(names()[0]).not.toBe(day);expect(key()).not.toBe(old);
    const two=Object.values(call('echo json_encode(visit_range(2, time() + 86400));')) as any[];
    expect(two.map(d=>d.visitors)).toEqual([2,1]);expect(two[0].pages['/games/taxi/']).toEqual([1,90]);
    expect(readFileSync(join(dir,'visit-days.json'),'utf8')).not.toMatch(/[0-9a-f]{16}/);expect(existsSync(join(dir,day))).toBe(false);
  });
  it('sayfadaki kod küçüktür',()=>expect(readFileSync('home/visit.js').length).toBeLessThan(1200));
});
