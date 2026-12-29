import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
// Derlenmiş site gerçek PHP ile açılır. Yazılımla çizilen ekranda taksi yavaş gider; süreler bu yüzden uzundur.
test.use({launchOptions:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--autoplay-policy=no-user-gesture-required']}})
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
type Go='left'|'straight'|'right'
interface State{r:number;at:number;busy:boolean;playing:boolean;waiting:boolean;reversing:boolean;along:number;misses:number;team:number;owner:number[];turning:boolean;tips:number[];rides:number;line?:string;log:string[];move?:{kind:'go';go:Go}|{kind:'stop';stop:{after:boolean}}}
type Hook={taxi:{state:State;end():void}}
let php:ChildProcess
test.beforeAll(async()=>{php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore'});for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}})
test.afterAll(()=>{php?.kill()})
const state=(page:Page)=>page.evaluate(()=>(window as unknown as Hook).taxi.state)
const open=async(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(root+'games/taxi/?world=1&test=1');await expect(page.locator('#play')).toHaveText('Play',{timeout:90000});await page.waitForFunction(()=>'taxi' in window);return errors}

test('Taxi Town • phone: a wrong turn comes back, then the passenger arrives',async({page})=>{
 test.setTimeout(300000);await page.setViewportSize({width:390,height:700});const errors=await open(page)
 await page.click('#levels button:nth-child(2)');await page.click('#play');let wrong=false
 await expect.poll(async()=>{
  const s=await state(page);if(s.r>0||s.busy||!s.move)return s.r
  if(s.move.kind==='go'&&s.waiting){
   const go=s.move.go,other=(['left','straight','right'] as const).find(g=>g!==go);let pick:Go=go
   if(!wrong&&other&&await page.locator('#'+other).isVisible()){pick=other;wrong=true}
   await page.locator('#'+pick).click({force:true,timeout:5000}).catch(()=>{})
  }else if(s.move.kind==='stop'&&(s.move.stop.after?s.along>.03&&s.along<.45:s.along>.55))await page.locator('#halt').click({force:true,timeout:5000}).catch(()=>{})
  return (await state(page)).r},{timeout:270000,intervals:[150]}).toBe(1)
 const s=await state(page);expect(s.tips).toHaveLength(1);if(wrong)expect(s.tips[0]).toBeLessThan(3);expect(errors).toEqual([])
})
test('Taxi Town • two teams: every button is on the screen, result and home',async({page})=>{
 test.setTimeout(180000);await page.setViewportSize({width:740,height:360});const errors=await open(page)
 await page.click('#players button:nth-child(2)');await page.click('#levels button:nth-child(3)');await page.click('#play');await expect.poll(async()=>{const s=await state(page);return s.playing&&!s.busy},{timeout:90000}).toBe(true)
 expect((await state(page)).rides%2).toBe(0);expect(await page.locator('#line').textContent()).toMatch(/^Go straight, turn /)
 const out=await page.evaluate(()=>[...document.querySelectorAll<HTMLElement>('#ui button')].filter(e=>e.offsetParent).map(e=>({id:e.id,b:e.getBoundingClientRect()})).filter(({b})=>b.left<0||b.top<0||b.right>innerWidth||b.bottom>innerHeight).map(x=>x.id));expect(out).toEqual([])
 await page.evaluate(()=>(window as unknown as Hook).taxi.end());await expect(page.locator('#rtips .team')).toHaveCount(2);await page.click('#exit');await expect(page.locator('#title')).toBeVisible();expect(errors).toEqual([])
})
test('Taxi Town • "Stop here" obeyed at once is right, a mistake passes the turn, the sentence is written after two',async({page})=>{
 test.setTimeout(300000);await page.setViewportSize({width:520,height:340});await page.addInitScript(()=>localStorage.setItem('taxi-world',JSON.stringify({level:1,teams:true,quiet:true,sound:1})));const errors=await open(page);await page.click('#play');let wrong=0,early=false
 await expect.poll(async()=>{
  const s=await state(page);if(s.r>0||s.busy||!s.move)return s.r
  if(s.move.kind==='go'&&s.waiting){
   // Kasabanın köşesinde tek yol vardır: orada yanlış seçim yapılamaz, yolculuk hatasız biter.
   const go=s.move.go,shown=await page.evaluate(()=>['left','straight','right'].filter(x=>!document.getElementById(x)!.hidden));expect(shown).toContain(go)
   await expect(page.locator('#line')).toHaveText(wrong<2?/Listen…|Oops!/:s.line!)
   const other=shown.find(x=>x!==go);if(wrong<2&&other){await page.evaluate(id=>document.getElementById(id)!.click(),other);wrong++;expect((await state(page)).team).toBe(wrong%2)}
   else await page.evaluate(id=>document.getElementById(id)!.click(),go)
  }else if(s.move.kind==='stop'&&!early){early=true;expect(s.turning).toBe(true);await page.keyboard.press('Enter')}
  return (await state(page)).r},{timeout:270000,intervals:[100]}).toBe(1)
 const s=await state(page);expect(s.misses===2||s.misses===0).toBe(true);expect(s.log.filter(x=>x==='stop-'||x==='miss')).toEqual([]);expect(s.tips).toEqual([wrong?1:3]);expect(s.owner).toEqual([0]);expect(errors).toEqual([])
})
