import {expect,test,type Page} from '@playwright/test';
type State={screen:string;phase:string;busy:boolean;round:number;rounds:number;team:0|1;open:boolean[];asked:[string,boolean][];now:string;sound:'clear'|'fast'|'low';wrong:number;secret:number;need:number[];kids:string[][];acts:string[];found:{stars:number;team:number;questions:number}[];cells:{x:number;y:number;open:number}[];u:number};
const state=(p:Page)=>p.evaluate(()=>(window as unknown as {friend:{state:State}}).friend.state);
const open=async(p:Page,q:string,set:object={})=>{const errors:string[]=[];p.on('pageerror',e=>errors.push(e.message));await p.emulateMedia({reducedMotion:'reduce'});await p.addInitScript(s=>localStorage.setItem('secret-friend',JSON.stringify(s)),{sound:0,level:'six',long:false,teams:false,...set});await p.goto('/games/secret-friend/?test=1'+q);await expect(p.locator('#play')).toBeVisible({timeout:60000});await p.click('#play');return errors;};
const next=async(p:Page)=>{await expect.poll(async()=>{const s=await state(p);return s.screen==='end'||(s.phase==='found'?p.locator('#reveal').isVisible():!s.busy);},{timeout:30000}).toBe(true);return state(p);};
const best=(s:State)=>{const left=s.kids.filter((_,i)=>s.open[i]),d=(a:string)=>Math.abs(left.filter(k=>k.includes(a)).length*2-left.length);return s.acts.filter(a=>!s.asked.some(x=>x[0]===a)).sort((a,b)=>d(a)-d(b))[0];};
const act=(p:Page,a:string)=>p.locator(`.act[data-act="${a}"]`),win=(p:Page,i:number)=>p.locator(`.win[data-kid="${i}"]`);
/** Bir adım: soru sorar, anlaşılmayan cevaba yardım ister, bir perde kapatır ya da sıradaki arkadaşa geçer. */
async function step(p:Page,s:State){
  if(s.phase==='ask'){await act(p,best(s)).click();await expect.poll(async()=>(await state(p)).phase).not.toBe('ask');}
  else if(s.phase==='help'){expect(['fast','low']).toContain(s.sound);await expect(p.locator('#bubble')).toHaveClass(/odd/);await p.click(`[data-help=${s.sound}]`);await expect.poll(async()=>(await state(p)).sound).toBe('clear');}
  else if(s.phase==='close'){const n=s.need[0];expect(n).not.toBe(s.secret);await win(p,n).click();await expect.poll(async()=>(await state(p)).open[n]).toBe(false);}
  else if(s.phase==='found'){expect(s.open.indexOf(true)).toBe(s.secret);await expect(p.locator('#loves button')).toHaveCount(3);await expect(p.locator('#next')).toBeInViewport({ratio:.95});await p.click('#next');await expect.poll(async()=>{const n=await state(p);return n.screen==='end'||n.round>s.round;}).toBe(true);}
}
async function play(p:Page,each?:(s:State)=>Promise<void>){for(let i=0;i<260;i++){const s=await next(p);if(s.screen==='end')return s;await each?.(s);await step(p,s);}throw Error('bitmedi');}
/** Pencereler, kartlar ve düğmeler ekranda, üst üste binmeden */
async function tidy(p:Page,w:number,h:number){
  const box=async(q:string)=>Promise.all((await p.locator(q).all()).map(async e=>(await e.boundingBox())!)),wins=await box('.win'),acts=await box('.act'),top=(await box('#card'))[0],tray=(await box('#tray'))[0],bar=(await box('#bottom'))[0];
  for(const [n,l] of [['win',wins],['act',acts]] as const)l.forEach((a,i)=>{expect(a.x,n).toBeGreaterThan(-3);expect(a.x+a.width,n).toBeLessThan(w+3);expect(a.y+a.height,n).toBeLessThan(h);l.forEach((b,j)=>{if(j>i)expect(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)<3||Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)<3,n+i+j).toBe(true);});});
  for(const a of wins){expect(a.y).toBeGreaterThan(top.y+top.height-8);expect(a.y+a.height).toBeLessThan(tray.y+6);expect(a.width).toBeGreaterThan(48);}expect(tray.y+tray.height).toBeLessThan(bar.y+3);for(const e of await p.locator('.act').all())expect(await e.evaluate(x=>x.scrollWidth<=x.clientWidth+2&&x.scrollHeight<=x.clientHeight+3)).toBe(true);
  if(w>h)for(const b of await box('#help button')){expect(b.x+b.width).toBeLessThan(w+1);expect(b.y+b.height).toBeLessThan(bar.y+3);}
}
test('Secret Friend: six friends, whole short game on a phone',async({page})=>{
  test.setTimeout(180000);await page.setViewportSize({width:390,height:844});const errors=await open(page,'');await next(page);await tidy(page,390,844);const end=await play(page);expect(end.found).toHaveLength(2);for(const f of end.found){expect(f.stars).toBeGreaterThan(1);expect(f.questions).toBeLessThan(5);}
  await expect(page.locator('#album button')).toHaveCount(2);await page.locator('#album button').first().click();await expect(page.locator('#line')).toContainText('I like');await expect(page.locator('#more')).toBeInViewport({ratio:.95});expect(errors).toEqual([]);
});
test('Secret Friend: twelve friends and two teams on the smartboard',async({page})=>{
  test.setTimeout(240000);await page.setViewportSize({width:1920,height:1080});const errors=await open(page,'',{level:'twelve',teams:true});await next(page);await tidy(page,1920,1080);let last=-1,q=-1;
  const end=await play(page,async s=>{if(s.phase==='ask'){if(s.round===last&&s.asked.length===q+1)expect(s.team).not.toBe(-1);last=s.round;q=s.asked.length;expect(s.team).toBe((s.round+s.asked.length)%2);}});expect(end.found).toHaveLength(2);await expect(page.locator('#etitle')).toHaveText(end.found[0].team===end.found[1].team?/team wins!/:"It's a draw!");expect(errors).toEqual([]);
});
for(const [name,width,height,level] of [['small phone',360,640,'six'],['small phone, twelve',360,640,'twelve'],['phone on its side',844,390,'twelve'],['tablet',768,1024,'twelve'],['4:3 board, read',1024,768,'read']] as const)test(`Secret Friend fits: ${name}`,async({page})=>{
  test.setTimeout(90000);await page.setViewportSize({width,height});const errors=await open(page,'',{level});await next(page);await tidy(page,width,height);await expect(page.locator('.act .pic')).toHaveCount(level==='read'?0:level==='six'?6:8);
  await page.evaluate(()=>{(window as unknown as {friend:{sound:string}}).friend.sound='low';});await act(page,best(await state(page))).click();expect((await next(page)).phase).toBe('help');for(const b of await page.locator('#help button').all())await expect(b).toBeInViewport({ratio:.98});await expect(page.locator('#bubble')).toBeInViewport({ratio:.98});expect(errors).toEqual([]);
});
test('Secret Friend: every activity fits on its card',async({page})=>{
  test.setTimeout(120000);for(const [w,h,level] of [[360,640,'twelve'],[1024,768,'read'],[1280,720,'twelve'],[844,390,'read']] as const){await page.setViewportSize({width:w,height:h});await open(page,'',{level});await next(page);
    const bad=await page.evaluate(()=>{const c=document.querySelector<HTMLElement>('.act')!,l=c.lastChild!,f=(window as unknown as {friend:{all:string[];cls(e:string):string}}).friend,out:string[]=[];for(const e of f.all){c.className=f.cls(e);l.textContent=e;const r=document.createRange();r.selectNodeContents(l);const a=r.getBoundingClientRect(),b=c.getBoundingClientRect();if(a.left<b.left+1||a.right>b.right-1||a.bottom>b.bottom-1||a.top<b.top)out.push(e);}return out;});expect(bad,`${w}x${h} ${level}`).toEqual([]);}
});
test('Secret Friend: the right sentence helps, the other one does not; a wrong curtain stays open',async({page})=>{
  test.setTimeout(90000);await page.setViewportSize({width:1280,height:720});const errors=await open(page,'');const sound=(v:string)=>page.evaluate(x=>{(window as unknown as {friend:{sound:string}}).friend.sound=x;},v);let s=await next(page);
  await win(page,0).click();expect((await state(page)).open[0]).toBe(true); // soru sırasında çocuk sevdiklerini söyler
  await sound('fast');await act(page,best(s)).click();s=await next(page);expect([s.phase,s.sound]).toEqual(['help','fast']);await page.click('[data-help=low]');s=await next(page);expect([s.phase,s.sound,s.asked.length]).toEqual(['help','fast',0]);await page.click('[data-help=fast]');s=await next(page);expect(s.asked).toHaveLength(1);await expect(page.locator('#bubble')).toContainText(s.asked[0][1]?'Yes, I do.':"No, I don't.");
  expect(s.phase).toBe('close');for(const n of [1,2]){await win(page,s.secret).click();await expect.poll(async()=>(await state(page)).wrong).toBe(n);}expect((await state(page)).open[s.secret]).toBe(true);await expect(page.locator('.win.hint')).toHaveCount(s.need.length);expect(errors).toEqual([]);
});
