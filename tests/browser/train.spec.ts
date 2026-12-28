import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Derlenmiş site gerçek PHP ile açılır; trenler gerçek sürükleme, dokunma ve klavye ile kurulur.
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
interface State{screen:string;busy:boolean;mode:string;at:number;total:number;tries:number;team:number;hint:boolean;score:{team:number;gold:boolean}[];low:boolean;go:boolean;text:string;ways:string[][];end:string;train:string[];siding:string[];good:number;riders:number;flying:boolean;missing:string[];bare:number;still:boolean;focus?:string;rows:number}
interface Box{word:string;x:number;y:number;r:number;b:number;on:boolean}
type Hook={train:{state:State;at(w:string,on?:boolean):{x:number;y:number}|null;boxes():Box[];van():{x:number;y:number;r:number};rider(i:number):{x:number;y:number}|null}}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{dir=mkdtempSync(join(tmpdir(),'train-'));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const state=(page:Page)=>page.evaluate(()=>(window as unknown as Hook).train.state)
const open=async(page:Page,more='')=>{await page.goto(root+'games/train/?world=1&test=1'+more);await expect(page.locator('#title')).toBeVisible({timeout:60000})}
const ready=async(page:Page,at:number,tries=0)=>{await expect.poll(async()=>{const s=await state(page);return s.screen==='play'&&s.at===at&&s.tries===tries&&!s.busy&&!s.flying&&s.still},{timeout:60000}).toBe(true);return state(page)}
const place=async(page:Page,word:string,on=false)=>{const p=await page.evaluate(([w,o])=>(window as unknown as Hook).train.at(w as string,o as boolean),[word,on]);expect(p,word).toBeTruthy();return p!}
/** Vagona dokunur, bağlanmasını bekler. */
async function tap(page:Page,word:string){const n=(await state(page)).train.length,p=await place(page,word);if(await page.evaluate(()=>navigator.maxTouchPoints>0))await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);await expect.poll(async()=>{const s=await state(page);return s.train.length===n+1&&!s.flying},{timeout:15000}).toBe(true)}
/** Vagonu trenin sonuna (bekçi vagonunun üstüne) sürükler. */
async function drag(page:Page,word:string){const n=(await state(page)).train.length,a=await place(page,word),b=await page.evaluate(()=>(window as unknown as Hook).train.van());await page.mouse.move(a.x,a.y);await page.mouse.down();for(let i=1;i<=8;i++)await page.mouse.move(a.x+(b.x+30-a.x)*i/8,a.y+(b.y-a.y)*i/8);await page.mouse.up();await expect.poll(async()=>{const s=await state(page);return s.train.length===n+1&&!s.flying},{timeout:15000}).toBe(true)}
async function build(page:Page,order:string[]){for(const w of order)await tap(page,w);await expect(page.locator('#go')).toBeVisible()}
const solve=async(page:Page)=>{const s=await state(page);await build(page,s.ways[0].slice(s.train.length));await page.click('#go',{force:true})}
/** Yanlış ama ilk vagonu doğru diziliş: son iki farklı vagon yer değiştirir. */
const wrongOrder=(s:State)=>{const l=[...s.ways[0]];for(let i=l.length-1;i>1;i--){[l[i-1],l[i]]=[l[i],l[i-1]];if(!s.ways.some(w=>w.join('|')===l.join('|')))return l;[l[i-1],l[i]]=[l[i],l[i-1]]}throw Error('no wrong order: '+s.text)}
/** Kutular ekranda, vagonlar ekranda, kartın altında ve birbirini örtmüyor. */
const fits=async(page:Page)=>expect(async()=>{const out=await page.evaluate(()=>{
 const out:string[]=[];for(const e of document.querySelectorAll<HTMLElement>('#menu,#logo,#levels button,#card,#top>*,#end,#end button,#go,.pic,#note,#line')){const b=e.getBoundingClientRect();if(!b.width)continue;if(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1||(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+2))out.push(e.id||e.textContent!)}
 const c=document.getElementById('card')!.getBoundingClientRect(),h=(window as unknown as Hook).train;for(const e of document.querySelectorAll('.pic,#note,#line')){const b=e.getBoundingClientRect();if(b.width&&c.width&&(b.right>c.right+1||b.bottom>c.bottom+1))out.push('outside the card: '+(e.id||e.className))}
 if(h.state.screen==='play'){const l=h.boxes();for(const b of l){if(b.x<-1||b.r>innerWidth+1||b.b>innerHeight+1)out.push('wagon '+b.word);if(b.y<c.bottom-(b.b-b.y)*.2&&b.x<c.right)out.push('under the card '+b.word)}for(const a of l)for(const b of l)if(a!==b&&Math.abs(a.y-b.y)<9&&a.x<b.x&&a.r>b.x+(b.r-b.x)*.3)out.push(a.word+' over '+b.word)}
 return out});expect(out).toEqual([])}).toPass({timeout:20000})

test('Sentence Train • laptop: a whole journey with the mouse, wrong order, hint, gold and silver, the last station',async({page})=>{
 test.setTimeout(300000);await page.setViewportSize({width:1366,height:768});const errors=watch(page);await open(page);await fits(page);await shot(page,'train-1-title');await page.click('#level-1');await page.click('#play')
 let s=await ready(page,0);expect(s.total).toBe(8);expect(s.siding.length).toBe(s.ways[0].length);expect(s.siding).not.toEqual(s.ways[0]);await expect(page.locator('#line')).toBeHidden();await fits(page);await shot(page,'train-2-play')
 // Yanlış diziliş: doğru başlangıç bağlı kalır, gerisi geri yuvarlanır. İkinciden sonra cümle yazılır, sıradaki vagon parlar.
 const bad=wrongOrder(s);await drag(page,bad[0]);await build(page,bad.slice(1));await fits(page);await page.click('#go',{force:true});await expect(page.locator('#note')).toHaveClass('bad');s=await ready(page,0,1);expect(s.train).toEqual(s.ways[0].slice(0,s.good));expect(s.train.length).toBeGreaterThan(0);expect(s.train.length).toBeLessThan(bad.length)
 // Trendeki vagona dokununca geri iner.
 const last=s.train[s.train.length-1],p=await place(page,last,true);await page.mouse.click(p.x,p.y);await expect.poll(async()=>(await state(page)).train.length).toBe(s.train.length-1);await ready(page,0,1)
 await build(page,bad.slice((await state(page)).train.length));await page.click('#go',{force:true});s=await ready(page,0,2);expect(s.hint).toBe(true);await expect(page.locator('#line')).toHaveText(s.text);await fits(page);await shot(page,'train-3-hint');await solve(page)
 for(let i=1;i<8;i++){s=await ready(page,i);expect(s.riders).toBe(i);expect(s.train).toEqual([]);await fits(page);await solve(page)}
 await expect(page.locator('#end')).toBeVisible({timeout:60000});expect((await state(page)).bare,'manzarasız boşluk').toBe(0);await expect(page.locator('#etitle')).toHaveText('We are here!');s=await state(page);expect(s.score.map(m=>m.gold)).toEqual([false,...Array(7).fill(true)]);expect(s.missing).toEqual([]);await fits(page);await page.waitForTimeout(900);await shot(page,'train-4-end')
 // Yolcuya dokununca onun cümlesi okunur.
 const r=await page.evaluate(()=>(window as unknown as Hook).train.rider(3));await page.mouse.click(r!.x,r!.y);await expect(page.locator('#line')).not.toBeEmpty()
 await page.click('#again');await ready(page,0);await page.click('#home');await expect(page.locator('#title')).toBeVisible();expect(errors).toEqual([])
})

test('Sentence Train • phone: two teams, stealing a turn, nobody knows, one wagon too many, listening only',async({browser})=>{
 test.setTimeout(300000);const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=watch(page);await open(page,'&jobs=3');await fits(page);await page.click('#level-3');await page.click('#two');await page.click('#mode');await shot(page,'train-5-phone');await page.click('#play')
 let s=await ready(page,0);expect(s.siding.length).toBe(s.ways[0].length+1);await expect(page.locator('#pics')).toBeHidden();await fits(page);await shot(page,'train-6-phone-play')
 await build(page,wrongOrder(s));await fits(page);await page.click('#go',{force:true});s=await ready(page,0,1);expect(s.team).toBe(1);await solve(page);s=await ready(page,1);expect(s.score).toEqual([{team:1,gold:false}]);expect(s.team).toBe(1)
 // Fazla vagon: cümle kurulmaz; iki takım da bilemezse tren cümleyi gösterip puansız gider.
 const odd=s.siding.find(w=>!s.ways[0].includes(w))!;for(let k=0;k<2;k++){const now=await state(page),l=[...s.ways[0]];l[l.length-1]=odd;await build(page,l.slice(now.train.length));await page.click('#go',{force:true});if(!k){await expect(page.locator('#note')).toContainText('does not belong');await ready(page,1,1)}}
 s=await ready(page,2);expect(s.score[1]).toEqual({team:-1,gold:false});await fits(page);await solve(page)
 await expect(page.locator('#end')).toBeVisible({timeout:60000});expect((await state(page)).bare,'manzarasız boşluk').toBe(0);await expect(page.locator('#etitle')).toHaveText(/wins!|draw/);await fits(page);await page.waitForTimeout(900);await shot(page,'train-7-phone-end')
 expect(Object.keys(JSON.parse(await page.evaluate(()=>localStorage.getItem('sentence-train-world')!))).sort()).toEqual(['best','found','level','listen','quality','sound','teams']);expect((await state(page)).missing).toEqual([]);expect(errors).toEqual([]);await page.close()
})

test('Sentence Train • smartboard: keyboard only, level 2, low graphics',async({page})=>{
 test.setTimeout(300000);await page.setViewportSize({width:1920,height:1080});const errors=watch(page);await open(page,'&jobs=2');await page.click('#level-2');await page.click('#quality');await page.click('#quality');await expect(page.locator('#quality')).toHaveText('Graphics: low');await expect.poll(async()=>(await state(page)).low).toBe(true);await fits(page);await page.focus('#play');await page.keyboard.press('Enter')
 for(let i=0;i<2;i++){
  const s=await ready(page,i);await page.evaluate(()=>(document.activeElement as HTMLElement)?.blur());await fits(page)
  for(const w of s.ways[0]){await page.keyboard.press('ArrowDown');for(let k=0;k<14&&(await state(page)).focus!==w;k++)await page.keyboard.press('ArrowRight');expect((await state(page)).focus).toBe(w);if(!i&&w===s.ways[0][2])await shot(page,'train-8-board');const n=(await state(page)).train.length;await page.keyboard.press('Enter');await expect.poll(async()=>{const q=await state(page);return q.train.length===n+1&&!q.flying},{timeout:15000}).toBe(true)}
  await expect(page.locator('#go')).toBeFocused();await page.keyboard.press('Enter')
 }
 await expect(page.locator('#end')).toBeVisible({timeout:60000});expect((await state(page)).bare,'manzarasız boşluk').toBe(0);expect((await state(page)).score.every(m=>m.gold)).toBe(true);await fits(page);await page.waitForTimeout(900);await shot(page,'train-9-board-end');expect(errors).toEqual([])
})

// 2026-12-28: uzun cümle okunurken kamera sağa kayıyor, geride kalan manzara ise silinmiş oluyordu.
test('Sentence Train • no empty landscape while a long sentence is read',async({page})=>{
 test.setTimeout(300000);await page.setViewportSize({width:1280,height:720});const errors=watch(page);await open(page,'&jobs=4');await page.click('#level-3');await page.click('#play')
 for(let i=0;i<4;i++){await ready(page,i);await solve(page)}
 await expect(page.locator('#end')).toBeVisible({timeout:60000});expect((await state(page)).bare).toBe(0);expect(errors).toEqual([])
})

// 2026-12-28: sonraki durağın manzarası tren durunca istenirse yavaş internette boş görünüyordu.
test('Sentence Train • no empty landscape when pictures arrive slowly',async({page})=>{
 test.setTimeout(300000);await page.setViewportSize({width:1280,height:720});const errors=watch(page)
 await page.route(/\/(autumn|city|farm|finale|forest|mountains|river|seaside)(-low)?[-.][^/]*webp/,async r=>{await new Promise(ok=>setTimeout(ok,2500));await r.continue()})
 await open(page,'&jobs=3');await page.click('#level-3');await page.click('#play')
 for(let i=0;i<3;i++){await ready(page,i);await solve(page)}
 await expect(page.locator('#end')).toBeVisible({timeout:60000});expect((await state(page)).bare).toBe(0);expect(errors).toEqual([])
})
