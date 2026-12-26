import {JOBS,LEVELS,check,day,mod,options,part,phrase,points,reach,sentence,shown,step,visible as played,DAY,type Job,type Level,type Mark,type Task} from './time';
import {PLACES,firstPlace,loadCourse,loadNames,type Course,type Place} from './course';
import {homeUrl,world} from '../../engine/world';
import {loadHidden} from '../../engine/world-bank';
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
const store={level:1 as Level,listen:false,sound:2 as 0|1|2,teams:false,unit:'',quality:'auto' as 'auto'|'high'|'low',found:'high' as 'high'|'low'};
try{Object.assign(store,JSON.parse(localStorage.getItem('clock-town')||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem('clock-town',JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'free'|'replay'|'result';
let screen:Screen='title',t=402,busy=false,run=0;                 // t: gösterilen dakika (gece yarısından, sınırsız)
let places:Place[]=PLACES,place:Place=PLACES[0],course:Course={jobs:JOBS,approved:false},courseKey='';
let tasks:Task[]=[],at=0,tries=0,team=0,answers:number[]=[],score:Mark[]=[],solved:Task[]=[],hint:number|null=null,settled=0;
let grab:'hour'|'minute'|''='',raw=0,last=0,lastTick=0,shake=0,pulse=0,focus:string|null=null,reveal:Task|null=null,revealA=0,warm=0;
/** Girişte ve serbest saatte işlerin saati */
const TITLE:Record<string,number>={wake:400,hair:445,breakfast:490,school:535,lesson:615,dog:685,lunch:750,football:845,water:945,homework:1015,cook:1065,dinner:1115,tv:1165,brush:1215,bed:1265,read:1325};
const inTitle=(j:Job)=>shown(t,TITLE[j.id],reach(TITLE[j.id],Object.values(TITLE),40));
const forced=test?query.get('show')?.split(','):undefined;
const stage=(()=>{try{return new Stage($<HTMLCanvasElement>('stage'),files);}catch{return null;}})();
const faces:Record<string,string>={Elif:files.head_elif,Efe:files.head_efe,Grandpa:files.head_grandpa,Mum:files.head_mum};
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
  portrait=W/H<1.02;const D=stage.dpr,root=document.documentElement.style,game=screen!=='title',card=$('card'),ding=$('ding'),cap_=$('caption'),opt=$('options'),reading=!opt.hidden;
  stage.docked=portrait&&(screen==='play'||screen==='free');
  if(portrait){
    const small=H<700,line=Math.max(18,Math.min(24,W*.054)),faceW=small?54:62;viewH=stage.docked?Math.round(H*(small?.33:.37)):H;const cardH=Math.max(faceW+20,line*3.4+18),bell=reading?Math.round(H*(small?.24:.215)):Math.min(104,H*.115);
    root.setProperty('--line',line+'px');root.setProperty('--face',faceW+'px');Object.assign(card.style,{left:'12px',right:'12px',width:'auto',top:viewH-14+'px',bottom:'auto',minHeight:cardH+'px'});
    const top=viewH-14+cardH+14,bottom=H-bell-12,r=Math.min(W*.455,(bottom-top)/2);stage.dial={x:W/2*D,y:(top+(bottom-top)/2)*D,r:r*D};
    Object.assign(ding.style,{width:bell+'px',left:W/2-bell/2+'px',right:'auto',top:'auto',bottom:'8px'});Object.assign(opt.style,{left:'16px',right:'16px',width:'auto',bottom:'12px',height:bell-8+'px',transform:'none'});Object.assign(cap_.style,{top:'auto',bottom:H*.09+'px'});
  }else{
    viewH=H;const line=Math.max(16,Math.min(36,W*.0205,H*.05)),bell=Math.min(210,H*.24,W*.13);root.setProperty('--line',line+'px');root.setProperty('--face',line*2.9+'px');
    Object.assign(card.style,{left:'74px',right:'auto',width:Math.min(W*.375,W*.5-stage.W/stage.dpr*.045-92)+'px',top:'12px',bottom:'auto',minHeight:Math.max(52,line*3.4)+'px'});
    Object.assign(ding.style,{width:bell+'px',left:'auto',right:W*.015+'px',top:'auto',bottom:H*.03+'px'});Object.assign(opt.style,{left:'50%',right:'auto',width:Math.min(W-24,1240)+'px',bottom:Math.max(8,H*.018)+'px',height:Math.max(46,H*.088)+'px',transform:'translateX(-50%)'});Object.assign(cap_.style,{top:'auto',bottom:H*.035+'px'});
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
  if(forced){for(const j of JOBS)if(forced.includes(j.id))add(j,1);}
  else if(screen==='title'||screen==='free')for(const j of JOBS)add(j,inTitle(j));
  else{
    const seen=screen==='play'&&tasks[at]?.kind==='find'?[...solved,tasks[at]]:solved,when=seen.map(s=>s.at);
    for(const s of solved)if(s!==reveal)add(s.job,shown(t,s.at,reach(s.at,when,screen==='replay'?34:26))*(1-revealA));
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
  if(ev.some(e=>e.id==='cook'&&e.a>.6)){const c=s.world(-10.84,1.9,1.2);s.emit({tex:'soft',x:c.x+rnd(-.005,.005),y:c.y,vy:-.02,vx:rnd(-.002,.002),s:.13,grow:.11,life:1.9,fade:1.2,ui:false,tint:[1,.96,.9]});}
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
  if(!document.hidden&&stage.quality==='high'&&!test){frames++;if(frames>90){slow+=dt>.042?1:-1.2;slow=Math.max(0,slow);if(slow>70&&store.quality==='auto'){store.found='low';keep();quality('low');}}}
}
/* ---- saati çevirme ---- */
const point=(e:PointerEvent)=>{const D=stage!.dpr,d=stage!.dial,x=e.clientX*D-d.x,y=e.clientY*D-d.y;return{a:Math.atan2(x,-y),q:Math.hypot(x,y)/d.r};};
const canTurn=()=>(screen==='play'&&!busy&&tasks[at]?.kind!=='read')||screen==='free';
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
  const on=(e.target as HTMLElement).tagName;if(screen==='title'||on==='SELECT'||on==='BUTTON'&&(e.key==='Enter'||e.key===' '))return;const b=$('options').hidden?undefined:$('options').children[+e.key-1] as HTMLButtonElement|undefined;if(b){b.click();return;}if(!canTurn())return;const d=({ArrowRight:5,ArrowLeft:-5,ArrowUp:60,ArrowDown:-60} as Record<string,number>)[e.key];
  if(d){e.preventDefault();audio.unlock();t=Math.round(t/5)*5+d;settled=t;hint=null;audio.play('tick2',.6);if(screen==='free')tell();else $('ding').classList.add('call');}
  else if(e.key==='Enter'&&screen==='play')void ding();else if(e.key===' '){e.preventDefault();void speak();}
});
/* ---- ekranlar ---- */
function show(s:Screen){screen=s;for(const [id,on] of [['title',s==='title'],['top',s!=='title'],['card',s==='play'||s==='free'],['ding',s==='play'||s==='free'],['caption',false],['result',s==='result']] as const)$(id).hidden=!on;$('prizes').hidden=s==='free'||store.teams;$('teams').hidden=s==='free'||!store.teams;$('options').hidden=true;document.body.dataset.team='';if(stage)stage.marks=store.level>=3||s==='free';layout();}
const mark=(j:Job,when:number)=>{const f=document.createDocumentFragment(),e=document.createElement('em');e.textContent=phrase(when);f.append(`${j.say} at `,e,'.');return f;};
const note=(s:string,c='')=>{const n=$('note');n.textContent=s;n.className=c;};
const gear=(m:Mark)=>{const i=new Image();i.src=files[m.gold?'prize_gold':'prize_silver'];i.alt=m.gold?'gold gear':'silver gear';return i;};
function track(){
  $('prizes').replaceChildren(...tasks.map((_,i)=>{const l=document.createElement('li');if(i===at&&!score[i])l.className='now';if(score[i])l.append(gear(score[i]));return l;}));
  if(!store.teams)return;
  document.querySelectorAll('#teams .team').forEach((e,i)=>{e.classList.toggle('on',screen==='play'&&i===team);const n=String(points(score,i)),b=e.querySelector('i')!;if(b.textContent!==n){b.textContent=n;if(n!=='0'){e.classList.remove('up');void (e as HTMLElement).offsetWidth;e.classList.add('up');}}});
  $('count').textContent=`${Math.min(at+1,tasks.length)}/${tasks.length}`;document.body.dataset.team=screen==='play'?['red','blue'][team]:'';
}
async function begin(){
  const id=++run;audio.unlock();const key=`${place.grade}-${place.unit}`;
  if(courseKey!==key){$<HTMLButtonElement>('play').disabled=true;course=await Promise.race([loadCourse(place),new Promise<Course>(ok=>setTimeout(()=>ok({jobs:JOBS,approved:false}),5000))]);$<HTMLButtonElement>('play').disabled=false;if(id!==run)return;courseKey=key;}
  tasks=day(store.level,store.teams?10:8,course.jobs);if(store.teams&&tasks.length%2)tasks.pop();if(query.has('jobs'))tasks=tasks.slice(0,+query.get('jobs')!);
  at=0;score=[];solved=[];reveal=null;revealA=0;t=360;settled=360;audio.prepare([...tasks.map(sentence),'Watch your day!',...Array.from({length:12},(_,h)=>`It's ${phrase(h*60)}.`)]);$('bell').setAttribute('src',files.bell_up);show('play');void ask(id);
}
const NAMES=['Red team','Blue team'];
async function ask(id:number){
  const k=tasks[at];tries=0;hint=null;busy=true;focus=k.job.room;team=store.teams?at%2:0;track();$('ding').classList.remove('call');
  const card=$('card');card.hidden=true;$('options').hidden=true;$('ding').hidden=k.kind==='read';layout();await sleep(at?120:500);if(id!==run)return;card.hidden=false;
  $<HTMLImageElement>('face').src=k.kind==='listen'?faces[k.job.who]:files.lens;
  const turnNote=store.teams?`${NAMES[team]}! `:'';
  if(k.kind==='find'){$('line').textContent=k.job.ask;note(`${turnNote}${store.teams?'':'Turn the clock. '}Look ${part(k.at)}.`);}
  else if(k.kind==='read'){$('line').textContent=k.job.ask;note(`${turnNote}Read the clock.`);}
  else if(store.listen&&store.sound){$('line').textContent='Listen!';note(store.teams?`${turnNote}Set the clock.`:'Set the clock. Tap the face to listen.');}
  else{$('line').replaceChildren(mark(k.job,k.at));note(store.teams?`${turnNote}Set the clock.`:'Set the clock, then ring the bell.');}
  if(k.kind==='read'){
    answers=options(k.at,store.level);$('options').replaceChildren(...answers.map((a,i)=>{const b=document.createElement('button');b.textContent=phrase(a);b.disabled=true;b.onclick=()=>void choose(i);return b;}));$('options').hidden=false;layout();
    // Saat kendi döner, iş görünür; soru saati okumaktır.
    const from=Math.floor(t/DAY)*DAY;let to=from+k.at;while(to<t)to+=DAY;await turn(to,1300);if(id!==run)return;settled=t;reveal=k;void tween(420,v=>{revealA=v;});for(const b of $('options').children)(b as HTMLButtonElement).disabled=false;
  }
  layout();
  if(store.teams){await audio.say(`${NAMES[team]}, your turn!`);if(id!==run)return;}
  busy=false;await speak();
}
async function speak(){if(screen==='free'){tell();return;}const k=tasks[at];if(!k||screen!=='play')return;$('who').classList.add('on');await audio.say(k.kind==='listen'?sentence(k):k.job.ask);$('who').classList.remove('on');}
async function ding(){
  if(screen==='free'){press();audio.play('chime');tell();return;}
  if(busy||screen!=='play'||grab||tasks[at].kind==='read')return;const k=tasks[at],set=mod(Math.round(settled/5)*5,DAY),r=check(set,k);busy=true;t=settled;press();$('ding').classList.remove('call');audio.stop();audio.play('ding',r==='wrong'?.8:1);
  if(r==='wrong')await missed(set);else await won(r==='other-half');
}
async function choose(i:number){
  if(busy||screen!=='play'||tasks[at].kind!=='read')return;const b=$('options').children[i] as HTMLButtonElement;if(b.disabled)return;busy=true;audio.stop();
  if(answers[i]===tasks[at].at){b.classList.add('yes');await won(false);}else{b.classList.add('no');b.disabled=true;await missed(answers[i]);}
}
/** Yanlış cevap. Tek kişi yeniden dener; takımlarda hak karşı takıma geçer, o da bilemezse cevap gösterilir. */
async function missed(set:number){
  const id=run,k=tasks[at],read=k.kind==='read';tries++;await sleep(260);audio.play('wrong');shake=1;
  if(store.teams){
    if(tries===1){
      team=1-team;track();note(read?`${NAMES[team]}, can you read it?`:`That's ${phrase(set)}. ${NAMES[team]}!`,'bad');
      if(!read){await audio.say(`It's ${phrase(set)}.`);if(id!==run)return;}await audio.say(`${NAMES[team]}, your turn!`);if(id!==run)return;busy=false;return;
    }
    return void lost();
  }
  if(read){note('Look at the hands again!','bad');await audio.say('Try again.');if(id!==run)return;hint=tries>1?k.at:null;busy=false;return;}
  note(`That's ${phrase(set)}. Try again!`,'bad');if(store.listen&&tries>1&&k.kind==='listen')$('line').replaceChildren(mark(k.job,k.at));
  await audio.say(`It's ${phrase(set)}.`);if(id!==run)return;if(tries>(k.kind==='listen'?1:2))hint=k.at;busy=false;
}
async function lost(){
  const id=run,k=tasks[at];hint=null;score[at]={team:-1,gold:false};track();$('line').replaceChildren(mark(k.job,k.at));note('Here is the answer.','bad');
  [...$('options').children].forEach((b,i)=>{if(answers[i]===k.at)b.classList.add('yes');(b as HTMLButtonElement).disabled=true;});
  const to=nearest(k.at);if(Math.abs(to-t)>.5)await turn(to,1100);if(id!==run)return;settled=t;if(reveal!==k){reveal=k;void tween(420,v=>{revealA=v;});}await finishTask(id);
}
const nearest=(when:number)=>t+(mod(when-t+720,DAY)-720);
async function won(otherHalf:boolean){
  const id=run,k=tasks[at];hint=null;pulse=1;burst(otherHalf?10:28);const seen=reveal===k;if(!seen){reveal=k;revealA=0;}$('line').replaceChildren(mark(k.job,k.at));for(const b of $('options').children)(b as HTMLButtonElement).disabled=true;
  if(otherHalf){note(`Yes, and it's ${part(k.at)}!`,'good');audio.play('wind');await turn(t+(mod(t,DAY)<720?720:-720),1500);if(id!==run)return;settled=t;}
  else note(tries?'Well done!':'Perfect!','good');
  audio.play('right');score[at]={team,gold:!tries};track();if(!seen)void tween(420,v=>{revealA=v;});await sleep(420);if(id!==run)return;await finishTask(id);
}
async function finishTask(id:number){
  const k=tasks[at];$<HTMLImageElement>('face').src=faces[k.job.who];$('who').classList.add('on');await audio.say(sentence(k));$('who').classList.remove('on');if(id!==run)return;await sleep(1400);if(id!==run)return;
  solved.push(k);reveal=null;revealA=0;at++;if(at<tasks.length){void ask(id);return;}await replay(id);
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
  show('result');const gold=score.filter(m=>m.gold).length,p=[points(score,0),points(score,1)],team2=store.teams;track();audio.play('win');
  const title=team2?(p[0]===p[1]?"It's a draw!":`${NAMES[p[0]>p[1]?0:1]} wins!`):gold===tasks.length?'A perfect day!':'What a day!';$('rtitle').textContent=title;$('rtitle').className=team2&&p[0]!==p[1]?['red','blue'][p[0]>p[1]?0:1]:'';if(team2)setTimeout(()=>{if(screen==='result')void audio.say(title);},900);
  if(team2)$('rprizes').replaceChildren(...p.map((n,i)=>{const d=document.createElement('div');d.className='team '+['red','blue'][i];const b=document.createElement('b'),c=document.createElement('i');b.textContent=['Red','Blue'][i];c.textContent=String(n);d.append(b,c);return d;}));
  else $('rprizes').replaceChildren(...score.map(gear));
  $('rlist').replaceChildren(...solved.map(k=>{const l=document.createElement('li'),b=document.createElement('button'),m=new Image(),s=document.createElement('span'),tr=document.createElement('small');m.src=faces[k.job.who];m.alt=k.job.who;tr.lang='tr';tr.textContent=world?'':k.job.tr;s.append(mark(k.job,k.at),tr);b.append(m,s);b.onclick=()=>{b.classList.add('on');void audio.say(sentence(k)).then(()=>b.classList.remove('on'));};l.append(b);return l;}));
}
/** Serbest saat: çevrilen her saat yazılır ve söylenir. */
function tell(){const n=phrase(t),e=document.createElement('em');e.textContent=n;$('line').replaceChildren("It's ",e,'.');const j=JOBS.find(j=>inTitle(j)>.3);note(j?`${j.who}: “${j.say}.”`:part(t).replace(/^./,c=>c.toUpperCase())+'. Turn the hands!');void audio.say(`It's ${n}.`);}
function free(){run++;audio.unlock();solved=[];reveal=null;hint=null;focus='square';busy=false;t=420;settled=420;$('bell').setAttribute('src',files.bell_up);$<HTMLImageElement>('face').src=files.lens;show('free');tell();}
function home(){run++;tweens.clear();audio.stop();grab='';hint=null;reveal=null;revealA=0;focus=null;show('title');cam.s=1000;}
/* ---- menü ---- */
const radios=(host:string,list:[string,string,boolean][],set:(i:number)=>void)=>$(host).replaceChildren(...list.map(([id,text,on],i)=>{const b=document.createElement('button');b.id=id;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(on));b.textContent=text;b.onclick=()=>{set(i);keep();audio.unlock();audio.play('tap');menu();};return b;}));
function menu(){
  radios('levels',LEVELS.map(l=>['level-'+l.level,l.name,l.level===store.level]),i=>{store.level=LEVELS[i].level;});
  radios('players',[['one','1 player',!store.teams],['two','2 teams',store.teams]],i=>{store.teams=i===1;});
  $('quality').textContent=`Graphics: ${store.quality}`;$('mode').setAttribute('aria-pressed',String(store.listen));if(stage)stage.marks=store.level>=3;
}
function unitList(){$('unit').replaceChildren(...places.map(p=>new Option(`Grade ${p.grade} · ${p.name}`,`${p.grade}-${p.unit}`)));$<HTMLSelectElement>('unit').value=`${place.grade}-${place.unit}`;}
$('unit').onchange=()=>{place=places.find(p=>`${p.grade}-${p.unit}`===$<HTMLSelectElement>('unit').value)??places[0];store.unit=`${place.grade}-${place.unit}`;store.level=place.level;keep();menu();void ready();};
/** Bankayı önceden okur ve onaylı iş azsa öğretmene söyler. */
async function ready(){if(world)return;const p=place,c=await loadCourse(p);if(p!==place)return;course=c;courseKey=`${p.grade}-${p.unit}`;$('hint').hidden=c.approved||!c.reached;$('hint').textContent='Bankada bu oyun için 8 onaylı günlük iş yok; hazır listeyle açılır.';}
function quality(q:'high'|'low'){if(!stage||stage.quality===q)return;stage.quality=q;layout();if(q==='low')void stage.loadAll(()=>{}).catch(()=>{});else void stage.sharpen();}
$('quality').onclick=()=>{store.quality=store.quality==='auto'?'high':store.quality==='high'?'low':'auto';if(store.quality==='auto')store.found='high';slow=frames=0;keep();audio.unlock();audio.play('tap');quality(store.quality==='auto'?'high':store.quality);menu();};
($('site') as HTMLAnchorElement).href=homeUrl(location.search);$('play').onclick=begin;$('free').onclick=free;$('home').onclick=home;$('exit').onclick=home;$('again').onclick=()=>void begin();$('watch').onclick=()=>{run++;void replay(run);};$('ding').onclick=()=>void ding();$('who').onclick=()=>{audio.unlock();void speak();};
$('mode').onclick=()=>{store.listen=!store.listen;keep();menu();audio.unlock();audio.play('tap');};
$('sound').onclick=()=>{store.sound=(store.sound===2?1:store.sound===1?0:2);keep();$('sound').dataset.level=String(store.sound);audio.unlock();audio.set(store.sound);audio.play('tap');if(!store.sound&&$('line').textContent==='Listen!')$('line').replaceChildren(mark(tasks[at].job,tasks[at].at));};
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));document.addEventListener('contextmenu',e=>e.preventDefault());
/* ---- açılış ---- */
async function boot(){
  const f=firstPlace(places,location.search,store.unit);place=f.place;if(f.linked)store.level=place.level;$('sound').dataset.level=String(store.sound);audio.level=store.sound;menu();if(world){place=places[places.length-1];course={jobs:JOBS,approved:true};courseKey=`${place.grade}-${place.unit}`;void loadHidden().then(h=>{course={jobs:played(JOBS,h),approved:true};});$('unitbox').style.display='none';}else{unitList();void ready();void loadNames().then(n=>{places=n;place=n.find(p=>p.grade===place.grade&&p.unit===place.unit)??n[0];unitList();});}$<HTMLImageElement>('logo').src=files.title;$('bell').setAttribute('src',files.bell_up);
  if(!stage){$('loadnote').textContent='This browser cannot draw the town (WebGL is off). Please try Chrome or Edge.';return;}
  stage.meta=meta as unknown as Meta;if(store.quality==='low'||store.quality==='auto'&&(store.found==='low'||((navigator as unknown as {deviceMemory?:number}).deviceMemory??8)<=2))stage.quality='low';try{await stage.loadAll(k=>{$('bar').style.width=4+k*96+'%';});}catch{$('loadnote').textContent='The pictures did not load. Check the connection and reload the page.';return;}
  void document.fonts?.load('700 40px Corben').then(()=>stage.redrawText()).catch(()=>{});
  t=query.has('t')?+query.get('t')!:402;show('title');$('loading').style.opacity='0';setTimeout(()=>$('loading').hidden=true,500);requestAnimationFrame(frame);
  if(!test)void stage.sharpen(['wake']);
}
if(test)(window as unknown as {clock:unknown}).clock={get state(){return{screen,t,at,busy,tries,score,team,answers,approved:course.approved,tasks:tasks.map(k=>({id:k.job.id,at:k.at,kind:k.kind})),dial:stage&&{x:stage.dial.x/stage.dpr,y:stage.dial.y/stage.dpr,r:stage.dial.r/stage.dpr}};},set(v:number){t=v;settled=v;},ding,choose,begin,free,stage,sharpen:()=>stage?.sharpen(),freeze(v:number){screen='replay';t=v;}};
void boot();
