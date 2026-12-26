import {LEVELS,WORDS,again,flight,flightLength,pairsOf,points,practice,word,type Fork,type Level,type Mark,type Side} from './rules';
import {homeUrl,storeKey} from '../../engine/world';
import {loadHidden} from '../../engine/world-bank';
import {CaveAudio,type Clip} from './audio';
import meta from './img/meta.json';
const imgs=import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const files=Object.fromEntries(Object.entries(imgs).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=new CaveAudio(),query=new URLSearchParams(location.search),test=query.has('test'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,test?ms*.15:ms)),rnd=(a:number,b:number)=>a+Math.random()*(b-a);
const KEY=storeKey('echo-cave'),store={level:1 as Level,teams:false,listen:false,sound:2 as 0|1|2,quality:'auto' as 'auto'|'high'|'low',found:'high' as 'high'|'low'};
try{Object.assign(store,JSON.parse(localStorage.getItem(KEY)||'{}'));if(!LEVELS[store.level-1])store.level=1;}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));}catch{/* gizli pencere */}};
let low=false,hidden=new Set<string>();
/* ---- resimler ---- */
const pic=new Map<string,HTMLImageElement>();
async function load(names:string[],step:()=>void=()=>{}){await Promise.all(names.map(async n=>{if(!pic.has(n)){const i=new Image();i.src=files[n];try{await i.decode();}catch{await new Promise<void>((ok,no)=>{if(i.complete&&i.naturalWidth)ok();else{i.onload=()=>ok();i.onerror=()=>no(Error('image '+n));}});}pic.set(n,i);}step();}));}
/* ---- durum ---- */
type Screen='title'|'play'|'end';
const TEAM=['Red team','Blue team'];
let screen:Screen='title',run=0,busy=true,team:Side=0,forks:Fork[]=[],at=0,fork:Fork|undefined,tries=0,score:Mark[]=[],total=8;
let place='room1',flip=false,dark=1,zoom={k:0,side:0 as Side},signs=0,lit:Side|-1=-1,hint=false,hover:Side|-1=-1,shake=0;
/** Yarasa: x,y ekranda 0..1 (sahne ölçüsü), k: boy, mood: hangi kareler */
const bat={x:.5,y:.7,k:1,rot:0,a:1,mood:'fly' as 'fly'|'talk'|'back'|'joy'|'dizzy',speed:1};
let rings:{t:number;far:boolean}[]=[],bits:{x:number;y:number;vx:number;vy:number;r:number;life:number;age:number;rot:number;c:string}[]=[];
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k*k*(3-2*k),back=(k:number)=>1+2.4*Math.pow(k-1,3)+1.4*Math.pow(k-1,2),into=(k:number)=>k*k;
function tween(ms:number,f:(k:number)=>void,ease=smooth){const id=run;return new Promise<void>(ok=>{let a=0;const T=calm?1:test?ms*.15:ms,g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);if(id===run)f(ease(k));if(k>=1||id!==run){tweens.delete(g);ok();}};tweens.add(g);});}
/* ---- yerleşim ---- */
const c=$<HTMLCanvasElement>('stage'),g=c.getContext('2d',{alpha:false})!;
let W=1,H=1,D=1,tall=false,S=1,ox=0,oy=0,PW=1920,PH=1080;
/** Yalnız bu ekrana gereken mağara resimleri indirilir; ekran dönünce ötekiler gelir. */
const plate=(n:string)=>n+(tall?'-tall':'')+(low?'-low':''),plates=()=>['room1','room2','room3','exit'].map(plate);
interface Meta{sign:number[];hole:number[]}
const M=()=>(meta as Record<string,Meta>)[tall?'tall':'wide'];
function layout(){
  W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,Math.sqrt((low?9e5:3.2e6)/(W*H)),low?1.25:2.5);c.width=Math.round(W*D);c.height=Math.round(H*D);tall=W/H<1.25;[PW,PH]=tall?[1080,2340]:[1920,1080];
  S=Math.max(W/PW,H/PH);ox=(W-PW*S)/2;const m=M(),head=Math.max(62,H*.085),free=H-PH*S;
  // Levhalar üst düğmelerin altında kalır; fazlalık alttan kesilir.
  oy=tall?Math.max(free,Math.min(0,Math.max(head+18,H*.13)-m.sign[1]*PH*S)):free*.3;
  if(!tall&&oy+m.sign[1]*PH*S<8)oy=Math.min(0,8-m.sign[1]*PH*S);
  if(ready)void load(plates()).catch(()=>{});
  const n=$('note');n.style.top=toY(m.hole[1]+(tall?.105:.0))+'px';
}
let ready=false;
const toX=(x:number)=>x*PW*S+ox,toY=(y:number)=>y*PH*S+oy;
const hole=(s:Side)=>{const h=M().hole;return{x:toX(s?h[0]:1-h[0]),y:toY(h[1]),r:h[2]*PW*S};};
const board=(s:Side)=>{const b=M().sign;return s?{x:toX(b[0]),y:toY(b[1]),w:(b[2]-b[0])*PW*S,h:(b[3]-b[1])*PH*S}:{x:toX(1-b[2]),y:toY(b[1]),w:(b[2]-b[0])*PW*S,h:(b[3]-b[1])*PH*S};};
/** Yarasanın durduğu yer ve genişliği */
const seat=()=>{const h=hole(0),low=H-Math.max(82,H*.115),w=tall?Math.min(W*.62,H*.42):Math.min(W*.27,H*.5);return{x:W/2,y:Math.min(low-w*.24,tall?h.y+h.r+w*.42+H*.035:low-w*.22),w};};
const sizeOf=()=>seat().w;
/* ---- çizim ---- */
const INDEX=new Map(WORDS.map((w,i)=>[w,i] as const)),COLS=8,ROWS=Math.ceil(WORDS.length/8),CELL=256;
function picture(w:string,x:number,y:number,s:number){const i=INDEX.get(w)!,p=pic.get('pairs')!;g.drawImage(p,i%COLS*CELL,Math.floor(i/COLS)*CELL,CELL,CELL,x,y,s,s);}
function drawSign(s:Side,t:number){
  const b=board(s),k=Math.max(0,Math.min(1,signs*1.35-(s?.35:0)));if(!fork||k<=0)return;const w=fork.signs[s],read=!store.listen||lit===s||hint,f=Math.max(15,b.h*.235),p=read?b.h-f*1.36:b.h*.94;
  g.save();if(lit===s||hint&&s===fork.target&&!busy){const q=.55+.45*Math.sin(t*7);if(!low){g.shadowColor='#ffe27a';g.shadowBlur=b.h*.3*q*D;}g.strokeStyle='#ffd35a';g.lineWidth=Math.max(4,b.h*.055);g.strokeRect(b.x-2,b.y-2,b.w+4,b.h+4);g.shadowBlur=0;}
  g.translate(b.x+b.w/2,b.y+b.h/2);const e=back(k);g.scale(e,e);if(lit===s)g.scale(1.07,1.07);picture(w,-p/2,-b.h/2+b.h*.02,p);
  if(!read){g.restore();return;}
  g.fillStyle='#2b1b5e';g.font=`700 ${f}px Andika,Verdana,sans-serif`;g.textAlign='center';g.textBaseline='alphabetic';g.fillText(w,0,b.h/2-f*.36,b.w*.95);g.restore();
}
function drawBat(t:number){
  if(bat.a<=.01)return;const w=sizeOf()*bat.k,h=w*.66,n=bat.mood==='dizzy'?-1:t*13*bat.speed,q=Math.floor(n)%6,i=q>3?6-q:q,name=bat.mood==='dizzy'?'dizzy':bat.mood==='back'?'back'+i:bat.mood==='joy'?'joy'+i:(bat.mood==='talk'&&Math.floor(t*6)%2?'talk':'fly')+i;
  const p=pic.get(name);if(!p)return;const bob=bat.mood==='dizzy'?0:Math.sin(t*3.1)*h*.045-Math.cos(n*Math.PI/3)*h*.03;
  // Mor kayanın önünde seçilsin diye arkasında yumuşak ışık
  const x=bat.x*W,y=bat.y*H+bob,q2=g.createRadialGradient(x,y,w*.08,x,y,w*.55);q2.addColorStop(0,`rgba(190,240,255,${.55*bat.a})`);q2.addColorStop(1,'rgba(150,220,255,0)');g.fillStyle=q2;g.fillRect(x-w*.55,y-w*.55,w*1.1,w*1.1);
  g.save();g.globalAlpha=bat.a;g.translate(bat.x*W,bat.y*H+bob);g.rotate(bat.rot);g.drawImage(p,-w/2,-h/2,w,h);g.restore();
}
let last=0,flapAt=0,slow=0,frames=0;
function frame(ms:number){
  requestAnimationFrame(frame);const dt=Math.min(.05,(ms-last)/1000||.016),t=ms/1000;last=ms;if(document.hidden)return;for(const f of [...tweens])f(dt);shake*=Math.pow(.01,dt);
  g.setTransform(D,0,0,D,0,0);g.imageSmoothingQuality=low?'medium':'high';g.fillStyle='#120c33';g.fillRect(0,0,W,H);
  g.save();if(shake>.01)g.translate(Math.sin(t*70)*shake*12,Math.cos(t*55)*shake*7);
  if(zoom.k>0){const h=hole(zoom.side),k=1+zoom.k*4.2;g.translate(W/2+(h.x-W/2)*(1-zoom.k),H/2+(h.y-H/2)*(1-zoom.k));g.scale(k,k);g.translate(-h.x,-h.y);}
  const p=pic.get(plate(place))??pic.get(plate(place).replace('-low',''));if(p){g.save();if(flip){g.translate(W,0);g.scale(-1,1);}g.drawImage(p,ox,oy,PW*S,PH*S);g.restore();}
  if(screen==='play'&&place!=='exit'){
    if(!busy)for(const s of [0,1] as Side[])if(hover===s||hint&&fork?.target===s){const h=hole(s),q=g.createRadialGradient(h.x,h.y,h.r*.5,h.x,h.y,h.r*1.5);q.addColorStop(0,'rgba(255,240,170,0)');q.addColorStop(.62,`rgba(255,235,150,${.42+.14*Math.sin(t*6)})`);q.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=q;g.fillRect(h.x-h.r*1.5,h.y-h.r*1.5,h.r*3,h.r*3);}
    drawSign(0,t);drawSign(1,t);
  }
  g.restore();
  // Ses halkaları: yarasadan duvara, sonra zayıf yankı
  for(const r of rings){r.t+=dt/1.15;if(r.t<0||r.t>1)continue;const w=sizeOf(),q=w*(.3+r.t*1.5);g.beginPath();g.arc(bat.x*W,bat.y*H,q,Math.PI*1.12,Math.PI*1.88);g.strokeStyle=`rgba(150,236,255,${(1-r.t)*(r.far?.4:.85)})`;g.lineWidth=(r.far?3:6)*(1-r.t*.5)*Math.max(1,W/1100);g.stroke();}rings=rings.filter(r=>r.t<1);
  drawBat(t);
  for(const b of bits){b.age+=dt;b.vy+=520*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=4*dt;g.save();g.globalAlpha=Math.max(0,Math.min(1,(1-b.age/b.life)*2));g.translate(b.x,b.y);g.rotate(b.rot);g.fillStyle=b.c;g.beginPath();for(let i=0;i<10;i++){const e=i*Math.PI/5,q=i%2?b.r*.45:b.r;g.lineTo(Math.sin(e)*q,-Math.cos(e)*q);}g.closePath();g.fill();g.restore();}bits=bits.filter(b=>b.age<b.life);
  if(bat.mood==='dizzy')for(let i=0;i<4;i++){const a=t*3.4+i*1.57,w=sizeOf()*bat.k;g.save();g.translate(bat.x*W+Math.cos(a)*w*.2,bat.y*H-w*.27+Math.sin(a)*w*.05);g.rotate(a);g.fillStyle='#ffd35a';g.beginPath();for(let j=0;j<10;j++){const e=j*Math.PI/5,q=(j%2?.45:1)*w*.035;g.lineTo(Math.sin(e)*q,-Math.cos(e)*q);}g.fill();g.restore();}
  if(dark>0){g.fillStyle=`rgba(18,12,51,${dark})`;g.fillRect(0,0,W,H);}
  // Oto kalite: ilk saniyelerden sonra sürekli yavaşsa küçük resimlere geçilir ve cihazda hatırlanır.
  if(!low&&!test&&store.quality==='auto'&&++frames>90){slow=Math.max(0,slow+(dt>.042?1:-1.2));if(slow>70){slow=0;store.found='low';keep();void quality();}}
  if(screen==='play'&&bat.mood!=='dizzy'&&t>flapAt&&bat.a>.5){flapAt=t+.46;audio.play('flap',.28,rnd(.9,1.1));}
}
function stars(x:number,y:number,n:number){if(calm)return;if(low)n=Math.ceil(n/2);const k=Math.max(1,Math.min(W,H)/520);for(let i=0;i<n;i++){const a=rnd(0,6.28),v=rnd(80,330)*k;bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-170*k,r:rnd(5,12)*k,life:rnd(.7,1.2),age:0,rot:rnd(0,6),c:['#ffd35a','#7fe9ff','#ff9ec2','#fff'][i%4]});}}
/* ---- akış ---- */
function note(s='',cls=''){const n=$('note');n.hidden=true;if(!s)return;n.textContent=s;n.className=cls;void n.offsetWidth;n.hidden=false;}
function gem(m:Mark){const i=new Image();i.src=files[m.gold?'gem':'gem2'];i.alt=m.gold?'gold gem':'silver gem';return i;}
function track(){
  $('gems').hidden=store.teams;$('teams').hidden=!store.teams;document.body.dataset.team=store.teams&&screen==='play'?['red','blue'][team]:'';
  if(store.teams){document.querySelectorAll('#teams .team').forEach((e,i)=>{e.classList.toggle('on',i===team);e.querySelector('i')!.textContent=String(points(score,i));});$('count').textContent=`${Math.min(score.length+1,total)}/${total}`;return;}
  $('gems').replaceChildren(...Array.from({length:total},(_,i)=>{const l=document.createElement('li');if(score[i])l.append(gem(score[i]));else if(i===score.length)l.className='now';return l;}));}
function show(s:Screen){screen=s;$('title').hidden=s!=='title';$('top').hidden=s!=='play';$('end').hidden=true;$('again').hidden=true;note();if(s!=='play')document.body.dataset.team='';document.documentElement.dataset.screen=s;layout();}
function home(){run++;tweens.clear();audio.stop();show('title');place='exit';flip=false;dark=0;zoom.k=0;signs=0;fork=undefined;busy=true;rings=[];Object.assign(bat,{mood:'joy',a:0});}
async function begin(){
  const id=++run;tweens.clear();audio.unlock();audio.stop();total=+(query.get('forks')??0)||flightLength(store.teams);const only=test?query.get('pair'):null;forks=flight(pairsOf(store.level,w=>hidden.has(w)).filter(p=>!only||p.join('-')===only),total);total=forks.length;team=0;at=0;score=[];busy=true;rings=[];bits=[];show('play');track();await enter(id,true);
}
const roomOf=(i:number)=>'room'+(i%3+1);
/** Yeni oda karanlıktan açılır, yarasa aşağıdan süzülür, levhalar resimlenir. */
async function enter(id:number,first=false){
  busy=true;fork=forks[at];tries=0;hint=false;team=(at%2) as Side;track();lit=-1;hover=-1;signs=0;zoom.k=0;place=roomOf(at);flip=Math.floor(at/3)%2===1;const s=seat();Object.assign(bat,{mood:'fly',x:.5,y:1.25,k:1.25,rot:0,a:1,speed:1.4});dark=1;
  void tween(520,k=>{dark=1-k;});await tween(760,k=>{bat.y=1.25+(s.y/H-1.25)*k;bat.k=1.25-.25*k;},back);if(id!==run)return;bat.speed=1;audio.play('sign');await tween(560,k=>{signs=k;},k=>k);if(id!==run)return;signs=1;
  if(first){bat.mood='talk';await audio.say('intro');if(id!==run)return;bat.mood='fly';await sleep(250);if(id!==run)return;}
  if(store.teams&&!await turn(id))return;
  busy=false;ask();await speak();
}
/** Sıra kimde: yazılır ve söylenir. Bu arada çıkılırsa false. */
async function turn(id:number){track();note(TEAM[team]+', your turn!',['red','blue'][team]);await audio.say('turn'+team);if(id!==run)return false;note();return true;}
/** Dinleme düğmesi; ses kapalıyken görev yazılı gelir. */
function ask(){if(!fork||screen!=='play')return;$('again').hidden=busy;$('say').textContent=store.sound?'Listen again':`Fly to: ${word(fork)}`;}
/** Yarasa kelimeyi söyler; ses halkaları duvara gider ve yankı döner. */
async function speak(){
  if(!fork||screen!=='play'||bat.mood==='dizzy')return;const id=run,w=word(fork),b=$('again');bat.mood='talk';b.classList.add('on');rings.push({t:0,far:false},{t:-.16,far:false},{t:-.32,far:false});setTimeout(()=>{if(id===run&&!busy)rings.push({t:0,far:true},{t:-.18,far:true});},test?90:750);
  const talk=audio.say(w,true);setTimeout(()=>{if(id===run&&bat.mood==='talk'&&!busy)bat.mood='fly';},700);await talk;if(id===run)b.classList.remove('on');
}
async function choose(s:Side){
  if(busy||!fork||screen!=='play')return;busy=true;const id=run;audio.stop();$('again').hidden=true;$('again').classList.remove('on');rings=[];hover=-1;note();
  if(s===fork.target)await fly(id,s);else await bonk(id,s);
}
async function fly(id:number,s:Side,lost=false){
  const h=hole(s),x=bat.x,y=bat.y;score.push({pair:fork!.pair,gold:tries===0,team:lost?-1:team});hint=false;lit=s;bat.mood='back';bat.speed=1.7;audio.play('gem');stars(h.x,h.y,24);track();const w=word(fork!);note(w+'!');void audio.say(w);
  await tween(820,k=>{bat.x=x+(h.x/W-x)*k;bat.y=y+(h.y/H-y)*k-Math.sin(k*Math.PI)*.05;bat.k=1-.72*k;bat.rot=(s?1:-1)*.25*Math.sin(k*Math.PI);});if(id!==run)return;await sleep(330);if(id!==run)return;
  note();zoom.side=s;audio.play('whoosh');const n=at+1;if(score[score.length-1].gold&&n<total&&n%3===0)void audio.say('well'+(1+Math.floor(n/3-1)%3));
  void tween(620,k=>{bat.k=.28*(1-k);bat.a=1-k;});void sleep(400).then(()=>{if(id===run)void tween(420,k=>{dark=k;});});await tween(860,k=>{zoom.k=k;},into);if(id!==run)return;lit=-1;at=n;await sleep(n%3===0?650:120);if(id!==run)return;
  if(at>=total)void finish(id);else void enter(id);
}
/** Yanlış tünel: yarasa kafasını çarpar. İki kelime arka arkaya dinletilir; sonra yarasa ikisinden birini yeniden sorar. */
async function bonk(id:number,s:Side){
  const h=hole(s),q=seat(),x=bat.x,y=bat.y,f=fork!;tries++;bat.mood='back';bat.speed=1.9;await tween(480,k=>{bat.x=x+(h.x/W-x)*.86*k;bat.y=y+(h.y/H-y)*.8*k;bat.k=1-.52*k;},into);if(id!==run)return;
  audio.play('bonk');shake=1;bat.mood='dizzy';stars(h.x,h.y,9);const bx=bat.x,by=bat.y;await tween(800,k=>{bat.x=bx+(q.x/W-bx)*k;bat.y=by+(q.y/H-by)*k-Math.sin(k*Math.PI)*.1;bat.k=.48+.52*k;bat.rot=(s?1:-1)*Math.sin(k*Math.PI)*.6;});if(id!==run)return;bat.rot=0;
  note('Oops! Listen to both.','bad');await sleep(500);
  // Önce uçtuğu, sonra söylenen kelime
  for(const o of [s,f.target]){if(id!==run)return;lit=o;await audio.say(f.signs[o]);if(id!==run)return;await sleep(420);}
  lit=-1;note();if(id!==run)return;bat.mood='fly';bat.speed=1;await sleep(500);if(id!==run)return;
  // İki takım da bilemedi: yarasa doğru tünele kendi uçar, puan yok.
  if(store.teams&&tries>=2)return void fly(id,f.target,true);
  fork=again(f);hint=!store.teams&&tries>=2;if(store.teams){team=team?0:1;if(!await turn(id))return;}
  busy=false;ask();await speak();
}
async function finish(id:number){
  busy=true;fork=undefined;place='exit';flip=false;zoom.k=0;const gold=score.filter(m=>m.gold).length;show('end');Object.assign(bat,{mood:'joy',x:.5,y:1.2,k:1.2,rot:0,a:1,speed:1.3});dark=1;audio.play('win');void tween(700,k=>{dark=1-k;});
  await tween(1300,k=>{bat.x=.5+Math.sin(k*5)*.16;bat.y=1.2-.75*k;bat.k=1.2-.45*k;});if(id!==run)return;stars(W/2,H*.4,40);await audio.say('end');if(id!==run)return;
  const p=[points(score,0),points(score,1)],list=practice(score),title=$('etitle');title.className='';
  if(store.teams){const w=p[0]===p[1]?-1:p[0]>p[1]?0:1;title.textContent=w<0?"It's a draw!":TEAM[w]+' wins!';title.className=w<0?'':['red','blue'][w];await audio.say(w<0?'draw':'win'+w);if(id!==run)return;
    $('row').replaceChildren(...p.map((n,i)=>{const d=document.createElement('div'),b=document.createElement('b'),c=document.createElement('i');d.className='team on '+['red','blue'][i];b.textContent=['Red','Blue'][i];c.textContent=String(n);d.append(b,c);return d;}));}
  else{title.textContent=gold===total?'Perfect ears!':'You are out of the cave!';$('row').replaceChildren(...score.map(gem));}
  $('etip').textContent=list.length?'Tap and listen again:':`All ${total} right on the first try!`;
  $('pairs').replaceChildren(...list.slice(0,4).map(p=>{const d=document.createElement('div');d.className='pair';for(const w of p){const b=document.createElement('button'),i=document.createElement('i'),n=INDEX.get(w)!;i.style.background=`url("${files.pairs}") ${n%COLS/(COLS-1)*100}% ${Math.floor(n/COLS)/(ROWS-1)*100}%/${COLS*100}% ${ROWS*100}%`;b.append(i,w);b.onclick=async()=>{document.querySelectorAll('.pair .on').forEach(e=>e.classList.remove('on'));b.classList.add('on');await audio.say(w);b.classList.remove('on');};d.append(b);}return d;}));
  await tween(500,k=>{bat.y=.45+(.14-.45)*k;bat.k=.75-.25*k;});if(id===run)$('end').hidden=false;
}
/* ---- giriş aygıtları ---- */
function sideAt(x:number,y:number):Side|-1{const h=hole(0),t=board(0).y-14;if(y<t||y>h.y+h.r*1.45||Math.abs(x-W/2)<W*.03)return -1;return x<W/2?0:1;}
c.addEventListener('pointermove',e=>{if(e.pointerType==='mouse'){hover=sideAt(e.clientX,e.clientY);c.style.cursor=hover>=0&&!busy?'pointer':'';}});c.addEventListener('pointerleave',()=>{hover=-1;});
c.addEventListener('pointerdown',e=>{audio.unlock();if(screen!=='play'||busy)return;const s=sideAt(e.clientX,e.clientY);if(s>=0)void choose(s as Side);else if(Math.hypot(e.clientX-bat.x*W,e.clientY-bat.y*H)<sizeOf()*.4)void speak();});
addEventListener('keydown',e=>{const on=(e.target as HTMLElement).tagName==='BUTTON';if(on&&(e.key==='Enter'||e.key===' '))return;if(e.key==='ArrowLeft'){e.preventDefault();void choose(0);}else if(e.key==='ArrowRight'){e.preventDefault();void choose(1);}else if(e.key===' '&&!busy){e.preventDefault();audio.unlock();void speak();}else if(e.key==='Enter'&&screen==='title')void begin();});
$('play').onclick=$('more').onclick=()=>{(document.activeElement as HTMLElement|null)?.blur();void begin();};$('home').onclick=$('exit').onclick=home;$('again').onclick=()=>{$('again').blur();audio.unlock();void speak();};
$('sound').onclick=()=>{store.sound=store.sound===2?1:store.sound===1?0:2;keep();$('sound').dataset.level=String(store.sound);audio.unlock();audio.set(store.sound);audio.play('tap' as Clip);if(!busy)ask();};
/* ---- menü ---- */
const radios=(at:string,list:[string,string,boolean,string?][],set:(i:number)=>void)=>$(at).replaceChildren(...list.map(([id,text,on,small],i)=>{const b=document.createElement('button');b.id=id;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(on));b.textContent=text;if(small){const e=document.createElement('small');e.textContent=small;b.append(e);}b.onclick=()=>{set(i);keep();audio.unlock();audio.play('tap');menu();$(id).focus({preventScroll:true});};return b;}));
function menu(){
  radios('levels',LEVELS.map(l=>['level-'+l.level,l.name,l.level===store.level,l.note]),i=>{store.level=LEVELS[i].level;});
  radios('players',[['one','1 player',!store.teams],['two','2 teams',store.teams]],i=>{store.teams=i===1;});$('mode').setAttribute('aria-pressed',String(store.listen));$('quality').textContent=`Graphics: ${store.quality}`;
}
async function quality(){const want=store.quality==='low'||store.quality==='auto'&&store.found==='low';if(want===low)return;const was=low;low=want;try{await load(plates());}catch{low=was;}layout();}
$('mode').onclick=()=>{store.listen=!store.listen;keep();menu();audio.unlock();audio.play('tap');};
$('quality').onclick=()=>{store.quality=store.quality==='auto'?'high':store.quality==='high'?'low':'auto';if(store.quality==='auto')store.found='high';slow=frames=0;keep();audio.unlock();audio.play('tap');void quality();menu();};
$<HTMLAnchorElement>('site').href=homeUrl(location.search);
addEventListener('resize',()=>{layout();if(!busy){const s=seat();bat.y=s.y/H;}});addEventListener('orientationchange',()=>setTimeout(layout,250));document.addEventListener('contextmenu',e=>e.preventDefault());
/* ---- açılış ---- */
async function boot(){
  $('sound').dataset.level=String(store.sound);audio.set(store.sound);menu();low=store.quality==='low'||store.quality==='auto'&&store.found==='low';layout();const names=[...Object.keys(files).filter(n=>!/^(room|exit)/.test(n)),...plates()];let n=0;
  try{hidden=(await Promise.all([loadHidden(),load(names,()=>{$('bar').style.width=4+96*++n/names.length+'%';}),document.fonts?.load('700 20px Andika').catch(()=>{})]))[0];}catch(e){console.warn(e);$('loadnote').textContent='The game could not load. Please try again.';return;}
  if(LEVELS.some(l=>pairsOf(l.level,w=>hidden.has(w)).length<4)){$('loadnote').textContent='The words for this game are not ready yet.';return;}ready=true;
  $<HTMLImageElement>('logo').src=files.logo;home();requestAnimationFrame(frame);const l=$('loading');l.style.opacity='0';setTimeout(()=>{l.hidden=true;},test?0:500);
}
if(test)(window as unknown as {echo:unknown}).echo={get state(){return{screen,busy,at,tries,hint,score,team,low,fork:fork&&{...fork},total};},hole,board};
void boot();
