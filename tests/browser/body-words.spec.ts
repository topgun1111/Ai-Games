import {expect,test,type Page} from '@playwright/test';
type State={screen:string;busy:boolean;at:number;total:number;grade:number;round:string;view:string;who:string;back:boolean;team:0|1;marks:{team:number;gold:boolean}[];gold:number;missed:string[];slots:{en:string;on:boolean;x:number;y:number;to:{x:number;y:number}[]}[];frame:[number,number];say:string};
const state=(p:Page)=>p.evaluate(()=>(window as unknown as {body:{state:State}}).body.state);
const open=async(p:Page,q:string,set:object={})=>{const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.emulateMedia({reducedMotion:'reduce'});await p.addInitScript(s=>localStorage.setItem('body-words',JSON.stringify(s)),{sound:0,part:'all',teams:false,...set});await p.goto('/games/body-words/?test=1'+q);await expect(p.locator('#play')).toBeVisible({timeout:60000});await p.click('#play');return errors;};
const next=async(p:Page)=>{await expect.poll(async()=>{const s=await state(p);return s.screen==='end'||!s.busy;},{timeout:30000}).toBe(true);return state(p);};
const tap=async(p:Page,s:State,en:string,slot=en)=>{await p.click(`.word[data-word="${en}"]`);if(s.slots.length>1)await p.click(`.slot[data-slot="${slot}"]`);};
/** Sona kadar oynar; each: her yeni bölümün başında çağrılır */
async function play(p:Page,each?:(s:State)=>Promise<void>){let round='';for(let i=0;i<90;i++){const s=await next(p);if(s.screen==='end')return s;if(s.screen==='review'){expect(s.slots.every(x=>x.on)).toBe(true);await expect(p.locator('#next')).toBeInViewport({ratio:.95});await p.click('#next');await expect.poll(async()=>(await state(p)).screen).not.toBe('review');continue;}if(s.round!==round){round=s.round;await each?.(s);}const n=await next(p),q=n.slots.find(x=>!x.on)!;await tap(p,n,q.en);await expect.poll(async()=>(await state(p)).at,{timeout:15000}).toBe(n.at+1);}throw Error('bitmedi');}
/** Çerçeveler ve kartlar ekranda, birbirinin üstüne binmeden */
async function tidy(p:Page,s:State,w:number,h:number){
  const [fw,fh]=s.frame;for(const a of s.slots){expect(a.x-fw/2,a.en).toBeGreaterThan(-1);expect(a.x+fw/2,a.en).toBeLessThan(w+1);for(const q of a.to){expect(q.x>0&&q.x<w&&q.y>0&&q.y<h,a.en).toBe(true);}for(const b of s.slots)if(b!==a)expect(Math.abs(a.x-b.x)>=fw-1||Math.abs(a.y-b.y)>=fh-1,a.en+'/'+b.en).toBe(true);}
  const tray=(await p.locator('#tray').boundingBox())!,top=(await p.locator('#card').boundingBox())!;expect(tray.x).toBeGreaterThanOrEqual(0);expect(tray.x+tray.width).toBeLessThanOrEqual(w+1);for(const a of s.slots){expect(a.y+fh/2,a.en).toBeLessThan(tray.y+2);expect(a.y-fh/2,a.en).toBeGreaterThan(top.y+top.height-6);}
  for(const e of await p.locator('.word').all()){const b=(await e.boundingBox())!;expect(b.height).toBeGreaterThan(32);const wide=await e.evaluate(x=>x.scrollWidth>x.clientWidth+1);expect(wide).toBe(false);}
}
test('Body Words: grade 2 with Elif, every word, phone',async({page})=>{
  test.setTimeout(180000);await page.setViewportSize({width:390,height:844});const errors=await open(page,'&grade=2&unit=3'),rounds:string[]=[],end=await play(page,async s=>{rounds.push(s.round);expect(s.who).toBe('elif');await tidy(page,s,390,844);});
  expect(rounds).toEqual(['face','body','mix']);expect([end.at,end.gold]).toEqual([24,24]);await expect(page.locator('#words button')).toHaveCount(14);await expect(page.locator('#more')).toBeInViewport({ratio:.95});await page.locator('#words button').first().click();expect(errors).toEqual([]);
});
test('Body Words: grade 3 with Can, every word, smartboard; he turns around for the back',async({page})=>{
  test.setTimeout(240000);await page.setViewportSize({width:1920,height:1080});const errors=await open(page,'&grade=3&unit=3'),rounds:string[]=[],end=await play(page,async s=>{rounds.push(s.round);expect(s.who).toBe('can');expect(s.back).toBe(s.view==='back');await tidy(page,s,1920,1080);});
  expect(rounds).toEqual(['face','mouth','body','back','mix']);expect([end.at,end.gold]).toEqual([42,42]);await expect(page.locator('#words button')).toHaveCount(21);await expect(page.locator('#more')).toBeInViewport({ratio:.95});expect(errors).toEqual([]);
});
for(const [name,width,height,part] of [['small phone',360,640,'face'],['small phone, body',360,640,'body'],['phone on its side',844,390,'body'],['phone on its side, back',844,390,'back'],['tablet',768,1024,'mouth'],['4:3 board',1024,768,'body']] as const)test(`Body Words fits: ${name}`,async({page})=>{
  test.setTimeout(90000);await page.setViewportSize({width,height});const errors=await open(page,'&grade=3',{part});await tidy(page,await next(page),width,height);expect(errors).toEqual([]);
});
test('Body Words: a wrong place sends the card back, two mistakes show the right box',async({page})=>{
  test.setTimeout(90000);await page.setViewportSize({width:1280,height:720});const errors=await open(page,'&grade=3',{part:'face'});
  for(const n of [1,2]){const s=await next(page);await tap(page,s,'chin','hair');await expect.poll(async()=>(await state(page)).missed.length).toBe(n*2);}
  const s=await next(page);expect([s.at,s.slots.filter(x=>x.on).length]).toEqual([0,0]);await expect(page.locator('.word')).toHaveCount(7);await expect(page.locator('.slot.hint')).toHaveAttribute('data-slot','chin');
  await tap(page,s,'chin');await expect.poll(async()=>(await state(page)).at).toBe(1);const n=await next(page);expect(n.say).toContain('This is his chin.');expect(n.say).toContain('chin = çene');
  // Yerine konmuş kelimeye dokununca yeniden söylenir
  await tap(page,n,'ear');await expect.poll(async()=>(await state(page)).at).toBe(2);await next(page);await page.click('.slot[data-slot="chin"]');await expect(page.locator('#say')).toContainText('This is his chin.');expect(errors).toEqual([]);
});
test('Body Words: a card can be dragged to the box or straight to the body',async({page})=>{
  test.setTimeout(90000);await page.setViewportSize({width:1280,height:720});await open(page,'&grade=2',{part:'body'});
  const drag=async(en:string,to:(s:State['slots'][0])=>{x:number;y:number})=>{const s=await next(page),b=(await page.locator(`.word[data-word="${en}"]`).boundingBox())!,q=to(s.slots.find(x=>x.en===en)!);await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(q.x,q.y,{steps:8});await page.mouse.up();return s.at;};
  expect(await drag('head',()=>({x:640,y:500})),'boşluğa bırakılan kart').toBe(0);expect((await next(page)).at).toBe(0);await drag('head',s=>s);await expect.poll(async()=>(await state(page)).at,{timeout:15000}).toBe(1);await drag('foot',s=>s.to[0]);await expect.poll(async()=>(await state(page)).at,{timeout:15000}).toBe(2);
});
test('Body Words: two teams take turns',async({page})=>{
  test.setTimeout(120000);await page.setViewportSize({width:1280,height:720});const errors=await open(page,'&grade=2&rounds=3',{teams:true});let s=await next(page);expect(s.team).toBe(0);await tap(page,s,s.slots[0].en,s.slots[1].en);await expect.poll(async()=>(await state(page)).team).toBe(1);s=await next(page);
  const end=await play(page);expect(end.marks).toHaveLength(9);expect(end.marks[0].team).toBe(1);expect(end.marks.filter(m=>m.team===1)).toHaveLength(5);await expect(page.locator('#etitle')).toHaveText('Blue team wins!');expect(errors).toEqual([]);
});
