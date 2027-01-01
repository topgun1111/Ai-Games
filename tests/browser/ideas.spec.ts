import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Fikir haritası, derlenmiş site ve gerçek PHP ile (docs/DASHBOARD.md).
const port=26000+Math.floor(Math.random()*6000),root=`http://127.0.0.1:${port}/`
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{
 dir=mkdtempSync(join(tmpdir(),'ideas-'));php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}})
 for(let i=0;;i++){try{await fetch(root+'404.php');break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
const text=`Yeni oyunlar !1
  Birinci oyun !1
    not: kısa bir açıklama
  İkinci oyun !2
    Bir ayrıntı
  Üçüncü ve adı epeyce uzun olduğu için iki satıra taşan oyun !3
  Yapılan oyun !1
Dersler !2
  Kartlar
  Çalışma kâğıtları !2
Eski işler !3
  [x] Biten iş`
test('Ideas • map, priorities, two devices and the encrypted copy',async({browser})=>{
 test.setTimeout(90000)
 const context=await browser.newContext({viewport:{width:390,height:844}}),page=await context.newPage(),errors:string[]=[]
 page.on('console',m=>{if(/Content Security/i.test(m.text()))errors.push(m.text())});page.on('pageerror',e=>errors.push(e.message))
 let github:string|null=null
 await context.route('https://raw.githubusercontent.com/**',r=>github?r.fulfill({body:github,headers:{'access-control-allow-origin':'*'}}):r.fulfill({status:404,headers:{'access-control-allow-origin':'*'}}))
 const saved=(p=page)=>expect(p.locator('#state')).toHaveText('Kaydedildi'),node=(name:string,p=page)=>p.locator('.node').filter({has:p.getByText(name,{exact:true})})
 await page.goto(root+'dashboard/ideas.php');await expect(page).toHaveURL(root+'bank/?next=ideas')
 // İlk şifre panelde belirlenir; giriş sonrası bu sayfaya dönülür.
 await page.fill('#gate-password','teacher-123');await page.click('#gate-button');await expect(page).toHaveURL(root+'dashboard/ideas.php')
 await page.getByRole('button',{name:'Metin'}).click();await page.fill('#b-text',text);await page.getByRole('button',{name:'Haritaya ekle'}).click();await saved()
 await expect(page.locator('.node:not(.root)')).toHaveCount(10);await page.click('#done');await expect(page.locator('.node:not(.root)')).toHaveCount(11);await page.click('#done')
 // Aynı metin iki kez eklenmez.
 await page.getByRole('button',{name:'Metin'}).click();await page.fill('#b-text',text);await page.getByRole('button',{name:'Haritaya ekle'}).click();await expect(page.locator('.node:not(.root)')).toHaveCount(10)
 // Hiçbir fikir başkasının üstüne binmez, sayfa yana taşmaz.
 for(const [w,h] of [[320,640],[390,844],[820,1180],[1280,800],[1920,1080]] as const){
  await page.setViewportSize({width:w,height:h});await page.getByRole('button',{name:'Sığdır'}).click()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),`${w}`).toBeLessThanOrEqual(0)
  expect(await page.evaluate(()=>{const r=[...document.querySelectorAll('.node')].map(n=>n.getBoundingClientRect());return r.some((a,i)=>r.some((b,j)=>j>i&&a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1))}),`${w}`).toBe(false)
  await shot(page,`fikir-${w}`)
 }
 await page.setViewportSize({width:390,height:844});await page.reload();await expect(node('Birinci oyun')).toBeVisible();await shot(page,'fikir-acilis')
 // Öncelik değişince sıra değişir; altına fikir eklenir.
 const names=()=>page.locator('.node:not(.root)>span').evaluateAll(l=>l.sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).map(x=>x.textContent))
 expect((await names()).indexOf('Kartlar')).toBeGreaterThan((await names()).indexOf('Çalışma kâğıtları'))
 await node('Kartlar').click();await shot(page,'fikir-pencere');await page.locator('.pick span',{hasText:'Önce'}).click();await page.getByRole('button',{name:'Altına ekle'}).click()
 await page.fill('#e-text','Renk kartları <b>');await page.click('#e-save');await saved();await expect(node('Renk kartları <b>')).toBeVisible()
 expect((await names()).indexOf('Kartlar')).toBeLessThan((await names()).indexOf('Çalışma kâğıtları'))
 // İkinci cihaz: ikisinin değişikliği de kalır.
 const other=await context.newPage();await other.goto(root+'dashboard/ideas.php');await expect(node('Dersler',other)).toBeVisible()
 await other.click('#add');await other.fill('#e-text','Öbür cihazdan');await other.click('#e-save');await saved(other);await other.close()
 await page.click('#add');await page.fill('#e-text','Bu cihazdan');await page.click('#e-save');await expect(node('Öbür cihazdan')).toBeVisible();await expect(node('Bu cihazdan')).toBeVisible();await saved()
 // Silme geri alınır; sıra listesi önceliğe göredir.
 const count=await page.locator('.node').count();await node('Yeni oyunlar').click();await page.click('#e-delete');await expect(page.locator('.node')).toHaveCount(count-6);await page.getByRole('button',{name:'Geri al'}).click();await expect(page.locator('.node')).toHaveCount(count);await saved()
 await page.click('#as-list');await expect(page.locator('#list h2').first()).toContainText('Önce');await shot(page,'fikir-liste');await page.click('#as-map')
 // Şifreli kopya: GitHub'a giden metin okunmaz, şifreyle geri gelir.
 await page.click('#copy');await page.click('#s-suggest');const password=await page.inputValue('#s-password');expect(password).toMatch(/^([a-z2-9]{5}-){4}[a-z2-9]{5}$/);await shot(page,'fikir-kopya')
 await page.getByRole('button',{name:'Bu şifreyi kullan'}).click();await expect(page.locator('#s-state')).toContainText('henüz kopya yok')
 github=await (await fetch(root+'dashboard/ideas-api.php?copy=1')).text();expect(github).not.toMatch(/oyun|Kart/)
 await page.locator('#safe .close').click();await node('Yeni oyunlar').click();await page.click('#e-delete');await saved()
 await page.click('#copy');await expect(page.locator('#s-state')).toContainText('eski bir kopya');await page.fill('#s-old','yanlış şifre yazıldı');await page.getByRole('button',{name:'Geri yükle'}).click();await expect(page.locator('#s-error')).toContainText('Şifre yanlış')
 await page.fill('#s-old',password);await page.getByRole('button',{name:'Geri yükle'}).click();await expect(page.locator('.node')).toHaveCount(count);await saved();await page.reload();await expect(page.locator('.node')).toHaveCount(count)
 expect(errors).toEqual([]);await context.close()
})
