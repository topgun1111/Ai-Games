import {test,expect} from '@playwright/test'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
// 3D çizemeyen cihaz (eski tahta, kapalı WebGL): oyun ya açılır ya da sebebi yazar ve listeye dönüş verir (AG-070).
test.use({launchOptions:{executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-3d-apis']}})
for(const g of ['taxi','crane','food-truck','clock','cowboy','snake'])
 test(`${g} • without 3D graphics it says why and leads to the other games`,async({page})=>{
  await page.setViewportSize({width:360,height:640});await page.goto(`/games/${g}/`)
  await expect(page.getByText('This game needs 3D graphics')).toBeVisible();await expect(page.getByText(/Loading/)).toBeHidden()
  const back=page.locator('#other-games');await expect(back).toBeInViewport();expect(await back.getAttribute('href')).toBe('../../index.php')
  // Oyunun tanıtımı da okunur (AG-078): arama motorlarının robotu çoğunlukla 3D çizemez.
  await expect(page.getByRole('heading',{name:'How to play'})).toBeVisible();await expect(page.locator('#about-game>summary')).toBeHidden()
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0)
 })
test('no game stays on an endless loading screen without 3D graphics',async({page})=>{
 test.setTimeout(180000);await page.setViewportSize({width:844,height:390})
 for(const g of readdirSync('games').filter(g=>existsSync(`games/${g}/index.html`))){
  await page.goto(`/games/${g}/?${JSON.parse(readFileSync(`games/${g}/game.json`,'utf8')).world?'':'grade=2&unit=1'}`)
  // Açılan oyunun basılabilir bir düğmesi, açılamayanın yazısı ve bağlantısı ya da düğmesi vardır.
  await expect.poll(()=>page.evaluate(()=>[...document.querySelectorAll<HTMLElement>('button:not(:disabled),a[href]')].filter(e=>e.offsetParent!==null&&!/^(All games|Home|Sound|Listening only)$/.test(e.getAttribute('aria-label')??e.innerText.trim())).length),{message:g,timeout:15000}).toBeGreaterThan(0)
 }
})
