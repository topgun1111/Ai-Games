import {BASES,DRINKS,FULL,LEVELS,check,courseOf,dayLength,nameOf,nextCustomer,playable,points,startOf,toppingsOf,type Base,type Course,type Customer,type Drink,type Food,type Level,type Mark,type Topping} from './rules';
import {homeUrl,storeKey} from '../../engine/world';
import {askLines,loadLines} from '../../engine/world-bank';
import {Loader,artUrl} from './assets';
import {KINDS,Stage,WHO,type Person,type Piece,type Pose,type Quality,type Tub} from './stage';
import {TruckAudio} from './audio';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=new TruckAudio(),query=new URLSearchParams(location.search),test=query.has('test'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/** Oyunun söylediği sözler; hepsi havuzda (scripts/world/packs/food-truck.json) ve kayıtlıdır. */
const SAY={open:'The food truck is open!',hello:'Hello! What would you like?',next:'Next, please!',hungry:"I'm very hungry!",enjoy:'Enjoy your meal!',yummy:'Yummy! Thank you!',sorry:"Sorry, that's not my order.",closed:'The food truck is closed. See you tomorrow!'} as const;
/** Sözlerin paketleri giriş ekranında inmeye başlar; ilk dokunuşta hazır olsunlar. */
const PACKS=['p-food','w-food','teams'];
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,test?ms*.15:ms));
/* ---- ayarlar (yalnız bu cihazda; öğrenci bilgisi yok) ---- */
const KEY=storeKey('food-truck'),store={level:1 as Level,listen:false,labels:false,sound:2 as 0|1|2,teams:false,quality:'auto' as 'auto'|Quality,found:'high' as Quality,best:0};
try{Object.assign(store,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'end';
const NAMES=['Red team','Blue team'],GOLD=[1,.8,.24],PAPER=[[.94,.35,.29],[1,.82,.3],[.12,.62,.58],[.36,.66,.93],[1,.97,.9]] as const,CRUMB=[[.85,.6,.3],[.98,.85,.55],[.6,.32,.14]] as const;
let screen:Screen='title',run=0,busy=true,course:Course={orders:{1:[],2:[],3:[]},drinks:[]},done:Customer[]=[],now:Customer|undefined,phase:'food'|'drink'='food',score:Mark[]=[],tries=0,team=0,total=8,hint=false,started:Food={items:[]},crowd:number[]=[],speaker:'customer'|'truck'='truck',talking=false,rain=0;
const stage=(()=>{try{return new Stage($<HTMLCanvasElement>('stage'));}catch(e){console.warn(e);return null;}})()!;
if(stage){stage.calm=calm;if(test)stage.speed=4;}
/* ---- müşteriler ---- */
interface Guest extends Person{goal?:{x:number;z:number;v:number;ok:()=>void};hop:number;mood:Pose;walk:number}
let guest:Guest|undefined,line:Guest[]=[];
const guestAt=(who:number,x:number,z:number):Guest=>{const f=stage.fitPerson(who,headTop(),z);return{who,x,z,y:f.y,k:f.k,pose:'idle',mood:'idle',a:1,rot:0,squash:0,row:0,dim:1,hop:0,walk:0};};
/** Müşterinin başı kartın (dikeyde) ya da üst çubuğun altında kalır. */
const headTop=()=>stage.portrait?cardEnd+stage.H*.012+8:stage.H*.105;
const HOME={get x(){return stage.portrait?0:.3;},z:2.5};
/** Bekleyenlerin yeri: pencerenin sağında, meydanda */
const queueSpot=(i:number)=>stage.portrait?{x:1.75+i*1.5,z:5.6+i*.8}:{x:3.0+i*1.9,z:5.2+i*.9};
function wait(who:number,i:number):Guest{const q=queueSpot(i),g=guestAt(who,q.x+5,q.z);g.k=stage.portrait?1.25:1.12;g.y=-1.85-WHO[who].head*0;return g;}
const go=(g:Guest,x:number,z:number,v=3.4)=>new Promise<void>(ok=>{if(calm){g.x=x;g.z=z;ok();return;}g.goal={x,z,v,ok};});
function walkAll(dt:number,t:number){
  const all=[...guest?[guest]:[],...line,...leaving,...seated];
  for(const g of all){
    if(g.goal){const dx=g.goal.x-g.x,dz=g.goal.z-g.z,d=Math.hypot(dx,dz),s=g.goal.v*dt*stage.speed;g.walk+=dt*stage.speed*9;if(d<=s){g.x=g.goal.x;g.z=g.goal.z;const f=g.goal.ok;g.goal=undefined;g.walk=0;f();}else{g.x+=dx/d*s;g.z+=dz/d*s;}}
    if(screen!=='end'&&g===guest){const f=stage.fitPerson(g.who,headTop(),HOME.z),q=Math.min(1,Math.max(0,(g.z-HOME.z)/3));g.k=f.k+(1.2-f.k)*q;g.baseY=f.y+(-1.85-f.y)*q;}
    const speaks=g===guest&&talking&&speaker==='customer';g.pose=speaks&&Math.floor(t*5.2)%2===0?'talk':g.mood==='idle'&&speaks?'idle':g.mood;
    g.hop*=Math.pow(.02,dt);const step=g.goal?Math.abs(Math.sin(g.walk)):0,jump=g.hop>.02?Math.abs(Math.sin(t*9))*g.hop:0;g.y=(g.baseY??g.y)+(calm?0:step*.13+jump*.3);g.rot=calm?0:g.goal?Math.sin(g.walk)*.06:Math.sin(t*1.7+g.who)*.012+(g.mood==='happy'?Math.sin(t*8)*.03:0);g.squash=calm?0:Math.sin(t*2.6+g.who*2)*.008+(g.mood==='yum'?Math.sin(t*13+g.who)*.018:0)+(step?.02-step*.03:0);
  }
  stage.people=all;
}
interface Guest{baseY?:number}
let leaving:Guest[]=[],seated:Guest[]=[];
/* ---- yerleşim ---- */
let cardEnd=0;
function layout(){
  if(!stage)return;stage.go(screen!=='play',screen==='title');const W=stage.W,H=stage.H,root=document.documentElement.style,card=$('card').style,p=stage.portrait,big=Math.min(W/1366,H/768),round=Math.round(Math.max(H<520?42:46,Math.min(96,46*big)));root.setProperty('--round',round+'px');
  const grown=p||H<521||W<900?1:Math.max(1,Math.min(3.2,big*1.1));for(const i of ['menu','end'])$(i).style.setProperty('zoom',String(grown));root.setProperty('--grown',String(grown));
  if(p){const l=Math.max(18,Math.min(38,W*.052));root.setProperty('--line',l+'px');const top=round+18,h=Math.max(l*3.05+18,72);Object.assign(card,{left:'10px',right:'10px',width:'auto',top:top+'px',minHeight:h+'px'});cardEnd=top+h;}
  else{const l=Math.max(16,Math.min(92,W*.0205,H*.047));root.setProperty('--line',l+'px');const left=round+(H<520?22:32),w=Math.min(l*20.5,stage.screen(HOME.x-.62,1.5,HOME.z).x-left-8);Object.assign(card,{left:left+'px',right:'auto',width:w+'px',top:(H<520?8:14)+'px',minHeight:l*3.2+'px'});cardEnd=14+l*3.2;}
  line.forEach((g,i)=>{const q=queueSpot(i);if(!g.goal){g.x=q.x;g.z=q.z;}});if(guest&&!guest.goal)guest.x=HOME.x;if(screen==='end')seat();else if(screen==='title')dress();markers();
}
/** Ekrandaki düğme ve yazıları sahnedeki yerlerine koyar. */
function markers(){
  if(!stage||screen!=='play')return;const b=stage.bellAt(),c=stage.screen(b.x,.5*b.k,b.z),r=$('ring').style;r.left=Math.min(stage.W-$('ring').offsetWidth/2-6,c.x)+'px';r.top=c.y-$('ring').offsetHeight-9+'px';
  const j=stage.portrait?{x:7+$('bin').offsetWidth/2,y:stage.screen(0,.1,-1.36).y}:stage.screen(-2.62,0,-.42),q=$('bin').style;q.left=Math.max(6,j.x-$('bin').offsetWidth/2)+'px';q.top=j.y-$('bin').offsetHeight/2+'px';
  const box=$('names');const want=new Set<string>();
  for(const t of stage.tubs){if(!t.to)continue;const on=store.labels||held===t.id||focus===t.id;let e=box.querySelector<HTMLElement>(`[data-id="${t.id}"]`);if(!e){e=document.createElement('span');e.dataset.id=t.id;e.textContent=nameOf(t.id);box.append(e);}want.add(t.id);e.className=(on&&t.show>.85?'on ':'')+(focus===t.id?'focus ':'')+(held===t.id?'held':'');const s=stage.screen(t.x,0,t.z-.36*t.k);e.style.left=s.x+'px';e.style.top=s.y+'px';e.style.setProperty('--w',(stage.portrait||stage.tubs.length>3?.78:1.2)*t.k*s.k+'px');}
  for(const e of [...box.children] as HTMLElement[])if(!want.has(e.dataset.id!))e.remove();
}
/* ---- döngü ---- */
let before=0,slow=0,frames=0,half=false,puffT=0;
function frame(ms:number){
  requestAnimationFrame(frame);if(document.hidden){before=ms;return;}if(stage.quality==='low'&&(half=!half)&&ms-before<30)return;
  const dt=Math.min(.05,(ms-before)/1000||.016),t=ms/1000;before=ms;walkAll(dt,t);if(pointer>=0)dragStep(dt);
  if(screen==='play'&&!calm&&stage.base==='hamburger'&&stage.dish.position.z<.1){puffT-=dt;if(puffT<0){puffT=.5;const c=stage.screen((Math.random()-.5)*.6,.35+stage.height(),0);stage.dot({x:c.x,y:c.y,vx:6,vy:-c.k*.35,r:c.k*.07,grow:c.k*.09,life:1.5,kind:KINDS.puff,c:[1,1,1],a:.2});}}
  if(rain>0&&!calm){rain-=dt;const u=Math.min(stage.W,stage.H)/390;if(Math.random()<dt*60)stage.dot({x:Math.random()*stage.W,y:-10,vx:(Math.random()-.5)*50*u,vy:(70+Math.random()*80)*u,g:50*u,r:(4+Math.random()*4)*u,rot:Math.random()*6,vr:(Math.random()-.5)*8,life:5,kind:KINDS.paper,c:PAPER[Math.floor(Math.random()*5)]});}
  stage.step(dt);markers();stage.render();
  if(stage.quality==='high'&&!test&&store.quality==='auto'){frames++;if(frames>90){slow=Math.max(0,slow+(dt>.042?1:-1.2));if(slow>70){store.found='low';keep();stage.setQuality('low');}}}
}
/* ---- mutfak ---- */
const food=():Food=>({base:stage.base,items:stage.stack.map(p=>p.id)});
const canAct=()=>screen==='play'&&!busy&&!!now;
const empty=()=>phase==='drink'?!stage.drink:!stage.base;
function counter(){
  if(!now)return;const ids:readonly string[]=phase==='drink'?DRINKS:stage.base?toppingsOf(stage.base):BASES;
  if(stage.serve(ids,phase==='drink'?'drink':stage.base?'topping':'base'))audio.play('slide',.5);if(focus&&!ids.includes(focus))focus=null;buttons();
}
function buttons(){const on=canAct(),f=food();$('ring').hidden=screen!=='play'||!on||empty();$('bin').hidden=!on||phase==='drink'||!stage.base||f.base===started.base&&f.items.join()===started.items.join();stage.bellGlow=on&&!empty()&&(hint?right():done.length===1&&phase==='food'&&stage.stack.length>0)?1:0;glows();}
const right=()=>phase==='drink'?stage.drink===now?.drink?.drink:!!now&&check(now.order,food()).ok;
/** İki yanlıştan sonra: eksik malzemenin kabı parlar, fazla olan yemeğin üstünde kıpırdar. */
function glows(){
  const want=new Set<string>();for(const p of stage.stack)p.bad=false;
  if(hint&&now&&!busy){if(phase==='drink'){if(!right())want.add(now.drink!.drink);}else if(!stage.base)want.add(now.order.base);else{const c=check(now.order,food());c.missing.forEach(m=>want.add(m.item));c.extra.forEach(i=>{stage.stack[i].bad=true;});}}
  for(const t of stage.tubs)t.glow=want.has(t.id)?1:0;
}
function pick(t:Tub){
  if(!canAct())return;const id=t.id;
  if(phase==='drink'){if(stage.drink===id)return;audio.play('pour',.7);t.press=1;stage.putDrink(id,t);buttons();return;}
  if(!stage.base){audio.play('pop');stage.putBase(id as Base,t);$('where').textContent=nameOf(id);if(!hint)note('');counter();return;}
  if(stage.stack.length>=FULL){audio.play('boing',.7);stage.kick(.6);note('It is full. Tap a food to take it off.');return;}
  t.press=1;audio.play('pop',.9,.92+Math.random()*.2);stage.add(id as Topping,{x:t.x,y:.35,z:t.z});$('where').textContent=`${nameOf(id)}: ${stage.stack.filter(p=>p.id===id).length}`;if(!hint)note('');buttons();
}
function off(p:Piece){if(!canAct())return;audio.play('off');stage.take(p);void stage.away(p);$('where').textContent=`${nameOf(p.id)} off`;buttons();}
/** Yemeği baştan yapar: hazır gelen yemek geri gelir, öbürlerinde ekmek seçimi. */
function again(){if(!canAct()||phase==='drink')return;audio.play('off');stage.kick(.5);refill();counter();}
function refill(){stage.resetDish();if(started.base)stage.fill(started.base,started.items);}
stage&&(stage.landed=what=>{const soft:Record<string,'soft'|'crisp'|'wet'>={lettuce:'crisp',onion:'crisp',cucumber:'crisp',cherry:'soft',chocolate:'crisp',tomato:'wet',egg:'wet',honey:'wet'};if(what==='cap')audio.play('bun');else if(what==='base')audio.play('bun',.8,.85);else if(what==='drink')audio.play('crisp',.7,.7);else audio.play(soft[what]??'soft',.85,.92+Math.random()*.16);const c=stage.screen(0,.1+stage.height(),-.4);if(what==='cap')stage.puff(c.x,c.y,8,[1,.96,.88]);});
/* ---- dokunma, fare, klavye ---- */
let pointer=-1,grab:{tub?:Tub;piece?:Piece;x:number;y:number;at:number;drag?:Piece;own:boolean}|undefined,held:string|null=null,focus:string|null=null,holdT=0,finger={x:0,y:0,touch:false};
const hold=(t:Tub)=>{held=t.id;audio.play('tap',.6);speaker='truck';void audio.say(nameOf(t.id));$('where').textContent=nameOf(t.id);};
$('stage').addEventListener('pointerdown',e=>{
  audio.unlock();if(!stage||pointer>=0)return;const x=e.clientX,y=e.clientY;
  if(screen==='end'){const g=personAt(x,y);if(g)void tell(g);return;}if(screen!=='play')return;setFocus(null);
  if(!now||busy)return;try{$('stage').setPointerCapture(e.pointerId);}catch{/* eski tarayıcı */}
  finger={x,y,touch:e.pointerType!=='mouse'};const tub=stage.tubAt(x,y),piece=stage.pieceAt(x,y);
  if(tub||piece&&phase==='food'){pointer=e.pointerId;grab={tub:piece&&(!tub||y<stage.screen(tub.x,.5,tub.z).y)?undefined:tub,piece,x,y,at:performance.now(),own:false};if(grab.tub){grab.piece=undefined;clearTimeout(holdT);const t=grab.tub;holdT=window.setTimeout(()=>{if(grab?.tub===t&&!grab.drag)hold(t);},480);t.press=.5;}return;}
  if(phase==='drink'&&stage.drink&&stage.overBoard(x,y)){stage.takeDrink();audio.play('off');buttons();return;}
  if(stage.bellHit(x,y))return void ring();if(personAt(x,y)===guest&&guest){if(empty())void speak();else void ring();}
});
$('stage').addEventListener('pointermove',e=>{
  if(e.pointerId!==pointer||!grab)return;finger.x=e.clientX;finger.y=e.clientY;if(grab.drag||!canAct()||phase!=='food'||!stage.base||Math.hypot(finger.x-grab.x,finger.y-grab.y)<14)return;
  const id=grab.tub?.id as Topping|undefined;clearTimeout(holdT);held=null;
  if(grab.tub&&id&&toppingsOf(stage.base).includes(id)&&stage.stack.length<FULL){const w=spot();grab.drag=stage.add(id,{x:w.x,y:w.y,z:w.z},true);audio.play('pop',.8);}
  else if(grab.piece&&grab.piece.mode==='rest'){const p=stage.take(grab.piece);p.mode='drag';p.squash=0;stage.stack.push(p);grab.drag=p;grab.own=true;audio.play('off');}
});
const spot=()=>{const z=-1.0,w=stage.world(finger.x,finger.y-(finger.touch?34:0),z);return{x:w.x,y:Math.max(.12,w.y),z};};
function dragStep(dt:number){const p=grab?.drag;if(!p||p.mode!=='drag')return;const w=spot(),k=1-Math.pow(1e-9,dt);p.x+=(w.x-p.x)*k;p.y+=(w.y-.1-p.y)*k;p.z+=(w.z-p.z)*k;}
const release=(e:PointerEvent)=>{
  if(e.pointerId!==pointer)return;pointer=-1;clearTimeout(holdT);const g=grab;grab=undefined;if(!g)return;const wasHeld=held;held=null;
  if(g.drag){const p=g.drag;if(p.mode!=='drag')return;if(e.type==='pointerup'&&stage.overBoard(e.clientX,e.clientY)&&canAct())stage.release(p);else{stage.take(p);void stage.away(p);audio.play('off',.8);}buttons();return;}
  if(e.type!=='pointerup'||wasHeld)return;if(g.tub)pick(g.tub);else if(g.piece)off(g.piece);
};
$('stage').addEventListener('pointerup',release);$('stage').addEventListener('pointercancel',release);
function personAt(x:number,y:number){let best:Guest|undefined;for(const g of [...guest?[guest]:[],...screen==='end'?[...seated].sort((a,b)=>a.z-b.z):[]]){const a=stage.screen(g.x,g.y+WHO[g.who].head*g.k,g.z),b=stage.screen(g.x,g.y+.9*g.k,g.z);if(!best&&Math.abs(x-a.x)<.62*g.k*a.k&&y>a.y-10&&y<b.y+8)best=g;}return best;}
function setFocus(f:string|null){focus=f;if(f){$('where').textContent=nameOf(f);audio.play('tap',.4,1.2);}}
addEventListener('keydown',e=>{
  const on=(e.target as HTMLElement).tagName;if((on==='BUTTON'||on==='A')&&(e.key==='Enter'||e.key===' '))return;if(screen!=='play'||!stage)return;
  if(e.key===' '){e.preventDefault();audio.unlock();void speak();return;}if(!canAct()||pointer>=0)return;audio.unlock();
  const live=stage.tubs.filter(t=>t.to),d=({ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]} as Record<string,number[]>)[e.key];
  if(d){e.preventDefault();const at=(t:Tub)=>stage.screen(t.x,.1,t.z),c=live.find(t=>t.id===focus);if(!c){setFocus(live[0]?.id??null);return;}const a=at(c),to=live.filter(t=>t!==c).map(t=>{const b=at(t);return{t,on:(b.x-a.x)*d[0]+(b.y-a.y)*d[1],off:Math.abs((b.x-a.x)*d[1])+Math.abs((b.y-a.y)*d[0])};}).filter(q=>q.on>4).sort((p,q)=>p.on+p.off*2-q.on-q.off*2)[0];if(to)setFocus(to.t.id);else if(d[0]){const l=[...live].sort((p,q)=>at(p).y-at(q).y||at(p).x-at(q).x),i=l.indexOf(c);setFocus(l[(i+d[0]+l.length)%l.length].id);}}
  else if(e.key==='Enter'){e.preventDefault();const t=live.find(x=>x.id===focus);if(t)pick(t);}
  else if(e.key==='Backspace'||e.key==='Delete'){e.preventDefault();const p=[...stage.stack].reverse().find(x=>x.mode==='rest');if(phase==='drink'){stage.takeDrink();buttons();}else if(p)off(p);else if(stage.base&&!stage.stack.length)again();}
  else if(e.key==='b'||e.key==='B')void ring();else if(/^[1-7]$/.test(e.key)&&live[+e.key-1]){setFocus(live[+e.key-1].id);pick(live[+e.key-1]);}
});
/* ---- ekranlar ---- */
function show(s:Screen){screen=s;for(const [id,on] of [['title',s==='title'],['top',s!=='title'],['card',false],['end',false],['ring',false],['bin',false]] as const)$(id).hidden=!on;$('prizes').hidden=store.teams||s==='end';$('teams').hidden=!store.teams||s==='end';document.body.dataset.team='';document.body.dataset.screen=s;if(s!=='play')$('names').replaceChildren();layout();}
const note=(s:string,c='')=>{const n=$('note');n.textContent=s;n.className=c;};
const coinPic=(m:Mark)=>{const i=new Image();i.src=artUrl(m.gold?'coin.webp':'coin_silver.webp');i.alt=m.gold?'gold coin':'silver coin';return i;};
function track(){
  $('prizes').replaceChildren(...Array.from({length:total},(_,i)=>{const l=document.createElement('li');if(i===score.length)l.className='now';if(score[i]){l.append(coinPic(score[i]));if(score[i].tip)l.classList.add('tip');}return l;}));if(!store.teams)return;
  document.querySelectorAll('#teams .team').forEach((e,i)=>{e.classList.toggle('on',i===team);const n=String(points(score,i)),b=e.querySelector('i')!;if(b.textContent!==n){b.textContent=n;if(n!=='0'){e.classList.remove('up');void (e as HTMLElement).offsetWidth;e.classList.add('up');}}});
  $('count').textContent=`${Math.min(done.length||1,total)}/${total}`;document.body.dataset.team=screen==='play'?['red','blue'][team]:'';
}
const textNow=()=>phase==='drink'?now!.drink!.text:now!.order.text;
function sentence(){$('line').textContent=store.listen&&store.sound&&!hint?'Listen!':textNow();}
async function speak(){if(screen!=='play'||!now||$('card').hidden)return;speaker='customer';$('who').classList.add('on');await audio.say(textNow());$('who').classList.remove('on');}
const say=async(text:string,who:'customer'|'truck')=>{speaker=who;await audio.say(text);};
/** Günün saati: ilk müşteri sabah, son müşteri akşamüstü gelir. */
function clock(at:number){const from=stage.dusk,to=Math.min(1,.03+.95*at/(total-1));void stage.tween(2.6,k=>{stage.dusk=from+(to-from)*k;audio.evening=stage.dusk;}).then(()=>{stage.useEnv();audio.mix();});}
async function begin(){
  const id=++run;audio.unlock();audio.stop();stage.stopAll();stage.noCoins();stage.resetDish();total=dayLength(store.teams);if(query.has('jobs'))total=+query.get('jobs')!;
  done=[];score=[];now=undefined;hint=false;busy=true;team=0;phase='food';rain=0;seated=[];leaving=[];guest=undefined;stage.dusk=0;audio.evening=0;stage.useEnv();for(const t of stage.tubs)t.to=0;
  crowd=WHO.map((_,i)=>i).sort(()=>Math.random()-.5);void stage.meet(crowd.slice(0,3));line=[];show('play');track();line=[0,1].filter(i=>i<total).map(i=>wait(crowd[i%crowd.length],i));line.forEach((g,i)=>{const q=queueSpot(i);void go(g,q.x,q.z,4.5);});
  void audio.prepare(PACKS);audio.play('bell',.8);stage.ring();$('card').hidden=false;$('line').textContent=SAY.open;note('');await say(SAY.open,'truck');if(id!==run)return;await sleep(150);if(id===run)void ask(id);
}
async function ask(id:number){
  if(done.length>=total)return void finish(id);
  const at=done.length;now=nextCustomer(course,store.level,store.teams,done);done.push(now);phase='food';tries=0;hint=false;busy=true;team=store.teams?at%2:0;track();clock(at);started=startOf(now.order);stage.resetDish();if(started.base){stage.fill(started.base,started.items);void stage.slideDish();audio.play('slide',.7);}
  void stage.meet([crowd[at%crowd.length],crowd[(at+1)%crowd.length],crowd[(at+2)%crowd.length]]);
  const g=guest=line.shift()??wait(crowd[at%crowd.length],0);if(at+2<=total&&line.length<2&&at+2<total)line.push(wait(crowd[(at+2)%crowd.length],1));line.forEach((x,i)=>{const q=queueSpot(i);void go(x,q.x,q.z,3);});
  const come=go(g,HOME.x,HOME.z,4.6);audio.play('step',.5);$('line').textContent=at?SAY.next:SAY.hello;$('card').hidden=false;note(store.teams?`${NAMES[team]}, your turn!`:'');counter();// Yiyecekler sözleri beklemez.
  if(store.teams){await say(`${NAMES[team]}, your turn!`,'truck');if(id!==run)return;if(!at)await say(SAY.hello,'truck');}else await say(at?SAY.next:SAY.hello,'truck');
  if(id!==run)return;await Promise.race([come,new Promise(r=>setTimeout(r,3000))]);if(id!==run)return;g.hop=.4;
  if(at===2||at===total-2&&at>3){$('line').textContent=SAY.hungry;await say(SAY.hungry,'customer');if(id!==run)return;await sleep(150);if(id!==run)return;}
  sentence();busy=false;counter();note(guide());await speak();
}
const guide=()=>{const n=store.teams?NAMES[team]+'! ':'';return phase==='drink'?n+'One more thing!':started.base?n+'Take off the wrong food.':done.length>1&&!store.teams?'':n+'Make the food. Then ring the bell.';};
async function ring(){
  if(!canAct())return;stage.ring();audio.play('bell');if(empty()){note(phase==='drink'?'Choose a drink first.':'Make the food first.');return;}
  const id=run,g=guest!;busy=true;buttons();audio.stop();setFocus(null);if(pointer>=0){pointer=-1;const p=grab?.drag;grab=undefined;if(p){stage.take(p);void stage.away(p);}}
  if(phase==='drink'){await sleep(420);if(id!==run)return;if(right())await drank(id,g);else await missed(id,g);return;}
  await sleep(300);if(id!==run)return;await stage.cap();if(id!==run)return;await sleep(260);if(id!==run)return;if(right())await won(id,g);else await missed(id,g);
}
const glad=(g:Guest)=>{g.mood='happy';g.hop=1;const h=stage.screen(g.x,g.y+WHO[g.who].head*g.k*.7,g.z);stage.burst(h.x,h.y,16,KINDS.star,[GOLD,[1,1,1],[1,.62,.4]],1.1);stage.burst(h.x,h.y,5,KINDS.heart,[[.95,.33,.36]],.9);};
/** Yemek müşteriye gider ve ısırık ısırık biter. */
async function eat(id:number,g:Guest,text:string,who:'customer'|'truck'){
  $('line').textContent=text;const said=say(text,who);await stage.give(g.x*.9,Math.max(.34,g.y+1.0*g.k),1.5);if(id!==run)return;g.mood='yum';
  for(const s of [.8,.52,.0]){audio.play('bite',.9,.9+Math.random()*.2);await stage.bite(s);if(id!==run)return;const c=stage.screen(stage.dish.position.x,stage.dish.position.y+.2,1.5);stage.burst(c.x,c.y,8,KINDS.dot,CRUMB,.45);await sleep(330);if(id!==run)return;}
  await Promise.all([stage.dishAway(),said]);
}
async function won(id:number,g:Guest){
  const at=done.length,gold=tries===0;hint=false;const c=now!;score.push({team,gold});glad(g);audio.play('right');sentence0(c.order.text);note(gold?'Perfect!':'Great!','good');track();stage.coin(gold);setTimeout(()=>audio.play('coin'),test?0:420);await sleep(420);if(id!==run)return;
  await eat(id,g,at%2?SAY.yummy:SAY.enjoy,at%2?'customer':'truck');if(id!==run)return;
  if(c.drink){phase='drink';tries=0;hint=false;g.mood='idle';for(const t of stage.tubs)t.to=0;await stage.newDish();if(id!==run)return;busy=false;counter();sentence();note(guide());await speak();return;}
  await leave(id,g);
}
const sentence0=(s:string)=>{$('line').textContent=s;};
async function drank(id:number,g:Guest){
  const m=score[score.length-1];if(tries===0){if(m.team===team||!store.teams)m.tip=true;else score.push({team,gold:false});}/* iki takımda içeceği öteki takım bilirse */hint=false;glad(g);audio.play('right');sentence0(now!.drink!.text);note('Thank you!','good');track();if(m.tip){stage.coin(true);setTimeout(()=>audio.play('coin'),test?0:420);}await sleep(300);if(id!==run)return;
  await eat(id,g,SAY.yummy,'customer');if(id!==run)return;await leave(id,g);
}
async function leave(id:number,g:Guest){
  busy=true;now=undefined;g.mood='happy';for(const t of stage.tubs)t.to=0;$('card').hidden=true;guest=undefined;leaving.push(g);void go(g,stage.portrait?-3.6:-7.5,3.3,4.6).then(()=>{leaving=leaving.filter(x=>x!==g);stage.forget([...crowd.slice(done.length-1,done.length+3)]);});audio.play('step',.5);await sleep(520);if(id!==run)return;stage.resetDish();if(done.length<total)void stage.slideDish();void ask(id);
}
/** Yanlış sipariş: müşteri nazikçe söyler, fazla olan malzemeler sallanır, cümle yeniden okunur. */
async function missed(id:number,g:Guest){
  tries++;g.mood='oops';audio.play('boing');sentence0(SAY.sorry);note('','bad');
  if(phase==='food'){const c=check(now!.order,food());void stage.uncap();if(c.base&&c.extra.length)c.extra.forEach(i=>{stage.stack[i].shake=1;});else for(const p of stage.stack)p.shake=.6;stage.kick(.8);}else stage.shakeDrink();
  await say(SAY.sorry,'customer');if(id!==run)return;await sleep(200);if(id!==run)return;g.mood='idle';
  if(tries>=2)hint=true;
  if(phase==='food'){for(const p of check(now!.order,food()).extra)if(stage.stack[p])stage.stack[p].shake=.8;if(hint&&stage.base!==now!.order.base){audio.play('off');started={items:[]};stage.resetDish();if(now!.order.no){started={base:now!.order.base,items:startOf(now!.order).items};stage.fill(started.base!,started.items);}}}else if(hint)stage.takeDrink();
  if(store.teams){team=1-team;track();note(`${NAMES[team]}, your turn!`);await say(`${NAMES[team]}, your turn!`,'truck');if(id!==run)return;}
  sentence();{const c=phase==='food'&&stage.base?check(now!.order,food()):undefined;note(!hint?'Listen again.':c&&!c.missing.length?'Take off the wrong food.':'Look at the light!');}busy=false;counter();await speak();
}
/* ---- gün sonu ve giriş: kamyon dışarıdan ---- */
/** Masalar scripts/art/food-truck/truck.py TABLES ile aynı; sıra 0 en arkadadır. */
const TABLES={wide:[[-4.6,-4.2,0],[4.6,-4.2,0],[-2.7,-7.2,2],[2.7,-7.2,2],[0,-5.2,1]],tall:[[-1.7,-3.9,0],[1.7,-3.9,0],[-1.5,-8.4,2],[1.5,-8.4,2],[0,-6.2,1]]} as const;
function seat(){
  const T=stage.portrait?TABLES.tall:TABLES.wide,n=Math.min(total,WHO.length),per=T.map((_,i)=>n>=10?2:n===8?(i===0||i===1?1:2):n>i?1:0);let k=0;const old=seated;seated=[];
  T.forEach(([x,z,row],i)=>{for(let j=0;j<per[i];j++){const who=crowd[k%crowd.length],s=per[i]===1?0:j?.66:-.66,g:Guest={who,x:x+s,z:z+.95+(j?.1:0),y:-2.2,baseY:-2.2+.1,k:1.18,pose:'yum',mood:old[k]?.mood??(k%2?'yum':'happy'),a:old[k]?.a??0,rot:0,squash:0,row,dim:1,hop:0,walk:0};seated.push(g);k++;}});
}
function dress(){if(crowd.length<4)crowd=WHO.map((_,i)=>i);stage.dusk=.12;const at=stage.portrait?[[.1,-1.9],[1.35,-1.75],[2.55,-1.95]]:[[.15,-1.9],[1.5,-1.75],[2.85,-1.95]];seated=at.map(([x,z],i)=>({who:[0,1,8][i],x,z,y:-2.2,baseY:-2.2,k:1.12,pose:'idle',mood:(['happy','idle','talk'] as const)[i],a:1,rot:0,squash:0,row:0,dim:1,hop:0,walk:0}));void stage.meet([0,1,8],true);}
async function finish(id:number){
  busy=true;now=undefined;guest=undefined;line=[];leaving=[];for(const t of stage.tubs)t.to=0;$('card').hidden=false;sentence0(SAY.closed);note('');const small=stage.meet(crowd.slice(0,total),true);await say(SAY.closed,'truck');if(id!==run)return;await Promise.race([small,new Promise(r=>setTimeout(r,5000))]);if(id!==run)return;
  const p=[points(score,0),points(score,1)],title=store.teams?(p[0]===p[1]?"It's a draw!":`${NAMES[p[0]>p[1]?0:1]} wins!`):'What a day!',h=$('etitle');h.textContent=title;h.className=store.teams&&p[0]!==p[1]?['red','blue'][p[0]>p[1]?0:1]:'';
  if(store.teams)$('keys').replaceChildren(...p.map((n,i)=>{const d=document.createElement('div'),b=document.createElement('b'),c=document.createElement('i');d.className='team '+['red','blue'][i];b.textContent=['Red','Blue'][i];c.textContent=String(n);d.append(b,c);return d;}));
  else{const all=score.flatMap(m=>[coinPic(m),...m.tip?[coinPic({team:0,gold:true})]:[]]),n=points(score,0);$('keys').replaceChildren(...all);if(n>store.best){store.best=n;keep();}}
  stage.dusk=1;audio.evening=1;show('end');stage.useEnv();rain=4;audio.play('win');audio.cheer();
  seated.forEach((g,i)=>{void sleep(i*110).then(()=>stage.tween(.45,k=>{g.a=Math.min(1,k*1.5);g.hop=1;}));});
  if(store.teams){await say(title,'truck');if(id!==run)return;}else{await sleep(900);if(id!==run)return;}$('end').hidden=false;busy=false;
}
/** Gün sonunda dokunulan müşteri siparişini yeniden söyler. */
async function tell(g:Guest){const i=seated.indexOf(g),c=done[i];if(!c)return;g.hop=1;g.mood='happy';audio.play('tap');$('enote').textContent=c.order.text;const h=stage.screen(g.x,g.y+WHO[g.who].head*g.k,g.z);stage.burst(h.x,h.y,8,KINDS.heart,[[.95,.33,.36]],.7);await say(c.order.text,'customer');}
function home(){run++;audio.stop();stage.stopAll();stage.noCoins();stage.resetDish();for(const t of stage.tubs)t.to=0;hint=false;now=undefined;busy=true;pointer=-1;grab=undefined;held=focus=null;rain=0;guest=undefined;line=[];leaving=[];audio.evening=0;show('title');stage.useEnv();}
/* ---- menü ---- */
const radios=(at:string,list:[string,string,boolean][],set:(i:number)=>void)=>$(at).replaceChildren(...list.map(([id,text,on],i)=>{const b=document.createElement('button');b.id=id;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(on));b.textContent=text;b.onclick=()=>{set(i);keep();audio.unlock();audio.play('tap');menu();$(id).focus();};return b;}));
function menu(){
  radios('levels',LEVELS.map(l=>['level-'+l.level,l.name,l.level===store.level]),i=>{store.level=LEVELS[i].level;});LEVELS.forEach((l,i)=>{const e=document.createElement('small');e.textContent=l.note;$('levels').children[i].append(e);});
  radios('players',[['one','1 player',!store.teams],['two','2 teams',store.teams]],i=>{store.teams=i===1;});$('quality').textContent=`Graphics: ${store.quality}`;$('mode').setAttribute('aria-pressed',String(store.listen));$('labels').setAttribute('aria-pressed',String(store.labels));
}
const toggle=(id:string,f:()=>void)=>{$(id).onclick=()=>{f();keep();menu();audio.unlock();audio.play('tap');};};
toggle('mode',()=>{store.listen=!store.listen;});toggle('labels',()=>{store.labels=!store.labels;});
toggle('quality',()=>{store.quality=store.quality==='auto'?'high':store.quality==='high'?'low':'auto';if(store.quality==='auto')store.found='high';slow=frames=0;stage.setQuality(store.quality==='low'?'low':'high');});
$('play').onclick=()=>void begin();$('home').onclick=home;$('exit').onclick=home;$('again').onclick=()=>void begin();$('who').onclick=()=>{audio.unlock();void speak();};$('ring').onclick=()=>void ring();$('bin').onclick=again;$<HTMLAnchorElement>('site').href=homeUrl(location.search);
$('sound').onclick=()=>{store.sound=store.sound===2?1:store.sound===1?0:2;keep();$('sound').dataset.level=String(store.sound);audio.unlock();audio.set(store.sound);audio.play('tap');if(!store.sound&&$('line').textContent==='Listen!')sentence();};
addEventListener('resize',()=>layout());addEventListener('orientationchange',()=>setTimeout(layout,250));document.addEventListener('contextmenu',e=>e.preventDefault());
/* ---- açılış ---- */
async function boot(){
  $('sound').dataset.level=String(store.sound);audio.set(store.sound);audio.onspeak=on=>{talking=on;};menu();const bad=(s:string)=>{$('loadnote').textContent=s;};
  if(!stage)return bad('This browser cannot show the game.');
  try{const [pool]=await Promise.all([loadLines(),stage.load(new Loader(stage.scene,k=>{$('bar').style.width=4+k*96+'%';}),store.quality==='low'||store.quality==='auto'&&store.found==='low')]);course=courseOf(askLines(pool,{topic:'food',pattern:['p-truck-one','p-truck-drink','p-truck-count','p-truck-and','p-truck-two','p-truck-no']}));}
  catch(e){console.warn(e);return bad('The game could not load. Please try again.');}
  if(!playable(course))return bad('The sentences for this game are not ready yet.');
  $<HTMLImageElement>('logo').src=artUrl('logo.webp');show('title');requestAnimationFrame(frame);const l=$('loading');l.style.opacity='0';setTimeout(()=>{l.hidden=true;},test?0:500);void stage.evening();void audio.prepare(PACKS);
}
if(test)(window as unknown as {foodtruck:unknown}).foodtruck={
  get state(){const f=stage.stack.map(p=>p.id);return{screen,busy,at:done.length-1,phase,order:now&&{...now.order},drink:now?.drink?.drink,base:stage.base,items:f,onBoard:stage.drink,check:now&&phase==='food'?check(now.order,food()):undefined,right:!!now&&right(),tries,team,hint,score:score.map(m=>({...m})),total,tubs:stage.tubs.filter(t=>t.to).map(t=>t.id),settled:stage.tubs.every(t=>t.to&&t.show>.9)&&stage.stack.every(p=>p.mode==='rest'),focus,dusk:stage.dusk,quality:stage.quality,device:audio.device,portrait:stage.portrait};},
  tub(id:string){const t=stage.tub(id)!,c=stage.screen(t.x,.2,t.z);return{x:c.x,y:c.y};},piece(i:number){const p=stage.stack[i],c=stage.screen(p.x,.12+p.y+(stage.base==='pancake'?.12:.05),p.z-(stage.base==='pancake'?.05:.45));return{x:c.x,y:c.y};},board(){const c=stage.screen(0,.5,0);return{x:c.x,y:c.y};},bell(){const b=stage.bellAt(),c=stage.screen(b.x,.2,b.z);return{x:c.x,y:c.y};},guest(){const c=stage.screen(guest!.x,guest!.y+WHO[guest!.who].head*guest!.k*.8,guest!.z);return{x:c.x,y:c.y};},seat(i:number){const g=seated[i],c=stage.screen(g.x,g.y+WHO[g.who].head*g.k-.3,g.z);return{x:c.x,y:c.y};},/** Günü hemen bitirir (ekran denemeleri) */end(){run++;audio.stop();stage.stopAll();while(done.length<total)done.push(nextCustomer(course,store.level,store.teams,done));while(score.length<total)score.push({team:store.teams?score.length%2:0,gold:score.length%4!==1,tip:score.length%5===2});void finish(run);},set(o:{dusk?:number}){if(o.dusk!==undefined)stage.dusk=o.dusk;},stage
};
export type Named=Drink;
void boot();
