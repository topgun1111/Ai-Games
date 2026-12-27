import {test,expect,type Page} from '@playwright/test';
type State={screen:string;busy:boolean;asked?:string;wanted?:string;marks:{team:number;gold:boolean}[];team:number;misses:number;on:Record<string,string>};
type Hook={state:State;tile(k:string):{x:number;y:number};slot(i:string,k:string):{x:number;y:number};zone(w:string):{x:number;y:number}};
const state=(p:Page)=>p.evaluate(()=>(window as unknown as {achoo:Hook}).achoo.state);
const at=(p:Page,f:'tile'|'slot'|'zone',...a:string[])=>p.evaluate(([f,a])=>{const h=(window as unknown as {achoo:Hook}).achoo as unknown as Record<string,(...x:string[])=>{x:number;y:number}>;return h[f as string](...a as string[]);},[f,a] as const);
const PAIR=['eye','ear','arm','hand','leg','foot'],slotId=(k:string)=>PAIR.includes(k)?k+'R':k;
const open=async(p:Page,o:Record<string,unknown>={})=>{const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(o=>localStorage.setItem('achoo',JSON.stringify({sound:0,...o})),o);await p.goto('/games/achoo/?grade=2&unit=3&test=1');await expect(p.locator('#title')).toBeVisible({timeout:60000});return errors;};
const ready=(p:Page)=>expect.poll(async()=>{const s=await state(p);return s.screen==='end'||!s.busy;},{timeout:40000}).toBe(true);
async function put(p:Page,k:string,s:string){const a=await at(p,'tile',k),b=await at(p,'slot',s,k);await p.mouse.click(a.x,a.y);await p.mouse.click(b.x,b.y);}
async function play(p:Page,read:boolean,kinds:string[]=[]){
  for(let i=0;i<40;i++){await ready(p);const s=await state(p);if(s.screen==='end')return;
    if(s.wanted){const z=await at(p,'zone',s.wanted);await p.mouse.click(z.x,z.y);}
    else{const k=read?kinds.find(k=>!Object.values(s.on).includes(k))!:s.asked!;const n=s.marks.length;await put(p,k,slotId(k));await expect.poll(async()=>(await state(p)).marks.length).toBe(n+1);}
    await p.waitForTimeout(60);}
}
test('dinleme: yanlış yer komik görünür ve geri döner, doğru parçalar takılır, tur biter',async({page})=>{
  test.setTimeout(180000);const errors=await open(page);await page.locator('#play').click();await ready(page);
  const s=await state(page),wrong=['ear','hair','mouth'].find(k=>k!==s.asked)!;expect(s.on).toEqual({});await put(page,wrong,'nose');
  await expect.poll(async()=>(await state(page)).on.nose).toBe(wrong);await ready(page);const t=await state(page);expect(t.misses).toBe(1);expect(t.on).toEqual({});expect(t.asked).toBe(s.asked);
  await play(page,false);await expect(page.locator('#end')).toBeVisible();const e=await state(page);expect(e.marks).toHaveLength(10);expect(e.marks[0].gold).toBe(false);expect(e.marks[1].gold).toBe(true);await expect(page.locator('#result')).toContainText('9 / 10');expect(errors).toEqual([]);
});
test('okuma, iki takım: sıra her kelimede değişir',async({page})=>{
  test.setTimeout(180000);const errors=await open(page,{mode:'read',figure:'body',teams:true});await page.locator('#play').click();await ready(page);await play(page,true,['head','arm','hand','leg','foot']);
  await expect(page.locator('#end')).toBeVisible();expect((await state(page)).marks.map(m=>m.team)).toEqual([0,1,0,1,0,1,0,1,0,1]);await expect(page.locator('#etitle')).toHaveText("It's a draw!");expect(errors).toEqual([]);
});
test('serbest: her parça her yere takılır; telefonda parmakla sürüklenir',async({browser})=>{
  test.setTimeout(120000);const c=await browser.newContext({viewport:{width:390,height:780},hasTouch:true,isMobile:true}),page=await c.newPage(),errors=await open(page,{mode:'free'});await page.locator('#play').tap();
  await expect.poll(async()=>{const s=await state(page);return s.screen==='play'&&!s.busy;},{timeout:40000}).toBe(true);
  for(const [k,s] of [['foot','nose'],['hand','hair'],['eye','handL']]){const a=await at(page,'tile',k),b=await at(page,'slot',s,k);await page.touchscreen.tap(a.x,a.y);await page.touchscreen.tap(b.x,b.y);await expect.poll(async()=>(await state(page)).on[s]).toBe(k);}
  await page.locator('#sneeze').tap();await expect.poll(async()=>Object.keys((await state(page)).on).length,{timeout:20000}).toBe(0);expect(errors).toEqual([]);await c.close();
});
