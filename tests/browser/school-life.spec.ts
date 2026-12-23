import {test,expect} from '@playwright/test'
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
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('schoolyard-express')!))).toMatchObject({total:150,chapters:[3,0,0,0,0],kart:'blue',hat:'cap'})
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
