// Ana sayfa resmi (1280x720), oyunun kendisinden; simge draw.py çizimlerinden. Site çalışırken depo kökünde: CHROMIUM_PATH=... node scripts/art/balloon-battle/preview.mjs http://127.0.0.1:5173 games/balloon-battle /is/art
import {createRequire} from 'node:module';import {execFileSync} from 'node:child_process';
const {chromium}=createRequire(process.cwd()+'/package.json')('@playwright/test'),[root,out,art]=process.argv.slice(2);
const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']}),p=await b.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1.5});
await p.addInitScript(()=>localStorage.setItem('balloon-battle',JSON.stringify({sound:0,rounds:1})));await p.goto(root+'/games/balloon-battle/?test=1&grade=2&unit=6&seconds=600');await p.waitForSelector('#units button',{timeout:60000});await p.click('#play');await p.waitForFunction(()=>window.battle.state.screen==='play');
await p.evaluate(()=>{const s=(i,l)=>window.battle.scene(i,l);s(0,[['rubber','banana',.21,.42],['ink','milk',.86,.45],['clay','pear',.5,.57],['paper','apple',.8,.8],['pixel','egg',.47,.86]]);s(1,[['clay','kiwi',.16,.43],['paper','lemon',.8,.4],['pixel','rice',.5,.5],['rubber','orange',.25,.77],['ink','bread',.57,.78]]);});await p.waitForTimeout(250);
await p.addStyleTag({content:'.head,#mid,#tug,.note,#count{display:none!important}#title{display:grid!important;padding:12px!important;align-items:start!important}#menu{display:none!important}#logo{max-height:235px!important}'});await p.screenshot({path:'/tmp/preview.png'});await b.close();
execFileSync('ffmpeg',['-y','-loglevel','error','-i','/tmp/preview.png','-vf','scale=1280:720:flags=lanczos','-quality','88',out+'/preview.webp']);
execFileSync('python3',['-c',`from PIL import Image,ImageDraw
I=Image.new('RGBA',(640,640),(0,0,0,0));m=Image.new('L',(640,640),0);ImageDraw.Draw(m).rounded_rectangle((0,0,639,639),150,fill=255);I.paste('#4FB0F2',(0,0),m)
for n,s,x,y,a in (('paper2',400,300,40,-10),('rubber',470,20,110,12)):
    im=Image.open('${art}/'+n+'.png').convert('RGBA');im=im.crop(im.getbbox());im=im.resize((round(im.width*s/im.height),s)).rotate(a,Image.BICUBIC,True);I.alpha_composite(im,(x,y))
I.resize((160,160),Image.LANCZOS).save('${out}/img/icon.webp',quality=92)`]);
