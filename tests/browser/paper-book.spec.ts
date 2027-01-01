import {expect,test,type Page} from '@playwright/test';
import {spawn,type ChildProcess} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
// The Paper Book: iki bölüm baştan sona, yanlış cevap, seviyeler, okuma ve klavye.
const port=26000+Math.floor(Math.random()*6000),root=`http://127.0.0.1:${port}/`,dir=mkdtempSync(join(tmpdir(),'paper-'));
let php:ChildProcess;
test.beforeAll(async()=>{php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;i<60;i++){if(await fetch(root).then(()=>true,()=>false))break;await new Promise(r=>setTimeout(r,100))}});
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})});
type Book={spot(id:string):number[];ids():string[];ready():boolean;right():string;page():string;speed(n:number):void;log:string[]};
const book=<T>(page:Page,f:(b:Book)=>T)=>page.evaluate(`(${f})(window.paperBook)`) as Promise<T>;
async function open(page:Page,keep={}){const errors:string[]=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await page.addInitScript(k=>{if(!localStorage.getItem('paper-book-world'))localStorage.setItem('paper-book-world',JSON.stringify({quality:'low',...k}))},keep);
 await page.goto(root+'games/paper-book/?world=1&test=1');await expect(page.locator('#play')).toBeVisible({timeout:90000});await book(page,b=>b.speed(6));return errors}
const ready=(page:Page)=>expect.poll(()=>book(page,b=>b.ready()),{timeout:60000,intervals:[100]}).toBe(true);
async function tap(page:Page,id:string){await ready(page);const [x,y]=await page.evaluate(i=>(window as unknown as {paperBook:Book}).paperBook.spot(i),id);await page.mouse.click(x,y)}

for(const [chapter,level,w,h] of [[0,1,390,844],[1,3,844,390]] as const)test(`chapter ${chapter+1}, read from the first page to the last (${w}x${h})`,async({page})=>{
 test.setTimeout(400000);await page.setViewportSize({width:w,height:h});const errors=await open(page,{chapter,level});await page.click('#play');const seen=[];
 for(let i=0;i<8;i++){await ready(page);seen.push(await book(page,b=>b.page()));await expect(page.locator('#dots li')).toHaveCount(8);
  const say=page.locator('#note');await expect.poll(()=>say.evaluate(n=>{const b=n.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.bottom<=innerHeight&&n.scrollWidth<=n.clientWidth+1}),{message:seen[i],timeout:20000}).toBe(true);
  // Dokunulacak üç şey de ekranda ve yazının üstünde kalır.
  for(const id of await book(page,b=>b.ids())){const [x,y]=await page.evaluate(k=>(window as unknown as {paperBook:Book}).paperBook.spot(k),id);expect(await page.evaluate(([x,y])=>document.elementFromPoint(x,y)?.id,[x,y]),`${seen[i]} ${id}`).toBe('stage')}
  await tap(page,await book(page,b=>b.right()));await expect(page.locator('#next')).toHaveText(i<7?'Turn the page':'Finish',{timeout:60000});await page.click('#next')}
 expect(new Set(seen).size).toBe(8);await expect(page.locator('#end')).toBeVisible();await expect(page.locator('#estars li.gold')).toHaveCount(8);await expect(page.locator('#etitle')).toHaveText(chapter?'You finished the book!':'You finished chapter 1!');
 if(!chapter){await page.click('#more');await ready(page);expect(await book(page,b=>b.page())).toBe('boats')}else{await page.click('#exit');await expect(page.locator('#play')).toBeVisible({timeout:60000})}
 expect(errors).toEqual([]);
});
test('a wrong answer shows what happens, then the page can be read again; menu, keys and sound',async({page})=>{
 test.setTimeout(240000);await page.setViewportSize({width:900,height:600});const errors=await open(page);
 await page.locator('#level button').nth(1).click();await page.locator('#aloud button').nth(1).click();await expect(page.locator('#level button').nth(1)).toHaveAttribute('aria-checked','true');
 await page.click('#play');await ready(page);await expect(page.locator('#say')).toHaveText('Pip is hungry. Pick the red apple.');expect(await book(page,b=>b.log)).toContain('say apple-2');
 await tap(page,'green');await expect(page.locator('#say')).toHaveText('Oh no! A worm lives in the green apple.',{timeout:60000});await expect(page.locator('#next')).toHaveText('Read again');await page.click('#next');
 await ready(page);await page.keyboard.press('Space');await page.keyboard.press('1');await expect(page.locator('#say')).toHaveText('Yum! Pip likes the red apple.',{timeout:60000});await expect(page.locator('#dots li').first()).toHaveClass(/done/);
 await page.click('#sound');await expect(page.locator('#sound')).toHaveAttribute('aria-pressed','false');await page.click('#home');await expect(page.locator('#play')).toBeVisible({timeout:60000});
 await page.reload();await expect(page.locator('#play')).toBeVisible({timeout:90000});await expect(page.locator('#level button').nth(1)).toHaveAttribute('aria-checked','true');await expect(page.locator('#sound')).toHaveAttribute('aria-pressed','false');
 expect(errors).toEqual([]);
});
