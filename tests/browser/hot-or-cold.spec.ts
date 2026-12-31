import {expect,test,type Page} from '@playwright/test';
type State={screen:string;busy:boolean;at:number;total:number;want:string;cloth:string;who:string;clue:boolean;shown:string[];misses:number;stars:number;sky:string;fx:Record<string,number>;ice:number;cold:number;on:string[]};
const state=(p:Page)=>p.evaluate(()=>(window as unknown as {weather:{state:State}}).weather.state);
const ready=async(p:Page,at?:number)=>{await expect.poll(async()=>{const s=await state(p);return s.screen==='play'&&!s.busy&&(at===undefined||s.at===at);},{timeout:30000}).toBe(true);return state(p);};
const open=async(p:Page,q='')=>{const errors:string[]=[];await p.emulateMedia({reducedMotion:'reduce'});p.on('pageerror',e=>errors.push(e.message));await p.goto('/games/hot-or-cold/?test=1'+q);await expect(p.locator('#play')).toBeVisible({timeout:60000});await expect(p.locator('#play')).toBeInViewport({ratio:.95});await p.click('#play');return errors;};
for(const [name,width,height] of [['phone',390,844],['board',1920,1080],['small',844,390]] as const)test(`a whole round of Hot or Cold?: ${name}`,async({page})=>{
  test.setTimeout(240000);await page.setViewportSize({width,height});const short=name==='board',errors=await open(page,short?'&rounds=10':'');/* büyük ekran GitHub'da yavaş çizilir */let s=await ready(page,0);const total=s.total;expect(total).toBe(short?10:30);
  for(let i=0;i<total;i++){
    s=await ready(page,i);await expect(page.locator('#cards .sky')).toHaveCount(4);await expect(page.locator('#say')).toContainText(s.cloth);expect(s.on).toContain(s.cloth);
    if(i<2||s.clue)for(const e of await page.locator('#cards .sky').all()){const b=(await e.boundingBox())!;expect(b.x).toBeGreaterThan(-6);expect(b.x+b.width).toBeLessThan(width+6);expect(b.y).toBeGreaterThan(0);expect(b.y+b.height).toBeLessThan(height+4);expect(Math.min(b.width,b.height)).toBeGreaterThan(64);}
    if(i===1){ // Yanlış hava da arkada başlar; kart söner, soru sürer. İkinci yanlışta doğrusu parlar.
      const bad=s.shown.filter(x=>x!==s.want);for(const [n,x] of bad.slice(0,2).entries()){await page.locator(`.sky[data-sky=${x}]`).click();await expect.poll(async()=>(await state(page)).sky).toBe(x);const a=await ready(page,1);expect([a.misses,a.want]).toEqual([n+1,s.want]);expect(a.ice).toBe(0);await expect(page.locator(`.sky[data-sky=${x}]`)).toHaveClass(/off/);}
      await expect(page.locator(`.sky[data-sky=${s.want}]`)).toHaveClass(/hint/);
    }
    await page.locator(`.sky[data-sky=${s.want}]`).click();await expect.poll(async()=>(await state(page)).sky).toBe(s.want);
  }
  await expect.poll(async()=>(await state(page)).screen,{timeout:30000}).toBe('end');s=await state(page);expect(s.stars).toBe(total-1);await expect(page.locator('#all .sky')).toHaveCount(10);await expect(page.locator('#more')).toBeInViewport({ratio:.95});
  for(const x of ['snowing','hot','foggy']){await page.locator(`#all .sky[data-sky=${x}]`).click();await expect.poll(async()=>(await state(page)).sky).toBe(x);await expect(page.locator('#caption')).toHaveText(`It's ${x}!`);}
  await page.click('#exit');await expect(page.locator('#play')).toBeVisible();expect(errors).toEqual([]);
});
