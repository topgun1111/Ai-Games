import {test,expect} from '@playwright/test'
test.use({hasTouch:true,viewport:{width:390,height:844}})
test('School Life • portrait, retries, keyboard, steering and pause',async({page})=>{
 test.setTimeout(60000);const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto('/games/school-life/')
 await expect(page.locator('#start')).toBeVisible()
 const gl=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))
 if(gl)await expect(page.locator('#quality')).not.toHaveText('2D')
 await page.tap('#audio')
 await expect(page.locator('#audio')).toHaveText('FX')
 await page.selectOption('#pace','easy')
 await page.tap('#start')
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
 await expect(page.locator('dialog')).toContainText('1 / 46')
 await page.tap('#resume')
 await page.setViewportSize({width:1280,height:720})
 await expect(page.locator('#status')).toContainText('Choose a gate',{timeout:30000})
 expect(errors).toEqual([])
})
test('School Life • no WebGL, short route and replay',async({page})=>{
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
 await page.selectOption('#route','3')
 await page.tap('#start')
 const end=page.locator('dialog'),status=page.locator('#status')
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
 await page.selectOption('#pace','turbo')
 await page.tap('#start')
 await page.waitForTimeout(500)
 for(const key of ['1','2','3'])await page.keyboard.press(key)
 await expect(page.locator('#choices')).toHaveClass('drive')
 await page.keyboard.press('ArrowUp')
 await expect(page.locator('#status')).toContainText('Choose a gate',{timeout:20000})
 await expect(page.locator('#badge')).toContainText('1 / 46')
 expect(errors).toEqual([])
})
