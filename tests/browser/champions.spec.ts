import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Derlenmiş site gerçek PHP ile açılır; yarışmalar gerçek dokunma ve klavye ile oynanır.
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
interface State{screen:string;busy:boolean;at:number;turn:number;low:boolean;text:string;kind:string;picks:string[];marks:boolean[][];round:{kind:string;dim:string;answer:string};actors:{who:string;x:number;y:number;s:number;top:number}[]}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{dir=mkdtempSync(join(tmpdir(),'champions-'));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const state=(page:Page)=>page.evaluate(()=>(window as unknown as {champions:{state:State}}).champions.state)
const open=async(page:Page,more='')=>{await page.goto(root+'games/champions/?world=1&test=1'+more);await expect(page.locator('#title')).toBeVisible({timeout:60000})}
/** at: kaçıncı soru, picks: kaç tahmin yapıldı */
const ready=async(page:Page,at:number,picks=0)=>{await expect.poll(async()=>{const s=await state(page);return s.screen==='play'&&s.at===at&&s.picks.filter(Boolean).length===picks&&!s.busy},{timeout:60000}).toBe(true);return state(page)}
const tap=async(page:Page,right=true)=>{const s=await state(page),v=page.viewportSize()!,a=s.actors.find(a=>(a.who===s.round.answer)===right)!;for(const q of s.actors){expect(q.x-q.s*.32).toBeGreaterThan(-3);expect(q.x+q.s*.32).toBeLessThan(v.width+3);expect(q.y-q.top).toBeGreaterThan(40);expect(q.y).toBeLessThan(v.height)}await page.mouse.click(a.x,a.y-a.top*.5)}
const fits=async(page:Page)=>expect(async()=>{const out=await page.evaluate(()=>[...document.querySelectorAll<HTMLElement>('#title h1,#menu,#menu button,#menu a,#top>*,#ask,#again,#note,#end,#end button')].filter(e=>e.offsetParent).filter(e=>{const b=e.getBoundingClientRect();return b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1||e.scrollWidth>e.clientWidth+2&&e.tagName==='BUTTON'}).map(e=>e.id||e.textContent));expect(out).toEqual([])}).toPass({timeout:5000})
/** Soru, hayvanların başlarını örtmez */
const clear=async(page:Page)=>{const s=await state(page),b=await page.locator('#ask').boundingBox();for(const a of s.actors)if(b&&a.x+a.s*.2>b.x&&a.x-a.s*.2<b.x+b.width)expect(a.y-a.top).toBeGreaterThan(b.y+b.height-6)}

test('Animal Champions • wide, Hard: a whole round with riddles, a mistake, keyboard, listening again at the end',async({page})=>{
 test.setTimeout(240000);await page.setViewportSize({width:1366,height:768});const errors=watch(page);await open(page);await fits(page);await shot(page,'champions-1');await page.click('#level-3');await page.click('#play')
 const kinds:string[]=[];for(let i=0;i<8;i++){const s=await ready(page,i);kinds.push(s.round.kind);await expect(page.locator('#ask')).toHaveText(s.text);await fits(page);await clear(page);if(s.round.kind==='clue')await shot(page,'champions-2');if(i===2)await page.keyboard.press(String(s.actors.findIndex(a=>a.who===s.round.answer)+1));else await tap(page,i!==1)}
 expect(kinds[0]).toBe('most');expect(kinds.filter(k=>k==='clue').length).toBe(5);await expect(page.locator('#end')).toBeVisible({timeout:60000});await fits(page);await shot(page,'champions-3');expect((await state(page)).marks.map(m=>m[0])).toEqual([true,false,true,true,true,true,true,true])
 await expect(page.locator('#etitle')).toHaveText('7 of 8 right!');await expect(page.locator('#lines button')).toHaveCount(1);await page.click('#lines button');await page.click('#more');await ready(page,0);await page.click('#home');await expect(page.locator('#title')).toBeVisible();expect(errors).toEqual([])
})
test('Animal Champions • phone: two teams both guess, listening only',async({browser})=>{
 test.setTimeout(240000);const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true}),errors=watch(page);await open(page,'&rounds=4');await fits(page);await page.click('#level-3');await page.click('#two');await page.click('#mode');await shot(page,'champions-4');await page.click('#play')
 let s=await ready(page,0);expect(s.turn).toBe(0);await expect(page.locator('#ask')).toBeHidden();await fits(page);await tap(page);s=await ready(page,0,1);expect(s.turn).toBe(1);await expect(page.locator('#ask')).toBeHidden();await shot(page,'champions-5');await tap(page,false)
 s=await ready(page,1);expect(s.marks).toEqual([[true,false]]);expect(s.turn).toBe(1);await tap(page);await ready(page,1,1);await tap(page);s=await ready(page,2);expect(s.marks[1]).toEqual([true,true]);await expect(page.locator('#teams .red i')).toHaveText('2')
 for(const i of [2,3]){await ready(page,i);await tap(page,false);await ready(page,i,1);await tap(page,false)}
 await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect(page.locator('#etitle')).toHaveText('Red team wins!');await fits(page);await shot(page,'champions-6');expect(errors).toEqual([]);await page.close()
})
test('Animal Champions • tablet and phone on its side: sound off is readable, low graphics and settings are kept',async({page})=>{
 test.setTimeout(180000);await page.setViewportSize({width:768,height:1024});await page.addInitScript(()=>{if(!localStorage.getItem('champions-world'))localStorage.setItem('champions-world',JSON.stringify({level:2,sound:0,quality:'low',listen:true}))})
 await open(page);await fits(page);await page.click('#play');let s=await ready(page,0);expect(s.low).toBe(true);await expect(page.locator('#ask')).toHaveText(s.text);await clear(page);await tap(page);s=await ready(page,1);expect(s.marks).toEqual([[true]])
 await page.setViewportSize({width:844,height:390});await open(page);await fits(page);await expect(page.locator('#quality')).toHaveText('Graphics: low');await expect(page.locator('#level-2')).toHaveAttribute('aria-checked','true');await shot(page,'champions-7');await page.click('#play');await ready(page,0);await fits(page);await clear(page);await shot(page,'champions-8');await tap(page);await ready(page,1)
})
