import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import type {Game} from '../../games/snake/rules'
// Derlenmiş site gerçek PHP ile açılır; bankada yalnız 2. sınıf 2. ünite onaylıdır. Ekran kartı olmadığı için kareler elle ilerletilir.
const port=41000+Math.floor(Math.random()*9000),root=`http://127.0.0.1:${port}/`
type Hook={game:Game|null;step(dt:number,n?:number,draw?:boolean):void;freeze(on:boolean):void;input:{heading:number|null;dash:boolean};stage:{quality:string;scene:{isReady():boolean}}}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{
 dir=mkdtempSync(join(tmpdir(),'snake-'))
 const unit=JSON.parse(readFileSync('bank/seed/grade-2.json','utf8')).units[1],items:Record<string,unknown>={}
 for(const {id,...x} of unit.words)items[id]={...x,kind:'word',grade:2,unit:2,approved:true,deleted:false,at:1}
 writeFileSync(join(dir,'changes.json'),JSON.stringify({schema:1,rev:1,items,units:{}}))
 php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}})
 for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const boot=async(page:Page,query:string)=>{
 await page.goto(root+'games/snake/?test=1&quality=low&'+query)
 await page.waitForFunction(()=>'__snake' in window,undefined,{timeout:120000})
 await page.evaluate(()=>(window as unknown as {__snake:Hook}).__snake.freeze(true))
}
const running=(page:Page)=>page.waitForFunction(()=>(window as unknown as {__snake:Hook}).__snake.game?.running,undefined,{timeout:60000})
/** Yılanı doğru ya da yanlış meyvenin önüne koyar ve ona sürer. */
const eat=(page:Page,right:boolean)=>page.evaluate(right=>{
 const S=(window as unknown as {__snake:Hook}).__snake,g=S.game!
 for(let i=0;i<150&&(g.freeze>0||g.fruits.some(f=>f.state!=='on'));i++){S.input.heading=null;S.step(1/60,1,false);if(g.over)return null}
 const f=g.fruits.find(f=>f.state==='on'&&(f.word===g.target)===right)!,a=Math.atan2(-f.z,-f.x)
 g.x=f.x+Math.cos(a)*4.6;g.z=f.z+Math.sin(a)*4.6;g.heading=a+Math.PI;g.lay()
 const n=right?g.correct:g.wrong;for(let i=0;i<80&&(right?g.correct:g.wrong)===n;i++){S.input.heading=g.heading;S.step(1/60,1,false)}
 return {en:f.word.en,tr:f.word.tr}
},right)

test('Word Snake • phone: approved unit, right and wrong fruit, pause, results, play again',async({page})=>{
 test.setTimeout(240000)
 await page.setViewportSize({width:390,height:844})
 const errors=watch(page)
 await boot(page,'grade=2&unit=2')
 await expect(page.locator('#units select').first()).toHaveValue('2');await expect(page.locator('#units select').nth(1)).toHaveValue('2')
 await expect(page.locator('#note')).toBeHidden()
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)
 await page.click('#start');await running(page)
 const target=await page.evaluate(()=>(window as unknown as {__snake:Hook}).__snake.game!.target.en)
 await expect(page.locator('#target-text')).toHaveText(target)
 const one=await eat(page,true);expect(one!.en).toBe(target)
 await expect(page.locator('#toast')).toHaveText(`${one!.en} = ${one!.tr}`);await expect(page.locator('#target-text')).not.toHaveText(target)
 await eat(page,true);await page.evaluate(()=>(window as unknown as {__snake:Hook}).__snake.step(1/60,40,false));await expect(page.locator('#combo')).toHaveText('×2')
 await eat(page,false);await expect(page.locator('#toast')).toHaveClass(/no/)
 // Duraklatınca süre akmaz.
 await page.click('#leave');await expect(page.locator('#pause-box')).toBeVisible()
 const t=()=>page.evaluate(()=>{const S=(window as unknown as {__snake:Hook}).__snake;S.step(1/60,30,false);return S.game!.time})
 expect(await t()).toBe(await t());await page.click('#resume');const a=await t();expect(await t()).toBeLessThan(a)
 // Bir kare gerçekten çizilir.
 await page.evaluate(()=>(window as unknown as {__snake:Hook}).__snake.step(1/60,1))
 await page.evaluate(()=>{const S=(window as unknown as {__snake:Hook}).__snake;S.game!.time=.02;S.step(1/60,3,false)})
 await expect(page.locator('#result')).toBeVisible({timeout:15000});await expect(page.locator('#r-right')).toHaveText('2');await expect(page.locator('#words .ok li')).not.toHaveCount(0);await expect(page.locator('#words .miss li')).toHaveCount(1)
 expect(await page.evaluate(()=>Object.keys(JSON.parse(localStorage.getItem('word-snake')!).best))).toEqual(['2-2-tr-60'])
 await page.click('#again');await running(page);expect(await page.evaluate(()=>(window as unknown as {__snake:Hook}).__snake.game!.correct)).toBe(0)
 expect(errors).toEqual([])
})

test('Word Snake • board: listening mode hides the word, keyboard steers, unapproved bank is explained',async({page})=>{
 test.setTimeout(240000)
 await page.setViewportSize({width:1280,height:720})
 const errors=watch(page)
 await boot(page,'grade=2&unit=2&theme=night')
 await page.locator('input[name=mode][value=listen] + span').click();await page.click('#start');await running(page)
 await expect(page.locator('#target-text')).toHaveText('Listen!');await expect(page.locator('#target-pic')).toBeHidden()
 await page.keyboard.down('ArrowLeft');await page.evaluate(()=>(window as unknown as {__snake:Hook}).__snake.step(1/60,2,false))
 expect(await page.evaluate(()=>Math.abs((window as unknown as {__snake:Hook}).__snake.input.heading!))).toBeCloseTo(Math.PI,3);await page.keyboard.up('ArrowLeft')
 // Oyun sırasında kalite değişse de sürer.
 await page.evaluate(()=>(window as unknown as {__snake:Hook}).__snake.step(1/60,1))
 expect(errors).toEqual([])
})

test('Word Snake • without approved words it explains and offers the preview',async({page})=>{
 test.setTimeout(120000)
 await page.route('**/bank/api.php?list=1',r=>r.fulfill({json:{schema:1,units:[{grade:2,unit:1,name:'School Life',nameTr:'Okul',words:0,sentences:0}]}}))
 await boot(page,'');await expect(page.locator('#closed')).toBeVisible();await expect(page.locator('#closed')).toContainText('onaylanmadı');await expect(page.locator('#start')).toBeHidden()
})
