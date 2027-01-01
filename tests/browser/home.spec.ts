import {test,expect} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,readdirSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Derlenmiş ana sayfa gerçek PHP ile: herkes için oyunlar; Türkiye düğmesi -> sınıf -> ünite -> oyun.
const port=41000+Math.floor(Math.random()*9000),root=`http://127.0.0.1:${port}/`
let php:ChildProcess,dir=''
test.beforeAll(async()=>{
 dir=mkdtempSync(join(tmpdir(),'home-'))
 php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir,WORD_BANK_SEED_APPROVED:''}})
 for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
for(const [name,width,height] of [['small phone',320,640],['phone',390,844],['smartboard',1920,1080]] as const)
 test(`Home • ${name}: world games, then grade, unit, game previews`,async({page})=>{
  await page.setViewportSize({width,height})
  const missing:string[]=[];page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('favicon.ico'))missing.push(r.url())})
  const fits=async()=>{
   await page.waitForLoadState('load')
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
   // Aşağıdaki resimler kaydırınca iner.
   await page.evaluate(async()=>{for(const i of document.images){i.scrollIntoView();await i.decode()}scrollTo(0,0)})
   expect(await page.evaluate(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0))).toBe(true)
  }
  await page.goto(root+'index.php')
  const open=readdirSync('games').filter(g=>JSON.parse(readFileSync(`games/${g}/game.json`,'utf8')).world)
  await expect(page.locator('.games img')).toHaveCount(open.length);await fits()
  for(const g of open)await expect(page.locator(`a[href="games/${g}/"]`)).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang','en')
  expect(await page.locator('body').innerText()).not.toMatch(/Oyna|\bGrade\b|\bUnit\b/)
  await page.getByRole('link',{name:/Türkiye/}).click()
  await expect(page.locator('.covers a')).toHaveCount(5);await fits()
  await page.getByRole('link',{name:'3. Sınıf'}).click()
  await expect(page.locator('.units li')).toHaveCount(6);await fits()
  await page.getByRole('link',{name:/Family Life/}).click()
  await expect(page.locator('.games img')).toHaveCount(readdirSync('games').filter(g=>(JSON.parse(readFileSync(`games/${g}/game.json`,'utf8')).units??[]).some((u:{grade:number;unit:number})=>u.grade===3&&u.unit===4)).length);await fits()
  await expect(page.getByRole('link',{name:/Word Match/})).toHaveAttribute('href','games/match/?grade=3&unit=4')
  await expect(page.getByRole('link',{name:/Word Wheel/})).toHaveAttribute('href','games/wheel/?grade=3&unit=4')
  await page.getByRole('link',{name:'3. Sınıf',exact:true}).click()
  await expect(page.locator('.units')).toBeVisible()
  await page.getByRole('link',{name:'Sınıflar',exact:true}).click()
  await page.getByRole('link',{name:'All games'}).click()
  await expect(page.getByRole('heading',{level:1})).toHaveText('PlayTown English Free English games for kids')
  expect(missing).toEqual([])
 })
test('Home • every unit page lists its approved words and sentences under the games',async({page,request})=>{
  const list=(await(await request.get(root+'bank/api.php')).json()).units as {grade:number;unit:number;words:{en:string;tr:string}[];sentences:unknown[]}[]
  expect(list).toHaveLength(36)
  await page.setViewportSize({width:320,height:640})
  for(const u of list){
   await page.goto(root+`index.php?sinif=${u.grade}&unite=${u.unit}`)
   await expect(page.locator('.wordlist li')).toHaveCount(u.words.length);expect(u.words.length).toBeGreaterThan(10)
   await expect(page.locator('.wordlist li').first()).toHaveText(`${u.words[0]!.en} ${u.words[0]!.tr}`)
   await expect(page.locator('.study .lines').first().locator('li')).toHaveCount(Math.min(12,u.sentences.length))
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),`${u.grade}-${u.unit}`).toBeLessThanOrEqual(0)
   expect(await page.evaluate(()=>document.querySelector('.games')!.getBoundingClientRect().bottom<=document.querySelector('.study')!.getBoundingClientRect().top)).toBe(true)
  }
})
test('Home • teachers in Türkiye: made here, follows the curriculum, easy to reach',async({page,request})=>{
  await page.setViewportSize({width:320,height:640})
  const fits=async()=>expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0),about=()=>page.locator('meta[name=description]').getAttribute('content')
  await page.goto(root+'index.php');await fits();await expect(page.locator('link[hreflang=tr]')).toHaveAttribute('href',/siniflar=1$/)
  await page.getByRole('link',{name:'buradan başlayın'}).click();await expect(page).toHaveURL(root+'ogretmenler.php');await fits()
  await expect(page.locator('html')).toHaveAttribute('lang','tr');await expect(page.locator('main')).toContainText('Maarif Modeli');await expect(page.locator('main')).toContainText('Bakanlığının sitesi değildir')
  for(const href of await page.locator('a[href]:not([href^=http]):not([href^=mailto])').evaluateAll(a=>[...new Set(a.map(x=>(x as HTMLAnchorElement).href))]))expect((await request.get(href)).status(),href).toBe(200)
  const seen=new Set<string>()
  for(const q of ['siniflar=1','sinif=1','sinif=2','sinif=4','sinif=4&unite=4','sinif=5&unite=5']){
   await page.goto(root+'index.php?'+q);await fits();const t=await page.title(),d=(await about())!;expect(d.length,d).toBeLessThanOrEqual(165);expect(seen.has(t)).toBe(false);seen.add(t)
   await expect(page.locator('main')).toContainText("Türkiye'de");await expect(page.locator('main a[href="ogretmenler.php"]').first()).toBeVisible()
   if(q.startsWith('sinif='))JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
  }
  await page.goto(root+'index.php?sinif=1');await expect(page.locator('.made')).toContainText('1. sınıfta İngilizce dersi yoktur');expect(await about()).not.toContain('Müfredata göre')
  await page.goto(root+'index.php?sinif=4&unite=4');await expect(page.locator('.made')).toContainText('2018');expect(await page.title()).toBe('4. Sınıf İngilizce 4. Ünite Free Time Kelimeleri ve Anlamları, Oyunlar')
  const others=page.getByRole('navigation',{name:'4. Sınıf İngilizce üniteleri'});await expect(others.getByRole('link')).toHaveCount(9);await expect(others.locator('[aria-current=page]')).toHaveText('4. Ünite: Free Time')
  await others.getByRole('link',{name:'5. Ünite: My Day'}).click();await expect(page).toHaveURL(root+'index.php?sinif=4&unite=5')
})
test('Home • the guide of a shared game is Turkish from a class page, English for the world',async({page})=>{
  for(const [q,lang,text] of [['','en','How to play'],['?grade=3&unit=4','tr','Nasıl oynanır?']] as const){
   await page.goto(root+'games/match/'+q);const about=page.locator('#about-game');await expect(about.locator('summary')).toBeVisible({timeout:30000});await about.locator('summary').click()
   await expect(about).toHaveAttribute('lang',lang);await expect(about.getByRole('heading',{name:text})).toBeVisible()
  }
})
test('Home • topic pages open from the front page and lead to the games',async({page,request})=>{
  await page.setViewportSize({width:320,height:640})
  await page.goto(root+'index.php');await page.getByRole('link',{name:'Games by topic'}).click()
  const {topics}=JSON.parse(readFileSync('home/search.json','utf8')) as {topics:{slug:string;title:string;name:string}[]}
  for(const t of topics){
   await page.goto(root+'topics/');await page.getByRole('link',{name:t.name,exact:true}).click()
   await expect(page).toHaveURL(root+`topics/${t.slug}/`);await expect(page.locator('h1')).toHaveText(t.title)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),t.slug).toBeLessThanOrEqual(0)
   expect(await page.locator('link[rel=canonical]').getAttribute('href')).toMatch(new RegExp(`/topics/${t.slug}/$`))
   for(const href of await page.locator('a[href]:not([href^=http])').evaluateAll(a=>[...new Set(a.map(x=>(x as HTMLAnchorElement).href))]))expect((await request.get(href)).status(),href).toBe(200)
   for(const src of await page.locator('img').evaluateAll(i=>i.map(x=>(x as HTMLImageElement).src)))expect((await request.get(src)).status(),src).toBe(200)
  }
})
test('Home • bots page: a bot is listed with its page, a person is not',async({page,request})=>{
  await page.setViewportSize({width:320,height:640})
  const google='Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
  const visit=(path:string,agent:string)=>request.get(root+path,{headers:{'User-Agent':agent}})
  await visit('index.php?sinif=4&unite=4&x=kaba',google);await visit('topics/telling-the-time/','Mozilla/5.0 (compatible; bingbot/2.0)');await visit('about.php','Mozilla/5.0 (Linux; Android 9; CUBOT X19) Chrome/120');await visit('about.php/kaba','<b>evilbot/1')
  // Sunucu kuralının yaptığı: oyunun kendi dosyası olduğu gibi gelir (yalnız Apache yollar; burada adres elle verilir).
  expect((await visit('home/serve.php',google)).status()).toBe(404)
  // Şifresiz açılmaz; girişten sonra aynı sayfaya dönülür.
  await page.goto(root+'bots.php');await expect(page).toHaveURL(root+'bank/?next=bots')
  await page.fill('#gate-password','teacher-123');await page.click('#gate-button');await expect(page).toHaveURL(root+'dashboard/bots.php')
  await expect.poll(async()=>{await page.goto(root+'dashboard/bots.php');return page.locator('.bots>li').count()}).toBe(3)
  const text=await page.locator('main').innerText();expect(text).toContain('Aktif botlar (3)');expect(text).toContain('Geçmiş botlar (0)');expect(text).not.toMatch(/evil|kaba|CUBOT/)
  await page.locator('.bots>li',{hasText:'Googlebot'}).locator('summary').click();await expect(page.getByText('/index.php?sinif=4&unite=4')).toBeVisible()
  await page.locator('.bots>li',{hasText:'Bingbot'}).locator('summary').click();await expect(page.getByText('/topics/telling-the-time/')).toBeVisible()
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex')
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
  // İki gün önce gelen bot geçmişe geçer.
  const file=join(dir,'bots.json'),log=JSON.parse(readFileSync(file,'utf8'));log.bots.Bingbot.last-=2*86400;writeFileSync(file,JSON.stringify(log))
  await page.reload();await expect(page.getByRole('heading',{name:'Geçmiş botlar (1)'})).toBeVisible();await expect(page.getByRole('heading',{name:'Aktif botlar (2)'})).toBeVisible()
})
test('Home • information pages, icons and search files answer',async({page,request})=>{
  await page.setViewportSize({width:320,height:640})
  await page.goto(root+'index.php')
  for(const n of ['About','Privacy','Credits']){
   await page.getByRole('link',{name:n,exact:true}).click()
   await expect(page.locator('h1')).toHaveText(n)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
   for(const href of await page.locator('a[href]:not([href^=http]):not([href^=mailto])').evaluateAll(a=>a.map(x=>(x as HTMLAnchorElement).href)))expect((await request.get(href)).status(),href).toBe(200)
   await page.getByRole('link',{name:'All games'}).click()
  }
  await page.goto(root+'privacy.php?lang=tr');await expect(page.locator('html')).toHaveAttribute('lang','tr')
  const manifest=await(await request.get(root+'home/manifest.json')).json()
  for(const i of manifest.icons)expect((await request.get(root+'home/'+i.src)).status()).toBe(200)
  const map=await(await request.get(root+'sitemap.php')).text(),urls=[...map.matchAll(/<loc>([^<]+)/g)].map(m=>m[1]!.replace(/&amp;/g,'&'))
  const site=(JSON.parse(readFileSync('site.json','utf8')) as {url:string}).url,here=(u:string)=>root+u.slice(site.length+1)
  expect(urls.every(u=>u.startsWith(site+'/')&&!u.includes('world='))).toBe(true)
  expect(urls.length).toBeGreaterThan(50);expect(map.match(/<lastmod>\d{4}-\d\d-\d\d<\/lastmod>/g)).toHaveLength(urls.length)
  for(const u of urls)expect((await request.get(here(u))).status(),u).toBe(200)
  // Asıl adres etiketi ve paylaşım resmi sitenin kendi adresini gösterir.
  for(const [path,own] of [['index.php','/'],['index.php?sinif=2&unite=1','/index.php?sinif=2&unite=1'],['games/taxi/','/games/taxi/'],['games/taxi/?world=1','/games/taxi/'],['games/achoo/','/games/achoo/']] as const){
   const html=(await(await request.get(root+path)).text()).replace(/&amp;/g,'&');expect(/<link rel="canonical" href="([^"]+)"/.exec(html)?.[1],path).toBe(site+own)
   const image=/<meta property="og:image" content="([^"]+)"/.exec(html)![1]!;expect(image.startsWith(site+'/')).toBe(true);expect((await request.get(here(image))).status(),image).toBe(200)
  }
  expect(await(await request.get(root+'robots.txt')).text()).toContain(`Sitemap: ${site}/sitemap.php`)
  expect((await request.get(root+'404.php')).status()).toBe(404)
})
