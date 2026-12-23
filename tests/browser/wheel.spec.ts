import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {SLICES,type Game as Rules,type Quiz} from '../../games/wheel/rules'
// Derlenmiş site gerçek PHP ile açılır; bankada 2. sınıf 2. ve 5. sınıf 1. ünite onaylıdır.
test.use({launchOptions:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}})
const port=31000+Math.floor(Math.random()*9000),root=`http://127.0.0.1:${port}/`
type Hook={game:{rules:Rules;quiz:Quiz|null;busy:boolean;force(i:number):void}}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{
 dir=mkdtempSync(join(tmpdir(),'wheel-'))
 const items:Record<string,unknown>={}
 for(const [grade,n] of [[2,2],[5,1]] as const){const unit=JSON.parse(readFileSync(`bank/seed/grade-${grade}.json`,'utf8')).units[n-1]
  for(const [kind,list] of [['word',unit.words],['sentence',unit.sentences]] as const)for(const {id,...x} of list)items[id]={...x,kind,grade,unit:n,approved:true,deleted:false,at:1}}
 writeFileSync(join(dir,'changes.json'),JSON.stringify({schema:1,rev:1,items,units:{}}))
 php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}})
 for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const choose=(page:Page,name:string,value:string)=>page.locator(`input[name=${name}][value="${value}"] + span`).click()
const slice=(what:number|string)=>SLICES.findIndex(s=>s.kind===what||'points' in s&&s.points===what)
const spin=async(page:Page,what:number|string)=>{await expect(page.locator('#spin')).toBeEnabled({timeout:20000});await page.evaluate(i=>(window as unknown as Hook).game.force(i),slice(what));await page.locator('#spin').click({force:true})}
const right=(page:Page)=>page.evaluate(()=>(window as unknown as Hook).game.quiz!.answer)
const scores=(page:Page)=>page.evaluate(()=>[...(window as unknown as Hook).game.rules.scores])
/** Seçenek ekranın içinde ve yazısı kutusuna sığıyor mu? */
const fits=async(page:Page)=>expect(await page.evaluate(()=>[...document.querySelectorAll<HTMLElement>('.option')].every(o=>{const r=o.getBoundingClientRect();return r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&[...o.children].every(c=>{const k=c.getBoundingClientRect();return c.scrollWidth<=c.clientWidth+1&&k.top>=r.top-1&&k.bottom<=r.bottom+1})}))).toBe(true)

test('Wheel • phone: question, bonus, wrong answer, bankrupt, lose a turn, results',async({page})=>{
 test.setTimeout(150000)
 await page.setViewportSize({width:390,height:844});const errors=watch(page)
 await page.goto(root+'games/wheel/?test=1&grade=2&unit=2')
 await expect(page.locator('#units select').nth(1)).toHaveValue('2');await expect(page.locator('#note')).toBeHidden()
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme)).toMatch(/only/)
 await choose(page,'mode','pictures');await choose(page,'rounds','4');await shot(page,'wheel-1-menu')
 await page.click('#start');await expect(page.locator('#spin')).toBeEnabled({timeout:20000});await expect(page.locator('.team')).toHaveCount(2);await shot(page,'wheel-2-play')
 // Doğru cevap puanı verir, sıra karşı takıma geçer.
 await spin(page,700);await expect(page.locator('#quiz')).toBeVisible({timeout:20000});await page.waitForTimeout(500);await fits(page);await shot(page,'wheel-3-picture')
 await page.locator('.option').nth(await right(page)).click();await expect(page.locator('.option.yes')).toBeVisible()
 await expect(page.locator('#team1')).toHaveClass(/on/,{timeout:20000});expect(await scores(page)).toEqual([700,0])
 // Yanlış cevap doğruyu gösterir ve düğmeyi bekler.
 await spin(page,400);await expect(page.locator('#quiz')).toBeVisible({timeout:20000});await page.locator('.option').nth((await right(page)+1)%4).click()
 await expect(page.locator('.option.no')).toBeVisible();await page.waitForTimeout(400);await shot(page,'wheel-4-wrong');await page.click('#next')
 await expect(page.locator('#team0')).toHaveClass(/on/);expect(await scores(page)).toEqual([700,0])
 // BONUS ikiye katlar ve sıra aynı takımda kalır; sonra BANKRUPT hepsini siler.
 await spin(page,'bonus');await expect(page.locator('#spin')).toBeEnabled({timeout:20000});expect(await scores(page)).toEqual([1400,0]);await expect(page.locator('#team0')).toHaveClass(/on/)
 await spin(page,'bankrupt');await expect(page.locator('#flash')).toHaveClass('bad',{timeout:20000});await expect(page.locator('#team1')).toHaveClass(/on/,{timeout:20000});expect(await scores(page)).toEqual([0,0])
 await spin(page,'lose');await expect(page.locator('#team0')).toHaveClass(/on/,{timeout:20000})
 for(let i=0;i<4;i++){await spin(page,1000);await expect(page.locator('#quiz')).toBeVisible({timeout:20000});await page.locator('.option').nth(await right(page)).click();await expect(page.locator('#quiz')).toBeHidden({timeout:20000})}
 await expect(page.locator('#result')).toBeVisible({timeout:20000});await expect(page.locator('#result-title')).toHaveText(/draw/);await expect(page.locator('#words li')).toHaveCount(1);await page.waitForTimeout(500);await shot(page,'wheel-5-result')
 await page.click('#again');await expect(page.locator('#spin')).toBeEnabled({timeout:20000});expect(await scores(page)).toEqual([0,0])
 await page.click('#home');await expect(page.locator('#menu')).toBeVisible()
 // Kapalı ünite uyarır; adında öğrenci bilgisi olan bir şey saklanmaz.
 expect(Object.keys(JSON.parse(await page.evaluate(()=>localStorage.getItem('word-wheel')!))).sort()).toEqual(['found','mode','quality','rounds','sound','teams','timer'])
 await page.goto(root+'games/wheel/?grade=3&unit=1');await expect(page.locator('#note')).toBeVisible();expect(errors).toEqual([])
})

test('Wheel • smartboard 1366x768: four teams, every kind of question fits, timer',async({page})=>{
 test.setTimeout(150000)
 await page.setViewportSize({width:1366,height:768});const errors=watch(page)
 await page.goto(root+'games/wheel/?test=1&grade=5&unit=1')
 await choose(page,'teams','4');await choose(page,'rounds','10');await choose(page,'timer','20');await shot(page,'wheel-6-menu')
 await page.click('#start');await expect(page.locator('#spin')).toBeEnabled({timeout:20000});await page.waitForTimeout(400);await shot(page,'wheel-7-play')
 const seen=new Set<string>()
 for(let i=0;i<12;i++){
  await spin(page,1500);await expect(page.locator('#quiz')).toBeVisible({timeout:20000});await page.waitForTimeout(450)
  const kind=await page.evaluate(()=>(window as unknown as Hook).game.quiz!.kind);if(!seen.has(kind)){seen.add(kind);await shot(page,'wheel-8-'+kind)}
  await fits(page)
  await page.locator('.option').nth(await right(page)).click();await expect(page.locator('#quiz')).toBeHidden({timeout:20000})
 }
 expect(seen.size).toBeGreaterThanOrEqual(4);expect(await scores(page)).toEqual([4500,4500,4500,4500]);expect(errors).toEqual([])
})
