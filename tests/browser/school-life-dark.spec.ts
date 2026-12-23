import {test,expect} from '@playwright/test'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
// Some phone browsers recolour CSS in dark mode and ignore the page's wish; the end of the road must stay bright.
test.use({hasTouch:true,viewport:{width:390,height:760},launchOptions:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader','--blink-settings=forceDarkModeEnabled=true']}})
test('School Life • forced dark mode: the far end of the school hall stays light',async({page})=>{
 test.setTimeout(90000)
 await page.goto('/games/school-life/')
 await page.evaluate(()=>{document.querySelector('meta[name=color-scheme]')?.remove();document.documentElement.style.colorScheme='normal'})
 await page.tap('#play');await page.check('#open-all');await page.selectOption('#pace','fast');await page.tap('[data-route="2"]')
 await expect(page.locator('#choices button')).toHaveCount(3);await page.waitForTimeout(3500)
 const png=await page.screenshot();if(process.env.SHOTS)writeFileSync(join(process.env.SHOTS,'sl-7-dark.png'),png)
 const look=await page.evaluate(async src=>{
  const i=new Image();i.src=src;await i.decode();const c=document.createElement('canvas');c.width=i.width;c.height=i.height
  const x=c.getContext('2d')!;x.drawImage(i,0,0)
  const at=(X:number,Y:number)=>[...x.getImageData(X,Y,1,1).data].slice(0,3)
  const b=document.querySelector('#choices button')!.getBoundingClientRect()
  return {hall:at(i.width/2,Math.round(i.height*.29)),button:at(Math.round(b.left+14),Math.round(b.bottom-24))}
 },'data:image/png;base64,'+png.toString('base64'))
 expect(Math.max(...look.button),'dark mode is on in this test').toBeLessThan(90)
 expect(Math.min(...look.hall)).toBeGreaterThan(150)
})
