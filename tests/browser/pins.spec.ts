import {expect,test} from '@playwright/test';
import {spawn,type ChildProcess} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
// Paneldeki Pinler sayfası: şifre ister; başlatma, atlama, öne alma ve durdurma akışa yansır (docs/PINTEREST.md).
const port=25000+Math.floor(Math.random()*6000),root=`http://127.0.0.1:${port}/`,dir=mkdtempSync(join(tmpdir(),'pinler-'));
let php:ChildProcess;
test.beforeAll(async()=>{php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}});for(let i=0;i<60;i++){if(await fetch(root).then(()=>true,()=>false))break;await new Promise(r=>setTimeout(r,100))}});
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})});
const feed=async(b:string)=>[...(await (await fetch(`${root}rss/${b}/`)).text()).matchAll(/playtown-pin:([^<]+)/g)].map(m=>m[1]);
test('Pinler • sıra panelden yönetilir, şifresiz değiştirilemez',async({page})=>{
 test.setTimeout(90000);await page.setViewportSize({width:360,height:740});const errors:string[]=[];page.on('console',m=>{if(/Content Security/i.test(m.text()))errors.push(m.text())});
 await page.goto(root+'dashboard/pins.php');await expect(page).toHaveURL(root+'bank/?next=pins');
 await page.fill('#gate-password','teacher-123');await page.click('#gate-button');await expect(page).toHaveURL(root+'dashboard/pins.php');
 await expect(page.locator('.status')).toContainText('Paylaşım kapalı');expect(await feed('reading')).toHaveLength(1);
 const refused=await fetch(root+'dashboard/pins.php',{method:'POST',body:new URLSearchParams({do:'start:games'}),redirect:'manual'});expect(refused.status).toBe(303);
 await page.reload();await expect(page.locator('.status')).toContainText('Paylaşım kapalı');
 for(const name of ['English Games for Kids','English Reading for Kids','4. Sınıf İngilizce'])await page.getByRole('button',{name:'Bağladım, başlat: '+name}).click();
 await expect(page.locator('.status')).toContainText('Paylaşım açık');await expect(page.locator('.pins').first().locator('li').first()).toContainText('yaklaşık');
 await expect.poll(()=>page.locator('.pins img').first().evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBe(1000);
 await expect(page.getByRole('button',{name:'Günde 3 pin'})).toHaveAttribute('aria-pressed','true');await page.getByRole('button',{name:'Günde 1 pin'}).click();await expect(page.getByRole('button',{name:'Günde 1 pin'})).toHaveAttribute('aria-pressed','true');await expect(page.getByText('günde en çok 1 yeni pin')).toBeVisible();
 const title=(await page.locator('.pins').first().locator('h3').nth(3).textContent())!;
 await page.getByRole('button',{name:'Öne al: '+title}).click();await expect(page.locator('.pins').first().locator('h3').first()).toHaveText(title);await expect(page.locator('.pins').first().locator('li').first()).toContainText('öne alındı');
 await page.getByRole('button',{name:'Atla: '+title}).click();await expect(page.getByRole('button',{name:'Sıraya geri koy: '+title})).toBeVisible();
 // İlk başlayan pano günün üç pinini alır; sonra başlayanlar yalnız ilk pinini.
 for(const [b,n] of [['games',3],['reading',1],['4-sinif',1]] as const)expect(await feed(b),b).toHaveLength(n);
 for(const width of [320,360,1280]){await page.setViewportSize({width,height:800});expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),String(width)).toBeLessThanOrEqual(0);if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,`pinler-${width}.png`)})}
 await page.getByRole('button',{name:'Hepsini durdur'}).click();await expect(page.locator('.status')).toContainText('Paylaşım kapalı');expect(errors).toEqual([]);
});
test('First Reading • kitabın sahneleri cümleleriyle görünür, pinden gelen kendi resmini bulur',async({page})=>{
 await page.setViewportSize({width:360,height:740});await page.goto(root+'topics/reading-sentences/?pin=river#walk-over-the-bridge');
 const pictures=page.locator('.scenes img');await expect(pictures).toHaveCount(16);const one=page.locator('#walk-over-the-bridge');await expect(one).toBeInViewport();await expect(one).toContainText('Walk over the bridge.');
 await expect.poll(()=>one.locator('img').evaluate((i:HTMLImageElement)=>i.naturalWidth)).toBe(1200);expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
 if(process.env.SHOTS){await page.setViewportSize({width:900,height:900});await one.scrollIntoViewIfNeeded();await page.waitForTimeout(600);await page.screenshot({path:join(process.env.SHOTS,'sahneler.png')})}
});
