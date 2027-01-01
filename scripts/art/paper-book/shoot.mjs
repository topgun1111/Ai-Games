// npx vite --port 5199 açıkken: CHROMIUM_PATH=... node scripts/art/paper-book/shoot.mjs PNG_KLASORU   → words.html içindeki kelime resimleri
import {chromium} from '@playwright/test';
import {mkdirSync,writeFileSync} from 'node:fs';
const out=process.argv[2];mkdirSync(out,{recursive:true});
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']}),p=await b.newPage();p.on('pageerror',e=>console.error(e));
await p.goto('http://127.0.0.1:5199/scripts/art/paper-book/words.html');await p.waitForFunction('window.done');
for(const[k,v]of Object.entries(await p.evaluate('window.shots')))writeFileSync(`${out}/${k}.png`,Buffer.from(v.split(',')[1],'base64'));
await b.close();
