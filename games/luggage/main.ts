import {LEVELS,PATTERNS,compose,courseOf,fits,greeting,isBag,keyWords,loopOf,nextTask,nope,parts,points,roundLength,shuffle,speedOf,thanks,wrap,wrongWords,type Bag,type Course,type Level,type Score,type Task} from './rules';
import {homeUrl,storeKey} from '../../engine/world';
import {askLines,loadLines} from '../../engine/world-bank';
import {Stage,scaleOf,type Bit,type Meta} from './stage';
import {AirportAudio} from './audio';
import meta from './img/air.json';
const imgs=import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const files=Object.fromEntries(Object.entries(imgs).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=new AirportAudio(),query=new URLSearchParams(location.search),test=query.has('test'),QUICK=.15;
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,test?ms*QUICK:ms));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---- ayarlar (yalnız bu cihazda; öğrenci bilgisi yok) ---- */
const KEY=storeKey('lost-luggage'),store={level:1 as Level,listen:false,sound:2 as 0|1|2,teams:false,quality:'auto' as 'auto'|'high'|'low',found:'high' as 'high'|'low'};
try{Object.assign(store,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'end';
type Pose='ask'|'talk'|'oops'|'happy'|'hug';
interface Ride{id:number;bag:Bag;pose:'a'|'b'|'l';/** Perdeden uzaklık */u:number;/** Önceki yolcunun kalan eşyası: çıkınca dönmez */old:boolean;/** Banttan alındı */away:boolean;good:boolean}
interface Walker{who:string;x:number;y:number;a:number;pose:Pose;jump:number;step:number;bag?:Bag}
interface Held{ride:Ride;x:number;y:number;k:number;rot:number;pose:string;mode:'drag'|'fly'}
const NAMES=['Red team','Blue team'],TEAM=['red','blue'],WHO=Object.keys(meta.heads);
let screen:Screen='title',run=0,busy=true,course:Course={1:[],2:[],3:[]},tasks:Task[]=[],now:Task|undefined,score:Score[]=[],tries=0,streak=0,team=0,total=8,hint=false,order:string[]=[];
let rides:Ride[]=[],next=0,loop=40,roll=0,rush=0,flow=1,slow=1,held:Held|null=null,focus=-1,cart:{bag:Bag;pose:string;k:number}|null=null,cartHop=0,open=0,reveal=false;
let man:Walker|null=null,leaving:Walker|null=null,crowd:Walker[]=[],talking=false,mouth=0,facing:string|null|undefined,flight=0,fly=0,white=0,rain=0,jet:{t:number;name:string}|null=null,nextJet=2;
const stage=(()=>{try{return new Stage($<HTMLCanvasElement>('stage'),files,meta as unknown as Meta);}catch{return null;}})();
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,line=(k:number)=>k,back=(k:number)=>1+2.4*Math.pow(k-1,3)+1.4*Math.pow(k-1,2);
function tween(ms:number,f:(k:number)=>void,ease=smooth){return new Promise<void>(ok=>{let a=0;const T=calm?1:(test?ms*QUICK:ms),g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
/* ---- yerleşim ---- */
let W=0,H=0,cardEnd=0,moved=0;
const place=()=>stage!.p,bz=meta.hall.beltz;
function layout(){
  if(!stage)return;W=innerWidth;H=innerHeight;const tall=W/H<1.02;if(tall!==stage.tall){stage.tall=tall;for(const w of [man,leaving])if(w){[w.x,w.y]=place().who;w.a=1;}dress();if(!stage.ready)void stage.load(stage.low,tall).then(layout).catch(()=>{});}
  let dpr=Math.min(devicePixelRatio||1,stage.low?1.25:2.5);dpr=Math.min(dpr,Math.sqrt((stage.low?1.1e6:3.7e6)/(W*H)));if(stage.c.width!==Math.round(W*dpr)||stage.c.height!==Math.round(H*dpr)||stage.dpr!==dpr)stage.size(W,H,dpr);
  const root=document.documentElement.style,card=$('card'),p=place(),big=Math.min(W/1366,H/768),round=Math.round(Math.max(H<520?40:46,Math.min(120,46*big)));root.setProperty('--round',round+'px');
  const grown=tall||H<521||W<900?1:Math.max(1,Math.min(3,big*1.13));for(const i of ['menu','end'])$(i).style.setProperty('zoom',String(grown));
  const span=(p.top*stage.CE+(p.Y-p.bottom)*stage.SE),foot=p.bottom*stage.SE;let s:number,low:number;
  if(tall){
    const ln=Math.max(18,Math.min(34,W*.053)),face=Math.max(52,Math.min(92,W*.15)),cardH=Math.max(face+18,ln*3.4+16),top=round+20;root.setProperty('--line',ln+'px');root.setProperty('--face',face+'px');
    Object.assign(card.style,{left:'12px',right:'12px',width:'auto',top:top+'px',minHeight:cardH+'px'});cardEnd=top+cardH;
    s=Math.max(W/(p.x1-p.x0),H/span,Math.min(W/10.8,H/19.2));low=-.75;
    if(screen==='title')low=-($('menu').getBoundingClientRect().height+26)/s-.5;
  }else{
    const ln=Math.max(16,Math.min(84,W*.0205,H*.046));root.setProperty('--line',ln+'px');root.setProperty('--face',ln*2.7+'px');s=Math.max(W/(p.x1-p.x0),H/span);
    const bar=$(store.teams?'teams':'prizes').getBoundingClientRect(),from=Math.max(bar.right||0,round*2+120)+22,to=W-round-36,cw=Math.min(to-from,ln*27),x=Math.max(from,Math.min(to-cw,W/2+p.who[0]*s-cw*.45)),cardH=Math.max(46,ln*3.1),top=H<520?8:13;
    Object.assign(card.style,{left:x+'px',right:'auto',width:cw+'px',top:top+'px',minHeight:cardH+'px'});cardEnd=top+cardH;low=H<520?-.45:-.7;
    if(screen==='title')low=W>=900&&H>520||H<=520?-(H<=520?0:$('menu').getBoundingClientRect().height+18)/s-.25:-($('menu').getBoundingClientRect().height+26)/s-.5;
  }
  low=Math.max(foot,Math.min(foot+span-H/s,low));stage.v={s,ox:W/2,oy:H+low*s};
  const x=stage.at(p.who[0],0).x,b=card.getBoundingClientRect();if(b.width)card.style.setProperty('--tail',Math.max(40,Math.min(b.width-40,x-b.left))+'px');
  $('card').classList.toggle('air',!tall&&H<520);loop=loopOf(stage.length,Math.max(7,rides.filter(r=>!r.old).length));moved=performance.now();
}
/* ---- bant ---- */
const seen=(r:Ride)=>!r.away&&r.u>.35&&r.u<stage!.length-.35;
/** Eşyanın bant üstündeki ayak noktası (salon birimi); perdeden çıkarken takla atar gibi zıplar. */
function spot(r:Ride){
  const q=stage!.path(r.u),d=r.u-.6,out=!calm&&d>0&&d<3.4?1:0,hop=out?Math.abs(Math.sin(d*Math.PI/1.15))*.5*Math.pow(1-d/3.4,1.5):0,rot=out?Math.sin(d*Math.PI/1.15+.6)*.24*(1-d/3.4)*(r.id%2?1:-1):0;return{x:q.x,y:q.y+(r.u<0||r.u>stage!.length?0:0),z:bz+hop,rot};
}
const onScreen=(r:Ride)=>{const q=spot(r);return stage!.at(q.x,q.y,q.z);};
/** Yeni yolcunun eşyaları gelir, eskiler bandın sonundaki perdeden çıkar. */
function load(list:readonly Bag[]){
  const L=stage!.length,n=list.length;for(const r of rides)r.old=true;const first=Math.min(0,...rides.map(r=>r.u))-3.2,sp=(loop=loopOf(L,n))/n;
  // Doğru eşya sıranın ortalarında gelir: hemen perdeye girmez, en son da çıkmaz.
  const rest=shuffle(list.slice(1),Math.random),at=2+Math.floor(Math.random()*(n-4));rest.splice(at,0,list[0]);
  rest.forEach((bag,i)=>rides.push({id:++next,bag,pose:(['a','b','l'] as const)[Math.floor(Math.random()*3)],u:first-i*sp,old:false,away:false,good:bag===list[0]}));rush=L*.93-first;
}
function belt(dt:number){
  const L=stage!.length,base=(calm?.85:1.3)*speedOf(streak,tries)*slow;let v=base;if(rush>0){v=Math.max(base,Math.min(26,rush*1.9)*(test?4:1));rush=Math.max(0,rush-v*dt);}
  flow+=(v-flow)*(1-Math.pow(.0004,dt));const d=(rush>0?v:flow)*dt;roll+=d;for(const r of rides){r.u+=d;if(!r.old&&r.u>L/2&&r.u>L+(loop-L)/2)r.u=wrap(r.u,L,loop);}rides=rides.filter(r=>!r.old||r.u<L+2.4&&!r.away);
  audio.belt(screen==='end'?0:Math.min(2.2,Math.max(.6,v/1.3)));
}
/* ---- parçacıklar ---- */
const rnd=(a:number,b:number)=>a+Math.random()*(b-a),PAPER=['#F06A7A','#FFD35A','#5BA8E8','#7CC96B','#FFFFFF'];
function puff(x:number,y:number,n:number,kind:Bit['kind'],k=1){if(calm||!stage)return;const m=Math.min(1.8,stage.v.s/45);for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(60,200)*k*m,dust=kind==='puff';stage.bits.push({kind,x:x+Math.cos(a)*10,y:y+(dust?0:Math.sin(a)*10),vx:Math.cos(a)*v,vy:dust?-Math.abs(Math.sin(a))*v*.35:Math.sin(a)*v-190*k*m,g:dust?0:560*k*m,r:(dust?rnd(10,20):rnd(6,13))*k*m,grow:dust?30*m:0,rot:a,vr:rnd(-6,6),life:rnd(.5,1.25),age:0,color:dust?'rgba(255,250,238,.7)':kind==='star'?PAPER[i%2]:PAPER[i%5]});}}
/** Çanta açılınca zararsız sürprizler fırlar. */
const TOYS=[['duck','duck','duck'],['balloon_red','balloon_blue','balloon_yellow'],['ball','duck','ball'],['teddy','balloon_yellow','teddy'],['duck','ball','balloon_blue']];
function burst(x:number,y:number,set:string[],n:number){
  if(!stage)return;const s=stage.v.s;audio.play('pop');if(calm){return;}for(let i=0;i<n;i++){const name=set[i%set.length],up=name.startsWith('balloon'),v=rnd(-1,1);stage.bits.push({kind:'prop',name,x:x+v*s*.3,y,vx:(up?v*1.5:v*4.4)*s,vy:(up?-rnd(2.4,4):-rnd(7,11))*s,g:(up?-1:17)*s,r:s*(up?.95:.85),grow:0,rot:up?0:rnd(-.5,.5),vr:up?rnd(-.12,.12):rnd(-4,4),life:up?2.6:1.7,age:-i*.05,color:''});}
}
function weather(dt:number){
  if(calm||!stage)return;if(rain>0){rain-=dt;if(Math.random()<dt*40)stage.bits.push({kind:'paper',x:rnd(0,W),y:-10,vx:rnd(-30,30),vy:rnd(70,150),g:60,r:rnd(5,9)*Math.max(1,H/900),grow:0,rot:rnd(0,6),vr:rnd(-4,4),life:5,age:0,color:PAPER[Math.floor(rnd(0,5))]});}
  if(screen==='end')return;if(jet){jet.t+=dt/(jet.name==='x'?1:5.2);if(jet.t>=1)jet=null;}else if((nextJet-=dt)<0){nextJet=rnd(9,16);jet={t:0,name:'jet_'+['red','blue','green'][Math.floor(rnd(0,3))]};if(screen==='play')audio.play('jet',.4);}
}
/* ---- döngü ---- */
let before=0,lag=0,frames=0,sky=0;
function frame(ms:number){
  requestAnimationFrame(frame);if(!stage)return;const wide=Math.min(.34,(ms-before)/1000||.016),dt=Math.min(.05,wide),t=ms/1000;before=ms;if(document.hidden)return;
  for(const f of [...tweens])f(wide);stage.step(dt);weather(dt);mouth+=((talking?1:0)-mouth)*(1-Math.pow(.0001,dt));if(!stage.ready)return;stage.begin();
  if(screen==='end')skyScene(t,dt);else hallScene(t,dt);
  stage.drawBits();if(white>.01){const g=stage.ctx;g.fillStyle=`rgba(255,255,255,${white})`;g.fillRect(0,0,W,H);}
  // Oto kalite: ilk saniyelerden sonra sürekli yavaşsa küçük görsellere geçilir.
  if(!stage.low&&!test&&ms-moved>1500){frames++;if(frames>90){lag=Math.max(0,lag+(dt>.042?1:-1.2));if(lag>70&&store.quality==='auto'){store.found='low';keep();void quality(true);}}}
}
function drawWalker(w:Walker,t:number){
  const s=stage!,walk=w.step>0?Math.abs(Math.sin(w.step*7)):0,q=s.at(w.x,w.y,walk*.16+w.jump*Math.abs(Math.sin(t*9))*.75),talk=w===man&&talking&&!w.bag&&w.pose==='ask',pose=w.bag?'hug':talk?'talk':w.pose,k=s.v.s,rot=w.step>0?Math.sin(w.step*7)*.055:talk?Math.sin(t*7)*.018:0,sy=1+Math.sin(t*2.4+w.who.length)*.008+(talk?Math.sin(t*15)*.012:0),a=w.a;
  s.put(`${w.who}_${pose}`,{x:q.x,y:q.y,k,rot,sy,a});
  if(w.bag){const b=scaleOf(w.bag)*.86,h=s.box(w.bag,'a');s.bag(w.bag,'a',{x:q.x-(h.x+h.w/2)*k*.86,y:q.y-k*(.62+(isBag(w.bag.thing)?0:.1)),k:k*b,rot,a});s.put(w.who+'_arms',{x:q.x,y:q.y,k,rot,sy,a});}
}
function hallScene(t:number,dt:number){
  const s=stage!,p=place(),L=s.length,k=s.v.s;belt(dt);
  s.room(jet?()=>{const f=jet!.t,q=s.at(-17+34*f,p.Y,2.2+8.4*Math.pow(f,1.7));s.put(jet!.name,{x:q.x,y:q.y,k:k*.62,rot:-.10-.16*f});}:undefined);s.slats(roll);
  const vis=rides.filter(r=>!r.away&&r.u>-2.2&&r.u<L+2.2),pulse=.5+.5*Math.sin(t*5);
  const draw=(r:Ride)=>{const q=spot(r),a=s.at(q.x,q.y,q.z),b=k*scaleOf(r.bag);if(r.good&&hint&&(!busy||reveal)&&seen(r)){const h=s.box(r.bag,r.pose);s.glowAt(a.x+(h.x+h.w/2)*k,a.y+(h.y+h.h/2)*k,Math.max(h.w,h.h)*k*(.95+.12*pulse),.95);}
    if(r.id===focus&&!busy)s.ring(q.x,q.y,bz,scaleOf(r.bag)*1.22,'#ffd24a',Math.max(3,k*.1));s.bag(r.bag,r.pose,{x:a.x,y:a.y,k:b,rot:q.rot});
    if(r.good&&hint&&(!busy||reveal)&&seen(r)){const h=s.box(r.bag,r.pose),g=s.ctx,y=a.y+h.y*k-k*(.25+.3*pulse),z=Math.max(9,k*.34),x=a.x+(h.x+h.w/2)*k;g.beginPath();g.moveTo(x-z,y-z*1.3);g.lineTo(x+z,y-z*1.3);g.lineTo(x,y);g.closePath();g.lineJoin='round';g.lineWidth=z*.55;g.strokeStyle='#1b2f52';g.stroke();g.fillStyle='#ffd24a';g.fill();}};
  // Perdenin ardındakiler, perde, sonra ayak noktasına göre arkadan öne
  const mouthOf=(u0:(u:number)=>number)=>(x:number)=>{let m=0;for(const r of vis){const d=u0(r.u);if(Math.abs(d)<1.25){const c=1-Math.abs(d)/1.25,w=1.15*scaleOf(r.bag);m=Math.max(m,c*Math.max(0,1-Math.pow(Math.abs(x)/w,4)));}}return Math.min(1,m*1.35);};
  const inside=(r:Ride)=>r.u<.25||r.u>L-.25;for(const side of [-1,1]){const x=side*p.A,a=s.at(x-1.5,p.Y,3.72),b=s.at(x+1.5,p.Y,0);s.within(a.x,a.y,b.x-a.x,b.y-a.y+k*.3,()=>{for(const r of vis)if(inside(r)&&(r.u<L/2)===(side<0))draw(r);});s.curtain(side,mouthOf(side<0?u=>u-.25:u=>u-L+.25));}
  const l:[number,()=>void][]=vis.filter(r=>!inside(r)).map(r=>[spot(r).y,()=>draw(r)]);
  for(const w of [leaving,man,...crowd])if(w)l.push([w.y,()=>drawWalker(w,t)]);
  if(screen==='play'){const [cx,cy]=p.cart,a=s.at(cx,cy,cartHop);l.push([cy,()=>{if(held?.mode==='drag'||held?.mode==='fly'&&busy)s.glowAt(a.x,a.y-k*.6,k*2.2,held.mode==='drag'?.5+.3*pulse:.35);s.put('trolley',{x:a.x,y:a.y,k:k*1.02});if(cart){const h=s.box(cart.bag,cart.pose==='o'?'a':cart.pose);s.bag(cart.bag,cart.pose,{x:a.x-(cart.pose==='o'?0:(h.x+h.w/2)*k*.5),y:a.y-.5*s.CE*k,k:k*scaleOf(cart.bag)*cart.k,sy:1+.22*open,sx:1-.1*open});}}]);}
  l.sort((a,b)=>b[0]-a[0]);for(const [,f] of l)f();
  if(held)s.bag(held.ride.bag,held.pose,{x:held.x,y:held.y,k:held.k*scaleOf(held.ride.bag),rot:held.rot});
}
/** Yolculuğun sonu: uçak kalkar, yardım edilen herkes pencereden el sallar. */
function skyScene(t:number,dt:number){
  const s=stage!,tall=W<H,k=tall?W/11.6:Math.min(W/19.5,H/11.5),up=1-flight,drift=calm?0:Math.sin(fly*.42)*(tall?W*.13:W*.03);if(!calm){fly+=dt;sky+=dt*W*.0007*(1+up*3);}
  const room=$('end').hidden?H*.5:tall?H*.36:H*.4,x=W/2+drift-up*W*1.5+(tall?0:k*.4),y=room+Math.sin(fly*1.3)*k*.16+up*H*.75,people=tasks.map((_,i)=>order[i]).map((who,i)=>{const a=Math.sin(t*2.2+i*1.9);return{who,pose:a>-.35||calm?'happy':'talk',jump:calm?0:Math.max(0,Math.sin(t*5+i*1.3))};});
  s.finale({t:calm?0:t,x,y,k,tilt:-.2*up+(calm?0:Math.sin(fly*.8)*.016),far:sky,people,w:W,h:H});
}
/* ---- dokunma, sürükleme, tuşlar ---- */
const canTake=()=>screen==='play'&&!busy&&!!now&&!held;
/** Ekrandaki noktaya en yakın eşya; küçük bavul için de parmak kadar yer vardır. */
function hit(x:number,y:number):Ride|null{
  let best:Ride|null=null,d=1;const k=stage!.v.s;for(const r of rides){if(r.old||!seen(r))continue;const a=onScreen(r),h=stage!.box(r.bag,r.pose),cx=a.x+(h.x+h.w*.46)*k,cy=a.y+(h.y+h.h/2)*k,q=Math.max(Math.abs(x-cx)/Math.max(30,h.w*k*.5),Math.abs(y-cy)/Math.max(30,h.h*k*.52));if(q<d){d=q;best=r;}}return best;
}
const mid=(r:Ride,k:number)=>{const h=stage!.box(r.bag,r.pose);return{x:(h.x+h.w*.46)*k,y:(h.y+h.h/2)*k};};
function lift(r:Ride){const a=onScreen(r);r.away=true;held={ride:r,x:a.x,y:a.y,k:stage!.v.s,rot:spot(r).rot,pose:r.pose,mode:'drag'};audio.play('lift');focus=-1;}
const cartAt=(b:Bag,pose:string)=>{const [cx,cy]=place().cart,a=stage!.at(cx,cy,.5),h=stage!.box(b,pose);return{x:a.x-(h.x+h.w/2)*stage!.v.s*.5,y:a.y};};
let pointer=-1,start={x:0,y:0,touch:false,ride:null as Ride|null,dx:0,dy:0},finger={x:0,y:0};
$('stage').addEventListener('pointerdown',e=>{
  audio.unlock();if(!stage||pointer>=0)return;const x=e.clientX,y=e.clientY;if(screen==='end')return;
  if(!canTake())return;const r=hit(x,y);if(!r){const [wx,wy]=place().who,a=stage.at(wx,wy,1.4);if(Math.hypot(x-a.x,y-a.y)<stage.v.s*1.9)void speak();return;}
  try{$('stage').setPointerCapture(e.pointerId);}catch{/* eski tarayıcı */}pointer=e.pointerId;finger={x,y};const a=onScreen(r);start={x,y,touch:e.pointerType!=='mouse',ride:r,dx:a.x-x,dy:a.y-y};focus=r.id;
});
$('stage').addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer){if(stage&&e.pointerType==='mouse')$('stage').style.cursor=canTake()&&hit(e.clientX,e.clientY)?'pointer':'default';return;}
  finger={x:e.clientX,y:e.clientY};if(!held&&start.ride&&canTake()&&Math.hypot(finger.x-start.x,finger.y-start.y)>12)lift(start.ride);
  if(held?.mode==='drag'){const m=mid(held.ride,stage!.v.s),up=start.touch?stage!.v.s*.9:0;held.x=finger.x-m.x;held.y=finger.y-m.y-up;held.rot=Math.max(-.25,Math.min(.25,e.movementX*.02));}
});
const release=(e:PointerEvent)=>{
  if(e.pointerId!==pointer)return;pointer=-1;const r=start.ride;start.ride=null;if(!r)return;if(e.type!=='pointerup'){if(held?.mode==='drag')void putBack(held);return;}
  if(held?.mode==='drag'){const s=stage!.v.s,[cx,cy]=place().cart,[wx,wy]=place().who,c=stage!.at(cx,cy,1),w=stage!.at(wx,wy,1.3),m=mid(r,s),x=held.x+m.x,y=held.y+m.y;if(Math.min(Math.hypot(x-c.x,y-c.y),Math.hypot(x-w.x,y-w.y),Math.hypot(finger.x-c.x,finger.y-c.y))<s*2.5)void give(r);else void putBack(held);}
  else if(canTake()&&seen(r))void give(r);
};
$('stage').addEventListener('pointerup',release);$('stage').addEventListener('pointercancel',release);
/** Boşa bırakılan eşya cezasız banda döner. */
async function putBack(h:Held){h.mode='fly';await toBelt(h);if(held===h)held=null;}
async function toBelt(h:Held){
  const a={x:h.x,y:h.y,rot:h.rot},r=h.ride,L=stage!.length,arc=stage!.v.s*2.2;
  await tween(520,k=>{const b=onScreen(r);h.x=a.x+(b.x-a.x)*k;h.y=a.y+(b.y-a.y)*k-Math.sin(k*Math.PI)*arc;h.rot=a.rot*(1-k)-(calm?0:Math.sin(k*Math.PI)*.5);},line);r.away=false;if(seen(r)){audio.play('drop',.7);const b=onScreen(r);puff(b.x,b.y,5,'puff',.7);}void L;
}
function step(d:number){const L=rides.filter(r=>!r.old&&seen(r)).sort((a,b)=>a.u-b.u);if(!L.length)return;let i=L.findIndex(r=>r.id===focus);if(i<0){const m=stage!.length/2;i=L.reduce((b,r,j)=>Math.abs(r.u-m)<Math.abs(L[b].u-m)?j:b,0);}else i=(i+d+L.length)%L.length;focus=L[i].id;audio.play('tap',.7,.9+Math.random()*.2);}
addEventListener('keydown',e=>{
  const on=(e.target as HTMLElement).tagName;if((on==='BUTTON'||on==='A')&&(e.key==='Enter'||e.key===' '))return;if(!stage||!canTake()||e.repeat&&e.key==='Enter')return;const p=place(),a=p.Y-p.yb-p.r,f=rides.find(r=>r.id===focus),right=!!f&&f.u>stage.length-a;
  const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:e.key==='ArrowDown'?(right?-1:1):e.key==='ArrowUp'?(right?1:-1):0;
  if(d){e.preventDefault();audio.unlock();(document.activeElement as HTMLElement|null)?.blur?.();step(d);if(tries===0)note('Press Enter to take it.');}
  else if(e.key==='Enter'&&f&&seen(f)){e.preventDefault();void give(f);}else if(e.key===' '){e.preventDefault();void speak();}
});
/* ---- ekranlar ---- */
function show(s:Screen){screen=s;for(const [id,on] of [['title',s==='title'],['top',s!=='title'],['card',false],['end',false]] as const)$(id).hidden=!on;$('prizes').hidden=store.teams||s==='end';$('teams').hidden=!store.teams||s==='end';document.body.dataset.team='';layout();}
const note=(s:string,c='')=>{const n=$('note');n.textContent=s;n.className=c;};
const say=(s:string)=>{$('line').textContent=s;};
/** Cümleyi yazar; doğru sözler yeşil, uymayan sözler kırmızı olur. */
function write(t:Task,words:readonly string[]=[],bad=false){const f=document.createDocumentFragment();for(const p of parts(t.text,words,t.want.mark?[t.want.mark.colour]:[])){if(!p.on){f.append(p.t);continue;}const e=document.createElement('em');e.textContent=p.t;if(bad)e.className='bad';f.append(e);}$('line').replaceChildren(f);}
const written=()=>!store.listen||!store.sound||hint;
const tag=(m:Score)=>{const i=new Image();i.src=files[m.gold?'tag_gold':'tag_silver'];i.alt=m.gold?'gold tag':'silver tag';return i;};
function face(who:string|null){if(facing===who)return;facing=who;stage!.face($<HTMLCanvasElement>('face'),who);}
function track(){
  $('prizes').replaceChildren(...Array.from({length:total},(_,i)=>{const l=document.createElement('li');if(i===score.length)l.className='now';if(score[i])l.append(tag(score[i]));return l;}));if(!store.teams)return;
  document.querySelectorAll('#teams .team').forEach((e,i)=>{e.classList.toggle('on',i===team);const n=String(points(score,i)),b=e.querySelector('i')!;if(b.textContent!==n){b.textContent=n;if(n!=='0'){e.classList.remove('up');void (e as HTMLElement).offsetWidth;e.classList.add('up');}}});
  $('count').textContent=`${Math.min(score.length+1,total)}/${total}`;document.body.dataset.team=screen==='play'?TEAM[team]:'';
}
const walker=(who:string,x:number,y:number,pose:Pose='ask'):Walker=>({who,x,y,a:1,pose,jump:0,step:0});
async function walk(w:Walker,x:number,y:number,ms:number){const a={x:w.x,y:w.y};let s=0;await tween(ms,k=>{w.x=a.x+(x-a.x)*k;w.y=a.y+(y-a.y)*k;w.step=calm?0:.01+k*ms/1000;w.a=Math.max(0,Math.min(1,(place().Y+2.3-w.y)/1.3));if(Math.floor(w.step*7/Math.PI)>s){s++;audio.play('step',.55,.9+Math.random()*.2);}},line);w.step=0;}
let first=true;
async function begin(){
  const id=++run;audio.unlock();audio.stop();tweens.clear();stage!.bits=[];total=query.has('jobs')?+query.get('jobs')!:roundLength(store.teams);
  tasks=[];score=[];now=undefined;hint=false;focus=-1;tries=streak=0;held=null;cart=null;leaving=man=null;busy=true;team=0;flight=0;white=0;rain=0;slow=1;reveal=false;pointer=-1;order=shuffle(WHO,Math.random);
  crowd=stage!.tall||total>8?[]:[walker(order[8],11.1,4.6),walker(order[9],-11.3,7.3)];for(const c of crowd)c.pose='happy';show('play');track();layout();void audio.prepare();
  if(first){first=false;$('card').hidden=false;face(null);say('Welcome to the airport!');note('');layout();audio.play('chime');await sleep(900);if(id!==run)return;await audio.say('Welcome to the airport!');if(id!==run)return;await sleep(250);}
  if(id===run)void ask(id);
}
async function ask(id:number){
  const t=nextTask(course,store.level,tasks);if(!t||tasks.length>=total)return void finish(id);
  now=t;tasks.push(t);tries=0;hint=false;busy=true;cart=null;slow=1;team=store.teams?(tasks.length-1)%2:0;track();$('card').hidden=true;focus=-1;const p=place(),w=man=walker(order[(tasks.length-1)%order.length],-.45,p.Y+2.3);w.a=0;
  load(compose(t,store.level));audio.play('tumble');await walk(w,p.who[0],p.who[1],1700);if(id!==run)return;
  $('card').hidden=false;face(w.who);layout();if(store.teams){say(`${NAMES[team]}, your turn!`);note('');await audio.say(`${NAMES[team]}, your turn!`);if(id!==run)return;}
  const hello=greeting(t.want,tasks.length-1);say(hello);note('');await audio.say(hello);if(id!==run)return;while(rush>2){await sleep(120);if(id!==run)return;}
  sentence();busy=false;await speak();
}
/** Oyuncunun sırası: cümle ve kısa yönerge */
function sentence(){if(written())write(now!);else say('Listen!');if(hint)note('Look at the light!');else note(tries?'':(store.teams?`${NAMES[team]}! `:'')+(tasks.length<3?'Tap it on the belt.':'Find it on the belt.'));}
async function speak(){if(!now||screen!=='play')return;$('who').classList.add('on');await audio.say(now.text);$('who').classList.remove('on');}
/** Eşya arabaya uçar; yolcu bakar. */
async function give(r:Ride){
  if(busy||!now||!stage||!man)return;const id=run,t=now;busy=true;slow=.3;audio.stop();if(!held)lift(r);const h=held!;h.mode='fly';const a={x:h.x,y:h.y,rot:h.rot},b=cartAt(r.bag,r.pose),arc=Math.min(stage.v.s*3,a.y*.5);
  await tween(560,k=>{h.x=a.x+(b.x-a.x)*k;h.y=a.y+(b.y-a.y)*k-Math.sin(k*Math.PI)*arc;h.rot=a.rot*(1-k)+(calm?0:Math.sin(k*Math.PI)*.45);},line);if(id!==run)return;
  held=null;cart={bag:r.bag,pose:r.pose,k:1};audio.play('drop');puff(b.x,b.y,8,'puff');void tween(260,k=>{cartHop=Math.sin(k*Math.PI)*.12;open=-Math.sin(k*Math.PI)*.5;},line);
  await sleep(240);if(id!==run)return;if(fits(t.want,r.bag))await won(id,r,{team,gold:tries===0});else await missed(id,r);
}
async function won(id:number,r:Ride,m:Score){
  const t=now!,w=man!,s=stage!;hint=false;score.push(m);streak=m.gold?streak+1:0;w.pose='happy';w.jump=1;for(const c of crowd)c.jump=1;audio.play('right');const [cx,cy]=place().cart,c=s.at(cx,cy,1.4);puff(c.x,c.y,18,'star');track();write(t,keyWords(t.want));note(m.team<0?'':m.gold?'Perfect!':'Well done!','good');rides=rides.filter(x=>x!==r);
  if(!jet){jet={t:0,name:'jet_'+['red','blue','green'][tasks.length%3]};nextJet=12;}
  await sleep(tasks.length%3===2?500:750);if(id!==run)return;
  // Bazen eşya açılır ve sürprizler fırlar.
  if(tasks.length%3===2&&cart){cart.pose='o';open=1;burst(c.x,c.y,TOYS[(tasks.length*2+order.indexOf(w.who))%TOYS.length],7);void tween(500,k=>{open=1-k;},back);await sleep(1250);if(id!==run)return;if(cart)cart.pose='a';audio.play('tap',.6);await sleep(180);if(id!==run)return;}
  // Yolcu eşyasını kucaklar
  const from=cartAt(r.bag,'a'),fly_:Held={ride:r,x:from.x,y:from.y,k:s.v.s,rot:0,pose:'a',mode:'fly'};cart=null;held=fly_;const [wx,wy]=place().who,g=s.at(wx,wy),h=s.box(r.bag,'a'),to={x:g.x-(h.x+h.w/2)*s.v.s*.86,y:g.y-s.v.s*.62};audio.play('lift',.8);
  await tween(420,k=>{fly_.x=from.x+(to.x-from.x)*k;fly_.y=from.y+(to.y-from.y)*k-Math.sin(k*Math.PI)*s.v.s*1.1;fly_.k=s.v.s*(1-.14*k);},line);if(id!==run)return;held=null;w.bag=r.bag;w.jump=.45;const th=thanks(r.bag);note(th,'good');await audio.say(th);if(id!==run)return;
  w.jump=0;for(const x of crowd)x.jump=0;leaving=w;man=null;const out=walk(w,.6,place().Y+2.3,1500).then(()=>{if(leaving===w)leaving=null;});
  if(tasks.length%2===0||tasks.length===total){note('Have a good trip!','good');await audio.say('Have a good trip!');if(id!==run)return;await sleep(150);}else await sleep(700);if(tasks.length===total)await out;if(id===run)void ask(id);
}
/** Yanlış eşya: yolcu içine bakar, içinden komik bir şey çıkar, eşya banda döner. Cümlede uymayan sözler gösterilir. */
async function missed(id:number,r:Ride){
  const t=now!,w=man!,s=stage!;tries++;streak=0;w.pose='oops';audio.play('boing');if(cart){cart.pose='o';open=.8;void tween(420,k=>{open=.8*(1-k);},back);const [cx,cy]=place().cart,c=s.at(cx,cy,1.4);burst(c.x,c.y,TOYS[(r.id+tries)%TOYS.length],2);}
  const no=nope(t.want),bad=wrongWords(t.want,r.bag);if(tries>=2)hint=true;if(written())write(t,bad,true);note(no,'bad');await audio.say(no);if(id!==run)return;await sleep(500);if(id!==run)return;
  const at=cartAt(r.bag,r.pose);cart=null;const h:Held=held={ride:r,x:at.x,y:at.y,k:s.v.s,rot:0,pose:r.pose,mode:'fly'};audio.play('lift',.8,.8);w.pose='ask';slow=.6;await toBelt(h);if(held===h)held=null;if(id!==run)return;slow=1;
  if(store.teams&&tries>=2)return void lost(id);
  if(store.teams){hint=false;team=1-team;track();note(`${NAMES[team]}, your turn!`);await audio.say(`${NAMES[team]}, your turn!`);if(id!==run)return;}
  if(hint){write(t);note('Look at the light!');}else{if(written())write(t,bad,true);note(store.teams?`${NAMES[team]}! Find it on the belt.`:'Listen again.');}busy=false;await speak();if(id===run&&!busy&&tries===1&&written())write(t);
}
/** İki takım da bilemedi: doğru eşya kendiliğinden gelir, puan verilmez. */
async function lost(id:number){
  const t=now!,r=rides.find(x=>x.good)!;write(t);note('Look! This is the one.');hint=reveal=true;const talk=audio.say(t.text);
  while(!(r.u>1.5&&r.u<stage!.length-1.5)){slow=4;await sleep(60);if(id!==run)return;}slow=.3;await talk;if(id!==run)return;await sleep(500);if(id!==run)return;reveal=false;lift(r);const h=held!;h.mode='fly';const a={x:h.x,y:h.y},b=cartAt(r.bag,r.pose);
  await tween(700,k=>{h.x=a.x+(b.x-a.x)*k;h.y=a.y+(b.y-a.y)*k-Math.sin(k*Math.PI)*stage!.v.s*3;});if(id!==run)return;held=null;cart={bag:r.bag,pose:r.pose,k:1};audio.play('drop');await won(id,r,{team:-1,gold:false});
}
async function finish(id:number){
  busy=true;now=undefined;$('card').hidden=true;audio.play('jet',.9);await tween(500,k=>{white=k;});if(id!==run)return;
  const p=[points(score,0),points(score,1)],title=store.teams?(p[0]===p[1]?"It's a draw!":`${NAMES[p[0]>p[1]?0:1]} wins!`):'Everyone has their luggage!',h=$('etitle');h.textContent=title;h.className=store.teams&&p[0]!==p[1]?TEAM[p[0]>p[1]?0:1]:'';
  if(store.teams)$('tags').replaceChildren(...p.map((n,i)=>{const d=document.createElement('div'),b=document.createElement('b'),c=document.createElement('i');d.className='team '+TEAM[i];b.textContent=['Red','Blue'][i];c.textContent=String(n);d.append(b,c);return d;}));else $('tags').replaceChildren(...score.map(tag));
  stage!.bits=[];rides=[];flight=0;fly=0;show('end');void tween(500,k=>{white=1-k;});audio.play('win');audio.cheer();rain=4;await tween(3000,k=>{flight=k;},k=>1-Math.pow(1-k,3));if(id!==run)return;$('end').hidden=false;layout();
  if(store.teams){await audio.say(title);if(id!==run)return;}await audio.say('Have a good trip!');if(id===run)busy=false;
}
/** Girişte bant karışık eşyalarla döner, yolcular bekler. */
function dress(){
  if(!stage||screen!=='title')return;const L=stage.length,bags:Bag[]=[{thing:'suitcase',colour:'red',size:'big',mark:{shape:'star',colour:'yellow'}},{thing:'bag',colour:'blue',size:'big'},{thing:'backpack',colour:'green',size:'small',mark:{shape:'heart',colour:'white'}},{thing:'box',colour:'orange',size:'big'},{thing:'suitcase',colour:'purple',size:'small',mark:{shape:'flower',colour:'pink'}},{thing:'backpack',colour:'yellow',size:'big'},{thing:'suitcase',colour:'pink',size:'big'},{thing:'bag',colour:'red',size:'small',mark:{shape:'heart',colour:'white'}},{thing:'suitcase',colour:'blue',size:'big',mark:{shape:'flower',colour:'yellow'}}];
  loop=loopOf(L,bags.length);rides=bags.map((bag,i)=>({id:++next,bag,pose:(['a','b','a','b','l'] as const)[i%5],u:wrap(i*loop/bags.length+1,L,loop),old:false,away:false,good:false}));const [x,y]=place().who;crowd=stage.tall?[walker('robot',0,y-1,'happy')]:[walker('king',-2.3,y-.6,'happy'),walker('robot',0,y-1.6,'happy'),walker('penguin',2.3,y-.6,'happy')];void x;
}
function home(){run++;tweens.clear();audio.stop();hint=false;rain=white=0;now=undefined;busy=true;pointer=-1;held=null;cart=null;man=leaving=null;tries=streak=rush=0;slow=1;reveal=false;stage!.bits=[];show('title');dress();layout();}
/* ---- menü ---- */
const radios=(at:string,list:[string,string,boolean][],set:(i:number)=>void)=>$(at).replaceChildren(...list.map(([id,text,on],i)=>{const b=document.createElement('button');b.id=id;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(on));b.textContent=text;b.onclick=()=>{set(i);keep();audio.unlock();audio.play('tap');menu();$(id).focus();};return b;}));
function menu(){
  radios('levels',LEVELS.map(l=>['level-'+l.level,l.name,l.level===store.level]),i=>{store.level=LEVELS[i].level;});LEVELS.forEach((l,i)=>{const e=document.createElement('small');e.textContent=l.note;$('levels').children[i].append(e);});
  radios('players',[['one','1 player',!store.teams],['two','2 teams',store.teams]],i=>{store.teams=i===1;});$('quality').textContent=`Graphics: ${store.quality}`;$('mode').setAttribute('aria-pressed',String(store.listen));
}
async function quality(low:boolean){if(!stage||stage.low===low)return;await stage.load(low,stage.tall).catch(()=>{});layout();}
$('quality').onclick=()=>{store.quality=store.quality==='auto'?'high':store.quality==='high'?'low':'auto';if(store.quality==='auto')store.found='high';lag=frames=0;keep();audio.unlock();audio.play('tap');void quality(store.quality==='low');menu();};
$('play').onclick=()=>void begin();$('home').onclick=home;$('exit').onclick=home;$('again').onclick=()=>void begin();$('who').onclick=()=>{audio.unlock();if(!busy)void speak();};$<HTMLAnchorElement>('site').href=homeUrl(location.search);
$('mode').onclick=()=>{store.listen=!store.listen;keep();menu();audio.unlock();audio.play('tap');};
$('sound').onclick=()=>{store.sound=(store.sound===2?1:store.sound===1?0:2);keep();$('sound').dataset.level=String(store.sound);audio.unlock();audio.set(store.sound);audio.play('tap');if(!store.sound&&$('line').textContent==='Listen!')write(now!);};
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));document.addEventListener('contextmenu',e=>e.preventDefault());void document.fonts?.ready.then(layout);
/* ---- açılış ---- */
async function boot(){
  $('sound').dataset.level=String(store.sound);audio.set(store.sound);audio.onspeak=on=>{talking=on;};menu();const bad=(s:string)=>{$('loadnote').textContent=s;};
  if(!stage)return bad('This browser cannot show the game.');stage.tall=innerWidth/innerHeight<1.02;
  try{const [pool]=await Promise.all([loadLines(),stage.load(store.quality==='low'||store.quality==='auto'&&store.found==='low',stage.tall,k=>{$('bar').style.width=4+k*96+'%';})]);course=courseOf(askLines(pool,{pattern:Object.values(PATTERNS).flat()}));}
  catch(e){console.warn(e);return bad('The game could not load. Please try again.');}
  if(LEVELS.some(l=>course[l.level].length<4))return bad('The sentences for this game are not ready yet.');
  $<HTMLImageElement>('logo').onload=layout;$<HTMLImageElement>('logo').src=files.logo;show('title');dress();layout();requestAnimationFrame(frame);const l=$('loading');l.style.opacity='0';setTimeout(()=>{l.hidden=true;},test?0:500);
}
if(test)(window as unknown as {luggage:unknown}).luggage={
  get state(){return{screen,busy,at:tasks.length-1,task:now&&{...now},tries,team,hint,score,focus,streak,low:stage?.low,total,held:held?.mode??null,missing:audio.missing,flight,belt:rides.filter(r=>!r.old).map(r=>({id:r.id,good:r.good,bag:r.bag,seen:seen(r),u:r.u}))};},
  /** Eşyanın ortası ekranda; arabanın yeri */
  at(id:number){const r=rides.find(x=>x.id===id)!,a=onScreen(r),m=mid(r,stage!.v.s);return{x:a.x+m.x,y:a.y+m.y};},cart(){const [x,y]=place().cart;return stage!.at(x,y,1);},person(){const [x,y]=place().who;return stage!.at(x,y,1.4);}
};
void boot();
