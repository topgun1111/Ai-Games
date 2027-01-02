import {test,expect,type Page} from '@playwright/test'
import {spawn,type ChildProcess} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync,readdirSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
// Derlenmiş ana sayfa gerçek PHP ile: herkes için oyunlar; Türkiye -> sınıf -> ünite -> oyun; menüler, kartlar ve eski adresler.
const port=41000+Math.floor(Math.random()*9000),root=`http://127.0.0.1:${port}/`
let php:ChildProcess,dir=''
test.beforeAll(async()=>{
 dir=mkdtempSync(join(tmpdir(),'home-'))
 php=spawn('php',['-S',`127.0.0.1:${port}`,'-t','dist'],{stdio:'ignore',env:{...process.env,WORD_BANK_DIR:dir,WORD_BANK_SEED_APPROVED:''}})
 for(let i=0;;i++){try{await fetch(root);break}catch(e){if(i>60)throw e;await new Promise(r=>setTimeout(r,100))}}
})
test.afterAll(()=>{php?.kill();rmSync(dir,{recursive:true,force:true})})
/** Telefonda üst menü düğmeyle açılır. */
const menu=async(page:Page)=>{const b=page.locator('.menu summary');if(await b.isVisible())await b.click()}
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
  await expect(page.locator('.tiles img')).toHaveCount(open.length);await expect(page.locator('.week')).toBeVisible();await expect(page.getByRole('heading',{name:'More games'})).toHaveCount(0);await fits()
  for(const g of open)await expect(page.locator(`.tiles a[href="games/${g}/"]`)).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang','en')
  expect(await page.locator('body').innerText()).not.toMatch(/Oyna|\bGrade\b|\bUnit\b/)
  await menu(page);await page.getByRole('link',{name:'Türkiye',exact:true}).click()
  await expect(page.locator('.covers a')).toHaveCount(5);await fits()
  await page.locator('.covers').getByRole('link',{name:'3. Sınıf'}).click()
  await expect(page.locator('.units li')).toHaveCount(6);await fits()
  await page.getByRole('link',{name:/Family Life/}).click()
  await expect(page.locator('.games img')).toHaveCount(readdirSync('games').filter(g=>(JSON.parse(readFileSync(`games/${g}/game.json`,'utf8')).units??[]).some((u:{grade:number;unit:number})=>u.grade===3&&u.unit===4)).length);await fits()
  await expect(page.getByRole('link',{name:/Word Match/})).toHaveAttribute('href','../../../games/match/?grade=3&unit=4')
  await expect(page.getByRole('link',{name:/Word Wheel/})).toHaveAttribute('href','../../../games/wheel/?grade=3&unit=4')
  await page.locator('.crumbs').getByRole('link',{name:'3. Sınıf',exact:true}).click()
  await expect(page.locator('.units')).toBeVisible()
  await menu(page);await page.getByRole('link',{name:'Oyunlar',exact:true}).click();await expect(page.locator('.covers')).toBeVisible()
  await menu(page);await page.getByRole('link',{name:'English',exact:true}).click()
  await expect(page.getByRole('heading',{level:1})).toHaveText('PlayTown English Free English games for kids')
  expect(missing).toEqual([])
 })
test('Home • every unit page lists its approved words and sentences under the games',async({page,request})=>{
  const list=(await(await request.get(root+'bank/api.php')).json()).units as {grade:number;unit:number;words:{en:string;tr:string}[];sentences:unknown[]}[]
  expect(list).toHaveLength(36)
  await page.setViewportSize({width:320,height:640})
  for(const u of list){
   await page.goto(root+`turkiye/${u.grade}-sinif/${u.unit}-unite/`)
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
  await page.goto(root+'index.php');await fits();await expect(page.locator('link[hreflang=tr]')).toHaveAttribute('href',/\/turkiye\/$/)
  await page.getByRole('link',{name:'buradan başlayın'}).click();await expect(page).toHaveURL(root+'turkiye/ogretmenler/');await fits()
  await expect(page.locator('html')).toHaveAttribute('lang','tr');await expect(page.locator('main')).toContainText('Maarif Modeli');await expect(page.locator('main')).toContainText('Bakanlığının sitesi değildir')
  for(const href of await page.locator('a[href]:not([href^=http]):not([href^=mailto])').evaluateAll(a=>[...new Set(a.map(x=>(x as HTMLAnchorElement).href))]))expect((await request.get(href)).status(),href).toBe(200)
  const seen=new Set<string>()
  for(const q of ['','1-sinif/','2-sinif/','4-sinif/','4-sinif/4-unite/','5-sinif/5-unite/','kartlar/','4-sinif/4-unite/kartlar/','4-sinif/4-unite/calisma-kagidi/']){
   await page.goto(root+'turkiye/'+q);await fits();const t=await page.title(),d=(await about())!;expect(d.length,d).toBeLessThanOrEqual(165);expect(seen.has(t)).toBe(false);seen.add(t)
   if(!q.startsWith('kartlar'))await expect(page.locator('body')).toContainText("Türkiye'de");await expect(page.locator('main a[href$="ogretmenler/"]').first()).toBeVisible()
   if(/^\d/.test(q))JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
  }
  await page.goto(root+'turkiye/1-sinif/');await expect(page.locator('.made')).toContainText('1. sınıfta İngilizce dersi yoktur');expect(await about()).not.toContain('Müfredata göre')
  await page.goto(root+'turkiye/4-sinif/4-unite/');await expect(page.locator('.made')).toContainText('2018');expect(await page.title()).toBe('4. Sınıf İngilizce 4. Ünite Free Time Kelimeleri ve Anlamları, Oyunlar')
  // Üniteden üniteye geçiş: telefonda düğmeyle açılan liste, geniş ekranda yan menü.
  const pick=page.locator('.pick');await pick.locator('summary').click();await expect(pick.getByRole('link')).toHaveCount(10);await expect(pick.locator('[aria-current]')).toHaveText('4Free Time')
  await pick.getByRole('link',{name:'My Day'}).click();await expect(page).toHaveURL(root+'turkiye/4-sinif/5-unite/')
  await page.setViewportSize({width:1280,height:800});await expect(page.locator('.pick')).toBeHidden();await page.locator('.side').getByRole('link',{name:'Free Time'}).click();await expect(page).toHaveURL(root+'turkiye/4-sinif/4-unite/')
  await page.locator('.side').getByRole('link',{name:'2. Sınıf',exact:true}).click();await expect(page).toHaveURL(root+'turkiye/2-sinif/')
})
test('Home • the guide of a shared game is Turkish from a class page, English for the world',async({page})=>{
  for(const [q,lang,text] of [['','en','How to play'],['?grade=3&unit=4','tr','Nasıl oynanır?']] as const){
   await page.goto(root+'games/match/'+q);const about=page.locator('#about-game');await expect(about.locator('summary')).toBeVisible({timeout:30000});await about.locator('summary').click()
   await expect(about).toHaveAttribute('lang',lang);await expect(about.getByRole('heading',{name:text})).toBeVisible()
  }
})
test('Home • topic pages open from the front page and lead to the games',async({page,request})=>{
  await page.setViewportSize({width:320,height:640})
  await page.goto(root+'index.php');await expect(page.locator('a[href*="turkiye/kartlar"]')).toHaveCount(0);await expect(page.getByRole('link',{name:'Worksheets',exact:true})).toHaveCount(0)
  await page.goto(root+'index.php');await menu(page);await page.getByRole('link',{name:'Topics',exact:true}).click()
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
test('Home • category pages open from the front page and lead to the games',async({page,request})=>{
  const {categories}=JSON.parse(readFileSync('home/search.json','utf8')) as {categories:{page?:{slug:string;name:string;title:string;games:object}}[]},pages=categories.flatMap(c=>c.page??[])
  expect(pages.map(p=>p.slug)).toEqual(expect.arrayContaining(['vocabulary-games','grammar-games','listening-games'])) // kalıcı adresler
  for(const width of [320,1280])for(const p of pages){
   await page.setViewportSize({width,height:800});await page.goto(root);await page.locator('.kinds').getByRole('link',{name:p.name,exact:true}).click()
   await expect(page).toHaveURL(root+p.slug+'/');await expect(page.locator('h1')).toHaveText(p.title);await expect(page.locator('.tiles a')).toHaveCount(Object.keys(p.games).length)
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),p.slug).toBeLessThanOrEqual(0)
   expect(await page.locator('link[rel=canonical]').getAttribute('href')).toMatch(new RegExp(`/${p.slug}/$`));JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!)
   for(const url of await page.locator('a[href],img').evaluateAll(a=>[...new Set(a.map(x=>(x as HTMLAnchorElement).href||(x as unknown as HTMLImageElement).src))]))expect((await request.get(url)).status(),url).toBe(200)
   expect(await(await request.get(root+'sitemap.php')).text()).toContain(`/${p.slug}/</loc>`)
  }
})
test('Home • bots page: a bot is listed with its page, a person is not',async({page,request})=>{
  await page.setViewportSize({width:320,height:640})
  const google='Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'
  const visit=(path:string,agent:string)=>request.get(root+path,{headers:{'User-Agent':agent}})
  await visit('turkiye/4-sinif/4-unite/?x=kaba',google);await visit('topics/telling-the-time/','Mozilla/5.0 (compatible; bingbot/2.0)');await visit('about.php','Mozilla/5.0 (Linux; Android 9; CUBOT X19) Chrome/120');await visit('about.php/kaba','<b>evilbot/1')
  // Sunucu kuralının yaptığı: oyunun kendi dosyası olduğu gibi gelir (yalnız Apache yollar; burada adres elle verilir).
  expect((await visit('home/serve.php',google)).status()).toBe(404)
  // Şifresiz açılmaz; girişten sonra aynı sayfaya dönülür.
  await page.goto(root+'bots.php');await expect(page).toHaveURL(root+'bank/?next=bots')
  await page.fill('#gate-password','teacher-123');await page.click('#gate-button');await expect(page).toHaveURL(root+'dashboard/bots.php')
  await expect.poll(async()=>{await page.goto(root+'dashboard/bots.php');return page.locator('.bots>li').count()}).toBe(3)
  const text=await page.locator('main').innerText();expect(text).toContain('Aktif botlar (3)');expect(text).toContain('Geçmiş botlar (0)');expect(text).not.toMatch(/evil|kaba|CUBOT/)
  await page.locator('.bots>li',{hasText:'Googlebot'}).locator('summary').click();await expect(page.getByText('/turkiye/4-sinif/4-unite/')).toBeVisible()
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
   await menu(page);await page.getByRole('link',{name:'Games',exact:true}).click()
  }
  await page.goto(root+'privacy.php?lang=tr');await expect(page.locator('html')).toHaveAttribute('lang','tr')
  const manifest=await(await request.get(root+'home/manifest.json')).json()
  for(const i of manifest.icons)expect((await request.get(root+'home/'+i.src)).status()).toBe(200)
  const map=await(await request.get(root+'sitemap.php')).text(),urls=[...map.matchAll(/<loc>([^<]+)/g)].map(m=>m[1]!.replace(/&amp;/g,'&'))
  const site=(JSON.parse(readFileSync('site.json','utf8')) as {url:string}).url,here=(u:string)=>root+u.slice(site.length+1)
  expect(urls.every(u=>u.startsWith(site+'/')&&!u.includes('world='))).toBe(true)
  expect(urls.length).toBeGreaterThan(50);expect(map.match(/<lastmod>\d{4}-\d\d-\d\d<\/lastmod>/g)).toHaveLength(urls.length)
  for(const u of urls)expect((await request.get(here(u))).status(),u).toBe(200)
  const pictures=[...map.matchAll(/<image:loc>([^<]+)/g)].map(m=>m[1]!);expect(pictures.length).toBeGreaterThan(10);for(const u of pictures)expect((await request.get(here(u))).headers()['content-type'],u).toBe('image/webp')
  // Asıl adres etiketi ve paylaşım resmi sitenin kendi adresini gösterir.
  for(const [path,own] of [['index.php','/'],['index.php?sinif=2&unite=1','/turkiye/2-sinif/1-unite/'],['turkiye/4-sinif/4-unite/kartlar/','/turkiye/4-sinif/4-unite/kartlar/'],['ogretmenler.php','/turkiye/ogretmenler/'],['games/taxi/','/games/taxi/'],['games/taxi/?world=1','/games/taxi/'],['games/achoo/','/games/achoo/']] as const){
   const html=(await(await request.get(root+path)).text()).replace(/&amp;/g,'&');expect(/<link rel="canonical" href="([^"]+)"/.exec(html)?.[1],path).toBe(site+own)
   const image=/<meta property="og:image" content="([^"]+)"/.exec(html)![1]!;expect(image.startsWith(site+'/')).toBe(true);expect((await request.get(here(image))).status(),image).toBe(200)
  }
  expect(await(await request.get(root+'robots.txt')).text()).toContain(`Sitemap: ${site}/sitemap.php`)
  expect((await request.get(root+'404.php')).status()).toBe(404)
})
test('Home • cards and worksheets are one tap away on every class page',async({page})=>{
 const print=JSON.parse(readFileSync('print/print.json','utf8')) as Record<string,Record<string,unknown>>,two=Object.keys(print).filter(k=>k.startsWith('2-'))
 for(const width of [320,390,1280]){
  await page.setViewportSize({width,height:800})
  for(const path of ['turkiye/']){await page.goto(root+path);const link=page.locator('.banner');await expect(link).toBeInViewport();await link.click();await expect(page).toHaveURL(root+'turkiye/kartlar/')}
  await page.goto(root+'turkiye/');expect(await page.locator('.banner>span').first().evaluate(x=>{const r=document.createRange();r.selectNodeContents(x);const f=x.closest('a')!.querySelector('.fan img')!.getBoundingClientRect();return f.width>0&&r.getBoundingClientRect().right>f.left}),'yazı resmin altında').toBe(false)
  await page.goto(root+'turkiye/2-sinif/');await expect(page.locator('.get a')).toHaveCount(two.length*2)
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
  await page.getByRole('link',{name:'4. ünite: Çalışma kâğıdı'}).click();await expect(page).toHaveURL(root+'turkiye/2-sinif/4-unite/calisma-kagidi/')
  await page.goto(root+'turkiye/2-sinif/4-unite/');await expect(page.locator('.doors a')).toHaveCount(2);await expect(page.locator('.doors b').last()).toBeInViewport()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
  await page.locator('.doors a').first().click();await expect(page).toHaveURL(root+'turkiye/2-sinif/4-unite/kartlar/')
 }
 await page.goto(root+'turkiye/3-sinif/3-unite/');await expect(page.locator('.doors')).toHaveCount(print['3-3']?1:0)
})
test('Home • the logo opens the front page; grade covers fit phones of every width',async({page})=>{
  for(const path of ['turkiye/','turkiye/4-sinif/','turkiye/4-sinif/4-unite/','turkiye/4-sinif/4-unite/kartlar/','turkiye/ogretmenler/','topics/','about.php']){
   await page.goto(root+path);await page.locator('.menu .brand').click();await expect(page,path).toHaveURL(root);await expect(page.locator('html')).toHaveAttribute('lang','en')
  }
  await page.goto(root+'turkiye/')
  for(const width of [280,320,344,360,366,375,390,412,480,600,759,760,1000]){
   await page.setViewportSize({width,height:800})
   // Kapak kenar boşluğuna da taşmamalı; resimler kapağın içinde kalmalı ve ezilmemeli.
   const bad=await page.locator('.covers a').evaluateAll(a=>a.filter(x=>{const b=x.getBoundingClientRect();return b.right>innerWidth-15||[...x.querySelectorAll('.stickers img')].some(i=>{const r=i.getBoundingClientRect();return r.width>0&&(r.right>b.right+1||r.width<34||Math.abs(r.width-r.height)>r.width*.25)})}).length)
   expect(bad,`${width}`).toBe(0);expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),`${width}`).toBeLessThanOrEqual(0)
  }
})
// Katlanır telefonlar: dış ekran, açık iç ekran ve yan tutuş. Her sayfa türünden biri, en uzun adlı ünite de içinde.
test('Home • every kind of page fits folding phones, with the menus closed and open',async({page})=>{
  test.setTimeout(120000)
  for(const path of ['','turkiye/','turkiye/2-sinif/','turkiye/2-sinif/5-unite/','turkiye/4-sinif/4-unite/kartlar/','turkiye/4-sinif/4-unite/calisma-kagidi/','turkiye/kartlar/','turkiye/ogretmenler/','topics/telling-the-time/','grammar-games/']){
   await page.goto(root+path)
   const fits=async(at:string)=>expect(await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(e=>!e.closest('.strip')&&getComputedStyle(e).visibility!=='hidden').filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&(r.right>innerWidth+1||r.left<-1)}).map(e=>e.tagName+'.'+e.className).slice(0,3)),`/${path} ${at}`).toEqual([])
   for(const [width,height] of [[280,653],[653,280],[344,882],[604,681],[717,512],[841,673],[882,344]] as const){
    await page.setViewportSize({width,height});await fits(`${width}x${height}`)
    for(const name of ['.menu summary','.pick summary']){const b=page.locator(name);if(await b.isVisible()){await b.click();await fits(`${width}x${height} ${name}`);await b.click()}}
   }
  }
  // Açık katlanır telefonda yan menü görünür; kapalıyken ve yan tutulan normal telefonda düğme vardır.
  // Yan menü yalnız ünitede değil, oyunların dışındaki her sayfada durur; PC modu (980) da görür (öğretmen, 2.1.2027).
  for(const path of ['','vocabulary-games/','topics/','topics/body-parts/','turkiye/','turkiye/2-sinif/','turkiye/2-sinif/3-unite/','turkiye/kartlar/','turkiye/ogretmenler/'])for(const [width,height] of [[560,700],[674,800],[980,1100],[1280,800]] as const){
   await page.setViewportSize({width,height});await page.goto(root+path);await expect(page.locator('.side')).toBeVisible();await expect(page.locator('.side a[href$="turkiye/kartlar/"]')).toHaveCount(path.startsWith('turkiye')?1:0);expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),`${path} ${width}`).toBeLessThanOrEqual(0)
  }
  await page.goto(root+'turkiye/4-sinif/4-unite/');const side=page.locator('.side'),button=page.locator('.pick')
  for(const [width,height,open] of [[604,681,true],[717,512,true],[841,673,true],[344,882,false],[844,390,false]] as const){
   await page.setViewportSize({width,height});await expect(page.locator('.menu .wide').getByRole('link',{name:'Kartlar ve Çalışma Kâğıtları'})).toBeVisible({visible:open});await expect(side).toBeVisible({visible:open});await expect(button).toBeVisible({visible:!open})
   if(open){await expect(side.locator('[aria-current]').last()).toHaveText('4Free Time');if(process.env.SHOTS)await page.screenshot({path:join(process.env.SHOTS,`yan-${width}.png`)})}
  }
  // Telefonda Menü düğmesi en solda, sitenin adı ortadadır.
  for(const width of [280,320,360,412]){await page.setViewportSize({width,height:700});const b=(await page.locator('.menu summary').boundingBox())!,n=await page.locator('.menu .brand').evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);const x=r.getBoundingClientRect();return [x.left,x.right]})
   expect(b.x).toBeLessThan(20);expect(n[0],`${width}`).toBeGreaterThan(b.x+b.width);expect(Math.abs((n[0]!+n[1]!)/2-width/2),`${width}`).toBeLessThan(width<380?50:6)}
  // Büyütülmüş sayfa her tutuşta okunur: dar ekranda ekran kadar, yan tutuşta en az 600 px geniş ve kaydırılır.
  await page.goto(root+'turkiye/4-sinif/4-unite/calisma-kagidi/#calisma-kagidi-3');const big=page.locator('.big:target')
  for(const [width,height,least] of [[280,653,250],[882,344,600],[653,280,600],[604,681,380]] as const){
   await page.setViewportSize({width,height});expect((await big.locator('img').boundingBox())!.width,`${width}x${height}`).toBeGreaterThan(least);await expect(big.locator('.x')).toBeInViewport({ratio:1});await expect(big.locator('.next')).toBeInViewport({ratio:1})
  }
})
test('Home • printable cards and worksheets open as PDF from the menu and from the unit',async({page,request})=>{
  const print=JSON.parse(readFileSync('print/print.json','utf8')) as Record<string,Record<string,{files:{file:string;pages:{picture:string}[]}[]}>>
  for(const width of [320,1280]){
   await page.setViewportSize({width,height:800});await page.goto(root+'turkiye/');await menu(page)
   await page.getByRole('link',{name:'Kartlar ve Çalışma Kâğıtları',exact:true}).click();await expect(page).toHaveURL(root+'turkiye/kartlar/')
   await expect(page.locator('.gallery a')).toHaveCount(Object.values(print).reduce((n,s)=>n+Object.keys(s).length,0))
   expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
  }
  for(const [key,sets] of Object.entries(print))for(const [kind,set] of Object.entries(sets)){
   const at=root+`turkiye/${key.replace('-','-sinif/')}-unite/`
   await page.goto(at);await page.locator('.tabs').getByRole('link',{name:kind==='kartlar'?'Kartlar':'Çalışma kâğıdı'}).click();await expect(page).toHaveURL(at+kind+'/')
   await expect(page.locator('.tabs [aria-current]')).toHaveText(kind==='kartlar'?'Kartlar':'Çalışma kâğıdı');await expect(page.locator('.pack')).toHaveCount(set.files.length)
   expect(await page.evaluate(async()=>{for(const i of document.images){i.loading='eager';await i.decode()}return [...document.images].every(i=>i.naturalWidth>0)})).toBe(true)
   for(const f of set.files){
    // Galeri: dokununca büyür, ileri gider, kapanır; geri tuşu da kapatır.
    const pack=page.locator(`[id="${f.file}"]`),big=(n:number)=>page.locator(`[id="${f.file}-${n}"]`);await expect(pack.locator('.strip a')).toHaveCount(f.pages.length)
    await pack.locator('.strip a').first().click();await expect(big(1)).toBeVisible();await expect(big(1).locator('.prev')).toBeHidden()
    await big(1).getByRole('link',{name:'Sonraki sayfa'}).click();await expect(big(1)).toBeHidden();await expect(big(2).locator('img')).toBeInViewport({ratio:.99})
    expect(await big(2).locator('img').evaluate(async i=>{await (i as HTMLImageElement).decode();return (i as HTMLImageElement).naturalWidth})).toBe(1000)
    await page.goBack();await expect(big(1)).toBeVisible();await big(1).getByRole('link',{name:'Kapat',exact:true}).last().click();await expect(big(1)).toBeHidden()
    const href=await page.locator(`a[href="?pdf=${f.file}"]`).evaluate(a=>(a as HTMLAnchorElement).href),r=await request.get(href)
    expect(r.headers()['content-type']).toBe('application/pdf');expect((await r.body()).subarray(0,5).toString()).toBe('%PDF-')
   }
   expect((await request.get(at+kind+'/?pdf=../../print')).headers()['content-type']).toContain('text/html')
  }
  // Basılı karekodların adresleri.
  for(const path of ['turkiye/4-sinif/4-unite/','turkiye/4-sinif/4-unite/dinleme/','index.php?sinif=4&unite=4'])expect((await request.get(root+path)).url(),path).toBe(root+'turkiye/4-sinif/4-unite/')
})
test('Home • Pinterest feeds answer, their pictures open and every pin leads to its page',async({page,request})=>{
  const site=(JSON.parse(readFileSync('site.json','utf8')) as {url:string}).url,here=(u:string)=>root+u.replace(/&amp;/g,'&').slice(site.length+1)
  // Site her gün birkaç pin verir (tests/pins.test.ts); burada hepsine bakmak için hepsi verilmiş sayılır.
  const pins=(JSON.parse(readFileSync('pins/pins.json','utf8')) as {pins:{id:string;board:string}[]}).pins
  writeFileSync(join(dir,'pins.php'),'<?php exit; ?>\n'+JSON.stringify({on:[],out:Object.fromEntries(pins.map(p=>[p.id,1800000000])),skip:[],first:[]}))
  for(const board of ['games','reading','4-sinif']){ // kalıcı adresler: Pinterest'e yapıştırıldı
   const r=await request.get(root+`rss/${board}/`);expect(r.status()).toBe(200);expect(r.headers()['content-type']).toContain('application/rss+xml')
   const items=(await r.text()).split('<item>').slice(1);expect(items.length).toBe(pins.filter(p=>p.board===board).length)
   for(const i of items){
    const link=/<link>([^<]+)/.exec(i)![1]!,image=/<enclosure url="([^"]+)" length="(\d+)"/.exec(i)!,got=await request.get(here(image[1]!))
    expect(got.headers()['content-type'],image[1]).toBe('image/jpeg');expect((await got.body()).length).toBe(Number(image[2]))
    expect((await request.get(here(link))).status(),link).toBe(200)
    if(/\/topics\/|-unite\/\?/.test(link)){await page.goto(here(link));await expect(page.locator('figure:target img'),link).toBeInViewport()}
    else if(link.includes('#')){await page.goto(here(link));await expect(page.locator('.big:target'),link).toBeVisible();await expect(page.locator('.big:target img')).toBeInViewport()}
   }
  }
})
