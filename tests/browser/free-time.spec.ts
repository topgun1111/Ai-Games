import {test,expect,type Page} from '@playwright/test';
type State={screen:string;busy:boolean;asked?:string;like?:string;not?:string;marks:{team:number;gold:boolean}[];team:number;misses:number;total:number};
const state=(p:Page)=>p.evaluate(()=>(window as unknown as {club:{state:State}}).club.state);
const open=async(p:Page,o:Record<string,unknown>={})=>{const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(o=>localStorage.setItem('free-time',JSON.stringify({sound:0,set:'1',...o})),o);await p.goto('/games/free-time/?grade=4&unit=4&test=1');await expect(p.locator('#title')).toBeVisible({timeout:60000});await p.locator('#play').click();return errors;};
const ready=(p:Page)=>expect.poll(async()=>{const s=await state(p);return s.screen==='end'||!s.busy;},{timeout:40000,intervals:[50]}).toBe(true);
const more=(p:Page,n:number)=>expect.poll(async()=>(await state(p)).marks.length,{timeout:20000,intervals:[50]}).toBe(n);
test('kelimeler: yanlış balon adını söyler, bütün etkinlikler geçer',async({page})=>{
  test.setTimeout(180000);const errors=await open(page);const seen=new Set<string>();
  for(let i=0;i<16;i++){
    await ready(page);let s=await state(page);seen.add(s.asked!);
    if(!i){await page.locator(`.bubble:not([data-act="${s.asked}"])`).first().dispatchEvent('pointerdown',{button:0});await expect.poll(async()=>(await state(page)).misses).toBe(1);await ready(page);s=await state(page);}
    await page.locator(`.bubble[data-act="${s.asked}"]`).dispatchEvent('pointerdown',{button:0});await more(page,i+1);
  }
  await expect(page.locator('#end')).toBeVisible({timeout:20000});expect(seen.size).toBe(16);await expect(page.locator('#result')).toContainText('15 / 16');expect(errors).toEqual([]);
});
test('dinle ve ayır: sürükleyerek ve dokunarak, yanlış kutu geri verir',async({page})=>{
  test.setTimeout(180000);await page.setViewportSize({width:1920,height:1080});const errors=await open(page,{mode:'listen'});
  const drag=async(act:string,box:string)=>{const a=(await page.locator(`.pcard[data-act="${act}"]`).boundingBox())!,b=(await page.locator(`[data-box=${box}]`).boundingBox())!;await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:4});await page.mouse.up();};
  for(let i=0;i<8;i++){
    await ready(page);const s=await state(page);if(!i){await drag(s.like!,'not');await expect.poll(async()=>(await state(page)).misses).toBe(1);await ready(page);await expect(page.locator('.hole .pcard')).toHaveCount(0);}
    if(i%2){await page.locator(`.pcard[data-act="${s.like}"]`).click();await page.locator('[data-box=like]').click();}else await drag(s.like!,'like');await drag(s.not!,'not');await more(page,i+1);
  }
  await expect(page.locator('#end')).toBeVisible({timeout:20000});await expect(page.locator('#result')).toContainText('7 / 8');expect(errors).toEqual([]);
});
test('cümle kur, iki takım: yanlış sıra çözülür, sıra değişir; ters cümle de doğrudur',async({page})=>{
  test.setTimeout(180000);await page.setViewportSize({width:1024,height:768});const errors=await open(page,{mode:'build',level:'easy',teams:true});
  const lay=async(l:string[])=>{for(const w of l)await page.locator(`.tray .tile[data-w="${w}"]`).first().click();};
  for(let i=0;i<8;i++){
    await ready(page);const s=await state(page),a=['I','like',s.like!],b=['I',"don't",'like',s.not!];
    if(!i){await lay(['I','like',s.not!,'but',...b.slice(0,3),s.like!]);await expect.poll(async()=>(await state(page)).misses).toBe(1);await ready(page);await expect(page.locator('.line .tile')).toHaveCount(2);expect((await state(page)).team).toBe(1);await lay([s.like!,'but',...b]);}
    else await lay(i%2?[...b,'but',...a]:[...a,'but',...b]);
    if(i<7)await more(page,i+1);
  }
  await expect(page.locator('#end')).toBeVisible({timeout:20000});const m=(await state(page)).marks;expect(m).toHaveLength(8);expect(m[0]).toEqual({team:1,gold:false});expect(m[1]).toEqual({team:0,gold:true});await expect(page.locator('#etitle')).toHaveText("It's a draw!");expect(errors).toEqual([]);
});
test('telefon: uzun cümlenin bütün kelimeleri ekrandadır',async({browser})=>{
  const c=await browser.newContext({viewport:{width:360,height:640},hasTouch:true,isMobile:true}),page=await c.newPage(),errors=await open(page,{mode:'build',level:'hard',set:'all'});await ready(page);
  for(const e of await page.locator('.tile').all()){const b=(await e.boundingBox())!;expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(360);expect(b.y+b.height).toBeLessThanOrEqual(640);}
  await page.locator('.tray .tile').first().tap();await expect(page.locator('.line .tile')).toHaveCount(1);await page.locator('.line .tile').tap();await expect(page.locator('.line .tile')).toHaveCount(0);expect(errors).toEqual([]);await c.close();
});
