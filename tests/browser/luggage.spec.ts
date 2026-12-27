import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Derlenmiş site gerçek PHP ile açılır; bütün turlar gerçek dokunma, sürükleme ve klavye ile oynanır.
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
interface Bag{thing:string;colour:string;size:string}
interface State{screen:string;busy:boolean;at:number;task?:{text:string;want:Record<string,unknown>};tries:number;team:number;hint:boolean;score:{team:number;gold:boolean}[];focus:number;held:string|null;low:boolean;total:number;missing:string[];belt:{id:number;good:boolean;bag:Bag;seen:boolean;u:number}[]}
type P={x:number;y:number}
type Hook={luggage:{state:State;at(id:number):P;cart():P;person():P}}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{dir=mkdtempSync(join(tmpdir(),'luggage-'));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const state=(page:Page)=>page.evaluate(()=>(window as unknown as Hook).luggage.state)
const open=async(page:Page,more='')=>{await page.goto(root+'games/luggage/?world=1&test=1'+more);await expect(page.locator('#title')).toBeVisible({timeout:60000})}
const ready=async(page:Page,at:number,tries=0)=>{await expect.poll(async()=>{const s=await state(page);return s.screen==='play'&&s.at===at&&s.tries===tries&&!s.busy&&!s.held},{timeout:60000}).toBe(true);return state(page)}
/** Görünen doğru ya da yanlış bir eşya; bant dönerken yeri her seferinde yeniden sorulur. */
const find=async(page:Page,good:boolean)=>{let id=-1;await expect.poll(async()=>{const L=(await state(page)).belt,m=Math.max(...L.map(b=>b.u)),r=L.find(b=>b.good===good&&b.seen&&b.u>3&&b.u<Math.max(m-1,12));id=r?.id??-1;return id},{timeout:60000}).toBeGreaterThan(-1);return id}
const at=(page:Page,id:number)=>page.evaluate(i=>(window as unknown as Hook).luggage.at(i),id)
const taken=async(page:Page,was:State)=>{const s=await state(page);return s.busy||s.tries>was.tries||s.score.length>was.score.length}
/** Banttaki eşyaya dokunur; eşya arabaya uçar. */
async function tap(page:Page,good:boolean,touch=false){const was=await state(page);await expect(async()=>{const p=await at(page,await find(page,good));await (touch?page.touchscreen.tap(p.x,p.y):page.mouse.click(p.x,p.y));expect(await taken(page,was)).toBe(true)}).toPass({timeout:60000})}
/** Eşyayı banttan yolcunun arabasına sürükler. */
async function drag(page:Page,good:boolean){const was=await state(page);await expect(async()=>{const p=await at(page,await find(page,good)),c=await page.evaluate(()=>(window as unknown as Hook).luggage.cart());await page.mouse.move(p.x,p.y);await page.mouse.down();for(let i=1;i<=5;i++)await page.mouse.move(p.x+(c.x-p.x)*i/5,p.y+(c.y-p.y)*i/5);await page.mouse.up();expect(await taken(page,was)).toBe(true)}).toPass({timeout:60000})}
const fits=async(page:Page)=>expect(async()=>{const out=await page.evaluate(()=>{const out:string[]=[],box=(e:Element)=>e.getBoundingClientRect();for(const e of document.querySelectorAll<HTMLElement>('#menu,#logo,#levels button,#card,#top>*,#end,#end button')){const b=box(e);if(!b.width)continue;if(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1||(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+2))out.push(e.id||e.textContent!)}
 const l=['#card','#home','#sound','#prizes','#teams'].map(q=>document.querySelector(q)!).filter(e=>box(e).width);l.forEach((x,i)=>l.slice(i+1).forEach(y=>{const a=box(x),b=box(y);if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)out.push(x.id+' over '+y.id)}));return out});expect(out).toEqual([])}).toPass({timeout:15000})

test('Lost Luggage • wide: a whole round with the mouse, tap and drag, hint, the plane takes off',async({page})=>{
 test.setTimeout(300000);await page.setViewportSize({width:1366,height:768});const errors=watch(page);await open(page);await fits(page);await shot(page,'luggage-1-title');await page.click('#level-1');await page.click('#play')
 let s=await ready(page,0);expect(s.total).toBe(8);expect(s.belt.length).toBe(7);expect(s.belt.filter(b=>b.good).length).toBe(1);await fits(page);await expect(page.locator('#line')).toHaveText(s.task!.text)
 // Boşa bırakılan eşya cezasız banda döner.
 const p=await at(page,await find(page,false));await page.mouse.move(p.x,p.y);await page.mouse.down();await page.mouse.move(p.x+15,p.y);await page.mouse.move(12,756);await page.mouse.up();s=await ready(page,0);expect(s.tries).toBe(0);expect(s.belt.length).toBe(7)
 // İki yanlış: eşya banda döner, uymayan sözler gösterilir; ikinciden sonra doğru eşya parlar ve gümüş etiket gelir.
 await tap(page,false);await expect(page.locator('#line em.bad').first()).toBeVisible();s=await ready(page,0,1);expect(s.hint).toBe(false);expect(s.belt.length).toBe(7)
 await drag(page,false);s=await ready(page,0,2);expect(s.hint).toBe(true);await shot(page,'luggage-2-hint');await drag(page,true);await expect(page.locator('#line em').first()).toBeVisible()
 for(let i=1;i<8;i++){await ready(page,i);await (i%2?tap(page,true):drag(page,true));await expect.poll(async()=>(await state(page)).score.length,{timeout:30000}).toBe(i+1)}
 await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect(page.locator('#etitle')).toHaveText('Everyone has their luggage!');s=await state(page);expect(s.score.map(m=>m.gold)).toEqual([false,...Array(7).fill(true)]);expect(s.missing).toEqual([]);await fits(page);await page.waitForTimeout(600);await shot(page,'luggage-3-end')
 await page.click('#again');await ready(page,0);await page.click('#home');await expect(page.locator('#title')).toBeVisible();expect(errors).toEqual([])
})

test('Lost Luggage • phone: two teams, stealing a turn, nobody knows, listening only',async({browser})=>{
 test.setTimeout(300000);const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true}),errors=watch(page);await open(page,'&jobs=3');await fits(page);await page.click('#level-3');await page.click('#two');await page.click('#mode');await shot(page,'luggage-4-phone');await page.click('#play')
 let s=await ready(page,0);expect(s.belt.length).toBe(9);await fits(page);await expect(page.locator('#line')).toHaveText('Listen!');await shot(page,'luggage-5-phone-play')
 await tap(page,false,true);s=await ready(page,0,1);expect(s.team).toBe(1);await expect(page.locator('#line')).toHaveText('Listen!');await tap(page,true,true);await expect.poll(async()=>(await state(page)).score,{timeout:30000}).toEqual([{team:1,gold:false}])
 // İki takım da bilemez: doğru eşya kendiliğinden gelir, puan yoktur, yolcu yine de eşyasını alır.
 s=await ready(page,1);expect(s.team).toBe(1);const text=s.task!.text;await tap(page,false,true);s=await ready(page,1,1);expect(s.team).toBe(0);await tap(page,false,true);await expect(page.locator('#line')).toHaveText(text,{timeout:30000})
 s=await ready(page,2);expect(s.score[1]).toEqual({team:-1,gold:false});await tap(page,true,true)
 await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect(page.locator('#etitle')).toHaveText('Red team wins!');await fits(page);await page.waitForTimeout(600);await shot(page,'luggage-6-phone-end');s=await state(page);expect(s.missing).toEqual([])
 expect(Object.keys(JSON.parse(await page.evaluate(()=>localStorage.getItem('lost-luggage-world')!))).sort()).toEqual(['found','level','listen','quality','sound','teams']);expect(errors).toEqual([]);await page.close()
})

test('Lost Luggage • smartboard: keyboard only, level 2, low graphics',async({page})=>{
 test.setTimeout(300000);await page.setViewportSize({width:1920,height:1080});const errors=watch(page);await open(page,'&jobs=2');await page.click('#level-2');await page.click('#quality');await page.click('#quality');await expect(page.locator('#quality')).toHaveText('Graphics: low');await expect.poll(async()=>(await state(page)).low).toBe(true);await fits(page);await page.focus('#play');await page.keyboard.press('Enter')
 for(let i=0;i<2;i++){
  const was=await ready(page,i);await page.evaluate(()=>(document.activeElement as HTMLElement)?.blur());const good=was.belt.find(b=>b.good)!.id
  await expect(async()=>{for(let k=0;k<12&&(await state(page)).focus!==good;k++)await page.keyboard.press(k<9?'ArrowRight':'ArrowLeft');expect((await state(page)).focus).toBe(good);if(!i)await shot(page,'luggage-7-board');await page.keyboard.press('Enter');expect(await taken(page,was)).toBe(true)}).toPass({timeout:60000})
 }
 await expect(page.locator('#end')).toBeVisible({timeout:60000});const s=await state(page);expect(s.score.every(m=>m.gold)).toBe(true);expect(s.missing).toEqual([]);await fits(page);await shot(page,'luggage-8-board-end');expect(errors).toEqual([])
})
