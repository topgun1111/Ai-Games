import {LEVELS,PATTERNS,courseOf,extraWord,goodStart,levelOf,mixed,nextWord,pictures,plan,points,smallFirst,tripLength,wayOf,type Course,type Level,type Mark,type Task,type Way,type Words} from './rules';
import {homeUrl,storeKey} from '../../engine/world';
import {askLines,loadLines,nearLines,POOL_PICTURE,type LinePool,type PoolLine} from '../../engine/world-bank';
import {loadPictures,type WordPictures} from '../../engine/pictures';
import {STEP,Stage,type Bit,type Light,type Meta} from './stage';
import {CAR,GAP,HEAD,PASS,REAR,ROW,VAN,arrange,best,wagonWidth,type Yard} from './yard';
import {TrainAudio} from './audio';
import meta from './img/rail.json';
const imgs=import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const files=Object.fromEntries(Object.entries(imgs).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=new TrainAudio(),query=new URLSearchParams(location.search),test=query.has('test'),FAST=test?.15:1;
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms*FAST));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---- ayarlar (yalnız bu cihazda; öğrenci bilgisi yok) ---- */
const KEY=storeKey('sentence-train'),store={level:1 as Level,listen:false,sound:2 as 0|1|2,teams:false,quality:'auto' as 'auto'|'high'|'low',found:'high' as 'high'|'low',best:0};
try{Object.assign(store,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'end';
/** Bir vagon. x, y dünya biriminde sol alt uç; home: yan hattaki yeri */
interface Car{id:number;word:string;comma:boolean;w:number;color:string;x:number;y:number;home:{x:number;y:number};on:boolean;/** 1: kendi başına uçuyor */fly:number;rot:number;hop:number;lit:boolean;a:number;drag:boolean;pic?:HTMLCanvasElement;key?:string}
interface Rider{toy:string;x:number;y:number;k:number;seat:number;hop:number;stop:number;task?:Task;gold?:boolean;team?:number}
const NAMES=['Red team','Blue team'],TOYS=['bear','duck','bunny','robot','fox','frog','penguin','owl','cat','elephant'];
const ROUTE=['village','farm','forest','river','mountains','autumn','seaside','city','finale'],ROUTE10=['village','farm','forest','river','mountains','forest','autumn','seaside','river','city','finale'];
let screen:Screen='title',run=0,busy=true,course:Course={1:[],2:[],3:[]},pool:LinePool,words:Words=new Map(),picOf=new Map<string,string>(),lineOf=new Map<string,PoolLine>();
let tasks:Task[]=[],at=0,score:Mark[]=[],tries=0,team=0,total=8,hint=false,cars:Car[]=[],later:Car[]=[],train:Car[]=[],yard:Yard,nextYard:Yard|undefined,riders:Rider[]=[],waiting:Rider[]=[];
const now=()=>tasks[at];
/** Lokomotif: dünyadaki yeri, hızı; van: bekçi vagonunun dünyadaki yeri */
const eng={x:0,v:0,shake:0,pose:'idle' as 'idle'|'happy'|'oops',smoke:0,puffs:0};
const van={x:0,y:0,jolt:0,fly:0};
let mode:'yard'|'ride'='yard',look={off:0,s:50,by:400},goal={off:0,s:50,by:400},lineS=1,talking=false,blink=2,cur=-1,keyed=false,drag:{car:Car;dx:number;dy:number;at:number}|null=null,reading:{marks:number[];t:number;k:number;cars:Car[]}|null=null,rush=1,fire=0,yardsVersion=0;
const stage=(()=>{try{return new Stage($<HTMLCanvasElement>('stage'),files,meta as unknown as Meta);}catch{return null;}})()!;
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,back=(k:number)=>1+2.4*Math.pow(k-1,3)+1.4*Math.pow(k-1,2),flat=(k:number)=>k;
function tween(ms:number,f:(k:number)=>void,ease=smooth){return new Promise<void>(ok=>{let a=0;const T=Math.max(1,ms*FAST*(calm?.6:1)),g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
/* ---- ölçü ve yerleşim ---- */
let W=0,H=0,portrait=false,cardEnd=100;
const pen=document.createElement('canvas').getContext('2d')!,FONT=(px:number)=>`700 ${px}px Andika,Verdana,sans-serif`;
const textWidth=(t:string)=>{pen.font=FONT(100);return pen.measureText(t).width/100;};
const widthOf=(word:string,comma:boolean)=>wagonWidth(textWidth(word+(comma?',':'')));
/** Bu ekranda okunur büyüklükte kurulabilen cümle */
function fits(t:Task){const w=t.ways[0].words.map((x,i)=>widthOf(x,t.ways[0].comma[i]));if(store.level===3)w.push(2.6);return best(w,w,W,H,topOf(true)).font>=(Math.min(W,H)<380?18.5:19.5);}
/** Kartın altı: manzara burada başlar. */
const topOf=(plain=false)=>{const rough=portrait?Math.max(66,H*.078)+Math.max(76,W*.24):H<521?66:H*.135;return plain||$('card').hidden?rough:portrait?cardEnd:Math.max(rough,Math.min(cardEnd,H*.24));};
/** Panodaki resimler karta sığacak kadar küçülür. */
let picSize=60,picRoom=400;
function sizePics(){const n=Math.max(1,$('pics').children.length);document.documentElement.style.setProperty('--pic',Math.min(picSize,picRoom/(n*1.12+.1))+'px');}
const seatPx=()=>Math.max(24,Math.min(116,H*.053,W*.034));
function layout(){
  if(!stage)return;W=innerWidth;H=innerHeight;portrait=W/H<1.02;let dpr=Math.min(devicePixelRatio||1,stage.low?1.25:2.5);dpr=Math.min(dpr,Math.sqrt((stage.low?1.1e6:3.7e6)/(W*H)));if(stage.c.width!==Math.round(W*dpr)||stage.c.height!==Math.round(H*dpr)||stage.dpr!==dpr)stage.size(W,H,dpr);
  const root=document.documentElement.style,card=$('card').style,big=Math.min(W/1366,H/768),round=Math.round(Math.max(H<520?40:46,Math.min(150,48*big)));root.setProperty('--round',round+'px');
  const grown=portrait||H<521||W<900?1:Math.max(1,Math.min(1.75,big*1.13));for(const i of ['menu','end'])$(i).style.setProperty('zoom',String(grown));
  if(portrait){
    const line=Math.max(17,Math.min(30,W*.05)),pic=Math.max(46,Math.min(92,W*.142));root.setProperty('--line',line+'px');root.setProperty('--face',Math.max(56,pic*1.08)+'px');picSize=pic;picRoom=W-32-30-Math.max(56,pic*1.08)-line*.8;root.setProperty('--gosize',Math.max(22,W*.066)+'px');root.setProperty('--seat',Math.min(44,(W-150)/total-3)+'px');
    Object.assign(card,{left:'16px',right:'16px',width:'auto',top:Math.max(70,H*.082)+'px',bottom:'auto',transform:'none'});
  }else{
    const seat=seatPx(),line=Math.max(15,Math.min(84,W*.0195,H*.037)),pic=Math.max(42,Math.min(224,H*.1,W*.075));root.setProperty('--line',line+'px');root.setProperty('--face',Math.max(46,pic*1.05)+'px');const wide=Math.round(W-round*2-(store.teams?round*6.4:total*(seat+3)+30)-round*.5-72);picSize=pic;picRoom=(wide-pic*1.05-40)*.66;root.setProperty('--gosize',Math.max(20,Math.min(112,H*.05))+'px');root.setProperty('--seat',seat+'px');
    Object.assign(card,{left:Math.round(round*1.2+(H<520?20:26))+'px',right:'auto',width:'max-content',maxWidth:wide+'px',top:H<520?'9px':'14px',bottom:'auto',transform:'none'});
  }
  if(screen==='end')Object.assign(card,{left:'50%',right:'auto',top:'auto',bottom:'14px',width:'max-content',maxWidth:'calc(100vw - 34px)',transform:'translateX(-50%)'});
  sizePics();const r=$('card').getBoundingClientRect();cardEnd=r.height?r.bottom+8:Math.max(64,H*.075)+80;
  replan();
}
/** Durağın düzenini ekrana göre yeniden kurar. */
function replan(snap=true){
  if(screen==='title'){titleView();snapLook();return;}
  if(screen==='end'){endView();snapLook();return;}
  if(!now())return;yard=yardFor(at,cars);seat(cars,yard);if(nextYard&&later.length){nextYard=yardFor(at+1,later);seat(later,nextYard);}
  yardsVersion++;if(mode==='yard'){eng.x=yard.engine;aim();if(snap){settle(true);snapLook();}}else rideView();
}
function yardFor(i:number,list:Car[]):Yard{const t=tasks[i],order=t.ways[0].words.map((w,k)=>widthOf(w,t.ways[0].comma[k]));return arrange(order,list.map(c=>c.w),W,H,topOf(),-i*STEP);}
function seat(list:Car[],y:Yard){list.forEach((c,i)=>{c.home=y.homes[i];if(!c.on&&!c.drag&&!c.fly){c.x=c.home.x;c.y=c.home.y;}});}
/** Yardın kamerası: lokomotife göre uzaklık olarak tutulur, yolda da aynı değer yumuşakça değişir. */
function aim(y=yard){goal={off:y.mid-y.engine,s:y.unit,by:y.by};}
const snapLook=()=>{look={...goal};};
/** Trendeki vagonların bulunması gereken yerler; gap: araya girecek vagonun yeri */
function slots(gap=-1,gapW=0):{cars:{x:number;y:number}[];van:{x:number;y:number};free:{x:number;y:number}|null}{
  if(mode==='ride'){let x=eng.x+HEAD;const l=train.map(c=>{const p={x,y:0};x+=c.w+GAP;return p;});return{cars:l,van:{x,y:0},free:null};}
  const ws=train.map(c=>c.w);if(gap>=0)ws.splice(gap,0,gapW);const need=now()?now().ways[0].words.length:0,open=gap<0&&!busy&&ws.length<need;if(open)ws.push(1.35);const p=yard.place(ws),l=p.cars.slice(0,ws.length),free=gap>=0?l.splice(gap,1)[0]:open?l.pop()!:null;return{cars:l,van:p.van,free};
}
/** Vagonlar yerlerine kayar. */
let target:ReturnType<typeof slots>={cars:[],van:{x:0,y:0},free:null};
function settle(now_:boolean,dt=0){
  target=slots(drag&&drag.at>=0?drag.at:-1,drag?.car.w??0);const k=now_?1:1-Math.exp(-dt*(mode==='ride'?16:11)/FAST);
  train.forEach((c,i)=>{if(c.fly||c.drag)return;const p=target.cars[i];if(!p)return;if(Math.abs(p.y-c.y)>.5&&!now_&&mode==='yard'){void leap(c,p.x,p.y,260);return;}c.x+=(p.x-c.x)*k;c.y+=(p.y-c.y)*k;});
  if(!van.fly){if(Math.abs(target.van.y-van.y)>.5&&!now_)void vanLeap();else{van.x+=(target.van.x-van.x)*k;van.y+=(target.van.y-van.y)*k;}}
}
async function vanLeap(){van.fly=1;const a={x:van.x,y:van.y};await tween(360,k=>{const t=target.van;van.x=a.x+(t.x-a.x)*k;van.y=a.y+(t.y-a.y)*k+Math.sin(k*Math.PI)*1.1;});van.fly=0;van.jolt=1;}
/** Vagon yay çizerek bir yere uçar. to verilmezse trendeki yerine gider (yer değişse de bulur). */
async function leap(c:Car,x?:number,y?:number,ms=380,high=1.5){
  c.fly=1;const a={x:c.x,y:c.y};await tween(ms,k=>{const i=train.indexOf(c),t=x===undefined?target.cars[i]??c.home:{x,y:y!},e=i>=0&&x!==undefined&&target.cars[i]?target.cars[i]:t;c.x=a.x+(e.x-a.x)*k;c.y=a.y+(e.y-a.y)*k+Math.sin(k*Math.PI)*high;c.rot=calm?0:Math.sin(k*Math.PI)*-.10;});c.fly=0;c.rot=0;
}
/* ---- parçacıklar ---- */
const rnd=(a:number,b:number)=>a+Math.random()*(b-a),PAPER=['#F06A7A','#FFD35A','#5BA8E8','#7CC96B','#FFFFFF'];
const bit=(b:Partial<Bit>&{kind:Bit['kind'];x:number;y:number})=>{if(stage.bits.length<240)stage.bits.push({vx:0,vy:0,g:0,r:.2,grow:0,rot:rnd(0,6),vr:0,life:1,age:0,color:'#fff',...b});};
function dust(x:number,y:number,n=6){if(!calm)for(let i=0;i<n;i++)bit({kind:'dust',x:x+rnd(-.4,.4),y:y+rnd(-.1,.1),vx:rnd(-1.2,1.2),vy:rnd(.1,.7),r:rnd(.18,.36),grow:.7,life:rnd(.35,.7),color:'rgba(255,250,236,.8)'});}
function stars(x:number,y:number,n=14){if(!calm)for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(1.5,5);bit({kind:'star',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v+2.5,g:8,r:rnd(.1,.22),vr:rnd(-6,6),life:rnd(.5,1.2),color:PAPER[i%2]});}}
function smoke(big=1,n=1){for(let i=0;i<n;i++)bit({kind:'puff',x:eng.x-1.62+rnd(-.05,.05),y:3.0+eng.shake,vx:rnd(-.1,.5)+eng.v*-.12,vy:rnd(1.2,1.9)*big,r:.16*big,grow:.36*big,drag:.9,vr:rnd(-.6,.6),rot:rnd(-.4,.4),life:rnd(1.4,2.3)});}
/* ---- konuşma ---- */
const say=(t:string)=>audio.say(t);
async function speak(){const t=screen==='end'?lastTold:now()?.text;if(!t||screen==='title')return;$('who').classList.add('on');await say(t);$('who').classList.remove('on');}
let lastTold:string|undefined;
/* ---- çizim döngüsü ---- */
const LIGHT:[number,Light][]=[
  [0,{sky:['#7cc3ec','#b9e0f2','#ffe9cf'],all:[255,250,240],dark:0}],[.35,{sky:['#5fb2ec','#9bd4f5','#d9f0fa'],all:[255,255,255],dark:0}],[.62,{sky:['#66b1e6','#a9d7ee','#fff0d2'],all:[255,251,238],dark:0}],
  [.78,{sky:['#6f9bd8','#f3bf9c','#ffdfae'],all:[255,238,212],dark:0}],[.87,{sky:['#3c3a86','#9a5fa0','#f49a7c'],all:[255,255,255],dark:.62}],[1,{sky:['#101a4e','#2b3a86','#6a5aa8'],all:[255,255,255],dark:.9}]];
function lightAt(k:number):[Light,Light,number]{for(let i=1;i<LIGHT.length;i++)if(k<=LIGHT[i][0]){const a=LIGHT[i-1],b=LIGHT[i];return[a[1],b[1],Math.max(0,(k-a[0])/(b[0]-a[0]))];}const l=LIGHT[LIGHT.length-1][1];return[l,l,0];}
const INK='#1c2b28';
/** Vagonun yazılı resmi; büyüklük değişince yeniden hazırlanır. */
function pictureOf(c:Car){const ppu=Math.min(150,Math.ceil(Math.max(stage.cam.s,goal.s)*stage.dpr/6)*6),key=[c.word,c.comma,c.color,c.lit,ppu,stage.low].join('|');if(c.key!==key||!c.pic){c.pic=stage.wagon(c.color,c.w,c.word+(c.comma?',':''),ppu,FONT(CAR.font*ppu),INK,c.lit);c.key=key;}return{pic:c.pic,ppu};}
function drawCar(c:Car,t:number){
  const {pic,ppu}=pictureOf(c),y=c.y+Math.sin(c.hop*Math.PI)*.55,sy=1+Math.sin(c.hop*Math.PI)*.05,own=mode==='ride'&&c.on?-eng.x/.3:-(c.x)/.3*.9;
  if(c.fly||c.drag||c.hop>0)shade(c.x+c.w/2,Math.min(c.y,c.drag?c.y-.6:c.y),c.w,.5);
  if(c.drag||c===picked()||c.lit&&false)halo(c,'rgba(255,255,255,.95)',.10);if(hint&&!busy&&c===hinted())halo(c,`rgba(255,205,40,${.65+.35*Math.sin(t*6)})`,.16+.05*Math.sin(t*6));
  stage.bitmap(pic,c.x,y,ppu,{rot:c.rot,sy,a:c.a});
  for(const x of [CAR.wheel,c.w-CAR.wheel]){const r=c.rot,cx=c.w/2-.0;stage.put('wheel_s',c.x+.178+cx+(x-cx)*Math.cos(r),y+.232+(cx-x)*Math.sin(r),{k:.295/.38,rot:own,a:c.a});}
}
/** Seçilen vagonun çevresindeki parlak çizgi */
function halo(c:Car,color:string,m:number){const g=stage.g,s=stage.cam.s*stage.dpr,x=(stage.sx(c.x+.2))*stage.dpr-m*s,y=stage.sy(c.y+1.62)*stage.dpr-m*s,w=c.w*s+2*m*s,h=1.36*s+2*m*s,r=.2*s;g.setTransform(1,0,0,1,0,0);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.lineWidth=.17*s;g.strokeStyle=color;g.stroke();}
function shade(x:number,y:number,w:number,a:number){const g=stage.g,s=stage.cam.s*stage.dpr;g.setTransform(1,0,0,.22,stage.sx(x)*stage.dpr,stage.sy(y-.05)*stage.dpr);const l=g.createRadialGradient(0,0,0,0,0,w*.6*s);l.addColorStop(0,`rgba(20,40,30,${a*.6})`);l.addColorStop(1,'rgba(20,40,30,0)');g.fillStyle=l;g.fillRect(-w*s,-w*s,w*2*s,w*2*s);}
function drawEngine(t:number){
  const run=eng.v>.05,y=eng.shake+(run?Math.abs(Math.sin(eng.x*2.2))*.03:Math.sin(t*5)*.008),x=eng.x,rot=-eng.x;stage.put('engine',x,y);
  const wheel=(wx:number,r:number,n:string,k:number)=>stage.put(n,x+wx+.178,r*.94-.62*.356+y*.3,{k,rot:rot/r});
  wheel(-1.62,.34,'wheel_s',.34/.38);wheel(1.5,.34,'wheel_s',.34/.38);wheel(-.62,.55,'wheel_b',1);wheel(.62,.55,'wheel_b',1);
  // Biyel kolu: iki büyük tekerleği birlikte çevirir.
  const g=stage.g,s=stage.cam.s*stage.dpr,a=rot/.55,ax=Math.cos(a)*.26,ay=-Math.sin(a)*.26,cy=.55*.94-.62*.356-.03+ay,p=(wx:number,wy:number)=>[stage.sx(x+wx)*stage.dpr,stage.sy(wy)*stage.dpr] as const;g.setTransform(1,0,0,1,0,0);g.lineCap='round';
  for(const [col,lw,o] of [['#39424f',.17,0],['#aeb9c6',.12,0],['#e6edf4',.04,.025]] as const){g.strokeStyle=col;g.lineWidth=lw*s;g.beginPath();g.moveTo(...p(-.62+.2+ax,cy+o));g.lineTo(...p(.62+.2+ax,cy+o));g.moveTo(...p(-.62+.2+ax,cy+o));g.lineTo(...p(-1.22,.40+o));g.stroke();}
  const m=eng.pose!=='idle'?eng.pose:talking&&Math.floor(t*4.6)%2===0?'talk':blink<.14?'blink':'idle';stage.put('driver_'+m,x,y+(eng.pose==='happy'?Math.abs(Math.sin(t*8))*.07:Math.sin(t*2.2)*.012));
}
/** Vagondaki koltuk: önde beş, arkada beş yolcu */
const seatAt=(i:number)=>i<5?{x:.52+i*.49,y:.74}:{x:.28+(i-5)*.49,y:1.10};
let vanK=1;
function drawVan(t:number){
  const K=vanK;
  const j=Math.sin(van.jolt*Math.PI*3)*van.jolt*.08,y=van.y+Math.abs(j)+(eng.v>.05&&mode==='ride'?Math.abs(Math.sin(eng.x*2.6+1))*.03:0),x=van.x+j;stage.put('van_b',x,y,{k:K});
  const aboard=riders.filter(r=>r.seat>=0).sort((a,b)=>b.seat-a.seat);for(const r of aboard){const s=seatAt(r.seat);stage.put('toy_'+r.toy,x+(s.x+.05)*K,y+s.y*K+Math.abs(Math.sin(t*(eng.pose==='happy'?9:2.4)+r.seat*1.3))*(eng.pose==='happy'?.12:.025)+Math.sin(r.hop*Math.PI)*.4,{k:.72*K});}
  stage.put('van_f',x,y,{k:K});for(const wx of [.62,VAN-.62])stage.put('wheel_s',x+(wx+.178)*K,y+(.36-.22)*K,{k:K,rot:mode==='ride'?-eng.x/.38:-van.x/.38});
  const task=now(),end=task?.end??'.';if(screen==='title'||mode==='ride'&&!train.length)return;const g=stage.g,s=stage.cam.s*stage.dpr*K,bx=stage.sx(x+(VAN/2+.21)*K)*stage.dpr,by=stage.sy(y+(.94-.75*.356)*K)*stage.dpr;g.setTransform(1,0,0,1,bx,by);g.fillStyle=INK;if(end==='.'){g.beginPath();g.arc(0,.06*s,.115*s,0,7);g.fill();}else{g.font=FONT(.82*s);g.textAlign='center';g.textBaseline='alphabetic';g.fillText('?',0,.27*s);}
}
/** Bağlantılar: aynı sırada kanca; sıra değişince alttaki vagonların arkasından inen zincir (cümle orada sürer). row<0: yalnız kancalar */
function drawChain(row:number){
  if(mode!=='yard'||screen!=='play')return;const all=[...train.filter(c=>!c.fly&&!c.drag).map(c=>({x:c.x,y:c.y,w:c.w})),...van.fly?[]:[{x:van.x,y:van.y,w:VAN}]];
  for(let i=1;i<all.length;i++){const a=all[i-1],b=all[i];if(Math.abs(a.y-b.y)<.4){if(row<0&&Math.abs(b.x-a.x-a.w-GAP)<.5&&b.y===a.y)stage.put('hook',(a.x+a.w+b.x)/2+.13,a.y+.26);continue;}
    if(Math.abs(a.y+row*ROW)>.4)continue;const x0=a.x+a.w+.42,y0=a.y+.24,x1=b.x+.02,y1=b.y+.34,my=a.y-.52,R=.34,pts:[number,number][]=[[x0-.22,y0],[x0,y0-.1]];
    for(let k=0;k<=4;k++){const q=k/4*Math.PI/2;pts.push([x0-R+Math.cos(q)*R,my+R-Math.sin(q)*R]);}for(let k=0;k<=4;k++){const q=k/4*Math.PI/2;pts.push([x1+R-Math.sin(q)*R,my-R+Math.cos(q)*R]);}pts.push([x1,y1+.12],[x1+.16,y1]);
    const g=stage.g,s=stage.cam.s*stage.dpr;g.setTransform(1,0,0,1,0,0);g.lineJoin=g.lineCap='round';for(const [c,w,o] of [['rgba(20,36,30,.35)',.2,-.07],['#6d4a12',.17,0],['#f2b93a',.1,.012],['#fff0b8',.03,.035]] as const){g.strokeStyle=c;g.lineWidth=w*s;g.beginPath();pts.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](stage.sx(x)*stage.dpr,stage.sy(y+o)*stage.dpr));g.stroke();}
  }
}
const smoothstep=(k:number)=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k);};
/** Yan hatlar ve alt sıraların rayları (durağa bağlı, duran karede saklanır) */
function tracks(g:CanvasRenderingContext2D){
  const s=stage.cam.s,l=stage.cam.x-W/2/s-1,r=stage.cam.x+W/2/s+1;
  for(let i=0;i<stage.route.length-1;i++){const n=SEAM[stage.route[i]];if(n&&Math.abs(-i*STEP-STEP/2-stage.cam.x)<W/2/s+9){if(n==='bridge')stage.big('bridge_b',-i*STEP-STEP/2,0,g);}}
  stage.track(l,r,0,g);for(const y of screen==='play'?[yard,...nextYard?[nextYard]:[]]:[]){for(let k=1;k<y.rows;k++)stage.track(y.left,y.right,-k*ROW,g);for(const h of y.sidings){stage.track(h.a,h.b,h.y,g);stage.put('buffer',h.a-.05,h.y,{},g);stage.put('buffer',h.b+.05,h.y,{},g);}}
}
const SEAM:Record<string,'tunnel'|'bridge'>={forest:'tunnel',river:'bridge',autumn:'tunnel'};
/** Peronda bekleyen yolcular */
function drawWaiting(t:number){for(const r of waiting)if(r.seat<0){const wave=Math.abs(Math.sin(t*2.6+r.stop));stage.put('toy_'+r.toy,r.x,r.y+(r.hop>0?0:wave*.10)+(screen==='end'?Math.abs(Math.sin(t*6+r.stop*1.7))*.42*party:0),{k:r.k,rot:screen==='end'?0:Math.sin(t*2.6+r.stop)*.035});}}
let party=0;
function skyThings(t:number){
  const c=stage.cam,far=(x:number,p:number,span:number)=>{const v=(x-c.x*p)%span;return c.x+(v<0?v+span:v)-span/2;},span=Math.max(44,W/c.s+12),k=(y:number)=>y;if(night<.5)for(const [n,x,y,q,p] of [['cloud_a',3,9.6,.8,.12],['cloud_b',15,11.4,.72,.09],['cloud_b',27,8.9,.6,.14],['cloud_a',37,12.2,.6,.08]] as const)stage.put(n,far(x+t*.16,p,span),k(y),{k:q,a:.96-night*1.5});
  const i=Math.round(-c.x/STEP);if(['autumn','seaside','farm'].includes(stage.route[Math.max(0,i)]??'')&&night<.1){stage.put('balloon_a',-i*STEP-6.2+Math.sin(t*.21)*.7,9.4+Math.sin(t*.5)*.3,{k:.8});stage.put('balloon_b',-i*STEP+8.6+Math.sin(t*.17+2)*.8,10.2+Math.sin(t*.43+1)*.35,{k:.6});}
}
let night=0,before=0,slow=0,frames=0,still=0,lastCam='';
function frame(ms:number){
  requestAnimationFrame(frame);const real=Math.min(.34,(ms-before)/1000||.016),t=ms/1000,cam=stage.cam;before=ms;if(document.hidden)return;
  // Çok yavaş tahtada hareket ağır çekime dönmesin: uzun kare küçük adımlara bölünür, resim bir kez çizilir.
  const steps=Math.max(1,Math.ceil(real/.05)),dt=real/steps*rush;for(let n=0;n<steps;n++){
  for(const f of [...tweens])f(dt);blink-=dt;if(blink<0)blink=rnd(2.2,4.6);
  if(mode==='ride')drive(dt);audio.roll(mode==='ride'?eng.v/7:0);
  if(yard&&screen!=='end')settle(false,dt);for(const c of [...cars,...later])if(c.hop>0)c.hop=Math.max(0,c.hop-dt*2.8);for(const r of riders)if(r.hop>0)r.hop=Math.max(0,r.hop-dt*2.4);van.jolt=Math.max(0,van.jolt-dt*2.2);read(dt);{const k=mode==='yard'&&screen==='play'&&yard?.rows>1?.83:1;vanK+=(k-vanK)*(1-Math.exp(-dt*6/FAST));}
  const k=calm?1:1-Math.exp(-dt*lineS*2.6/FAST);look.off+=(goal.off-look.off)*k;look.s+=(goal.s-look.s)*k;look.by+=(goal.by-look.by)*k;if(Math.abs(goal.s-look.s)<.02&&Math.abs(goal.by-look.by)<.1&&Math.abs(goal.off-look.off)<.002)look={...goal};
  cam.x=eng.x+look.off;cam.s=look.s;cam.by=look.by;if(mode==='yard'&&screen==='play')cam.x=yard.engine+look.off;
  eng.smoke-=dt*(mode==='ride'?1+eng.v*.75:.42);if(eng.smoke<0){eng.smoke=.42;if(!calm||mode==='ride')smoke(mode==='ride'?1.15:.72);if(mode==='ride'&&eng.v<3)audio.play('chuff',.35,.9+Math.random()*.2);}
  stage.step(dt);works(dt);}
  /* --- kare --- */
  const N=Math.max(1,stage.route.length-1),[a,b,q]=lightAt(Math.max(0,Math.min(1,-cam.x/STEP/N)));night=a.dark+(b.dark-a.dark)*q;stage.sky(a,b,q,t);skyThings(t);
  const id=[cam.x,cam.s,cam.by].map(v=>v.toFixed(3)).join();still=id===lastCam?still+1:0;lastCam=id;stage.land(still>2,yardsVersion+screen,tracks);
  for(let i=0;i<stage.route.length-1;i++)if(SEAM[stage.route[i]]==='tunnel')stage.big('tunnel_b',-i*STEP-STEP/2,0);
  drawWaiting(t);const all=[...later,...cars].filter(c=>!c.drag),deep=(c:Car)=>-c.y*1000+(c.fly?-.1:0);
  // Arkadaki sıra önce; aynı sırada sağdaki önce, çünkü soldaki vagon onun önündedir.
  const parts:{y:number;x:number;draw:()=>void}[]=all.map(c=>({y:c.fly?c.y-2.2:c.y,x:c.x,draw:()=>drawCar(c,t)}));if(target.free&&!busy&&screen==='play'&&train.length<now().ways[0].words.length)ghost(target.free,t);
  parts.push({y:van.fly?van.y-2.2:van.y,x:van.x,draw:()=>drawVan(t)},{y:0,x:eng.x,draw:()=>drawEngine(t)});void deep;for(let r=0;r<(yard?.rows??1)-1;r++)parts.push({y:-r*ROW-.6,x:0,draw:()=>drawChain(r)});parts.sort((p,q)=>q.y-p.y||q.x-p.x);for(const p of parts)p.draw();drawChain(-1);
  for(let i=0;i<stage.route.length-1;i++){const n=SEAM[stage.route[i]],x=-i*STEP-STEP/2;if(n)stage.big(n+'_f',x,0);}
  for(const r of riders)if(r.seat<0&&r.hop<0)stage.put('toy_'+r.toy,r.x,r.y,{k:r.k});
  stage.drawBits(true);stage.drawBits(false);if(drag)drawCar(drag.car,t);stage.tint(a,b,q);
  const go=$('go');if(!go.hidden&&yard){const w=go.offsetWidth,h=go.offsetHeight,x=stage.sx(yard.goAt.x),y=stage.sy(yard.goAt.y);go.style.left=Math.max(12,Math.min(W-w-12,x-w/2))+'px';go.style.top=Math.max(cardEnd,Math.min(H-h-14,y-h/2))+'px';}
  // Oto kalite: ilk saniyelerden sonra sürekli yavaşsa küçük görsellere geçilir.
  if(!stage.low&&!test){frames++;if(frames>90){slow=Math.max(0,slow+(real>.042?1:-1.2));if(slow>70&&store.quality==='auto'){store.found='low';keep();void quality(true);}}}
}
/** Sıradaki boş yer: rayın üstünde kesik çizgili vagon izi */
function ghost(p:{x:number;y:number},t:number){const g=stage.g,s=stage.cam.s*stage.dpr,x=stage.sx(p.x+.2)*stage.dpr,y=stage.sy(p.y+1.55)*stage.dpr,w=1.25*s,h=1.25*s,r=.16*s;g.setTransform(1,0,0,1,0,0);g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fillStyle=`rgba(255,255,255,${.22+.10*Math.sin(t*4)})`;g.fill();g.setLineDash([.2*s,.14*s]);g.lineWidth=.08*s;g.strokeStyle='rgba(255,255,255,.95)';g.stroke();g.setLineDash([]);}
/* ---- cümleyi okurken vagonlar sırayla hoplar ---- */
function read(dt:number){
  const r=reading;if(!r||r.t<0)return;r.t+=dt/rush;let k=-1;while(k+1<r.marks.length&&r.marks[k+1]<=r.t)k++;if(k===r.k)return;r.k=k;r.cars.forEach((c,i)=>{c.lit=i===k;});const c=r.cars[k];if(c){c.hop=1;dust(c.x+c.w/2,c.y,3);}[...$('line').children].forEach((e,i)=>e.classList.toggle('on',i===k));
}
/** Trendeki cümleyi okur; kaydı olmayan başka bir doğru dizilişte vagonların kelimeleri tek tek okunur. */
async function readTrain(id:number,way:Way,text:string|undefined){
  $('who').classList.add('on');if(text){
    const len=await audio.length(text),weight=way.words.map((w,i)=>1.6+w.length*.62+(way.comma[i]?1.8:0)),sum=weight.reduce((a,b)=>a+b,0);let s=0;const marks=weight.map(w=>{const m=.12+s/sum*(len-.1);s+=w;return m;});
    reading={marks,t:-1,k:-1,cars:[...train]};startRead=()=>{if(reading&&reading.t<0)reading.t=0;};const late=setTimeout(()=>startRead(),900);await say(text);clearTimeout(late);if(id!==run)return;await sleep(180);
  }else for(const c of [...train]){if(id!==run)return;c.lit=true;c.hop=1;await say(c.word);c.lit=false;}
  for(const c of train)c.lit=false;reading=null;[...$('line').children].forEach(e=>e.classList.remove('on'));$('who').classList.remove('on');
}
let startRead=()=>{};
/* ---- yolculuk ---- */
let ride={stop:0,pace:0,done:()=>{}};
/** Hız: okurken yavaş, sonra hızlı, durağa yaklaşınca fren. */
function drive(dt:number){
  const left=eng.x-ride.stop,d=dt/FAST;if(left<=.02){eng.x=ride.stop;eng.v=0;mode='yard';ride.done();return;}
  const want=Math.min(ride.pace,Math.sqrt(2*3.1*left)+.12);eng.v+=(want-eng.v)*(want<eng.v?Math.min(1,d*9):Math.min(1,d*1.5));eng.x-=Math.min(left,eng.v*d);
  if(left<10.5&&braking<1){braking=1;audio.play('brake',.6);const y=nextYard;if(y)goal={off:y.mid-y.engine,s:y.unit,by:y.by};else endView();lineS=1.05;}
  if(braking<1){const L=train.length?train[train.length-1].x+train[train.length-1].w+VAN+GAP-eng.x:VAN+HEAD,wide=(W/goal.s)-1.2;if(L+REAR<wide)goal.off=(L-REAR)/2;else if(reading&&reading.k>=0){const c=reading.cars[reading.k];goal.off=c.x+c.w/2-eng.x+.6;}else if(ride.pace>4)goal.off=L-wide/2+.5;else goal.off=-REAR+wide/2;}
}
let braking=0;
/** Yoldaki görüntü: sığıyorsa bütün tren, dar ekranda büyük vagonlar geçip gider. */
function rideView(){const L=train.reduce((n,c)=>n+c.w+GAP,HEAD)+VAN+REAR+1.4;goal.s=portrait?Math.min(W/7.4,H/13):Math.max(yard.unit*.8,Math.min(W/L,yard.unit*1.25,H/9));goal.by=H*(portrait?.66:H<521?.80:.77);}
function titleView(){const u=portrait?W/10.6:Math.min(W/25,H/12.5),m=$('menu').getBoundingClientRect(),y=portrait?Math.min(H*.62,(m.height?m.top:H*.66)-.75*u):H<521?H*.9:Math.min(H*.735,(m.height?m.top:H)-.62*u);goal={off:portrait?3.3:9.2,s:u,by:y};mode='ride';}
function endView(){const s=Math.min(W/(portrait?12.6:19),H/(portrait?17:11.6));goal={off:-(stage.route.length-1)*STEP-(portrait?0:0)-ride.stop,s,by:H*(portrait?.80:H<521?.93:.86)};}
/* ---- giriş ---- */
let serial=0;const make=(word:string,comma:boolean,color:string):Car=>({id:++serial,word,comma,w:widthOf(word,comma),color,x:0,y:0,home:{x:0,y:0},on:false,fly:0,rot:0,hop:0,lit:false,a:1,drag:false});
function dress(){
  stage.route=['village'];const five=['Put','the','words','in','order'],l=['red','blue','yellow','green','orange'];tasks=[];at=0;cars=five.map((w,i)=>make(w,false,l[i]));for(const c of cars)c.on=true;later=[];train=[...cars];waiting=[];eng.x=portrait?-2.2:-9.5;eng.v=0;eng.pose='idle';mode='ride';ride={stop:-1e9,pace:0,done:()=>{}};braking=1;nextYard=undefined;
  riders=TOYS.slice(0,7).map((toy,i)=>({toy,x:0,y:0,k:.72,seat:i,hop:0,stop:i}));stage.bits=[];target=slots();settle(true);yardsVersion++;
}
/* ---- ekranlar ---- */
function show(s:Screen){screen=s;for(const [id,on] of [['title',s==='title'],['top',s!=='title'],['card',false],['end',false],['go',false]] as const)$(id).hidden=!on;$('trip').hidden=store.teams||s==='end';$('teams').hidden=!store.teams||s==='end';document.body.dataset.team='';}
const note=(s:string,c='')=>{const n=$('note');n.textContent=s;n.className=c;};
const faces=new Map<string,string>();function faceOf(toy:string){let u=faces.get(toy);if(!u){u=stage.thumb('toy_'+toy,132,.62);faces.set(toy,u);}return u;}
const kind=(m:Mark|undefined)=>!m?'':m.team<0?'none':m.gold?'gold':'silver';
function trip(){
  $('trip').replaceChildren(...Array.from({length:total},(_,i)=>{const l=document.createElement('li'),m=score[i];if(i===score.length&&screen==='play')l.className='now';if(m){l.className=kind(m)+(i===score.length-1?' new':'');const g=new Image();g.src=faceOf(TOYS[i%TOYS.length]);g.alt=TOYS[i%TOYS.length]+(m.gold?', first try':'');l.append(g);}return l;}));if(!store.teams)return;
  document.querySelectorAll('#teams .team').forEach((e,i)=>{e.classList.toggle('on',i===team);const n=String(points(score,i)),b=e.querySelector('i')!;if(b.textContent!==n){b.textContent=n;if(n!=='0'){e.classList.remove('up');void (e as HTMLElement).offsetWidth;e.classList.add('up');}}});
  $('count').textContent=`${Math.min(score.length+1,total)}/${total}`;document.body.dataset.team=screen==='play'?['red','blue'][team]:'';
}
/* ---- resimli pano ---- */
let shown:{task:Task;pics:WordPictures}|undefined;const sheets=new Map<string,Promise<WordPictures>>();
const ARROW=(d:string)=>`<svg viewBox="0 0 24 24"><path d="${d==='left'?'M2 12 11 4v5h11v6H11v5z':'M22 12 13 4v5H2v6h11v5z'}"/></svg>`;
function picturesFor(t:Task):Promise<WordPictures>{
  let p=sheets.get(t.id);if(!p){const list=pictures(t).filter(x=>picOf.has(x.word)).map(x=>({id:x.word,en:x.word,tr:x.word,type:'noun',group:'',approved:true,picture:POOL_PICTURE+picOf.get(x.word)}));p=loadPictures([{grade:1,unit:1,pack:'train',words:list as never}]);sheets.set(t.id,p);}return p;
}
async function board(t:Task,open:boolean){
  const box=$('pics');box.replaceChildren();box.hidden=!open;if(!open)return;const list=pictures(t);box.setAttribute('aria-label',list.map(p=>words.get(p.word)??p.word).join(', '));
  const cells=list.map(p=>{const d=document.createElement('span');d.className='pic '+(p.mark??'')+(p.main?' main':'');if(p.word==='left'||p.word==='right')d.innerHTML=ARROW(p.word);if(p.mark)d.insertAdjacentHTML('beforeend',`<b><svg viewBox="0 0 24 24"><path d="${p.mark==='yes'?'m5 12 5 5 9-10':'M6 6l12 12M18 6 6 18'}"/></svg></b>`);return d;});box.append(...cells);sizePics();
  try{const pics=await picturesFor(t);if(now()!==t&&screen==='play')return;list.forEach((p,i)=>{const n=picOf.get(p.word);if(n){const mark=cells[i].querySelector('b');pics.show(cells[i],POOL_PICTURE+n);if(mark)cells[i].append(mark);}});}catch{/* resimsiz de oynanır */}
}
/** Cümle yalnız iki yanlıştan sonra ya da tren doğru olunca yazılır. */
function write(w:Way|undefined,end='.'){$('line').replaceChildren(...w?w.words.flatMap((x,i)=>{const s=document.createElement('span');s.textContent=x+(w.comma[i]?',':i===w.words.length-1?end:'');return i?[s]:[s];}):[]);[...$('line').children].forEach((e,i)=>{if(i)e.before(' ');});}
/* ---- oyun akışı ---- */
const COLORS=['red','blue','green','yellow','orange','purple'];
/** Renk adı taşıyan vagon o renktedir; böyle cümlelerde öteki vagonlar ahşap ve lacivert kalır, renk kafa karıştırmaz. */
function buildCars(t:Task):Car[]{
  const w=t.ways[0],list=w.words.map((x,i)=>({x,c:w.comma[i]}));if(store.level===3){const l=lineOf.get(t.id),e=l&&extraWord(t,nearLines(l,pool,8),words);if(e)list.push({x:e,c:false});}
  const paint=[...COLORS,'pink'],coloured=list.some(o=>['white','black','brown','grey',...paint].includes(o.x)),pick=Math.floor(Math.random()*6);
  const order=mixed(list.map((_,i)=>String(i)),{...t,ways:[{words:list.map((_,i)=>String(i)),comma:[]}]});
  return order.map((n,i)=>{const o=list[+n];return make(o.x,o.c,coloured?(paint.includes(o.x)?o.x:i%2?'navy':'wood'):COLORS[(i+pick)%6]);});
}
const spot=(i:number)=>({x:-i*STEP+2.9,y:2.22});
async function begin(){
  const id=++run;audio.unlock();audio.stop();tweens.clear();stage.bits=[];drag=null;reading=null;hint=false;score=[];tries=0;team=0;at=0;rush=1;party=0;fire=0;total=tripLength(store.teams);if(query.has('jobs'))total=+query.get('jobs')!;busy=true;cur=-1;mode='yard';
  let route=total===10?ROUTE10:total===8?ROUTE:[...ROUTE.slice(0,total),'finale'];screen='play';show('play');layoutCard();
  tasks=plan(course,store.level,total,fits);total=Math.min(total,tasks.length);route=route.slice(0,total).concat('finale');stage.route=route;stage.keep([route[0]]);void stage.need(route[1]);
  for(const t of tasks.slice(0,2))void picturesFor(t);void audio.prepare([...new Set(tasks.map(t=>t.pack))].filter(p=>p));
  const fresh=buildCars(now());for(const c of cars)c.on=false;const old=cars;train=[];later=[];cars=fresh;nextYard=undefined;riders=[];waiting=tasks.map((t,i)=>({toy:TOYS[i%TOYS.length],...spot(i),k:.95,seat:-1,hop:0,stop:i,task:t}));eng.pose='idle';eng.v=0;lineS=1;trip();
  $('card').hidden=false;write(undefined);note('');void board(now(),!store.listen||!store.sound);layout();void old;
  // Vagonlar gökten yan hatlara iner.
  busy=true;for(const c of cars){c.fly=1;c.y=c.home.y+14;}settle(true);snapLook();
  $('who').classList.add('on');void say('Put the words in order.').then(()=>$('who').classList.remove('on'));note(store.teams?`${NAMES[0]}, your turn!`:'Put the words in order.');
  await Promise.all(cars.map((c,i)=>sleep(140+i*90).then(()=>tween(420,k=>{c.y=c.home.y+14*(1-k);},k=>k*k)).then(()=>{c.fly=0;c.hop=.45;dust(c.x+c.w/2,c.y,5);audio.play('clank',.35,.9+Math.random()*.3);})));if(id!==run)return;
  await sleep(900);if(id===run)void ask(id);
}
/** Kart önce ölçülür ki plan doğru genişliği bilsin. */
function layoutCard(){$('card').hidden=true;W=innerWidth;H=innerHeight;portrait=W/H<1.02;}
async function ask(id:number){
  const t=now();tries=0;hint=false;busy=true;eng.pose='idle';team=store.teams?at%2:0;trip();cur=-1;
  if(store.teams){note(`${NAMES[team]}, your turn!`);await say(`${NAMES[team]}, your turn!`);if(id!==run)return;}
  busy=false;tell();if(store.listen||store.level===1)await speak();void t;
}
/** Kısa yönerge: duruma göre */
function tell(){
  if(busy)return;const t=now(),need=t.ways[0].words.length,full=train.length>=need;$('go').hidden=!full;
  if(full)note(train.length>need?'One wagon stays here!':'Ready? Tap Go!');
  else if(hint)note('Look for the shining wagon.');else if(!train.length)note(store.listen?'Listen and build the sentence.':store.level===1?'Listen and build the sentence.':at?'Tap the wagons in order.':'Tap the wagons in order. Tap the driver to listen.');
  else note(store.level===3&&train.length===need-1?'One wagon does not belong!':'');
}
const hinted=():Car|undefined=>{const n=nextWord(now(),train.map(c=>c.word));return n===undefined?undefined:cars.find(c=>!c.on&&c.word===n);};
const picked=()=>keyed?list()[cur]:undefined;
/** Klavye sırası: önce trendekiler, sonra yan hattakiler */
const list=()=>[...train,...cars.filter(c=>!c.on)];
async function couple(c:Car,i:number){
  const id=run;c.on=true;train.splice(i,0,c);yardsVersion+=0;target=slots();audio.play('roll',.5);tell();await leap(c);if(id!==run)return;
  audio.play('clank',.85,.94+Math.random()*.14);dust(c.x+.2,c.y,5);van.jolt=1;train.forEach((o,k)=>{if(!o.fly)o.hop=Math.max(o.hop,k===train.indexOf(c)?.55:.22);});
  if(busy)return;$('where').textContent=c.word;void say(c.word);if(train.length===now().ways[0].words.length&&tries===0&&!store.listen){eng.pose='happy';void sleep(700).then(()=>{if(!busy&&id===run)eng.pose='idle';});}
}
async function uncouple(c:Car,quiet=false){const i=train.indexOf(c);if(i>=0)train.splice(i,1);c.on=false;if(!quiet)audio.play('unhook',.7);tell();await leap(c,c.home.x,c.home.y,380,1.2);dust(c.x+c.w/2,c.y,4);}
/** Yolla: diziliş denetlenir. */
async function go(){
  if(busy||!now()||train.length<now().ways[0].words.length)return;const id=run,t=now(),order=train.map(c=>c.word),way=wayOf(t,order);busy=true;drag=null;keyed=false;$('go').hidden=true;audio.stop();$('stage').focus({preventScroll:true});if(way)await won(id,t,way);else await missed(id,t,order);
}
async function won(id:number,t:Task,way:Way,shownOnly=false){
  hint=false;const first=tries===0,mark:Mark=shownOnly?{team:-1,gold:false}:{team:store.teams?team:0,gold:first};score.push(mark);eng.pose='happy';
  // Virgül doğru vagona atlar.
  way.comma.forEach((c,i)=>{const v=train[i];if(v&&v.comma!==c){v.comma=c;v.w=widthOf(v.word,c);v.hop=.8;}});write(way,t.end);if(!shownOnly){audio.play('right');for(const c of train)c.hop=.6;const v=train[Math.floor(train.length/2)];stars(v.x+v.w/2,v.y+1.6,22);note(first?'Perfect!':'Well done!','good');}else note('Look! This is the sentence.');
  trip();layoutText();await sleep(500);if(id!==run)return;
  // Yolcu biner
  const r=waiting.find(w=>w.stop===at)!;Object.assign(r,{task:t,gold:mark.gold&&mark.team>=0,team:mark.team});riders.push(r);r.hop=-1;const a={x:r.x,y:r.y},n=riders.length-1;waiting=waiting.filter(w=>w!==r);void say('All aboard!');audio.play('hop');
  await tween(720,k=>{const s=seatAt(n);r.x=a.x+(van.x+s.x-a.x)*k;r.y=a.y+(van.y+s.y-a.y)*k+Math.sin(k*Math.PI)*2.2;r.k=.95-.23*k;});if(id!==run)return;r.seat=n;r.hop=1;van.jolt=1;audio.play('pop',.6);
  await sleep(350);if(id!==run)return;await depart(id,t,way);
}
/** Kart dar kalırsa manzara yerinde kalsın diye yalnız kartın yeri ölçülür. */
function layoutText(){const r=$('card').getBoundingClientRect();cardEnd=r.bottom+8;}
async function depart(id:number,t:Task,way:Way){
  const last=at+1>=total,to=at+1;/* Tren varınca bir sonraki durağın kenarı da görünür: o da şimdiden iner. */const ahead=stage.route.slice(to,to+2),land=()=>Promise.all(ahead.map(n=>stage.need(n))).catch(()=>{});void land();const s=SEAM[stage.route[at]];if(s){void stage.need(s+'_f');void stage.need(s+'_b');}
  if(!last){later=buildCars(tasks[to]);nextYard=yardFor(to,later);seat(later,nextYard);void picturesFor(tasks[to]);if(tasks[to+1])void picturesFor(tasks[to+1]);}else{later=[];nextYard=undefined;}
  audio.play('whistle',.9);smoke(1.5,3);await Promise.all([sleep(650),stage.need(stage.route[to]).catch(()=>{})]);if(id!==run)return;
  // Alt sıradaki vagonlar üst sıranın ardına zıplar; tren tek sıra olur.
  mode='ride';braking=0;lineS=1;ride={stop:last?-(total)*STEP-(portrait?1.6:4.4):nextYard!.engine,pace:0,done:()=>{}};yardsVersion++;rideView();target=slots();let n=0;
  for(const c of train)if(c.y<-.5){const w=n++*70;c.fly=1;void sleep(w).then(()=>leap(c,undefined,undefined,430,1.4)).then(()=>{audio.play('clank',.4,1.1);});}if(van.y<-.5){van.fly=1;void sleep(n*70).then(vanLeap);}
  await sleep(500+n*80);if(id!==run)return;const arrived=new Promise<void>(ok=>{ride.done=ok;});ride.pace=portrait?1.5:1.7;smoke(1.4,2);
  const said=way===t.ways[0]?t.text:pool.lines.find(l=>l.en===spell(way,t.end))?.en;eng.pose='idle';await Promise.all([readTrain(id,way,said),Promise.resolve()]);if(id!==run)return;
  await land();if(id!==run)return;ride.pace=7.4;eng.pose='happy';void say(last?'We are here!':at%2?'Off we go!':'Next stop!').then(()=>{if(id===run)eng.pose='idle';});rushable=true;await arrived;rushable=false;rush=1;if(id!==run)return;
  dust(eng.x,.1,8);audio.play('steam',.5);smoke(1,2);van.jolt=.8;/* Önceki durak da kalır: uzun cümle okunurken kamera sağa, geride kalan manzaraya kayar. */stage.keep([stage.route[to-1],stage.route[to],...stage.route[to+1]?[stage.route[to+1]]:[]]);if(last)return void finish(id);
  // Yeni durak: eski vagonlar çözülüp yan hatta iner ve gider.
  const old=train;train=[];at=to;yard=nextYard!;cars=[...later,...old];later=[];nextYard=undefined;yardsVersion++;eng.x=yard.engine;aim();lineS=1.5;for(const c of old)c.on=false;$('card').hidden=true;write(undefined);note('');
  audio.play('unhook',.8);audio.play('roll',.8,.8);const away=old.map(async(c,i)=>{c.fly=1;const x0=c.x,y0=c.y,y1=-1.35;await sleep((old.length-1-i)*45);await tween(900,k=>{c.x=x0+(k*k)*34;c.y=y0+(y1-y0)*Math.min(1,k*3.2);c.a=k>.86?Math.max(0,(1-k)/.14):1;},flat);});
  await sleep(420);if(id!==run)return;$('card').hidden=false;void board(now(),!store.listen||!store.sound);note(store.teams?`${NAMES[at%2]}, your turn!`:'');layoutText();if(stage.route[at+1])void stage.need(stage.route[at+1]);
  await Promise.all(away);if(id!==run)return;cars=cars.filter(c=>!old.includes(c));replan(false);audio.play('clank',.6);void ask(id);
}
let rushable=false;
const spell=(w:Way,end:string)=>w.words.map((x,i)=>x+(w.comma[i]?',':'')).join(' ')+end;
/** Yanlış diziliş: tren kalkmaya çalışır, ilk yanlış vagondan sonrası toslar, çözülür ve geri yuvarlanır. */
async function missed(id:number,t:Task,order:string[]){
  const good=goodStart(t,order),bad=train.slice(good);tries++;audio.play('whistle',.35,1.25);smoke(1.2,2);await sleep(260);audio.play('chuff',.7);const e0=eng.x,at0=train.map(c=>c.x),v0=van.x;for(const c of train)c.fly=1;van.fly=1;
  // Lokomotif ve doğru vagonlar çekilir, yanlışlar gecikir...
  await tween(430,k=>{eng.x=e0-.75*k;train.forEach((c,i)=>{c.x=at0[i]-.75*(i<good?k:Math.max(0,k-.35));});},k=>k*k);if(id!==run)return;
  // ...toslar ve sarsılır.
  audio.play('bump');eng.pose='oops';bad.forEach((c,i)=>dust(c.x+.2,c.y,4+(i<2?3:0)));
  await tween(760,k=>{const w=1-k;eng.x=e0-.75+.75*smoothstep(k*1.4);train.forEach((c,i)=>{if(i<good){c.x=at0[i]-.75+.75*smoothstep(k*1.4);return;}const n=i-good,p=Math.max(0,k-n*.06);c.x=at0[i]-.49+Math.abs(Math.sin(p*16))*w*.55;c.rot=calm?0:Math.sin(p*24+n)*w*.17;c.y+=0;c.hop=Math.max(0,Math.sin(p*12)*w*.35);});van.x=v0+Math.abs(Math.sin(k*13))*w*.5;},flat);if(id!==run)return;eng.x=e0;
  audio.play('boing',.8);for(const c of train){c.fly=0;c.rot=0;c.hop=0;}van.fly=0;van.jolt=1;const lost=store.teams&&tries>=2,odd=order.some(w=>!t.ways[0].words.includes(w));
  note(odd?`One wagon does not belong. ${store.listen?'Listen':'Look'} again!`:good?(good===1?'The first wagon is right.':`The first ${good} wagons are right.`)+(lost?'':' Try again!'):smallFirst(t,order)||order[0]&&!/^[A-Z]/.test(order[0])?'Start with the capital letter!':'Listen again.','bad');
  train=train.slice(0,good);for(const c of bad)c.on=false;await Promise.all(bad.reverse().map((c,i)=>sleep(i*80).then(()=>{audio.play('unhook',.4,1+i*.05);return leap(c,c.home.x,c.home.y,460,1.1);}).then(()=>{dust(c.x+c.w/2,c.y,4);})));if(id!==run)return;
  eng.pose='idle';if(!store.teams||!lost)await say(good?'Not quite. Try again!':'Listen again.');if(id!==run)return;
  if(lost)return void giveUp(id,t);
  if(store.teams){team=1-team;trip();note(`${NAMES[team]}, your turn!`);await say(`${NAMES[team]}, your turn!`);if(id!==run)return;}
  else if(tries>=2){hint=true;write(t.ways[0],t.end);if(store.listen)void board(t,true);layoutText();replan(false);}
  busy=false;if(store.teams)$('go').hidden=true;else if(hint)tell();await speak();
}
/** İki takım da bilemedi: vagonlar kendiliğinden dizilir, tren puansız gider. */
async function giveUp(id:number,t:Task){
  const words_=train.map(c=>c.word),way=t.ways.find(w=>words_.every((x,i)=>w.words[i]===x))??t.ways[0];note('Look! This is the sentence.');write(way,t.end);layoutText();
  for(let i=train.length;i<way.words.length;i++){const c=cars.find(x=>!x.on&&x.word===way.words[i]);if(!c)continue;c.on=true;train.push(c);target=slots();await leap(c,undefined,undefined,300);audio.play('clank',.6,.9+i*.03);if(id!==run)return;}
  await sleep(300);if(id===run)await won(id,t,way,true);
}
/* ---- son istasyon ---- */
async function finish(id:number){
  busy=true;const n=points(score,0);if(!store.teams&&n>store.best){store.best=n;keep();}
  const old=train;train=[];for(const c of old){c.on=false;c.fly=1;}void Promise.all(old.map((c,i)=>{const x0=c.x,y0=c.y;return sleep((old.length-1-i)*45).then(()=>tween(900,k=>{c.x=x0+k*k*34;c.y=y0-1.35*Math.min(1,k*3.2);},flat));})).then(()=>{if(id===run)cars=[];});
  screen='end';show('end');$('card').hidden=true;layoutCardEnd();endView();lineS=1;mode='ride';ride={stop:-1e9,pace:0,done:()=>{}};braking=1;eng.v=0;yardsVersion++;target=slots();
  audio.play('win');audio.cheer();fire=99;party=1;eng.pose='happy';
  // Yolcular perona iner.
  const list=[...riders],X=-(stage.route.length-1)*STEP,gap=Math.min(1.45,(portrait?11.2:15)/Math.max(1,list.length));riders=[];
  await Promise.all(list.map((r,i)=>sleep(500+i*170).then(async()=>{const a={x:van.x+1.4,y:van.y+1};r.seat=-1;r.hop=0;r.stop=i;const b={x:X+(i-(list.length-1)/2)*gap+.2,y:2.05+(i%2)*.42};r.x=a.x;r.y=a.y;waiting.push(r);waiting.sort((p,q)=>q.y-p.y);audio.play('hop',.7,.9+i*.04);await tween(700,k=>{r.x=a.x+(b.x-a.x)*k;r.y=a.y+(b.y-a.y)*k+Math.sin(k*Math.PI)*2.4;r.k=.72+.33*k;});})));if(id!==run)return;
  const p=[points(score,0),points(score,1)],title=store.teams?(p[0]===p[1]?"It's a draw!":`${NAMES[p[0]>p[1]?0:1]} wins!`):'We are here!',h=$('etitle');h.textContent=title;h.className=store.teams&&p[0]!==p[1]?['red','blue'][p[0]>p[1]?0:1]:'';
  const gold=score.filter(m=>m.gold).length,silver=score.length-gold,count=(k:number,s:string,label:string)=>{const b=document.createElement('b');b.className='n '+s;b.textContent=String(k);b.setAttribute('aria-label',`${k} ${label}`);return b;};
  $('keys').replaceChildren(...store.teams?p.map((v,i)=>{const d=document.createElement('div'),b=document.createElement('b'),c=document.createElement('i');d.className='team '+['red','blue'][i];b.textContent=['Red','Blue'][i];c.textContent=String(v);d.append(b,c);return d;}):[count(gold,'','gold'),count(silver,'s','silver')]);
  if(store.teams){await say(title);if(id!==run)return;}else{audio.cheer();await say('You did it!');if(id!==run)return;}
  $('end').hidden=false;busy=false;
}
const layoutCardEnd=()=>{layoutBox();};
function layoutBox(){Object.assign($('card').style,{left:'50%',right:'auto',top:'auto',bottom:'14px',width:'max-content',maxWidth:'calc(100vw - 34px)',transform:'translateX(-50%)'});}
/** Havai fişek ve kâğıt yağmuru */
let shot=0;function works(dt:number){
  if(fire<=0||calm&&fire<98)return;fire-=dt;shot-=dt;const s=stage.cam.s,c=stage.cam;if(shot<0){shot=rnd(.35,.8);const x=c.x+rnd(-.42,.42)*W/s,y=(c.by-H*rnd(.1,.38))/s,col=['#FFD35A','#FF7A8A','#7CC8FF','#9BE07A','#D9A2FF'][Math.floor(rnd(0,5))],n=calm?10:26,v=rnd(3.4,5.4);for(let i=0;i<n;i++){const a=i/n*6.283,q=v*rnd(.82,1.08);bit({kind:'spark',x,y,vx:Math.cos(a)*q,vy:Math.sin(a)*q,g:1.6,drag:1.5,r:rnd(.09,.16),life:rnd(1.1,1.8),color:col});}if(screen==='end'&&fire>84)audio.play('pop',.35,rnd(.5,.75));}
}
/** Bitişte dokunulan yolcu, onu bindiren cümleyi okutur. */
async function tellRider(r:Rider){if(!r.task)return;const t=r.task;r.hop=.01;lastTold=t.text;$('card').hidden=false;void board(t,true);write(t.ways[0],t.end);note('');layoutBox();audio.play('hop');void tween(420,k=>{r.y+=0;r.k=1.05+Math.sin(k*Math.PI)*.22;});$('who').classList.add('on');await say(t.text);$('who').classList.remove('on');}
function home(){run++;tweens.clear();audio.stop();drag=null;reading=null;hint=false;fire=0;party=0;rush=1;rushable=false;busy=true;stage.keep(['village']);void stage.need('village');show('title');dress();layout();}
/* ---- dokunma, fare, klavye ---- */
const canPlay=()=>screen==='play'&&!busy&&mode==='yard'&&!!now();
/** Dokunulan vagon: önde duran önce */
function carAt(px:number,py:number):Car|undefined{
  const p=stage.world(px,py);let got:Car|undefined,d=9;for(const c of cars){if(c.fly)continue;const slack=Math.max(.12,(44-1.7*stage.cam.s)/stage.cam.s/2),dx=Math.max(0,c.x-p.x,p.x-c.x-c.w-.25),dy=Math.max(0,c.y-.25-p.y,p.y-c.y-1.95);if(dx<slack+.12&&dy<slack){const q=dx+dy;if(q<d){d=q;got=c;}}}return got;
}
let pointer=-1,start={x:0,y:0,moved:false},held:Car|null=null;
const canvas=$('stage');
canvas.addEventListener('pointerdown',e=>{
  audio.unlock();keyed=false;const x=e.clientX,y=e.clientY;if(rushable){rush=2.6;return;}
  if(screen==='end'){const p=stage.world(x,y);let r:Rider|undefined,d=1;for(const w of waiting){const q=Math.hypot(w.x-p.x,(w.y+.7-p.y)*.8);if(q<d){d=q;r=w;}}if(r)void tellRider(r);return;}
  if(screen==='title'){const c=carAt(x,y);if(c){c.hop=1;audio.play('clank',.5);void say(c.word);}else{audio.play('whistle',.5);smoke(1.3,2);}return;}
  if(!canPlay()||pointer>=0)return;const p=stage.world(x,y),c=carAt(x,y);if(!c){if(p.x>eng.x-2.3&&p.x<eng.x+2&&p.y>-.3&&p.y<3.6)void speak();return;}
  try{canvas.setPointerCapture(e.pointerId);}catch{/* eski tarayıcı */}pointer=e.pointerId;start={x,y,moved:false};held=c;
});
canvas.addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer||!held)return;const x=e.clientX,y=e.clientY;if(!start.moved){if(Math.hypot(x-start.x,y-start.y)<9)return;if(!canPlay()){pointer=-1;held=null;return;}start.moved=true;const p=stage.world(start.x,start.y);drag={car:held,dx:held.x-p.x,dy:e.pointerType==='mouse'?held.y-p.y:held.y-p.y+.55,at:-1};held.drag=true;const i=train.indexOf(held);if(i>=0){train.splice(i,1);held.on=false;audio.play('unhook',.6);}audio.play('hop',.5);$('go').hidden=true;}
  if(!drag)return;const p=stage.world(x,y),c=drag.car;c.x=p.x+drag.dx;c.y=p.y+drag.dy;c.rot+=((calm?0:Math.max(-.16,Math.min(.16,(e.movementX||0)*.012)))-c.rot)*.4;
  const cy=c.y+.8,low=yard.sidings.length?yard.sidings[0].y+1.45:-9,was=drag.at;if(cy<low)drag.at=-1;else drag.at=yard.index(train.map(o=>o.w),c.w,c.x,c.y);if(drag.at!==was&&drag.at>=0)audio.play('tap',.5,1.2);
});
const release=(e:PointerEvent)=>{
  if(e.pointerId!==pointer)return;pointer=-1;const c=held;held=null;if(!c)return;
  if(drag){const d=drag;drag=null;c.drag=false;c.rot=0;if(d.at>=0&&e.type==='pointerup'&&canPlay())void couple(c,d.at);else void uncouple(c);return;}
  if(canPlay()&&e.type==='pointerup')void tapCar(c);
};
canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
function tapCar(c:Car){if(c.fly)return;if(c.on)return uncouple(c);return couple(c,train.length);}
addEventListener('keydown',e=>{
  const on=(e.target as HTMLElement).tagName;if((on==='BUTTON'||on==='A')&&(e.key==='Enter'||e.key===' '))return;if(screen==='end'&&/^Arrow/.test(e.key)&&waiting.length){e.preventDefault();cur=(cur+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-1:1)+waiting.length)%waiting.length;const r=[...waiting].sort((a,b)=>a.x-b.x)[cur];if(r)void tellRider(r);return;}
  if(rushable&&(e.key==='Enter'||e.key===' ')){rush=2.6;return;}if(!canPlay()||drag)return;audio.unlock();const l=list(),n=train.length;
  const step:Record<string,number>={ArrowRight:1,ArrowLeft:-1};
  if(e.key in step){e.preventDefault();if(!keyed||cur<0||cur>=l.length){cur=n<l.length?n:0;}else cur=(cur+step[e.key]+l.length)%l.length;keyed=true;}
  else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();keyed=true;cur=e.key==='ArrowUp'?Math.max(0,n-1):Math.min(n,l.length-1);}
  else if(e.key==='Enter'){e.preventDefault();if(!keyed){if(!$('go').hidden)void go();return;}const c=l[cur];if(!c||c.fly)return;if(c.on){void uncouple(c);}else{void couple(c,n);cur=Math.min(n+1,l.length-1);}if(train.length>=now().ways[0].words.length){keyed=false;$('go').focus();}}
  else if(e.key===' '){e.preventDefault();void speak();return;}else if(e.key==='Backspace'&&n){e.preventDefault();void uncouple(train[n-1]);cur=train.length;}else return;
  const c=picked();if(c)$('where').textContent=(c.on?'on the train: ':'')+c.word;
});
/* ---- menü ---- */
const radios=(box:string,items:[string,string,boolean][],set:(i:number)=>void)=>$(box).replaceChildren(...items.map(([id,text,on],i)=>{const b=document.createElement('button');b.id=id;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(on));b.textContent=text;b.onclick=()=>{set(i);keep();audio.unlock();audio.play('tap');menu();$(id).focus();};return b;}));
function menu(){
  radios('levels',LEVELS.map(l=>['level-'+l.level,l.name,l.level===store.level]),i=>{store.level=LEVELS[i].level;});LEVELS.forEach((l,i)=>{const e=document.createElement('small');e.textContent=l.note;$('levels').children[i].append(e);});
  radios('players',[['one','1 player',!store.teams],['two','2 teams',store.teams]],i=>{store.teams=i===1;});$('quality').textContent=`Graphics: ${store.quality}`;$('mode').setAttribute('aria-pressed',String(store.listen));
}
async function quality(low:boolean){if(!stage||stage.low===low)return;faces.clear();await stage.load(low,[...new Set([stage.route[Math.max(0,Math.min(at,stage.route.length-1)-1)],stage.route[Math.min(at,stage.route.length-1)],stage.route[Math.min(at+1,stage.route.length-1)]])]).catch(()=>{});for(const c of [...cars,...later])c.key='';layout();}
$('quality').onclick=()=>{store.quality=store.quality==='auto'?'high':store.quality==='high'?'low':'auto';if(store.quality==='auto')store.found='high';slow=frames=0;keep();audio.unlock();audio.play('tap');void quality(store.quality==='low');menu();};
$('play').onclick=()=>void begin();$('home').onclick=home;$('exit').onclick=home;$('again').onclick=()=>void begin();// Son vagona dokunan parmağın altında beliren düğme, o dokunuşla kendiliğinden basılmasın: basış düğmenin üstünde başlamalı (klavyede detail 0'dır).
let goDown=false;$('go').addEventListener('pointerdown',()=>{goDown=true;});$('go').onclick=e=>{if(e.detail&&!goDown)return;goDown=false;void go();};$('who').onclick=()=>{audio.unlock();void speak();};$<HTMLAnchorElement>('site').href=homeUrl(location.search);
$('mode').onclick=()=>{store.listen=!store.listen;keep();menu();audio.unlock();audio.play('tap');};
$('sound').onclick=()=>{store.sound=(store.sound===2?1:store.sound===1?0:2);keep();$('sound').dataset.level=String(store.sound);audio.unlock();audio.set(store.sound);audio.play('tap');if(!store.sound&&screen==='play'&&$('pics').hidden)void board(now(),true);};
addEventListener('resize',()=>layout());addEventListener('orientationchange',()=>setTimeout(()=>layout(),250));document.addEventListener('contextmenu',e=>e.preventDefault());
/* ---- açılış ---- */
async function boot(){
  $('sound').dataset.level=String(store.sound);audio.set(store.sound);audio.onspeak=on=>{talking=on;if(on)startRead();};menu();const bad=(s:string)=>{$('loadnote').textContent=s;};
  if(!stage)return bad('This browser cannot show the game.');
  try{
    const [p]=await Promise.all([loadLines(),stage.load(store.quality==='low'||store.quality==='auto'&&store.found==='low',['village'],k=>{$('bar').style.width=4+k*96+'%';}),document.fonts?.load(FONT(40),'Put').catch(()=>[])]);pool=p;words=new Map(p.words.map(w=>[w.id,w.en]));picOf=new Map(p.words.map(w=>[w.id,w.pic]));
    const lines=askLines(p,{pattern:Object.values(PATTERNS).flat()}).filter(l=>levelOf(l));lineOf=new Map(lines.map(l=>[l.id,l]));course=courseOf(lines,words);
  }catch(e){console.warn(e);return bad('The game could not load. Please try again.');}
  if(LEVELS.some(l=>course[l.level].length<12))return bad('The sentences for this game are not ready yet.');
  $<HTMLImageElement>('logo').src=files.logo;$<HTMLImageElement>('face').src=files.face;show('title');dress();layout();requestAnimationFrame(frame);const l=$('loading');l.style.opacity='0';setTimeout(()=>{l.hidden=true;},test?0:500);
}
if(test)(window as unknown as {train:unknown}).train={
  get state(){const t=now(),order=train.map(c=>c.word);return{screen,busy,mode,at,total,tries,team,hint,score,low:stage.low,go:!$('go').hidden,text:t?.text,ways:t?.ways.map(w=>w.words)??[],end:t?.end,train:order,siding:cars.filter(c=>!c.on).map(c=>c.word),good:t?goodStart(t,order):0,riders:riders.length,waiting:waiting.length,flying:cars.some(c=>c.fly>0)||van.fly>0,unit:stage.cam.s,rows:yard?.rows,bare:stage.bare,missing:[...audio.missing],still:mode==='yard'&&Math.abs(look.s-goal.s)<.5&&Math.abs(look.by-goal.by)<1,focus:keyed?list()[cur]?.word:undefined};},
  /** Yan hattaki (ya da trendeki) bir kelimenin ekrandaki ortası */
  at(word:string,on=false){const c=(on?train:cars.filter(x=>!x.on)).find(x=>x.word===word);return c?{x:stage.sx(c.x+c.w/2+.2),y:stage.sy(c.y+.85)}:null;},
  /** Vagonun ekrandaki kutusu: taşma ve örtüşme denetimi */
  boxes(){return cars.map(c=>({word:c.word,x:stage.sx(c.x-.05),y:stage.sy(c.y+2.05),r:stage.sx(c.x+c.w+.25),b:stage.sy(c.y-.25),on:c.on}));},van(){return{x:stage.sx(van.x),y:stage.sy(van.y+1),r:stage.sx(van.x+VAN)};},rider(i:number){const r=waiting[i];return r?{x:stage.sx(r.x),y:stage.sy(r.y+.7)}:null;},
  /** Bu cümleyle başlat (ekran denemeleri için) */
  force(en:string){const t=Object.values(course).flat().find(x=>x.text===en);if(!t)return false;tasks[at]=t;train=[];cars=buildCars(t);void board(t,!store.listen);layout();trip();tell();return true;}
};
void boot();
void PASS;
