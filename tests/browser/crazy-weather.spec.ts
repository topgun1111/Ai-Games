import {expect,test,type Page} from '@playwright/test';
type State={grade:number;screen:string;busy:boolean;at:number;total:number;mode:string;want?:string;who?:'can'|'elif';phase:string;ask:string;misses:number;team:0|1;marks:{team:number;gold:boolean}[];gold:number;on:Record<'can'|'elif',Record<string,string>>;ice:number[];trial:string;shots:string[]};
const state=(p:Page)=>p.evaluate(()=>(window as unknown as {weather:{state:State}}).weather.state);
const open=async(p:Page,set:object,q='')=>{const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.emulateMedia({reducedMotion:'reduce'});await p.addInitScript(s=>localStorage.setItem('crazy-weather',JSON.stringify(s)),{sound:0,scene:-1,mode:'listen',teams:false,...set});await p.goto('/games/crazy-weather/?test=1'+q);await expect(p.locator('#play')).toBeVisible({timeout:60000});await p.click('#play');return errors;};
/** Sıradaki soruyu bekler: iki yüzlü soru ya da askı */
const next=async(p:Page)=>{await expect.poll(async()=>{const s=await state(p);return s.screen==='end'||(s.screen==='play'&&!s.busy);},{timeout:45000}).toBe(true);return state(p);};
/** Sona kadar oynar; each: her askıda çağrılır */
async function play(p:Page,each?:(s:State)=>Promise<void>){for(let i=0;i<90;i++){const s=await next(p);if(s.screen==='end')return s;if(s.ask){const bar=(await p.locator('#bottom').boundingBox())!;for(const f of await p.locator('.face').all()){const b=(await f.boundingBox())!;expect(b.y+b.height).toBeLessThanOrEqual(bar.y+4);}await p.click(`.face[data-face="${s.ask}"]`);await expect.poll(async()=>(await state(p)).ask).not.toBe(s.ask);continue;}await each?.(s);const now=await next(p);if(now.ask||now.screen==='end')continue;await p.click(`.item[data-item="${now.want}"]`);await expect.poll(async()=>(await state(p)).at,{timeout:15000}).toBe(now.at+1);}throw Error('bitmedi');}
const inside=async(p:Page,sel:string,w:number,h:number)=>{for(const e of await p.locator(sel).all()){const b=(await e.boundingBox())!;expect(b.x,sel).toBeGreaterThan(-12);expect(b.x+b.width).toBeLessThan(w+12);expect(b.y+b.height).toBeLessThan(h+8);expect(b.width).toBeGreaterThan(sel==='.item'?60:20);}};
test('Crazy Weather: the whole day, one task in each weather',async({page})=>{
  test.setTimeout(240000);await page.setViewportSize({width:1280,height:720});const errors=await open(page,{},'&rounds=2'),seen=new Set<string>(),end=await play(page,async s=>{seen.add(s.phase);});
  expect([...seen]).toEqual(['school','rain','windy','snow','beach','twist','party','night']);expect(end.shots).toEqual(['school','rain','windy','snow','twist','party','night']);expect(end.gold).toBe(end.total);
  await expect(page.locator('#album button')).toHaveCount(7);await page.locator('#album button').first().click();await expect(page.locator('#caption')).toContainText('He’s wearing a shirt'.replace('’',"'"));await expect(page.locator('#more')).toBeInViewport({ratio:.95});expect(errors).toEqual([]);
});
for(const [name,width,height,scene,mode,odd] of [['phone',390,844,3,'listen','ice'],['phone, windy',390,844,2,'read','trial'],['tablet',600,900,5,'listen','trial'],['board',1920,1080,0,'read','trial'],['small',844,390,4,'listen','trial']] as const)test(`Crazy Weather, one place: ${name}`,async({page})=>{
  test.setTimeout(180000);await page.setViewportSize({width,height});const errors=await open(page,{scene,mode});let tried=false;
  const end=await play(page,async s=>{
    await inside(page,'.item',width,height);if(mode==='read'){await expect(page.locator('.tag')).toHaveCount(4);expect(await page.locator('#say').textContent()).not.toContain(s.want!);}
    if(tried)return;const wrong=page.locator(`.item:not([data-item="${s.want}"])`).first(),was=s.on[s.who!];tried=true;await wrong.click();await expect.poll(async()=>(await state(page)).misses).toBe(1);if(odd==='ice')await page.waitForTimeout(100);const n=await next(page);expect([n.at,n.want,n.trial,n.ice]).toEqual([s.at,s.want,'',[0,0]]);expect(n.on[s.who!]).toEqual(was);
  });
  expect(end.gold).toBe(end.total-1);await expect(page.locator('#polaroid')).toBeInViewport({ratio:.9});await expect(page.locator('#more')).toBeInViewport({ratio:.95});await inside(page,'#worn button',width,height);expect(errors).toEqual([]);
});
test('Crazy Weather: storm race with two teams; time runs out once',async({page})=>{
  test.setTimeout(180000);await page.setViewportSize({width:390,height:844});const errors=await open(page,{mode:'storm',teams:true},'&rounds=6');let late=false;await next(page);await expect(page.locator('#time')).toBeInViewport();
  const end=await play(page,async s=>{expect(s.team).toBe(s.at%2);if(!late&&s.at===1){late=true;await page.evaluate(()=>(window as unknown as {weather:{expire():void}}).weather.expire());await expect.poll(async()=>(await state(page)).at).toBe(2);}});
  expect(end.marks).toHaveLength(5);expect(end.marks.filter(m=>m.team===1)).toHaveLength(2);await expect(page.locator('#etitle')).toHaveText('Red team wins!');expect(errors).toEqual([]);
});
test('Crazy Weather: clothes can be dragged',async({page})=>{
  test.setTimeout(90000);await page.setViewportSize({width:1280,height:720});await open(page,{scene:3});const q=await next(page);await page.click(`.face[data-face="${q.ask}"]`);await expect.poll(async()=>{const s=await state(page);return !s.busy&&!s.ask&&!!s.want;},{timeout:30000}).toBe(true);const s=await state(page),b=(await page.locator(`.item[data-item="${s.want}"]`).boundingBox())!;
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+40,b.y+b.height/2+30,{steps:3});await page.mouse.up();expect((await state(page)).at).toBe(0);
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(1280*.265-90,420,{steps:8});await page.mouse.up();await expect.poll(async()=>(await state(page)).at,{timeout:15000}).toBe(1);
});
test('Crazy Weather, grade 2: the whole day in its own words',async({page})=>{
  test.setTimeout(240000);await page.setViewportSize({width:1280,height:720});const errors=await open(page,{},'&grade=2&unit=3&rounds=2'),said=new Set<string>(),end=await play(page,async s=>{said.add(s.phase);expect(s.grade).toBe(2);expect(await page.locator('#say').textContent()).not.toMatch(/put on|wear/i);});
  expect([...said]).toEqual(['school','rain','windy','snow','beach','twist','party']);expect(end.shots).toEqual(['school','rain','windy','snow','twist','party']);expect(end.gold).toBe(end.total);expect(errors).toEqual([]);
});
test('Crazy Weather, grade 2: rain on a phone, weather and colour questions; the menu changes the grade',async({page})=>{
  test.setTimeout(180000);await page.setViewportSize({width:390,height:844});const errors=await open(page,{scene:1,grade:2}),asked:string[]=[];
  for(;;){const s=await next(page);if(s.screen==='end')break;if(s.ask){asked.push(s.ask);await page.click(`.face[data-face="${s.ask}"]`);await expect.poll(async()=>(await state(page)).ask).not.toBe(s.ask);continue;}await inside(page,'.item',390,844);await page.click(`.item[data-item="${s.want}"]`);await expect.poll(async()=>(await state(page)).at,{timeout:15000}).toBe(s.at+1);}
  const end=await state(page);expect(asked).toEqual(['raining','yellow']);expect(end.on.can).toMatchObject({hold:'umbrella',feet:'boots',over:'jacket'});await expect(page.locator('#caption')).toContainText("I've got");
  await page.click('#exit');await expect(page.locator('#grades [data-v="2"]')).toHaveAttribute('aria-checked','true');await page.click('#grades [data-v="3"]');await expect(page.locator('#place')).toContainText('Rainy road');await page.click('#play');const three=await next(page);expect(three.grade).toBe(3);expect(three.ask).toBe('angry');expect(errors).toEqual([]);
});
