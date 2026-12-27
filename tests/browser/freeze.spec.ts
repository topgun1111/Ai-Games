import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Derlenmiş site gerçek PHP ile açılır; geceler gerçek dokunma ve klavye ile oynanır.
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
interface State{screen:string;busy:boolean;at:number;tries:number;team:number;low:boolean;text:string;targets:number[];got:number[];hall:number;before:unknown[];marks:{star:string;team:number}[];night:{form:string}}
type Hook={freeze:{state:State;box(i:number):{x:number;y:number;w:number;h:number}}}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{dir=mkdtempSync(join(tmpdir(),'freeze-'));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const state=(page:Page)=>page.evaluate(()=>(window as unknown as Hook).freeze.state)
const open=async(page:Page,more='')=>{await page.goto(root+'games/freeze/?world=1&test=1'+more);await expect(page.locator('#title')).toBeVisible({timeout:60000})}
const ready=async(page:Page,at:number,tries=0)=>{await expect.poll(async()=>{const s=await state(page);return s.screen==='play'&&s.at===at&&s.tries===tries&&!s.busy},{timeout:60000}).toBe(true);return state(page)}
const tap=async(page:Page,i:number)=>{const b=await page.evaluate(i=>(window as unknown as Hook).freeze.box(i),i),v=page.viewportSize()!;expect(b.y+b.h*.12).toBeGreaterThan(0);expect(b.y+b.h).toBeLessThan(v.height);expect(b.x+b.w*.2).toBeGreaterThan(0);expect(b.x+b.w*.8).toBeLessThan(v.width);await page.mouse.click(b.x+b.w/2,b.y+b.h/2)}
/** Son gecede iki heykel vardır; hepsine dokunur. */
const find=async(page:Page,s:State)=>{for(const [k,i] of s.targets.entries()){await expect.poll(async()=>{const q=await state(page);return !q.busy&&q.got.length===k},{timeout:60000}).toBe(true);await tap(page,i)}}
const find1=async(page:Page,s:State)=>{await expect.poll(async()=>{const q=await state(page);return !q.busy&&q.got.length===1},{timeout:60000}).toBe(true);await tap(page,s.targets[1])}
const fits=async(page:Page)=>expect(async()=>{const out=await page.evaluate(()=>[...document.querySelectorAll<HTMLElement>('#title h1,#menu,#menu button,#menu a,#top>*,#again,#note,#end,#end button')].filter(e=>e.offsetParent).filter(e=>{const b=e.getBoundingClientRect();return b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1||e.scrollWidth>e.clientWidth+2&&e.tagName==='BUTTON'}).map(e=>e.id||e.textContent));expect(out).toEqual([])}).toPass({timeout:5000})

test('Freeze! • wide, Medium: a whole round, a mistake, keyboard, listening again at the end',async({page})=>{
 test.setTimeout(240000);await page.setViewportSize({width:1366,height:768});const errors=watch(page);await open(page);await fits(page);await shot(page,'freeze-1');await page.click('#level-2');await page.click('#play')
 let s=await ready(page,0);await fits(page);await expect(page.locator('#again')).toHaveText('Listen again');await tap(page,(s.targets[0]+1)%4);s=await ready(page,0,1);await expect(page.locator('#again')).toHaveText(s.text);await tap(page,s.targets[0]);const forms:string[]=[s.night.form]
 for(let i=1;i<8;i++){s=await ready(page,i);forms.push(s.night.form);await fits(page);if(i<7)await page.keyboard.press(String(s.targets[0]+1));else{expect(s.targets.length).toBe(2);await shot(page,'freeze-8');await find(page,s)}}
 expect(forms.filter(f=>f==='not').length).toBe(4);await expect(page.locator('#end')).toBeVisible({timeout:60000});await fits(page);await shot(page,'freeze-2');s=await state(page);expect(s.marks.map(m=>m.star)).toEqual(['silver',...Array(7).fill('gold')]);await expect(page.locator('#lines button')).toHaveCount(1);await page.click('#lines button')
 // Sonraki salon: yeni etkinlikler, yıldızlar sürer; çıkınca salon menüde seçili kalır.
 await expect(page.locator('#more')).toHaveText('Next: Toy Room');await page.click('#more');s=await ready(page,0);expect(s.hall).toBe(2);expect(s.before.length).toBe(8);await shot(page,'freeze-9');await page.click('#home');await expect(page.locator('#play')).toHaveText('Continue');await expect(page.locator('#hall-2')).toHaveAttribute('aria-checked','true');await fits(page);await shot(page,'freeze-10');await page.click('#play');s=await ready(page,0);expect([s.hall,s.before.length]).toEqual([2,8]);await page.click('#home');await page.click('#fresh');await expect(page.locator('#play')).toHaveText('Play');await expect(page.locator('#hall-1')).toHaveAttribute('aria-checked','true');await expect(page.locator('#title')).toBeVisible();expect(errors).toEqual([])
})
test('Freeze! • phone, Hard: two teams, listening only, stealing a turn, nobody remembers',async({browser})=>{
 test.setTimeout(240000);const page=await browser.newPage({viewport:{width:360,height:640},hasTouch:true}),errors=watch(page);await open(page,'&nights=4');await fits(page);await page.click('#level-3');await page.click('#hall-4');await page.click('#two');await page.click('#mode');await shot(page,'freeze-3');await page.click('#play')
 let s=await ready(page,0);await fits(page);expect(s.night.form).toBe('was');expect(s.text).toContain(' was ');await shot(page,'freeze-4');await tap(page,(s.targets[0]+1)%4);s=await ready(page,0,1);expect(s.team).toBe(1);await expect(page.locator('#again')).toHaveText('Listen again');await tap(page,s.targets[0])
 s=await ready(page,1);expect(s.marks).toMatchObject([{team:1,star:'silver'}]);await tap(page,(s.targets[0]+1)%4);s=await ready(page,1,1);await tap(page,(s.targets[0]+2)%4);s=await ready(page,2);expect(s.marks[1].star).toBe('none');await tap(page,s.targets[0]);s=await ready(page,3);expect(s.night.form).toBe('were');await tap(page,s.targets[0]);await find1(page,s)
 await expect(page.locator('#end')).toBeVisible({timeout:60000});await expect(page.locator('#etitle')).toHaveText('Blue team wins!');await fits(page);await shot(page,'freeze-5');expect(errors).toEqual([]);await page.close()
})
test('Freeze! • tablet: the guard comes back; sound off is readable; low graphics and settings are kept',async({page})=>{
 test.setTimeout(180000);await page.setViewportSize({width:768,height:1024});await page.addInitScript(()=>{if(!localStorage.getItem('freeze-world'))localStorage.setItem('freeze-world',JSON.stringify({sound:0,quality:'low',listen:true}))})
 await open(page,'&nights=2&late=1');await fits(page);await page.click('#play');let s=await ready(page,0);expect(s.low).toBe(true);await expect(page.locator('#again')).toHaveText(s.text);await expect(page.locator('#end')).toBeVisible({timeout:60000});s=await state(page);expect(s.marks.map(m=>m.star)).toEqual(['none','none']);await fits(page)
 await page.setViewportSize({width:844,height:390});await open(page);await fits(page);await expect(page.locator('#quality')).toHaveText('Graphics: low');await shot(page,'freeze-6');await page.click('#play');s=await ready(page,0);await fits(page);await tap(page,s.targets[0]);await shot(page,'freeze-7');await ready(page,1)
})

test('Freeze! • all four halls in one game; the last hall ends it',async({page})=>{
 test.setTimeout(400000);await page.setViewportSize({width:1280,height:720});const errors=watch(page);await open(page,'&nights=2');await page.click('#play')
 for(let h=1;h<=4;h++){for(let i=0;i<2;i++){const s=await ready(page,i);expect(s.hall).toBe(h);if(!i)await shot(page,'freeze-hall'+h);await find(page,s)}await expect(page.locator('#end')).toBeVisible({timeout:60000});await fits(page);if(h<4)await page.click('#more')}
 await expect(page.locator('#etitle')).toHaveText('You saved the museum!');await expect(page.locator('#sum')).toHaveText('Gold stars so far: 8 of 8');await expect(page.locator('#more')).toHaveText('Play again');await shot(page,'freeze-end');await page.click('#more');expect((await ready(page,0)).hall).toBe(1);expect(errors).toEqual([])
})
