import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {routes} from '../../games/moving/dots'
const room=JSON.parse(readFileSync('games/moving/img/room.json','utf8')) as {items:Record<string,Record<string,number[]>>}
// Derlenmiş site gerçek PHP ile açılır; bütün günler gerçek sürükleme, dokunma ve klavye ile oynanır.
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
interface State{screen:string;busy:boolean;at:number;task?:{item:string;prep:string;text:string};right:string[];wrong:string[];tries:number;team:number;hint:boolean;score:{team:number;gold:boolean}[];focus:string|null;mode:string;placed:{item:string;spot:string}[];total:number}
type Hook={moving:{state:State;hand():{x:number;y:number};at(s:string):{x:number;y:number}}}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{dir=mkdtempSync(join(tmpdir(),'moving-'));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const state=(page:Page)=>page.evaluate(()=>(window as unknown as Hook).moving.state)
const open=async(page:Page,more='')=>{await page.goto(root+'games/moving/?world=1&test=1'+more);await expect(page.locator('#title')).toBeVisible({timeout:60000})}
const ready=async(page:Page,at:number,tries=0)=>{await expect.poll(async()=>{const s=await state(page);return s.screen==='play'&&s.at===at&&s.tries===tries&&!s.busy&&s.mode==='home'},{timeout:40000}).toBe(true);return state(page)}
/** Eşyayı kutudan alıp yerine sürükler. */
async function drag(page:Page,spot:string){
 const a=await page.evaluate(()=>(window as unknown as Hook).moving.hand()),b=await page.evaluate(s=>(window as unknown as Hook).moving.at(s),spot)
 await page.mouse.move(a.x,a.y);await page.mouse.down();for(let i=1;i<=8;i++)await page.mouse.move(a.x+(b.x-a.x)*i/8,a.y+(b.y-a.y)*i/8);await expect.poll(async()=>(await state(page)).focus,{timeout:8000}).toBe(spot);await page.mouse.up()
}
const fits=async(page:Page)=>expect(async()=>{const out=await page.evaluate(()=>{const out:string[]=[];for(const e of document.querySelectorAll<HTMLElement>('#menu,#logo,#levels button,#card,#top>*,#end,#end button,#lift')){const b=e.getBoundingClientRect();if(!b.width)continue;if(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1||(e.tagName==='BUTTON'&&e.scrollWidth>e.clientWidth+2))out.push(e.id||e.textContent!)}return out});expect(out).toEqual([])}).toPass({timeout:15000})

test('Moving Day • wide: a whole day with the mouse, gold and silver, hint, the finished room',async({page})=>{
 test.setTimeout(240000);await page.setViewportSize({width:1366,height:768});const errors=watch(page);await open(page);await fits(page);await shot(page,'moving-1-title');await page.click('#level-1');await page.click('#play')
 let s=await ready(page,0);expect(s.total).toBe(8);await fits(page);await expect(page.locator('#line')).toHaveText(s.task!.text);await expect(page.locator('#lift')).toHaveText(s.task!.item.replace('-',' '))
 // Boşa bırakılan eşya cezasız kutuya döner.
 const a=await page.evaluate(()=>(window as unknown as Hook).moving.hand());await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(a.x-40,a.y+30);await page.mouse.up();s=await ready(page,0);expect(s.tries).toBe(0)
 // İki yanlış: oyun yeri söyler, eşya döner; ikinciden sonra doğru yer parlar ve gümüş anahtar gelir.
 await drag(page,s.wrong[0]);await expect(page.locator('#note')).toHaveText(/^It's .+\. Try again!$/);s=await ready(page,0,1);expect(s.hint).toBe(false);expect(s.placed).toEqual([])
 await drag(page,s.wrong[1]);s=await ready(page,0,2);expect(s.hint).toBe(true);await shot(page,'moving-2-hint');await drag(page,s.right[0]);await expect(page.locator('#line em')).toHaveText(s.task!.prep.replaceAll('-',' '))
 for(let i=1;i<8;i++){s=await ready(page,i);expect(s.right.length).toBeGreaterThan(0);await drag(page,s.right[0])}
 await expect(page.locator('#end')).toBeVisible({timeout:40000});await expect(page.locator('#etitle')).toHaveText('What a lovely room!');s=await state(page);expect(s.score.map(m=>m.gold)).toEqual([false,...Array(7).fill(true)]);expect(s.placed.length).toBe(8);await fits(page);await page.waitForTimeout(500);await shot(page,'moving-3-end')
 await page.click('#again');await ready(page,0);await page.click('#home');await expect(page.locator('#title')).toBeVisible();expect(errors).toEqual([])
})

test('Moving Day • phone: two teams, stealing a turn, nobody knows, listening only',async({browser})=>{
 test.setTimeout(240000);const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=watch(page);await open(page,'&jobs=4');await fits(page);await page.click('#level-2');await page.click('#two');await page.click('#mode');await shot(page,'moving-4-phone');await page.click('#play')
 let s=await ready(page,0);await fits(page);await expect(page.locator('#line')).toHaveText('Listen!');await shot(page,'moving-5-phone-play')
 await drag(page,s.wrong[0]);s=await ready(page,0,1);expect(s.team).toBe(1);await drag(page,s.right[0]);s=await ready(page,1);expect(s.score).toEqual([{team:1,gold:false}])
 // Dokunmayla: önce yere dokun, eşya orada görünür; aynı yere ikinci dokunuş bırakır.
 const tap=async(id:string)=>{const p=await page.evaluate(x=>(window as unknown as Hook).moving.at(x),id);await page.touchscreen.tap(p.x,p.y)}
 await tap(s.right[0]);await expect(page.locator('#note')).toHaveText('Tap again to put it there.');const f=(await state(page)).focus!;expect(s.right.concat(s.wrong)).toContain(f);await page.waitForTimeout(700);await tap(f)
 await expect.poll(async()=>(await state(page)).placed.length+(await state(page)).tries).toBeGreaterThan(1);s=await state(page)
 if(s.tries){s=await ready(page,1,1);await drag(page,s.right[0])}
 s=await ready(page,2);await drag(page,s.wrong[0]);s=await ready(page,2,1);await drag(page,s.wrong[0]);s=await ready(page,3);expect(s.score[2]).toEqual({team:-1,gold:false});expect(s.placed.length).toBe(3);await drag(page,s.right[0])
 await expect(page.locator('#end')).toBeVisible({timeout:40000});await expect(page.locator('#etitle')).toHaveText(/wins!|draw/);await fits(page);await page.waitForTimeout(500);await shot(page,'moving-6-phone-end')
 expect(Object.keys(JSON.parse(await page.evaluate(()=>localStorage.getItem('moving-day-world')!))).sort()).toEqual(['found','level','listen','quality','sound','teams']);expect(errors).toEqual([]);await page.close()
})

test('Moving Day • smartboard: keyboard only, level 3, low graphics',async({page})=>{
 test.setTimeout(240000);await page.setViewportSize({width:1920,height:1080});const errors=watch(page);await open(page,'&jobs=2');await page.click('#level-3');await page.click('#quality');await page.click('#quality');await expect(page.locator('#quality')).toHaveText('Graphics: low');await expect.poll(async()=>(await state(page) as unknown as {low:boolean}).low).toBe(true);await fits(page);await page.focus('#play');await page.keyboard.press('Enter')
 for(let i=0;i<2;i++){
  let s=await ready(page,i);if(!i)expect(s.task!.prep).toBe('between');await page.evaluate(()=>(document.activeElement as HTMLElement)?.blur())
  // En kısa yol, oyunun kendi ok tuşu kuralıyla hesaplanır (dots.ts); bütün yerlere ulaşıldığını birim testi dener.
  const item=room.items[s.task!.item],ways=routes([...s.right,...s.wrong].map(id=>({id,x:item[id][6],y:item[id][7]}))),way=s.right.flatMap(id=>ways.has(id)?[ways.get(id)!]:[]).sort((a,b)=>a.length-b.length)[0]
  for(const k of way)await page.keyboard.press(k)
  expect(s.right).toContain((await state(page)).focus);if(!i)await shot(page,'moving-7-board');await page.keyboard.press('Enter')
 }
 await expect(page.locator('#end')).toBeVisible({timeout:40000});expect((await state(page)).score.every(m=>m.gold)).toBe(true);await fits(page);await shot(page,'moving-8-board-end');expect(errors).toEqual([])
})
