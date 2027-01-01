import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Dünya sayfasından açılan oyunlar: Türkçe, sınıf ve ünite görünmez; kelimeler dünya havuzundan gelir. Gerçek PHP ile.
const port=30000+Math.floor(Math.random()*9000),root=`http://127.0.0.1:${port}/`
let php:ChildProcess,dir=''
const turkish=new Set<string>()
test.beforeAll(async()=>{
 dir=mkdtempSync(join(tmpdir(),'world-'));const items:Record<string,unknown>={}
 for(const grade of [2,5])for(const u of JSON.parse(readFileSync(`bank/seed/grade-${grade}.json`,'utf8')).units.slice(0,4))
  for(const kind of ['word','sentence'] as const)for(const x of u[kind+'s']){items[x.id]={...x,kind,grade,unit:u.unit,approved:true,deleted:false};turkish.add(x.tr)}
 writeFileSync(join(dir,'changes.json'),JSON.stringify({schema:1,rev:1,items,units:{}}))
 php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}})
 for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
async function english(page:Page){
 const text=await page.locator('body').innerText()
 expect(text).not.toMatch(/[ığşİĞŞçöüÇÖÜ]/);expect(text).not.toMatch(/\b(Grade|Unit)\b/i)
 for(const line of text.split('\n').map(x=>x.trim()))if(line.length>3&&/ = /.test(line))expect(turkish.has(line.split(' = ')[1]),line).toBe(false)
 expect(await page.locator('[lang=tr]:visible').count()).toBe(0)
}
const dialogs=async(page:Page,ids:string[])=>{for(const id of ids){await page.evaluate(id=>(document.getElementById(id) as HTMLDialogElement).showModal(),id);await expect(page.locator('#'+id)).toBeVisible();await english(page);await page.evaluate(id=>(document.getElementById(id) as HTMLDialogElement).close(),id)}}

test('World • Word Wheel asks for a level and stays in English',async({page})=>{
 await page.goto(root+'index.php');await page.locator('a[href="games/wheel/"]:not(.week)').click()
 await expect(page.getByLabel('Level').locator('option')).toHaveText(['1','2','3']);await english(page);await dialogs(page,['settings','how'])
 await page.getByLabel('Level').selectOption('2');await page.locator('#start').click()
 await expect(page.locator('#play')).toBeVisible({timeout:20000});await english(page)
})
test('World • Word Match has pictures and sound, no Turkish',async({page})=>{
 test.setTimeout(60000)
 await page.goto(root+'games/match/?world=1&test=1')
 await expect(page.getByLabel('Level')).toBeVisible();await english(page);await dialogs(page,['settings','how'])
 await expect(page.locator('input[name=mode][value=pic]')).toBeChecked()
 await page.locator('input[name=mode][value=mix]').check({force:true});await page.locator('#dive').click()
 await expect(page.locator('#play')).toBeVisible({timeout:20000})
 await page.waitForFunction(()=>!(window as unknown as {game:{busy:boolean}}).game.busy,undefined,{timeout:20000})
 type C={id:number;pair:number;face:string};const cards=await page.evaluate(()=>(window as unknown as {game:{match:{cards:C[]}}}).game.match.cards.map(({id,pair,face})=>({id,pair,face}))) as C[]
 expect(cards.some(c=>c.face==='tr')).toBe(false)
 await page.evaluate(()=>(window as unknown as {game:{results():void}}).game.results());await expect(page.locator('#words li').first()).toBeVisible();await english(page)
})
test('World • Word Snake has no Turkish choice and goes back to all games',async({page})=>{
 test.setTimeout(90000)
 await page.goto(root+'games/snake/?world=1&test=1&quality=low')
 await expect(page.locator('#menu')).toBeVisible({timeout:60000});await english(page);await dialogs(page,['settings-box','how-box'])
 await expect(page.locator('input[name=mode][value=pic]')).toBeChecked()
 await expect(page.locator('#home')).toHaveAttribute('href',/index\.php$/)
 await page.goto(root+'games/snake/?grade=2&unit=1&quality=low');await expect(page.locator('#home')).toHaveAttribute('href',/turkiye\/2-sinif\/1-unite\/$/)
})
test('World • Clock Town has levels only',async({page})=>{
 test.setTimeout(60000)
 await page.goto(root+'games/clock/?world=1&test=1');await expect(page.locator('#title')).toBeVisible({timeout:40000})
 await expect(page.locator('#levels button').first()).toBeVisible();await expect(page.locator('#unitbox')).toBeHidden();await english(page)
 await page.locator('#play').click();await expect(page.locator('#card')).toBeVisible();await english(page)
})
test('World • without ready words a game says so in English',async({page})=>{
 await page.route('**/world/words.json',r=>r.fulfill({json:{v:1,topics:[],words:[],sentences:[]}}))
 await page.goto(root+'games/wheel/?world=1');await expect(page.locator('#closed')).toContainText('Coming soon');await english(page)
})
test('World • the words come from the pool, never from the bank of the classes',async({page})=>{
 const asked:string[]=[];page.on('request',r=>asked.push(r.url()));
 await page.goto(root+'games/wheel/?world=1');await expect(page.getByLabel('Level')).toBeVisible();await page.locator('#start').click();await expect(page.locator('#play')).toBeVisible({timeout:20000})
 expect(asked.some(u=>u.includes('bank/world/words.json'))).toBe(true);expect(asked.some(u=>/api\.php\?(list|grade)|bank\/seed|bank\/pictures\//.test(u))).toBe(false)
})
