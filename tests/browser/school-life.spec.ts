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
 await page.waitForTimeout(1200)
 console.log('PORTRAIT_'+(await page.screenshot({type:'jpeg',quality:52})).toString('base64'))
 await page.setViewportSize({width:840,height:500})
 await page.waitForTimeout(400)
 console.log('WIDE_'+(await page.screenshot({type:'jpeg',quality:52})).toString('base64'))
 await page.setViewportSize({width:390,height:844})
 await page.tap('#start')
 const options=page.locator('#choices button')
 await expect(options).toHaveCount(3)
 await options.first().tap()
 if(await options.first().isDisabled()){
   await expect(page.locator('#status')).toHaveText('Try again!')
   await page.keyboard.press('2')
   if(await options.nth(1).isDisabled())await page.keyboard.press('3')
 }
 await expect(page.locator('#badge')).toContainText('★ 1')
 await expect(page.locator('#prompt')).toHaveText('Collect the stars!',{timeout:15000})
 await page.keyboard.press('ArrowRight')
 await page.tap('#pause')
 await expect(page.locator('dialog')).toBeVisible()
 await page.tap('#resume')
 await page.setViewportSize({width:1280,height:720})
 await expect(page.locator('#badge')).toContainText('2 / 46',{timeout:18000})
 console.log('PLAY_'+(await page.screenshot({type:'jpeg',quality:46})).toString('base64'))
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
 await page.selectOption('#route','3')
 await page.tap('#audio')
 await page.tap('#start')
 for(let i=1;i<=7;i++){
  await expect(page.locator('#badge')).toContainText(i+' / 7')
  for(const key of ['1','2','3'])await page.keyboard.press(key)
 }
 await expect(page.locator('dialog')).toContainText('7 deliveries')
 await page.tap('#resume')
 await expect(page.locator('#badge')).toContainText('1 / 7')
})
