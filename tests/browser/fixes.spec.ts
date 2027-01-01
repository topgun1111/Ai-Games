import {test,expect} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Bütün oyunlarda aynı olması gerekenler: oyun listesine dönüş ve ses kapalıyken de yapılabilen görev (AG-054).
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
let php:ChildProcess,dir=''
test.beforeAll(async()=>{dir=mkdtempSync(join(tmpdir(),'fix-'));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const inside=(l:import('@playwright/test').Locator)=>l.evaluate(e=>{const b=e.getBoundingClientRect(),t=document.elementFromPoint(b.left+b.width/2,b.top+b.height/2);return b.left>=0&&b.top>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&!!t&&e.contains(t)})
for(const [game,search,to] of [['wheel','',''],['clock','',''],['clock','world=1',''],['match','world=1',''],['wheel','world=1',''],['echo','world=1',''],['freeze','world=1',''],['champions','world=1',''],['paper-book','world=1',''],['wheel','grade=2&unit=1','turkiye/2-sinif/1-unite/'],['clock','grade=4&unit=5','turkiye/4-sinif/5-unite/'],['school-life','grade=2&unit=1','turkiye/2-sinif/1-unite/']] as const)
 test(`${game} • back to the games list (${search})`,async({page})=>{
  test.setTimeout(150000);await page.setViewportSize({width:360,height:640});await page.goto(root+`games/${game}/?${search}`);const site=page.locator('#site');await expect(site).toBeVisible({timeout:90000});await expect.poll(()=>inside(site),{timeout:30000}).toBe(true)
  if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,`back-${game}.png`)})
  await page.setViewportSize({width:844,height:390});await expect.poll(()=>inside(site)).toBe(true);await site.click();await expect(page).toHaveURL(root+(to||'index.php'))
 })
for(const [game,key] of [['clock','clock-town'],['crane','crane-master-world'],['detective','little-detective-world'],['food-truck','food-truck-world'],['luggage','lost-luggage-world'],['monster','monster-lab-world'],['moving','moving-day-world'],['train','sentence-train-world']] as const)
 test(`${game} • listening only, but the sound is off: the task can be read`,async({page})=>{
  test.setTimeout(180000);await page.setViewportSize({width:900,height:600});await page.addInitScript(([k])=>{if(!localStorage.getItem(k))localStorage.setItem(k,JSON.stringify({sound:1,listen:true,quality:'low'}))},[key])
  await page.goto(root+`games/${game}/?world=1&test=1`);await expect(page.locator('#play')).toBeVisible({timeout:90000});await page.click('#play');const line=page.locator('#line'),pics=page.locator('#pics')
  if(game==='train'){await expect(page.locator('#card')).toBeVisible({timeout:60000});await expect(pics).toBeHidden();await page.click('#sound');await expect(pics).toBeVisible()}
  else{await expect(line).toHaveText('Listen!',{timeout:90000});await page.click('#sound');await expect(line).toHaveText(/\w+ \w+.*[.!?]$/)}
  // Baştan sessiz açılınca da görev yazılı gelir.
  await page.reload();await expect(page.locator('#play')).toBeVisible({timeout:90000});await page.click('#play');if(game==='train')await expect(pics).toBeVisible({timeout:60000});else{await page.waitForTimeout(6000);await expect(line).not.toHaveText('Listen!')}
 })
test('cowboy • with the sound off the number to hear is written',async({page})=>{
 test.setTimeout(150000);await page.addInitScript(()=>localStorage.setItem('cowboy-numbers',JSON.stringify({sound:0})));await page.goto(root+'games/cowboy/?world=1&test=1');await page.locator('#start').click({timeout:90000});await expect(page.locator('#text')).toHaveText('Hit the number!');await expect(page.locator('#big')).toHaveText(/^[a-z-]+$/)
})
