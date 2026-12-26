import {ACTS,Bubbles,cardsOf,check,pairsOf,partsOf,points,sentenceOf,totalOf,trayOf,type Act,type Level,type Mark,type Mode,type Pair,type Which} from './rules';
import {FIG,KIDS,Stage,type Art,type Bit,type Kid,type Pose,type Toy} from '../achoo/stage';
import {SLOTS} from '../achoo/rules';
import {ClubAudio} from './audio';
import {homeUrl} from '../../engine/world';
import {loadPictures,type WordPictures} from '../../engine/pictures';
import type {BankWord} from '../../engine/bank';
import toys from '../achoo/img/art.json';
import rooms from './img/rooms.json';
/* Çocuklar games/achoo oyuncaklarıdır; park, logo ve sesler bu oyunundur. */
const imgs={...import.meta.glob('../achoo/img/{all,max,lily,sam,zoe}.webp',{eager:true,query:'?url',import:'default'}),...import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'})} as Record<string,string>,files=Object.fromEntries(Object.entries(imgs).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const query=new URLSearchParams(location.search),test=query.has('test'),fast=test?.1:1,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,audio=new ClubAudio();
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms*fast)),rnd=(a:number,b:number)=>a+Math.random()*(b-a),clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
/* ---- ayarlar: yalnız bu cihazda; öğrenci bilgisi yok ---- */
const store={mode:'words' as Mode,set:'all' as Which,level:'easy' as Level,teams:false,hide:false,sound:2 as 0|1|2,low:false};
try{Object.assign(store,JSON.parse(localStorage.getItem('free-time')||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem('free-time',JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'end';
const KIDLIST=Object.keys(KIDS) as Kid[];
let screen:Screen='title',run=0,busy=true,toy:Toy|null=null,marks:Mark[]=[],total=1,team:0|1=0,misses=0,peeked=false,asked:Act|undefined,pair:Pair|undefined,kidAt=Math.floor(Math.random()*4),answered:(()=>void)|null=null,repeat:()=>void=()=>{};
let talking=false,mood:Pose['mouth']='smile',cheer=0,party=false,blinkAt=1.5,look={x:0,y:0,at:-9e9},pictures:WordPictures|undefined;
const pics=new Map<Act,string|undefined>();
const stage=new Stage($<HTMLCanvasElement>('stage'),files,{sheets:(toys as unknown as Art).sheets,rooms:rooms as unknown as Art['rooms']});stage.pole=false;stage.low=store.low;
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k*k*(3-2*k);
function tween(ms:number,f:(k:number)=>void,ease:(k:number)=>number=smooth){return new Promise<void>(ok=>{let a=0;const T=calm?1:ms*fast,g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
const PAPER=['#F2607A','#FFD235','#4FB4F0','#5FC96B','#B07AF0','#FF8A3C'];
const bit=(b:Partial<Bit>&Pick<Bit,'kind'|'x'|'y'>)=>stage.bits.push({vx:0,vy:0,g:0,r:8,grow:0,rot:0,vr:0,age:0,life:1,color:'#fff',...b});
function burst(x:number,y:number,n:number,k=1){if(calm)return;const u=stage.foot.u*1.3;for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(1,3)*u*k;bit({kind:i%3?'star':'dot',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-u*1.2*k,g:u*5,r:rnd(.06,.15)*u*k,rot:a,vr:rnd(-7,7),life:rnd(.5,1.1),color:PAPER[i%6]});}bit({kind:'ring',x,y,r:u*.2,grow:u*2.2,life:.35});}
function puffs(x:number,y:number,n:number){if(calm)return;const u=stage.foot.u;for(let i=0;i<n;i++)bit({kind:'puff',x:x+rnd(-.6,.6)*u,y:y+rnd(-1.6,1.6)*u,vx:rnd(-2,2)*u,vy:rnd(-1.5,.5)*u,r:rnd(.2,.45)*u,grow:rnd(.3,.8)*u,life:rnd(.35,.7)});}
const mid=(e:Element)=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};};
/** Kutlama tahtanın arkasında kalmasın diye kalpler ve damgalar sayfanın kendisindedir. */
function hearts(n:number){if(calm||test||!toy)return;const h=stage.toScreen(toy,0,-2.6),u=stage.foot.u;for(let i=0;i<n;i++){const e=document.createElement('span');e.className='heart';e.innerHTML=HEART;e.style.cssText=`left:${h.x+rnd(-1.5,1.5)*u}px;top:${h.y-rnd(0,.8)*u}px;width:${rnd(.45,.8)*u}px;animation-delay:${i*.11}s`;$('ui').append(e);setTimeout(()=>e.remove(),1500+i*110);}}
const HEART='<svg viewBox="0 0 24 24"><path d="M12 21C5 15.5 2 12 2 8a5.4 5.4 0 0 1 10-2.8A5.4 5.4 0 0 1 22 8c0 4-3 7.5-10 13z"/></svg>',CROSS='<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg>';
/* ---- yerleşim ---- */
let W=0,H=0;
function layout(){
  W=innerWidth;H=innerHeight;const portrait=W<H;let d=Math.min(devicePixelRatio||1,stage.low?1:2);d=Math.min(d,Math.sqrt((stage.low?1.15e6:3.2e6)/(W*H)));if(stage.c.width!==Math.round(W*d)||stage.c.height!==Math.round(H*d)||stage.dpr!==d)stage.size(W,H,d);
  const k=portrait?clamp(W/400,.8,2.6):clamp(Math.min(W/1080,H/620),.55,4);document.documentElement.style.setProperty('--k',String(k));const em=17*k,want=portrait?'tall':'wide';stage.room=want;if(!stage.has(want))void stage.load([want]).catch(()=>{});
  const r=stage.art.rooms[want],s=Math.max(W/r.w,H/r.h),f=FIG.all,title=screen==='title',b=$('board').style;let foot=portrait?H*.45:0,top=em*(portrait?7.2:4.6);
  if(title&&portrait){top=$('logo').offsetHeight+em;foot=H-$('menu').offsetHeight-em*2.4;}
  if(screen==='end')top=$('end').offsetHeight+em*2;
  const oy=portrait?clamp(foot-r.feet[1]*s,H-r.h*s,0):H-r.h*s;stage.foot.y=portrait?Math.min(foot,r.feet[1]*s+oy):r.feet[1]*s+oy;
  const u=Math.max(12,Math.min((stage.foot.y-top)/(f.bottom-f.top),portrait?W*.2:W*.095)),x=portrait||screen==='end'?W/2:Math.max(u*1.95+em*.4,Math.min(r.feet[0]*s,W*.19));
  stage.view={s,ox:clamp(x-r.feet[0]*s,W-r.w*s,0),oy};stage.foot.x=portrait||screen==='end'?W/2:x;stage.foot.u=u;
  if(portrait){b.left=em*.5+'px';b.top=stage.foot.y+em*1.1+'px';}else{b.left=x+u*2.05+em*.4+'px';b.top=em*4.5+'px';}b.right=em*(portrait?.5:.9)+'px';b.bottom=em*3.1+'px';
  if(store.mode==='words'&&screen==='play')placeBubbles();
}
/* ---- döngü ---- */
let before=0,slow=0,frames=0;
function frame(ms:number){
  requestAnimationFrame(frame);const wide=Math.min(.34,(ms-before)/1000||.016),dt=Math.min(.05,wide),t=ms/1000;before=ms;if(document.hidden)return;
  for(const f of [...tweens])f(wide);stage.step(dt);
  if(toy){
    const p=toy.pose;if(!calm&&!hopping){p.squash+=((Math.sin(t*2.3)*.008)-p.squash)*Math.min(1,dt*8);p.lean+=((party?Math.sin(t*5)*.07:Math.sin(t*1.3)*.012)-p.lean)*Math.min(1,dt*8);p.lift+=((party||cheer>.5?Math.abs(Math.sin(t*7))*.22:0)-p.lift)*Math.min(1,dt*14);}
    cheer=party?1:Math.max(0,cheer-dt*.8);const arm=(mood==='grump'?24:38)+Math.min(1,cheer*2)*(88+(calm?0:Math.sin(t*11)*12))+(calm?0:Math.sin(t*1.7)*2);p.arm+=(arm-p.arm)*Math.min(1,dt*12);
    blinkAt-=dt;if(blinkAt<-.13)blinkAt=rnd(1.8,4.5);p.blink=blinkAt<0;p.mouth=talking?(['talk',mood,'oh','talk'] as const)[Math.floor(t*8)%4]:mood;p.cross=0;
    const c=stage.toScreen(toy,0,-2.42),u=stage.foot.u*3,fresh=ms-look.at<3500,lx=fresh?(look.x-c.x)/u:Math.sin(t*.6)*.5,ly=fresh?(look.y-c.y)/u:Math.sin(t*.9)*.25,m=Math.max(1,Math.hypot(lx,ly));p.look[0]+=(lx/m-p.look[0])*Math.min(1,dt*9);p.look[1]+=(ly/m-p.look[1])*Math.min(1,dt*9);
  }
  if(party&&!calm&&Math.random()<dt*22)bit({kind:'paper',x:rnd(0,W),y:-10,vx:rnd(-20,20),vy:rnd(60,140),g:60,r:rnd(4,8),rot:rnd(0,6),vr:rnd(-4,4),life:5,color:PAPER[Math.floor(rnd(0,6))]});
  stage.draw({t,toy,tiles:[],loose:[],rings:0,hint:'',ring:null,zone:null});
  if(!store.low&&!test&&++frames>90){slow=Math.max(0,slow+(wide>.045?1:-1.2));if(slow>70){store.low=stage.low=true;document.body.classList.add('low');keep();layout();}}
}
/* ---- çocuk ---- */
let hopping=false;
function newToy(k:Kid){toy={kid:k,figure:'all',on:new Map(SLOTS.all.map(s=>[s.id,s.kind])),pose:{arm:38,lift:0,squash:0,lean:0,mouth:'smile',blink:false,cross:0,look:[0,0]},pop:new Map(),shakeSlot:'',shake:0};mood='smile';}
async function nextKid(id:number){
  const k=KIDLIST[++kidAt%4];if(!stage.has(k))await stage.load([k]).catch(()=>{});if(id!==run||!toy)return;const p=toy.pose,m=stage.toScreen(toy,0,-1);hopping=true;await tween(130,q=>{p.squash=.12*q;});if(id===run){audio.play('whoosh',.8);puffs(m.x,m.y,16);newToy(k);const n=toy!.pose;await tween(300,q=>{n.squash=-.1*(1-q);n.lift=Math.sin(q*Math.PI)*.3;});n.lift=0;}hopping=false;
}
/* ---- söz ---- */
const small=(s:string)=>{const m=document.createElement('small');m.lang='tr';m.textContent=s;return m;};
/** İstenen etkinlik renklidir; dinleme kipinde yazı iki yanlıştan sonra görünür. */
function show(text:string,acts:Act[]=[],o:{tr?:string;ask?:boolean}={}){
  const l=$('say');if(o.ask&&store.hide&&misses<2){l.replaceChildren('…');return;}
  const out:(string|Node)[]=[];let rest=text;for(const a of [...acts].sort((x,y)=>text.indexOf(x.en)-text.indexOf(y.en))){const i=rest.indexOf(a.en);if(i<0)continue;const m=document.createElement('em');m.textContent=a.en;out.push(rest.slice(0,i),m);rest=rest.slice(i+a.en.length);}
  l.replaceChildren(...out,rest);if(o.tr)l.append(small(o.tr));
}
async function speak(text:string){if(!toy)return;const v=KIDS[toy.kid],id=run;talking=true;$('again').classList.add('on');await audio.say(text,v.voice,v.pitch);if(id===run||!audio.talking){talking=audio.talking;$('again').classList.toggle('on',talking);}}
const narrate=(s:string)=>audio.say(s,'main');
/* ---- resimler ---- */
function pic(a:Act,cls='pic'){const e=document.createElement('span');e.className=cls;e.setAttribute('role','img');e.setAttribute('aria-label',store.hide?'activity':a.en);const k=pics.get(a);if(k&&pictures)pictures.show(e,k);else{e.textContent=a.en;e.classList.add('txt');}return e;}
const el=(tag:string,cls:string,...kids:(Node|string)[])=>{const e=document.createElement(tag);e.className=cls;e.append(...kids);return e;};
const svg=(s:string,cls:string)=>{const e=el('span',cls);e.innerHTML=s;return e;};
/* ---- parmak: dokun ya da sürükle ---- */
let drag:{el:HTMLElement;id:number;x:number;y:number;moved:boolean;drop:(x:number,y:number)=>void;tap:()=>void}|null=null;
function grip(e:HTMLElement,tap:()=>void,drop:(x:number,y:number)=>void){
  e.addEventListener('pointerdown',v=>{if(v.button||busy||drag||e.classList.contains('off'))return;audio.unlock();drag={el:e,id:v.pointerId,x:v.clientX,y:v.clientY,moved:false,drop,tap};try{e.setPointerCapture(v.pointerId);}catch{/* eski tarayıcı */}});
  e.addEventListener('pointermove',v=>{if(!drag||drag.id!==v.pointerId||drag.el!==e)return;const dx=v.clientX-drag.x,dy=v.clientY-drag.y;look={x:v.clientX,y:v.clientY,at:performance.now()};if(!drag.moved&&Math.hypot(dx,dy)<14)return;drag.moved=true;e.classList.add('held');e.style.transform=`translate(${dx}px,${dy}px) scale(1.06)`;});
  const end=(v:PointerEvent,ok:boolean)=>{if(!drag||drag.id!==v.pointerId||drag.el!==e)return;const d=drag;drag=null;e.classList.remove('held');if(busy||!ok){e.style.transform='';return;}if(d.moved)d.drop(v.clientX,v.clientY);else d.tap();};
  e.addEventListener('pointerup',v=>end(v,true));e.addEventListener('pointercancel',v=>end(v,false));
  e.addEventListener('click',v=>{if(v.detail===0&&!busy&&!e.classList.contains('off')){audio.unlock();tap();}}); // klavye
}
/** Yer değiştirince kayarak gitsin */
function flip(list:HTMLElement[],change:()=>void,ms=230){
  const a=list.map(e=>e.getBoundingClientRect());change();if(calm||test||!list[0]?.animate)return;list.forEach((e,i)=>{const b=e.getBoundingClientRect(),dx=a[i].left-b.left,dy=a[i].top-b.top;if(Math.abs(dx)+Math.abs(dy)>1)e.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:'none'}],{duration:ms,easing:'cubic-bezier(.2,.8,.3,1.15)'});});
}
const shake=(e:HTMLElement)=>{e.classList.remove('no');void e.offsetWidth;e.classList.add('no');setTimeout(()=>e.classList.remove('no'),650);};
/* ---- tur ---- */
function hud(){
  const play=screen==='play';$('bottom').hidden=!play;$('teams').hidden=!store.teams;document.body.dataset.team=play&&store.teams?(team?'blue':'red'):'';const n=marks.length;$('prog').querySelector('i')!.style.width=n/total*100+'%';$('prog').querySelector('b')!.textContent=`${n} / ${total}`;
  document.querySelectorAll('#teams .team').forEach((e,i)=>{e.querySelector('i')!.textContent=String(points(marks,i));e.classList.toggle('on',i===team);});
}
const wait=()=>new Promise<void>(ok=>{answered=ok;});
const answer=()=>{const f=answered;answered=null;f?.();};
async function start(){
  const id=++run;audio.unlock();audio.stop();drag=null;screen='play';busy=true;marks=[];team=0;misses=0;asked=pair=undefined;party=false;answered=null;stage.bits=[];mood='smile';cheer=0;hopping=false;total=totalOf(store.mode,store.set);
  for(const s of ['title','end'])$(s).hidden=true;for(const s of ['top','board'])$(s).hidden=false;$('board').className=store.mode;$('board').replaceChildren();keep();if(!toy)newToy(KIDLIST[kidAt%4]);hud();layout();
  if(store.mode==='words')await words(id);else await sentences(id);if(id===run)void finish();
}
async function turn(id:number,first=false){if(!store.teams)return id===run;if(!first)team=team?0:1;hud();if(store.mode!=='words'||first){await narrate(team?'Blue team, your turn!':'Red team, your turn!');}return id===run;}
/* ---- 1. kelimeler: balonlar ---- */
let sky:{a:Act;e:HTMLElement;ox:number;oy:number}[]=[];
function placeBubbles(){
  const b=$('board'),w=b.clientWidth,h=b.clientHeight,cols=W<H?(w>h*1.05?3:2):w>h*1.05?3:2,rows=Math.ceil(sky.length/cols),cw=w/cols,ch=h/rows,s=Math.min(cw*.94,ch*.96,H*.4);
  sky.forEach((q,i)=>{const c=i%cols,r=Math.floor(i/cols),fx=(cw-s)/2,fy=(ch-s)/2;q.e.style.width=q.e.style.height=s+'px';q.e.style.left=c*cw+fx+q.ox*fx*.8+'px';q.e.style.top=r*ch+fy+q.oy*fy*.8+'px';});
}
function bubble(a:Act){
  const e=el('button','bubble',pic(a),el('span','gloss'));e.dataset.act=a.en;e.style.animationDelay=`-${rnd(0,5)}s`;const q={a,e,ox:rnd(-1,1),oy:rnd(-1,1)};
  e.addEventListener('pointerdown',v=>{if(!v.button){audio.unlock();look={x:v.clientX,y:v.clientY,at:performance.now()};void poke(q.a,e);}});e.addEventListener('click',v=>{if(v.detail===0)void poke(q.a,e);});return q;
}
let deck:Bubbles;
async function words(id:number){
  deck=new Bubbles(store.set);sky=deck.shown.map(bubble);$('board').append(...sky.map(q=>q.e));placeBubbles();if(!await turn(id,true))return;
  while(!deck.done){
    if(marks.length&&marks.length%4===0){await nextKid(id);if(id!==run)return;}
    misses=0;asked=deck.ask();const a=asked,line=`I like ${a.en}.`;mood='smile';repeat=()=>{show(line,[a],{ask:true});void speak(line);};busy=false;repeat();await wait();if(id!==run)return;busy=true;
    const q=sky.find(q=>q.a===a)!,m=mid(q.e);marks.push({team,gold:!misses});burst(m.x,m.y,18);audio.play('pop',1);audio.play('right',.6);q.e.classList.add('gone');mood='laugh';cheer=1;hearts(4);show(line,[a],{tr:'= '+a.tr});hud();
    const n=deck.pop(a);await Promise.all([narrate(a.en),sleep(750)]);if(id!==run)return;const f=bubble(n);q.e.replaceWith(f.e);sky[sky.indexOf(q)]=f;placeBubbles();if(!deck.done&&!await turn(id))return;
  }
}
async function poke(a:Act,e:HTMLElement){
  if(busy||!asked||e.classList.contains('gone'))return;if(a===asked){answer();return;}
  const id=run,want=asked;busy=true;misses++;shake(e);audio.play('boing',.7);mood='grump';const tag=el('span','tag',a.en);e.append(tag);await Promise.all([narrate(a.en),sleep(1100)]);if(id!==run)return;tag.remove();mood='smile';if(store.teams){if(!await turn(id))return;}
  if(misses>1)sky.find(q=>q.a===want)?.e.classList.add('hint');busy=false;repeat();
}
/* ---- 2 ve 3: cümleler ---- */
async function sentences(id:number){
  const list=pairsOf(store.set);if(!await turn(id,true))return;
  for(let i=0;i<list.length;i++){
    if(i){await nextKid(id);if(id!==run)return;}misses=0;peeked=false;mood='smile';pair=list[i];$('board').replaceChildren();
    const back=await (store.mode==='listen'?sort(pair):build(pair));if(id!==run)return;busy=true;marks.push({team,gold:!misses&&!peeked});hud();audio.play('right',.8);await perform(pair,back,id);if(id!==run)return;
    if(i<list.length-1&&!await turn(id))return;
  }
}
/** Çocuk cümlesini söyler: sevdiğinde güler ve zıplar, sevmediğinde yüzünü buruşturur; resim uçup gider. */
async function perform(p:Pair,back:boolean,id:number){
  const parts=partsOf(p,back),yes=document.querySelector<HTMLElement>('[data-half=like]'),no=document.querySelector<HTMLElement>('[data-half=not]');show(sentenceOf(p,back),[p.like,p.not]);
  for(const [i,good] of [[0,!back],[1,back]] as const){
    if(good){mood='laugh';cheer=1.6;hearts(7);yes?.classList.add('joy');}else{mood='grump';cheer=0;if(no)shake(no);}
    await speak(parts[i]);if(id!==run)return;yes?.classList.remove('joy');if(!good&&no){audio.play('whoosh',.8);no.classList.add('away');}
  }
  const s=$('say');s.append(small(`♥ ${p.like.tr}  ✗ ${p.not.tr}`));mood='smile';await sleep(1500);
}
/* ---- 2. dinle ve ayır ---- */
async function sort(p:Pair):Promise<boolean>{
  const cards=cardsOf(p,store.set),box=(half:'like'|'not')=>{const hole=el('span','hole'),b=el('button','box '+half,svg(half==='like'?HEART:CROSS,'mark'),el('b','',half==='like'?'I like':"I don't like"),hole);b.dataset.box=half;return b;},boxes=[box('like'),box('not')],row=el('div','row4');let sel:HTMLElement|null=null;const id=run,full=sentenceOf(p);
  const pick=(e:HTMLElement|null)=>{sel?.classList.remove('sel');sel=e;e?.classList.add('sel');boxes.forEach(b=>b.classList.toggle('ready',!!e));};
  const put=async(e:HTMLElement,a:Act,b:HTMLElement)=>{
    const half=b.dataset.box as 'like'|'not';pick(null);if(a===p[half]&&!b.classList.contains('full')){
      flip([e],()=>{e.style.transform='';b.querySelector('.hole')!.replaceChildren(e);});e.classList.add('off');e.dataset.half=half;b.classList.add('full');audio.play('pop');const m=mid(b);burst(m.x,m.y,10,.8);if(boxes.every(b=>b.classList.contains('full'))){busy=true;await sleep(450);if(id===run)answer();}return;}
    busy=true;misses++;audio.play('boing',.7);mood='grump';shake(b);await sleep(420);if(id!==run)return;flip([e],()=>{e.style.transform='';});mood='smile';if(!await turn(id))return;if(misses>1)for(const h of ['like','not'] as const)row.querySelector(`[data-act="${p[h].en}"]`)?.classList.add('hint');busy=false;repeat();
  };
  for(const a of cards){const e=el('button','pcard',pic(a));e.dataset.act=a.en;const place=el('span','place',e);grip(e,()=>{audio.play('tap');pick(sel===e?null:e);},(x,y)=>{const b=boxes.find(b=>{const r=b.getBoundingClientRect();return x>r.left-20&&x<r.right+20&&y>r.top-30&&y<r.bottom+20;});if(b)void put(e,a,b);else flip([e],()=>{e.style.transform='';});});row.append(place);}
  for(const b of boxes)b.addEventListener('click',()=>{if(busy||!sel)return;const e=sel;void put(e,cards.find(a=>a.en===e.dataset.act)!,b);});
  $('board').append(el('div','boxes',...boxes),row);const size=()=>{const a=row.firstElementChild!,h=boxes[0].querySelector('.hole')!,set=(n:string,e:Element,k:number)=>$('board').style.setProperty(n,Math.min(e.clientWidth,e.clientHeight)*k+'px');set('--card',a,.96);set('--hole',h,.94);};size();onlayout=size;let turnNo=0;
  repeat=()=>{const me=++turnNo;show(full,[p.like,p.not],{ask:true});void(async()=>{for(const s of partsOf(p)){if(me!==turnNo||id!==run)return;const said=speak(s);await said;if(busy)return;}})();};
  busy=false;repeat();await wait();onlayout=()=>{};return false;
}
/* ---- 3. kelimeleri sırala ---- */
async function build(p:Pair):Promise<boolean>{
  const id=run,cue=el('div','cue',...(['like','not'] as const).map(h=>{const e=el('div','half '+h,pic(p[h]),svg(h==='like'?HEART:CROSS,'mark'));e.dataset.half=h;return e;})),line=el('div','line'),tray=el('div','tray'),words=trayOf(p,store.level),n=words.length;let back=false,peek=0;
  const inLine=()=>[...line.children] as HTMLElement[],texts=()=>inLine().map(e=>e.dataset.w!),all=()=>[...document.querySelectorAll<HTMLElement>('.tile')],home=new Map<HTMLElement,HTMLElement>();
  const hint=()=>{for(const e of all())e.classList.remove('hint');if(misses<2)return;const c=check(texts(),p,store.level);if(c.good===line.children.length&&c.next)tray.querySelector(`[data-w="${CSS.escape(c.next)}"]`)?.classList.add('hint');};
  const judge=async()=>{
    hint();if(line.children.length<n)return;busy=true;const c=check(texts(),p,store.level);
    if(c.ok){back=c.back;line.classList.add('good');const l=inLine();l.forEach((e,i)=>{e.classList.add('off');e.style.animationDelay=i*50+'ms';});l.find((_,i)=>l[i+1]?.dataset.w==='but')?.append(',');l[n-1].append('.');const m=mid(line);burst(m.x,m.y,26,1.3);await sleep(500);if(id===run)answer();return;}
    misses++;audio.play('boing',.7);mood='grump';const bad=inLine().slice(c.good);bad.forEach(shake);await Promise.all([narrate('Try again!'),sleep(700)]);if(id!==run)return;audio.play('off',.7);flip(all(),()=>bad.forEach(e=>home.get(e)!.append(e)),320);mood='smile';if(!await turn(id))return;ask();hint();busy=false;
  };
  const add=(e:HTMLElement,at?:HTMLElement|null)=>{flip(all(),()=>{e.style.transform='';line.insertBefore(e,at??null);});audio.play('pop',.7,.9+line.children.length*.04);peek++;void audio.say(e.dataset.w!,'main');void judge();},away=(e:HTMLElement)=>{audio.play('off',.6);flip(all(),()=>{e.style.transform='';home.get(e)!.append(e);});hint();};
  for(const w of words){
    const e=el('button','tile',w);e.dataset.w=w;const h=el('span','nest',e);home.set(e,h);tray.append(h);
    grip(e,()=>{if(e.parentElement===line)away(e);else add(e);},(x,y)=>{
      const r=tray.getBoundingClientRect(),up=y<r.top;if(!up){if(e.parentElement===line)away(e);else flip([e],()=>{e.style.transform='';});return;}
      const next=inLine().filter(t=>t!==e).find(t=>{const q=t.getBoundingClientRect();return y<q.top||y<q.bottom&&x<q.left+q.width/2;});add(e,next);});
  }
  $('board').append(cue,line,tray);const lock=()=>home.forEach((h,e)=>{const r=e.offsetWidth?e:null;if(r&&e.parentElement===h){h.style.minWidth=e.offsetWidth+'px';h.style.minHeight=e.offsetHeight+'px';}});lock();onlayout=()=>{home.forEach((h,e)=>{h.style.minWidth=h.style.minHeight='';if(e.parentElement!==h){h.style.minWidth=e.offsetWidth+'px';h.style.minHeight=e.offsetHeight+'px';}});lock();};
  const ask=()=>show('Put the words in order.',[],{tr:'Kelimeleri sırala.'});
  // Hoparlör cümleyi söyler: yardımdır, yıldız gümüş olur.
  repeat=()=>{const me=++peek;peeked=true;void(async()=>{for(const s of partsOf(p)){if(busy||id!==run||me!==peek)return;await speak(s);}})();};
  ask();busy=false;if(!marks.length)void narrate('Put the words in order.');await wait();onlayout=()=>{};return back;
}
let onlayout=()=>{};
/* ---- son ---- */
async function finish(){
  const id=run;screen='end';party=true;mood='laugh';asked=pair=undefined;sky=[];$('board').hidden=$('top').hidden=true;hud();const a=points(marks,0),b=points(marks,1),win=!store.teams?'Well done!':a===b?"It's a draw!":a>b?'Red team wins!':'Blue team wins!',h=$('etitle');h.textContent=win;h.className=store.teams&&a!==b?(a>b?'red':'blue'):'';
  $('result').replaceChildren(...store.teams?[['red',a],['blue',b]].map(([c,n])=>{const e=el('div','team '+c,c==='red'?'Red':'Blue');const i=document.createElement('i');i.textContent=String(n);e.append(i);return e;}):[`${marks.filter(m=>m.gold).length} / ${marks.length} ★`]);
  $('end').hidden=false;layout();audio.play('win');await narrate(win);if(id===run)$('more').focus({preventScroll:true});
}
function title(){run++;answered=null;drag=null;audio.stop();talking=false;screen='title';busy=true;party=false;hopping=false;mood='smile';asked=pair=undefined;sky=[];$('title').hidden=false;$('board').hidden=$('top').hidden=$('end').hidden=true;$('board').replaceChildren();if(!toy)newToy(KIDLIST[kidAt%4]);hud();menu();layout();cheer=1;}
/* ---- düğmeler ---- */
function radio<T extends string>(host:string,list:readonly [T,string,string][],get:()=>T,put:(v:T)=>void){$(host).replaceChildren(...list.map(([v,en,t])=>{const b=document.createElement('button');b.setAttribute('role','radio');b.dataset.v=v;b.setAttribute('aria-checked',String(get()===v));b.append(en,small(t));b.onclick=()=>{put(v);audio.unlock();audio.play('tap');keep();menu();layout();};return b;}));}
function menu(){
  radio<Mode>('modes',[['words','Words','Kelimeler'],['listen','Listen','Dinle, ayır'],['build','Sentences','Cümle kur']],()=>store.mode,v=>store.mode=v);
  radio<Which>('sets',[['1','Set 1','16 etkinlik'],['2','Set 2','16 etkinlik'],['all','All','32 etkinlik']],()=>store.set,v=>store.set=v);
  radio<Level>('levels',[['easy','Easy','Kolay'],['hard','Hard','Tek tek']],()=>store.level,v=>store.level=v);
  radio<'1'|'2'>('players',[['1','1 player','Tek kişi'],['2','2 teams','İki takım']],()=>store.teams?'2':'1',v=>store.teams=v==='2');
  $('levels').hidden=store.mode!=='build';$('hear').style.visibility=store.mode==='build'?'hidden':'';$('hear').setAttribute('aria-pressed',String(store.hide));$('sound').dataset.level=String(store.sound);
}
$('hear').onclick=()=>{store.hide=!store.hide;keep();menu();};$('play').onclick=$('more').onclick=()=>void start();$('home').onclick=$('exit').onclick=title;$('again').onclick=()=>{if(screen==='play'&&!busy){audio.unlock();repeat();}};
$('sound').onclick=()=>{store.sound=((store.sound+2)%3) as 0|1|2;audio.unlock();audio.set(store.sound);keep();menu();};
($('site') as HTMLAnchorElement).href=homeUrl(location.search||'?grade=4&unit=4');
addEventListener('resize',()=>{layout();onlayout();});addEventListener('contextmenu',e=>e.preventDefault());audio.set(store.sound);document.body.classList.toggle('low',store.low);
/* ---- açılış ---- */
void(async()=>{
  $<HTMLImageElement>('logo').src=files.logo;requestAnimationFrame(frame);layout();
  const art=async()=>{const word=(a:Act):BankWord=>({id:a.id,en:a.word,tr:a.tr,type:'verb',group:'',approved:true,...a.emoji?{emoji:a.emoji}:{}}),list=ACTS.map(word);pictures=await loadPictures([3,4].map(unit=>({grade:4,unit,words:list.filter(w=>w.id.startsWith(`g4u${unit}-`))})));ACTS.forEach((a,i)=>pics.set(a,list[i].picture));};
  const go=async()=>{await stage.load(['all',KIDLIST[kidAt%4],innerWidth<innerHeight?'tall':'wide'],k=>{$('bar').style.width=k*80+'%';});await art();$('bar').style.width='100%';await Promise.all(['400 20px Titan','700 20px Andika'].map(f=>document.fonts?.load?.(f).catch(()=>{})));};
  try{await go();}catch{$('loadnote').textContent='Resimler inmedi. Yeniden deneniyor…';await new Promise(r=>setTimeout(r,1500));try{await go();}catch{$('loadnote').textContent='Bağlantı yok. Sayfayı yenileyin.';return;}}
  await $<HTMLImageElement>('logo').decode?.().catch(()=>{});$('loading').hidden=true;title();void stage.load(KIDLIST).catch(()=>{});
})();
if(test)Object.assign(window,{club:{get state(){return{screen,busy,mode:store.mode,asked:asked?.en,like:pair?.like.en,not:pair?.not.en,marks,team,misses,total};}}});
