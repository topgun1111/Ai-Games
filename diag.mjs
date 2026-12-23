import {chromium} from '@playwright/test';import {spawn} from 'node:child_process';
spawn('php',['-S','127.0.0.1:8123','-t','dist'],{stdio:'ignore'});await new Promise(r=>setTimeout(r,1000));
const V={base:{},muted:{sound:0},noctx:{noaudio:1},small:{w:1280,h:720},plainargs:{plain:1},nolight:{css:'#light{display:none!important}'},nocanvas:{css:'canvas{display:none!important}'},idle:{idle:1},menuonly:{menu:1}};
for(const [n,v] of Object.entries(V)){
  const args=v.plain?['--no-sandbox','--disable-dev-shm-usage']:['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-angle=swiftshader'];
  const b=await chromium.launch({args}),c=await b.newContext({viewport:{width:v.w??1920,height:v.h??1080}}),p=await c.newPage();
  let out=n;
  try{
    if(v.sound===0)await p.addInitScript(()=>localStorage.setItem('word-match','{"sound":0}'));
    if(v.noaudio)await p.addInitScript(()=>{delete window.AudioContext;delete window.webkitAudioContext});
    await p.goto('http://127.0.0.1:8123/games/match/?test=1&drafts=1&grade=2&unit=2');if(v.css)await p.addStyleTag({content:v.css});
    await p.locator('input[value="octo"] + span').click();await p.locator('input[value="pic"] + span').click();await p.locator('input[value="24"] + span').click();
    if(!v.menu){let t=Date.now();await p.click('#dive');await p.waitForFunction(()=>window.game.match&&!window.game.busy,undefined,{timeout:20000});out+=' ready '+(Date.now()-t);
    if(!v.idle){const [a,z]=await p.evaluate(()=>{const c=game.match.cards;return [c[0].id,c.find(x=>x.pair!==c[0].pair).id]});for(const i of [a,z])await p.locator(`.clam[data-id="${i}"]`).click({force:true});await p.waitForFunction(()=>game.match.tries>=2,undefined,{timeout:30000});}}
    out+=' fps '+await p.evaluate(()=>new Promise(r=>{let n=0;const s=performance.now(),f=()=>{n++;performance.now()-s<1500?requestAnimationFrame(f):r((n/1.5).toFixed(0))};requestAnimationFrame(f)}))+' lite '+await p.evaluate(()=>document.body.classList.contains('lite'));
  }catch(e){out+=' ERR '+e.message.split('\n')[0]}
  const t=Date.now(),r=await Promise.race([c.close().then(()=>'closed'),new Promise(r=>setTimeout(()=>r('STUCK'),12000))]);
  console.log('DIAG',out,r,Date.now()-t);b.close().catch(()=>{});await new Promise(r=>setTimeout(r,500));
}
process.exit(0);
