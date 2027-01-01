// Açılış ekranındaki "i" düğmesi (scripts/share-tags.mjs, guide): her oyunda açılır, kapanır, oyunu başlatmaz ve oyunda görünmez.
import {expect,test} from '@playwright/test';
import {spawn,type ChildProcess} from 'node:child_process';
import {mkdtempSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const port=24000+Math.floor(Math.random()*4000),root=`http://127.0.0.1:${port}/`,dir=mkdtempSync(join(tmpdir(),'about-'));
let php:ChildProcess;
test.beforeAll(async()=>{
 php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir,WORD_BANK_SEED_APPROVED:''}});
 for(let i=0;i<50;i++){if(await fetch(root).then(()=>true,()=>false))break;await new Promise(r=>setTimeout(r,100))}
});
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})});
const title=':is(section#title,main#menu,main#home):not([hidden])';

for(const game of readdirSync('games'))test(`About • ${game}`,async({page})=>{
 test.setTimeout(90000);
 await page.setViewportSize({width:360,height:640});
 await page.goto(root+`games/${game}/`);
 const button=page.locator('#about-game>summary'),panel=page.locator('#about-game>div');
 await expect(page.locator(title)).toBeVisible({timeout:60000});await expect(button).toBeVisible();await expect(panel).toBeHidden();
 expect(await button.locator('circle').evaluate(c=>c.getBoundingClientRect().width)).toBeGreaterThan(25); // simge gerçekten çizilir
 await button.click();await expect(panel).toBeVisible();
 // Yazı ekrana sığar ve bağlantılar vardır.
 expect(await panel.evaluate(p=>p.scrollWidth-p.clientWidth)).toBeLessThanOrEqual(0);
 const link=panel.locator('a').first();expect((await page.request.get(await link.evaluate(a=>(a as HTMLAnchorElement).href))).status()).toBe(200);
 await button.click();await expect(panel).toBeHidden();
 // Klavyeyle açıp kapatmak oyunu başlatmaz.
 await button.focus();await page.keyboard.press('Enter');await expect(panel).toBeVisible();
 await page.keyboard.press('Enter');await expect(panel).toBeHidden();await expect(page.locator(title)).toBeVisible();
 // Katlanır telefon açılıp kapanırken (ve en küçük telefonda) açılış ekranının bütün düğmeleri ekranda kalır ya da kaydırılarak ulaşılır.
 for(const [width,height] of [[280,653],[320,568],[344,882],[604,681],[717,512],[882,344]]){
  await page.setViewportSize({width,height});
  await expect.poll(()=>page.evaluate(()=>{
   const scrolls=(e:Element)=>{for(let x:Element|null=e;x;x=x.parentElement)if(/auto|scroll/.test(getComputedStyle(x).overflowY)&&x.scrollHeight>x.clientHeight+1)return true;return false};
   return [...document.querySelectorAll('button,a,select')].filter(e=>{
    if(e.closest('#about-game')||!e.checkVisibility({visibilityProperty:true,opacityProperty:true}))return false;
    const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return false;
    return r.right>innerWidth+1||r.left<-1||(r.bottom>innerHeight+1||r.top<-1)&&!scrolls(e);
   }).map(e=>e.id||e.textContent!.trim().slice(0,20));
  }),{message:`${game} ${width}x${height}`,timeout:8000}).toEqual([]);
 }
 // Açılış ekranı kapanınca düğme de gider.
 await page.locator(title).evaluate(e=>{(e as HTMLElement).hidden=true});await expect(button).toBeHidden();
});
