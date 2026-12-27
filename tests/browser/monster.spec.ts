import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {suits,type Part,type Want} from '../../games/monster/rules'
// Derlenmiş site gerçek PHP ile açılır; canavarlar gerçek dokunma, sürükleme ve klavye ile yapılır.
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
interface State{screen:string;busy:boolean;at:number;order?:{text:string};want?:Want[];none?:string;trays:Part[];parts?:Part[];verdict:{ok:boolean;wrong:number[];need:{want:Want;left:number}[]}|null;tries:number;team:number;hint:boolean;score:{team:number;gold:boolean}[];total:number;sel:string|null;low:boolean;room:string;party:number;missing:string[]}
type XY={x:number;y:number}
type Hook={monster:{state:State;tray(i:number):XY&{w:number;h:number};spot(i:number):XY;lever():XY;middle():XY;guest(i:number):XY}}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{dir=mkdtempSync(join(tmpdir(),'monster-'));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const state=(page:Page)=>page.evaluate(()=>(window as unknown as Hook).monster.state)
const open=async(page:Page,more='')=>{await page.goto(root+'games/monster/?world=1&test=1'+more);await expect(page.locator('#title')).toBeVisible({timeout:60000})}
const ready=async(page:Page,at:number,tries=0)=>{await expect.poll(async()=>{const s=await state(page);return s.screen==='play'&&s.at===at&&s.tries===tries&&!s.busy},{timeout:60000}).toBe(true);return state(page)}
const at=(page:Page,what:'tray'|'spot',i:number)=>page.evaluate(([w,i])=>(window as unknown as Hook).monster[w as 'tray'](i as number),[what,i] as const)
const point=(page:Page,what:'lever'|'middle')=>page.evaluate(w=>(window as unknown as Hook).monster[w](),what)
type Tap=(p:XY)=>Promise<void>
const mouse=(page:Page):Tap=>async p=>{await page.mouse.click(p.x,p.y)},finger=(page:Page):Tap=>async p=>{await page.touchscreen.tap(p.x,p.y)}
const count=async(page:Page,n:number)=>expect.poll(async()=>(await state(page)).parts!.length,{timeout:8000}).toBe(n)
/** Tepsilerden ve canavardan dokunarak doğru canavarı yapar. */
async function build(page:Page,tap:Tap){
 for(let n=0;n<24;n++){const s=await state(page),v=s.verdict!;if(v.ok)return
  if(v.wrong.length){const i=v.wrong[v.wrong.length-1];await expect.poll(async()=>{const p=await at(page,'spot',i);return Number.isFinite(p.x)}).toBe(true);await page.waitForTimeout(260);await tap(await at(page,'spot',i));await expect.poll(async()=>(await state(page)).parts!.length,{timeout:8000}).toBeLessThan(s.parts!.length);continue}
  const i=s.trays.findIndex(p=>suits(p,v.need[0].want)),before=JSON.stringify([s.parts,s.verdict]);expect(i,s.order!.text).toBeGreaterThanOrEqual(0);await tap(await at(page,'tray',i));await expect.poll(async()=>{const q=await state(page);return JSON.stringify([q.parts,q.verdict])!==before},{timeout:8000}).toBe(true)}
 throw Error('could not build '+(await state(page)).order!.text)
}
/** Cümlede olmayan bir parça takar: canavar yanlış olur. */
async function spoil(page:Page,tap:Tap,skip=0){const s=await state(page),extra=s.trays.map((p,i)=>({p,i})).filter(x=>!s.want!.some(w=>suits(x.p,w)))[skip];const before=JSON.stringify(s.parts);await tap(await at(page,'tray',extra.i));await expect.poll(async()=>JSON.stringify((await state(page)).parts)!==before||(await state(page)).verdict!.ok===false,{timeout:8000}).toBe(true);await page.waitForTimeout(150)}
const fits=async(page:Page)=>expect(async()=>{const out=await page.evaluate(()=>{const out:string[]=[];for(const e of document.querySelectorAll<HTMLElement>('#menu,#logo,#levels button,#card,#top>*,#end,#end button')){const b=e.getBoundingClientRect();if(!b.width)continue;if(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1||(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+2))out.push(e.id||e.textContent!)}return out});expect(out).toEqual([])}).toPass({timeout:15000})
/** Tepsiler ekranda, birbirinin, kartın ve düğmelerin üstüne binmeden durur. */
const trays=async(page:Page)=>expect(async()=>{const out=await page.evaluate(()=>{const k=(window as unknown as Hook).monster,n=k.state.trays.length,l=[...Array(n).keys()].map(i=>{const q=k.tray(i);return{n:'tray'+i,x0:q.x-q.w/2,x1:q.x+q.w/2,y0:q.y-q.h/2,y1:q.y+q.h/2}});for(const id of ['card','home','sound',document.getElementById('teams')!.hidden?'prizes':'teams']){const b=document.getElementById(id)!.getBoundingClientRect();l.push({n:id,x0:b.left,x1:b.right,y0:b.top,y1:b.bottom})}const bad:string[]=[];l.forEach((a,i)=>{if(a.x0<-1||a.y0<-1||a.x1>innerWidth+1||a.y1>innerHeight+1)bad.push(a.n+' off screen');for(const b of l.slice(0,i))if(a.x0<b.x1-1&&b.x0<a.x1-1&&a.y0<b.y1-1&&b.y0<a.y1-1)bad.push(a.n+' on '+b.n)});return bad});expect(out).toEqual([])}).toPass({timeout:20000})

test('Monster Lab • wide: eight monsters with the mouse, gold and silver, hint, the party',async({page})=>{
 test.setTimeout(420000);await page.setViewportSize({width:1366,height:768});const errors=watch(page),tap=mouse(page);await open(page);await fits(page);await shot(page,'monster-1-title');await page.click('#level-1');await page.click('#play')
 let s=await ready(page,0);expect(s.total).toBe(8);await fits(page);await trays(page);await expect(page.locator('#line')).toHaveText(s.order!.text)
 // Kol boş canavarla çekilirse ceza yoktur.
 await tap(await point(page,'lever'));await expect(page.locator('#note')).toHaveText('Tap some parts first!');s=await ready(page,0);expect(s.tries).toBe(0)
 // Takılan parça dokununca çıkar.
 const n=s.parts!.length;await tap(await at(page,'tray',0));await expect.poll(async()=>(await state(page)).verdict&&(await state(page)).parts!.length+((await state(page)).trays[0].kind==='body'?1:0)).toBe(n+1);await page.waitForTimeout(400)
 if((await state(page)).trays[0].kind!=='body'){await tap(await at(page,'spot',n));await count(page,n)}
 // İki yanlış: ilkinde yalnız cümle yinelenir, ikincide ışık yanar; sonra gümüş.
 await spoil(page,tap);await tap(await point(page,'lever'));s=await ready(page,0,1);expect(s.hint).toBe(false)
 await tap(await point(page,'lever'));await expect(page.locator('#note')).toHaveText('Change something first!');s=await ready(page,0,1)
 await spoil(page,tap,1);await tap(await point(page,'lever'));s=await ready(page,0,2);expect(s.hint).toBe(true);await expect(page.locator('#line')).toHaveText(s.order!.text);await page.waitForTimeout(300);await shot(page,'monster-2-hint')
 await build(page,tap);await tap(await point(page,'lever'));await expect(page.locator('#line em').first()).toBeVisible({timeout:20000})
 for(let i=1;i<8;i++){await ready(page,i);await build(page,tap);if(i===1){await page.waitForTimeout(300);await shot(page,'monster-3-built')}await tap(await point(page,'lever'))}
 await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect.poll(async()=>(await state(page)).busy,{timeout:20000}).toBe(false);await expect(page.locator('#etitle')).toHaveText('Monster party!');s=await state(page);expect(s.score.map(m=>m.gold)).toEqual([false,...Array(7).fill(true)]);expect(s.party).toBe(8);expect(s.missing).toEqual([]);await fits(page)
 // Şenlikte her canavara dokununca kendi cümlesi okunur.
 for(let i=0;i<8;i++){await tap(await page.evaluate(i=>(window as unknown as Hook).monster.guest(i),i));await expect(page.locator('#told')).toHaveText(/^It's got /)}
 await fits(page);await shot(page,'monster-4-end');await page.click('#again');await ready(page,0);await page.click('#home');await expect(page.locator('#title')).toBeVisible();expect(errors).toEqual([])
})

test('Monster Lab • phone: two teams, stealing a turn, nobody knows, listening only, dragging',async({browser})=>{
 test.setTimeout(420000);const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=watch(page),tap=finger(page);await open(page,'&jobs=4');await fits(page);await page.click('#level-3');await page.click('#two');await page.click('#mode');await shot(page,'monster-5-phone');await page.click('#play')
 let s=await ready(page,0);expect(s.total).toBe(4);await fits(page);await trays(page);await expect(page.locator('#line')).toHaveText('Listen!');await shot(page,'monster-6-phone-play')
 await spoil(page,tap);await tap(await point(page,'lever'));s=await ready(page,0,1);expect(s.team).toBe(1);await build(page,tap);await tap(await point(page,'lever'));s=await ready(page,1);expect(s.score).toEqual([{team:1,gold:false}])
 // Sürükleme: parça canavarın üstüne bırakılınca takılır, dışarı bırakılınca takılmaz.
 const from=await at(page,'tray',0),to=await point(page,'middle'),n=s.parts!.length,drag=async(a:XY,b:XY)=>{await page.mouse.move(a.x,a.y);await page.mouse.down();for(let i=1;i<=8;i++)await page.mouse.move(a.x+(b.x-a.x)*i/8,a.y+(b.y-a.y)*i/8);await page.waitForTimeout(500);await page.mouse.up()}
 await drag(from,{x:from.x,y:from.y-40});await page.waitForTimeout(1200);await count(page,n);await drag(from,to);await count(page,n+1);await page.waitForTimeout(400);await drag(await at(page,'spot',n),{x:to.x,y:830});await count(page,n)
 await build(page,tap);await tap(await point(page,'lever'));await ready(page,2)
 // İki takım da bilemezse makine kendi düzeltir, puan yoktur.
 await spoil(page,tap);await tap(await point(page,'lever'));await ready(page,2,1);await spoil(page,tap,1);await tap(await point(page,'lever'));s=await ready(page,3);expect(s.score[2]).toEqual({team:-1,gold:false})
 await build(page,tap);await tap(await point(page,'lever'));await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect(page.locator('#etitle')).toHaveText(/wins!|draw/);await expect.poll(async()=>(await state(page)).busy,{timeout:20000}).toBe(false);await fits(page);s=await state(page);expect(s.party).toBe(4);expect(s.missing).toEqual([]);await shot(page,'monster-7-phone-end')
 expect(Object.keys(JSON.parse(await page.evaluate(()=>localStorage.getItem('monster-lab-world')!))).sort()).toEqual(['found','level','listen','quality','sound','teams']);expect(errors).toEqual([]);await page.close()
})

test('Monster Lab • smartboard: keyboard only, level 2, low graphics',async({page})=>{
 test.setTimeout(420000);await page.setViewportSize({width:1920,height:1080});const errors=watch(page);await open(page,'&jobs=2');await page.click('#level-2');await page.click('#quality');await page.click('#quality');await expect(page.locator('#quality')).toHaveText('Graphics: low');await expect.poll(async()=>(await state(page)).low).toBe(true);await fits(page);await page.focus('#play');await page.keyboard.press('Enter')
 const go=async(to:string)=>{for(let i=0;i<8;i++){if((await state(page)).sel===to)return;await page.keyboard.press('ArrowRight')}throw Error('no '+to)}
 for(let i=0;i<2;i++){
  let s=await ready(page,i);await trays(page);await page.evaluate(()=>(document.activeElement as HTMLElement)?.blur())
  // Fazladan takılan parça geri tuşuyla çıkar.
  const n=s.parts!.length;await page.keyboard.press('1');await count(page,n+1);await page.keyboard.press('Backspace');await count(page,n)
  for(let k=0;k<12&&!(s=await state(page)).verdict!.ok;k++){await go('tray:'+s.trays.findIndex(p=>suits(p,s.verdict!.need[0].want)));await page.keyboard.press('Enter')}
  if(!i){await page.keyboard.press('ArrowUp');expect((await state(page)).sel).toMatch(/^part:/);await shot(page,'monster-8-board')}await go('lever');await page.keyboard.press('Enter')
 }
 await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect.poll(async()=>(await state(page)).busy,{timeout:20000}).toBe(false);expect((await state(page)).score.every(m=>m.gold)).toBe(true);await fits(page);await shot(page,'monster-9-board-end');expect(errors).toEqual([])
})

test('Monster Lab • phone: an arm that lies over the lever can be taken off, and the lever still works',async({browser})=>{
 test.setTimeout(180000);const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=watch(page),tap=finger(page);await open(page,'&jobs=1');await page.click('#level-3');let seen=false
 for(let round=0;round<12&&!seen;round++){await page.click('#play');const s=await ready(page,0),i=s.trays.findIndex(t=>t.kind==='arm')
  if(i>=0){const n=s.parts!.length;await tap(await at(page,'tray',i));await count(page,n+1);await page.waitForTimeout(500);const a=await at(page,'spot',n),l=await point(page,'lever');if(Math.hypot(a.x-l.x,a.y-l.y)<40){seen=true;await tap(a);await count(page,n);expect((await state(page)).tries).toBe(0);await tap(await at(page,'tray',i));await count(page,n+1);await page.waitForTimeout(400);await tap(l);await expect.poll(async()=>{const q=await state(page);return q.busy||q.tries>0||q.score.length>0},{timeout:8000}).toBe(true)}}
  if(!seen){await page.click('#home');await expect(page.locator('#title')).toBeVisible()}}
 expect(seen).toBe(true);expect(errors).toEqual([]);await page.close()
})
