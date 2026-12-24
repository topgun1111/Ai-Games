// Çevre ışığı: node scripts/art/cowboy/env.mjs SAHNELER games/cowboy/art   (depo kökünden)
import {chromium} from '@playwright/test';
import {createServer} from 'vite';
import {existsSync,writeFileSync,copyFileSync,rmSync,mkdirSync} from 'node:fs';
const [src,dst]=process.argv.slice(2),tmp='scripts/art/cowboy/.tmp';
const server=await createServer({configFile:false,root:process.cwd(),server:{port:5199},logLevel:'error',optimizeDeps:{noDiscovery:true}});await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
mkdirSync(tmp,{recursive:true});
for(const k of ['town','canyon','ranch']){
  if(!existsSync(`${src}/${k}_env.hdr`))continue;
  copyFileSync(`${src}/${k}_env.hdr`,`${tmp}/${k}.hdr`);
  const page=await browser.newPage();page.on('console',m=>console.log(m.text()));page.on('pageerror',e=>console.log(String(e)));
  await page.goto('http://localhost:5199/scripts/art/cowboy/env.html');await page.waitForFunction(()=>window.ready,null,{timeout:120000});
  const b=await page.evaluate(u=>window.convert(u),`/${tmp}/${k}.hdr`);writeFileSync(`${dst}/${k}_env.bin`,Buffer.from(b,'base64'));console.log(k,Math.round(b.length*.75/1024),'KB');await page.close();
}
rmSync(tmp,{recursive:true});await browser.close();await server.close();
