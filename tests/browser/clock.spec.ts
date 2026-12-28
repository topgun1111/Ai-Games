import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Derlenmiş site gerçek PHP ile açılır; bankada yalnız 4. sınıf 5. ünite (My Day) onaylıdır.
test.use({launchOptions:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader']}})
const port=32000+Math.floor(Math.random()*8000),root=`http://127.0.0.1:${port}/`
interface State{screen:string;t:number;at:number;busy:boolean;tries:number;team:number;approved:boolean;answers:number[];score:{team:number;gold:boolean}[];tasks:{id:string;at:number;kind:string}[];dial:{x:number;y:number;r:number}}
type Hook={clock:{state:State;set(v:number):void}}
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{
 dir=mkdtempSync(join(tmpdir(),'clock-'));const items:Record<string,unknown>={},unit=JSON.parse(readFileSync('bank/seed/grade-4.json','utf8')).units[4]
 for(const {id,...x} of unit.words)items[id]={...x,...(x.en==='wake up'?{tr:'uykudan uyanmak'}:{}),kind:'word',grade:4,unit:5,approved:true,deleted:false,at:1}
 writeFileSync(join(dir,'changes.json'),JSON.stringify({schema:1,rev:1,items,units:{}}))
 php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}})
 for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const watch=(page:Page)=>{const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});return errors}
const state=(page:Page)=>page.evaluate(()=>(window as unknown as Hook).clock.state)
const open=async(page:Page,query:string)=>{await page.goto(root+'games/clock/?world=0&test=1'+query);await expect(page.locator('#title')).toBeVisible({timeout:60000})}
const ready=(page:Page,i:number)=>expect.poll(async()=>{const s=await state(page);return s.screen==='play'&&s.at===i&&!s.busy},{timeout:40000}).toBe(true)
/** Görünen bütün düğmeler ve kart ekranın içinde mi, kart ile kadran üst üste biniyor mu? */
const fits=(page:Page,portrait:boolean)=>expect(async()=>{const r=await page.evaluate(()=>{const s=(window as unknown as Hook).clock.state,out:string[]=[];for(const e of document.querySelectorAll<HTMLElement>('#card,#ding,#options button,#top>*,.team')){if(!e.offsetParent&&getComputedStyle(e).position!=='absolute')continue;const b=e.getBoundingClientRect();if(!b.width)continue;if(b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1||e.scrollWidth>e.clientWidth+2)out.push(e.id||e.className||e.textContent!)}return {out,card:document.querySelector('#card')!.getBoundingClientRect().bottom,dial:s.dial.y-s.dial.r}})
 expect(r.out).toEqual([]);if(portrait)expect(r.card).toBeLessThanOrEqual(r.dial+6)}).toPass({timeout:15000}) // giriş hareketi bitene kadar bekler
/** Akrebi gerçekten sürükler; min dakika ileri. */
async function drag(page:Page,min:number){const s=await state(page),d=s.dial,a=(s.t%720)/720*Math.PI*2,R=d.r*.42,at=(x:number)=>[d.x+Math.sin(x)*R,d.y-Math.cos(x)*R] as const,n=Math.max(4,Math.ceil(min/60));await page.mouse.move(...at(a));await page.mouse.down();for(let i=1;i<=n;i++)await page.mouse.move(...at(a+min*i/n/720*Math.PI*2));await page.mouse.up();await page.waitForTimeout(250)}
async function answer(page:Page,i:number,right:boolean){
 const s=await state(page),k=s.tasks[i];if(k.kind==='read'){await page.locator('#options button:not(:disabled)').filter({hasText:/./}).first().waitFor();await page.locator('#options button').nth(right?s.answers.indexOf(k.at):s.answers.findIndex(a=>a!==k.at)).click();return}
 await page.evaluate(v=>(window as unknown as Hook).clock.set(v),right?k.at:k.at+60);await page.click('#ding')}

test('Clock Town • phone: unit from the link, two teams, stealing a point, result',async({page})=>{
 test.setTimeout(180000)
 await page.setViewportSize({width:390,height:844});const errors=watch(page);await open(page,'&grade=4&unit=5&jobs=4')
 await expect(page.locator('#unit')).toHaveValue('4-5');await expect(page.locator('#level-2')).toHaveAttribute('aria-checked','true');await expect(page.locator('#hint')).toBeHidden()
 expect(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme)).toMatch(/only/)
 await page.click('#two');await shot(page,'clock-1-menu');await page.click('#play');await ready(page,0);expect((await state(page)).approved).toBe(true)
 expect((await state(page)).tasks.every(t=>t.at%60===30)).toBe(true);await fits(page,true);await shot(page,'clock-2-listen')
 // Kırmızı yanlış yapar, mavi bilir ve gümüş dişliyi alır.
 await answer(page,0,false);await expect(page.locator('#note')).toHaveText(/Blue team/);await ready(page,0);expect((await state(page)).team).toBe(1);await answer(page,0,true)
 await ready(page,1);expect((await state(page)).score).toEqual([{team:1,gold:false}]);await expect(page.locator('.team.blue i').first()).toHaveText('1')
 await answer(page,1,true);await ready(page,2);await fits(page,true);await shot(page,'clock-3-third')
 // İki takım da bilemezse cevap gösterilir, puan verilmez.
 await answer(page,2,false);await ready(page,2);await answer(page,2,false);await ready(page,3);expect((await state(page)).score[2]).toEqual({team:-1,gold:false})
 await answer(page,3,true);await expect(page.locator('#result')).toBeVisible({timeout:60000});await expect(page.locator('#rtitle')).toHaveText('Blue team wins!');await expect(page.locator('#rlist li')).toHaveCount(4)
 // Türkçe karşılık bankadan gelir (öğretmen değiştirmiş).
 await expect(page.locator('#rlist small').first()).toHaveText('uykudan uyanmak');await shot(page,'clock-4-result')
 for(const id of ['again','watch','exit']){const b=(await page.locator('#'+id).boundingBox())!;expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(390)}
 expect(Object.keys(JSON.parse(await page.evaluate(()=>localStorage.getItem('clock-town')!))).sort()).toEqual(['found','level','listen','quality','sound','teams','unit'])
 await page.click('#exit');await expect(page.locator('#title')).toBeVisible();expect(errors).toEqual([])
})

test('Clock Town • smartboard: dragging the hands, reading, hint, free clock',async({page})=>{
 test.setTimeout(180000)
 await page.setViewportSize({width:1366,height:768});const errors=watch(page);await open(page,'&jobs=3')
 // 3. sınıf için onaylı iş yok: hazır liste kullanılır ve öğretmene söylenir.
 await expect(page.locator('#unit')).toHaveValue('3-4');await expect(page.locator('#hint')).toBeVisible();await page.click('#one');await page.click('#level-1');await page.click('#play');await ready(page,0);await fits(page,false)
 let s=await state(page);expect(s.tasks[0].id).toBe('wake');expect(s.t).toBe(360);await page.waitForTimeout(500)
 // Yanlış saat okunur, ikinci yanlıştan sonra da doğru cevap kabul edilir.
 await drag(page,120);expect((await state(page)).t%720).toBe(480);await page.click('#ding');await expect(page.locator('#note')).toHaveText("That's eight o'clock. Try again!");await ready(page,0);await page.click('#ding');await ready(page,0)
 s=await state(page);await drag(page,s.tasks[0].at-s.t);await page.click('#ding');await expect(page.locator('#note')).toHaveText('Well done!');await ready(page,1)
 for(const i of [1,2]){s=await state(page);await fits(page,false);await shot(page,'clock-5-'+s.tasks[i].kind);if(s.tasks[i].kind==='read'){await expect(page.locator('#options button')).toHaveCount(3);await expect(page.locator('#ding')).toBeHidden();await answer(page,i,false);await expect(page.locator('#options .no')).toHaveCount(1);await ready(page,i)}await answer(page,i,true);if(i===1)await ready(page,2)}
 await expect(page.locator('#result')).toBeVisible({timeout:60000});await page.click('#exit')
 await page.click('#free');await expect(page.locator('#line')).toHaveText("It's seven o'clock.");for(let i=0;i<3;i++)await page.keyboard.press('ArrowRight');await expect(page.locator('#line')).toHaveText("It's quarter past seven.")
 await page.locator('#sound').focus();await page.keyboard.press('ArrowUp');await expect(page.locator('#line')).toHaveText("It's quarter past eight.");await page.waitForTimeout(400);await shot(page,'clock-6-free');expect(errors).toEqual([])
})
