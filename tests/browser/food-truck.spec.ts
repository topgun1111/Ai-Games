import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Derlenmiş site gerçek PHP ile açılır; siparişler gerçek fare, dokunma ve klavye ile hazırlanır. Burada ekran yazılımla çizilir: süreler bu yüzden uzundur.
test.use({launchOptions:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required']}})
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
interface Point{x:number;y:number}
interface State{screen:string;busy:boolean;at:number;phase:'food'|'drink';order?:{text:string;base:string;pattern:string;no?:string;need:{item:string;count?:number}[]};drink?:string;base?:string;items:string[];onBoard:string;check?:{ok:boolean;extra:number[];missing:{item:string;count:number}[]};right:boolean;tries:number;team:number;hint:boolean;score:{team:number;gold:boolean;tip?:boolean}[];total:number;tubs:string[];settled:boolean;focus:string|null;device:string[];quality:string}
type Hook={foodtruck:{state:State;tub(id:string):Point;piece(i:number):Point;board():Point;bell():Point;guest():Point;seat(i:number):Point}}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{dir=mkdtempSync(join(tmpdir(),'truck-'));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const state=(page:Page)=>page.evaluate(()=>(window as unknown as Hook).foodtruck.state)
const open=async(page:Page,more='')=>{await page.goto(root+'games/food-truck/?world=1&test=1'+more);await expect(page.locator('#title')).toBeVisible({timeout:90000})}
const until=async(page:Page,ok:(s:State)=>boolean)=>{await expect.poll(async()=>ok(await state(page)),{timeout:90000,intervals:[60]}).toBe(true);return state(page)}
const ready=(page:Page,at:number,phase:'food'|'drink'='food',tries=0)=>until(page,s=>s.screen==='play'&&s.at===at&&s.phase===phase&&s.tries===tries&&!s.busy&&s.settled)
const at=(page:Page,what:'tub'|'piece'|'board'|'bell'|'guest'|'seat',arg?:string|number)=>page.evaluate(([w,a])=>((window as unknown as Hook).foodtruck[w as 'tub'] as (x:unknown)=>Point)(a),[what,arg] as const)
type Tap=(p:Point)=>Promise<void>
const mouse=(page:Page):Tap=>p=>page.mouse.click(p.x,p.y)
/** Bir malzemeyi koyar ya da ekmeği seçer. */
async function put(page:Page,tap:Tap,id:string){const n=(await state(page)).items.length,base=(await state(page)).base;await tap(await at(page,'tub',id));return until(page,s=>s.settled&&(base?s.items.length===n+1:s.base===id))}
/** Siparişi tam söylendiği gibi hazırlar: önce ekmek, istenmeyeni çıkar, eksikleri koy. */
async function make(page:Page,tap:Tap){
 let s=await state(page);if(!s.base)s=await put(page,tap,s.order!.base)
 for(const i of [...s.check!.extra].reverse()){const n=s.items.length;await tap(await at(page,'piece',i));s=await until(page,x=>x.items.length===n-1&&x.settled)}
 for(const m of s.check!.missing)for(let k=0;k<m.count;k++)s=await put(page,tap,m.item)
 expect(s.right,s.order!.text+' '+s.items).toBe(true)
}
const fits=async(page:Page)=>expect(async()=>{const out=await page.evaluate(()=>{const out:string[]=[];for(const e of document.querySelectorAll<HTMLElement>('#menu,#logo,#menu button,#menu a,#card,#top>*,#ring,#bin,#end,#end button')){const b=e.getBoundingClientRect();if(!b.width)continue;if(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1||(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+2))out.push(e.id||e.textContent!)}return out});expect(out).toEqual([])}).toPass({timeout:20000})
/** Bütün kaplar, zil ve müşteri ekranda ve birbirinden ayrı dokunulabilir mi? */
const reach=async(page:Page)=>{const s=await state(page),l:Point[]=[];for(const t of s.tubs)l.push(await at(page,'tub',t));l.push(await at(page,'bell'));const v=page.viewportSize()!;for(const p of l){expect(p.x).toBeGreaterThan(18);expect(p.x).toBeLessThan(v.width-18);expect(p.y).toBeLessThan(v.height-18)}for(let i=0;i<l.length;i++)for(let j=0;j<i;j++)expect(Math.hypot(l[i].x-l[j].x,l[i].y-l[j].y)).toBeGreaterThan(44)}
const ring=(page:Page)=>page.click('#ring')
/** Bir müşterinin yemeğini, isterse içeceğini de verir. */
async function serve(page:Page,tap:Tap,i:number){const s=await ready(page,i);await make(page,tap);await ring(page);if(!s.drink)return;await ready(page,i,'drink');await tap(await at(page,'tub',s.drink));await until(page,x=>x.onBoard===s.drink);await ring(page)}

test('Food Truck • wide: a whole day with the mouse, a wrong order, hint, gold and silver, the evening',async({page})=>{
 test.setTimeout(540000);await page.setViewportSize({width:1366,height:768});const errors=watch(page),tap=mouse(page);await open(page);await fits(page);await shot(page,'truck-1-title');await page.click('#level-1');await page.click('#play')
 let s=await ready(page,0);expect(s.total).toBe(8);await fits(page);await reach(page);await expect(page.locator('#line')).toHaveText(s.order!.text)
 // Zil boş tabakta ceza vermez.
 await tap(await at(page,'bell'));s=await ready(page,0);expect(s.tries).toBe(0);await expect(page.locator('#ring')).toBeHidden()
 // Fazla malzeme: müşteri nazikçe söyler; ikinci yanlıştan sonra ışık yanar ve para gümüş olur.
 await make(page,tap);const need=s.order!.need[0].item;s=await state(page);const other=s.tubs.find(t=>t!==need)!;s=await put(page,tap,other);expect(s.right).toBe(false);await fits(page);await reach(page);await shot(page,'truck-2-play');await ring(page);await expect(page.locator('#line')).toHaveText("Sorry, that's not my order.",{timeout:20000})
 s=await ready(page,0,'food',1);expect(s.hint).toBe(false);expect(s.items.length).toBe(2);await ring(page);s=await ready(page,0,'food',2);expect(s.hint).toBe(true);await shot(page,'truck-3-hint')
 // Yığından alınan malzeme ceza değildir.
 await make(page,tap);await tap(await at(page,'bell'))
 // Sürükleyip bırakarak ve dışarı bırakarak
 s=await ready(page,1);expect(s.score).toEqual([{team:0,gold:false}]);s=await put(page,tap,s.order!.base);const want=s.order!.need[0].item,a=await at(page,'tub',want),b=await at(page,'board')
 const drag=async(to:Point)=>{await page.mouse.move(a.x,a.y);await page.mouse.down();for(let i=1;i<=6;i++)await page.mouse.move(a.x+(to.x-a.x)*i/6,a.y+(to.y-a.y)*i/6);await page.waitForTimeout(150);await page.mouse.up()}
 await drag({x:a.x,y:Math.min(760,a.y+90)});s=await until(page,x=>x.settled);expect(s.items).toEqual([]);await drag(b);s=await until(page,x=>x.settled&&x.items.length===1);expect(s.items).toEqual([want]);await ring(page)
 if(s.drink){await ready(page,1,'drink');await tap(await at(page,'tub',s.tubs.length&&(await state(page)).tubs.find(t=>t!==s.drink)!));await ring(page);await ready(page,1,'drink',1);await tap(await at(page,'tub',s.drink));await until(page,x=>x.onBoard===s.drink);await ring(page)}
 for(let i=2;i<8;i++)await serve(page,tap,i)
 await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect(page.locator('#etitle')).toHaveText('What a day!');s=await state(page);expect(s.score.map(m=>m.gold)).toEqual([false,...Array(7).fill(true)]);expect(s.device).toEqual([]);await fits(page);await page.waitForTimeout(2500);await shot(page,'truck-4-end')
 await tap(await at(page,'seat',0));await expect(page.locator('#enote')).toHaveText(/^I'd like /)
 await page.click('#again');await ready(page,0);await page.click('#home');await expect(page.locator('#title')).toBeVisible();expect(errors).toEqual([])
})

test('Food Truck • phone: two teams, a wrong order passes the turn, listening only, numbers',async({browser})=>{
 test.setTimeout(420000);const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true}),errors=watch(page),tap:Tap=p=>page.touchscreen.tap(p.x,p.y);await open(page,'&jobs=4');await fits(page);await page.click('#level-2');await page.click('#two');await page.click('#mode');await shot(page,'truck-5-phone');await page.click('#play')
 let s=await ready(page,0);await fits(page);await reach(page);expect(s.team).toBe(0);await expect(page.locator('#line')).toHaveText('Listen!');s=await put(page,tap,s.order!.base);await reach(page);const other=s.tubs.find(t=>!s.order!.need.some(n=>n.item===t))!;await put(page,tap,other);await fits(page);await shot(page,'truck-6-phone-play');await ring(page)
 s=await ready(page,0,'food',1);expect(s.team).toBe(1);await expect(page.locator('#line')).toHaveText('Listen!');await ring(page);s=await ready(page,0,'food',2);expect(s.team).toBe(0);await expect(page.locator('#line')).toHaveText(s.order!.text);await make(page,tap);await ring(page)
 for(let i=1;i<4;i++){s=await ready(page,i);expect(s.team).toBe(i%2);await serve(page,tap,i)}
 await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect(page.locator('#etitle')).toHaveText(/wins!|draw/);s=await state(page);expect(s.score.slice(0,2)).toEqual([{team:0,gold:false},{team:1,gold:true}]);expect(s.device).toEqual([]);await fits(page);await page.waitForTimeout(2500);await shot(page,'truck-7-phone-end')
 expect(Object.keys(JSON.parse(await page.evaluate(()=>localStorage.getItem('food-truck-world')!))).sort()).toEqual(['best','found','labels','level','listen','quality','sound','teams']);expect(errors).toEqual([]);await page.close()
})

test('Food Truck • smartboard: keyboard only, level 3, low graphics',async({page})=>{
 test.setTimeout(420000);await page.setViewportSize({width:1920,height:1080});const errors=watch(page);await open(page,'&jobs=2');await page.click('#level-3');await page.click('#quality');await page.click('#quality');await expect(page.locator('#quality')).toHaveText('Graphics: low');expect((await state(page)).quality).toBe('low');await fits(page);await page.focus('#play');await page.keyboard.press('Enter')
 const choose=async(id:string)=>{for(let k=0;k<9&&(await state(page)).focus!==id;k++)await page.keyboard.press('ArrowRight');expect((await state(page)).focus).toBe(id);const n=(await state(page)).items.length,base=(await state(page)).base;await page.keyboard.press('Enter');return until(page,s=>s.settled&&(base?s.items.length===n+1:s.base===id))}
 for(let i=0;i<2;i++){
  let s=await ready(page,i);if(!s.base)s=await choose(s.order!.base)
  // Üstten başlayarak istenmeyene kadar çıkarır, sonra eksikleri koyar.
  while(s.check!.extra.length){const n=s.items.length;await page.keyboard.press('Backspace');s=await until(page,x=>x.items.length===n-1&&x.settled)}
  for(const m of s.check!.missing)for(let k=0;k<m.count;k++)s=await choose(m.item)
  expect(s.right).toBe(true);if(!i)await shot(page,'truck-8-board');await page.keyboard.press('b')
 }
 await expect(page.locator('#end')).toBeVisible({timeout:60000});const s=await state(page);expect(s.score.every(m=>m.gold)).toBe(true);expect(s.device).toEqual([]);await fits(page);await page.waitForTimeout(2500);await shot(page,'truck-9-board-end');expect(errors).toEqual([])
})

// Öğretmenin telefonunda ilk açılışta ses hiç gelmedi ve yiyecek çıkmadı (2026-12-26). Oyun hiçbir sesi süresiz beklemez. Burada test=1 yoktur: gerçek süreler ve gerçek ekran.
for(const [name,stuck] of [
 ['voice files never arrive',()=>{const real=window.fetch;window.fetch=(u,...a)=>/bank\/voices|\.mp3/.test(String(u))?new Promise(()=>{}):real(u,...a)}],
 ['sound never decodes',()=>{BaseAudioContext.prototype.decodeAudioData=()=>new Promise(()=>{})}],
 ['sound output never opens',()=>{Object.defineProperty(BaseAudioContext.prototype,'state',{get:()=>'suspended'});AudioContext.prototype.resume=()=>new Promise(()=>{})}],
] as const)test('Food Truck • phone without sound: '+name+', the food and the order still come',async({browser})=>{
 test.setTimeout(240000);const page=await browser.newPage({viewport:{width:392,height:767},hasTouch:true}),errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(stuck);await page.addInitScript(()=>{const silent={speak(){},cancel(){},getVoices:()=>[]};Object.defineProperty(window,'speechSynthesis',{get:()=>silent})})
 await page.goto(root+'games/food-truck/?world=1');await expect(page.locator('#title')).toBeVisible({timeout:90000});await page.locator('#play').tap()
 await expect(page.locator('#names span')).toHaveCount(3,{timeout:12000});await expect(page.locator('#line')).toHaveText(/^I'd like /,{timeout:45000});await page.waitForTimeout(2500)
 // Yiyecek gerçekten alınabiliyor: kabın üstüne dokununca zil düğmesi çıkar.
 const at=(await page.locator('#names span').first().evaluate(e=>({x:parseFloat((e as HTMLElement).style.left),y:parseFloat((e as HTMLElement).style.top)})));await page.touchscreen.tap(at.x,at.y-14)
 await expect(page.locator('#ring')).toBeVisible({timeout:20000});await shot(page,'truck-silent-'+name.replace(/ /g,'-'));expect(errors).toEqual([]);await page.close()
})
