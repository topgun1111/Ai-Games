/** Crane Master. Kurallar rules.ts, yerleşim ve kamera layout.ts, çizim stage.ts, vinç crane.ts, eşya ve araçlar fleet.ts, sesler audio.ts. */
import {LEVELS,ALL,courseOf,enough,fits,points,present,roundLength,roundOf,type Course,type Job,type Level,type Mark,type Round,type Toy} from './rules';
import {arrange,layoutFor,windowOf,type Win} from './layout';
import {homeUrl,storeKey} from '../../engine/world';
import {askLines,loadLines} from '../../engine/world-bank';
import {Stage,type P3} from './stage';
import {Crane} from './crane';
import {Car,Item} from './fleet';
import {CraneAudio} from './audio';
import {Vector3,Vector4} from '@babylonjs/core/Maths/math.vector';
import models from './art/models.bin?url';
const pics=import.meta.glob('./art/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const art=(n:string)=>pics[`./art/${n}.webp`];
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=new CraneAudio(),query=new URLSearchParams(location.search),test=query.has('test'),FAST=test&&!query.has('slow')?.15:1;
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms*FAST)),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---- ayarlar (yalnız bu cihazda; öğrenci bilgisi yok) ---- */
const KEY=storeKey('crane-master'),store={level:1 as Level,listen:false,sound:2 as 0|1|2,teams:false,quality:'auto' as 'auto'|'high'|'low',found:'high' as 'high'|'low',best:{} as Record<string,number>};
try{Object.assign(store,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Phase='none'|'pick'|'put';
const NAMES=['Red team','Blue team'],POSES=['idle','talk','happy','oops'] as const;
let screen:'title'|'play'|'end'='title',run=0,busy=true,phase:Phase='none',course:Course,round:Round|undefined,job:Job|undefined,at=0,score:Mark[]=[],/** Bu işteki ve bu adımdaki yanlışlar */tries=0,miss=0,team=0,total=8,hint=false,talking=false,pose:typeof POSES[number]='idle';
let yard:Item[]=[],held:Item|undefined,fleet:(Car|undefined)[]=[],aim:Item|Car|undefined,drag=false;
const stage=(()=>{try{return new Stage($<HTMLCanvasElement>('stage'));}catch(e){console.warn(e);return null;}})()!;
const crane=stage?new Crane(stage,calm):null!;if(stage)stage.calm=calm;
let ring:ReturnType<Stage['ring']>,man:Awaited<ReturnType<Stage['picture']>>|undefined,manShadow:ReturnType<Stage['blob']>|undefined;
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,back=(k:number)=>1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2),fall=(k:number)=>k*k,even=(k:number)=>k;
function tween(ms:number,f:(k:number)=>void,ease=smooth){return new Promise<void>(ok=>{let a=0;const T=Math.max(1,ms*FAST*(calm?.6:1)),g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
/** Koşul gerçekleşene dek bekler; en çok 4 saniye, oyun hiçbir zaman takılı kalmaz. */
const until=(f:()=>boolean)=>new Promise<void>(ok=>{let t=0;const g=(dt:number)=>{t+=dt;if(f()||t>4){tweens.delete(g);ok();}};tweens.add(g);});
/* ---- yerleşim ---- */
let win:Win={u0:-.6,u1:.6,v0:-.3,v1:.3},from:Win=win,slide=1,W=0,H=0,cardLow=0;
const target=()=>windowOf(stage.name,W,H,screen);
function layout(){
  if(!stage||!course)return;W=innerWidth;H=innerHeight;let dpr=Math.min(devicePixelRatio||1,stage.low?1:2);dpr=Math.min(dpr,Math.sqrt((stage.low?1.0e6:2.9e6)/(W*H)));
  const name=layoutFor(W,H);if(name!==stage.name||!man)void relay(name);stage.size(W,H,dpr);from=win=target();slide=1;stage.window(win);dress();
}
/** Yazıların, kartın ve düğmenin yeri */
function dress(){
  const root=document.documentElement.style,tall=stage.name==='tall',big=Math.min(W/1366,H/768),small=H<521&&!tall,rnd=Math.round(small?40:Math.max(46,Math.min(120,46*Math.max(big,tall?W/430:0))));root.setProperty('--round',rnd+'px');
  const grown=small||W<900?1:Math.max(1,Math.min(3,big*1.1));for(const i of ['menu','end'])$(i).style.setProperty('zoom',String(grown));
  const card=$('card').style,act=$('act'),a=act.style;
  if(tall){
    const k=Math.min(W/390,H/720),text=Math.max(19,23*k),top=rnd+22;root.setProperty('--text',text+'px');root.setProperty('--face',Math.max(58,74*k)+'px');card.left='12px';card.right='12px';card.width='auto';card.top=top+'px';
    const foot=stage.at(0,-2.9,0).y,room=H-foot,h=Math.max(58,Math.min(84*k,room-26)),w=Math.min(W*.72,300*k);act.classList.add('flat');a.width=w+'px';a.height=h+'px';a.left=(W-w)/2+'px';a.right='auto';a.top=Math.min(H-h-14,foot+(room-h)*.42)+'px';root.setProperty('--act',Math.max(20,25*k)+'px');
  }else{
    const text=small?18:Math.max(19,27*big);root.setProperty('--text',text+'px');root.setProperty('--face',(small?46:Math.max(56,78*big))+'px');card.left=rnd+30+'px';card.right='auto';card.width='auto';card.top=small?'8px':14*Math.max(1,big)+'px';
    const edge=stage.at(8.3,-.7,0).x,s=Math.max(small?84:104,Math.min(150*Math.max(1,big),W-edge-26));act.classList.remove('flat');a.width=a.height=s+'px';a.left=W-s-Math.max(16,Math.min(34*big,(W-edge-s)/2))+'px';a.top=H-s-(small?20:26*Math.max(1,big))+'px';root.setProperty('--act',s*.155+'px');
  }
  // Son kart: yatayda üstte, dikeyde altta; sefer görünür kalır.
  const end=$('end').style;end.top=tall?'auto':(small?8:16)/grown+'px';end.bottom=tall?18+'px':'auto';
}
let relays=0;
/** Yatay ile dikey arasında geçiş: levha, vinç ve eşyaların yeri yenilenir. */
async function relay(name:'wide'|'tall'){
  const me=++relays;stage.use(name);crane.build();try{await stage.scenery(name,n=>art(n));}catch(e){console.warn(e);}if(me!==relays)return;
  if(!man){man=await stage.picture(art('man'));manShadow=stage.blob(1.9,1.3,.5);}const spot=stage.L.man;man.setEnabled(!!spot);manShadow!.setEnabled(!!spot);if(spot){man.position.set(spot[0],0,spot[1]);manShadow!.position.set(spot[0]+.1,.004,spot[1]+.05);}
  park();setYard(true);
}
/** Araçları ve eşyaları yerleşime göre yeniden dizer. */
function park(){for(const c of fleet)if(c){c.k=c.v.kind==='ship'?1:stage.L.car;c.node.scaling.setAll(c.k);if(screen!=='end'&&!c.away)c.place(...bay(c));}}
const bay=(c:Car):[number,number]=>c.at===0?[S0[0],S0[1]]:[stage.L.bay[(c.at-1)%2],LANE];
const S0=[0,11.9],LANE=5.9,OUT=()=>stage.name==='wide'?21:11;
function setYard(move:boolean){if(!yard.length)return;const all=yard.map(i=>i.toy),spots=arrange(stage.L,all);yard.forEach((i,n)=>{i.k=i.full;if(move&&i!==held)i.place(spots[n][0],spots[n][1]);else i.home=spots[n];});}
/* ---- parçacık ve küçük canlılık ---- */
const SKY_:P3[]=[[1,.86,.2],[1,1,1]],PARTY:P3[]=[[.93,.2,.16],[1,.78,.1],[.12,.45,.93],[.2,.68,.32],[1,1,1]],DUST:P3[]=[[.95,.9,.8]];
let smoke=0,party=0,wake=0;
function weather(dt:number){
  if(calm)return;smoke-=dt;if(smoke<0){smoke=screen==='end'?.16:.42;for(const c of fleet)if(c&&(c.v.kind!=='truck'||c.speed>.4)&&Math.random()<(c.v.kind==='truck'?.5:screen==='end'?.75:.6)){const s=c.v.kind==='truck'?.12:.24;stage.burst('puff',c.chimney,1,{speed:.12,up:.95,r:s,grow:.32,life:2.1,a:.62,spread:.02,c:[stage.evening>.5?[1,.86,.78]:[1,1,1]]});}}
  if(party>0){party-=dt;const w=stage.name==='wide'?11:5.5;if(Math.random()<dt*30)stage.burst('paper',[(Math.random()*2-1)*w,6+Math.random()*4,10],1,{speed:.5,up:-1.2,g:1.1,r:.17,grow:0,life:4.5,a:1,c:[PARTY[Math.floor(Math.random()*5)]]});}
  const s=fleet[0];if(s&&s.speed>.15){wake-=dt;if(wake<0){wake=.12;for(const x of [-4,3.4])stage.burst('puff',[s.x+x,s.y-1.2,s.z+.1],1,{speed:.3,up:.05,r:.26,grow:.5,life:1.5,a:.6,c:[[.9,1,1]]});}}
}
/* ---- döngü ---- */
let before=0,slow=0,frames=0,shown=-1,clockT=0;
function frame(ms:number){
  requestAnimationFrame(frame);const real=(ms-before)/1000||.016,wide=Math.min(.34,real),dt=Math.min(.05,real);before=ms;if(document.hidden||!man)return;clockT+=dt;
  for(const f of [...tweens])f(wide);
  if(slide<1){slide=Math.min(1,slide+dt/(FAST<1?.15:1.5));const k=smooth(slide),t=target(),m=(a:number,b:number)=>a+(b-a)*k;win={u0:m(from.u0,t.u0),u1:m(from.u1,t.u1),v0:m(from.v0,t.v0),v1:m(from.v1,t.v1)};stage.window(win);if(slide>=1)dress();}
  {const all=FAST<1?wide*3:wide,n=Math.max(1,Math.ceil(all/.05));for(let i=0;i<n;i++)crane.step(all/n);}audio.winch(screen==='play'?crane.speed/9+(lifting?.5:0):0);for(const c of fleet)c?.pose(clockT);weather(dt);if(screen==='title')idle(dt);
  marks();
  const p=pose!=='idle'?pose:talking&&Math.floor(clockT*4.6)%3!==0?'talk':'idle',i=POSES.indexOf(p);if(i!==shown){shown=i;$('face').style.backgroundPosition=`${i/3*100}% 0`;man.material.setVector4('cell',new Vector4(i*.25,0,.25,1));}
  const hop=pose==='happy'&&!calm?Math.abs(Math.sin(clockT*8))*.22:0,breath=1+Math.sin(clockT*2.2)*.006;man.scaling.set(2.5*1.02,3.35*1.02*breath,3.35*1.02*breath);man.position.y=hop-.15;const e=stage.evening;man.material.setVector3('tint',new Vector3(1-e*.12,1-e*.32,1-e*.36));
  stage.draw(dt);
  // Oto kalite: ilk saniyelerden sonra sürekli yavaşsa küçük görsellere geçilir.
  if(!stage.low&&!test&&++frames>90){slow=Math.max(0,slow+(real>.042?1:-1.2));if(slow>70&&store.quality==='auto'){store.found='low';keep();void quality(true);}}
}
let lifting=false;
/** Halka, parlama ve düğme: kancanın altında ne var? */
function marks(){
  const on=screen==='play'&&!busy&&phase!=='none',pulse=.5+.5*Math.sin(clockT*5);let below:Item|Car|undefined;
  if(on){below=phase==='pick'?nearItem(crane.tx,crane.ty,1.5):aim instanceof Car&&Math.hypot(crane.tx-aim.next[0],crane.ty-aim.next[1])<2.2?aim:undefined;if(phase==='pick')aim=below;}
  const right=hint&&job&&!busy?phase==='pick'?yard.find(i=>fits(job!.order.want,i.toy)):fleet[job.to]:undefined;
  for(const i of yard)if(i!==held)stage.glow(i.mesh,i===right?[1,.86,.3]:[1,1,1],i===right?.28+.4*pulse:i===below?.13:0);
  for(const c of fleet)if(c)stage.glow(c.body,c===right?[1,.86,.3]:[1,1,1],c===right?.2+.34*pulse:c===below?.1:0);
  // Halka
  const r=ring,b=below;if(screen!=='play'||phase==='none'&&!held){r.setEnabled(false);}else{
    r.setEnabled(true);const over=held?over_():undefined;let x=crane.x,y=crane.y,z=.012,s=1.7;if(b instanceof Item&&crane.off<.8){x=b.x;y=b.y;s=Math.max(1.9,b.k*1.75);}else if(over){z=over;s=1.9;}else if(held)s=2;
    stage.place(r,x,y,z);r.scaling.set(s*(1+.03*pulse),1,s*(1+.03*pulse));const hot=!!b;r.material.setVector3('tint',hot?new Vector3(1,.95,.55):new Vector3(1,1,1));r.material.setFloat('power',busy?.0:hot?1:.72);
  }
  const act=$<HTMLButtonElement>('act');act.disabled=!on;act.classList.toggle('far',on&&!below);act.classList.toggle('go',on&&!!below);
}
/** Yük bir aracın üstündeyse halkanın yüksekliği */
function over_(){const c=aim;return c instanceof Car&&Math.hypot(crane.x-c.next[0],crane.y-c.next[1])<1.4?c.next[2]+.03:undefined;}
/* ---- girişteki canlı liman ---- */
let stroll=0;
function idle(dt:number){stroll-=dt;if(stroll<0){stroll=calm?99:4.2;const w=stage.name==='wide';crane.goto((Math.random()*2-1)*(w?6:3),Math.random()<.4?9:Math.random()*3);}}
const REST=3.55;
/* ---- vinçle iş ---- */
const nearItem=(x:number,y:number,reach:number)=>{let best:Item|undefined,d=reach;for(const i of yard)if(i!==held&&i.show>.5){const q=Math.hypot(i.x-x,i.y-y);if(q<d){d=q;best=i;}}return best;};
/** Ekranda dokunulan eşya: gövdesine en yakın olan */
function itemAt(px:number,py:number){let best:Item|undefined,d=1.25;for(const i of yard)if(i!==held){const p=stage.at(i.x,i.y,i.tall*.5),r=Math.max(30,i.k*p.k*.62),q=Math.hypot(p.x-px,p.y-py)/r;if(q<d){d=q;best=i;}}return best;}
function carAt(px:number,py:number){let best:Car|undefined,d=70;for(const n of here()){const c=fleet[n];if(!c)continue;const b=c.box(),q=Math.hypot(Math.max(b.x0-px,0,px-b.x1),Math.max(b.y0-py,0,py-b.y1))+Math.hypot(px-b.x,py-b.y)*.02+(n===0?6:0);if(q<d){d=q;best=c;}}return best;}
const here=()=>job?present(job.half):[];
function aimAt(t:Item|Car){if(t!==aim)audio.play('step',.5);aim=t;if(t instanceof Car){const [x,y]=t.next;crane.goto(x,y);}else crane.goto(t.x,t.y);}
const free=()=>screen==='play'&&!busy&&phase!=='none';
let pointer=-1,start={x:0,y:0,on:undefined as Item|Car|undefined};
$('stage').addEventListener('pointerdown',e=>{
  audio.unlock();if(!free()||pointer>=0)return;try{$('stage').setPointerCapture(e.pointerId);}catch{/* eski tarayıcı */}pointer=e.pointerId;drag=false;const x=e.clientX,y=e.clientY,t=phase==='pick'?itemAt(x,y):carAt(x,y);start={x,y,on:t&&t===aim&&crane.off<.6?t:undefined};
  if(t)aimAt(t);else{const p=reach(x,y);crane.goto(p.x,p.y);aim=undefined;}
});
/** Parmağın altındaki yer; vinç sahanın dışına çıkmaz. */
function reach(px:number,py:number){const w=stage.name==='wide'?8.6:4.3,p=stage.under(px,py,phase==='put'?1.4:.3);return{x:Math.max(-w,Math.min(w,p.x)),y:Math.max(-2.6,Math.min(12.6,p.y))};}
$('stage').addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer||!free())return;if(!drag&&Math.hypot(e.clientX-start.x,e.clientY-start.y)<12)return;drag=true;const p=reach(e.clientX,e.clientY);
  if(phase==='pick'){const i=nearItem(p.x,p.y,1.0);if(i){aimAt(i);return;}aim=undefined;}else{const c=carAt(e.clientX,e.clientY);if(c){const [x,y]=c.next;if(aim!==c)audio.play('step',.5);aim=c;const k=Math.hypot(p.x-x,p.y-y)<1.6?1:.4;crane.goto(p.x+(x-p.x)*k,p.y+(y-p.y)*k);return;}aim=undefined;}
  crane.goto(p.x,p.y);
});
const release=(e:PointerEvent)=>{if(e.pointerId!==pointer)return;pointer=-1;if(!free())return;if(drag){drag=false;if(phase==='pick'){const i=nearItem(crane.tx,crane.ty,1.7);if(i)aimAt(i);}else if(aim instanceof Car)aimAt(aim);}else if(start.on&&start.on===aim&&e.type==='pointerup')void press();};
$('stage').addEventListener('pointerup',release);$('stage').addEventListener('pointercancel',release);
const KEYS:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
/** Ok yönündeki en yakın seçenek (ekrandaki yerine göre) */
function neighbour(d:[number,number]){
  const l=phase==='pick'?yard.map(i=>({t:i as Item|Car,...stage.at(i.x,i.y,i.tall*.5)})):here().map(n=>fleet[n]!).map(c=>({t:c as Item|Car,x:c.box().x,y:c.box().y})),o=l.find(q=>q.t===aim);if(!o)return l.sort((a,b)=>a.x-b.x)[0]?.t;
  // Sağ/sol: ekrandaki sırayla dolaşır ve başa döner; böylece her eşyaya ulaşılır.
  if(d[0]){l.sort((a,b)=>a.x-b.x||a.y-b.y);return l[(l.indexOf(o)+d[0]+l.length)%l.length].t;}
  let best:Item|Car|undefined,m=1e9;for(const q of l)if(q!==o){const x=q.x-o.x,y=q.y-o.y,f=x*d[0]+y*d[1],s=Math.abs(x*d[1])+Math.abs(y*d[0]);if(f<4||(d[1]&&s>f*6))continue;const c=f+s*(d[0]?.9:2.2);if(c<m){m=c;best=q.t;}}return best;
}
addEventListener('keydown',e=>{
  const on=(e.target as HTMLElement).tagName;if((on==='BUTTON'||on==='A')&&(e.key==='Enter'||e.key===' '))return;if(screen!=='play')return;if(e.key===' '||e.key==='l'||e.key==='L'){e.preventDefault();void speak();return;}if(!free())return;
  const d=KEYS[e.key];if(d){e.preventDefault();audio.unlock();const t=neighbour(d);if(t)aimAt(t);}else if(e.key==='Enter'&&!e.repeat){e.preventDefault();void press();}
});
$('act').onclick=()=>{audio.unlock();void press();};
/** Büyük düğme: kancayı indir. */
async function press(){
  if(!free())return;const t=aim??(phase==='pick'?nearItem(crane.tx,crane.ty,1.7):undefined);
  if(!t){note(phase==='pick'?'Tap a toy first.':'Tap a truck, a train or the ship first.','');$('act').classList.remove('go');audio.play('boing',.5);return;}
  aimAt(t);busy=true;const id=run;crane.steady=true;await until(()=>crane.off<.12&&crane.speed<1.2);if(id!==run)return;if(t instanceof Item)await grab(id,t);else await deliver(id,t);
}
const lower=(ms:number,to:number,ease=smooth)=>{const a=crane.z;return tween(ms,k=>{crane.z=a+(to-a)*k;},ease);};
/** Kaldırırken önce halat gerilir, sonra ağır ağır kalkar. */
async function hoist(i:Item,ms=950){lifting=true;const a=crane.z,big=i.toy.size==='big'?1.25:i.toy.size==='mid'?1:.8;crane.load=i.toy.size==='big'?1:.45;await tween(170,k=>{i.squash=-.05*k;i.swing();i.mesh.scaling.y=i.k*(1+.05*k);},smooth);await tween(ms*big,k=>{crane.z=a+(REST+i.tall*.62-a)*k;i.mesh.scaling.y=i.k*(1+.05*(1-k));});i.squash=0;lifting=false;}
async function grab(id:number,i:Item){
  const z=i.tall;await lower(560,z);if(id!==run)return;audio.play('clank');stage.burst('puff',[i.x,i.y,z],4,{speed:.8,r:.14,life:.4});held=i;const x=i.x,y=i.y;i.hang(crane.hook);phaseLook();
  if(fits(job!.order.want,i.toy)){
    hint=false;const first=at===0;const said=first?audio.say('Lift it up!'):undefined;if(first)write('Lift it up!');else audio.play('right',.6);pose=first?'idle':'happy';await hoist(i);await said;if(id!==run)return;pose='idle';crane.steady=false;yard=yard.filter(q=>q!==i);miss=0;aim=undefined;
    if(!job!.put&&!job!.order.to)return void ownWay(id,i);
    phase='put';act();if(job!.put){note('');await sleep(150);if(id!==run)return;show_();busy=false;void speak();}else{show_();note('Good! Now put it down.','good');busy=false;}
  }else{
    // Yanlış eşya: biraz kalkar, sallanır, yerine konur.
    lifting=true;await lower(420,z+.95);lifting=false;if(id!==run)return;await wrong(id);if(id!==run)return;await tween(330,k=>{crane.z=z+.95*(1-k);},fall);if(id!==run)return;
    i.unhang();i.place(x,y);audio.play('thud',.6);land(i);held=undefined;crane.load=0;await lower(420,REST);if(id!==run)return;crane.steady=false;await again(id);
  }
}
/** Yanlış: usta söyler; takımda sıra ötekine geçer. */
async function wrong(id:number){tries++;miss++;pose='oops';audio.play('wrong');note("That's not the right one.",'bad');void tween(700,k=>{crane.twist=calm?0:Math.sin(k*22)*(1-k)*.35;},even);await audio.say("That's not the right one.");if(id===run)pose='idle';}
async function again(id:number){
  if(store.teams){team=1-team;track();note(`${NAMES[team]}, your turn!`);await audio.say(`${NAMES[team]}, your turn!`);if(id!==run)return;}else note('Listen again.');
  if(miss>=2){hint=true;note('Look at the light!');}show_();phaseLook();busy=false;await speak();
}
function land(i:Item){void tween(360,k=>{i.squash=Math.sin(k*Math.PI*2.4)*(1-k)*.2;i.pose();},even);stage.burst('puff',[i.x,i.y-.2,.1],calm?2:9,{speed:2.3,up:.25,r:.2,grow:.7,life:.7,c:DUST,spread:i.k*.4});}
async function deliver(id:number,c:Car){
  const i=held!,z=c.next[2],small=c.loadScale(i),k0=i.k,ok=c.at===job!.to,up=crane.z;
  if(ok){
    const said=at%3===1?audio.say('Careful!'):undefined;await tween(820,k=>{i.k=k0+(small-k0)*k;crane.z=up+(z+i.tall+.02-up)*k;i.swing();});await said;if(id!==run)return;
    c.take(i);held=undefined;phaseLook();audio.play('thud');audio.play('right');stage.burst('puff',[c.next[0],c.y-.8,z],10,{speed:2.0,up:.3,r:.2,grow:.7,life:.75,c:DUST});const m=i.mesh,s=m.scaling.x;
    void tween(620,k=>{const q=Math.sin(k*Math.PI*3)*(1-k);c.dip=q*(i.toy.size==='big'?1.5:1);m.scaling.set(s*(1+q*.09),s*(1-q*.18),s*(1+q*.09));},even).then(()=>{c.dip=0;m.scaling.setAll(s);});crane.load=0;void lower(620,REST).then(()=>{crane.steady=false;});await won(id,c);
  }else{
    await lower(520,z+i.tall+.75);if(id!==run)return;await wrong(id);if(id!==run)return;await lower(420,up);if(id!==run)return;crane.steady=false;aim=undefined;await again(id);
  }
}
async function won(id:number,c:Car){
  hint=false;phase='none';act();const gold=tries===0;score.push({team,gold});track();pose='happy';note(gold?'Perfect!':'Good job!','good');stage.burst('star',[c.x+(c.v.kind==='ship'?.4:.9)*c.k,c.y-.3,2.2+(c.at?0:.6)],16,{speed:3.2,up:3.2,g:6,r:.24,grow:0,life:1.1,a:1,c:SKY_});
  if(at===0||at%4===2)audio.play(c.v.kind==='ship'?'horn':c.v.kind==='train'?'toot':'truck',.35);await sleep(1300);if(id!==run)return;pose='idle';at++;void ask(id);
}
/** Yer söylenmediyse (panelde gizliyse) yükü vinç kendisi götürür. */
async function ownWay(id:number,i:Item){const c=fleet[job!.to]!;phase='none';act();note('Good!','good');crane.goto(...(c.next.slice(0,2) as [number,number]));await until(()=>crane.off<.12);if(id!==run)return;held=i;crane.steady=true;await deliver(id,c);}
/* ---- akış ---- */
const now=()=>phase==='put'&&job?.put?job.put.text:job?.order.text??'';
const write=(s:string)=>{$('line').textContent=s;};
const note=(s:string,c='')=>{const n=$('note');n.textContent=s;n.className=c;};
/** Cümle; "Listening only" açıksa iki yanlıştan sonra yazılır. */
const show_=()=>write(store.listen&&store.sound>0&&!hint?'Listen!':now());
const act=()=>{$('act').hidden=screen!=='play';$('actname').textContent=phase==='put'?'Put down':'Pick up';};
const phaseLook=()=>{$('actname').textContent=held?'Put down':'Pick up';};
async function speak(){if(!job||screen!=='play'||phase==='none')return;$('who').classList.add('on');await audio.say(now());$('who').classList.remove('on');}
function track(){
  $('prizes').replaceChildren(...Array.from({length:total},(_,i)=>{const l=document.createElement('li');if(i===score.length&&screen==='play')l.className='now';if(score[i])l.append(coin(score[i]));return l;}));if(!store.teams)return;
  document.querySelectorAll('#teams .team').forEach((e,i)=>{e.classList.toggle('on',i===team);const n=String(points(score,i)),b=e.querySelector('i')!;if(b.textContent!==n){b.textContent=n;if(n!=='0'){e.classList.remove('up');void (e as HTMLElement).offsetWidth;e.classList.add('up');}}});
  $('count').textContent=`${Math.min(score.length+1,total)}/${total}`;document.body.dataset.team=screen==='play'?['red','blue'][team]:'';
}
const coin=(m:Mark)=>{const i=new Image();i.src=art(m.gold?'gold':'silver');i.alt=m.gold?'gold medal':'silver medal';return i;};
function show(s:typeof screen){
  const old=screen;screen=s;for(const [id,on] of [['title',s==='title'],['top',s!=='title'],['card',s==='play'],['end',false]] as const)$(id).hidden=!on;$('prizes').hidden=store.teams||s==='end';$('teams').hidden=!store.teams||s==='end';document.body.dataset.team='';act();
  if(old!==s){from=win;slide=calm?.999:0;}
}
function clear(){for(const i of yard)i.dispose();if(held&&!yard.includes(held))held.dispose();yard=[];held=undefined;for(const c of fleet)c?.dispose();fleet=[];aim=undefined;}
const addCar=(n:number)=>{const c=new Car(stage,n,round!.fleet[n]);fleet[n]=c;return c;};
let first=true;
async function begin(){
  const id=++run;audio.unlock();audio.stop();tweens.clear();clear();stage.clearBits();stage.light(0);party=0;score=[];at=0;team=0;hint=false;phase='none';job=undefined;busy=true;pose='idle';lifting=false;Object.assign(crane,{z:REST,load:0,steady:false});total=query.has('jobs')?+query.get('jobs')!:roundLength(store.teams);
  round=roundOf(course,store.level,store.teams,Math.random,total);void audio.prepare();show('play');track();write("Let's load the ship!");note('');addCar(0).place(S0[0],S0[1]);crane.goto(0,2);
  void arrive(0);audio.play('horn',.5);pose='happy';if(first){first=false;await audio.say("Let's load the ship!");}else await sleep(900);if(id!==run)return;pose='idle';void ask(id);
}
/** Araçlar sağdan gelir, sırası dolanlar soldan gider. */
async function arrive(half:0|1){
  const id=run,l=present(half).slice(1).map(n=>{const c=addCar(n);c.place(OUT()+(n%2?0:6.5),LANE);return c;});audio.play(l[0].v.kind==='train'?'toot':'truck',.45);await Promise.all(l.map((c,i)=>{const a=c.x;return sleep(i*120).then(()=>tween(1900,k=>{if(id!==run)return;const b=bay(c)[0];c.speed=k<1?1:0;c.place(a+(b-a)*k,LANE);},k=>1-Math.pow(1-k,3)));}));
}
async function leave(half:0|1){
  const id=run,l=present(half).slice(1).map(n=>fleet[n]!);audio.play(l[0].v.kind==='train'?'toot':'truck',.45);await Promise.all(l.map((c,i)=>{const a=c.x;c.away=true;return sleep(i*100).then(()=>tween(1700,k=>{if(id!==run)return;c.speed=1;c.place(a+(-OUT()-6-a)*k,LANE);},k=>k*k));}));for(const c of l){c.speed=0;c.node.setEnabled(false);}
}
async function ask(id:number){
  if(at>=total)return void finish(id);const next=round!.jobs[at];busy=true;hint=false;tries=miss=0;if(store.teams)team=at%2;track();
  // Kalan eşyalar kalkar, yenileri zıplayarak gelir.
  const old=yard;yard=[];if(old.length){await tween(240,k=>{for(const i of old){i.show=1-k;i.pose();}});for(const i of old)i.dispose();if(id!==run)return;}
  if(job&&next.half!==job.half){job=next;crane.goto(0,1.5);await leave(0);if(id!==run)return;await arrive(1);if(id!==run)return;}
  job=next;const toys=next.yard as Toy[],spots=arrange(stage.L,toys);yard=toys.map((t,i)=>{const o=new Item(stage,t);o.home=spots[i];o.show=0;o.place(spots[i][0],spots[i][1]);return o;});
  const made=yard;const pops=Promise.all(made.map((i,n)=>sleep(n*85).then(()=>{if(id!==run)return;audio.play('pop',.4,.85+n*.07);return tween(380,k=>{i.show=Math.max(.02,k);i.z=Math.sin(Math.min(1,k)*Math.PI)*.35;i.pose();},back).then(()=>{i.z=0;i.show=1;i.pose();});})));
  if(store.teams){write(`${NAMES[team]}, your turn!`);note('');await audio.say(`${NAMES[team]}, your turn!`);if(id!==run)return;}
  await pops;if(id!==run)return;phase='pick';aim=undefined;act();show_();note(at===0?'Tap the toy. Then tap the big button.':'');const c=$('card');c.style.animation='none';void c.offsetWidth;c.style.animation='';busy=false;await speak();
}
/** Akşam olur: gemi flamalarını açıp açılır, bütün yüklü araçlar kıyıdan geçer. */
async function finish(id:number){
  busy=true;phase='none';job=undefined;act();pose='happy';const old=yard;yard=[];await tween(240,k=>{for(const i of old){i.show=1-k;i.pose();}});for(const i of old)i.dispose();if(id!==run)return;
  write('The ship is ready to go!');note('');const ship=fleet[0]!,f=ship.bunting();f.scaling.setAll(.01);audio.play('horn');void tween(700,k=>f.scaling.set(1,Math.max(.01,k),1),back);audio.cheer();await audio.say('The ship is ready to go!');if(id!==run)return;
  show('end');audio.play('horn',.8);audio.play('win',.8);party=5;void tween(3200,k=>stage.light(k),even);const w=stage.name==='wide';crane.goto(w?7:3.5,w?5:4);
  const goal=():[number,number]=>stage.name==='wide'?[1.6,19.5]:[.2,21];ship.speed=1;void tween(7200,k=>{if(id!==run)return;const [gx,gy]=goal(),y=S0[1]+(gy-S0[1])*Math.min(1,k*1.25);ship.place(S0[0]+(gx-S0[0])*k*k,y);ship.speed=k<1?1:.0;},smooth);
  void parade(id);const p=[points(score,0),points(score,1)],title=store.teams?(p[0]===p[1]?"It's a draw!":`${NAMES[p[0]>p[1]?0:1]} wins!`):'Good job, crane driver!',h=$('etitle');h.textContent=title;h.className=store.teams&&p[0]!==p[1]?['red','blue'][p[0]>p[1]?0:1]:'';
  if(store.teams)$('medals').replaceChildren(...p.map((n,i)=>{const d=document.createElement('div'),b=document.createElement('b'),c=document.createElement('i');d.className='team '+['red','blue'][i];b.textContent=['Red','Blue'][i];c.textContent=String(n);d.append(b,c);return d;}));else{$('medals').replaceChildren(...score.map(coin));const k=String(store.level);store.best[k]=Math.max(store.best[k]??0,p[0]);keep();}
  await sleep(700);if(id!==run)return;if(store.teams){await audio.say(title);if(id!==run)return;}await audio.say('Good job, crane driver!');if(id!==run)return;$('end').hidden=false;dress();busy=false;
}
/** Yüklü araçlar akşam ışığında kıyıdan geçer, durmadan döner. */
async function parade(id:number){
  const l=fleet.slice(1).filter((c):c is Car=>!!c),gap=stage.name==='wide'?8.2:7,long=()=>Math.max(l.length*gap,OUT()*2+4),v=2.1;l.sort((a,b)=>(a.away?1:0)-(b.away?1:0)||a.x-b.x);let lead=l[0]?.x??0;const x0=l.map((c,i)=>c.away?lead+i*gap:c.x);for(const c of l)c.node.setEnabled(true);l.forEach((c,i)=>c.place(x0[i],LANE));audio.play('toot',.5);
  let sp=0;const g=(dt:number)=>{if(id!==run){tweens.delete(g);return;}sp=Math.min(v,sp+dt*1.4);lead=long();l.forEach(c=>{let x=c.x-sp*dt*(calm?.5:1);if(x<-OUT()-3.2)x+=lead;c.speed=1;c.away=false;c.place(x,LANE);});};tweens.add(g);
}
/** Girişte liman hazır görünür: yarı yüklü araçlar, sahada oyuncaklar. */
function scene(){
  clear();stage.light(0);round={fleet:[{kind:'ship',colour:'red'},{kind:'truck',colour:'blue'},{kind:'train',colour:'yellow'}],jobs:[]};const T=(thing:Toy['thing'],colour:Toy['colour'],size:Toy['size']='mid',look:Toy['look']='plain'):Toy=>({thing,colour,size,look});
  const load:[number,Toy][]=[[0,T('box','yellow','mid','striped')],[0,T('robot','blue')],[0,T('ball','green','mid','spotted')],[1,T('ball','red')],[2,T('star','purple')]];for(const n of [0,1,2])addCar(n).place(...bay(fleet[n]??({at:n} as Car)));for(const [n,t] of load){const i=new Item(stage,t);i.show=1;fleet[n]!.take(i);}
  const l=[T('car','orange'),T('ball','blue','mid','striped'),T('robot','red'),T('box','green'),T('truck','yellow')],s=stage.L.five;yard=l.map((t,n)=>{const i=new Item(stage,t);i.show=1;i.home=s[n];i.place(s[n][0],s[n][1]);return i;});
}
function home(){run++;tweens.clear();audio.stop();audio.winch(0);hint=false;job=undefined;phase='none';busy=true;pointer=-1;party=0;lifting=false;pose='idle';stage.clearBits();crane.twist=0;Object.assign(crane,{z:REST,load:0,steady:false});clear();show('title');scene();}
/* ---- menü ---- */
const radios=(id:string,list:[string,string,boolean][],set:(i:number)=>void)=>$(id).replaceChildren(...list.map(([k,text,on],i)=>{const b=document.createElement('button');b.id=k;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(on));b.textContent=text;b.onclick=()=>{set(i);keep();audio.unlock();audio.play('tap');menu();$(k).focus({preventScroll:true});};return b;}));
function menu(){
  radios('levels',LEVELS.map(l=>['level-'+l.level,l.name,l.level===store.level]),i=>{store.level=LEVELS[i].level;});LEVELS.forEach((l,i)=>{const e=document.createElement('small');e.textContent=l.note;$('levels').children[i].append(e);});
  radios('players',[['one','1 player',!store.teams],['two','2 teams',store.teams]],i=>{store.teams=i===1;});$('quality').textContent=`Graphics: ${store.quality}`;$('mode').setAttribute('aria-pressed',String(store.listen));
}
async function quality(low:boolean){if(!stage||stage.low===low)return;stage.thrifty(low);await stage.scenery(stage.name,n=>art(n)).catch(()=>{});layout();}
$('quality').onclick=()=>{store.quality=store.quality==='auto'?'high':store.quality==='high'?'low':'auto';if(store.quality==='auto')store.found='high';slow=frames=0;keep();audio.unlock();audio.play('tap');void quality(store.quality==='low');menu();};
$('play').onclick=()=>void begin();$('home').onclick=home;$('exit').onclick=home;$('again').onclick=()=>void begin();$('who').onclick=()=>{audio.unlock();void speak();};$<HTMLAnchorElement>('site').href=homeUrl(location.search);
$('mode').onclick=()=>{store.listen=!store.listen;keep();menu();audio.unlock();audio.play('tap');};
$('sound').onclick=()=>{store.sound=(store.sound===2?1:store.sound===1?0:2);keep();$('sound').dataset.level=String(store.sound);audio.unlock();audio.set(store.sound);audio.play('tap');if(!store.sound&&$('line').textContent==='Listen!')show_();};
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));document.addEventListener('contextmenu',e=>e.preventDefault());
/* ---- açılış ---- */
async function boot(){
  $('sound').dataset.level=String(store.sound);audio.set(store.sound);audio.onspeak=on=>{talking=on;};menu();const bad=(s:string)=>{$('loadnote').textContent=s;},bar=(k:number)=>{$('bar').style.width=4+k*96+'%';};
  if(!stage)return bad('This browser cannot show the game.');let ok:Course;
  try{stage.low=store.quality==='low'||store.quality==='auto'&&store.found==='low';if(stage.low)stage.thrifty(true);const [pool]=await Promise.all([loadLines(),stage.load(models)]);bar(.45);ok=courseOf(askLines(pool,{pattern:ALL}));}
  catch(e){console.warn(e);return bad('The game could not load. Please try again.');}
  if(LEVELS.some(l=>!enough(ok,l.level)))return bad('The sentences for this game are not ready yet.');
  $<HTMLImageElement>('logo').src=art('logo');$('face').style.backgroundImage=`url("${art('face')}")`;ring=stage.ring();ring.setEnabled(false);stage.light(0);course=ok;W=innerWidth;H=innerHeight;stage.use(layoutFor(W,H));crane.snap(2,2);scene();await relay(layoutFor(W,H));bar(1);show('title');layout();requestAnimationFrame(frame);const l=$('loading');l.style.opacity='0';setTimeout(()=>{l.hidden=true;},test?0:500);
}
const spotOf=(t:Item|Car)=>{if(t instanceof Car){const b=t.box();return{x:b.x,y:b.y};}const p=stage.at(t.x,t.y,t.tall*.5);return{x:p.x,y:p.y};};
if(test)(window as unknown as {crane:unknown}).crane={
  get state(){const l=phase==='pick'?yard.map(i=>fits(job!.order.want,i.toy)):phase==='put'?here().map(n=>n===job!.to):[];return{screen,busy,phase,at,total,text:job?now():'',to:job?.to,half:job?.half,tries,miss,team,hint,score,low:stage?.low,name:stage?.name,right:l.indexOf(true),wrong:l.flatMap((r,i)=>r?[]:[i]),loaded:fleet.map(c=>c?.items.length??0),aim:aim?(phase==='pick'?yard.indexOf(aim as Item):here().indexOf((aim as Car).at)):-1,missing:audio.missing,ready:!!man&&slide>=1,fps:stage?.engine.getFps()};},
  /** Seçeneklerin ekrandaki yeri: 'pick' adımında eşyalar, 'put' adımında araçlar */
  spots(){return phase==='pick'?yard.map(spotOf):here().map(n=>spotOf(fleet[n]!));},
  boxes(){return[...yard.map(i=>{const a=stage.at(i.x,i.y,0),b=stage.at(i.x,i.y,i.tall);return{x:a.x,y0:b.y,y1:a.y,w:i.k*a.k};})];},stage,crane
};
void boot();
