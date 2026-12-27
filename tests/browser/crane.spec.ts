import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Derlenmiş site gerçek PHP ile açılır; turlar gerçek dokunma, sürükleme ve klavye ile oynanır.
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
interface State{screen:string;busy:boolean;phase:string;at:number;total:number;text:string;tries:number;miss:number;team:number;hint:boolean;score:{team:number;gold:boolean}[];right:number;wrong:number[];loaded:number[];aim:number;missing:string[];low:boolean;name:string;ready:boolean}
type Hook={crane:{state:State;spots():{x:number;y:number}[]}}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{dir=mkdtempSync(join(tmpdir(),'crane-'));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const state=(page:Page)=>page.evaluate(()=>(window as unknown as Hook).crane.state)
const open=async(page:Page,more='')=>{await page.goto(root+'games/crane/?world=1&test=1'+more);await expect(page.locator('#title')).toBeVisible({timeout:90000})}
const ready=async(page:Page,at:number,phase:string,miss=0)=>{await expect.poll(async()=>{const s=await state(page);return s.screen==='play'&&!s.busy&&s.ready&&s.at===at&&s.phase===phase&&s.miss===miss},{timeout:60000}).toBe(true);return state(page)}
const spot=async(page:Page,i:number)=>(await page.evaluate(()=>(window as unknown as Hook).crane.spots()))[i]
/** Eşyaya ya da araca dokunur, vinç gelince büyük düğmeye basar. */
async function take(page:Page,i:number,touch=false){const p=await spot(page,i),there=(await state(page)).aim===i;if(touch)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);if(there)return;/* kanca zaten onun üstündeyse dokunuş indirir */await expect.poll(async()=>(await state(page)).aim,{timeout:10000}).toBe(i);if(touch)await page.tap('#act');else await page.click('#act')}
async function load(page:Page,at:number,touch=false){let s=await ready(page,at,'pick');await take(page,s.right,touch);s=await ready(page,at,'put');await take(page,s.right,touch)}
const fits=async(page:Page)=>expect(async()=>{const out=await page.evaluate(()=>{const out:string[]=[],box=(q:string)=>[...document.querySelectorAll<HTMLElement>(q)].map(e=>({e,b:e.getBoundingClientRect()})).filter(x=>x.b.width);for(const {e,b} of box('#menu,#levels button,#card,#act,#top>*,#end,#end button'))if(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1||(e.tagName==='BUTTON'&&e.id!=='act'&&e.scrollWidth>e.clientWidth+2))out.push(e.id||e.textContent!);const l=box('#top>*,#card,#act');for(let i=0;i<l.length;i++)for(let j=0;j<i;j++){const a=l[i].b,b=l[j].b;if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1)out.push(l[i].e.id+' × '+l[j].e.id)}return out});expect(out).toEqual([])}).toPass({timeout:15000})
/** Eşyalar kartın ve düğmenin altında kalmaz. */
const clear=async(page:Page)=>{const hidden=await page.evaluate(()=>(window as unknown as Hook).crane.spots().filter(p=>!(document.elementFromPoint(p.x,p.y)?.id==='stage')).length);expect(hidden).toBe(0)}

test('Crane Master • wide: a whole round with the mouse, gold and silver, hint, the evening parade',async({page})=>{
 test.setTimeout(400000);await page.setViewportSize({width:1366,height:768});const errors=watch(page);await open(page);await fits(page);await shot(page,'crane-1-title');await page.click('#level-1');await page.click('#play')
 let s=await ready(page,0,'pick');expect(s.total).toBe(8);await expect(page.locator('#line')).toHaveText(s.text);expect(s.text).toMatch(/^Pick up the \w+ \w+\.$/);await fits(page);await clear(page);await shot(page,'crane-2-play')
 // İki yanlış: eşya yerine döner; sonra doğru eşya parlar ve gümüş madalya gelir.
 await take(page,s.wrong[0]);s=await ready(page,0,'pick',1);expect(s.hint).toBe(false);await take(page,s.wrong[1]);s=await ready(page,0,'pick',2);expect(s.hint).toBe(true);await shot(page,'crane-3-hint');await take(page,s.right)
 s=await ready(page,0,'put');expect(s.text).toMatch(/^Put it on the \w+ (truck|train|ship)\.$/);await clear(page);await expect(page.locator('#line')).toHaveText(s.text);await take(page,s.wrong[0]);s=await ready(page,0,'put',1);expect(s.loaded.reduce((a,b)=>a+b)).toBe(0);await take(page,s.right)
 // Sürükleme: vinç parmağı izler, bırakınca en yakın eşyanın üstüne oturur.
 s=await ready(page,1,'pick');expect(s.score).toEqual([{team:0,gold:false}]);const a=await spot(page,s.wrong[0]),b=await spot(page,s.right);await page.mouse.move(a.x,a.y);await page.mouse.down();for(let i=1;i<=8;i++)await page.mouse.move(a.x+(b.x-a.x)*i/8,a.y+(b.y-a.y)*i/8);await page.mouse.up();expect((await state(page)).aim).toBe(s.right);await page.click('#act');s=await ready(page,1,'put');await take(page,s.right)
 for(let i=2;i<8;i++)await load(page,i)
 await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect(page.locator('#etitle')).toHaveText('Good job, crane driver!');s=await state(page);expect(s.score.map(m=>m.gold)).toEqual([false,...Array(7).fill(true)]);expect(s.loaded.reduce((a,b)=>a+b)).toBe(8);expect(s.missing).toEqual([]);await fits(page);await page.waitForTimeout(2500);await shot(page,'crane-4-end')
 await page.click('#again');await ready(page,0,'pick');await page.click('#home');await expect(page.locator('#title')).toBeVisible();expect(errors).toEqual([])
})

test('Crane Master • phone: two teams, a stolen turn, listening only, touch',async({browser})=>{
 test.setTimeout(400000);const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=watch(page);await open(page,'&jobs=4');await fits(page);await page.tap('#level-3');await page.tap('#two');await page.tap('#mode');await shot(page,'crane-5-phone');await page.tap('#play')
 let s=await ready(page,0,'pick');expect(s.name).toBe('tall');await fits(page);await clear(page);await expect(page.locator('#line')).toHaveText('Listen!');await shot(page,'crane-6-phone-play')
 await take(page,s.wrong[0],true);s=await ready(page,0,'pick',1);expect(s.team).toBe(1);await expect(page.locator('#line')).toHaveText('Listen!');await take(page,s.wrong[0],true);s=await ready(page,0,'pick',2);expect(s.team).toBe(0);await expect(page.locator('#line')).toHaveText(s.text);await take(page,s.right,true);s=await ready(page,0,'put');await take(page,s.right,true)
 // Aynı eşyaya ikinci dokunuş da kancayı indirir.
 s=await ready(page,1,'pick');expect(s.score).toEqual([{team:0,gold:false}]);expect(s.team).toBe(1);expect(s.text).toMatch(/^Put the .+ on the (truck|train|ship)\.$/);const p=await spot(page,s.right);await page.touchscreen.tap(p.x,p.y);await page.waitForTimeout(2500);await page.touchscreen.tap(p.x,p.y);s=await ready(page,1,'put');await clear(page);await take(page,s.right,true)
 await load(page,2,true);await load(page,3,true)
 await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect(page.locator('#etitle')).toHaveText('Blue team wins!');s=await state(page);expect(s.missing).toEqual([]);await fits(page);await page.waitForTimeout(2500);await shot(page,'crane-7-phone-end')
 expect(Object.keys(JSON.parse(await page.evaluate(()=>localStorage.getItem('crane-master-world')!))).sort()).toEqual(['best','found','level','listen','quality','sound','teams']);expect(errors).toEqual([]);await page.close()
})

test('Crane Master • smartboard: keyboard only, level 2, low graphics',async({page})=>{
 test.setTimeout(400000);await page.setViewportSize({width:1920,height:1080});const errors=watch(page);await open(page,'&jobs=2');await page.click('#level-2');await page.click('#quality');await page.click('#quality');await expect(page.locator('#quality')).toHaveText('Graphics: low');await expect.poll(async()=>(await state(page)).low).toBe(true);await fits(page);await page.focus('#play');await page.keyboard.press('Enter')
 const walk=async()=>{const s=await state(page);await page.keyboard.press('ArrowLeft');for(let i=0;i<14&&(await state(page)).aim!==s.right;i++)await page.keyboard.press(i<6?'ArrowRight':['ArrowUp','ArrowRight','ArrowDown','ArrowRight','ArrowLeft'][i%5]);expect((await state(page)).aim).toBe(s.right);await page.keyboard.press('Enter')}
 for(let i=0;i<2;i++){let s=await ready(page,i,'pick');expect(s.text).toMatch(/^Pick up the (big|small) \w+ \w+\.$/);await page.evaluate(()=>(document.activeElement as HTMLElement)?.blur());if(!i){await fits(page);await clear(page)}await walk();s=await ready(page,i,'put');if(!i)await shot(page,'crane-8-board');await walk()}
 await expect(page.locator('#end')).toBeVisible({timeout:60000});expect((await state(page)).score.every(m=>m.gold)).toBe(true);await fits(page);await shot(page,'crane-9-board-end');expect(errors).toEqual([])
})

test('Crane Master • every screen size: nothing overlaps, no toy is under a panel',async({browser})=>{
 test.setTimeout(400000);for(const [w,h] of [[360,640],[844,390],[1024,768],[768,1024],[3840,2160]]){const page=await browser.newPage({viewport:{width:w,height:h}}),errors=watch(page);await open(page,'&jobs=1');await fits(page);await shot(page,`crane-t-${w}`);await page.click('#level-3');await page.click('#play');const s=await ready(page,0,'pick');await fits(page);await clear(page);await shot(page,`crane-p-${w}`);await take(page,s.right);await ready(page,0,'put');await clear(page);expect(errors).toEqual([]);await page.close()}
})
