import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import type {Match} from '../../games/match/rules'
// Derlenmiş site gerçek PHP ile açılır; bankada yalnız 2. sınıf 2. ünite onaylıdır.
// Bu oyunda WebGL yok; School Life için verilen yazılım-WebGL ayarları eski Chromium'da 2D çizimi kilitliyor.
test.use({launchOptions:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}})
const port=31000+Math.floor(Math.random()*9000),root=`http://127.0.0.1:${port}/`
type Game={match:Match;busy:boolean;trick():Promise<void>}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{
 dir=mkdtempSync(join(tmpdir(),'match-'))
 const unit=JSON.parse(readFileSync('bank/seed/grade-2.json','utf8')).units[1],items:Record<string,unknown>={}
 for(const [kind,list] of [['word',unit.words],['sentence',unit.sentences]] as const)for(const {id,...x} of list)items[id]={...x,kind,grade:2,unit:2,approved:true,deleted:false,at:1}
 writeFileSync(join(dir,'changes.json'),JSON.stringify({schema:1,rev:1,items,units:{}}))
 php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}})
 for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const ready=(page:Page)=>page.waitForFunction(()=>{const g=(window as unknown as {game:Game}).game;return g.match&&!g.busy},undefined,{timeout:20000})
const choose=(page:Page,name:string,value:string)=>page.locator(`input[name=${name}][value="${value}"] + span`).click()
const open=(page:Page,id:number)=>page.locator(`.clam[data-id="${id}"]`).click({force:true})

test('Match • phone: approved unit, two teams, a miss, the octopus, a whole board, chest and results',async({page})=>{
 test.setTimeout(150000)
 await page.setViewportSize({width:390,height:844})
 const errors=watch(page)
 await page.goto(root+'games/match/?test=1&grade=2&unit=2')
 await expect(page.locator('#units select').first()).toHaveValue('2')
 await expect(page.locator('#units select').nth(1)).toHaveValue('2')
 await expect(page.locator('#note')).toBeHidden()
 await choose(page,'players','teams');await choose(page,'mode','mix');await choose(page,'size','8')
 await shot(page,'match-1-menu')
 await page.click('#dive');await ready(page)
 await expect(page.locator('.clam')).toHaveCount(8)
 await expect(page.locator('#team0')).toHaveClass(/on/)
 // Pictures are ready before the first tap, and a browser's forced dark mode may not recolour the words.
 expect(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>/\/conch-/.test(r.name)))).toBe(true)
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme)).toMatch(/only/)
 // Wrong pair: both close and the turn passes.
 const [a,b]=await page.evaluate(()=>{const c=(window as unknown as {game:Game}).game.match.cards;return [c[0].id,c.find(x=>x.pair!==c[0].pair)!.id]})
 await open(page,a);await expect(page.locator(`.clam[data-id="${a}"]`)).toHaveClass(/up/)
 await open(page,b);await page.waitForTimeout(700)
 // The word is drawn, not coloured with CSS: there are dark pixels on the lid.
 const ink=await page.evaluate(()=>{const c=document.querySelector<HTMLCanvasElement>('.clam .face.en canvas')!,d=c.getContext('2d')!.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>200&&d[i]<40&&d[i+2]<90)n++;return n})
 expect(ink).toBeGreaterThan(100);await shot(page,'match-2-miss')
 await ready(page);await expect(page.locator('#team1')).toHaveClass(/on/)
 // Octo swaps two clams on the screen.
 const place=()=>page.evaluate(()=>(window as unknown as {game:Game}).game.match.cards.map(c=>c.slot))
 const before=await place()
 const swim=page.evaluate(()=>(window as unknown as {game:Game}).game.trick())
 await expect(page.locator('#octo')).toBeVisible();await swim
 expect((await place()).filter((s,i)=>s!==before[i])).toHaveLength(2)
 await expect(page.locator('#octo')).toBeHidden()
 // Sonar.
 await page.locator('#team1 .sonar').click();await expect(page.locator('.clam.peek').first()).toBeVisible();await ready(page)
 await expect(page.locator('#team1 .sonar')).toBeDisabled()
 for(let n=0;n<4;n++){
  const [x,y]=await page.evaluate(()=>{const m=(window as unknown as {game:Game}).game.match,c=m.closed[0];return [c.id,m.closed.find(d=>d.pair===c.pair&&d!==c)!.id]})
  await open(page,x);await open(page,y);await page.locator('#tray.pair').waitFor();if(!n){await page.waitForTimeout(400);await shot(page,'match-3-pair')}
  await page.waitForFunction(()=>!(window as unknown as {game:Game}).game.busy||document.body.dataset.screen!=='play',undefined,{timeout:20000})
 }
 // Each team opens the chest with one sentence.
 for(let t=0;t<2;t++){
  await expect(page.locator('#chest')).toBeVisible({timeout:20000})
  const tr=await page.locator('#lock-tr').textContent(),s=JSON.parse(readFileSync('bank/seed/grade-2.json','utf8')).units[1].sentences.find((x:{tr:string})=>x.tr===tr)
  for(const w of s.en.split(/\s+/))await page.locator('#tiles button:enabled',{hasText:new RegExp('^'+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$')}).first().click()
  await expect(page.locator('#lock-next')).toHaveText(t?'Finish':'Next team',{timeout:20000});if(!t)await shot(page,'match-4-chest')
  await page.click('#lock-next')
 }
 await expect(page.locator('#result')).toBeVisible();await expect(page.locator('#words li')).toHaveCount(4)
 await expect(page.locator('#result-title')).toHaveText('Blue team wins!')
 await page.waitForTimeout(600);await shot(page,'match-5-result')
 await page.click('#new-round');await ready(page);await expect(page.locator('.clam')).toHaveCount(8)
 expect(errors).toEqual([])
})

test('Match • smartboard: Octo takes its turn, everything stays on the screen',async({page})=>{
 test.setTimeout(90000)
 await page.setViewportSize({width:1920,height:1080})
 const errors=watch(page)
 await page.goto(root+'games/match/?world=0&test=1')
 await choose(page,'players','octo');await choose(page,'mode','pic');await choose(page,'size','24')
 await page.click('#dive');await ready(page)
 for(const box of await page.locator('.clam').evaluateAll(list=>list.map(n=>{const r=n.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}))){
  expect(box[0]).toBeGreaterThanOrEqual(0);expect(box[1]).toBeGreaterThanOrEqual(0);expect(box[2]).toBeLessThanOrEqual(1920);expect(box[3]).toBeLessThanOrEqual(1080)
 }
 const [a,b]=await page.evaluate(()=>{const c=(window as unknown as {game:Game}).game.match.cards;return [c[0].id,c.find(x=>x.pair!==c[0].pair)!.id]})
 await open(page,a);await open(page,b)
 await page.waitForFunction(()=>(window as unknown as {game:Game}).game.match.tries>=2,undefined,{timeout:30000})
 await shot(page,'match-6-octo')
 expect(errors).toEqual([])
})

test('Match • words without an emoji are shown with our own pictures',async({page})=>{
 await page.setViewportSize({width:1366,height:768})
 const errors=watch(page);await page.goto(root+'games/match/?test=1&grade=2&unit=2')
 await expect(page.locator('#units select').first()).toHaveValue('2')
 await choose(page,'mode','pic');await choose(page,'size','24');await page.click('#dive');await ready(page)
 const card=await page.evaluate(()=>{const c=(window as unknown as {game:Game}).game.match.cards.find(x=>x.face==='pic'&&x.word.picture?.startsWith('w:'));return c&&{id:c.id,en:c.word.en}})
 expect(card,'an own picture is on the board').toBeTruthy()
 await open(page,card!.id);await page.waitForTimeout(900)
 const face=page.locator(`.clam[data-id="${card!.id}"] .face.pic`)
 expect(await face.evaluate(e=>e.style.backgroundImage)).toMatch(/pictures\/words\//);await expect(face).toHaveText('')
 await shot(page,'match-own-picture');expect(errors).toEqual([])
})
test('Match • graphics quality: low uses the small pictures, the choice is remembered',async({page})=>{
 const errors=watch(page),sea=()=>page.locator('#sea').evaluate(n=>getComputedStyle(n).backgroundImage)
 await page.setViewportSize({width:1280,height:720})
 await page.goto(root+'games/match/?test=1&grade=2&unit=2')
 await page.click('#gear');await expect(page.locator('input[name=quality][value=auto]')).toBeChecked()
 await choose(page,'quality','high');expect(await sea()).toMatch(/sea-land-(?!s-)/);await expect(page.locator('#light')).toBeVisible()
 await shot(page,'match-7-quality')
 await choose(page,'quality','low');expect(await sea()).toContain('sea-land-s-');await expect(page.locator('#light')).toBeHidden()
 await page.click('#settings-ok');await page.reload()
 await expect(page.locator('html')).toHaveAttribute('data-quality','low')
 await choose(page,'size','8');await page.click('#dive');await ready(page)
 expect(await page.locator('.shell').first().evaluate(n=>(n as HTMLElement).style.backgroundImage)).toMatch(/clam-\w+-s-/)
 expect(errors).toEqual([])
})

test('Match • a unit without approved words says so; the front page opens the chosen unit',async({page})=>{
 await page.goto(root+'games/match/?grade=5&unit=3')
 await expect(page.locator('#note')).toContainText('Grade 5, Unit 3 has no approved words yet')
 await page.goto(root+'turkiye/2-sinif/2-unite/')
 await page.locator('a[href$="games/match/?grade=2&unit=2"]').click()
 await expect(page.locator('#units select').nth(1)).toHaveValue('2')
})

test('Match • without PHP it explains, and plays starter words only when asked',async({page})=>{
 await page.goto('/games/match/?world=0')
 await expect(page.locator('#closed')).toBeVisible()
 await page.click('#try-drafts')
 await expect(page.locator('#note')).toContainText('not approved')
 await expect(page.locator('#dive')).toBeVisible()
})
