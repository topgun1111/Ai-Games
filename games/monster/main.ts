import {LEVELS,PATTERNS,MOOD_PATTERN,add,courseOf,judge,keyOf,nextOrder,points,remove,roundLength,suits,taskOf,type Course,type Level,type Mark,type Monster,type Mood,type Order,type Part,type Task} from './rules';
import {cellsOf,rowsOf} from './layout';
import {Puppet} from './monster';
import {Stage,type Actor,type Bit,type Loose,type RoomMeta,type RoomName,type Scene,type Tray,type View} from './stage';
import type {PartsMeta} from './tint';
import {MonsterAudio} from './audio';
import {homeUrl,storeKey} from '../../engine/world';
import {askLines,loadLines} from '../../engine/world-bank';
import room from './img/room.json';
import partsMeta from './img/parts.json';
const imgs=import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const files=Object.fromEntries(Object.entries(imgs).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=new MonsterAudio(),query=new URLSearchParams(location.search),test=query.has('test');
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,test?ms*.15:ms));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---- ayarlar (yalnız bu cihazda; öğrenci bilgisi yok) ---- */
const KEY=storeKey('monster-lab'),store={level:1 as Level,listen:false,sound:2 as 0|1|2,teams:false,quality:'auto' as 'auto'|'high'|'low',found:'high' as 'high'|'low'};
try{Object.assign(store,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'end';
interface Made{order:Order;monster:Monster;mood:Mood;gold:boolean;team:number}
const NAMES=['Red team','Blue team'];
let screen:Screen='title',run=0,busy=false,course:Course={1:[],2:[],3:[],moods:[]},orders:Order[]=[],task:Task|undefined,m:Monster|undefined,score:Mark[]=[],made:Made[]=[],tries=0,team=0,total=8,hint=false,lastKey='',touched=0,said:Made|null=null;
let hero:Actor|null=null,party:(Actor&{made:Made})[]=[],trays:Tray[]=[],loose:(Loose&{busy?:boolean})[]=[],pose:'idle'|'happy'|'oops'='idle',talking=false,speaker:'host'|'monster'='host',jump=0,rain=0;
const machine={lever:0,dome:0,domeK:1,power:0,squeeze:1};
let look:{x:number;y:number;at:number}|null=null,sel:string|null=null,grown=1,monsterK=1;
const stage=(()=>{try{return new Stage($<HTMLCanvasElement>('stage'),files,room as unknown as RoomMeta,partsMeta as unknown as PartsMeta);}catch{return null;}})();
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,back=(k:number)=>1+2.4*Math.pow(k-1,3)+1.4*Math.pow(k-1,2),fall=(k:number)=>{const n=7.5625,d=2.75;return k<1/d?n*k*k:k<2/d?n*(k-=1.5/d)*k+.75:k<2.5/d?n*(k-=2.25/d)*k+.9375:n*(k-=2.625/d)*k+.984375;};
function tween(ms:number,f:(k:number)=>void,ease=smooth){return new Promise<void>(ok=>{let a=0;const T=calm?1:(test?ms*.15:ms),g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
const rnd=(a:number,b:number)=>a+Math.random()*(b-a),clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v)),PAPER=['#F06A7A','#FFD35A','#5BA8E8','#7CC96B','#B68BF0','#FFFFFF'];
/* ---- yerleşim ---- */
let portrait=false,W=0,H=0,view:View={s:1,ox:0,oy:0},host={x:0,y:0,k:1},cardEnd=0,trayBox={x:0,y:0,w:0,h:0};
const toP=(x:number,y:number)=>({x:(x-view.ox)/view.s,y:(y-view.oy)/view.s}),toScreen=(x:number,y:number)=>({x:x*view.s+view.ox,y:y*view.s+view.oy});
const labRoom=():RoomName=>innerWidth/innerHeight<1.02?'tall':'wide',partyRoom=():RoomName=>innerWidth/innerHeight<1.02?'party_tall':'party';
let moving:Promise<void>|null=null;
/** Ekran dönünce öteki oda resmi indirilir ve ona geçilir. */
function rightRoom(){const want=screen==='end'?partyRoom():labRoom();if(!stage||stage.room===want||moving)return;moving=stage.fetchRoom(want).then(()=>{moving=null;stage.enter(want);layout();if(want!==(screen==='end'?partyRoom():labRoom()))rightRoom();}).catch(()=>{moving=null;});}
function layout(){
  if(!stage)return;W=innerWidth;H=innerHeight;let dpr=Math.min(devicePixelRatio||1,stage.low?1.1:2.5);dpr=Math.min(dpr,Math.sqrt((stage.low?1.1e6:3.7e6)/(W*H)));if(stage.c.width!==Math.round(W*dpr)||stage.c.height!==Math.round(H*dpr)||stage.dpr!==dpr)stage.size(W,H,dpr);
  rightRoom();const r=stage.r,root=document.documentElement.style,card=$('card');portrait=W/H<1.02;const big=Math.min(W/1366,H/768),round=Math.round(Math.max(H<520?40:46,Math.min(70,46*big)));root.setProperty('--round',round+'px');
  grown=portrait||H<521||W<900?(portrait&&W>640?Math.min(1.6,W/520):1):Math.max(1,Math.min(1.75,big*1.13));for(const i of ['menu','end'])$(i).style.setProperty('zoom',String(grown));
  const s=Math.max(W/r.w,H/r.h),vh=H/s,free=(t:number)=>clamp(t,0,r.h-vh);let t=0,ox=(W-r.w*s)/2;Object.assign(card.style,{bottom:'auto',transform:'none'});
  if(portrait){
    const line=Math.max(18,Math.min(38,W*.053)),face=Math.max(54,Math.min(104,W*.155)),cardH=Math.max(face+20,line*3.5+18),top=Math.max(62,H*.072);root.setProperty('--line',line+'px');root.setProperty('--face',face+'px');
    Object.assign(card.style,{left:'12px',right:'12px',width:'auto',top:(screen==='end'?12:top)+'px',minHeight:cardH+'px'});cardEnd=top+cardH;
  }else{
    const line=Math.max(15,Math.min(40,W*.0205,H*.05));root.setProperty('--line',line+'px');root.setProperty('--face',line*2.8+'px');const cardH=Math.max(48,line*3.3),top=H<520?7:12;
    Object.assign(card.style,{left:round+(H<520?20:30)+'px',right:'auto',width:Math.min(W*.5,line*24)+'px',top:top+'px',minHeight:cardH+'px'});cardEnd=top+cardH;if(screen==='end')Object.assign(card.style,{left:'50%',width:'max-content',transform:'translateX(-50%)'});
    ox=Math.min(0,Math.max(W-r.w*s,(W-r.w*s)));if(W-r.w*s>0)ox=(W-r.w*s)/2;
  }
  if(screen==='end'&&stage.room.startsWith('party')){const e=$('end'),eh=e.hidden?(portrait?190:H<521?60:96*grown):e.getBoundingClientRect().height;t=free((portrait?775:602)-(H-eh-16)/s);ox=(W-r.w*s)/2;}
  else if(!stage.room.startsWith('party')){
    if(portrait){const need=screen==='title'?$('menu').getBoundingClientRect().height+24:clamp(H*.27,150,360);t=screen==='title'?free(655-(H-need)/s):free(r.bench![0][1]-(H-need)/s);}
    else{const need=screen==='title'&&H>520?$('menu').getBoundingClientRect().height+30:0;t=screen==='title'&&need?free(618-(H-need)/s):free(664-vh);}
  }
  view={s,ox,oy:-t*s};
  if(stage.room==='tall'){const y=toScreen(0,r.bench![0][1]).y+Math.max(4,H*.008);trayBox={x:12,y,w:W-24,h:H-y-Math.max(10,H*.014)};host={x:62,y:668,k:.98};}
  else if(stage.room==='wide'){const [a,b]=r.board!,p=toScreen(a[0]+10,a[1]+10),q=toScreen(b[0]-10,b[1]-10),y=Math.max(p.y,screen==='play'?round+(H<520?20:30):8);trayBox={x:p.x,y,w:q.x-p.x,h:q.y-y};host={x:112,y:646,k:1.16};}
  placeTrays();placeParty();
}
function placeTrays(){
  if(!stage||!trays.length)return;const u=stage.r.u*view.s,gap=Math.max(6,Math.min(trayBox.w,trayBox.h)*.035),c=cellsOf(trays.map(q=>q.part),trayBox,gap,u*1.25);trays.forEach((q,i)=>Object.assign(q,c[i]));
}
/** Canavarın boyu: başı cümle kartına, kolları yanlara değmez. */
function fitK(p:Puppet){const r=stage!.r,e=p.extent(),top=(r.feet[0][1]-toP(0,screen==='play'?cardEnd+8:8).y)/r.u;return Math.min(1.16,Math.max(2.4,top)/(e.top+.12),3.28/e.half);}
/* ---- parçacıklar ---- */
const bit=(b:Partial<Bit>&Pick<Bit,'kind'|'x'|'y'>)=>stage!.bits.push({vx:0,vy:0,g:0,r:8,grow:0,rot:0,vr:0,life:1,age:0,color:'#fff',...b});
function burst(x:number,y:number,n:number,kind:Bit['kind'],k=1){if(calm||!stage)return;const u=stage.r.u/60;for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(70,230)*k*u;bit({kind,x:x+Math.cos(a)*10*u,y:y+Math.sin(a)*10*u,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(kind==='spark'?0:150*k*u),g:kind==='spark'?160*u:420*u,r:rnd(5,11)*k*u,rot:a,vr:rnd(-7,7),life:rnd(.45,1.1),color:kind==='spark'?['#FFE98A','#BDEBFF','#FFFFFF'][i%3]:PAPER[i%6]});}}
function smoke(x:number,y:number,n:number,wide:number,dark=false,rise=1){if(calm||!stage)return;const u=stage.r.u;for(let i=0;i<n;i++)bit({kind:'puff',x:x+rnd(-1,1)*wide*u,y:y+rnd(-.3,.3)*u,vx:rnd(-1,1)*wide*u*1.1,vy:-rnd(.3,1.7)*u*rise,r:rnd(.3,.62)*u,grow:rnd(.35,.8)*u,life:rnd(.7,1.5),age:-rnd(0,.16),color:dark?'dark':'white'});}
let fizz=0;
function weather(dt:number){
  if(calm||!stage)return;const r=stage.r,u=r.u;fizz-=dt*(1+machine.power*14);if(fizz<0){fizz=rnd(.25,.6);const f=r.flasks[Math.floor(Math.random()*r.flasks.length)];if(f)bit({kind:'bubble',x:f[0]+rnd(-3,3),y:f[1],vx:rnd(-8,8),vy:-rnd(18,46),r:rnd(.05,.12)*u,grow:.05*u,life:rnd(.8,1.7),color:['#7DF0CC','#FF9CCB','#FFE08A','#B9A2FF'][Math.floor(rnd(0,4))]});}
  if(rain>0){rain-=dt;const p=toP(rnd(0,W),-14);if(Math.random()<dt*50)bit({kind:'paper',x:p.x,y:p.y,vx:rnd(-30,30),vy:rnd(70,150),g:70,r:rnd(3.5,6.5),rot:rnd(0,6),vr:rnd(-4,4),life:5,color:PAPER[Math.floor(rnd(0,6))]});}
  if(screen==='end'&&party.length&&Math.random()<dt*1.6){const a=party[Math.floor(Math.random()*party.length)];bit({kind:'note',x:a.x+rnd(-40,40),y:a.y-u*a.k*2.6,vx:rnd(-12,12),vy:-rnd(26,44),r:rnd(.12,.2)*u,life:1.9,color:PAPER[Math.floor(rnd(0,5))]});}
}
/* ---- döngü ---- */
let before=0,slow=0,frames=0;
function frame(ms:number){
  requestAnimationFrame(frame);if(!stage)return;const dt=Math.min(.05,(ms-before)/1000||.016),t=ms/1000;before=ms;if(document.hidden)return;
  for(const f of [...tweens])f(dt);stage.step(dt);weather(dt);stage.paints.prepare();jump*=Math.pow(.004,dt);if(look&&ms-look.at>4200)look=null;
  if(hero){const goal=fitK(hero.p);monsterK+=(goal-monsterK)*(1-Math.pow(.0008,dt));hero.k=monsterK*machine.squeeze;hero.p.talk=talking&&speaker==='monster'?1:0;hero.p.step(dt,calm);}
  for(const a of party){a.p.step(dt,calm);a.p.talk=0;}
  for(const q of trays){q.hop=Math.max(0,q.hop-dt*2.6);q.shake=Math.max(0,q.shake-dt*2);const g=lit(q.part)?1:0;q.glow+=(g-q.glow)*(1-Math.pow(.01,dt));}
  if(hold.mode==='part'&&hold.item){const l=hold.item,off=hold.touch?Math.max(34,l.u*.55):0,k=calm?1:1-Math.pow(1e-9,dt),x0=l.x;l.x+=(hold.x-l.x)*k;l.y+=(hold.y-off-l.y)*k;l.rot+=(clamp((l.x-x0)*.02,-.35,.35)-l.rot)*k*.6;const u=hero?hero.k*stage.r.u*view.s:l.u;l.u+=(u-l.u)*k*.4;}
  // İki yanlıştan sonra yanlış parçalar ve eksik parçaların tepsisi parlar.
  const v=hint&&!busy&&task&&m?judge(task,m):null,D=stage.dpr,marks=v&&hero?v.wrong.map(i=>hero!.p.spots.find(q=>q.at===i)).filter(q=>!!q).map(q=>({x:q!.x/D,y:q!.y/D,r:Math.max(24,q!.r/D)})):[];
  const wait=!busy&&screen==='play'&&touched&&ms-touched>2600&&hold.mode==='none'&&(!hint||v?.ok),leverGlow=wait||(v?.ok&&!busy)?.55+.35*Math.sin(t*5):0,ring=sel&&!busy?place(sel):null,talk=talking&&speaker==='host'&&Math.floor(t*4.4)%2===0;
  const hostNow=screen==='title'?(portrait||H<=520?null:{pose:'happy',hop:Math.abs(Math.sin(t*2.4))*.06}):{pose:pose!=='idle'?pose:talk?'talk':'idle',hop:Math.abs(Math.sin(t*9))*jump*.55};
  const scene:Scene={t,actors:screen==='end'?party:hero?[hero]:[],host:hostNow?{...hostNow,...host}:null,lever:stage.room.startsWith('party')?null:machine.lever,leverGlow,dome:machine.dome,domeK:machine.domeK,power:machine.power,trays:stage.room.startsWith('party')?[]:trays,loose,look:look&&screen!=='title'?toP(look.x,look.y):null,tuft:hero?.p.m.tuft??'spike',ring,marks,calm,blink:!stage.low||machine.power>0};
  stage.draw(view,scene);
  const pull=$('pull');pull.hidden=!wait;if(wait&&stage.r.lever){const k=toScreen(stage.knob(machine.lever).x,stage.knob(machine.lever).y);pull.style.left=clamp(k.x,pull.offsetWidth/2+8,W-pull.offsetWidth/2-8)+'px';pull.style.top=k.y-stage.r.u*view.s*.55+'px';}
  // Oto kalite: ilk saniyelerden sonra sürekli yavaşsa küçük görsellere geçilir.
  if(!stage.low&&!test){frames++;if(frames>90){slow=Math.max(0,slow+(dt>.042?1:-1.2));if(slow>70&&store.quality==='auto'){store.found='low';keep();void quality(true);}}}
}
/** Tepsideki parça hâlâ eksik mi? (ipucu) */
const lit=(p:Part)=>!!(hint&&!busy&&task&&m&&judge(task,m).need.some(n=>suits(p,n.want)));
/* ---- parçalar ---- */
const canPlay=()=>screen==='play'&&!busy&&!!task&&!!m&&!!hero;
const wordOf=(p:Part)=>[p.size,p.kind==='tooth'||p.kind==='mouth'||p.colour==='plain'?'':p.colour,p.kind].filter(Boolean).join(' ');
/** Parçanın canavardaki yeri (css piksel) */
function spotOf(i:number){const q=hero?.p.spots.find(s=>s.at===i),D=stage!.dpr;if(q)return{x:q.x/D,y:q.y/D,r:q.r/D};const a=toScreen(hero!.x,hero!.y);return{x:a.x,y:a.y-hero!.k*stage!.r.u*view.s*1.2,r:30};}
function change(n:Monster){m=n;hero!.p.set(n);touched=performance.now();sel=sel&&sel.startsWith('part')?null:sel;}
function put(q:Tray,from:{x:number;y:number;u:number;rot?:number}){
  if(!canPlay())return;const p:Part={...q.part},r=add(m!,p);audio.unlock();
  if(!r){q.shake=1;audio.play('boing',.5,1.3);if(p.kind!=='body')note(m!.parts.some(x=>x.kind===p.kind)&&p.kind!=='nose'&&m!.parts.filter(x=>x.kind===p.kind).length>=5?'Five is enough!':"It's already there.");return;}
  const old=r.out?m!.parts.indexOf(r.out):-1,gone=old>=0?spotOf(old):null;q.hop=1;change(r.monster);const id=run,u=hero!.k*stage!.r.u*view.s;
  if(gone&&r.out)drop(r.out,gone);
  const l:Loose={part:p,x:from.x,y:from.y,u:from.u,rot:from.rot??0,a:1,tuft:hero!.p.m.tuft},body=p.kind==='body',ms=from.rot===undefined?330:120,near={x:l.x,y:l.y};if(!body)hero!.p.delay(p,(test?.05:ms/1000)*(calm?0:1));loose.push(l);audio.play('whoosh',.7,rnd(.9,1.2));$('where').textContent=wordOf(p)+' on';
  void tween(ms,k=>{const i=m?m.parts.indexOf(p):-1,a=body?{x:toScreen(hero!.x,hero!.y).x,y:toScreen(hero!.x,hero!.y).y-u*1.3}:i>=0?spotOf(i):near;l.x=near.x+(a.x-near.x)*k;l.y=near.y+(a.y-near.y)*k-Math.sin(k*Math.PI)*H*.07*(ms>200?1:0);l.u=from.u+(u-from.u)*k;l.a=k>.85?(1-k)/.15:1;}).then(()=>{loose=loose.filter(x=>x!==l);if(id!==run||!hero)return;audio.play('pop',.9,rnd(.9,1.25));hero.p.kick(1.7,rnd(-.5,.5));const a=toP(l.x,l.y);if(body){burst(a.x,a.y,12,'bubble',1.1);}else burst(a.x,a.y,6,'star',.6);if(stage)bit({kind:'ring',x:a.x,y:a.y,r:stage.r.u*.25,grow:stage.r.u*1.8,life:.35,color:'rgba(255,255,255,.9)'});});
}
/** Çıkarılan parça tepsisine uçar; tepsisi yoksa komik bir takla atıp gider. */
function drop(p:Part,from:{x:number;y:number}){
  const q=trays.find(x=>x.part.kind===p.kind&&x.part.size===p.size&&x.part.colour===p.colour),u=hero!.k*stage!.r.u*view.s,l:Loose={part:p,x:from.x,y:from.y,u,rot:0,a:1,tuft:hero!.p.m.tuft};loose.push(l);
  const side=from.x>toScreen(hero!.x,0).x?1:-1,to=q?{x:q.x+q.w/2,y:q.y+q.h/2,u:q.u}:{x:from.x+side*W*.12,y:Math.min(H+80,from.y+H*.42),u:u*.9};
  void tween(q?300:620,k=>{l.x=from.x+(to.x-from.x)*k;l.y=q?from.y+(to.y-from.y)*k-Math.sin(k*Math.PI)*H*.06:from.y-Math.sin(k*2.1)*H*.13+(to.y-from.y)*k*k;l.u=u+(to.u-u)*k;l.rot=q?0:side*k*5;l.a=q?1-Math.max(0,k-.8)*4:1-Math.max(0,k-.75)*4;},q?smooth:k=>k).then(()=>{loose=loose.filter(x=>x!==l);if(q)q.hop=.7;});
}
function takeOff(i:number){if(!canPlay()||!m!.parts[i])return;const p=m!.parts[i],at=spotOf(i);audio.unlock();audio.play('off',.9,rnd(.9,1.15));hero!.p.kick(-1.5,rnd(-.6,.6));drop(p,at);change(remove(m!,i));$('where').textContent=wordOf(p)+' off';}
/* ---- parmak ---- */
const hold={mode:'none' as 'none'|'tray'|'spot'|'part'|'lever'|'body',id:-1,x:0,y:0,sx:0,sy:0,touch:false,tray:null as Tray|null,at:-1,item:null as Loose|null,from:0};
/** Dokunulan canavar parçası: kendi boyuna göre en yakın olan */
function partAt(x:number,y:number){if(!hero||!stage)return -1;let best=-1,d=1.12;const D=stage.dpr;for(const s of hero.p.spots){const q=Math.hypot(x-s.x/D,y-s.y/D)/Math.max(hold.touch?23:15,s.r/D);if(q<=d){d=q-.02;best=s.at;}}return best;}
const over=(x:number,y:number)=>{if(!hero)return false;const u=hero.k*stage!.r.u*view.s,a=toScreen(hero.x,hero.y);return Math.abs(x-a.x)<u*2.5&&y<a.y+u*.7&&y>a.y-u*4.6;};
const onLever=(x:number,y:number)=>{if(!stage?.r.lever)return false;const k=stage.knob(machine.lever),a=toScreen(k.x,k.y),b=toScreen(k.x,stage.r.lever[0][1]),u=stage.r.u*view.s;return Math.hypot(x-a.x,y-a.y)<Math.max(34,u*.62)||Math.abs(x-b.x)<Math.max(26,u*.55)&&y>a.y&&y<b.y+u*1.25;};
$('stage').addEventListener('pointerdown',e=>{
  audio.unlock();sel=null;if(!stage||hold.mode!=='none')return;const x=e.clientX,y=e.clientY;look={x,y,at:performance.now()};Object.assign(hold,{x,y,sx:x,sy:y,touch:e.pointerType!=='mouse'});
  if(screen==='end'){const a=partyAt(x,y);if(a)void tell(a);return;}
  if(screen==='title'){if(hero&&over(x,y))tickle(hero);return;}
  if(!canPlay()){return;}
  try{$('stage').setPointerCapture(e.pointerId);}catch{/* eski tarayıcı */}hold.id=e.pointerId;
  const q=trays.find(q=>x>q.x-3&&x<q.x+q.w+3&&y>q.y-3&&y<q.y+q.h+3);if(q){hold.mode='tray';hold.tray=q;q.hop=.6;audio.play('tap',.6,rnd(.95,1.1));return;}
  if(onLever(x,y)){hold.mode='lever';hold.from=machine.lever;return;}
  const i=partAt(x,y);if(i>=0){hold.mode='spot';hold.at=i;return;}
  if(over(x,y)){tickle(hero!);return;}
  const h=toScreen(host.x,host.y),u=stage.r.u*view.s*host.k;if(Math.abs(x-h.x)<u&&y>h.y-u*2.4&&y<h.y+u*.3)void speak();
});
function tickle(a:Actor){a.p.kick(2.6,rnd(-1.6,1.6));audio.play('giggle',.8,rnd(.85,1.35));}
$('stage').addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'||e.pointerId===hold.id)look={x:e.clientX,y:e.clientY,at:performance.now()};
  if(e.pointerId!==hold.id){if(e.pointerType==='mouse'&&hold.mode==='none')$('stage').style.cursor=hot(e.clientX,e.clientY)?'pointer':'';return;}hold.x=e.clientX;hold.y=e.clientY;const far=Math.hypot(hold.x-hold.sx,hold.y-hold.sy);
  if(hold.mode==='lever'){machine.lever=clamp(hold.from+(hold.y-hold.sy)/(stage!.r.u*view.s*2.3),0,1);return;}
  if(far<(hold.touch?16:9)||!canPlay())return;
  const carry=(p:Part,x:number,y:number,u:number)=>{const l:Loose={part:p,x,y,u,rot:0,a:1,tuft:hero!.p.m.tuft};loose.push(l);hold.item=l;hold.mode='part';audio.play('whoosh',.6);};
  if(hold.mode==='tray'){const q=hold.tray!;carry({...q.part},q.x+q.w/2,q.y+q.h/2,q.u);}
  else if(hold.mode==='spot'){const p=m!.parts[hold.at],a=spotOf(hold.at);if(!p){hold.mode='none';return;}hold.tray=null;change(remove(m!,hold.at));audio.play('off',.8);hero!.p.kick(-1.3);carry(p,a.x,a.y,hero!.k*stage!.r.u*view.s);}
});
const hot=(x:number,y:number)=>canPlay()?trays.some(q=>x>q.x&&x<q.x+q.w&&y>q.y&&y<q.y+q.h)||onLever(x,y)||partAt(x,y)>=0:screen==='end'&&!!partyAt(x,y);
const release=(e:PointerEvent)=>{
  if(e.pointerId!==hold.id)return;const mode=hold.mode,up=e.type==='pointerup';hold.mode='none';hold.id=-1;
  if(mode==='lever'){if(up&&(machine.lever>.42||Math.hypot(hold.x-hold.sx,hold.y-hold.sy)<14))void pull();else springBack();return;}
  if(mode==='part'){const l=hold.item!;hold.item=null;loose=loose.filter(x=>x!==l);if(!canPlay())return;const q=hold.tray??{part:l.part,x:0,y:0,w:0,h:0,u:l.u,hop:0,shake:0,glow:0};if(up&&over(l.x,l.y))put(q,{x:l.x,y:l.y,u:l.u,rot:l.rot});else{audio.play('off',.6);drop(l.part,{x:l.x,y:l.y});}return;}
  if(!up||!canPlay())return;if(mode==='tray'){const q=hold.tray!;put(q,{x:q.x+q.w/2,y:q.y+q.h/2,u:q.u});}else if(mode==='spot')takeOff(hold.at);
};
$('stage').addEventListener('pointerup',release);$('stage').addEventListener('pointercancel',release);
const springBack=()=>{const a=machine.lever;return tween(320,k=>{machine.lever=a*(1-k);},back);};
/* ---- klavye: sağ-sol tepsiler ve kol, yukarı-aşağı canavarın parçaları ---- */
function place(s:string){const [k,n]=s.split(':'),i=+n;if(k==='tray'){const q=trays[i];return q?{x:q.x+q.w/2,y:q.y+q.h/2,r:Math.min(q.w,q.h)*.5}:null;}if(k==='lever'){const a=stage!.knob(machine.lever),p=toScreen(a.x,a.y);return{...p,r:stage!.r.u*view.s*.6};}if(!m?.parts[i])return null;const p=spotOf(i);return{x:p.x,y:p.y,r:Math.max(24,p.r)};}
const tellSel=()=>{const [k,n]=sel!.split(':');$('where').textContent=k==='lever'?'the lever':wordOf(k==='tray'?trays[+n].part:m!.parts[+n]);};
addEventListener('keydown',e=>{
  const on=(e.target as HTMLElement).tagName;if((on==='BUTTON'||on==='A')&&(e.key==='Enter'||e.key===' '))return;if(!canPlay()||hold.mode!=='none')return;
  const row=[...trays.map((_,i)=>'tray:'+i),'lever'],step=(l:string[],d:number)=>{const i=l.indexOf(sel??'');sel=l[i<0?(d>0?0:l.length-1):(i+d+l.length)%l.length]??null;audio.play('tap',.5);if(sel)tellSel();};
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(row,e.key==='ArrowRight'?1:-1);}
  else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();if(m!.parts.length)step(m!.parts.map((_,i)=>'part:'+i),e.key==='ArrowDown'?1:-1);}
  else if(e.key==='Enter'){e.preventDefault();if(!sel)return;const [k,n]=sel.split(':');if(k==='lever')void pull();else if(k==='tray'){const q=trays[+n];put(q,{x:q.x+q.w/2,y:q.y+q.h/2,u:q.u});}else takeOff(+n);}
  else if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();takeOff(sel?.startsWith('part:')?+sel.slice(5):m!.parts.length-1);}
  else if(/^[1-9]$/.test(e.key)&&trays[+e.key-1]){const q=trays[+e.key-1];put(q,{x:q.x+q.w/2,y:q.y+q.h/2,u:q.u});}
  else if(e.key===' '){e.preventDefault();void speak();}
});
/* ---- ekranlar ---- */
function show(s:Screen){screen=s;for(const [id,on] of [['title',s==='title'],['top',s!=='title'],['card',false],['end',s==='end'],['pull',false]] as const)$(id).hidden=!on;$('prizes').hidden=store.teams||s==='end';$('teams').hidden=!store.teams||s==='end';document.body.dataset.team='';document.body.dataset.screen=s;audio.scene(s==='end');layout();}
const note=(s:string,c='')=>{const n=$('note');n.textContent=s;n.className=c;};
/** Doğru cevaptan sonra sayı, boy, renk ve "hasn't got" renkli yazılır. */
function marked(s:string){const f=document.createDocumentFragment();for(const w of s.split(/\b(one|two|three|four|five|big|small|long|short|red|blue|yellow|green|orange|purple|pink|hasn't got)\b/)){if(/^(one|two|three|four|five|big|small|long|short|red|blue|yellow|green|orange|purple|pink|hasn't got)$/.test(w)){const e=document.createElement('em');e.textContent=w;f.append(e);}else f.append(w);}return f;}
/** Canavarın küçük resmi (üstteki sıra için) */
function portraitOf(a:Made,n=112){const c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d')!,p=new Puppet(a.monster,stage!.outline as never);p.settle();for(let i=0;i<30;i++)p.step(.04);p.mood=a.mood;p.awake=1;p.look={x:0,z:1.5};const e=p.extent(),u=n*.9/Math.max(e.top,e.half*2*.78);p.draw(g,stage!.art,n/2,n*.95,u,1.1,{small:true,shadow:false});return c;}
function track(){
  $('prizes').replaceChildren(...Array.from({length:total},(_,i)=>{const l=document.createElement('li'),k=score[i],a=made[i];if(i===score.length)l.className='now';if(k&&a){l.className=k.gold?'gold':'silver';l.setAttribute('aria-label',(k.gold?'gold: ':'silver: ')+a.order.text);l.append(portraitOf(a));}return l;}));if(!store.teams)return;
  document.querySelectorAll('#teams .team').forEach((e,i)=>{e.classList.toggle('on',i===team);const n=String(points(score,i)),b=e.querySelector('i')!;if(b.textContent!==n){b.textContent=n;if(n!=='0'){e.classList.remove('up');void (e as HTMLElement).offsetWidth;e.classList.add('up');}}});
  $('count').textContent=`${Math.min(score.length+1,total)}/${total}`;document.body.dataset.team=screen==='play'?['red','blue'][team]:'';
}
async function say(text:string,who:'host'|'monster'='host'){speaker=who;const p=hero?.p.m.shape;await audio.say(text,who==='monster'?({pear:.92,ball:1.2,bean:1.32,gum:.84} as const)[p??'ball']:1);speaker='host';}
let first=true,forced:Order|undefined;
async function begin(){
  const id=++run;audio.unlock();audio.stop();tweens.clear();loose=[];party=[];hero=null;stage!.bits=[];total=roundLength(store.teams);if(query.has('jobs'))total=+query.get('jobs')!;orders=[];score=[];made=[];task=undefined;m=undefined;said=null;hint=false;sel=null;trays=[];pose='idle';rain=0;busy=true;team=0;Object.assign(machine,{lever:0,dome:0,power:0,squeeze:1});Object.assign(hold,{mode:'none',id:-1,item:null});
  show('play');track();void audio.prepare();
  if(first){first=false;$('card').hidden=false;$('line').textContent='Welcome to the Monster Lab!';note('');pose='happy';jump=.8;await say('Welcome to the Monster Lab!');if(id!==run)return;$('line').textContent="Let's make a monster!";pose='idle';await say("Let's make a monster!");if(id!==run)return;await sleep(150);}
  if(id===run)void ask(id);
}
async function ask(id:number){
  const o=orders.length<total?forced??nextOrder(course,store.level,orders):undefined;forced=undefined;if(!o)return void finish(id);
  orders.push(o);task=taskOf(o);m=task.start;tries=0;hint=false;lastKey='';touched=0;busy=true;pose='idle';sel=null;machine.squeeze=1;team=store.teams?(orders.length-1)%2:0;track();$('card').hidden=true;stage!.paints.next();
  const r=stage!.r,p=new Puppet(m,stage!.outline as never);p.settle();p.awake=.35;hero={p,x:r.feet[0][0],y:-r.u*5,k:1};monsterK=fitK(p);warm(task);
  trays=task.trays.map(part=>({part,x:0,y:0,w:1,h:1,u:1,hop:0,shake:0,glow:0}));layout();hero.x=stage!.r.feet[0][0];trays.forEach((q,i)=>{const y=q.y;q.y=y+H;void sleep(90*i).then(()=>{if(id!==run)return;audio.play('tap',.5,.8+i*.12);void tween(420,k=>{q.y=y+(1-k)*(portrait?H*.4:H);},back).then(placeTrays);});});
  // Gövde borudan platforma düşer.
  audio.play('whoosh');const y0=hero.y,h=hero;let hit=false;await tween(560,k=>{h.y=y0+(stage!.r.feet[0][1]-y0)*k;if(k>.985&&!hit){hit=true;audio.play('drop');h.p.kick(-3.4);smoke(h.x,h.y,5,1.3);}},fall);if(id!==run)return;h.y=stage!.r.feet[0][1];
  $('card').hidden=false;$('line').textContent=store.listen?'Listen!':o.text;note(store.teams?`${NAMES[team]}, your turn!`:'');
  if(store.teams){await say(`${NAMES[team]}, your turn!`);if(id!==run)return;}
  busy=false;note(help());await speak();
}
/** Gerekecek boyalar kare kare hazırlanır. */
function warm(t:Task){const s=stage!,small=s.r.u*view.s*s.dpr*1.1<128*s.paints.k,seen=new Set<string>();for(const x of [...t.start.parts,...t.trays,...t.done.parts]){const n=x.kind==='tail'?(x.size==='short'?'tail_short':'tail_long'):x.kind==='hair'?'hair_'+t.start.tuft:x.kind==='body'?'body_'+t.start.shape:x.kind==='mouth'?'':x.kind;if(!n||seen.has(n+x.colour))continue;seen.add(n+x.colour);if(n==='eye')for(const e of ['eye','iris','lid'])s.paints.want(e,x.colour,small);else s.paints.want(n,x.colour,small);}}
function help(){if(store.teams)return `${NAMES[team]}! ${orders.length<3?'Tap the parts. Pull the lever!':'Build it!'}`;if(task!.order.none&&orders.length<4)return 'Tap a part on the monster to take it off.';return orders.length<3?'Tap the parts. Then pull the lever!':store.listen?'Listen and build the monster.':'Build this monster!';}
async function speak(){if(screen==='end'){if(said){const a=party.find(x=>x.made===said);if(a)await tell(a);}return;}if(!task||screen!=='play')return;$('who').classList.add('on');await say(task.order.text);$('who').classList.remove('on');}
/* ---- makine ---- */
async function pull(){
  if(!canPlay())return;const id=run,t=task!,now=m!,key=keyOf(now);sel=null;
  if(key===keyOf(t.start)||key===lastKey){busy=true;audio.play('boing',.6);hero!.p.kick(1.2,1);await tween(140,k=>{machine.lever=Math.max(machine.lever,k*.35);});void springBack();if(id!==run)return;busy=false;note(key===lastKey?'Change something first!':'Tap some parts first!','bad');return void speak();}
  busy=true;audio.stop();$('who').classList.remove('on');const a=machine.lever;audio.play('lever');await tween(230*(1-a)+60,k=>{machine.lever=a+(1-a)*k;});if(id!==run)return;
  const v=judge(t,now);await cook(id);if(id!==run)return;if(v.ok)await won(id);else await missed(id,v.wrong);
}
/** Cam çan iner, bobinler çakar, içi buharla dolar. */
async function cook(id:number){
  const h=hero!,e=h.p.extent(),r=stage!.r,u=r.u;machine.domeK=clamp(Math.max(e.half*monsterK/2.15,e.top*monsterK/4.75),.92,1.2);const q=Math.min(1,2.15*machine.domeK/(e.half*monsterK),4.75*machine.domeK/(e.top*monsterK));
  void tween(300,k=>{machine.squeeze=1+(q-1)*k;});audio.play('whoosh',1,.7);await tween(420,k=>{machine.dome=k;},fall);if(id!==run)return;h.p.kick(-2);audio.play('zap');audio.play('drop',.5,1.4);
  await tween(1250,k=>{machine.power=Math.sin(Math.min(1,k*1.15)*Math.PI);if(Math.random()<.5)smoke(h.x,h.y-u*rnd(.2,2.6),1,1.1*machine.domeK,false,.6);if(Math.random()<.22)h.p.kick(rnd(-1.6,1.6),rnd(-1.4,1.4));if(Math.random()<.4)burst(h.x+rnd(-1.6,1.6)*u,h.y-rnd(.5,3.6)*u,2,'spark',.7);},k=>k);if(id!==run)return;machine.power=0;
  audio.play('steam');smoke(h.x,h.y-u*.7,16,1.7);
}
const lift=()=>{const a=machine.dome,s0=machine.squeeze;void springBack();return tween(480,k=>{machine.dome=a*(1-k);machine.squeeze=s0+(1-s0)*k;});};
let feel:Mood[]=[];
/** Uyanıştaki yüz: her tur beş duygu da görülür, neşeliler daha sık. */
function moodNext():Mood{if(!feel.length){feel=['happy','funny','sleepy','angry','happy','sad','funny'].filter(x=>course.moods.some(q=>q.mood===x)) as Mood[];for(let i=feel.length-1;i>1;i--){const j=1+Math.floor(Math.random()*i);[feel[i],feel[j]]=[feel[j],feel[i]];}}return feel.shift()??'happy';}
async function won(id:number){
  const t=task!,h=hero!,mood=moodNext(),n=score.length,item:Made={order:t.order,monster:m!,mood,gold:tries===0,team};hint=false;await lift();if(id!==run)return;
  score.push({team,gold:tries===0});made.push(item);const r=stage!.r;audio.play('right');burst(h.x,h.y-r.u*2,24,'star',1.3);pose='happy';jump=1;$('line').replaceChildren(marked(t.order.text));note(n%3===1?'Perfect!':"It's alive!",'good');
  void tween(420,k=>{h.p.awake=.35+.65*k;});void tween(560,k=>{h.p.hop=Math.sin(k*Math.PI)*.8;}).then(()=>{h.p.hop=0;h.p.kick(-2.6);audio.play('drop',.5,1.3);});if(n===0||n%3===2){await say("It's alive!");if(id!==run)return;}else{await sleep(480);if(id!==run)return;}
  h.p.mood=mood;h.p.wave=1;pose='idle';note("Hello! I'm a monster!",'good');await say("Hello! I'm a monster!",'monster');if(id!==run)return;h.p.wave=0;h.p.move=n%4;void tween(300,k=>{h.p.dance=k;});
  const feelText=course.moods.find(x=>x.mood===mood)?.text;if(feelText){note(feelText,'good');pose='idle';await say(feelText);if(id!==run)return;}if(n%4===2||n===total-1){pose='happy';jump=.8;note('What a lovely monster!','good');await say('What a lovely monster!');if(id!==run)return;}else await sleep(520);
  if(id!==run)return;await leave(id,item);if(id===run)void ask(id);
}
/** Canavar üstteki sıraya zıplar. */
async function leave(id:number,item:Made){
  const h=hero!,box=(store.teams?document.querySelectorAll('#teams .team')[Math.max(0,item.team)]:$('prizes').children[made.indexOf(item)])?.getBoundingClientRect(),to=box?toP(box.left+box.width/2,box.top+box.height/2):{x:h.x,y:-200},x0=h.x,y0=h.y;audio.play('whoosh',1,.8);trays.forEach((q,i)=>{const y=q.y;void tween(300+i*50,k=>{q.y=y+k*H;});});h.p.dance=0;
  await tween(620,k=>{h.x=x0+(to.x-x0)*k;h.y=y0+(to.y-y0)*k-Math.sin(k*Math.PI)*60;machine.squeeze=1-k*.9;},k=>k*k*(3-2*k));if(id!==run)return;hero=null;machine.squeeze=1;audio.play('pop',1,1.3);track();
}
/** Yanlış: makine öksürür, yanlış parçalar titrer, cümle yeniden okunur. */
async function missed(id:number,wrong:number[]){
  const h=hero!,r=stage!.r;tries++;lastKey=keyOf(m!);pose='oops';jump=.4;audio.play('cough');smoke(h.x,h.y-r.u*1.3,12,1.6,true,1.1);void tween(700,k=>{h.p.kick(Math.sin(k*28)*.7,Math.sin(k*20)*.5);},k=>k);await lift();if(id!==run)return;h.p.shake(wrong);audio.play('boing',.7);
  note(store.teams||tries>1?'Not this one!':"That isn't my monster!",'bad');if(tries===1){await say("That isn't my monster!");if(id!==run)return;}await sleep(420);if(id!==run)return;pose='idle';
  if(store.teams&&tries>=2)return void lost(id);
  if(store.teams){team=1-team;track();note(`${NAMES[team]}, your turn!`);await say(`${NAMES[team]}, your turn!`);if(id!==run)return;}
  else if(tries>=2){hint=true;$('line').textContent=task!.order.text;note('Look at the light!');}else note('Listen and try again!');
  h.p.shake(wrong);busy=false;await speak();
}
/** İki takım da bilemedi: makine canavarı kendi düzeltir, puan verilmez. */
async function lost(id:number){
  const t=task!,h=hero!;$('line').replaceChildren(marked(t.order.text));note('Look! This is my monster.');
  for(let guard=0;guard<14;guard++){const v=judge(t,m!);if(v.ok)break;busy=false;if(v.wrong.length)takeOff(v.wrong[v.wrong.length-1]);else{const q=trays.find(q=>suits(q.part,v.need[0].want));if(q)put(q,{x:q.x+q.w/2,y:q.y+q.h/2,u:q.u});}busy=true;await sleep(430);if(id!==run)return;}
  await say(t.order.text);if(id!==run)return;const item:Made={order:t.order,monster:m!,mood:'happy',gold:false,team:-1};score.push({team:-1,gold:false});made.push(item);h.p.awake=1;h.p.mood='happy';h.p.wave=1;note("Hello! I'm a monster!",'good');await say("Hello! I'm a monster!",'monster');if(id!==run)return;h.p.wave=0;await sleep(300);if(id!==run)return;await leave(id,item);if(id===run)void ask(id);
}
/* ---- şenlik ---- */
async function finish(id:number){
  busy=true;task=undefined;hero=null;$('card').hidden=true;await stage!.fetchRoom(partyRoom()).catch(()=>{});if(id!==run)return;trays=[];stage!.paints.next();stage!.paints.next();
  const p=[points(score,0),points(score,1)],title=store.teams?(p[0]===p[1]?"It's a draw!":`${NAMES[p[0]>p[1]?0:1]} wins!`):'Monster party!',h=$('etitle');h.textContent=title;h.className=store.teams&&p[0]!==p[1]?['red','blue'][p[0]>p[1]?0:1]:'';
  if(store.teams)$('keys').replaceChildren(...p.map((n,i)=>{const d=document.createElement('div'),b=document.createElement('b'),c=document.createElement('i');d.className='team '+['red','blue'][i];b.textContent=['Red','Blue'][i];c.textContent=String(n);d.append(b,c);return d;}));
  else $('keys').replaceChildren(...score.map(k=>{const l=document.createElement('i');l.className='medal '+(k.gold?'gold':'silver');l.setAttribute('aria-label',k.gold?'gold':'silver');return l;}));
  party=made.map((a,i)=>{const q=new Puppet(a.monster,stage!.outline as never);q.settle();q.mood=a.mood==='sad'||a.mood==='angry'?'happy':a.mood;q.awake=1;q.dance=1;q.move=i%4;q.tempo=2.2;return{p:q,x:0,y:0,k:1,made:a};});
  if(stage!.room!==partyRoom()&&stage!.has(partyRoom()))stage!.enter(partyRoom());show('end');$('end').style.visibility='hidden';layout();pose='happy';jump=1;rain=4;audio.play('win');audio.cheer();
  const tops=party.map(a=>a.y);party.forEach((a,i)=>{const y=tops[i];a.y=y-H/view.s;void sleep(70*i).then(()=>tween(620,k=>{a.y=(a.y=y)-(1-k)*H/view.s;},fall)).then(()=>{if(id===run)placeParty();});});
  const cheer=setInterval(()=>{if(id!==run||screen!=='end')clearInterval(cheer);else{jump=1;pose=pose==='oops'?'idle':pose;}},900);
  await sleep(900);if(id!==run)return;if(store.teams)await say(title);if(id!==run)return;await say(store.teams?'Well done!':'Fantastic!');if(id!==run)return;$('end').style.visibility='';layout();busy=false;
}
function placeParty(){
  if(screen!=='end'||!stage||!party.length||!stage.room.startsWith('party'))return;const r=stage.r,rows=rowsOf(party.length,portrait),ys=portrait?[r.step2![0][1],r.step1![0][1],r.feet[0][1]+4,738]:[r.step2![0][1],r.step1![0][1],r.feet[0][1]],base=portrait?.6:.8;let i=0;
  const slots:{x:number;y:number;k:number}[]=[];rows.forEach((n,row)=>{const wide=portrait?[312,250,318,250][row]:[560,500,470][row],mid=portrait?230:[450,450,500][row];for(let q=0;q<n;q++,i++){slots.push({x:mid+(n>1?(q/(n-1)-.5)*wide*(n===2&&!portrait?.62:1):0),y:ys[row],k:base*(1+row*.05)});}});
  party.forEach((a,j)=>{const q=slots[j],e=a.p.extent();a.x=q.x;a.y=q.y;a.k=q.k*Math.min(1,3.9/e.top);});host=portrait?{x:52,y:748,k:.95}:{x:150,y:592,k:1.14};
}
function partyAt(x:number,y:number){let best:(typeof party)[number]|undefined,d=1;for(const a of party){const u=a.k*stage!.r.u*view.s,p=toScreen(a.x,a.y),q=Math.hypot((x-p.x)/(u*1.35),(y-p.y+u*1.35)/(u*1.75));if(q<d){d=q;best=a;}}return best;}
/** Şenlikte dokunulan canavarın cümlesi */
async function tell(a:(typeof party)[number]){said=a.made;tickle(a);const u=stage!.r.u*a.k;burst(a.x,a.y-u*2.6,8,'star',.7);$('card').hidden=false;$('line').replaceChildren(marked(a.made.order.text));note(course.moods.find(q=>q.mood===a.made.mood)?.text??'');$('who').classList.add('on');await say(a.made.order.text);$('who').classList.remove('on');}
/* ---- giriş: kendi kendine dans eden canavarlar ---- */
let shows=0;
function demo(){
  if(screen!=='title'||!stage)return;const lv=([2,1,3] as const)[shows%3],o=course[lv][Math.floor(Math.random()*course[lv].length)];if(!o)return;const t=taskOf(o),p=new Puppet(t.done,stage.outline as never),r=stage.r;stage.paints.next();p.settle();p.awake=1;p.mood=(['happy','funny'] as const)[shows%2];p.dance=.85;p.move=shows++%4;p.tempo=1.7;hero={p,x:r.feet[0][0],y:r.feet[0][1],k:1};monsterK=fitK(p);p.kick(-3);
  trays=t.trays.map(part=>({part,x:0,y:0,w:1,h:1,u:1,hop:0,shake:0,glow:0}));layout();hero.x=stage.r.feet[0][0];hero.y=stage.r.feet[0][1];smoke(hero.x,hero.y-r.u,7,1.5);
}
setInterval(()=>{if(screen==='title'&&!document.hidden&&!test)demo();},6500);
function home(){run++;tweens.clear();audio.stop();Object.assign(hold,{mode:'none',id:-1,item:null});Object.assign(machine,{lever:0,dome:0,power:0,squeeze:1});loose=[];party=[];trays=[];hero=null;hint=false;rain=0;task=undefined;m=undefined;busy=false;touched=0;sel=null;pose='idle';stage!.bits=[];$('end').style.visibility='';show('title');demo();}
/* ---- menü ---- */
const radios=(at:string,list:[string,string,boolean][],set:(i:number)=>void)=>$(at).replaceChildren(...list.map(([id,text,on],i)=>{const b=document.createElement('button');b.id=id;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(on));b.textContent=text;b.onclick=()=>{set(i);keep();audio.unlock();audio.play('tap');menu();$(id).focus();};return b;}));
function menu(){
  radios('levels',LEVELS.map(l=>['level-'+l.level,l.name,l.level===store.level]),i=>{store.level=LEVELS[i].level;});LEVELS.forEach((l,i)=>{const e=document.createElement('small');e.textContent=l.note;$('levels').children[i].append(e);});
  radios('players',[['one','1 player',!store.teams],['two','2 teams',store.teams]],i=>{store.teams=i===1;});$('quality').textContent=`Graphics: ${store.quality}`;$('mode').setAttribute('aria-pressed',String(store.listen));
}
async function quality(low:boolean){if(!stage||stage.low===low)return;await stage.load(low,stage.room).catch(()=>{});layout();}
$('quality').onclick=()=>{store.quality=store.quality==='auto'?'high':store.quality==='high'?'low':'auto';if(store.quality==='auto')store.found='high';slow=frames=0;keep();audio.unlock();audio.play('tap');void quality(store.quality==='low');menu();};
$('play').onclick=()=>void begin();$('home').onclick=home;$('exit').onclick=home;$('again').onclick=()=>void begin();$('who').onclick=()=>{audio.unlock();void speak();};$<HTMLAnchorElement>('site').href=homeUrl(location.search);
$('mode').onclick=()=>{store.listen=!store.listen;keep();menu();audio.unlock();audio.play('tap');};
$('sound').onclick=()=>{store.sound=(store.sound===2?1:store.sound===1?0:2);keep();$('sound').dataset.level=String(store.sound);audio.unlock();audio.set(store.sound);audio.play('tap');};
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));document.addEventListener('contextmenu',e=>e.preventDefault());
/* ---- açılış ---- */
async function boot(){
  $('sound').dataset.level=String(store.sound);audio.set(store.sound);audio.onspeak=on=>{talking=on;};menu();const bad=(s:string)=>{$('loadnote').textContent=s;};
  if(!stage)return bad('This browser cannot show the game.');
  try{const [pool]=await Promise.all([loadLines(),stage.load(store.quality==='low'||store.quality==='auto'&&store.found==='low',labRoom(),k=>{$('bar').style.width=4+k*96+'%';}),document.fonts?.load('20px Titan').catch(()=>[])]);course=courseOf(askLines(pool,{pattern:[...Object.values(PATTERNS).flat(),MOOD_PATTERN]}));}
  catch(e){console.warn(e);return bad('The game could not load. Please try again.');}
  if(LEVELS.some(l=>course[l.level].length<10))return bad('The sentences for this game are not ready yet.');
  $<HTMLImageElement>('logo').src=files.logo;$<HTMLImageElement>('face').src=files.face;show('title');demo();$<HTMLImageElement>('logo').onload=layout;requestAnimationFrame(frame);const l=$('loading');l.style.opacity='0';setTimeout(()=>{l.hidden=true;},test?0:500);
}
if(test)(window as unknown as {monster:unknown}).monster={
  get state(){return{screen,busy,at:orders.length-1,order:task?.order,want:task?.order.want,none:task?.order.none,trays:trays.map(q=>({...q.part})),parts:m?.parts.map(p=>({...p})),body:m?.body,verdict:task&&m?judge(task,m):null,tries,team,hint,score,total,sel,low:stage?.low,room:stage?.room,party:party.length,missing:audio.missing,mood:hero?.p.mood,small:stage?.paints?.size};},
  /** Ekrandaki noktalar: tepsi, takılı parça, kol, canavarın ortası, şenlikteki canavar */
  tray(i:number){const q=trays[i];return{x:q.x+q.w/2,y:q.y+q.h/2,w:q.w,h:q.h};},spot:spotOf,lever(){const k=stage!.knob(machine.lever);return toScreen(k.x,k.y);},
  middle(){const a=toScreen(hero!.x,hero!.y);return{x:a.x,y:a.y-hero!.k*stage!.r.u*view.s*1.2};},guest(i:number){const a=party[i],p=toScreen(a.x,a.y);return{x:p.x,y:p.y-a.k*stage!.r.u*view.s*1.2};},
  /** Sıradaki cümleyi seçer (denemeler için) */
  order(id:string){const o=[...course[1],...course[2],...course[3]].find(x=>x.id===id||x.text===id);if(!o)return false;forced=o;return true;}
};
void boot();
