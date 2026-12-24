import {test,expect} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync,readdirSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Derlenmiş ana sayfa gerçek PHP ile: herkes için oyunlar; Türkiye düğmesi -> sınıf -> ünite -> oyun.
const port=41000+Math.floor(Math.random()*9000),root=`http://127.0.0.1:${port}/`
let php:ChildProcess,dir=''
test.beforeAll(async()=>{
 dir=mkdtempSync(join(tmpdir(),'home-'))
 php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}})
 for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
for(const [name,width,height] of [['small phone',320,640],['phone',390,844],['smartboard',1920,1080]] as const)
 test(`Home • ${name}: world games, then grade, unit, game previews`,async({page})=>{
  await page.setViewportSize({width,height})
  const missing:string[]=[];page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(r.url())})
  const fits=async()=>{
   await page.waitForLoadState('load')
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
   expect(await page.evaluate(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0))).toBe(true)
  }
  await page.goto(root+'index.php')
  const open=readdirSync('games').filter(g=>JSON.parse(readFileSync(`games/${g}/game.json`,'utf8')).world)
  await expect(page.locator('.games img')).toHaveCount(open.length);await fits()
  for(const g of open)await expect(page.locator(`a[href="games/${g}/?world=1"]`)).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang','en')
  expect(await page.locator('body').innerText()).not.toMatch(/Oyna|\bGrade\b|\bUnit\b/)
  await page.getByRole('link',{name:/Türkiye/}).click()
  await expect(page.locator('.covers a')).toHaveCount(5);await fits()
  await page.getByRole('link',{name:'3. Sınıf'}).click()
  await expect(page.locator('.units li')).toHaveCount(6);await fits()
  await page.getByRole('link',{name:/Family Life/}).click()
  await expect(page.locator('.games img')).toHaveCount(readdirSync('games').filter(g=>(JSON.parse(readFileSync(`games/${g}/game.json`,'utf8')).units??[]).some((u:{grade:number;unit:number})=>u.grade===3&&u.unit===4)).length);await fits()
  await expect(page.getByRole('link',{name:/Word Match/})).toHaveAttribute('href','games/match/?grade=3&unit=4')
  await expect(page.getByRole('link',{name:/Word Wheel/})).toHaveAttribute('href','games/wheel/?grade=3&unit=4')
  await page.getByRole('link',{name:'3. Sınıf',exact:true}).click()
  await expect(page.locator('.units')).toBeVisible()
  await page.getByRole('link',{name:'Sınıflar',exact:true}).click()
  await page.getByRole('link',{name:'All games'}).click()
  await expect(page.getByRole('heading',{level:1})).toHaveText('English Games')
  expect(missing).toEqual([])
 })
