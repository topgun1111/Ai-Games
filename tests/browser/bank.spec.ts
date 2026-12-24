import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {build} from 'esbuild'
import {join} from 'node:path'
// Panel gerçek PHP ile, boş bir kayıt klasöründe denenir.
test.use({viewport:{width:390,height:844},hasTouch:true})
test.describe.configure({mode:'serial'})
const port=21000+Math.floor(Math.random()*9000),url=`http://127.0.0.1:${port}/bank/`
const shot=async(page:Page,name:string)=>{if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,name+'.png')})}
let php:ChildProcess,dir=''
test.beforeAll(async()=>{
 dir=mkdtempSync(join(tmpdir(),'bank-ui-'))
 php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','.'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir}})
 for(let i=0;;i++){try{await fetch(url);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})

test('Word bank • set password, approve, edit, add, delete and restore',async({page})=>{
 test.setTimeout(60000)
 const errors:string[]=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error'&&!/40[013]/.test(m.text())&&!m.location().url.endsWith('/favicon.ico'))errors.push(m.text())})
 // The unit's sound file is fetched when the unit opens, before any tap.
 const pack=page.waitForResponse(r=>/voices\/g2u1-\w+\.mp3/.test(r.url()))
 await page.goto(url)
 await expect(page.locator('#gate-text')).toContainText('İlk kurulum')
 await shot(page,'1-setup')
 await page.fill('#gate-password','teacher-123')
 await page.click('#gate-button')
 await expect(page.locator('#title')).toHaveText('School Life')
 await expect(page.locator('#grades button')).toHaveCount(5)
 await shot(page,'2-unit')

 // Approve the unit, undo, approve again.
 await expect(page.locator('#approve')).toBeVisible()
 await page.click('#approve-button')
 await expect(page.locator('#approve')).toBeHidden()
 await page.click('#toast-undo')
 await expect(page.locator('#approve')).toBeVisible()
 await page.click('#approve-button')
 await expect(page.locator('[data-act="approve"].ask')).toHaveCount(0)

 // Every row has its three buttons; confirm can be taken back.
 const teacher=page.locator('.row',{hasText:'teacher'}).first()
 await expect(teacher.locator('.acts button')).toHaveText(['Onaylı ✓','Düzenle','Sil'])
 await teacher.locator('[data-act="approve"]').click()
 await expect(teacher.locator('[data-act="approve"]')).toHaveText('Onayla')
 await shot(page,'2b-buttons')
 await teacher.locator('[data-act="approve"]').click()
 await expect(teacher.locator('[data-act="approve"]')).toHaveText('Onaylı ✓')

 // Listen: the recorded voice plays, not the device voice.
 await teacher.locator('.hear').click()
 expect((await pack).status()).toBe(200)
 await page.waitForTimeout(1200)
 await expect(page.locator('#toast-text')).not.toContainText(/cihazın sesiyle|Ses dosyası|Tarayıcı/i)
 await expect(teacher.locator('.hear')).not.toHaveClass(/busy/)
 // Touching the word itself also plays it.
 await teacher.locator('.en').tap()
 await expect(teacher.locator('.hear')).toHaveClass(/busy/)
 await expect(teacher.locator('.hear')).not.toHaveClass(/busy/)

 // Edit a word.
 await teacher.locator('[data-act="edit"]').click()
 await expect(page.locator('#f-en')).toHaveValue('teacher')
 await shot(page,'3-edit')
 await page.fill('#f-tr','hoca')
 await page.click('#editor-save')
 await expect(page.locator('#editor')).toBeHidden()
 await expect(page.locator('.row',{hasText:'hoca'})).toHaveCount(1)

 // Add one word; the duplicate note names the existing record.
 await page.click('#add-button')
 await page.fill('#f-en','library')
 await expect(page.locator('#same')).toContainText('zaten var')
 await page.fill('#f-en','school bell')
 await expect(page.locator('#same')).toBeHidden()
 await page.click('#editor-save')
 await expect(page.locator('#editor-error')).toHaveText('Türkçesi boş olamaz.')
 await page.fill('#f-tr','okul zili')
 await page.fill('#f-group','Places at school')
 await page.click('#editor-save')
 await expect(page.locator('.row',{hasText:'school bell'})).toHaveCount(1)

 // Paste a list.
 await page.click('#many-button')
 await page.fill('#many-text','gate = bahçe kapısı\nyard')
 await expect(page.locator('#many-preview')).toContainText('1 kelime')
 await page.click('#many-save')
 await expect(page.locator('#many-error')).toContainText('yard')
 await page.fill('#many-text','gate = bahçe kapısı\nyard = avlu')
 await shot(page,'4-paste')
 await page.click('#many-save')
 await expect(page.locator('.row',{hasText:'avlu'})).toHaveCount(1)

 // Search across the whole bank, Turkish letters folded.
 await page.fill('#search','CICEK')
 await expect(page.locator('.row',{hasText:'flower'}).first()).toBeVisible()
 await shot(page,'5-search')
 await page.fill('#search','')

 // Select and delete, then find them under "Silinenler" and restore.
 await page.click('#select-button')
 await page.locator('.row',{hasText:'yard'}).click()
 await page.locator('.row',{hasText:'bahçe kapısı'}).click()
 await expect(page.locator('#select-count')).toHaveText('2 kayıt seçildi')
 await shot(page,'6-select')
 await page.click('#select-delete')
 await expect(page.locator('.row',{hasText:'avlu'})).toHaveCount(0)
 await page.selectOption('#filter','deleted')
 await expect(page.locator('.row')).toHaveCount(2)
 await page.locator('.row',{hasText:'avlu'}).locator('[data-act="restore"]').click()
 await expect(page.locator('.row')).toHaveCount(1)
 await page.selectOption('#filter','all')
 await expect(page.locator('.row',{hasText:'avlu'})).toHaveCount(1)

 // Delete from the row, then undo.
 await page.locator('.row',{hasText:'avlu'}).locator('[data-act="delete"]').click()
 await expect(page.locator('.row',{hasText:'avlu'})).toHaveCount(0)
 await page.click('#toast-undo')
 await expect(page.locator('.row',{hasText:'avlu'})).toHaveCount(1)

 // All units stand above the words on a phone.
 await page.click('#grades button:nth-child(4)')
 await expect(page.locator('#units button:visible')).toHaveCount(10)
 expect((await page.locator('#units').boundingBox())!.y).toBeLessThan((await page.locator('#list').boundingBox())!.y)
 await shot(page,'7-units')
 await page.locator('#units button',{hasText:'Free Time'}).click()
 await expect(page.locator('#title')).toHaveText('Free Time')
 await page.locator('#tabs button',{hasText:'Cümleler'}).click()
 await expect(page.locator('.row',{hasText:'Pardon me?'})).toHaveCount(1)
 await shot(page,'8-sentences')
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true)

 // Everything survives a reload.
 await page.reload()
 await expect(page.locator('.row',{hasText:'hoca'})).toHaveCount(1)
 // Games now receive the approved words.
 const words=(await(await page.request.get(url+'api.php?grade=2&unit=1')).json()).units[0].words as {en:string}[]
 expect(words.map(w=>w.en)).toContain('school bell')
 expect(words.map(w=>w.en)).not.toContain('gate')
 expect(errors).toEqual([])
})
test('Word bank • settings, new unit, backup, sign out, wide screen',async({page})=>{
 await page.setViewportSize({width:1280,height:850})
 await page.goto(url)
 await page.fill('#gate-password','wrong-pass')
 await page.click('#gate-button')
 await expect(page.locator('#gate-error')).toHaveText('Parola ya da kod yanlış.')
 await page.fill('#gate-password','teacher-123')
 await page.click('#gate-button')
 await expect(page.locator('#title')).toHaveText('School Life')
 await shot(page,'9-wide')
 await page.click('#menu-button')
 await shot(page,'10-menu')
 const [file]=await Promise.all([page.waitForEvent('download'),page.click('#menu-export')])
 const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.click('#menu-import')])
 await chooser.setFiles((await file.path())!)
 await expect(page.locator('#toast-text')).toContainText('bir şey değişmedi')
 await page.click('#menu-button')
 await page.click('#menu-unit-new')
 await page.fill('#u-grade','6');await page.fill('#u-unit','1');await page.fill('#u-name','Sixth Grade')
 await page.click('#unit-form .primary')
 await expect(page.locator('#title')).toHaveText('Sixth Grade')
 await expect(page.locator('#grades button')).toHaveCount(6)
 await page.click('#menu-button')
 await page.click('#menu-logout')
 await expect(page.locator('#gate')).toBeVisible()
 await expect(page.locator('#app')).toBeHidden()
})
test('Word bank • each word shows its game picture; a tap makes it bigger',async({page})=>{
 await page.goto(url);await page.waitForFunction(()=>!document.getElementById('gate')!.hidden||!document.getElementById('app')!.hidden)
 if(await page.locator('#gate').isVisible()){await page.fill('#gate-password','teacher-123');await page.click('#gate-button')}
 await page.locator('#grades button').nth(1).click();await page.locator('#units button').first().click()
 const row=page.locator('.row',{has:page.locator('.en',{hasText:/^library$/})});await expect(row.locator('.pic')).toHaveClass(/img/)
 const file=await row.locator('.pic').evaluate(e=>/url\("(.+)"\)/.exec(getComputedStyle(e).backgroundImage)![1])
 const sheets=Object.values(JSON.parse(readFileSync('bank/pictures/words.json','utf8')).sheets) as {file:string;pictures:string[]}[]
 expect(file).toContain('pictures/'+sheets.find(s=>s.pictures.includes('library'))!.file);expect((await page.request.get(file)).ok()).toBe(true)
 await expect(page.locator('.row',{has:page.locator('.en',{hasText:/^Monday$/})}).locator('.pic')).toHaveClass(/img/)
 await shot(page,'pictures-list');await row.locator('.pic').click();await expect(page.locator('dialog.zoom')).toBeVisible();await shot(page,'pictures-zoom')
 await page.locator('dialog.zoom').click();await expect(page.locator('dialog.zoom')).toHaveCount(0)
})
test('Unit picker • offers only approved units and gives the game its words',async({page})=>{
 const out=await build({entryPoints:['engine/unit-picker.ts'],bundle:true,write:false,format:'iife',globalName:'Picker'})
 const open=async(search:string)=>{
  await page.goto(url+'api.php?list=1')
  await page.setContent('<div id="units"></div>')
  await page.addScriptTag({content:out.outputFiles[0].text})
  return page.evaluate(async search=>{
   const w=window as unknown as {Picker:{createUnitPicker:Function};picker:{ready:boolean;title:string;load():Promise<{unit:number;words:unknown[]}[]>}}
   w.picker=await w.Picker.createUnitPicker(document.getElementById('units'),{base:'/bank/',search})
   return [w.picker.ready,w.picker.title]
  },search)
 }
 // Only grade 2 unit 1 was approved in the first test.
 expect(await open('?grade=4&unit=4')).toEqual([true,'Grade 2 · School Life'])
 await expect(page.getByLabel('Grade').locator('option:not([disabled])')).toHaveText(['2'])
 await expect(page.getByLabel('Unit').locator('option:not([disabled])')).toHaveText(['1. School Life'])
 const got=await page.evaluate(async()=>(await (window as unknown as {picker:{load():Promise<{unit:number;words:unknown[]}[]>}}).picker.load()).map(u=>[u.unit,u.words.length]))
 expect(got).toHaveLength(1)
 expect(got[0][0]).toBe(1)
 expect(got[0][1]).toBeGreaterThan(25)
})

test('Word bank • says why when the server does not send the sound files',async({page})=>{
 await page.route('**/voices/*',r=>r.fulfill({status:404,body:'Not found'}))
 await page.addInitScript(()=>{Object.defineProperty(window,'speechSynthesis',{value:undefined})})
 await page.goto(url)
 await page.fill('#gate-password','teacher-123')
 await page.click('#gate-button')
 await page.locator('.row .en').first().tap()
 await expect(page.locator('#toast-text')).toContainText('Ses dosyası indirilemedi (HTTP 404)')
 await shot(page,'9-no-sound')
})

test('World pool • the teacher listens, hides a word and brings it back',async({page})=>{
 test.setTimeout(60000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message))
 await page.goto(url+'world.php');await expect(page.locator('#gate-text')).toContainText('parolasıyla')
 await page.goto(url);await page.fill('#gate-password','teacher-123');await page.click('#gate-button');await expect(page.locator('#title')).toBeVisible()
 await page.click('#menu-button');await page.getByRole('link',{name:'Dünya kelime havuzunu aç'}).click()
 await expect(page.locator('#topics button')).toHaveCount(26);await shot(page,'world-1')
 await page.locator('#topics button',{hasText:'Animals'}).click();await expect(page.locator('.row[data-id="cat"] .pic.img')).toBeVisible();await shot(page,'world-2')
 const hidden=async()=>(await (await page.request.get(url+'api.php?world=1')).json()).hidden
 await page.locator('.row[data-id="cat"]').getByRole('button',{name:'Gizle: cat'}).click();await expect(page.locator('.row.off')).toHaveCount(1);expect(await hidden()).toEqual(['cat'])
 await page.click('#toast-undo');await expect(page.locator('.row.off')).toHaveCount(0);expect(await hidden()).toEqual([])
 await page.selectOption('#game','cowboy');await page.locator('#topics button',{hasText:'Cowboys'}).click();await expect(page.locator('.row[data-id="lasso"]')).toBeVisible()
 await page.selectOption('#game','');await page.locator('#topics button',{hasText:'Food'}).click();await page.getByRole('button',{name:/^Kalıplar/}).click()
 const order=page.locator('.row[data-id="p-order"]');await expect(order.locator('.en')).toHaveText("I'd like ___, please.");await order.getByRole('button',{name:/cümle/}).click();await expect(page.locator('.row.made').first()).toContainText("I'd like");await shot(page,'world-3')
 await order.getByRole('button',{name:/^Gizle/}).click();await expect(page.locator('.row.off')).toHaveCount(1);expect(await hidden()).toEqual(['p-order']);await page.click('#toast-undo');await expect(page.locator('.row.off')).toHaveCount(0)
 await page.selectOption('#tag','town');await page.getByRole('button',{name:/^Kelimeler/}).click();await expect(page.locator('.row[data-id="restaurant"]')).toBeVisible();await expect(page.locator('.row[data-id="museum"]')).toContainText('Şehirde yer');await shot(page,'world-4')
 await page.getByRole('button',{name:/^Cümleler/}).click();await expect(page.locator('#list')).toContainText('museum')
 expect(errors).toEqual([])
})
