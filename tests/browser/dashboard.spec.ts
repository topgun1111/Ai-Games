import {test,expect} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Yönetim paneli ve ziyaretçi sayacı, derlenmiş site ve gerçek PHP ile (docs/DASHBOARD.md).
const port=33000+Math.floor(Math.random()*7000),root=`http://127.0.0.1:${port}/`
const shot=async(page:import('@playwright/test').Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png'),fullPage:true})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{
 dir=mkdtempSync(join(tmpdir(),'panel-'))
 const days:Record<string,unknown>={}
 for(let i=1;i<200;i++){const v=20+(i*37)%90;days[new Date(Date.now()-i*864e5).toISOString().slice(0,10)]={visitors:v,views:v*3,hours:{10:v},pages:{'/games/taxi/':[v,v*200],'/games/snake/':[v>>1,v*90],'/':[v,0],'/index.php?sinif=4&unite=4':[5,0]},from:{'google.com':v-10,'':10},countries:{TR:v-5,DE:5},devices:{computer:v-9,phone:9}}}
 writeFileSync(join(dir,'visit-days.json'),JSON.stringify(days))
 php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}})
 for(let i=0;;i++){try{await fetch(root+'404.php');break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})

test('Dashboard • a visit is counted after the page has loaded, then shown behind the password',async({browser})=>{
 test.setTimeout(90000)
 const visitor=await browser.newContext({viewport:{width:390,height:844}}),page=await visitor.newPage(),errors:string[]=[]
 await visitor.addInitScript(()=>Object.defineProperty(Navigator.prototype,'webdriver',{get:()=>false}))
 page.on('console',m=>{if(/Content Security/i.test(m.text()))errors.push(m.text())})
 const sent=()=>page.waitForResponse(r=>r.url().endsWith('/home/visit.php'))
 for(const path of ['index.php','topics/telling-the-time/','games/match/']){
  const wait=sent();await page.goto(root+path);expect((await wait).status(),path).toBe(204)
  expect(await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.endsWith('visit.php')).every(r=>r.startTime>(performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming).loadEventStart))).toBe(true)
 }
 expect(errors).toEqual([]);expect(await visitor.cookies()).toEqual([])
 await page.waitForTimeout(1200);await page.goto('about:blank');await visitor.close()

 const teacher=await browser.newContext({viewport:{width:320,height:640}}),panel=await teacher.newPage()
 await panel.goto(root+'dashboard/');await expect(panel).toHaveURL(root+'bank/?next=visits')
 await panel.fill('#gate-password','teacher-123');await panel.click('#gate-button');await expect(panel).toHaveURL(root+'dashboard/')
 await panel.getByRole('link',{name:'Bugün'}).click()
 await expect(panel.locator('.tiles dd').first()).toHaveText('1');await expect(panel.locator('.tiles dd').nth(1)).toHaveText('3');await expect(panel.locator('.games')).toContainText('sn')
 for(const [w,h] of [[320,640],[390,844],[1280,900]] as const)for(const gun of [1,7,30,365]){
  await panel.setViewportSize({width:w,height:h});await panel.goto(root+`dashboard/?gun=${gun}`)
  expect(await panel.evaluate(()=>document.documentElement.scrollWidth-innerWidth),`${w} ${gun}`).toBeLessThanOrEqual(0);await shot(panel,`panel-${w}-${gun}`)
 }
 // Menü her bölümde aynıdır; şifre bir kez sorulur.
 for(const [name,url] of [['Kelime bankası','bank/'],['Dünya kelimeleri','bank/world.php'],['Fikirler','dashboard/ideas.php'],['Pinler','dashboard/pins.php'],['Botlar','dashboard/bots.php'],['Ziyaretçiler','dashboard/']] as const){
  await panel.locator('.panel').getByRole('link',{name}).click();await expect(panel).toHaveURL(root+url);await expect(panel.locator('.panel [aria-current]')).toHaveText(name);await shot(panel,'menu-'+name)
 }
 // Botlar sayfasından ana sayfaya dönülür; ana sayfanın ve sınıflar sayfasının altındaki simge paneli açar.
 await panel.goto(root+'dashboard/bots.php');await panel.getByRole('link',{name:'Ana sayfa'}).click();await expect(panel).toHaveURL(root)
 for(const [path,name] of [['','Teacher panel'],['turkiye/','Yönetim paneli']] as const){
  await panel.goto(root+path);const gear=panel.locator('footer').getByRole('link',{name});await expect(gear).toHaveText('');await shot(panel,'simge-'+(path?'turkiye':'ana'))
  await gear.click();await expect(panel).toHaveURL(root+'dashboard/')
 }
 await panel.goto(root+'bank/');await panel.getByRole('button',{name:'Çıkış'}).click();await expect(panel).toHaveURL(root+'bank/?next=visits');await expect(panel.locator('#gate-label')).toHaveText('Şifre')
 await teacher.close()
})
