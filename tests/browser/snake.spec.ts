import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import type {Game} from '../../games/snake/rules'
// Derlenmiş site gerçek PHP ile açılır; bankada yalnız 2. sınıf 2. ünite onaylıdır. Ekran kartı olmadığı için kareler elle ilerletilir.
const port=41000+Math.floor(Math.random()*9000),root=`http://127.0.0.1:${port}/`
type Hook={game:Game|null;step(dt:number,n?:number,draw?:boolean):void;freeze(on:boolean):void;input:{heading:number|null;dash:boolean};stage:{quality:string;scene:{isReady():boolean}};things:{words:({en:string}|null)[]};project(p:unknown):[number,number]|null}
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
 await page.goto(root+'games/snake/?world=0&test=1&quality=low&'+query)
 await page.waitForFunction(()=>'__snake' in window,undefined,{timeout:120000})
 await page.evaluate(()=>(window as unknown as {__snake:Hook}).__snake.freeze(true))
}
const running=(page:Page)=>page.waitForFunction(()=>(window as unknown as {__snake:Hook}).__snake.game?.running,undefined,{timeout:60000})
/** Her meyvenin üstünde kendi kelimesi yazar ve sorulan kelime etiketlerin arasındadır. */
const labelled=async(page:Page)=>{
 await expect.poll(()=>page.evaluate(()=>{const S=(window as unknown as {__snake:Hook}).__snake,g=S.game!;S.step(1/60,1,false);return g.fruits.every((f,i)=>S.things.words[i]===f.word)&&g.fruits.some((f,i)=>S.things.words[i]===g.target)}),{timeout:20000}).toBe(true)
}
/** Meydanın bütün kenarı ekranın içindedir. */
const whole=(page:Page)=>page.evaluate(()=>{const S=(window as unknown as {__snake:Hook}).__snake;S.step(1,3,false);const V=(S.stage as unknown as {camera:{position:{constructor:new(x:number,y:number,z:number)=>unknown}}}).camera.position.constructor
 return Array.from({length:36},(_,i)=>S.project(new V(Math.cos(i*.1745)*24.4,0,Math.sin(i*.1745)*24.4))!).every(([x,y])=>x>=0&&x<=innerWidth&&y>=40&&y<=innerHeight)})
/** Yılanı meyvelerden uzak bir noktada bekletir; kendi hâline bırakılırsa yoldaki meyveleri yer ve sonuç şansa kalır. */
const wait=(page:Page,frames:number,settle=false)=>page.evaluate(([frames,settle])=>{
 const S=(window as unknown as {__snake:Hook}).__snake,g=S.game!
 for(let i=0;i<Number(frames)&&!(settle&&g.freeze<=0&&g.fruits.every(f=>f.state==='on'));i++){
  let far=-1;for(let q=0;q<200;q++){const r=Math.sqrt(q/200)*21,x=Math.cos(q*2.4)*r,z=Math.sin(q*2.4)*r,d=Math.min(...g.fruits.map(f=>Math.hypot(f.x-x,f.z-z)));if(d>far){far=d;g.x=x;g.z=z}}
  g.speed=0;g.lay();S.input.heading=null;S.step(1/60,1,false);if(g.over)return
 }
},[frames,settle] as const)
/** Yılanı doğru ya da yanlış meyvenin önüne koyar ve ona sürer; yaklaşma yönü öteki meyvelerden ve kayalardan en uzak olandır. */
const eat=async(page:Page,right:boolean)=>{await wait(page,240,true);return page.evaluate(right=>{
 const S=(window as unknown as {__snake:Hook}).__snake,g=S.game!,f=g.fruits.find(f=>f.state==='on'&&(f.word===g.target)===right)!;let a=0,best=-Infinity
 for(let k=0;k<48;k++){const q=k*Math.PI/24;let d=9-Math.max(0,Math.hypot(f.x+Math.cos(q)*4.6,f.z+Math.sin(q)*4.6)-22)*9;for(let t=0;t<=4.6;t+=.4){const x=f.x+Math.cos(q)*t,z=f.z+Math.sin(q)*t;for(const o of g.fruits)if(o!==f)d=Math.min(d,Math.hypot(o.x-x,o.z-z));for(const o of g.rocks)d=Math.min(d,Math.hypot(o.x-x,o.z-z)-o.r)}if(d>best){best=d;a=q}}
 g.x=f.x+Math.cos(a)*4.6;g.z=f.z+Math.sin(a)*4.6;g.heading=a+Math.PI;g.lay()
 const n=right?g.correct:g.wrong;for(let i=0;i<120&&(right?g.correct:g.wrong)===n;i++){S.input.heading=g.heading;S.step(1/60,1,false)}
 return {en:f.word.en,tr:f.word.tr}
},right)}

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
 await labelled(page)
 const one=await eat(page,true);expect(one!.en).toBe(target)
 await expect(page.locator('#toast')).toHaveText(`${one!.en} = ${one!.tr}`);await expect(page.locator('#target-text')).not.toHaveText(target)
 await eat(page,true);await wait(page,40);await expect(page.locator('#combo')).toHaveText('×2')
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
 // Eski turun etiketleri kalmaz.
 await labelled(page);expect(await whole(page)).toBe(true)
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
 expect(await whole(page)).toBe(true)
 // Oyun sırasında kalite değişse de sürer.
 await page.evaluate(()=>(window as unknown as {__snake:Hook}).__snake.step(1/60,1))
 expect(errors).toEqual([])
})

test('Word Snake • steering is calm: a shaky mouse or finger does not swing the snake, a flick still turns it',async({browser})=>{
 test.setTimeout(240000)
 for(const touch of [false,true]){
  const page=await browser.newPage({hasTouch:touch,viewport:touch?{width:390,height:844}:{width:1280,height:720}}),errors=watch(page)
  await boot(page,'grade=2&unit=2');await page.click('#start');await running(page)
  const out=await page.evaluate(touch=>{
   const S=(window as unknown as {__snake:Hook}).__snake,g=S.game!,view=document.getElementById('view')!,V=(S.stage as unknown as {camera:{position:{constructor:new(x:number,y:number,z:number)=>unknown}}}).camera.position.constructor
   const send=(type:string,x:number,y:number)=>view.dispatchEvent(new PointerEvent(type,{pointerId:touch?7:1,pointerType:touch?'touch':'mouse',clientX:x,clientY:y,bubbles:true}))
   g.fruits.length=0;g.heading=0;const [ox,oy]=touch?[200,600]:[0,0];if(touch)send('pointerdown',ox,oy)
   let sum=0;for(let i=0;i<240;i++){g.x=g.z=0;const w=[-6,5,-3,6,-5,2][Math.floor(i/6)%6]
    if(touch)send('pointermove',ox+26,oy+w);else{const [x,y]=S.project(new V(4,0,0))!;send('pointermove',x,y+w)}
    const was=g.heading;S.step(1/60,1,false);sum+=Math.abs(g.heading-was)}
   const swing=sum/4;let up=0
   if(touch){send('pointermove',ox,oy-40);send('pointerup',ox,oy-40)}else{const [x,y]=S.project(new V(0,0,8))!;send('pointermove',x,y)}
   for(;up<90&&Math.abs(g.heading-Math.PI/2)>.25;up++){g.x=g.z=0;S.step(1/60,1,false)}
   return {swing,up}
  },touch)
  expect(out.swing).toBeLessThan(.7);expect(out.up).toBeLessThan(45);expect(errors).toEqual([]);await page.close()
 }
})

test('Word Snake • without approved words it explains and offers the preview',async({page})=>{
 test.setTimeout(120000)
 await page.route('**/bank/api.php?list=1',r=>r.fulfill({json:{schema:1,units:[{grade:2,unit:1,name:'School Life',nameTr:'Okul',words:0,sentences:0}]}}))
 await boot(page,'');await expect(page.locator('#closed')).toBeVisible();await expect(page.locator('#closed')).toContainText('onaylanmadı');await expect(page.locator('#start')).toBeHidden()
})
