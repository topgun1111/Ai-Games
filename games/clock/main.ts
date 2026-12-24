import {JOBS,LEVELS,check,day,mod,part,phrase,sentence,shown,step,DAY,type Job,type Level,type Task} from './time';
import {Stage,type Meta,type Shown} from './stage';
import {skyAt} from './light';
import {ClockAudio} from './audio';
import meta from './img/town.json';
const imgs=import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const files=Object.fromEntries(Object.entries(imgs).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=new ClockAudio(),query=new URLSearchParams(location.search),test=query.has('test');
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,test?ms*.15:ms));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---- ayarlar (yalnız bu cihazda; öğrenci bilgisi yok) ---- */
const store={level:1 as Level,listen:false,sound:2 as 0|1|2};
try{Object.assign(store,JSON.parse(localStorage.getItem('clock-town')||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem('clock-town',JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'free'|'replay'|'result';
let screen:Screen='title',t=402,busy=false,run=0;                 // t: gösterilen dakika (gece yarısından, sınırsız)
let tasks:Task[]=[],at=0,tries=0,score:number[]=[],solved:Task[]=[],hint:number|null=null,settled=0;
let grab:'hour'|'minute'|''='',raw=0,last=0,lastTick=0,shake=0,pulse=0,focus:string|null=null,reveal:Task|null=null,revealA=0,warm=0;
const TITLE:Record<string,number>=Object.fromEntries(JOBS.map(j=>[j.id,Math.round((j.from+j.to)/10)*5]));
const stage=(()=>{try{return new Stage($<HTMLCanvasElement>('stage'),files);}catch{return null;}})();
const faces:Record<string,string>={Elif:files.head_elif,Efe:files.head_efe,Grandpa:files.head_grandpa};
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>();
function tween(ms:number,f:(k:number)=>void,ease=(k:number)=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2){
  return new Promise<void>(ok=>{let a=0;const T=calm?1:(test?ms*.15:ms);const g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});
}
const turn=(to:number,ms:number)=>{const a=t;let tick=Math.floor(a/5);return tween(ms,k=>{t=a+(to-a)*k;const n=Math.floor(t/5);if(n!==tick){tick=n;if(performance.now()-lastTick>70){lastTick=performance.now();audio.play((["tick1","tick2","tick3"] as const)[mod(n,3)],.35);}}});};
/* ---- yerleşim ---- */
let cam={x:.5,y:.5,s:1000},portrait=false,viewH=0;
function layout(){
  if(!stage)return;const W=innerWidth,H=innerHeight,max=store.level&&stage.quality==='low'?1.25:2.5;
  let dpr=Math.min(devicePixelRatio||1,max);const cap=stage.quality==='low'?1.1e6:3.7e6;dpr=Math.min(dpr,Math.sqrt(cap/(W*H)));stage.size(W,H,dpr);
  portrait=W/H<1.02;const D=stage.dpr,root=document.documentElement.style,game=screen!=='title',card=$('card'),ding=$('ding'),cap_=$('caption');
  stage.docked=portrait&&(screen==='play'||screen==='free');
  if(portrait){
    const small=H<700,line=Math.max(18,Math.min(24,W*.054)),faceW=small?54:62;viewH=stage.docked?Math.round(H*(small?.33:.37)):H;const cardH=Math.max(faceW+20,line*3.4+18),bell=Math.min(104,H*.115);
    root.setProperty('--line',line+'px');root.setProperty('--face',faceW+'px');Object.assign(card.style,{left:'12px',right:'12px',width:'auto',top:viewH-14+'px',bottom:'auto',minHeight:cardH+'px'});
    const top=viewH-14+cardH+14,bottom=H-bell-12,r=Math.min(W*.455,(bottom-top)/2);stage.dial={x:W/2*D,y:(top+(bottom-top)/2)*D,r:r*D};
    Object.assign(ding.style,{width:bell+'px',left:W/2-bell/2+'px',right:'auto',top:'auto',bottom:'8px'});Object.assign(cap_.style,{top:'auto',bottom:H*.09+'px'});
  }else{
    viewH=H;const line=Math.max(16,Math.min(36,W*.0205,H*.05)),bell=Math.min(210,H*.24,W*.13);root.setProperty('--line',line+'px');root.setProperty('--face',line*2.9+'px');
    Object.assign(card.style,{left:'74px',right:'auto',width:Math.min(W*.375,W*.5-stage.W/stage.dpr*.045-92)+'px',top:'12px',bottom:'auto',minHeight:Math.max(52,line*3.4)+'px'});
    Object.assign(ding.style,{width:bell+'px',left:'auto',right:W*.015+'px',top:'auto',bottom:H*.03+'px'});Object.assign(cap_.style,{top:'auto',bottom:H*.035+'px'});
  }
  stage.view={x:0,y:0,w:stage.W,h:Math.round(viewH*D)};void game;
}
/** Kameranın gitmek istediği yer */
function aim(now:number){
  const s=stage!,a=meta.w/meta.h,v=s.view,D=s.dpr;
  if(portrait){
    if(screen==='title'||screen==='result'){const S=v.h*.5*a,vh=v.h/S*a;return{x:.5+Math.sin(now*.11)*.2,y:1-vh*.12,s:S};}
    const r=s.room(focus??'square'),S=focus==='all'?v.w:Math.min(v.w/(r.w*1.2),v.h*(screen==='replay'?.5:.7)*a/r.h),vh=v.h/S*a,y=r.y-(screen==='replay'?0:6*D/S*a);return{x:focus==='all'?.5:Math.min(1-v.w/S/2,Math.max(v.w/S/2,r.x)),y:Math.min(1-vh/2,y),s:S};
  }
  let S=v.w,vh=v.h/S*a,x=.5,y=vh>1?1-vh/2:.99-vh/2;const z=focus&&focus!=='all'&&(revealA>.5||screen==='replay')?(screen==='replay'?1.18:1.07):1;
  if(z>1){const r=s.room(focus!);S*=z;const k=1-1/z;x+=(r.x-.5)*k*.95;y+=(r.y-y)*k*.8;vh=v.h/S*a;y=Math.min(1-vh/2,y);const h=v.w/S/2;x=Math.min(1-h,Math.max(h,x));}
  return{x,y,s:S};
}
/* ---- görünen işler ---- */
const pose=(now:number,i:number)=>{const k=(now/1.5+i*.37)%2;return k<1?k:2-k;};
function visible(now:number){
  const out:Shown[]=[],add=(j:Job,a:number)=>{if(a>.01)out.push({id:j.id,a,p:pose(now,JOBS.indexOf(j))});};
  if(screen==='title'||screen==='free')for(const j of JOBS)add(j,shown(t,TITLE[j.id],42));
  else{
    for(const s of solved)if(s!==reveal)add(s.job,shown(t,s.at,screen==='replay'?34:26)*(revealA>0&&reveal&&reveal.job.room===s.job.room?1-revealA:1));
    if(reveal)add(reveal.job,revealA);
    else if(screen==='play'&&tasks[at]?.kind==='find'&&!busy)add(tasks[at].job,shown(t,tasks[at].at,[0,32,20,12,6.6,6.6][store.level]));
  }
  return out;
}
/* ---- parçacıklar ---- */
const rnd=(a:number,b:number)=>a+Math.random()*(b-a);
function burst(n=26){const s=stage!,d=s.dial,D=s.dpr;if(calm)n=0;for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(.5,1.35)*d.r*1.5;s.emit({tex:i%3?'star':'gear_a',x:d.x+Math.cos(a)*d.r*.9,y:d.y+Math.sin(a)*d.r*.9,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120*D,g:520*D,s:rnd(.045,.1)*d.r,rot:a,vr:rnd(-5,5),life:rnd(.9,1.6)});}}
let smoke=0;
function weather(now:number,dt:number,ev:Shown[]){
  const s=stage!;smoke-=dt;if(smoke>0||calm)return;smoke=.42;const h=mod(t,DAY)/60;
  if(h>5.8&&h<9.5||h>17&&h<23){const c=s.world(-5.9+(Math.random()<.5?-.2:.2),11.9,1.5);s.emit({tex:'soft',x:c.x,y:c.y,vx:rnd(.002,.008),vy:-.022,s:.18,grow:.16,life:3.4,fade:2.2,ui:false,tint:[.92,.9,.95],vr:.2});}
  if(ev.some(e=>e.id==='bed'&&e.a>.6)){const c=s.world(-11.75,6.0,1.5);s.emit({tex:'z',x:c.x,y:c.y,vx:.006,vy:-.02,s:.16,grow:.1,life:2.4,fade:.8,ui:false,rot:-.2,vr:.15});}
  if(ev.some(e=>e.id==='dinner'&&e.a>.6)){const c=s.world(-11,1.75,1);s.emit({tex:'soft',x:c.x+rnd(-.004,.004),y:c.y,vy:-.018,vx:rnd(-.002,.002),s:.12,grow:.1,life:1.9,fade:1.2,ui:false,tint:[1,.95,.9]});}
  if(warm>0&&Math.random()<warm*1.3){const r=s.room(tasks[at].job.room);s.emit({tex:'star',x:r.x+rnd(-.35,.35)*r.w,y:r.y+rnd(-.2,.4)*r.h,vy:-.03,s:.13,life:1.1,vr:2,ui:false});}
}
/* ---- döngü ---- */
let before=0,slow=0,frames=0;
function frame(ms:number){
  requestAnimationFrame(frame);if(!stage)return;const dt=Math.min(.05,(ms-before)/1000||.016),now=ms/1000;before=ms;
  for(const f of [...tweens])f(dt);
  if(screen==='title'&&!calm)t+=dt*(1440/75);
  shake*=Math.pow(.002,dt);pulse*=Math.pow(.01,dt);
  const g=aim(now),k=1-Math.pow(screen==='replay'?.03:.012,dt);if(cam.s===1000||calm)cam=g;else if(!grab){cam.x+=(g.x-cam.x)*k;cam.y+=(g.y-cam.y)*k;cam.s+=(g.s-cam.s)*k;if(Math.abs(cam.s-g.s)<.4&&Math.abs(cam.x-g.x)<2e-5&&Math.abs(cam.y-g.y)<2e-5)cam={...g};}
  stage.cam=cam;const ev=visible(now),find=screen==='play'&&!busy&&tasks[at]?.kind==='find';
  warm=find?Math.max(0,1-Math.abs(mod(t-tasks[at].at+720,DAY)-720)/80):0;
  if(screen==='free'&&portrait){const m=ev.reduce<Shown|null>((p,e)=>!p||e.a>p.a?e:p,null);if(m)focus=JOBS.find(j=>j.id===m.id)!.room;}
  weather(now,dt,ev);audio.setNight(Math.round(skyAt(t).stars*4)/4);
  stage.draw(t,now,dt,ev,{grab,hint,shake:Math.sin(now*52)*shake*stage.dial.r*.05,pulse});
  // Oto kalite: ilk saniyelerden sonra sürekli yavaşsa küçük görsellere geçilir.
  if(!document.hidden&&stage.quality==='high'&&!test){frames++;if(frames>90){slow+=dt>.042?1:-1.2;slow=Math.max(0,slow);if(slow>70){stage.quality='low';layout();void stage.loadAll(()=>{});}}}
}
/* ---- saati çevirme ---- */
const point=(e:PointerEvent)=>{const D=stage!.dpr,d=stage!.dial,x=e.clientX*D-d.x,y=e.clientY*D-d.y;return{a:Math.atan2(x,-y),q:Math.hypot(x,y)/d.r};};
const canTurn=()=>(screen==='play'&&!busy)||screen==='free';
const wrap=(a:number)=>{a=mod(a+Math.PI,2*Math.PI)-Math.PI;return a;};
$('stage').addEventListener('pointerdown',e=>{
  audio.unlock();if(!stage||!canTurn()||grab)return;const p=point(e);if(p.q>1.16)return;e.preventDefault();try{$('stage').setPointerCapture(e.pointerId);}catch{/* eski tarayıcı */}
  const dh=Math.abs(wrap(p.a-mod(t,720)/720*2*Math.PI)),dm=Math.abs(wrap(p.a-mod(t,60)/60*2*Math.PI));
  // Akrebin boyu içinde akrep öncelikli; dışında yelkovan. Boş yere dokununca seviyeye uygun ibre tutulur.
  if(p.q<.56)grab=dh<.62||dh<=dm?'hour':dm<.5?'minute':'hour';else grab=dm<.55?'minute':dh<.5?'hour':screen==='play'&&store.level===1?'hour':'minute';
  if(store.level===1&&screen==='play'&&grab==='minute'&&dh<=dm+.12)grab='hour';
  raw=t;last=p.a;hint=null;audio.play('tap',.5);
});
$('stage').addEventListener('pointermove',e=>{
  if(!grab||!stage)return;const p=point(e);if(p.q<.07)return;const d=wrap(p.a-last);last=p.a;const old=Math.floor(raw/5);raw+=d/(2*Math.PI)*(grab==='hour'?720:60);t=raw;
  const n=Math.floor(raw/5);if(n!==old&&performance.now()-lastTick>34){lastTick=performance.now();audio.play((['tick1','tick2','tick3'] as const)[mod(n,3)],n%12===0?.9:.5,n%12===0?.75:1);}
});
const release=()=>{if(!grab)return;const s=grab==='hour'&&screen==='play'?step(store.level):5,to=Math.round(raw/s)*s;grab='';settled=to;void tween(140,(()=>{const a=t;return(k:number)=>{if(!grab)t=a+(to-a)*k;};})()).then(()=>{if(!grab)t=to;if(screen==='free')tell();});if(screen==='play')$('ding').classList.add('call');};
$('stage').addEventListener('pointerup',release);$('stage').addEventListener('pointercancel',release);
addEventListener('keydown',e=>{
  if(e.key==='Enter'&&(e.target as HTMLElement).tagName==='BUTTON')return;if(!canTurn())return;const d=({ArrowRight:5,ArrowLeft:-5,ArrowUp:60,ArrowDown:-60} as Record<string,number>)[e.key];
  if(d){e.preventDefault();audio.unlock();t=Math.round(t/5)*5+d;settled=t;hint=null;audio.play('tick2',.6);if(screen==='free')tell();else $('ding').classList.add('call');}
  else if(e.key==='Enter'&&screen==='play')void ding();else if(e.key===' '){e.preventDefault();void speak();}
});
/* ---- ekranlar ---- */
function show(s:Screen){screen=s;for(const [id,on] of [['title',s==='title'],['top',s!=='title'],['card',s==='play'||s==='free'],['ding',s==='play'||s==='free'],['caption',false],['result',s==='result']] as const)$(id).hidden=!on;$('prizes').hidden=s==='free';if(stage)stage.marks=store.level>=3||s==='free';layout();}
const mark=(j:Job,when:number)=>{const f=document.createDocumentFragment(),e=document.createElement('em');e.textContent=phrase(when);f.append(`${j.say} at `,e,'.');return f;};
const note=(s:string,c='')=>{const n=$('note');n.textContent=s;n.className=c;};
function track(){const o=$('prizes');o.replaceChildren(...tasks.map((_,i)=>{const l=document.createElement('li');if(i===at&&score[i]===undefined)l.className='now';if(score[i]!==undefined){const m=new Image();m.src=files[score[i]?'prize_gold':'prize_silver'];m.alt=score[i]?'gold gear':'silver gear';l.append(m);}return l;}));}
function begin(){
  run++;audio.unlock();tasks=day(store.level,8);if(query.has('jobs'))tasks=tasks.slice(0,+query.get('jobs')!);at=0;score=[];solved=[];reveal=null;revealA=0;t=360;settled=360;audio.prepare([...tasks.map(sentence),'Watch your day!',...Array.from({length:12},(_,h)=>`It's ${phrase(h*60)}.`)]);$('bell').setAttribute('src',files.bell_up);show('play');void ask(run);
}
async function ask(id:number){
  const k=tasks[at];tries=0;hint=null;busy=true;focus=k.job.room;track();$('ding').classList.remove('call');
  const card=$('card');card.hidden=true;await sleep(at?120:500);if(id!==run)return;card.hidden=false;
  // Saat her soruda bir önceki işin saatinden başlar; doğru cevap hazır durmasın.
  $<HTMLImageElement>('face').src=k.kind==='find'?files.lens:faces[k.job.who];$('face').classList.toggle('lens',k.kind==='find');
  if(k.kind==='find'){$('line').textContent=k.job.ask;note(`Turn the clock. Look ${part(k.at)}.`);}
  else if(store.listen){$('line').textContent='Listen!';note('Set the clock. Tap the face to listen.');}
  else{$('line').replaceChildren(mark(k.job,k.at));note('Set the clock, then ring the bell.');}
  layout();busy=false;await speak();
}
async function speak(){if(screen==='free'){tell();return;}const k=tasks[at];if(!k||screen!=='play')return;$('who').classList.add('on');await audio.say(k.kind==='find'?k.job.ask:sentence(k));$('who').classList.remove('on');}
async function ding(){
  if(screen==='free'){press();audio.play('chime');tell();return;}
  if(busy||screen!=='play'||grab)return;const id=run,k=tasks[at],set=mod(Math.round(settled/5)*5,DAY),r=check(set,k);busy=true;t=settled;press();$('ding').classList.remove('call');audio.stop();
  if(r==='wrong'){
    audio.play('ding',.8);await sleep(280);audio.play('wrong');shake=1;tries++;note(`That's ${phrase(set)}. Try again!`,'bad');if(store.listen&&tries>1&&k.kind==='listen')$('line').replaceChildren(mark(k.job,k.at));
    await audio.say(`It's ${phrase(set)}.`);if(id!==run)return;if(tries>1&&k.kind==='listen')hint=k.at;if(tries>2)hint=k.at;busy=false;return;
  }
  hint=null;audio.play('ding');pulse=1;burst(r==='right'?28:10);reveal=k;$('line').replaceChildren(mark(k.job,k.at));
  if(r==='other-half'){note(`Yes, and it's ${part(k.at)}!`,'good');audio.play('wind');const to=t+(mod(t,DAY)<720?720:-720);await turn(to,1500);if(id!==run)return;settled=t;}
  else note(tries?'Well done!':'Perfect!','good');
  audio.play('right');score[at]=tries?0:1;track();void tween(420,v=>{revealA=v;});await sleep(420);if(id!==run)return;
  $<HTMLImageElement>('face').src=faces[k.job.who];$('who').classList.add('on');await audio.say(sentence(k));$('who').classList.remove('on');if(id!==run)return;await sleep(1500);if(id!==run)return;
  solved.push(k);reveal=null;revealA=0;at++;
  if(at<tasks.length){void ask(id);return;}
  await replay(id);
}
function press(){$('bell').setAttribute('src',files.bell_down);setTimeout(()=>$('bell').setAttribute('src',files.bell_up),170);}
/** Günün tekrarı: kasaba bütün işleri baştan yaşar. */
async function replay(id:number){
  show('replay');busy=true;track();focus=portrait?'all':null;const c=$('caption');c.hidden=false;c.textContent='Watch your day!';audio.play('win');const t0=Math.floor(t/DAY)*DAY;await Promise.all([audio.say('Watch your day!'),turn(t0+DAY+355,2600)]);
  for(const k of solved){
    if(id!==run)return;focus=k.job.room;c.replaceChildren(mark(k.job,k.at));await turn(t0+DAY+k.at,calm?1:1100);if(id!==run)return;pulse=.7;audio.play('ding',.35);await audio.say(sentence(k));await sleep(450);
  }
  if(id!==run)return;focus=portrait?'all':null;c.textContent='Good night, Clock Town!';audio.play('chime');void turn(t0+DAY+1380,2200);await audio.say('Good night, Clock Town!');await sleep(1200);if(id!==run)return;finish();
}
function finish(){
  show('result');const gold=score.filter(Boolean).length;$('rtitle').textContent=gold===tasks.length?'A perfect day!':'What a day!';audio.play('win');
  $('rprizes').replaceChildren(...score.map(s=>{const m=new Image();m.src=files[s?'prize_gold':'prize_silver'];m.alt=s?'gold gear':'silver gear';return m;}));
  $('rlist').replaceChildren(...solved.map(k=>{const l=document.createElement('li'),b=document.createElement('button'),m=new Image(),s=document.createElement('span');m.src=faces[k.job.who];m.alt=k.job.who;s.append(mark(k.job,k.at));b.append(m,s);b.onclick=()=>{b.classList.add('on');void audio.say(sentence(k)).then(()=>b.classList.remove('on'));};l.append(b);return l;}));
}
/** Serbest saat: çevrilen her saat yazılır ve söylenir. */
function tell(){const n=phrase(t),e=document.createElement('em');e.textContent=n;$('line').replaceChildren("It's ",e,'.');note(part(t).replace(/^./,c=>c.toUpperCase())+'. Turn the hands!');void audio.say(`It's ${n}.`);}
function free(){run++;audio.unlock();solved=[];reveal=null;hint=null;focus='square';busy=false;t=420;settled=420;$('bell').setAttribute('src',files.bell_up);$<HTMLImageElement>('face').src=files.lens;show('free');tell();}
function home(){run++;audio.stop();grab='';hint=null;reveal=null;revealA=0;focus=null;show('title');cam.s=1000;}
/* ---- menü ---- */
function levels(){$('levels').replaceChildren(...LEVELS.map(l=>{const b=document.createElement('button');b.setAttribute('role','radio');b.setAttribute('aria-checked',String(l.level===store.level));b.id='level-'+l.level;b.append(l.name);const s=document.createElement('small');s.textContent='Grade '+l.grade;b.append(s);b.onclick=()=>{store.level=l.level;keep();audio.unlock();audio.play('tap');levels();if(stage)stage.marks=store.level>=3;};return b;}));}
$('play').onclick=begin;$('free').onclick=free;$('home').onclick=home;$('exit').onclick=home;$('again').onclick=begin;$('watch').onclick=()=>{run++;void replay(run);};$('ding').onclick=()=>void ding();$('who').onclick=()=>{audio.unlock();void speak();};
$('mode').onclick=()=>{store.listen=!store.listen;keep();$('mode').setAttribute('aria-pressed',String(store.listen));audio.unlock();audio.play('tap');};
$('sound').onclick=()=>{store.sound=(store.sound===2?1:store.sound===1?0:2);keep();$('sound').dataset.level=String(store.sound);audio.unlock();audio.set(store.sound);audio.play('tap');};
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));document.addEventListener('contextmenu',e=>e.preventDefault());
/* ---- açılış ---- */
async function boot(){
  $('mode').setAttribute('aria-pressed',String(store.listen));$('sound').dataset.level=String(store.sound);audio.level=store.sound;levels();$<HTMLImageElement>('logo').src=files.title;$('bell').setAttribute('src',files.bell_up);
  if(!stage){$('loadnote').textContent='This browser cannot draw the town (WebGL is off). Please try Chrome or Edge.';return;}
  stage.meta=meta as unknown as Meta;if(((navigator as unknown as {deviceMemory?:number}).deviceMemory??8)<=2)stage.quality='low';try{await stage.loadAll(k=>{$('bar').style.width=4+k*96+'%';});}catch{$('loadnote').textContent='The pictures did not load. Check the connection and reload the page.';return;}
  void document.fonts?.load('700 40px Corben').then(()=>stage.redrawText()).catch(()=>{});
  t=query.has('t')?+query.get('t')!:402;show('title');$('loading').style.opacity='0';setTimeout(()=>$('loading').hidden=true,500);requestAnimationFrame(frame);
  if(!test)void stage.sharpen(['wake']);
}
if(test)(window as unknown as {clock:unknown}).clock={get state(){return{screen,t,at,busy,tries,score,tasks:tasks.map(k=>({id:k.job.id,at:k.at,kind:k.kind})),dial:stage&&{x:stage.dial.x/stage.dpr,y:stage.dial.y/stage.dpr,r:stage.dial.r/stage.dpr}};},set(v:number){t=v;settled=v;},ding,begin,free,stage,sharpen:()=>stage?.sharpen(),freeze(v:number){screen='replay';t=v;}};
void boot();
