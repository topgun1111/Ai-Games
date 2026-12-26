import {BANK,SLOTS,TOUCH,angleOf,ask,got,growOf,isRight,kindsOf,oops,orderOf,points,totalOf,touch,toysOf,trayOf,turnOf,yes,type Figure,type Kind,type Mark,type Mode,type Slot,type Word} from './rules';
import {BOX,FIG,KIDS,Stage,type Art,type Bit,type Kid,type Loose,type Pose,type Scene,type Tile,type Toy} from './stage';
import {ToyAudio} from './audio';
import {homeUrl} from '../../engine/world';
import {loadBank} from '../../engine/bank';
import art from './img/art.json';
const imgs=import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>,files=Object.fromEntries(Object.entries(imgs).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const query=new URLSearchParams(location.search),test=query.has('test'),fast=test?.12:1,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,audio=new ToyAudio();
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms*fast)),rnd=(a:number,b:number)=>a+Math.random()*(b-a),clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
/* ---- ayarlar: yalnız bu cihazda; öğrenci bilgisi yok ---- */
const store={mode:'listen' as Mode,figure:'face' as Figure,teams:false,hide:false,sound:2 as 0|1|2,low:false};
try{Object.assign(store,JSON.parse(localStorage.getItem('achoo')||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem('achoo',JSON.stringify(store));}catch{/* gizli pencere */}};
const tr:Record<string,string>=Object.fromEntries(Object.entries(BANK).map(([w,[,t]])=>[w,t]));
/* ---- durum ---- */
type Screen='title'|'play'|'end';
const KIDLIST=Object.keys(KIDS) as Kid[];
let screen:Screen='title',run=0,busy=true,toy:Toy|null=null,tiles:Tile[]=[],loose:Loose[]=[],asked:Kind|undefined,wanted:Word|undefined,marks:Mark[]=[],team:0|1=0,misses=0,hint='',zone:Scene['zone']=null,kidAt=Math.floor(Math.random()*4),kids:Kid[]=[];
let talking=false,mood:'smile'|'laugh'|'oh'|'grump'='smile',shut=false,cheer=0,party=false,blinkAt=1.5,look={x:0,y:0,at:-9e9},rings=0;
const stage=(()=>{try{return new Stage($<HTMLCanvasElement>('stage'),files,art as unknown as Art);}catch{return null;}})()!;stage.low=store.low;
const pose=():Pose=>({arm:38,lift:0,squash:0,lean:0,mouth:'smile',blink:false,cross:0,look:[0,0]});
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k*k*(3-2*k);
function tween(ms:number,f:(k:number)=>void,ease:(k:number)=>number=smooth){return new Promise<void>(ok=>{let a=0;const T=calm?1:ms*fast,g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
const PAPER=['#F2607A','#FFD235','#4FB4F0','#5FC96B','#B07AF0','#FF8A3C'];
const bit=(b:Partial<Bit>&Pick<Bit,'kind'|'x'|'y'>)=>stage.bits.push({vx:0,vy:0,g:0,r:8,grow:0,rot:0,vr:0,age:0,life:1,color:'#fff',...b});
function burst(x:number,y:number,n:number,k=1){if(calm)return;const u=stage.foot.u;for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(1,3)*u*k;bit({kind:i%3?'star':'dot',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-u*1.2*k,g:u*5,r:rnd(.05,.13)*u*k,rot:a,vr:rnd(-7,7),life:rnd(.5,1.1),color:PAPER[i%6]});}bit({kind:'ring',x,y,r:u*.2,grow:u*1.8,life:.35});}
function puffs(x:number,y:number,n:number,dir=0){if(calm)return;const u=stage.foot.u;for(let i=0;i<n;i++)bit({kind:i%4?'puff':'dot',x:x+rnd(-.1,.1)*u,y:y+rnd(-.1,.1)*u,vx:(dir?dir*rnd(2,7):rnd(-5,5))*u,vy:rnd(-2,2)*u,r:rnd(.06,.2)*u,grow:rnd(.2,.5)*u,life:rnd(.4,.9),color:i%4?'#ffffff':'#d9f3ff'});}
/* ---- yerleşim ---- */
let W=0,H=0,portrait=false;
function layout(){
  W=innerWidth;H=innerHeight;portrait=W<H;let d=Math.min(devicePixelRatio||1,stage.low?1:2.5);d=Math.min(d,Math.sqrt((stage.low?1.15e6:3.8e6)/(W*H)));if(stage.c.width!==Math.round(W*d)||stage.c.height!==Math.round(H*d)||stage.dpr!==d)stage.size(W,H,d);
  const k=portrait?clamp(W/400,.8,2.4):clamp(Math.min(W/1180,H/620),.66,3.4);document.documentElement.style.setProperty('--k',String(k));const em=17*k;
  const want=portrait?'tall':'wide';stage.room=want;if(!stage.has(want))void stage.load([want]).catch(()=>{});
  const r=stage.art.rooms[want],title=screen==='title',f=FIG[toy?.figure??'face'];let s=Math.max(W/r.w,H/r.h),cx=W/2;
  if(title&&!portrait){cx=W*.29;s=Math.max(s,(W-cx)*2/r.w);}
  const n=tiles.length||8,gap=em*.45;let top=title?(portrait?H*.2:$('logo').offsetHeight+H*.03):em*(portrait?6.9:4.4),side=W/2-em*.5,tile=0;
  if(portrait){
    const cols=n>8||n===5?5:4,rows=Math.ceil(n/cols);tile=Math.min((W-em-gap*(cols-1))/cols,(H*.36-gap*rows)/rows);const menu=title?$('menu').offsetHeight+em*1.5:tile*rows+gap*(rows+1)+em*.3;
    const oy=clamp(H-menu-r.u*s*.55-r.feet[1]*s,H-r.h*s,0);stage.view={s,ox:cx-r.feet[0]*s,oy};stage.foot.x=cx;stage.foot.y=Math.min(r.feet[1]*s+oy,H-menu-em*.6);
    tiles.forEach((q,i)=>{const row=Math.floor(i/cols),m=row===rows-1?n-row*cols:cols;q.s=tile;q.x=W/2-(m*tile+(m-1)*gap)/2+(i%cols)*(tile+gap);q.y=H-menu+gap+row*(tile+gap);});
  }else{
    const oy=H-r.h*s;stage.view={s,ox:cx-r.feet[0]*s,oy};stage.foot.x=cx;stage.foot.y=r.feet[1]*s+oy;
    const half=Math.ceil(n/2),rows=Math.ceil(half/2);tile=Math.min(W*.125,(H*.7-gap*rows)/rows);
    tiles.forEach((q,i)=>{const right=i>=half,j=right?i-half:i,row=Math.floor(j/2),c=(right?n-half:half),last=row===Math.ceil(c/2)-1&&c%2===1;q.s=tile;const x0=em*.7+(last?(tile+gap)/2:(j%2)*(tile+gap));q.x=right?W-x0-tile:x0;q.y=H-em*.8-(rows-row)*tile-(rows-row-1)*gap;});
    if(!title)side=W/2-(n>0&&screen==='play'?em*1.2+2*tile+gap:0);else side=W*.27;if(screen==='end')top=$('end').offsetHeight+em*2;
  }
  if(portrait&&screen==='end')top=$('end').offsetHeight+em*2;
  stage.foot.u=Math.max(20,Math.min((stage.foot.y-top)/(f.bottom-f.top),side/f.half));
}
/* ---- döngü ---- */
let before=0,slow=0,frames=0;
function frame(ms:number){
  requestAnimationFrame(frame);const wide=Math.min(.34,(ms-before)/1000||.016),dt=Math.min(.05,wide),t=ms/1000;before=ms;if(document.hidden)return;
  for(const f of [...tweens])f(wide);stage.step(dt);
  if(toy){
    const p=toy.pose,idle=!shut;if(idle&&!calm){p.squash+=((Math.sin(t*2.3)*.008)-p.squash)*Math.min(1,dt*8);p.lean+=((party?Math.sin(t*5)*.07:Math.sin(t*1.3)*.012)-p.lean)*Math.min(1,dt*8);if(party)p.lift=Math.abs(Math.sin(t*5))*.16;}
    cheer=party?1:Math.max(0,cheer-dt*.8);const arm=38+Math.min(1,cheer*2)*(88+(calm?0:Math.sin(t*11)*12))+(calm?0:Math.sin(t*1.7)*2);p.arm+=(arm-p.arm)*Math.min(1,dt*12);
    blinkAt-=dt;if(blinkAt<-.13)blinkAt=rnd(1.8,4.5);p.blink=shut||blinkAt<0;p.mouth=talking?(['talk','smile','oh','talk'] as const)[Math.floor(t*8)%4]:mood;p.cross+=((mood==='grump'?1.3:0)-p.cross)*Math.min(1,dt*10);
    const h=FIG[toy.figure].head,c=stage.toScreen(toy,h[0],h[1]),u=stage.foot.u*3,fresh=ms-look.at<3500,lx=fresh?(look.x-c.x)/u:Math.sin(t*.6)*.5,ly=fresh?(look.y-c.y)/u:Math.sin(t*.9)*.25,m=Math.max(1,Math.hypot(lx,ly));p.look[0]+=(lx/m-p.look[0])*Math.min(1,dt*9);p.look[1]+=(ly/m-p.look[1])*Math.min(1,dt*9);
    for(const [k,v] of toy.pop){if(v>=1)toy.pop.delete(k);else toy.pop.set(k,Math.min(1,v+dt*3));}toy.shake=Math.max(0,toy.shake-dt);
  }
  for(const q of tiles){q.hop=Math.max(0,q.hop-dt*3);const g=(misses>1&&asked===q.kind&&!held&&!busy)||(sel&&sel.at==='tile'&&tiles[sel.i]===q)?1:0;q.glow+=(g-q.glow)*Math.min(1,dt*8);}
  if(held){const l=held.item,k=calm?1:1-Math.pow(1e-9,dt),x0=l.x;l.x+=(held.x-l.x)*k;l.y+=(held.y-(held.touch?W/H<1?46:24:0)-l.y)*k;l.rot+=(clamp((l.x-x0)*.012,-.35,.35)-l.rot)*k*.5;}
  rings+=((held||(sel?.at==='slot')?1:0)-rings)*Math.min(1,dt*10);if(party&&!calm&&Math.random()<dt*22)bit({kind:'paper',x:rnd(0,W),y:-10,vx:rnd(-20,20),vy:rnd(60,140),g:60,r:rnd(4,8),rot:rnd(0,6),vr:rnd(-4,4),life:5,color:PAPER[Math.floor(rnd(0,6))]});
  const ring=sel&&toy?(sel.at==='tile'?(q=>q&&{x:q.x+q.s/2,y:q.y+q.s/2,r:q.s*.58})(tiles[sel.i]):(s=>s&&{...stage.slotAt(toy!,s,s.kind),r:stage.foot.u*.34})(SLOTS[toy.figure][sel.i])):null;
  stage.draw({t,toy,tiles,loose:held?[...loose,held.item]:loose,rings,hint:misses>1&&held&&!busy&&asked===held.item.kind?held.item.kind:hint,ring:ring||null,zone});
  if(!store.low&&!test&&++frames>90){slow=Math.max(0,slow+(wide>.045?1:-1.2));if(slow>70){store.low=stage.low=true;keep();layout();}}
}
/* ---- söz ---- */
const voice=()=>KIDS[toy?.kid??'max'];
const mark=(s:string,w?:string)=>{const e=document.createElement('span');e.textContent=s;if(w){const i=s.search(new RegExp(`\\b${w}`));if(i>=0){const m=document.createElement('em');m.textContent=s.slice(i).match(/^\w+/)![0];e.replaceChildren(s.slice(0,i),m,s.slice(i+m.textContent.length));}}return e;};
let text='',word='';
function show(s:string,w?:string,meaning=false){text=s;word=w??'';const l=$('line'),quiet=store.hide&&store.mode==='listen'&&!!(asked||wanted)&&s===(asked?ask(asked):wanted?touch(wanted):'')&&misses<2;l.replaceChildren(quiet?'…':mark(s,w));if(meaning&&w&&tr[w]){const m=document.createElement('small');m.lang='tr';m.textContent='= '+tr[w];l.append(m);}$('card').hidden=screen!=='play'||store.mode==='free';}
async function tell(s:string,w?:string,meaning=false){if(screen==='play')show(s,w,meaning);const v=voice(),id=run;talking=true;$('again').classList.add('on');await audio.say(s,v.voice,v.pitch);if(id===run||!audio.talking){talking=audio.talking;$('again').classList.toggle('on',audio.talking);}}
const narrate=async(s:string)=>{show(s);await audio.say(s,'main');};
/* ---- oyuncak ---- */
function newToy(k:Kid,figure:Figure){const on=new Map<string,Kind>();for(const s of SLOTS[figure])on.set(s.id,s.kind);toy={kid:k,figure,on,pose:pose(),pop:new Map(),shakeSlot:'',shake:0};mood='smile';shut=false;party=false;}
const mouthAt=()=>{const h=FIG[toy!.figure].head;return stage.toScreen(toy!,h[0],h[1]+.5*h[2]);};
/** Yerdeki parçanın ekrandaki duruşu */
function placed(s:Slot,k:Kind):Loose{
  const p=stage.slotAt(toy!,s,k),head=k==='head'&&s.kind==='head'?FIG[toy!.figure].head:null,q=head?stage.toScreen(toy!,head[0],head[1]):p,a=turnOf(k,angleOf(s.kind,k,toy!.pose.arm))*Math.PI/180,left=s.side<0&&['ear','arm','hand','leg','foot'].includes(k);
  return{kind:k,x:q.x,y:q.y,u:stage.foot.u*p.k*growOf(s.kind,k),rot:left?-a:a,flip:left,a:1};
}
const tileOf=(k:Kind)=>tiles.find(q=>q.kind===k),unitIn=(q:Tile)=>{const b=BOX[q.kind];return Math.min(q.s*.7/(b[2]-b[0]),q.s*.7/(b[3]-b[1]),q.s*.95);};
async function fly(l:Loose,to:{x:number;y:number;u:number;rot?:number},ms:number,high:number,spin=0){
  const a={...l};loose.push(l);await tween(ms,k=>{l.x=a.x+(to.x-a.x)*k;l.y=a.y+(to.y-a.y)*k-Math.sin(k*Math.PI)*high;l.u=a.u+(to.u-a.u)*k;l.rot=a.rot+((to.rot??0)+spin-a.rot)*k;},k=>k);loose=loose.filter(x=>x!==l);
}
/** Parça kendi minderine döner; minderi yoksa kaybolur. */
async function home(l:Loose,ms=520,spin=0){const q=tileOf(l.kind);await fly(l,q?{x:q.x+q.s/2,y:q.y+q.s/2,u:unitIn(q)}:{x:l.x+rnd(-1,1)*W*.4,y:H+90,u:l.u},ms,H*.12,spin);if(q)q.hop=1;}
/** Hapşırık. all: bütün parçalar saçılır; değilse yalnız yanlış takılanlar */
async function sneeze(all:boolean,id:number,quick=false){
  const t=toy!,p=t.pose,v=voice();mood='oh';shut=true;look.at=-9e9;if(!quick){audio.play(v.voice==='main'?'sneeze_main':'sneeze_second');for(const [ms,s] of [[330,-.04],[150,0],[400,-.075],[190,-.06]] as const){const a=p.squash;await tween(ms,k=>{p.squash=a+(s-a)*k;p.lean=-(p.squash)*1.1;});if(id!==run)return;}}
  else{const a=p.squash;await tween(220,k=>{p.squash=a+(-.07-a)*k;});if(id!==run)return;audio.play('whoosh',1,.8);}
  const m=mouthAt();puffs(m.x,m.y,quick?14:46);const flying:Promise<void>[]=[];
  for(const s of SLOTS[t.figure]){const k=t.on.get(s.id);if(!k||(!all&&k===s.kind))continue;const l=placed(s,k);t.on.delete(s.id);flying.push(home(l,quick?480:rnd(700,1150),quick?0:(s.side||(Math.random()<.5?-1:1))*Math.PI*2));}
  const jump=tween(120,k=>{p.squash=-.07+.2*k;p.lift=0;}).then(()=>tween(330,k=>{p.squash=.13*(1-k);p.lean=0;p.lift=Math.sin(k*Math.PI)*.14;}));
  await Promise.all([jump,...flying]);p.lift=0;shut=false;mood='smile';if(id===run)audio.play('pop',.8);
}
/* ---- tur ---- */
const slots=()=>SLOTS[toy!.figure];
function hud(){
  const play=screen==='play',free=store.mode==='free',two=store.teams&&!free;$('stars').hidden=!play||free||two;$('teams').hidden=!play||!two;$('free').hidden=!play||!free;document.body.dataset.team=play&&two?(team?'blue':'red'):'';
  $('stars').replaceChildren(...Array.from({length:totalOf(store.figure)},(_,i)=>{const l=document.createElement('li');if(marks[i])l.className=marks[i].gold?'gold':'silver';return l;}));
  document.querySelectorAll('#teams .team').forEach((e,i)=>{e.querySelector('i')!.textContent=String(points(marks,i));e.classList.toggle('on',i===team);});
}
async function start(){
  const id=++run;audio.unlock();audio.stop();screen='play';busy=true;marks=[];team=0;misses=0;asked=wanted=undefined;hint='';zone=null;sel=null;held=null;loose=[];stage.bits=[];
  for(const s of ['title','end'])$(s).hidden=true;$('top').hidden=false;$('card').hidden=true;keep();
  const free=store.mode==='free',fig:Figure=free?'all':store.figure;kids=Array.from({length:toysOf(fig)},()=>KIDLIST[kidAt++%4]);
  if(free)return void playFree(id);
  for(let n=0;n<kids.length;n++){
    await ready(kids[n]);if(id!==run)return;newToy(kids[n],fig);party=false;tiles=trayOf(fig,store.mode).map(kind=>({kind,x:0,y:0,s:10,hop:0,glow:0,dim:0,...store.mode==='read'?{word:kind}:{}}));for(const q of tiles)q.dim=1;hud();layout();
    if(!await repair(id,fig))return;
  }
  void finish(id);
}
async function ready(k:Kid){if(!stage.has(k))await stage.load([k]).catch(()=>{});}
async function opening(id:number){
  void tell('Hello!');cheer=.9;await sleep(1100);if(id!==run)return false;await sneeze(true,id);if(id!==run)return false;for(const q of tiles){q.dim=0;q.hop=1;}
  mood='grump';await tell('Oh no! Help me, please!');mood='smile';return id===run;
}
let answered:(()=>void)|null=null;
async function repair(id:number,fig:Figure){
  busy=true;if(!await opening(id))return false;const left=orderOf(fig);
  while(left.length){
    misses=0;hint='';if(store.mode==='listen'){asked=left[0];if(store.teams&&marks.length)await narrate(team?'Blue team, your turn!':'Red team, your turn!');if(id!==run)return false;hud();busy=false;void tell(ask(asked),asked);}
    else{asked=undefined;hud();busy=false;show('Read the words.');$('line').append(small('Kelimeyi oku, yerine tak.'));}
    await new Promise<void>(ok=>{answered=ok;});if(id!==run)return false;busy=true;const k=done!;left.splice(left.indexOf(k),1);
    await correct(k,id);if(id!==run)return false;if(store.teams)team=team?0:1;hud();
  }
  asked=undefined;mood='laugh';cheer=1.4;audio.play('win',.8);const m=mouthAt();burst(m.x,m.y,26,1.4);await tell('Thank you very much!');if(id!==run)return false;mood='smile';
  for(const w of TOUCH[fig]){misses=0;wanted=w;zone=null;hud();busy=false;void tell(touch(w),w);await new Promise<void>(ok=>{answered=ok;});if(id!==run)return false;busy=true;wanted=undefined;zone=null;audio.play('right',.7);cheer=.8;mood='laugh';await tell(yes(w),w,true);if(id!==run)return false;mood='smile';await sleep(250);}
  return id===run;
}
const small=(s:string)=>{const m=document.createElement('small');m.lang='tr';m.textContent=s;return m;};
let done:Kind|undefined;
async function correct(k:Kind,id:number){
  marks.push({team,gold:misses===0});hud();const q=tileOf(k);if(q)q.dim=1;audio.play('right',.8);mood='laugh';cheer=.8;
  // Eşi kendi zıplar gelir: iki göz, iki kulak...
  const twin=slots().find(s=>s.kind===k&&!toy!.on.has(s.id));
  if(twin){await sleep(260);if(id!==run)return;const to=placed(twin,k),b=q??{x:W/2,y:H,s:60};await fly({...to,x:b.x+b.s/2,y:b.y+b.s/2,rot:0},{x:to.x,y:to.y,u:to.u,rot:to.rot},560,H*.16);if(id!==run)return;set(twin,k);burst(to.x,to.y,9,.7);audio.play('pop',.9,1.2);}
  await tell(got(k),k,true);if(id!==run)return;mood='smile';await sleep(200);
}
function set(s:Slot,k:Kind){toy!.on.set(s.id,k);toy!.pop.set(s.id,0);}
/** Bırakılan parça takılır: doğruysa kalır, yanlışsa komik görünüm ve küçük bir hapşırık. */
async function put(k:Kind,s:Slot){
  if(!toy)return;const id=run,at=stage.slotAt(toy,s,k);if(store.mode==='free'){set(s,k);audio.play(k===s.kind?'pop':(['boing','honk','giggle'] as const)[Math.floor(rnd(0,3))],.8,rnd(.9,1.15));burst(at.x,at.y,6,.6);mood=k===s.kind?'smile':'laugh';look.at=-9e9;void word_(k);return;}
  set(s,k);audio.play('pop',.9,rnd(.95,1.15));
  if(isRight(k,s,asked)){burst(at.x,at.y,14);done=k;busy=true;const f=answered;answered=null;f?.();return;}
  busy=true;misses++;puffs(at.x,at.y,8);audio.play((['boing','honk'] as const)[misses%2],.8);toy.shakeSlot=s.id;toy.shake=1.1;mood='grump';look={x:at.x,y:at.y,at:performance.now()};
  await sleep(420);if(id!==run)return;audio.play('giggle',.7);mood='laugh';await tell(oops(k),k);if(id!==run)return;await sleep(900);if(id!==run)return;await sneeze(false,id,true);if(id!==run)return;
  if(store.teams){team=team?0:1;hud();await narrate(team?'Blue team, your turn!':'Red team, your turn!');if(id!==run)return;}
  busy=false;if(asked)void tell(ask(asked),asked);else show('Try again!');
}
async function word_(k:Word){const v=voice();talking=true;await audio.say(k,v.voice,v.pitch);talking=audio.talking;}
async function playFree(id:number){
  await ready(kids[0]);if(id!==run)return;newToy(kids[0],'all');tiles=trayOf('all','free').map(kind=>({kind,x:0,y:0,s:10,hop:0,glow:0,dim:0,label:kind}));hud();layout();busy=true;await opening(id);if(id===run)busy=false;
}
async function finish(id:number){
  screen='end';tiles=[];party=true;mood='laugh';asked=wanted=undefined;hud();$('top').hidden=true;const a=points(marks,0),b=points(marks,1),win=!store.teams?'Well done!':a===b?"It's a draw!":a>b?'Red team wins!':'Blue team wins!',h=$('etitle');h.textContent=win;h.className=store.teams&&a!==b?(a>b?'red':'blue'):'';
  $('result').replaceChildren(...store.teams?[['red',a],['blue',b]].map(([c,n])=>{const e=document.createElement('div');e.className='team '+c;const i=document.createElement('i');i.textContent=String(n);e.append(c==='red'?'Red':'Blue',i);return e;}):[`${marks.filter(m=>m.gold).length} / ${marks.length} ★`]);
  $('end').hidden=false;layout();audio.play('win');await audio.say(win,'main');if(id===run)$('more').focus({preventScroll:true});
}
function title(){run++;answered=null;audio.stop();screen='title';busy=true;tiles=[];loose=[];held=null;sel=null;zone=null;hint='';asked=wanted=undefined;$('title').hidden=false;$('top').hidden=$('end').hidden=true;hud();document.body.dataset.team='';newToy(KIDLIST[kidAt%4],'face');menu();layout();void demo(run);}
/** Giriş ekranı: komik yüzler arka arkaya */
async function demo(id:number){
  const looks:[string,Kind][][]=[[['nose','foot']],[['hair','hand'],['mouth','hair']],[['earL','leg'],['earR','leg']],[['eyeL','mouth'],['mouth','eye']],[['nose','ear'],['hair','leg']]];
  for(let i=0;id===run;i++){await new Promise(r=>setTimeout(r,test?400:1900));if(id!==run||!toy)return;for(const [s,k] of looks[i%5]){toy.on.set(s,k);toy.pop.set(s,0);}mood='grump';await new Promise(r=>setTimeout(r,test?400:2300));if(id!==run||!toy)return;mood='smile';const m=mouthAt();puffs(m.x,m.y,16);for(const s of SLOTS.face){if(toy.on.get(s.id)!==s.kind){toy.on.set(s.id,s.kind);toy.pop.set(s.id,0);}}}
}
/* ---- parmak: sürükle ya da parçaya, sonra yere dokun ---- */
interface Held{item:Loose;x:number;y:number;id:number;sx:number;sy:number;touch:boolean;stuck:boolean;from?:Slot}
let held:Held|null=null,sel:{at:'tile'|'slot';i:number}|null=null;
const free=()=>screen==='play'&&!busy&&!!toy&&!wanted;
function nearest(x:number,y:number,k:Kind):Slot|undefined{
  let best:Slot|undefined,far=Math.max(stage.foot.u*(toy!.figure==='face'?.75:.6),52);
  for(const s of slots()){const now=toy!.on.get(s.id);if(now&&(store.mode!=='free'||now===k))continue;const p=stage.slotAt(toy!,s,k),q=stage.slotAt(toy!,s,s.kind),d=Math.min(Math.hypot(p.x-x,p.y-y),Math.hypot(q.x-x,q.y-y))*(s.kind==='hair'||s.kind==='head'?.8:1);if(d<far){far=d;best=s;}}return best;
}
function grab(q:Tile,x:number,y:number,id:number,touch_:boolean){const u=stage.foot.u*(toy!.figure==='face'?1:FIG[toy!.figure].head[2]),l:Loose={kind:q.kind,x:q.x+q.s/2,y:q.y+q.s/2,u:q.word?q.s*.8:q.kind==='hair'||q.kind==='head'?u*.72:Math.max(u,unitIn(q)*.8),rot:0,flip:false,a:1,...q.word?{word:q.word}:{}};q.hop=1;if(store.mode!=='free')q.dim=1;audio.play('tap');held={item:l,x,y,id,sx:x,sy:y,touch:touch_,stuck:false};}
/** Yazılı kelimesi olmayan minder dokununca kelimesini söylemez: dinleme kipinde cevabı vermesin. */
function drop(){const h=held;if(!h)return;held=null;const s=toy?nearest(h.item.x,h.item.y,h.item.kind)??nearest(h.x,h.y,h.item.kind):undefined;if(!s||!free()){back(h);return;}const q=tileOf(h.item.kind);if(q)q.dim=0;void put(h.item.kind,s);}
function back(h:Held){const q=tileOf(h.item.kind);audio.play('off',.7);if(!q)return;loose.push(h.item);const a={...h.item};void tween(260,k=>{h.item.x=a.x+(q.x+q.s/2-a.x)*k;h.item.y=a.y+(q.y+q.s/2-a.y)*k;}).then(()=>{loose=loose.filter(l=>l!==h.item);q.dim=used(q.kind)?1:0;q.hop=1;});}
const used=(k:Kind)=>store.mode!=='free'&&!!toy&&[...slots()].some(s=>s.kind===k&&toy!.on.get(s.id)===k);
const hitTile=(x:number,y:number)=>tiles.find(q=>x>q.x-4&&x<q.x+q.s+4&&y>q.y-4&&y<q.y+q.s+4);
const c=stage.c;
c.addEventListener('pointerdown',e=>{
  audio.unlock();look={x:e.clientX,y:e.clientY,at:performance.now()};if(e.button)return;sel=null;const x=e.clientX,y=e.clientY;if(wanted&&!busy){touched(x,y);return;}if(!free())return;
  if(held){if(!held.stuck)return;const q=hitTile(x,y);if(q){const same=q.kind===held.item.kind;const h=held;held=null;back(h);if(same||q.dim>.5)return;grab(q,x,y,e.pointerId,e.pointerType==='touch');return;}held.x=held.sx=x;held.y=held.sy=y;held.id=e.pointerId;held.touch=false;held.item.x=x;held.item.y=y;drop();return;}
  const q=hitTile(x,y);if(q&&q.dim<.5){grab(q,x,y,e.pointerId,e.pointerType==='touch');try{c.setPointerCapture(e.pointerId);}catch{/* eski tarayıcı */}return;}
  if(store.mode==='free'){const s=slots().map(s=>({s,k:toy!.on.get(s.id)})).filter(o=>o.k).map(o=>({...o,p:stage.slotAt(toy!,o.s,o.k!)})).map(o=>({...o,d:Math.hypot(o.p.x-x,o.p.y-y)})).sort((a,b)=>a.d-b.d)[0];if(s&&s.d<stage.foot.u*.5){const l=placed(s.s,s.k!);toy!.on.delete(s.s.id);void word_(s.k!);held={item:l,x,y,id:e.pointerId,sx:x,sy:y,touch:e.pointerType==='touch',stuck:false,from:s.s};}}
});
c.addEventListener('pointermove',e=>{if(held?held.id===e.pointerId||held.stuck&&e.pointerType==='mouse':e.pointerType==='mouse'){look={x:e.clientX,y:e.clientY,at:performance.now()};if(held){held.x=e.clientX;held.y=e.clientY;}}});
c.addEventListener('pointerup',e=>{const h=held;if(!h||h.id!==e.pointerId||h.stuck)return;h.x=e.clientX;h.y=e.clientY;if(Math.hypot(h.x-h.sx,h.y-h.sy)<14&&!h.from){h.stuck=true;h.touch=false;h.y=h.sy-stage.foot.u*.12;return;}if(!calm){h.item.x=h.x;h.item.y=h.y-(h.touch?portrait?46:24:0);}drop();});
c.addEventListener('pointercancel',e=>{if(held&&held.id===e.pointerId&&!held.stuck){const h=held;held=null;back(h);}});c.addEventListener('contextmenu',e=>e.preventDefault());
/** "Touch my face!": oyuncağa dokunma */
function touched(x:number,y:number){
  const f=FIG[toy!.figure],u=stage.foot.u,h=stage.toScreen(toy!,f.head[0],f.head[1]),r=u*f.head[2],inHead=Math.hypot(x-h.x,y-h.y)<r*1.02,near=(k:Kind)=>slots().some(s=>s.kind===k&&(p=>Math.hypot(p.x-x,p.y-y)<u*(k==='hand'?.52:.45))(stage.slotAt(toy!,s,k))),mouth=mouthAt(),onMouth=Math.hypot((x-mouth.x)*.7,y-mouth.y)<r*.3,lx=Math.abs(x-stage.foot.x)/u,ly=(y-stage.foot.y)/u+f.bottom,hair=inHead&&y<h.y-r*.52;
  const w=wanted!,ok=w==='face'?inHead&&!hair:w==='tooth'?onMouth:w==='finger'?near('hand'):!inHead&&ly>-1.5&&ly<1.9&&lx<1.6;
  if(ok){burst(x,y,14);const g=answered;answered=null;g?.();return;}
  misses++;audio.play('boing',.7);if(misses>1){show(text,word);const p=w==='face'?{x:h.x,y:h.y+r*.1,r:r*.8}:w==='tooth'?{x:mouth.x,y:mouth.y,r:r*.45}:w==='finger'?{...stage.slotAt(toy!,slots().find(s=>s.id==='handR')!,'hand'),r:u*.45}:{...stage.toScreen(toy!,0,-.4),r:u*.9};zone={x:p.x,y:p.y,r:p.r};}void tell(touch(w),w);
}
/* ---- klavye ---- */
addEventListener('keydown',e=>{
  if(screen!=='play'||(e.target as HTMLElement).closest?.('button')&&(e.key===' '||e.key==='Enter'))return;const step=({ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1} as Record<string,number>)[e.key];
  if(e.key===' '){e.preventDefault();repeat();return;}if(e.key==='Escape'&&held){const h=held;held=null;sel=null;back(h);return;}if(busy||!toy)return;
  if(wanted){if(e.key==='Enter'){const g=answered;answered=null;g?.();}return;}
  const at=held?'slot':'tile',n=held?slots().length:tiles.length,ok=(i:number)=>held?(store.mode==='free'||!toy!.on.has(slots()[i].id)):tiles[i].dim<.5;
  if(step){e.preventDefault();let i=sel?.at===at?sel.i:step>0?-1:0;for(let j=0;j<n;j++){i=(i+step+n)%n;if(ok(i))break;}sel={at,i};if(held){const p=stage.slotAt(toy,slots()[i],held.item.kind);held.x=p.x;held.y=p.y;}}
  else if(e.key==='Enter'&&sel?.at===at){if(held){const s=slots()[sel.i],k=held.item.kind,q=tileOf(k);held=null;sel=null;if(q)q.dim=0;void put(k,s);}else{const q=tiles[sel.i];grab(q,q.x+q.s/2,q.y-10,-1,false);held!.stuck=true;sel=null;}}
});
const repeat=()=>{if(screen!=='play'||busy)return;audio.unlock();if(asked)void tell(ask(asked),asked);else if(wanted)void tell(touch(wanted),wanted);};
/* ---- düğmeler ---- */
function radio<T extends string>(host:string,list:readonly [T,string,string][],get:()=>T,put_:(v:T)=>void){$(host).replaceChildren(...list.map(([v,en,t])=>{const b=document.createElement('button');b.setAttribute('role','radio');b.dataset.v=v;b.setAttribute('aria-checked',String(get()===v));b.append(en,small(t));b.onclick=()=>{put_(v);audio.unlock();audio.play('tap');keep();menu();layout();};return b;}));}
function menu(){
  radio<Mode>('modes',[['listen','Listen','Dinle, tak'],['read','Read','Oku, tak'],['free','Free play','Serbest']],()=>store.mode,v=>store.mode=v);
  radio<Figure>('figures',[['face','Face','Yüz'],['body','Body','Vücut'],['all','All','Hepsi']],()=>store.figure,v=>store.figure=v);
  radio<'1'|'2'>('players',[['1','1 player','Tek kişi'],['2','2 teams','İki takım']],()=>store.teams?'2':'1',v=>store.teams=v==='2');
  $('figures').hidden=$('players').hidden=store.mode==='free';$('hear').style.visibility=store.mode==='listen'?'':'hidden';$('hear').setAttribute('aria-pressed',String(store.hide));$('sound').dataset.level=String(store.sound);
}
$('hear').onclick=()=>{store.hide=!store.hide;keep();menu();};$('play').onclick=$('more').onclick=()=>void start();$('home').onclick=$('exit').onclick=title;$('again').onclick=repeat;
$('sound').onclick=()=>{store.sound=((store.sound+2)%3) as 0|1|2;audio.unlock();audio.set(store.sound);keep();menu();};
$('sneeze').onclick=async()=>{if(busy||!toy)return;busy=true;held=null;const id=run;await sneeze(true,id);if(id===run)busy=false;};
$('next').onclick=async()=>{if(busy)return;busy=true;held=null;const id=run,k=KIDLIST[(KIDLIST.indexOf(toy!.kid)+1)%4];await ready(k);if(id!==run)return;newToy(k,'all');layout();cheer=1;await tell('Hello!');if(id!==run)return;await sneeze(true,id);if(id===run)busy=false;};
($('site') as HTMLAnchorElement).href=homeUrl(location.search||'?grade=2&unit=3');
addEventListener('resize',layout);audio.set(store.sound);
/* ---- açılış ---- */
void(async()=>{
  $<HTMLImageElement>('logo').src=files.logo;requestAnimationFrame(frame);layout();
  const go=async()=>{await stage.load(['all',KIDLIST[kidAt%4],innerWidth<innerHeight?'tall':'wide'],k=>{$('bar').style.width=k*100+'%';});await document.fonts?.load?.('400 20px Titan').catch(()=>{});};
  try{await go();}catch{$('loadnote').textContent='Resimler inmedi. Yeniden deneniyor…';await new Promise(r=>setTimeout(r,1500));try{await go();}catch{$('loadnote').textContent='Bağlantı yok. Sayfayı yenileyin.';return;}}
  await $<HTMLImageElement>('logo').decode?.().catch(()=>{});$('loading').hidden=true;title();
  void stage.load(KIDLIST).catch(()=>{});
  // Öğretmenin panelde değiştirdiği Türkçe karşılıklar kullanılır.
  void loadBank({grade:2,unit:3}).then(l=>{for(const w of l.flatMap(u=>u.words))for(const [k,[i]] of Object.entries(BANK))if(w.id===i&&w.tr)tr[k]=w.tr.split(',')[0];}).catch(()=>{});
})();
if(test)Object.assign(window,{achoo:{get state(){return{screen,busy,asked,wanted,marks,team,misses,mode:store.mode,on:toy?Object.fromEntries(toy.on):{},held:held?.item.kind};},tile:(k:Kind)=>{const q=tileOf(k)!;return{x:q.x+q.s/2,y:q.y+q.s/2};},slot:(i:string,k:Kind)=>{const s=slots().find(s=>s.id===i)!;return stage.slotAt(toy!,s,k);},zone:(w:Word)=>{const h=FIG[toy!.figure].head;return w==='tooth'?mouthAt():w==='face'?stage.toScreen(toy!,h[0],h[1]+.35*h[2]):w==='body'?stage.toScreen(toy!,0,-.4):stage.slotAt(toy!,slots().find(s=>s.id==='handR')!,'hand');},wear:(o:Record<string,Kind>,k?:Kid,f?:Figure)=>{run++;newToy(k??toy!.kid,f??toy!.figure);for(const [s,p] of Object.entries(o))toy!.on.set(s,p);mood='laugh';layout();}}});
