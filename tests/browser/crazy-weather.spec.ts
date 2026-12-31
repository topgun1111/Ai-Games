import {expect,test,type Page} from '@playwright/test';
type State={screen:string;busy:boolean;at:number;total:number;want?:string;who?:'can'|'elif';ask:string;misses:number;stars:number;front:number;worn:Record<'can'|'elif',string[]>;ice:number[]};
const state=(p:Page)=>p.evaluate(()=>(window as unknown as {weather:{state:State}}).weather.state);
const ready=async(p:Page)=>{await expect.poll(async()=>{const s=await state(p);return s.screen==='play'&&!s.busy;},{timeout:30000}).toBe(true);return state(p);};
const open=async(p:Page,q='')=>{const errors:string[]=[];await p.emulateMedia({reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));await p.goto('/games/crazy-weather/?test=1'+q);await expect(p.locator('#play')).toBeVisible({timeout:60000});await p.click('#play');return errors;};
const feel=async(p:Page)=>{const s=await ready(p);expect(s.ask).not.toBe('');await p.click(`.face[data-face=${s.ask}]`);};
for(const [name,width,height] of [['phone',390,844],['board',1920,1080],['small',844,390]] as const)test(`a whole round of Crazy Weather: ${name}`,async({page})=>{
  test.setTimeout(150000);await page.setViewportSize({width,height});const errors=await open(page);await feel(page);
  for(let i=0;i<10;i++){
    await expect.poll(async()=>{const s=await state(page);return !s.busy&&!s.ask&&s.at===i;},{timeout:30000}).toBe(true);const s=await state(page);
    for(const e of await page.locator('.item').all()){const b=(await e.boundingBox())!;expect(b.x).toBeGreaterThan(-12);expect(b.x+b.width).toBeLessThan(width+12);expect(b.y+b.height).toBeLessThan(height+8);expect(b.width).toBeGreaterThan(60);}
    if(i===1){await page.locator('.item[data-item=swimsuit],.item[data-item=shorts],.item[data-item=sandals],.item[data-item=sunglasses]').first().click();await expect.poll(async()=>(await state(page)).misses).toBe(1);const n=await ready(page);expect([n.at,n.want]).toEqual([i,s.want]);expect(n.ice).toEqual([0,0]);}
    await page.locator(`.item[data-item=${s.want}]`).click();
  }
  await feel(page);await expect.poll(async()=>(await state(page)).screen,{timeout:30000}).toBe('end');const s=await state(page);expect(s.stars).toBe(9);expect(s.worn.can).toHaveLength(5);expect(s.worn.elif).toHaveLength(5);
  await expect(page.locator('#worn button')).toHaveCount(5);await expect(page.locator('#more')).toBeInViewport({ratio:.95});await expect(page.locator('#polaroid')).toBeInViewport({ratio:.9});expect(errors).toEqual([]);
});
test('Crazy Weather: clothes can be dragged',async({page})=>{
  test.setTimeout(90000);await page.setViewportSize({width:1280,height:720});await open(page);await feel(page);await expect.poll(async()=>{const s=await state(page);return !s.busy&&!s.ask;},{timeout:30000}).toBe(true);const s=await state(page),b=(await page.locator(`.item[data-item=${s.want}]`).boundingBox())!;
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2+60,b.y+30,{steps:3});await page.mouse.up();expect((await state(page)).worn.can).toHaveLength(0);
  await page.mouse.move(b.x+b.width/2,b.y+b.height/2);await page.mouse.down();await page.mouse.move(1280*.265-90,420,{steps:8});await page.mouse.up();await expect.poll(async()=>(await state(page)).worn.can.length,{timeout:15000}).toBe(1);
});
