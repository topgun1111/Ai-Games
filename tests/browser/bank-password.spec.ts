import {test,expect} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {cpSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Uzaktan açılan panel: yalnız şifre sorar, ilk ve unutulan şifre e-postadaki bağlantıyla belirlenir (AG-077).
test.use({viewport:{width:390,height:844},hasTouch:true,extraHTTPHeaders:{'cf-ray':'1'}})
const port=30000+Math.floor(Math.random()*9000),url=`http://127.0.0.1:${port}/bank/`
let php:ChildProcess,site=''
test.beforeAll(async()=>{
 site=mkdtempSync(join(tmpdir(),'bank-mail-'));cpSync('bank',join(site,'bank'),{recursive:true})
 writeFileSync(join(site,'site.json'),JSON.stringify({name:'Test',url:'https://127.0.0.1',email:'info@example.com'}))
 php=spawn('php',['-d',`sendmail_path=tee ${join(site,'mail.txt')} --`,'-S',`127.0.0.1:${port}`,'-t',site],{stdio:'ignore'})
 for(let i=0;;i++){try{await fetch(url);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
})
test.afterAll(()=>{php?.kill();rmSync(site,{recursive:true,force:true})})

test('Word bank • first and forgotten password by e-mail',async({page})=>{
 const shot=async(name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
 const link=()=>url+readFileSync(join(site,'mail.txt'),'utf8').match(/#sifre=[0-9a-f]{64}/)![0]
 await page.goto(url)
 await expect(page.locator('#gate-forgot')).toHaveText('E-postama bağlantı gönder')
 await expect(page.locator('#gate-code')).toBeHidden();await expect(page.locator('#gate-password')).toBeHidden()
 await shot('p1-first')
 await page.click('#gate-forgot');await expect(page.locator('#gate-sent')).toContainText('info@example.com')
 await shot('p2-sent')
 // If the mail does not come, the code from the file still works.
 await page.click('#gate-by-code');await expect(page.locator('#gate-code')).toBeVisible();await expect(page.locator('#gate-password')).toBeVisible();await expect(page.locator('#gate-by-code')).toBeHidden()
 await page.fill('#gate-code','WRONG');await page.fill('#gate-password','teacher-123');await page.click('#gate-button');await expect(page.locator('#gate-error')).toHaveText('Kurulum kodu yanlış.')
 await shot('p2b-code')
 // The link opens in the same tab here; the key leaves the address bar.
 const first=link();await page.goto(first);await expect(page.locator('#gate-label')).toContainText('Yeni şifre');await expect(page.locator('#gate-sent')).toBeHidden();expect(page.url()).toBe(url)
 await shot('p3-new')
 await page.fill('#gate-password','teacher-123');await page.click('#gate-button');await expect(page.locator('#app')).toBeVisible()
 // Afterwards only the password is asked.
 await page.context().clearCookies();await page.goto('about:blank');await page.goto(url)
 await expect(page.locator('#gate input:visible')).toHaveCount(1);await expect(page.locator('#gate-forgot')).toHaveText('Şifremi unuttum')
 await shot('p4-login')
 // A used link says so and leads back to the login.
 await page.goto('about:blank');await page.goto(first);await page.fill('#gate-password','teacher-456');await page.click('#gate-button')
 await expect(page.locator('#gate-error')).toContainText('daha önce kullanılmış');await expect(page.locator('#gate-button')).toHaveText('Giriş yap')
 await page.click('#gate-forgot');await expect(page.locator('#gate-sent')).toBeVisible()
 await page.goto('about:blank');await page.goto(link());await page.fill('#gate-password','teacher-456');await page.click('#gate-button');await expect(page.locator('#app')).toBeVisible()
})
