// Ana sayfa resmi: oyunun kendisinden, menüsüz giriş ekranı (1280x720).
// npm run build && php -S 127.0.0.1:8080 -t dist   sonra:  CHROMIUM_PATH=... node scripts/art/monster/preview.mjs http://127.0.0.1:8080 games/monster/preview.webp
import {createRequire} from 'node:module';import {execFileSync} from 'node:child_process';import {rmSync} from 'node:fs';
const {chromium}=createRequire(process.cwd()+'/package.json')('@playwright/test'),[root,out]=process.argv.slice(2);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH}),p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
await p.goto(root+'/games/monster/?world=1&test=1');await p.waitForSelector('#title:not([hidden])',{timeout:60000});
await p.addStyleTag({content:'#menu{visibility:hidden}#title{align-items:flex-start!important;padding:14px 20px!important}#logo{width:400px!important}'});
await p.evaluate(()=>window.monster.pose("It's got four arms and a long tail.",'happy',{shape:'ball',body:'orange',accent:'blue'}));await p.waitForTimeout(1900);
await p.screenshot({path:'/tmp/preview.png'});await b.close();execFileSync('ffmpeg',['-y','-loglevel','error','-i','/tmp/preview.png','-vf','scale=1280:720:flags=lanczos','-quality','88',out]);rmSync('/tmp/preview.png');
