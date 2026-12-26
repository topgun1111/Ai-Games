import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Derlenmiş site gerçek PHP ile açılır; uçuşlar gerçek dokunma ve klavye ile oynanır.
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
interface State{screen:string;busy:boolean;at:number;tries:number;hint:boolean;team:number;low:boolean;total:number;fork?:{signs:string[];target:number};score:{gold:boolean;team:number}[]}
type Hook={echo:{state:State;hole(s:number):{x:number;y:number}}}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{dir=mkdtempSync(join(tmpdir(),'echo-'));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const state=(page:Page)=>page.evaluate(()=>(window as unknown as Hook).echo.state)
const open=async(page:Page,more='')=>{await page.goto(root+'games/echo/?world=1&test=1'+more);await expect(page.locator('#title')).toBeVisible({timeout:60000})}
const ready=async(page:Page,at:number,tries=0)=>{await expect.poll(async()=>{const s=await state(page);return s.screen==='play'&&s.at===at&&s.tries===tries&&!s.busy},{timeout:40000}).toBe(true);return state(page)}
const tap=async(page:Page,side:number)=>{const p=await page.evaluate(s=>(window as unknown as Hook).echo.hole(s),side);await page.mouse.click(p.x,p.y)}
const fits=async(page:Page)=>expect(async()=>{const out=await page.evaluate(()=>[...document.querySelectorAll<HTMLElement>('#menu,#menu button,#menu a,#logo,#top>*,#again,#end,#end button')].filter(e=>e.offsetParent).filter(e=>{const b=e.getBoundingClientRect();return b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1}).map(e=>e.id||e.textContent));expect(out).toEqual([])}).toPass({timeout:5000})

test('Echo Cave • wide: a whole flight, two mistakes, hint, keyboard, listening again at the end',async({page})=>{
 test.setTimeout(180000);await page.setViewportSize({width:1366,height:768});const errors=watch(page);await open(page);await fits(page);await shot(page,'echo-1-title');await page.click('#level-3');await page.click('#play')
 let s=await ready(page,0);expect(s.total).toBe(8);await fits(page);await tap(page,1-s.fork!.target);s=await ready(page,0,1);expect(s.hint).toBe(false);await tap(page,1-s.fork!.target);s=await ready(page,0,2);expect(s.hint).toBe(true);await shot(page,'echo-2-hint');await tap(page,s.fork!.target)
 for(let i=1;i<8;i++){s=await ready(page,i);await page.keyboard.press(s.fork!.target?'ArrowRight':'ArrowLeft')}
 await expect(page.locator('#end')).toBeVisible({timeout:40000});await fits(page);s=await state(page);expect(s.score.map(m=>m.gold)).toEqual([false,...Array(7).fill(true)]);await expect(page.locator('.pair button')).toHaveCount(2);await page.locator('.pair button').first().click()
 await page.click('#more');await ready(page,0);await page.click('#home');await expect(page.locator('#title')).toBeVisible();expect(errors).toEqual([])
})
test('Echo Cave • phone: two teams, listening only, stealing a turn, nobody knows',async({browser})=>{
 test.setTimeout(180000);const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true}),errors=watch(page);await open(page,'&forks=4');await fits(page);await page.click('#two');await page.click('#mode');await shot(page,'echo-3-phone');await page.click('#play')
 let s=await ready(page,0);await fits(page);expect(s.team).toBe(0);await shot(page,'echo-4-phone-play');await tap(page,1-s.fork!.target);s=await ready(page,0,1);expect(s.team).toBe(1);await tap(page,s.fork!.target)
 s=await ready(page,1);expect(s.team).toBe(1);expect(s.score).toMatchObject([{team:1,gold:false}]);await tap(page,1-s.fork!.target);s=await ready(page,1,1);expect(s.team).toBe(0);await tap(page,1-s.fork!.target)
 s=await ready(page,2);expect(s.score[1]).toMatchObject({team:-1,gold:false});await tap(page,s.fork!.target);s=await ready(page,3);await tap(page,s.fork!.target)
 await expect(page.locator('#end')).toBeVisible({timeout:40000});await expect(page.locator('#etitle')).toHaveText('Blue team wins!');await fits(page);await shot(page,'echo-5-phone-end');expect(errors).toEqual([]);await page.close()
})
test('Echo Cave • with the sound off the word can be read; low graphics and settings are kept',async({page})=>{
 test.setTimeout(120000);await page.setViewportSize({width:844,height:390});await page.addInitScript(()=>{if(!localStorage.getItem('echo-cave-world'))localStorage.setItem('echo-cave-world',JSON.stringify({sound:1,quality:'low',level:2}))})
 await open(page);await fits(page);await shot(page,'echo-6-land');await expect(page.locator('#level-2')).toHaveAttribute('aria-checked','true');await page.click('#play');let s=await ready(page,0);expect(s.low).toBe(true);await expect(page.locator('#again')).toHaveText('Listen again');await page.click('#sound')
 await expect(page.locator('#again')).toHaveText('Fly to: '+s.fork!.signs[s.fork!.target]);await page.reload();await expect(page.locator('#title')).toBeVisible({timeout:60000});await page.click('#play');s=await ready(page,0);await expect(page.locator('#again')).toHaveText('Fly to: '+s.fork!.signs[s.fork!.target]);await shot(page,'echo-7-land-play')
})
test('Echo Cave • small phone: the longest words fit the signs and the end card',async({browser})=>{
 test.setTimeout(120000);for(const [level,pair,width] of [[1,'mountain-fountain',360],[1,'mountain-fountain',320],[2,'plate-plane',320],[3,'house-horse',320]] as const){
  const page=await browser.newPage({viewport:{width,height:640},hasTouch:true});await open(page,'&pair='+pair);await fits(page);await page.click('#level-'+level);await page.click('#play');let s=await ready(page,0);expect(s.total).toBe(1);await tap(page,1-s.fork!.target);s=await ready(page,0,1);await tap(page,s.fork!.target)
  await expect(page.locator('#end')).toBeVisible({timeout:40000});await fits(page);const wide=await page.evaluate(()=>[...document.querySelectorAll('.pair button')].filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.textContent));expect(wide).toEqual([]);await shot(page,`echo-8-${pair}-${width}`);await page.close()
 }
})
