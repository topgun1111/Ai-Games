// Oyunların içinden sahne çeker: her sahne bir kez açılır, iki resim alınır (AG-102).
//   npx vite --host 127.0.0.1 --port 5199 --strictPort     açıkken:
//   CHROME=/usr/bin/google-chrome node scripts/pins/shoot.mjs [oyun]
// Geniş (1200x675) ve pin için (1000x930) PNG'ler scripts/pins/shots/<oyun>/ içine gider (depoya girmez); sonra make.py çalışır.
// Yeni oyun: scenes.json içine sahneler, buraya o oyunun sahnesini açan bir satır.
import {chromium} from '@playwright/test';
import {mkdirSync,readFileSync} from 'node:fs';
const open={
  'paper-book':async(p,scene,n)=>{await p.goto('http://127.0.0.1:5199/games/paper-book/?world=1&test=1');await p.waitForFunction('window.paperBook',null,{timeout:90000});
    await p.addStyleTag({content:'#note,#top{display:none!important}'});await p.evaluate(([c,i])=>{window.paperBook.speed(4);window.paperBook.go(c,i)},[n>7?1:0,n%8]);
    await p.waitForFunction('paperBook.ready()',null,{timeout:90000});if(await p.evaluate('paperBook.page()')!==scene.id)throw Error('Başka sayfa açıldı: '+scene.id);await p.waitForTimeout(1500);}
};
const all=JSON.parse(readFileSync('scripts/pins/scenes.json','utf8')),b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
for(const game of Object.keys(open)){if(process.argv[2]&&process.argv[2]!==game)continue;const dir=`scripts/pins/shots/${game}`;mkdirSync(dir,{recursive:true});
  const p=await b.newPage();await p.addInitScript(g=>localStorage.setItem(g+'-world',JSON.stringify({quality:'high',sound:false})),game);
  for(const [n,s] of all[game].scenes.entries())for(const [kind,width,height] of [['wide',1200,675],['pin',1000,930]]){await p.setViewportSize({width,height});await open[game](p,s,n);await p.screenshot({path:`${dir}/${s.name}-${kind}.png`});}
}
await b.close();
