// Ana sayfa resmi (1280x720) ve sekme simgesi, oyunun kendisinden. Site çalışırken depo kökünde: CHROMIUM_PATH=... node scripts/art/achoo/preview.mjs http://127.0.0.1:8080 games/achoo
import {createRequire} from 'node:module';import {execFileSync} from 'node:child_process';
const {chromium}=createRequire(process.cwd()+'/package.json')('@playwright/test'),[root,out]=process.argv.slice(2);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH}),p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
await p.goto(root+'/games/achoo/?grade=2&unit=3&test=1');await p.waitForSelector('#title:not([hidden])',{timeout:60000});await p.addStyleTag({content:'#menu{opacity:0}#logo{left:auto!important;right:275px;top:250px!important;width:100px!important;transform:scale(5.6)}'});
await p.evaluate(()=>dispatchEvent(new Event('resize')));await p.evaluate(()=>window.achoo.wear({nose:'ear',hair:'hand',earL:'leg',earR:'foot'},'max','face'));await p.waitForTimeout(1200);await p.screenshot({path:'/tmp/preview.png'});
await p.evaluate(()=>window.achoo.wear({},'lily','face'));await p.waitForTimeout(900);const h=await p.evaluate(()=>window.achoo.zone('face')),s=300;await p.screenshot({path:'/tmp/face.png',clip:{x:h.x-s/2,y:h.y-s/2-55,width:s,height:s}});await b.close();
execFileSync('ffmpeg',['-y','-loglevel','error','-i','/tmp/preview.png','-vf','scale=1280:720:flags=lanczos','-quality','88',out+'/preview.webp']);execFileSync('ffmpeg',['-y','-loglevel','error','-i','/tmp/face.png','-vf','scale=160:160:flags=lanczos','-quality','88',out+'/img/face.webp']);
