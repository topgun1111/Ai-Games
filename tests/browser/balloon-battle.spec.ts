import {expect,test,type Page} from '@playwright/test';
import {spawn,type ChildProcess} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
// Derlenmiş site gerçek PHP ile açılır; bankada 2. sınıfın 2. ve 6. üniteleri onaylıdır.
test.use({launchOptions:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']}});
const port=31000+Math.floor(Math.random()*9000),root=`http://127.0.0.1:${port}/`;
interface Ball{id:number;kind:string;en:string;r:number;gold:boolean;x:number;y:number}
interface Player{score:number;streak:number;right:number;wrong:number;missed:string[];busy:boolean;wind:number;held:{kind:string;en:string;gold:boolean}|null;answer:number;options:number;crown:boolean;balls:Ball[]}
interface State{screen:string;round:number;left:number;tie:boolean;double:boolean;place:string;deck:string[];players:[Player,Player]}
type Hook={battle:{state:State;skip(s:number):void;gold():void}};
const state=(p:Page)=>p.evaluate(()=>(window as unknown as Hook).battle.state),skip=(p:Page,s:number)=>p.evaluate(n=>(window as unknown as Hook).battle.skip(n),s);
let php:ChildProcess,dir='';
test.beforeAll(async()=>{
  dir=mkdtempSync(join(tmpdir(),'balloon-'));const items:Record<string,unknown>={};
  for(const n of [2,6])for(const {id,...x} of JSON.parse(readFileSync('bank/seed/grade-2.json','utf8')).units[n-1].words)items[id]={...x,kind:'word',grade:2,unit:n,approved:true,deleted:false,at:1};
  writeFileSync(join(dir,'changes.json'),JSON.stringify({schema:1,rev:1,items,units:{}}));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});
  for(let i=0;;i++){try{await fetch(root);break;}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100));}}
});
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true});});
async function open(p:Page,q='',set:object={}){const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(s=>localStorage.setItem('balloon-battle',JSON.stringify(s)),{sound:0,rounds:1,...set});await p.goto(root+'games/balloon-battle/?test=1&grade=2&unit=6&seconds=600'+q);await expect(p.locator('#units [aria-checked=true]')).toBeVisible({timeout:30000});return errors;}
async function play(p:Page){await p.click('#play');await expect.poll(async()=>(await state(p)).screen,{timeout:20000}).toBe('play');}
/** Bir balona dokunur; hareket ettiği için tutana kadar dener */
async function pick(p:Page,i:0|1,want:(b:Ball)=>boolean=()=>true){
  const v=p.viewportSize()!;for(let n=0;n<60;n++){const s=(await state(p)).players[i];if(s.held)return s;const b=s.busy?undefined:s.balls.find(b=>want(b)&&b.x>8&&b.x<v.width-8&&b.y>70&&b.y<v.height-20);
    if(b)await p.evaluate(({x,y})=>document.elementFromPoint(x,y)?.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:x,clientY:y})),b);await p.waitForTimeout(60);}
  throw Error('balon seçilemedi');
}
const card=(p:Page,i:0|1,n:number)=>p.locator(`.side[data-side="${i}"] .card`).nth(n).dispatchEvent('pointerdown');
async function answer(p:Page,i:0|1,ok:boolean){const s=(await state(p)).players[i];expect(s.answer).toBeGreaterThanOrEqual(0);await card(p,i,ok?s.answer:(s.answer+1)%s.options);return s;}
const free=(p:Page,i:0|1)=>expect.poll(async()=>(await state(p)).players[i].busy,{timeout:8000}).toBe(false);
const POINTS:Record<string,number>={rubber:10,paper:20,clay:30,ink:40,pixel:50};

test('Balloon Battle: both players at once, points, wrong answer, storm, double points, result',async({page})=>{
  test.setTimeout(120000);await page.setViewportSize({width:1280,height:720});const errors=await open(page);
  await expect(page.locator('#units button')).toHaveCount(7);await expect(page.locator('#units button:disabled')).toHaveCount(4);await expect(page.locator('#play')).toBeInViewport({ratio:.95});await play(page);
  // İki taraf aynı anda birer balon tutar
  const [a,b]=[await pick(page,0),await pick(page,1)];await expect(page.locator('.card')).toHaveCount(a.options+b.options);
  for(const c of await page.locator('.card').all())await expect(c).toBeInViewport({ratio:.95});
  await answer(page,0,true);await answer(page,1,false);await expect.poll(async()=>(await state(page)).players[0].score).toBe(POINTS[a.held!.kind]);
  let s=await state(page);expect(s.players[1]).toMatchObject({score:0,wrong:1,missed:[b.held!.en]});await expect(page.locator('.side.blue .card.right b')).toHaveText(b.held!.en);await free(page,0);await free(page,1);expect((await state(page)).players[0].crown).toBe(true);
  // Üst üste üç doğru: rüzgâr karşı tarafa eser
  for(let n=0;n<2;n++){await pick(page,0);await answer(page,0,true);await free(page,0);}s=await state(page);expect(s.players[0].right).toBe(3);expect(s.players[1].wind).toBeGreaterThan(0);expect(s.players[0].wind).toBe(0);
  await skip(page,14.9);await expect.poll(async()=>(await state(page)).double).toBe(true);const before=(await state(page)).players[1].score,h=await pick(page,1);await answer(page,1,true);await expect.poll(async()=>(await state(page)).players[1].score).toBe(before+2*(h.held!.gold?100:POINTS[h.held!.kind]));
  // Bitiş: kazanan, yanlış yapılan kelime önde
  s=await state(page);if(s.players[0].score===s.players[1].score){await free(page,0);await pick(page,0,b=>!b.gold);await answer(page,0,true);}await skip(page,.2);await expect.poll(async()=>(await state(page)).screen,{timeout:10000}).toBe('end');s=await state(page);
  await expect(page.locator('#etitle')).toHaveText(s.players[0].score>s.players[1].score?'Red wins!':'Blue wins!');await expect(page.locator('#words button').first()).toHaveClass(/again/);await expect(page.locator('#more')).toBeInViewport({ratio:.95});await page.click('#more');await expect.poll(async()=>(await state(page)).screen).not.toBe('end');expect((await state(page)).players[0].score).toBe(0);expect(errors).toEqual([]);
});
test('Balloon Battle: the golden star goes to the first one, a draw is settled by one more star',async({page})=>{
  test.setTimeout(120000);await page.setViewportSize({width:1280,height:720});const errors=await open(page);await play(page);
  await page.evaluate(()=>(window as unknown as Hook).battle.gold());await pick(page,0,b=>b.gold);await pick(page,1,b=>b.gold);let s=await state(page);expect(s.players.map(p=>p.held?.gold)).toEqual([true,true]);expect(s.players[0].held!.en).toBe(s.players[1].held!.en);
  await answer(page,1,true);await expect.poll(async()=>(await state(page)).players[1].score).toBe(100);s=await state(page);expect(s.players[0].held).toBeNull();expect(s.players[0].balls.some(b=>b.gold)).toBe(false);await expect(page.locator('.side.red .note')).toHaveText('Too late!');
  await free(page,1);await page.evaluate(()=>(window as unknown as Hook).battle.gold());await pick(page,0,b=>b.gold);await answer(page,0,true);await expect.poll(async()=>(await state(page)).players[0].score).toBe(100);await free(page,0);
  await skip(page,.1);await expect.poll(async()=>(await state(page)).tie,{timeout:10000}).toBe(true);await expect(page.locator('#clock')).toHaveText('★');
  // İkisi de bilemezse yıldız yeniden gelir
  for(const i of [0,1] as const){await pick(page,i,b=>b.gold);await answer(page,i,false);}await expect.poll(async()=>{const q=await state(page);return q.players.every(p=>!p.busy&&p.balls.some(b=>b.gold));},{timeout:10000}).toBe(true);
  await pick(page,0,b=>b.gold);await answer(page,0,true);await expect(page.locator('#etitle')).toHaveText('Red wins!',{timeout:10000});expect(errors).toEqual([]);
});
test('Balloon Battle: three rounds, day, sunset and night; points are kept; keyboard for both players',async({page})=>{
  test.setTimeout(120000);await page.setViewportSize({width:1280,height:720});const errors=await open(page,'',{rounds:3});await play(page);
  for(const [i,left,up] of [[0,'KeyA','KeyW'],[1,'ArrowLeft','ArrowUp']] as const){
    await expect.poll(async()=>{await page.keyboard.press(left);await page.keyboard.press(up);return !!(await state(page)).players[i].held;},{timeout:10000}).toBe(true);
    const s=(await state(page)).players[i],right=i?'ArrowRight':'KeyD';for(let n=0;n<8&&!await page.locator(`.side[data-side="${i}"] .card.key[data-i="${s.answer}"]`).count();n++)await page.keyboard.press(right);await page.keyboard.press(up);await expect.poll(async()=>(await state(page)).players[i].right).toBe(1);await free(page,i);}
  const kept=(await state(page)).players.map(p=>p.score);
  for(const place of ['day','sunset','night']){expect((await state(page)).place).toBe(place);await skip(page,.1);if(place!=='night'){await expect.poll(async()=>(await state(page)).screen,{timeout:10000}).toBe('break');await page.click('#more');await expect.poll(async()=>(await state(page)).screen,{timeout:15000}).toBe('play');expect((await state(page)).players.map(p=>p.score)).toEqual(kept);}}
  await expect.poll(async()=>{const s=await state(page);return s.screen==='end'||s.tie;},{timeout:10000}).toBe(true);await page.keyboard.press('Escape');await expect(page.locator('#play')).toBeVisible();expect(errors).toEqual([]);
});
for(const [name,width,height] of [['phone, players face each other',390,844],['small phone',360,640],['phone on its side',844,390],['tablet',768,1024],['4:3 board',1024,768],['smartboard',1920,1080]] as const)test(`Balloon Battle fits: ${name}`,async({page})=>{
  test.setTimeout(90000);await page.setViewportSize({width,height});const errors=await open(page);for(const q of ['#play','#units','#site'])await expect(page.locator(q)).toBeInViewport({ratio:.95});await play(page);
  for(const i of [0,1] as const){await pick(page,i,b=>b.kind==='ink'||b.kind==='pixel'||b.kind==='clay');for(const c of await page.locator(`.side[data-side="${i}"] .card`).all()){await expect(c).toBeInViewport({ratio:.95});const q=(await c.boundingBox())!;expect(q.width).toBeGreaterThan(44);if(height>width)expect(i?q.y+q.height<height/2:q.y>height/2).toBe(true);else expect(i?q.x>width/2:q.x+q.width<width/2).toBe(true);}
    await expect(page.locator(`.side[data-side="${i}"] .head`)).toBeInViewport({ratio:.95});await answer(page,i,true);await free(page,i);}
  for(const q of ['#home','#sound'])expect((await page.locator(q).boundingBox())!.width).toBeGreaterThanOrEqual(40);await skip(page,.1);await expect.poll(async()=>{const s=await state(page);return s.screen==='end'||s.tie;},{timeout:10000}).toBe(true);expect(errors).toEqual([]);
});
test('Balloon Battle: says it when the words are not approved',async({page})=>{
  await page.route('**/bank/api.php*',r=>r.fulfill({json:{schema:1,units:[]}}));await page.goto(root+'games/balloon-battle/?grade=2&unit=1');await expect(page.locator('#closednote')).toContainText('onaylanmadı',{timeout:30000});await expect(page.locator('#play')).toBeHidden();
});
