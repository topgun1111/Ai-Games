import {test,expect} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test.use({hasTouch:true,viewport:{width:390,height:844}})
test('School Life • portrait, retries, keyboard, steering and pause',async({page})=>{
 test.setTimeout(60000);const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('/games/school-life/')
 await expect(page.locator('#play')).toBeVisible()
 const gl=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))
 if(gl)await expect(page.locator('#quality')).not.toHaveText('2D')
 await page.tap('#audio')
 await expect(page.locator('#audio')).toHaveText('FX')
 await page.tap('#play')
 // Only the first chapter and the tour are open at the start.
 await expect(page.locator('.chapter:disabled')).toHaveCount(4)
 await page.selectOption('#pace','easy')
 await page.tap('[data-route="0"]')
 const options=page.locator('#choices button')
 await expect(options).toHaveCount(3)
 await expect(page.locator('#badge')).toContainText('0 / 46')
 // Answers open once the gates are on screen.
 await page.waitForTimeout(600)
 await options.first().tap()
 if(await options.first().isDisabled()){
   await expect(page.locator('#status')).toHaveText('Try again!')
   await page.keyboard.press('2')
   if(await options.nth(1).isDisabled())await page.keyboard.press('3')
 }
 await expect(page.locator('#badge')).toContainText('1 / 46')
 await expect(page.locator('#choices')).toHaveClass('drive',{timeout:15000})
 // Steer by keyboard and by tapping a lane; a tap on the current lane jumps.
 for(let i=0;i<2;i++)await page.keyboard.press('ArrowLeft')
 await expect(options.first()).toContainText('Jump')
 await options.nth(1).tap()
 await expect(options.nth(1)).toContainText('Jump')
 await page.tap('#pause')
 await expect(page.locator('#panel')).toContainText('1 / 46')
 await page.tap('#resume')
 await page.setViewportSize({width:1280,height:720})
 await expect(page.locator('#status')).toContainText('Choose a gate',{timeout:30000})
 expect(errors).toEqual([])
})
test('School Life • no WebGL, short route and replay',async({page})=>{
 test.setTimeout(90000)
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.addInitScript(()=>{
  const old=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,id:string,...args:unknown[]){
   return id.includes('webgl')?null:Reflect.apply(old,this,[id,...args])
  } as typeof old
 })
 await page.goto('/games/school-life/')
 await expect(page.locator('#quality')).toHaveText('2D')
 // Reduced motion starts without driving, but driving can still be chosen.
 await expect(page.locator('#pace')).toHaveValue('quiz')
 await page.tap('#play')
 await page.check('#open-all')
 await page.tap('[data-route="3"]')
 const end=page.locator('#panel'),status=page.locator('#status')
 for(let i=0;i<14&&!await end.isVisible();i++){
  await expect(status).toHaveText('Choose a gate • 1   2   3')
  for(const key of ['1','2','3'])await page.keyboard.press(key)
  await expect(status).toContainText('Well done!')
  await expect.poll(async()=>await end.isVisible()||(await status.textContent())?.startsWith('Choose')).toBe(true)
 }
 await expect(end).toContainText('/ 7 correct on the first try')
 await page.tap('#resume')
 await expect(page.locator('#badge')).toContainText('0 / 7')
})
test('School Life • driving also works without WebGL',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{
  const old=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,id:string,...args:unknown[]){
   return id.includes('webgl')?null:Reflect.apply(old,this,[id,...args])
  } as typeof old
 })
 await page.goto('/games/school-life/')
 await page.tap('#play')
 await page.selectOption('#pace','turbo')
 await page.tap('[data-route="0"]')
 await page.waitForTimeout(500)
 for(const key of ['1','2','3'])await page.keyboard.press(key)
 await expect(page.locator('#choices')).toHaveClass('drive')
 await page.keyboard.press('ArrowUp')
 await expect(page.locator('#status')).toContainText('Choose a gate',{timeout:20000})
 await expect(page.locator('#badge')).toContainText('1 / 46')
 expect(errors).toEqual([])
})

test('School Life • progress is saved, opens the next chapter and can be reset',async({page})=>{
 test.setTimeout(90000)
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.goto('/games/school-life/')
 await page.tap('#play');await page.tap('[data-route="1"]')
 const end=page.locator('#panel'),status=page.locator('#status')
 for(let i=0;i<17&&!await end.isVisible();i++){
  await expect(status).toHaveText('Choose a gate • 1   2   3')
  for(const key of ['1','2','3'])await page.keyboard.press(key)
  await expect.poll(async()=>await end.isVisible()||(await status.textContent())?.startsWith('Choose')).toBe(true)
 }
 await expect(end).toContainText('School Street complete!')
 await expect(end).toContainText('New chapter open: Inside the School')
 await page.reload();await page.tap('#play')
 await expect(page.locator('[data-route="2"]')).toBeEnabled()
 await expect(page.locator('[data-route="3"]')).toBeDisabled()
 await page.tap('#reset');await page.tap('#clear')
 await expect(page.locator('[data-route="2"]')).toBeDisabled()
 await expect(page.locator('#wallet')).toHaveText('★ 0')
})
test('School Life • damaged saved data does not break the game, and unlocked items can be worn',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>localStorage.setItem('schoolyard-express','{"total":150.7,"chapters":[9,"x"],"kart":"gold","hat":"<b>"}'))
 await page.goto('/games/school-life/')
 await page.tap('#open-garage')
 await expect(page.locator('[data-item="gold"]')).toBeDisabled()
 await expect(page.locator('[data-item="red"]')).toHaveClass('chosen')
 await page.tap('[data-item="blue"]');await page.tap('[data-item="cap"]')
 await expect(page.locator('[data-item="blue"]')).toHaveClass('chosen')
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('schoolyard-express')!))).toMatchObject({total:150,units:{'2-1':[3,0,0,0,0]},kart:'blue',hat:'cap'})
 expect(errors).toEqual([])
})
test('School Life • two teams race on one screen',async({page})=>{
 test.setTimeout(90000)
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await page.setViewportSize({width:1280,height:720})
 await page.goto('/games/school-life/')
 await page.tap('#open-teams');await page.selectOption('#goal','5');await page.tap('[data-route="4"]')
 const end=page.locator('#panel'),red=page.locator('.t0'),blue=page.locator('.t1')
 await expect(blue.locator('em')).toHaveText('0 / 5')
 // Red answers until it wins; a wrong answer makes the team wait two seconds.
 for(let i=0;i<60&&!await end.isVisible();i++){
  const b=red.locator('button:not(.bad):not(.right)')
  if(await b.count()===3||await red.locator('.bad').count()&&!await red.locator('.right').count())await b.first().tap({timeout:1500}).catch(()=>{})
  await page.waitForTimeout(400)
 }
 await expect(end).toContainText('Red team wins!',{timeout:15000})
 await page.tap('#resume');await expect(red.locator('em')).toHaveText('0 / 5')
 expect(errors).toEqual([])
})
test('School Life • questions are read by the recorded voice',async({page})=>{
 // Count what really reaches the speakers' graph, and make sure the device voice is not used.
 await page.addInitScript(()=>{
  const w=window as unknown as {clips:number[];device:number};w.clips=[];w.device=0
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...a){if(this.buffer&&this.buffer.duration>.3)w.clips.push(this.buffer.duration);return start.apply(this,a as [])}
  if(window.speechSynthesis)window.speechSynthesis.speak=()=>{w.device++}
 })
 const pack=page.waitForResponse(r=>/voices\/g2u1-\w+\.mp3/.test(r.url()))
 await page.goto('/games/school-life/')
 expect((await pack).status()).toBe(200)
 await page.tap('#play')
 await page.check('#open-all')
 await page.selectOption('#pace','quiz')
 await page.locator('.chapter[data-route="5"]').tap()
 await expect.poll(()=>page.evaluate(()=>(window as unknown as {clips:number[]}).clips.length),{timeout:15000}).toBeGreaterThan(0)
 const got=await page.evaluate(()=>{const w=window as unknown as {clips:number[];device:number};return [w.clips[0],w.device]})
 expect(got[0]).toBeGreaterThan(.4)
 expect(got[0]).toBeLessThan(4)
 expect(got[1]).toBe(0)
})

// The built site on real PHP: only grade 3 unit 1 and the words of grade 2 unit 2 are approved.
test.describe('School Life • word bank',()=>{
 const port=21000+Math.floor(Math.random()*9000),root=`http://127.0.0.1:${port}/games/school-life/`
 const seed=(g:number)=>JSON.parse(readFileSync(`bank/seed/grade-${g}.json`,'utf8')).units
 const shot=async(page:import('@playwright/test').Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
 let php:ChildProcess,dir=''
 const approve=(units:[number,number,boolean][])=>{
  const items:Record<string,unknown>={}
  for(const [g,n,talk] of units){
   const u=seed(g)[n-1]
   for(const [kind,list] of [['word',u.words],['sentence',talk?u.sentences:[]]] as const)for(const {id,...x} of list)items[id]={...x,kind,grade:g,unit:n,approved:true,deleted:false,at:1}
  }
  writeFileSync(join(dir,'changes.json'),JSON.stringify({schema:1,rev:Date.now(),items,units:{}}))
 }
 test.beforeAll(async()=>{
  dir=mkdtempSync(join(tmpdir(),'school-life-'));approve([[3,1,true],[2,2,false]])
  php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}})
  for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
 })
 test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})

 test('plays the chosen unit with its own words, voices and progress',async({page})=>{
  test.setTimeout(120000)
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
  await page.emulateMedia({reducedMotion:'reduce'})
  const pack=page.waitForResponse(r=>/voices\/g3u1-\w+\.mp3/.test(r.url()))
  await page.goto(root+'?grade=3&unit=1')
  await expect(page.locator('#badge')).toHaveText('GRADE 3 • UNIT 1')
  await expect(page.locator('#unit-name')).toHaveText('School Life')
  expect((await pack).ok()).toBe(true)
  await page.tap('#play');await expect(page.locator('#note')).toBeHidden()
  const cards=page.locator('.chapter')
  await expect(cards).toHaveCount(6);await expect(cards.nth(1)).toContainText(/Months • 10 of \d+ cards/)
  await shot(page,'sl-1-map-phone')
  // Scrolled cards stay below the badge and the tool buttons, on phones and on the smartboard.
  for(const [width,height] of [[390,640],[800,360],[1920,1080]]){
   await page.setViewportSize({width,height})
   const gap=await page.evaluate(()=>{const m=document.getElementById('map')!;m.scrollTop=9999;const low=Math.max(...['badge','quality','full'].map(id=>document.getElementById(id)!.getBoundingClientRect().bottom));return m.getBoundingClientRect().top-low})
   expect(gap,`${width}x${height}`).toBeGreaterThanOrEqual(0);await shot(page,`sl-8-scroll-${width}`)
   await page.locator('#reset').click({trial:true});await page.evaluate(()=>{document.getElementById('map')!.scrollTop=0})
  }
  await page.setViewportSize({width:390,height:844})
  await page.check('#open-all');await page.tap('[data-route="2"]')
  const unit=seed(3)[0],known=new Set(unit.words.flatMap((w:{en:string;tr:string})=>[w.en,w.tr])),end=page.locator('#panel'),status=page.locator('#status')
  for(let i=0;i<20&&!await end.isVisible();i++){
   await expect(status).toHaveText('Choose a gate • 1   2   3')
   expect(known).toContain(await page.locator('#prompt').textContent())
   if(!i)await shot(page,'sl-2-question-phone')
   for(const key of ['1','2','3'])await page.keyboard.press(key)
   await expect.poll(async()=>await end.isVisible()||(await status.textContent())?.startsWith('Choose')).toBe(true)
  }
  await expect(end).toContainText('/ 10 correct on the first try')
  await page.tap('#back')
  await expect(page.locator('[data-route="2"] .pips .on').first()).toBeVisible()
  // Another unit has its own medals and only the chapters it has words for.
  await page.locator('#units select').first().selectOption('2')
  await expect(page.locator('#badge')).toHaveText('GRADE 2 • UNIT 2')
  await expect(cards).toHaveCount(5);await expect(page.locator('.pips .on')).toHaveCount(0)
  await expect(page.locator('[data-route="5"]')).toHaveCount(0)
  await expect(page.locator('#units select').nth(1).locator('option[disabled]',{hasText:'School Life'})).toHaveCount(1)
  // The unit played last opens next time.
  await page.goto(root);await expect(page.locator('#badge')).toHaveText('GRADE 2 • UNIT 2')
  await expect(page.locator('#unit-name')).toHaveText('Classroom Life')
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('schoolyard-express')!).units['3-1'][1])).toBeGreaterThan(0)
  expect(errors).toEqual([])
 })

 test('smartboard: drives with bank sentences, and two teams use the chosen unit',async({page})=>{
  test.setTimeout(120000)
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
  await page.setViewportSize({width:1920,height:1080})
  await page.goto(root+'?grade=3&unit=1')
  await page.tap('#play');await page.check('#open-all');await shot(page,'sl-3-map-board')
  await page.selectOption('#pace','turbo');await page.tap('[data-route="5"]')
  await page.waitForTimeout(1600);await shot(page,'sl-4-sentence-board')
  // Without a graphics card a full-size board draws in slow motion; drive on a small screen.
  await page.setViewportSize({width:640,height:480})
  for(const key of ['1','2','3'])await page.keyboard.press(key)
  await expect(page.locator('#choices')).toHaveClass(/drive/,{timeout:20000})
  await expect(page.locator('#status')).toContainText('Choose a gate',{timeout:40000})
  await page.tap('#pause');await expect(page.locator('#panel')).toContainText('Let’s talk • 1 / 10')
  await page.tap('#back');await page.locator('.back').first().tap()
  await page.setViewportSize({width:1920,height:1080})
  await page.tap('#open-teams');await page.tap('[data-route="1"]')
  await expect(page.locator('.t1 em')).toHaveText('0 / 10');await shot(page,'sl-5-teams-board')
  const words=seed(3)[0].words.flatMap((w:{en:string;tr:string})=>[w.en,w.tr])
  expect(words).toContain(await page.locator('.t0 p').textContent())
  expect(errors).toEqual([])
 })

 test('says so when the unit in the link, or the whole bank, is not approved',async({page})=>{
  await page.goto(root+'?grade=5&unit=3');await page.tap('#play')
  await expect(page.locator('#note')).toContainText('5. sınıf 3. ünitede onaylı kelime yok')
  approve([])
  try{
   await page.goto(root+'?grade=5&unit=3');await page.tap('#play')
   await expect(page.locator('#note')).toContainText('onaylı ünite yok')
   await expect(page.locator('#badge')).toHaveText('GRADE 2 • UNIT 1')
   await expect(page.locator('[data-route="0"]')).toContainText('46 cards')
   await shot(page,'sl-6-starter-phone')
   await page.tap('#note-act')
   await expect(page.locator('#badge')).toHaveText('GRADE 5 • UNIT 3')
   await expect(page.locator('#note')).toContainText('Önizleme')
   await expect(page.locator('.chapter')).toHaveCount(6)
  }finally{approve([[3,1,true],[2,2,false]])}
 })
})
