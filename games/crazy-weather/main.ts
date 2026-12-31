import {BOTH,GRADE3,LINES,feelLine,isLine,item,nameOf,ownLine,plan,points,race,shuffle,wear,whoseLine,type Book,type Item,type Mark,type Mood,type Outfit,type Phase,type Room,type Round,type Slip,type Who} from './rules';
import {GRADE2,LINES2,WEATHER,WHAT,colourLine,its} from './grade2';
import {FACE,Stage,newKid,type Art,type Bit,type Kid,type Mouth} from './stage';
import {WeatherAudio} from './audio';
import {homeUrl} from '../../engine/world';
import art from './img/art.json';
import two from './img/grade2.json';
/* Hava resimleri Hot or Cold? oyunundandır (yalnız 2. sınıfta iner) */
const imgs={...import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}),...import.meta.glob('../hot-or-cold/img/sky.webp',{eager:true,query:'?url',import:'default'})} as Record<string,string>,files=Object.fromEntries(Object.entries(imgs).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const query=new URLSearchParams(location.search),test=query.has('test'),fast=test?.1:1,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,audio=new WeatherAudio(),ART={...art,sheets:{...art.sheets,grade2:two.sheet}} as unknown as Art,OWN=two.items as Record<string,number>;
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms*fast)),rnd=(a:number,b:number)=>a+Math.random()*(b-a),clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
/* ---- ayarlar: yalnız bu cihazda; öğrenci bilgisi yok ---- */
type Mode='listen'|'read'|'storm';
const store={grade:3 as 2|3,sound:2 as 0|1|2,low:false,mode:'listen' as Mode,scene:-1,teams:false,speed:'slow' as 'slow'|'fast'};
try{Object.assign(store,JSON.parse(localStorage.getItem('crazy-weather')||'{}'));}catch{/* gizli pencere */}
const wanted=Number(query.get('grade'));if(wanted===2||wanted===3)store.grade=wanted;else if(store.grade!==2)store.grade=3;
let book:Book=store.grade===2?GRADE2:GRADE3;
const kind=(en:string)=>book.items.find(i=>i.en===en)!,/** 2. sınıfta çocuklar kendileri konuşur */own=(w:Who)=>book.got?kids[w]:null;
const keep=()=>{try{localStorage.setItem('crazy-weather',JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'end';
interface Shot{scene:string;canvas:HTMLCanvasElement;words:string[];wears:Partial<Record<Who,string>>}
let screen:Screen='title',run=0,busy=true,total=1,at=0,misses=0,marks:Mark[]=[],team:0|1=0,phase:Phase|null=null,round:Round|null=null,answered:(()=>void)|null=null,repeat:()=>void=()=>{},talker:Kid|null=null,party=false,ask='',shots:Shot[]=[],clock:{left:number;all:number}|null=null;
const stage=new Stage($<HTMLCanvasElement>('stage'),files,ART);stage.low=store.low;
const kids:Record<Who,Kid>={can:newKid('can',-1.55),elif:newKid('elif',1.55)},both=[kids.can,kids.elif],moods:Record<Who,Mouth>={can:'smile',elif:'smile'};
const other=(k:Kid)=>both.find(x=>x!==k)!;
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k*k*(3-2*k),back=(k:number)=>1+2.7*Math.pow(k-1,3)+1.7*Math.pow(k-1,2);
function tween(ms:number,f:(k:number)=>void,ease:(k:number)=>number=smooth){return new Promise<void>(ok=>{let a=0;const T=calm?1:ms*fast,g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
const PAPER=['#F2607A','#FFD235','#4FB4F0','#5FC96B','#B07AF0','#FF8A3C'],LEAF=['#F0A02E','#E8743A','#D9502F','#F2C341'],PETAL=['#F9CBDB','#F7B6CE','#FFFFFF'];
const bit=(b:Partial<Bit>&Pick<Bit,'kind'|'x'|'y'>)=>{if(stage.bits.length<260)stage.bits.push({vx:0,vy:0,g:0,r:8,grow:0,rot:0,vr:0,age:0,life:1,color:'#fff',...b});};
function burst(x:number,y:number,n:number,k=1){if(calm)return;const u=stage.foot.u;for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(1,3.4)*u*k;bit({kind:i%3?'star':'dot',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-u*1.4*k,g:u*6,r:rnd(.06,.16)*u*k,rot:a,vr:rnd(-7,7),life:rnd(.5,1.1),color:PAPER[i%6]});}bit({kind:'ring',x,y,r:u*.2,grow:u*2.6,life:.4});}
function shards(k:Kid){if(calm)return;const u=stage.foot.u;for(let i=0;i<34;i++){const p=stage.toScreen(k,rnd(-1.5,1.5),rnd(-5,-.2)),s=p.x-stage.foot.x-k.x*u;bit({kind:'shard',x:p.x,y:p.y,vx:s*rnd(1,2.6)+rnd(-.5,.5)*u,vy:rnd(-4,-.5)*u,g:u*13,r:rnd(.1,.3)*u,rot:rnd(0,6),vr:rnd(-9,9),life:rnd(.7,1.2),color:i%3?'#bfe4ff':'#eaf7ff'});}}
function poof(k:Kid,n=16){if(calm)return;const u=stage.foot.u;for(let i=0;i<n;i++){const p=stage.toScreen(k,rnd(-1,1),rnd(-3.4,-.2));bit({kind:'puff',x:p.x,y:p.y,vx:rnd(-2,2)*u,vy:rnd(-1.4,.6)*u,r:rnd(.3,.6)*u,grow:rnd(.5,1.1)*u,life:rnd(.45,.8)});}}
/* ---- yerleşim ---- */
let W=0,H=0;
const side=()=>innerWidth<innerHeight?'tall':'wide',sheet=(r:Room)=>`${r}-${side()}`;
function layout(){
  W=innerWidth;H=innerHeight;const tall=W<H;let d=Math.min(devicePixelRatio||1,stage.low?1:2);d=Math.min(d,Math.sqrt((stage.low?1.15e6:3.4e6)/(W*H)));if(stage.c.width!==Math.round(W*d)||stage.c.height!==Math.round(H*d)||stage.dpr!==d)stage.size(W,H,d);
  const k=tall?clamp(Math.min(W/400,H/780),.75,2.6):clamp(Math.min(W/1080,H/620),.55,4);document.documentElement.style.setProperty('--k',String(k));const em=17*k;stage.room=side();void stage.load([sheet(stage.now),sheet(stage.from)]).catch(()=>{});
  const r=ART.rooms[stage.room],s=Math.max(W/r.w,H/r.h),title=screen==='title',end=screen==='end',rack=$('rack').style,hud=em*4.4;let foot:number,u:number,x:number;
  if(tall){foot=title?H-$('menu').offsetHeight-em*2.2:end?H*.36:H*.575;const top=title?$('logo').offsetHeight+em*1.5:hud;u=Math.min((foot-top)/5.5,W/6.5);x=W/2;}
  else{foot=H*.885;u=Math.min((foot-hud)/5.45,W*.077);x=title?u*3.3+em:end?W/2:Math.max(u*(store.grade===2?3.65:3.05)+em*.3,W*.265);/* 2. sınıfta kenarda şemsiye payı */}
  u=Math.max(u,12);const oy=clamp(foot-r.feet[1]*s,H-r.h*s,0),ox=clamp(x-r.feet[0]*s,W-r.w*s,0);stage.view={s,ox,oy};stage.foot={x,y:foot,u};
  if(tall){rack.left=em*.4+'px';rack.right=em*.4+'px';rack.top=foot+em*1.3+'px';rack.bottom=em*3+'px';}else{rack.left=x+u*3.05+em*.3+'px';rack.right=em*.9+'px';rack.top=hud+em*.2+'px';rack.bottom=em*3+'px';}
  // Askı iki raflıdır; ürünün boyu kalan yere göre
  const rw=$('rack').clientWidth,rh=$('rack').clientHeight;if(rw)$('rack').style.setProperty('--item',Math.floor(Math.min(rw/2-em*.6,rh/2-em*.9))+'px');
  if(rw)$('rack').style.setProperty('--card',Math.floor(Math.min(rw/2-em*.8,(rh-em*1.6)*.8,H*.38))+'px'); // yüz kartı ilerleme çubuğuna binmesin
}
/* ---- hava: hedefler; döngü yavaşça onlara gider ---- */
const air={gust:0,raining:0,fog:0,snowing:0,sun:.7,bow:0,wind:.25};
function setAir(a:Partial<typeof air>){Object.assign(air,a);audio.storm=air.snowing>.5?.9:air.gust>.4?1:air.raining>.4?.3:0;audio.wet=air.raining;audio.mix();}
const CALM={gust:0,raining:0,fog:0,snowing:0,sun:0,bow:0,wind:.2};
/** Bölümün havası; adım: kaçıncı cümle okunuyor */
function weatherOf(p:Phase,step:number){
  const last=step>=p.intro.length-(p.sky?0:1);
  return({school:{...CALM,sun:1},rain:{...CALM,raining:last?1:.55,wind:.7},windy:{...CALM,fog:last?.12:p.sky?0:1,gust:last?1:0,wind:last?1.1:.2},snow:{...CALM,snowing:1,wind:.6},beach:{...CALM,sun:1.2},twist:{...CALM,snowing:1,wind:.5},party:{...CALM,sun:.55,bow:1},night:CALM} as Record<string,typeof air>)[p.id];
}
/* ---- döngü ---- */
let before=0,slow=0,frames=0,leafAt=0,look={x:0,y:0,at:-9e9};const lock=new Set<Kid>();
function frame(ms:number){
  requestAnimationFrame(frame);const wide=Math.min(.34,(ms-before)/1000||.016),dt=Math.min(.05,wide),t=ms/1000;before=ms;if(document.hidden)return;
  for(const f of [...tweens])f(wide);stage.step(dt);const e=Math.min(1,dt*2.2),u=stage.foot.u;
  for(const n of ['gust','raining','fog','snowing','sun'] as const)stage[n]+=(air[n]-stage[n])*e;stage.bow+=(air.bow-stage.bow)*Math.min(1,dt*.8);stage.wind+=(air.wind*(party?.5:1)*(1+.35*Math.sin(t*.7)+.25*Math.sin(t*1.9))-stage.wind)*Math.min(1,dt*2);stage.bolt=Math.max(0,stage.bolt-dt*2.6);
  if(air.raining>.9&&!calm&&!test&&Math.random()<dt*.09){stage.bolt=.8;setTimeout(()=>audio.play('thunder',.7),350);}
  if(clock&&!busy){const was=Math.ceil(clock.left);clock.left-=wide*(test?0:1);$('time').style.setProperty('--t',String(Math.max(0,clock.left/clock.all)));$('time').classList.toggle('low-time',clock.left<4);if(clock.left<3.5&&Math.ceil(clock.left)!==was&&clock.left>0)audio.play('tick');if(clock.left<=0)void late();}
  const night=stage.now==='night'&&stage.front>.5;
  for(const k of both){
    const talk=talker===k&&audio.talking,base:Mouth=k.ice?'cold':moods[k.who];k.mouth=talk?(['talk',base==='cold'?'cold':'smile','oh','talk'] as const)[Math.floor(t*8)%4]:base;
    k.blink-=dt;if(k.blink<-.13)k.blink=rnd(1.6,4.6);k.shake=Math.max(0,k.shake-dt*1.8);if(!k.ice)k.cheer=party?.85:Math.max(0,k.cheer-dt*.55);
    const blown=stage.gust>.5&&!k.on.over,arm=k.ice?52:k.cheer>.1?20+Math.min(1,k.cheer*1.6)*112:k.cold>.3?9:(blown?30:16)+Math.sin(t*(blown?9:1.7)+k.x)*(blown?5:2);k.arm+=(arm-k.arm)*Math.min(1,dt*10);
    const hop=k.cheer>.45&&!calm&&!k.ice?Math.abs(Math.sin(t*7+k.x))*.36:0;k.lift+=(hop-k.lift)*Math.min(1,dt*16);
    if(!calm&&!k.ice&&!lock.has(k)){k.squash+=((Math.sin(t*2.2+k.x)*.007+(hop?(.18-hop)*.12:0))-k.squash)*Math.min(1,dt*9);k.lean+=(Math.sin(t*1.2+k.x)*.012+stage.gust*.045-k.lean)*Math.min(1,dt*6);}
    const p=stage.toScreen(k,0,-3.2),fresh=ms-look.at<3500,lx=fresh?(look.x-p.x)/(u*3):Math.sin(t*.6+k.x)*.6,ly=fresh?(look.y-p.y)/(u*3):Math.sin(t*.9)*.3,m=Math.max(1,Math.hypot(lx,ly));if(!k.ice){k.look[0]+=(lx/m-k.look[0])*Math.min(1,dt*9);k.look[1]+=(ly/m-k.look[1])*Math.min(1,dt*9);}
    if(calm)continue;
    if(stage.snowing>.5&&stage.front>=1&&!k.ice&&Math.random()<dt*.9){const q=stage.toScreen(k,0,-2.65);bit({kind:'puff',x:q.x,y:q.y,vx:(.5+stage.wind)*u,vy:-.25*u,r:.1*u,grow:.32*u,life:1.5});}
    if(k.hot>.35&&Math.random()<dt*2.6*k.hot){const q=stage.toScreen(k,rnd(-.8,.8),-3.75);bit({kind:'drop',x:q.x,y:q.y,vx:rnd(-.7,.7)*u,vy:-1.1*u,g:4*u,r:.07*u,life:.9,color:'#8fd3ff'});}
    if(k.wet>.35&&Math.random()<dt*5*k.wet){const q=stage.toScreen(k,rnd(-.8,.8),rnd(-3.4,-1));bit({kind:'drop',x:q.x,y:q.y,g:5*u,r:.05*u,life:.6,color:'#bfe2ff'});}
  }
  if(!calm&&(leafAt-=dt)<0){
    const r=stage.now;leafAt=.3;if(screen==='title'||r==='autumn'||r==='windy'){leafAt=stage.gust>.5?.1:.45;bit({kind:'leaf',x:-20,y:rnd(0,H*.7),vx:rnd(1.6,3)*u*(stage.gust>.5?1.9:.7),vy:rnd(.2,.8)*u,g:rnd(-.2,.3)*u,r:rnd(.1,.17)*u,rot:rnd(0,6),vr:rnd(-4,4),life:7,color:LEAF[Math.floor(rnd(0,4))]});}
    else if(r==='school'||r==='party'){leafAt=.6;bit({kind:'petal',x:rnd(-.1,.9)*W,y:-10,vx:rnd(.2,.8)*u,vy:rnd(.5,1)*u,r:rnd(.05,.09)*u,rot:rnd(0,6),vr:rnd(-2,2),life:8,color:PETAL[Math.floor(rnd(0,3))]});}
    else if(night){leafAt=.5;bit({kind:'glow',x:rnd(0,W),y:rnd(.45,.95)*H,vx:rnd(-.3,.3)*u,vy:rnd(-.4,-.1)*u,r:.07*u,life:rnd(2,4)});}
  }
  if(party&&!calm&&Math.random()<dt*20)bit({kind:'paper',x:rnd(0,W),y:-10,vx:rnd(-20,20),vy:rnd(60,140),g:60,r:rnd(4,8),rot:rnd(0,6),vr:rnd(-4,4),life:5,color:PAPER[Math.floor(rnd(0,6))]});
  stage.draw(both,t);
  if(!store.low&&!test&&++frames>90){slow=Math.max(0,slow+(wide>.045?1:-1.2));if(slow>70){store.low=stage.low=true;keep();layout();}}
}
/* ---- söz ---- */
const small=(s:string)=>{const m=document.createElement('small');m.lang='tr';m.textContent=s;return m;};
const el=(tag:string,cls:string,...kids_:(Node|string)[])=>{const e=document.createElement(tag);e.className=cls;e.append(...kids_);return e;};
/** Sorulan kelime renklidir; okuma kipinde yerine çizgi gelir, iki yanlıştan sonra açılır. */
function show(text:string,hot='',tr='',hide=false){const l=$('say'),i=hot?text.toLowerCase().indexOf(hot.toLowerCase()):-1;if(i<0)l.replaceChildren(text);else{const e=document.createElement('em');e.textContent=hide?'_____':text.slice(i,i+hot.length);l.replaceChildren(text.slice(0,i),e,text.slice(i+hot.length));}if(tr)l.append(small(tr));}
async function speak(text:string,by:Kid|null=null){talker=by;$('again').classList.add('on');await audio.say(text,by?1.13:1);if(!audio.talking)$('again').classList.remove('on');}
/* ---- çocuğun hâli: havaya göre ne kadarı eksik ---- */
function feelNow(p:Phase|null=phase){
  for(const k of both){
    const l=p?.asks[k.who]??[],left=l.filter(a=>!Object.values(k.on).includes(a.en)).length/Math.max(1,l.length),r=p?.id;
    k.cold=r==='snow'||r==='twist'?left:r==='windy'?left*.6:0;k.hot=r==='beach'?left:0;k.wet=r==='rain'&&k.on.over!=='raincoat'&&!k.on.hold?.8:0;
    moods[k.who]=k.cold>.45?'cold':k.hot>.45?'hot':k.wet?'sad':r==='night'&&left>.4?'tired':'smile';
  }
}
/* ---- askı ---- */
const CELL=(n:string)=>{const extra=n in OWN,i=extra?OWN[n]:ART.items[n]??0,{cols:c,rows:r}=extra?two:ART;return`background-image:url("${extra?files['grade2-items']:files.items}");background-size:${c*100}% ${r*100}%;background-position:${i%c/(c-1)*100}% ${r>1?Math.floor(i/c)/(r-1)*100:0}%`;};
const cellOf=(i:Item,w:Who)=>[`${i.en}_${w}`,i.en,`${i.en}_can`,`${i.en}_elif`].find(n=>n in ART.items||n in OWN)??i.en;
const pic=(i:Item,w:Who,cls='pic')=>{const e=document.createElement('span');e.className=cls;e.style.cssText=CELL(cellOf(i,w));return e;};
let drag:{el:HTMLElement;id:number;x:number;y:number;moved:boolean}|null=null;
const mid=(e:Element)=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width};};
function hang(r:Round){
  $('row').classList.remove('gone');$('row').replaceChildren(...r.shown.map((it,i)=>{
    const e=document.createElement('button'),nest=el('span','nest'),read=store.mode==='read';e.className='item';e.dataset.item=it.en;e.setAttribute('aria-label',it.en);e.style.animationDelay=`${-i*.7}s`;nest.style.animationDelay=i*70+'ms';
    if(read){const tag=el('span','tag',it.en);tag.style.setProperty('--n',String(Math.max(5,it.en.length)));e.append(tag);e.classList.add('word');}else e.append(pic(it,r.who));nest.append(e);
    e.addEventListener('pointerdown',v=>{if(v.button||busy||drag)return;audio.unlock();drag={el:e,id:v.pointerId,x:v.clientX,y:v.clientY,moved:false};try{e.setPointerCapture(v.pointerId);}catch{/* eski tarayıcı */}});
    e.addEventListener('pointermove',v=>{if(!drag||drag.el!==e||drag.id!==v.pointerId)return;const dx=v.clientX-drag.x,dy=v.clientY-drag.y;look={x:v.clientX,y:v.clientY,at:performance.now()};if(!drag.moved&&Math.hypot(dx,dy)<14)return;drag.moved=true;e.classList.add('held');e.style.transform=`translate(${dx}px,${dy}px) scale(1.08)`;});
    const end=(v:PointerEvent,ok:boolean)=>{if(!drag||drag.el!==e||drag.id!==v.pointerId)return;const d=drag;drag=null;const u=stage.foot.u,k=kids[r.who],near=Math.abs(v.clientX-stage.foot.x-k.x*u)<u*2.1&&v.clientY<stage.foot.y+u*.6;if(!busy&&ok&&(!d.moved||near)){void choose(r,it,e);return;}e.classList.remove('held');e.style.transform='';};
    e.addEventListener('pointerup',v=>end(v,true));e.addEventListener('pointercancel',v=>end(v,false));e.addEventListener('click',v=>{if(v.detail===0&&!busy){audio.unlock();void choose(r,it,e);}});return nest;}));
}
async function fly(e:HTMLElement,k:Kid,i:Item,ms=360){const m=mid(e),p=stage.toScreen(k,0,i.y),z=stage.foot.u*3/m.w,s=e.style.transform.match(/translate\(([-\d.]+)px, ?([-\d.]+)px\)/),sx=s?+s[1]:0,sy=s?+s[2]:0;audio.play('whoosh',.9);e.classList.add('held');await tween(ms,q=>{e.style.transform=`translate(${sx+(p.x-m.x)*q}px,${sy+(p.y-m.y)*q-Math.sin(q*Math.PI)*H*.07}px) scale(${1.08+(z-1.08)*q})`;});}
const wait=()=>new Promise<void>(ok=>{answered=ok;}),answer=()=>{const f=answered;answered=null;f?.();};
function mark(){marks.push({team,gold:!misses});at++;hud();}
/** Takımlarda sıra geçer. */
async function turn(id:number,say=false){if(!store.teams)return id===run;team=team?0:1;hud();if(say){show(team?'Blue team, your turn!':'Red team, your turn!');await speak(team?'Blue team, your turn!':'Red team, your turn!');}return id===run;}
async function choose(r:Round,it:Item,e:HTMLElement){
  if(busy)return;const id=run,k=kids[r.who];busy=true;audio.stop();document.querySelectorAll('.item').forEach(x=>x.classList.remove('hint'));await fly(e,k,it,store.mode==='storm'?240:360);if(id!==run)return;
  if(it===r.item){
    e.style.visibility='hidden';k.on=wear(k.on,it.en);k.fresh=it.en;k.pop=0;void tween(520,q=>{k.pop=q;},q=>q);const p=stage.toScreen(k,0,it.y);audio.play('pop');audio.play('right',.7);burst(p.x,p.y,22);k.cheer=1.1;feelNow();moods[r.who]='laugh';mark();const line=store.mode!=='storm'&&book.got?.(it.en)||nameOf(it);show(line,it.en,'= '+it.tr);$('row').classList.add('gone');
    await Promise.all([speak(line,line===nameOf(it)?null:k),sleep(store.mode==='storm'?700:1250)]);if(id===run)answer();return;
  }
  misses++;const odd=r.phase.odd.includes(it.en);
  if(store.mode==='storm'){ // Yarışta kısa: süre gider, soru sürer
    audio.play('boing',.7);k.shake=1;moods[r.who]='sad';e.classList.remove('held');e.style.transform='';if(clock)clock.left-=3;await sleep(450);
  }else if(!odd){ // Havaya uygun ama istenen değil
    audio.play('boing',.7);k.shake=1;moods[r.who]='sad';show(nameOf(it),it.en,'= '+it.tr);e.classList.remove('held');e.style.transform='';await Promise.all([speak(nameOf(it)),sleep(1000)]);
  }else await slip(r.phase.slip,it,e,k,id);
  if(id!==run)return;feelNow(r.phase);if(store.teams&&!await turn(id))return;if(misses>1)document.querySelector(`.item[data-item="${r.item.en}"]`)?.classList.add('hint');busy=false;repeat();
}
/** Yarışta süre biter: doğrusu gösterilir, puan yazılmaz. */
async function late(){
  if(busy||!round||!clock)return;busy=true;const id=run,r=round;audio.stop();audio.play('boing',.7);kids[r.who].shake=1;moods[r.who]='sad';document.querySelector(`.item[data-item="${r.item.en}"]`)?.classList.add('hint');show(nameOf(r.item),r.item.en,'= '+r.item.tr);at++;hud();await Promise.all([speak(nameOf(r.item)),sleep(1100)]);if(id===run)answer();
}
/** Yanlış havada giyilen şey: buz tutar, terletir, ıslatır, uçar ya da güldürür. Sonra askıya döner. */
async function slip(kind:Slip,it:Item,e:HTMLElement,k:Kid,id:number){
  const u=stage.foot.u,o=other(k),om=moods[o.who],line=book.slip[kind](k.who),home=()=>{e.classList.remove('held');e.style.transform='';e.style.visibility='';};
  e.style.visibility='hidden';k.trial=it.en;k.fresh=it.en;k.pop=0;void tween(400,q=>{k.pop=q;},q=>q);audio.play('pop',.7);poof(k,10);show(nameOf(it),it.en,'= '+it.tr);
  const first=async(m:Mouth,sfx:()=>void)=>{moods[k.who]=m;moods[o.who]='oh';sfx();await Promise.all([speak(nameOf(it)),sleep(1000)]);return id===run;},then=async()=>{show(line);await Promise.all([speak(line),sleep(1200)]);return id===run;};
  if(kind==='freeze'){
    const was=k.cold;k.cold=1;stage.wind=1.4;if(!await first('cold',()=>audio.play('teeth',.9)))return;audio.play('freeze',.9);lock.add(k);await tween(420,q=>{k.ice=q;},back);k.ice=1;if(!await then())return;k.shake=1;audio.play('crack',.6,1.3);await sleep(420);if(id!==run)return;audio.play('crack');shards(k);k.ice=0;k.cold=was;lock.delete(k);k.squash=-.06;
  }else if(kind==='melt'){
    k.hot=1;if(!await first('hot',()=>audio.play('steam')))return;audio.play('steam',1,.8);if(!calm)for(let i=0;i<26;i++){const p=stage.toScreen(k,rnd(-1.1,1.1),rnd(-3.8,-1));bit({kind:'steam',x:p.x,y:p.y,vy:rnd(-1.8,-.8)*u,r:rnd(.2,.35)*u,grow:rnd(.3,.6)*u,rot:rnd(0,6),age:-i*.05,life:1.3});}if(!await then())return;k.hot=.4;
  }else if(kind==='wet'){
    if(!await first('oh',()=>{}))return;audio.play('splash');k.wet=1.3;k.shake=1;moods[k.who]='sad';if(!calm)for(let i=0;i<46;i++){const p=stage.toScreen(k,rnd(-1,1),rnd(-5.4,-4.2));bit({kind:'drop',x:p.x,y:p.y,vx:rnd(-2.4,2.4)*u,vy:rnd(-1,2)*u,g:11*u,r:rnd(.06,.14)*u,age:-i*.008,life:.9,color:i%3?'#8cc6f5':'#d8eeff'});}if(!await then())return;
  }else if(kind==='blow'){
    if(!await first('oh',()=>{}))return;stage.wind=2.4;stage.gust=1.6;audio.play('whoosh',1,.7);k.trial='';e.style.visibility='';const b=e.style.transform.match(/translate\(([-\d.]+)px, ?([-\d.]+)px\)/),x0=b?+b[1]:0,y0=b?+b[2]:0;const said=then();await tween(950,q=>{e.style.transform=`translate(${x0+q*W*.9}px,${y0-q*H*.55+Math.sin(q*9)*u*.5}px) rotate(${q*640}deg) scale(1.1)`;},q=>q*q);if(!await said)return;
  }else{o.cheer=.9;if(!await first('oh',()=>{audio.play('giggle');moods[o.who]='laugh';}))return;moods[o.who]='laugh';audio.play('giggle',.8,1.1);k.shake=.6;if(!await then())return;}
  k.trial='';poof(k,8);moods[o.who]=om;home();await sleep(380);
}
/* ---- iki seçenekli soru ---- */
type Card={key:string;label:string;draw:(c:HTMLCanvasElement)=>void};
const faceCard=(key:string,label:string,who:Who,mouth:Mouth):Card=>({key,label,draw:c=>stage.portrait(c,kids[who],mouth)});
async function pick(q:string,list:Card[],yes:string,id:number){
  misses=0;ask=yes;$('rack').classList.add('asking');$('row').classList.remove('gone');
  $('row').replaceChildren(...shuffle(list).map(f=>{const b=document.createElement('button'),c=document.createElement('canvas'),s=document.createElement('b');b.className='face';b.dataset.face=f.key;c.width=c.height=360;s.textContent=f.label;f.draw(c);b.append(c,s);
    b.onclick=()=>{if(busy)return;audio.unlock();if(f.key===yes){busy=true;b.classList.add('yes');const m=mid(b);burst(m.x,m.y,16);audio.play('right',.7);answer();}else{audio.play('boing',.7);b.classList.remove('no');void b.offsetWidth;b.classList.add('no');void speak('Try again!').then(()=>{if(!busy&&id===run)repeat();});}};return b;}));
  repeat=()=>{show(q);void speak(q);};busy=false;repeat();await wait();ask='';return id===run;
}
const unask=()=>{$('row').replaceChildren();$('rack').classList.remove('asking');};
async function feel([who,yes,no]:[Who,Mood,Mood],id:number){
  if(!await pick(feelLine(who,yes,no),[yes,no].map(m=>faceCard(m,m,who,FACE[m])),yes,id))return;const full=isLine(who,yes);show(full,yes);await Promise.all([speak(full),sleep(800)]);if(id===run)unask();
}
/* 2. sınıfın iki sorusu: "How's the weather?" ve "What colour is his coat?" */
const SKY=['sunny','hot','warm','cold','raining','snowing','windy','cloudy'],PAINT:Record<string,string>={red:'#e0342b',blue:'#2f78d0',green:'#2f8f5b',yellow:'#ffcb2e',pink:'#f2607a',purple:'#8a3fc2',white:'#ffffff'};
const skyCard=(key:string):Card=>({key,label:key,draw:c=>{const i=stage.image('sky'),n=SKY.indexOf(key),g=c.getContext('2d')!,q=(i?.naturalWidth??0)/4;if(i)g.drawImage(i,n%4*q,Math.floor(n/4)*q,q,q,14,14,332,332);}});
const paintCard=(key:string):Card=>({key,label:key,draw:c=>{const g=c.getContext('2d')!;g.translate(180,184);g.beginPath();for(let i=0;i<=72;i++){const a=i/72*Math.PI*2,r=126+15*Math.sin(a*5+1)+9*Math.sin(a*3);g.lineTo(Math.cos(a)*r,Math.sin(a)*r);}g.closePath();g.fillStyle=PAINT[key];g.fill();g.lineWidth=7;g.strokeStyle='rgba(35,65,92,.35)';g.stroke();g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.ellipse(-48,-62,34,17,-.6,0,Math.PI*2);g.fill();}});
async function ask2(q:string,yes:string,no:string,card:(k:string)=>Card,id:number){if(!await pick(q,[card(yes),card(no)],yes,id))return;const full=its(yes);show(full,yes);await Promise.all([speak(full),sleep(1100)]);if(id===run)unask();}
/** Rüzgâr birinin ceketini kapar: "Whose jacket is this?" */
async function whose(en:string,id:number){
  const who:Who=Math.random()<.5?'can':'elif',k=kids[who],it=kind(en),full=ownLine(who,en),slot=it.slot,e=el('span','stray');e.append(pic(it,who));stage.wind=2.4;stage.gust=1.6;audio.play('whoosh',1,.7);moods.can=moods.elif='oh';
  const {[slot]:_,...rest}=k.on;k.on=rest as Outfit;poof(k,8);$('ui').append(e);const p=stage.toScreen(k,0,it.y),w=stage.foot.u*3,tall=W<H,tx=tall?W/2:W*.735,ty=tall?stage.foot.y+(H-stage.foot.y)*.2:H*.24,z=tall?.75:.95;e.style.width=w+'px';
  await tween(1300,q=>{const a=q*Math.PI*2;e.style.transform=`translate(${p.x-w/2+(tx-p.x)*q+Math.sin(a)*W*.06}px,${p.y-w/2+(ty-p.y)*q-Math.sin(q*Math.PI)*H*.16}px) rotate(${q*720}deg) scale(${1+(z-1)*q})`;});if(id!==run){e.remove();return;}e.classList.add('hang');$('rack').classList.add('whose');
  if(await pick(whoseLine(en),BOTH.map(w=>faceCard(w,w==='can'?'Can':'Elif',w,'smile')),who,id)){show(full,en);unask();$('rack').classList.remove('whose');e.classList.remove('hang');await tween(500,q=>{e.style.transform=`translate(${tx-w/2+(p.x-tx)*q}px,${ty-w/2+(p.y-ty)*q}px) scale(${z+(1-z)*q})`;});if(id===run){k.on=wear(k.on,en);k.fresh=en;k.pop=0;void tween(500,q=>{k.pop=q;},q=>q);k.cheer=1;moods.can=moods.elif='laugh';audio.play('pop');await Promise.all([speak(full),sleep(900)]);}}
  e.remove();$('rack').classList.remove('whose');
}
/* ---- oyun ---- */
function hud(){
  $('prog').querySelector('i')!.style.width=at/Math.max(1,total)*100+'%';$('prog').querySelector('b')!.textContent=`${Math.min(at+1,total)} / ${total}`;$('teams').hidden=!store.teams;document.body.dataset.team=screen==='play'&&store.teams?(team?'blue':'red'):'';
  document.querySelectorAll('#teams .team').forEach((e,i)=>{e.querySelector('i')!.textContent=String(points(marks,i));e.classList.toggle('on',i===team);});
}
function undress(){for(const k of both)Object.assign(k,{trial:'',cold:0,hot:0,wet:0,ice:0,cheer:0,shake:0,fresh:'',pop:1,on:{top:'T-shirt',bottom:'jeans',feet:'shoes'}});moods.can=moods.elif='smile';lock.clear();}
async function crow(){audio.play('crow');for(let i=0;i<3;i++)await tween(170,q=>{stage.cock.hop=Math.sin(q*Math.PI);stage.cock.lean=Math.sin(q*Math.PI*2)*.12;});stage.cock.hop=stage.cock.lean=0;}
/** Eski yerden yenisine: horoz döner, hava ekranı soldan kaplar, çocuklar yolda üstünü değiştirir. */
async function travel(room:Room,ms:number,change:()=>void,id:number){
  await Promise.race([stage.load([sheet(room)]).catch(()=>{}),new Promise(r=>setTimeout(r,8000))]);if(id!==run)return;stage.from=stage.now;stage.now=room;stage.front=0;void tween(ms*1.35,q=>{stage.cock.spin=q*Math.PI*12;},q=>1-Math.pow(1-q,2.4));audio.play('whoosh',.8,.6);let done=false;
  await tween(ms,q=>{stage.front=q;if(!done&&q>.35){done=true;both.forEach(k=>poof(k,18));change();}});if(!done)change();if(id===run){stage.front=1;stage.from=room;}
}
const dress=(o:Record<Who,Outfit>)=>{for(const w of BOTH)Object.assign(kids[w],{on:{...o[w]},trial:'',fresh:'',pop:1,ice:0});};
async function start(){
  const id=++run;audio.unlock();audio.stop();drag=null;screen='play';busy=true;party=false;answered=null;clock=null;at=misses=0;marks=[];team=0;shots=[];stage.bits=[];stage.cock.spin=stage.flash=0;undress();
  for(const s of ['title','end','shot','time'])$(s).hidden=true;for(const s of ['top','bottom'])$(s).hidden=false;$('rack').hidden=true;$('rack').classList.remove('asking','whose');$('row').replaceChildren();document.querySelectorAll('.stray').forEach(e=>e.remove());
  if(store.mode==='storm')await storm(id);else await story(id);if(id===run)void finish(id);
}
async function story(id:number){
  const list=book.phases.filter(p=>store.scene<0||p.scene===store.scene),on:Record<Who,Outfit>={can:kids.can.on,elif:kids.elif.on},plans=list.map(p=>{let l=plan(p,on,Math.random,book.items);if(test&&query.has('rounds'))l=l.slice(0,+query.get('rounds')!);for(const w of BOTH)on[w]=l.filter(r=>r.who===w).reduce((o,r)=>wear(o,r.item.en),p.start?.[w]??on[w]);return l;});
  total=plans.reduce((n,l)=>n+l.length,0);hud();layout();
  for(let i=0;i<list.length;i++){void(list[i+1]&&stage.load([sheet(list[i+1].room)]).catch(()=>{}));await chapter(list[i],plans[i],id);if(id!==run)return;}
}
async function chapter(p:Phase,l:Round[],id:number){
  phase=p;$('rack').hidden=true;stage.bits=stage.bits.slice(-40);const c=stage.cockAt();if(c)look={x:c.x,y:c.y,at:performance.now()+2200};moods.can=moods.elif='oh';$('say').textContent='';await crow();if(id!==run)return;
  setAir(weatherOf(p,0));if(p.room!==stage.now)await travel(p.room,2300,()=>{if(p.start)dress(p.start);feelNow(p);},id);else{if(p.start)dress(p.start);feelNow(p);await sleep(600);}if(id!==run)return;layout();feelNow(p);if(p.id==='rain')audio.play('thunder',.6);if(p.id==='party')moods.can=moods.elif='laugh';
  for(let i=0;i<p.intro.length;i++){const [s,hot,by]=p.intro[i];setAir(weatherOf(p,i));if(p.id==='rain'&&i){stage.bolt=.8;audio.play('thunder',.8);}if(by)kids[by].cheer=.5;show(s,hot);await Promise.all([speak(s,by?kids[by]:null),sleep(1300)]);if(id!==run)return;}
  $('rack').hidden=false;layout();if(p.sky){setAir(weatherOf(p,9));if(p.id==='rain'){stage.bolt=.8;audio.play('thunder',.8);}await ask2(WEATHER,...p.sky,skyCard,id);if(id!==run)return;}if(p.feel){moods[p.feel[0]]=FACE[p.feel[1]];await feel(p.feel,id);if(id!==run)return;}
  if(store.teams&&!at){team=1;if(!await turn(id,true))return;}
  for(let i=0;i<l.length;i++){
    const r=l[i],k=kids[r.who];round=r;misses=0;hud();feelNow(p);for(const x of both)x.cheer=0;if(p.id==='party'&&!i)moods[other(k).who]='smile';hang(r);
    if(r.who!==l[i-1]?.who)void tween(420,q=>{k.lift=Math.max(k.lift,Math.sin(q*Math.PI)*.3);});repeat=()=>{show(r.say,r.hot,'',store.mode==='read'&&!r.clue&&misses<2);void speak(r.say,r.clue||/^I /.test(r.say)?k:own(r.who));};busy=false;repeat();await wait();if(id!==run)return;busy=true;
    if(l[i+1]?.who!==r.who){$('row').replaceChildren();k.cheer=1.4;feelNow(p);moods[r.who]='laugh';const s=p.praise?.[r.who]??book.praise;show(s);await Promise.all([speak(s),sleep(1000)]);if(id!==run)return;}
    if(store.teams&&i<l.length-1&&!await turn(id))return;
  }
  round=null;$('row').replaceChildren();if(p.whose){await whose(p.whose,id);if(id!==run)return;}
  if(p.colour){const [w,en,yes,no]=p.colour,k=kids[w];if(Object.values(k.on).includes(en)){k.cheer=.7;await ask2(colourLine(w,en),yes,no,paintCard,id);if(id!==run)return;}}
  if(p.wears)await photo(p,id);if(store.teams&&id===run)await turn(id);
}
/** Bölümün fotoğrafı: ne giydikleri okunur, resim albüme girer. */
async function photo(p:Phase,id:number){
  $('rack').hidden=true;moods.can=moods.elif='laugh';for(const k of both){k.cheer=.5;k.look=[0,0];}look.at=-9e9;await sleep(500);if(id!==run)return;const scene=book.phases.filter(q=>q.scene===p.scene&&(q.id===p.id||(p.id==='twist'&&q.id==='beach'))),words=[...new Set(scene.flatMap(q=>[...q.asks.can,...q.asks.elif].map(a=>a.en)))],s:Shot={scene:p.id,canvas:snap(),words,wears:p.wears!};shots.push(s);
  audio.play('photo');stage.flash=1.2;void tween(700,q=>{stage.flash=1.2*(1-q);});const c=$<HTMLCanvasElement>('shotpic');copy(s.canvas,c);$('shot').hidden=false;
  for(const w of BOTH){$('shotline').textContent=p.wears![w];show(p.wears![w]);await speak(p.wears![w],own(w));await sleep(250);if(id!==run)return;}$('shot').hidden=true;
}
/** Ekrandaki sahnenin çocukların çevresindeki parçası */
function snap(){
  for(const k of both)Object.assign(k,{blink:3,mouth:'laugh',cold:0,hot:0,wet:0,shake:0,ice:0,pop:1,arm:Math.min(k.arm,70)});const keepBits=stage.bits,f=stage.flash;stage.bits=[];stage.flash=0;stage.draw(both,1);stage.bits=keepBits;stage.flash=f;const c=document.createElement('canvas'),g=c.getContext('2d')!,D=stage.dpr,u=stage.foot.u,w=u*6.6,h=w*.86,y0=Math.max(0,stage.foot.y+u*.35-h);c.width=900;c.height=Math.round(900*h/w);g.imageSmoothingQuality='high';g.drawImage(stage.c,Math.max(0,(stage.foot.x-w/2)*D),y0*D,w*D,h*D,0,0,c.width,c.height);return c;
}
const copy=(a:HTMLCanvasElement,b:HTMLCanvasElement)=>{b.width=a.width;b.height=a.height;b.getContext('2d')!.drawImage(a,0,0);};
/* ---- fırtına yarışı ---- */
async function storm(id:number){
  const l=race(test&&query.has('rounds')?+query.get('rounds')!:store.teams?16:14,Math.random,book),T=store.speed==='fast'?8:15;total=l.length;hud();layout();show('Are you ready?');void stage.load(l.slice(0,3).map(r=>sheet(r.phase.room))).catch(()=>{});await Promise.all([crow(),speak('Are you ready?')]);if(id!==run)return;$('time').hidden=false;if(store.teams)team=1;
  for(let i=0;i<l.length;i++){
    const r=l[i],p=r.phase,k=kids[r.who];phase=p;round=r;misses=0;$('rack').hidden=true;$('time').style.setProperty('--t','1');$('time').classList.remove('low-time');void stage.load(l.slice(i+1,i+3).map(q=>sheet(q.phase.room))).catch(()=>{});setAir(weatherOf(p,9));
    const rest=(w:Who):Outfit=>w===r.who?r.on:p.start?.[w]??book.phases.find(q=>q.scene===p.scene&&q.start)!.start![w];await travel(p.room,store.speed==='fast'?700:1000,()=>{dress({can:rest('can'),elif:rest('elif')});feelNow(p);},id);if(id!==run)return;if(!await turn(id))return;
    hud();$('rack').hidden=false;layout();for(const x of both)x.cheer=0;hang(r);clock={left:T,all:T};repeat=()=>{show(r.say,r.hot);void speak(r.say,/^I /.test(r.say)?k:own(r.who));};busy=false;repeat();await wait();clock=null;if(id!==run)return;busy=true;$('row').replaceChildren();
  }
  round=null;$('time').hidden=true;moods.can=moods.elif='laugh';shots=[{scene:'storm',canvas:snap(),words:[...new Set(l.map(r=>r.item.en))],wears:{}}];
}
/* ---- son: albüm ---- */
async function finish(id:number){
  busy=true;for(const s of ['rack','top','bottom','time','shot'])$(s).hidden=true;screen='end';phase=null;setAir({...CALM,sun:stage.now==='night'?0:.5,snowing:stage.now==='snow'?.5:0,bow:stage.now==='party'?1:0});for(const k of both){Object.assign(k,{cold:0,hot:0,wet:0,cheer:.5});moods[k.who]='laugh';}layout();stage.bits=[];document.body.dataset.team='';
  const a=points(marks,0),b=points(marks,1),win=!store.teams?'Well done!':a===b?"It's a draw!":a>b?'Red team wins!':'Blue team wins!',h=$('etitle');h.textContent=win;h.className=store.teams&&a!==b?(a>b?'red':'blue'):'';
  $('result').replaceChildren(...store.teams?[['red',a],['blue',b]].map(([c,n])=>el('div','team '+c,c==='red'?'Red':'Blue',Object.assign(document.createElement('i'),{textContent:String(n)}))):[store.mode==='storm'?`${marks.length} / ${total} ★`:`${marks.filter(m=>m.gold).length} / ${total} ★`]);
  $('album').replaceChildren(...shots.length>1?shots.map((s,i)=>{const b=document.createElement('button'),c=document.createElement('canvas');b.setAttribute('aria-label',s.scene);c.width=150;c.height=129;c.getContext('2d')!.drawImage(s.canvas,0,0,150,129);b.append(c);b.onclick=()=>{audio.unlock();leaf(i);void read(s);};return b;}):[]);
  $('end').hidden=false;leaf(shots.length-1);layout();party=true;audio.play('win');await sleep(400);await speak(win);if(id===run)$('more').focus({preventScroll:true});
}
let page=0;
function leaf(i:number){
  const s=shots[i];if(!s)return;page=i;copy(s.canvas,$<HTMLCanvasElement>('photo'));$('caption').textContent=s.wears.can??'';$('caption').hidden=!s.wears.can;[...$('album').children].forEach((e,j)=>e.classList.toggle('on',j===i));
  $('worn').replaceChildren(...s.words.slice(0,14).map((en,n)=>{const it=kind(en),b=document.createElement('button');b.dataset.word=en;b.append(pic(it,n%2?'can':'elif'),Object.assign(document.createElement('span'),{textContent:en,className:en.length>9?'long':''}));b.onclick=()=>{audio.unlock();void speak(nameOf(it));};return b;}));$('worn').classList.toggle('many',s.words.length>6);
}
async function read(s:Shot,list:readonly Who[]=BOTH){const id=run;for(const w of list)if(s.wears[w]){$('caption').textContent=s.wears[w]!;await speak(s.wears[w]!,own(w));if(id!==run||audio.talking||shots[page]!==s)return;}}
$('photo').onclick=v=>{const s=shots[page],r=$('photo').getBoundingClientRect(),w:Who=v.clientX<r.left+r.width/2?'can':'elif';if(!s?.wears[w])return;audio.unlock();$('caption').textContent=s.wears[w]!;const q=book.got?WHAT:w==='can'?'What is he wearing?':'What is she wearing?';void speak(q).then(()=>{if(!audio.talking&&screen==='end'&&shots[page]===s)void read(s,[w]);});};
function title(){
  run++;answered=null;drag=null;clock=null;audio.stop();screen='title';busy=true;party=false;phase=round=null;stage.now=stage.from='autumn';stage.front=1;stage.flash=0;stage.bits=[];setAir({...CALM,sun:.7});undress();document.querySelectorAll('.stray').forEach(e=>e.remove());for(const s of ['rack','top','bottom','end','shot','time'])$(s).hidden=true;$('title').hidden=false;document.body.dataset.team='';menu();layout();for(const k of both)k.cheer=1;
}
/* ---- düğmeler ---- */
function radio<T extends string>(host:string,list:readonly [T,string,string][],get:()=>T,put:(v:T)=>void){$(host).replaceChildren(...list.map(([v,en,t])=>{const b=document.createElement('button');b.setAttribute('role','radio');b.dataset.v=v;b.setAttribute('aria-checked',String(get()===v));b.append(en,small(t));b.onclick=()=>{put(v);audio.unlock();audio.play('tap');keep();menu();layout();};return b;}));}
/** Sınıf değişince içerik, ses ve resimler de değişir. */
function level(g:2|3){store.grade=g;book=g===2?GRADE2:GRADE3;audio.use(g);if(screen==='title')audio.warm();void more().catch(()=>{});}
const more=()=>stage.load(store.grade===2?['grade2','grade2-items','sky']:[]);
function menu(){
  radio<'2'|'3'>('grades',[['2','Grade 2',`${GRADE2.items.length} kelime`],['3','Grade 3',`${GRADE3.items.length} kelime`]],()=>String(store.grade) as '2'|'3',v=>level(Number(v) as 2|3));
  radio<Mode>('modes',[['listen','Listen','Dinle, giydir'],['read','Read','Kelimeyi oku'],['storm','Storm race','Fırtına yarışı']],()=>store.mode,v=>store.mode=v);
  radio<'1'|'2'>('players',[['1','1 player','Tek kişi'],['2','2 teams','İki takım']],()=>store.teams?'2':'1',v=>store.teams=v==='2');
  radio<'slow'|'fast'>('speed',[['slow','Slow','15 saniye'],['fast','Fast','8 saniye']],()=>store.speed,v=>store.speed=v);
  const st=store.mode==='storm';$('speed').hidden=!st;$('places').hidden=st;
  $('scenes').replaceChildren(...[-1,0,1,2,3,4,5].map(n=>{const b=document.createElement('button');b.setAttribute('role','radio');b.dataset.v=String(n);b.setAttribute('aria-checked',String(store.scene===n));b.setAttribute('aria-label',n<0?'All day':book.scenes[n][0]);if(n<0)b.textContent='All';else b.style.cssText=`background-image:url("${files.thumbs}");background-position:${n*20}% 0`;b.onclick=()=>{store.scene=n;audio.unlock();audio.play('tap');keep();menu();};return b;}));
  const [en,tr]=store.scene<0?['All day','Bütün gün, 6 yer']:book.scenes[store.scene];$('place').replaceChildren(en,small(tr));$('sound').dataset.level=String(store.sound);
}
$('play').onclick=$('more').onclick=()=>void start();$('home').onclick=$('exit').onclick=title;$('again').onclick=()=>{if(screen==='play'&&!busy){audio.unlock();repeat();}};
$('sound').onclick=()=>{store.sound=((store.sound+2)%3) as 0|1|2;audio.unlock();audio.set(store.sound);keep();$('sound').dataset.level=String(store.sound);};
($('site') as HTMLAnchorElement).href=homeUrl(location.search||`?grade=${store.grade}&unit=3`);
$('stage').addEventListener('pointerdown',v=>{look={x:v.clientX,y:v.clientY,at:performance.now()};if(screen!=='title')return;audio.unlock();for(const k of both)if(Math.abs(v.clientX-stage.foot.x-k.x*stage.foot.u)<stage.foot.u*1.4&&v.clientY>stage.foot.y-stage.foot.u*5){k.cheer=1.1;audio.play('pop');}const c=stage.cockAt();if(c&&Math.hypot(v.clientX-c.x,v.clientY-c.y)<stage.foot.u*1.2)void crow();});
addEventListener('resize',()=>{layout();});addEventListener('contextmenu',e=>e.preventDefault());audio.set(store.sound);
/* ---- açılış ---- */
void(async()=>{
  $<HTMLImageElement>('logo').src=files.logo;stage.now=stage.from='autumn';requestAnimationFrame(frame);layout();
  const go=async()=>{await stage.load(['can','elif','all',sheet('autumn'),'items',...store.grade===2?['grade2','grade2-items','sky']:[]],k=>{$('bar').style.width=k*100+'%';});await Promise.all(['400 20px Titan','700 20px Andika'].map(f=>document.fonts?.load?.(f).catch(()=>{})));};
  try{await go();}catch{$('loadnote').textContent='Resimler inmedi. Yeniden deneniyor…';await new Promise(r=>setTimeout(r,1500));try{await go();}catch{$('loadnote').textContent='Bağlantı yok. Sayfayı yenileyin.';return;}}
  await $<HTMLImageElement>('logo').decode?.().catch(()=>{});$('loading').hidden=true;audio.use(store.grade);title();audio.warm();void stage.load([sheet(book.phases.find(p=>p.scene===Math.max(0,store.scene))!.room)]).catch(()=>{});
})();
if(test)Object.assign(window,{weather:{get state(){return{grade:store.grade,screen,busy,at,total,mode:store.mode,want:round?.item.en,who:round?.who,phase:phase?.id??'',ask,misses,team,marks,gold:marks.filter(m=>m.gold).length,front:stage.front,on:{can:kids.can.on,elif:kids.elif.on},ice:[kids.can.ice,kids.elif.ice],trial:kids.can.trial||kids.elif.trial,shots:shots.map(s=>s.scene)};},lines:LINES.length+LINES2.length,/** Testte süre durur; bu onu bitirir */expire(){if(clock)clock.left=0;},get left(){return clock?.left??-1;}}});
