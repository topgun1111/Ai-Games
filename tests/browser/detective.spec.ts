import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Derlenmiş site gerçek PHP ile açılır; bütün olaylar gerçek fare, dokunma ve klavye ile çözülür.
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
interface State{screen:string;busy:boolean;at:number;total:number;step:number;clue:string;clues:string[];guests:number;here:number[];out:number[];right:number[];who:number;closed:boolean;tries:number;wrong:number;team:number;hint:boolean;score:{team:number;gold:boolean}[];aim:boolean;focus:number|null;peek:number|null;low:boolean;said:string;party:number[];missing:string[]}
type Hook={detective:{state:State;at(i:number):{x:number;y:number}}}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{dir=mkdtempSync(join(tmpdir(),'detective-'));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const state=(page:Page)=>page.evaluate(()=>(window as unknown as Hook).detective.state)
const at=(page:Page,i:number)=>page.evaluate(n=>(window as unknown as Hook).detective.at(n),i)
const open=async(page:Page,more='')=>{await page.goto(root+'games/detective/?world=1&test=1'+more);await expect(page.locator('#title')).toBeVisible({timeout:60000});await expect(page.locator('#loading')).toBeHidden()}
/** Olay `n`, ipucu `step`, `tries` yanlıştan sonra oyuncunun sırası */
const ready=async(page:Page,n:number,step:number,tries=0)=>{await expect.poll(async()=>{const s=await state(page);return s.screen==='play'&&s.at===n&&s.step===step&&s.tries===tries&&!s.busy&&!s.closed},{timeout:60000}).toBe(true);return state(page)}
const click=async(page:Page,i:number)=>{const p=await at(page,i);await page.mouse.click(p.x,p.y)}
const fits=async(page:Page)=>expect(async()=>{const out=await page.evaluate(()=>{const out:string[]=[];for(const e of document.querySelectorAll<HTMLElement>('#menu,#logo,#levels button,#card,#top>*,#end,#end button,#next')){const b=e.getBoundingClientRect();if(!b.width)continue;if(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1||(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+2))out.push(e.id||e.textContent!)}return out});expect(out).toEqual([])}).toPass({timeout:15000})
/** Bir olayı hatasız çözer: uymayanlar gider, kalan gösterilir. */
async function solve(page:Page,n:number,from=0){
 for(let step=from;;step++){let s=await ready(page,n,step,step===from?(await state(page)).tries:0);const last=step===s.clues.length-1
  for(const i of s.out)await click(page,i)
  await expect.poll(async()=>(await state(page)).out.length).toBe(0)
  if(!last){await page.click('#next');continue}
  s=await state(page);expect(s.here).toEqual([s.who]);expect(s.aim).toBe(true);await expect(page.locator('#next')).toBeHidden();await click(page,s.who);await expect.poll(async()=>{const q=await state(page);return q.at>n||q.closed||q.screen==='end'},{timeout:20000}).toBe(true);return}
}

test('Little Detective • laptop: a whole round with the mouse, every kind of mistake, the party',async({page})=>{
 test.setTimeout(300000);await page.setViewportSize({width:1366,height:768});const errors=watch(page);await open(page);await fits(page);await shot(page,'detective-1-title');await page.click('#level-1');await page.click('#play')
 let s=await ready(page,0,0);expect(s.total).toBe(5);expect(s.guests).toBe(6);await fits(page);await expect(page.locator('#line')).toHaveText(s.clue);await shot(page,'detective-2-play')
 // Basılı tutunca büyüteç yüzü gösterir; kimse gönderilmez.
 const p=await at(page,s.right[0]);await page.mouse.move(p.x,p.y);await page.mouse.down();await expect.poll(async()=>(await state(page)).peek).toBe(s.right[0]);await page.waitForTimeout(500);await shot(page,'detective-3-look');await page.mouse.up();s=await state(page);expect(s.here.length).toBe(6);expect(s.wrong).toBe(0)
 // Uyan misafir kalır (1. yanlış); unutulan misafir varken sıradaki ipucu gelmez (2. yanlış): ışık yanar.
 await click(page,s.right[0]);await expect(page.locator('#note')).toHaveText('No! This guest matches the clue.');s=await ready(page,0,0,1);expect(s.here.length).toBe(6);expect(s.hint).toBe(false)
 await page.click('#next');await expect(page.locator('#note')).toHaveText(/^Look again!/);s=await ready(page,0,0,2);expect(s.hint).toBe(true);await expect(page.locator('#note')).toHaveText('Look at the lights! These guests match.');await shot(page,'detective-4-hint')
 // Son ipucuna kadar doğru; sonra yanlış kişi gösterilir.
 for(let i=0;i<s.clues.length-1;i++){s=await ready(page,0,i,i?0:2);for(const g of s.out)await click(page,g);await page.click('#next')}
 s=await ready(page,0,s.clues.length-1);await page.click('#next');await expect.poll(async()=>(await state(page)).aim).toBe(true);await click(page,s.out[0]);await expect(page.locator('#line')).toHaveText("It wasn't me!",{timeout:20000});s=await ready(page,0,s.clues.length-1,1);await solve(page,0,s.clues.length-1)
 for(let i=1;i<5;i++)await solve(page,i)
 await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect(page.locator('#etitle')).toHaveText('You are a great detective!');s=await state(page);expect(s.score.map(m=>m.gold)).toEqual([false,true,true,true,true]);await fits(page);await page.waitForTimeout(600);await shot(page,'detective-5-end')
 // Partide her misafir kendisi için doğru bir cümle söyler.
 expect(s.party.length).toBeGreaterThan(5);await click(page,s.party[2]);await expect(page.locator('#line')).toHaveText(/^(He|She)'s (got|wearing) /);await fits(page);await shot(page,'detective-6-party')
 expect(s.missing).toEqual([]);await page.click('#again');await ready(page,0,0);await page.click('#home');await expect(page.locator('#title')).toBeVisible();expect(errors).toEqual([])
})

test('Little Detective • phone: two teams, a mistake passes the turn, listening only, touch',async({browser})=>{
 test.setTimeout(300000);const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=watch(page);await open(page,'&cases=2');await fits(page);await page.click('#level-2');await page.click('#two');await page.click('#mode');await shot(page,'detective-7-phone');await page.tap('#play')
 const tap=async(i:number)=>{const p=await at(page,i);await page.touchscreen.tap(p.x,p.y)}
 let s=await ready(page,0,0);await fits(page);await expect(page.locator('#line')).toHaveText('Listen!');await shot(page,'detective-8-phone-play')
 await tap(s.right[0]);s=await ready(page,0,0,1);expect(s.team).toBe(1);await expect(page.locator('#line')).toHaveText('Listen!');await tap(s.right[0]);s=await ready(page,0,0,2);expect(s.team).toBe(0);await expect(page.locator('#line')).toHaveText(s.clue);await tap(s.right[0]);s=await ready(page,0,0,3);expect(s.team).toBe(1)
 for(let n=0;n<2;n++)for(let i=0;;i++){s=await ready(page,n,i,n||i?0:3);for(const g of s.out)await tap(g);await expect.poll(async()=>(await state(page)).out.length).toBe(0);if(i<s.clues.length-1){await page.tap('#next');if(!n&&!i){s=await ready(page,0,1);expect(s.score).toEqual([{team:1,gold:false}]);expect(s.team).toBe(1)}continue}await tap(s.who);await expect.poll(async()=>{const q=await state(page);return q.at>n||q.closed||q.screen==='end'},{timeout:20000}).toBe(true);break}
 await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect(page.locator('#etitle')).toHaveText(/wins!|draw/);await fits(page);await page.waitForTimeout(600);await shot(page,'detective-9-phone-end');s=await state(page);expect(s.missing).toEqual([])
 expect(Object.keys(JSON.parse(await page.evaluate(()=>localStorage.getItem('little-detective-world')!))).sort()).toEqual(['best','found','level','listen','quality','sound','teams']);expect(errors).toEqual([]);await page.close()
})

test('Little Detective • smartboard: keyboard only, level 3, low graphics',async({page})=>{
 test.setTimeout(300000);await page.setViewportSize({width:1920,height:1080});const errors=watch(page);await open(page,'&cases=1');await page.click('#level-3');await page.click('#quality');await page.click('#quality');await expect(page.locator('#quality')).toHaveText('Graphics: low');await expect.poll(async()=>(await state(page)).low).toBe(true);await fits(page);await page.focus('#play');await page.keyboard.press('Enter')
 /** Ok tuşlarıyla istenen misafire gider: her basışta ona en çok yaklaşan yön denenir. */
 const go=async(i:number)=>{const seen=new Map<number,number>();for(let k=0;k<40;k++){const f=(await state(page)).focus;if(f===i)return;const b=await at(page,i),a=f===null?b:await at(page,f),dx=b.x-a.x,dy=b.y-a.y,ways=Math.abs(dx)>Math.abs(dy)?[dx>0?'Right':'Left',dy>0?'Down':'Up']:[dy>0?'Down':'Up',dx>0?'Right':'Left'],n=f===null?0:seen.get(f)??0;if(f!==null)seen.set(f,n+1);await page.keyboard.press('Arrow'+[...ways,'Left','Right','Up','Down'][n%6])}throw Error('no way to '+i)}
 let s:State
 for(let i=0;;i++){s=await ready(page,0,i);if(!i){expect(s.guests).toBe(7);await fits(page);await go(s.out[0]);await page.keyboard.press('l');expect((await state(page)).peek).toBe(s.out[0]);await page.waitForTimeout(400);await shot(page,'detective-10-board');await page.keyboard.press('l')}
  for(const g of s.out){await go(g);await page.keyboard.press('Enter')}
  if(i<s.clues.length-1){await page.keyboard.press('n');continue}
  await go(s.who);await page.keyboard.press('Enter');break}
 await expect(page.locator('#end')).toBeVisible({timeout:60000});s=await state(page);expect(s.score).toEqual([{team:0,gold:true}]);expect(s.missing).toEqual([]);await fits(page);await shot(page,'detective-11-board-end');expect(errors).toEqual([])
})
