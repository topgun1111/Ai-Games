import {LEVELS,SPOTS,courseOf,dayLength,fits,nameOf,nextTask,places,points,praise,rightPlaces,spotOf,where,type Course,type Level,type Mark,type Task} from './rules';
import {homeUrl,storeKey} from '../../engine/world';
import {askLines,loadLines} from '../../engine/world-bank';
import {Stage,type Bit,type Meta,type Sprite,type View} from './stage';
import {MovingAudio} from './audio';
import meta from './img/room.json';
const imgs=import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const files=Object.fromEntries(Object.entries(imgs).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=new MovingAudio(),query=new URLSearchParams(location.search),test=query.has('test');
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,test?ms*.15:ms));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---- ayarlar (yalnız bu cihazda; öğrenci bilgisi yok) ---- */
const KEY=storeKey('moving-day'),store={level:1 as Level,listen:false,sound:2 as 0|1|2,teams:false,quality:'auto' as 'auto'|'high'|'low',found:'high' as 'high'|'low'};
try{Object.assign(store,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'end';
const NAMES=['Red team','Blue team'];
let screen:Screen='title',run=0,busy=false,course:Course={1:[],2:[],3:[]},tasks:Task[]=[],now:Task|undefined,score:Mark[]=[],tries=0,team=0,total=8,hint=false;
/** Eldeki eşya. x,y ekranda (css piksel) ortası; home: kutunun üstünde bekliyor */
const hold={item:'',x:0,y:0,k:1,a:0,rot:0,mode:'none' as 'none'|'home'|'drag'|'peek'|'fly',pop:0};
let focus:string|null=null,finger={x:0,y:0,touch:false},pose:'idle'|'happy'|'oops'='idle',talking=false,jump=0,box=1,family=0,over=0,said:string|null=null;
const stage=(()=>{try{return new Stage($<HTMLCanvasElement>('stage'),files,meta as unknown as Meta);}catch{return null;}})();
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,back=(k:number)=>1+2.4*Math.pow(k-1,3)+1.4*Math.pow(k-1,2);
function tween(ms:number,f:(k:number)=>void,ease=smooth){return new Promise<void>(ok=>{let a=0;const T=calm?1:(test?ms*.15:ms),g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
/* ---- yerleşim ---- */
let portrait=false,W=0,H=0,base:View={s:1,ox:0,oy:0},view:View={s:1,ox:0,oy:0},zoom=1,Z=1,unit=60,host={x:0,y:0,k:1},crate={x:0,y:0,k:1},cardEnd=0,moved=0;
const toP=(x:number,y:number,v=view)=>({x:(x-v.ox)/v.s,y:(y-v.oy)/v.s}),toScreen=(x:number,y:number,v=view)=>({x:x*v.s+v.ox,y:y*v.s+v.oy});
function layout(){
  if(!stage)return;W=innerWidth;H=innerHeight;let dpr=Math.min(devicePixelRatio||1,stage.low?1.25:2.5);dpr=Math.min(dpr,Math.sqrt((stage.low?1.1e6:3.7e6)/(W*H)));if(stage.c.width!==Math.round(W*dpr)||stage.c.height!==Math.round(H*dpr)||stage.dpr!==dpr)stage.size(W,H,dpr);
  const root=document.documentElement.style,card=$('card'),k=stage.k,yt=stage.top,yb=stage.bottom;portrait=W/H<1.02;const big=Math.min(W/1366,H/768),round=Math.round(Math.max(H<520?40:46,Math.min(70,46*big)));root.setProperty('--round',round+'px');const grown=portrait||H<521||W<900?1:Math.max(1,Math.min(1.75,big*1.13));for(const i of ['menu','end'])$(i).style.setProperty('zoom',String(grown));
  if(portrait){
    const line=Math.max(18,Math.min(30,W*.053)),face=Math.max(54,Math.min(84,W*.155)),cardH=Math.max(face+20,line*3.5+18),top=Math.max(62,H*.075);root.setProperty('--line',line+'px');root.setProperty('--face',face+'px');
    Object.assign(card.style,{left:'12px',right:'12px',width:'auto',top:top+'px',minHeight:cardH+'px'});cardEnd=top+cardH;if(screen==='end')Object.assign(card.style,{top:'auto',bottom:'16px',transform:'none'});else Object.assign(card.style,{bottom:'auto',transform:'none'});
    const s=Math.max(W/1590,H/(yb-yt)),eave=screen==='title'?Math.min(H*.36,W*.62):screen==='end'?H*.355:cardEnd+Math.min(46,H*.045),oy=Math.min(-yt*s,Math.max(H-yb*s,eave-205*s));base={s,ox:W/2-1080*s,oy};
    const lawn=1085*s+oy,room=H-lawn-(screen==='end'?cardH+16:0),foot=Math.min(H-26,lawn+room*(screen==='end'?.93:.8)),tall=Math.min(room*.56,W*.52);unit=tall/3.1;const f=toP(W*.25,foot,base),c=toP(W*.73,foot+4,base);host={...f,k:unit/(k*s)};crate={...c,k:unit*.98/(k*s)};Z=W<700?1.6:1.25;
  }else{
    const line=Math.max(15,Math.min(38,W*.0205,H*.05));root.setProperty('--line',line+'px');root.setProperty('--face',line*2.8+'px');const cardH=Math.max(48,line*3.3);
    Object.assign(card.style,{left:round+(H<520?20:30)+'px',right:'auto',width:Math.min(W*.5,line*24)+'px',top:H<520?'7px':'12px',minHeight:cardH+'px'});cardEnd=12+cardH;if(screen==='end')Object.assign(card.style,{left:'50%',top:'auto',bottom:'14px',width:'auto',transform:'translateX(-50%)'});else Object.assign(card.style,{bottom:'auto',transform:'none'});
    const s=Math.max(W/meta.w,H/(yb-yt)),vh=H/s;let t=vh<=meta.h?Math.min(meta.h-vh,meta.h*.952-vh):(meta.h-vh)*.62;if(screen==='title'&&vh>1000)t=Math.max(yt,1048-(H-$('menu').getBoundingClientRect().height-Math.max(22,H*.04))/s);t=Math.min(yb-vh,Math.max(yt,t));base={s,ox:(W-meta.w*s)/2,oy:-t*s};
    unit=k*s;const foot=Math.min(1128,t+vh-16/s);host={x:150,y:foot,k:1.02};crate={x:meta.w-158,y:foot+4,k:.84};Z=1;
  }
  if(hold.mode==='home')Object.assign(hold,rest());moved=performance.now();
}
/** Eşyanın kutunun üstünde beklediği yer (ekranda) ve boyu */
function rest(){const b=toScreen(crate.x,crate.y,base),up=unit*(portrait?1.98:1.72)*(portrait?.98:.84);return{x:b.x,y:b.y-up-size(hold.item)*unit*.5*grow(),k:grow()};}
const size=(i:string)=>{const m=stage?.meta.sprites['item_'+i];return m?m[3]*2:1;};
/** Kutunun üstünde uzun eşya küçük, kısa eşya büyük durur; hepsi rahat görünür. */
const grow=()=>Math.min(1.35,(portrait?1.8:1.9)/Math.max(.95,size(hold.item)));
/* ---- görüntü: sürüklerken oda parmağın altında büyür ---- */
function wanted():View{
  if(zoom<=1.001)return base;const f=hold.mode==='peek'&&focus&&now?(()=>{const a=stage!.anchor(now.item,focus)!;return toScreen(a.x,a.y,base);})():hold.mode==='drag'||hold.mode==='peek'?finger:over?last:finger;last=f;
  const w=toP(f.x,f.y,base),s=base.s*zoom;return{s,ox:f.x-w.x*s,oy:f.y-w.y*s};
}
let last={x:0,y:0};
/* ---- parçacıklar ---- */
const rnd=(a:number,b:number)=>a+Math.random()*(b-a),PAPER=['#F06A7A','#FFD35A','#5BA8E8','#7CC96B','#FFFFFF'];
function puff(x:number,y:number,n:number,kind:Bit['kind'],k=1){if(calm||!stage)return;for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(60,200)*k,dust=kind==='dust';stage.bits.push({kind,x:x+Math.cos(a)*14,y:y+(dust?0:Math.sin(a)*14),vx:Math.cos(a)*v,vy:dust?-Math.abs(Math.sin(a))*v*.35:Math.sin(a)*v-190*k,g:dust?0:560*k,r:dust?rnd(14,30):rnd(9,20)*k,grow:dust?46:0,rot:a,vr:rnd(-6,6),life:rnd(.5,1.25),age:0,color:dust?'rgba(255,250,238,.75)':kind==='star'?PAPER[i%2]:PAPER[i%5]});}}
let rain=0,smoke=0;
function weather(dt:number){
  if(calm||!stage)return;smoke-=dt;if(smoke<0){smoke=.55;stage.bits.push({kind:'smoke',x:1562+rnd(-22,22),y:-345,vx:rnd(8,26),vy:-62,g:0,r:26,grow:20,rot:0,vr:0,life:3.6,age:0,color:'rgba(255,255,255,.8)'});}
  if(rain>0){rain-=dt;const v=toP(rnd(0,W),-20);if(Math.random()<dt*46)stage.bits.push({kind:'paper',x:v.x,y:v.y,vx:rnd(-40,40),vy:rnd(90,190),g:120,r:rnd(9,15)/view.s*.62,grow:0,rot:rnd(0,6),vr:rnd(-4,4),life:4.2,age:0,color:PAPER[Math.floor(rnd(0,5))]});}
}
/* ---- döngü ---- */
let before=0,slow=0,frames=0,still=0;
function frame(ms:number){
  requestAnimationFrame(frame);if(!stage)return;const dt=Math.min(.05,(ms-before)/1000||.016),t=ms/1000;before=ms;if(document.hidden)return;
  for(const f of [...tweens])f(dt);stage.step(dt);weather(dt);jump*=Math.pow(.004,dt);
  // Parmak odaya girince yakınlaşır
  const inRoom=screen==='play'&&!busy&&(hold.mode==='drag'?finger.y<toScreen(0,1090,base).y+10&&finger.y>cardEnd-20:hold.mode==='peek'&&!!focus),goal=inRoom&&!over?Z:1;zoom+=(goal-zoom)*(calm?1:1-Math.pow(.0012,dt));if(Math.abs(zoom-goal)<.002)zoom=goal;
  const v=wanted(),same=v.s===view.s&&v.ox===view.ox&&v.oy===view.oy;view=v;still=same&&ms-moved>120?still+1:0;
  drive(dt);
  const s:Sprite[]=[],lift=Math.sin(t*2.1)*.5+.5,talk=talking&&Math.floor(t*4.4)%2===0,b=base.s*zoom;void b;
  if(screen!=='title'){
    if(family<1&&screen==='play'||screen==='play')s.push({name:'host_'+(pose!=='idle'?pose:talk?'talk':'idle'),x:host.x,y:host.y-Math.abs(Math.sin(t*9))*jump*46*host.k,k:host.k,foot:true,a:1,sy:1+Math.sin(t*2.4)*.006+(talk?.008:0)});
    if(screen==='play'&&box>.01)s.push({name:'box',x:crate.x,y:crate.y,k:crate.k*(.6+.4*box),foot:true,a:box,sy:1+hold.pop*.1});
    if(screen==='end'){const j=(o:number)=>-Math.max(0,Math.sin(t*5+o))*jump*70*host.k,q=portrait?1.02:.9;s.push({name:'fam_l',x:host.x+(portrait?0:46),y:host.y+j(0)+(1-family)*60,k:host.k*q,foot:true,a:family},{name:'fam_r',x:portrait?crate.x:meta.w-196,y:host.y+j(1.7)+(1-family)*60,k:host.k*q,foot:true,a:family});}
  }
  const inHand=hold.mode!=='none'&&hold.item&&hold.a>.01;
  if(inHand&&!focus){const p=toP(hold.x,hold.y+(hold.mode==='home'?-lift*7:0));s.push({name:'item_'+hold.item,x:p.x,y:p.y,k:hold.k*unit/(stage.k*view.s),foot:false,a:hold.a,rot:hold.rot});}
  const pulse=.5+.5*Math.sin(t*5),glow:{x:number;y:number;r:number;a:number}[]=[],dots:{x:number;y:number}[]=[],free=now&&screen==='play'&&!busy&&(hold.mode==='drag'||hold.mode==='peek')?places(now.item,taken()):[];
  for(const f of free)if(f.id!==focus)dots.push(stage.anchor(now!.item,f.id)!);
  if(hint&&now&&(!busy||over))for(const f of rightPlaces(now,taken())){const p=stage.patch(now.item,f.id)!;glow.push({x:p[6],y:p[7],r:Math.max(120,(p[10]-p[8])*1.15),a:.55+.45*pulse});}const lit=hint&&now&&!focus?rightPlaces(now,taken())[0]:undefined;
  if(focus&&now&&!busy){const p=stage.patch(now.item,focus)!;glow.push({x:p[6],y:p[7],r:Math.max(105,(p[10]-p[8])*.95),a:.32+.14*pulse});}
  stage.draw(view,{still:still>1&&!stage.placed.some(p=>p.shake),sprites:s,ghost:focus&&now&&!busy?{item:now.item,spot:focus,a:.9+.1*pulse}:lit&&(!busy||over)?{item:now!.item,spot:lit.id,a:.25+.4*pulse}:undefined,glow,dots,lamp:screen==='end'});
  // Üst raflara uzanırken cümle kartı yerin üstünü örtmesin.
  const q=focus&&now?stage.anchor(now.item,focus):undefined,over_=q?toScreen(q.x,q.y):hold,cardBox=$('card');cardBox.classList.toggle('thin',screen==='play'&&(hold.mode==='drag'||hold.mode==='peek')&&over_.y<cardEnd+unit*.5&&over_.x<cardBox.offsetLeft+cardBox.offsetWidth+unit*.6);
  const tag=$('lift');if(!tag.hidden){const r=rest();tag.style.left=Math.min(W-tag.offsetWidth/2-8,r.x)+'px';tag.style.top=Math.max(cardEnd+6,r.y-size(hold.item)*unit*.5*hold.k-tag.offsetHeight-22)+'px';}
  // Oto kalite: ilk saniyelerden sonra sürekli yavaşsa küçük görsellere geçilir.
  if(!stage.low&&!test){frames++;if(frames>90){slow=Math.max(0,slow+(dt>.042?1:-1.2));if(slow>70&&store.quality==='auto'){store.found='low';keep();void quality(true);}}}
}
/* ---- eşyayı tutma ---- */
const taken=()=>new Set(stage!.placed.map(p=>p.spot));
/** Ekrandaki noktaya en yakın boş yer; eldeki yer biraz daha yapışkandır. */
function near(x:number,y:number,reach:number):string|null{
  if(!now||!stage)return null;let best:string|null=null,d=reach;for(const s of places(now.item,taken())){const a=stage.anchor(now.item,s.id)!,q=Math.hypot(a.x-x,(a.y-y)*1.08)-(s.id===focus?14:0);if(q<d){d=q;best=s.id;}}return best;
}
function setFocus(f:string|null){if(f===focus)return;focus=f;if(f)audio.play('step',.8,.9+Math.random()*.25);}
/** Her karede eldeki eşyayı parmağa götürür ve yerini seçer. */
function drive(dt:number){
  if(hold.mode!=='drag'||!stage)return;const off=finger.touch?Math.max(46,unit*.8):0,tx=finger.x,ty=finger.y-off,k=calm?1:1-Math.pow(1e-9,dt);hold.x+=(tx-hold.x)*k;hold.y+=(ty-hold.y)*k;
  const want=zoom*base.s*stage.k/unit*1.08;hold.k+=((finger.y>toScreen(0,1150,base).y&&portrait?rest().k:want)-hold.k)*k;hold.rot+=(Math.max(-.3,Math.min(.3,(tx-hold.x)*.012))-hold.rot)*k;
  const p=toP(tx,ty);setFocus(p.y<1180&&p.y>150?near(p.x,p.y,finger.touch?215:190):null);
}
const canHold=()=>screen==='play'&&!busy&&!!now&&hold.item!=='';
let pointer=-1,start={x:0,y:0,peeked:''};
$('stage').addEventListener('pointerdown',e=>{
  audio.unlock();if(!stage||pointer>=0&&hold.mode==='drag')return;const x=e.clientX,y=e.clientY,p=toP(x,y);
  if(screen!=='play'){const h=stage.hit(p.x,p.y,18);if(h)void tellPlace(h.item,h.spot);return;}
  if(!canHold()){return;}
  try{$('stage').setPointerCapture(e.pointerId);}catch{/* eski tarayıcı */}pointer=e.pointerId;finger={x,y,touch:e.pointerType!=='mouse'};start={x,y,peeked:''};
  const q=focus?null:hold,own=Math.max(58,size(hold.item)*unit*.62*hold.k);
  if(q&&Math.hypot(x-q.x,y-q.y)<own||Math.hypot(x-toScreen(crate.x,crate.y).x,y-(toScreen(crate.x,crate.y).y-unit*.5))<unit*1.05){grab();return;}
  // Odaya dokununca eşya oraya bakar; aynı yere ikinci dokunuş bırakır.
  const f=near(p.x,p.y,260);if(f){if(f===focus)start.peeked=f;else{hold.mode='peek';setFocus(f);$('lift').hidden=true;note('Tap again to put it there.');}}
  else if(Math.hypot(p.x-host.x,p.y-host.y+150*host.k)<230*host.k)void speak();
});
function grab(){hold.mode='drag';hold.rot=0;setFocus(null);$('lift').hidden=true;audio.play('lift');if(!hint)note(store.listen?'Listen and put it in the right place.':'Put it in the right place.');}
$('stage').addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;finger.x=e.clientX;finger.y=e.clientY;if(hold.mode==='peek'&&canHold()&&Math.hypot(e.clientX-start.x,e.clientY-start.y)>14){const a=toScreen(...(()=>{const q=stage!.anchor(now!.item,focus!)!;return[q.x,q.y] as const;})());hold.x=a.x;hold.y=a.y;hold.a=1;hold.mode='drag';}});
const release=(e:PointerEvent)=>{if(e.pointerId!==pointer)return;pointer=-1;if(!canHold())return;if(hold.mode==='drag'){if(focus&&e.type==='pointerup')void drop(focus);else void goHome();}else if(start.peeked&&start.peeked===focus&&e.type==='pointerup')void drop(focus);};
$('stage').addEventListener('pointerup',release);$('stage').addEventListener('pointercancel',release);
/** Eşya cezasız olarak kutunun üstüne döner. */
async function goHome(){setFocus(null);if(!hold.item)return;hold.mode='fly';hold.a=1;const a={...hold},b=rest();await tween(260,k=>{if(hold.mode!=='fly')return;hold.x=a.x+(b.x-a.x)*k;hold.y=a.y+(b.y-a.y)*k;hold.k=a.k+(b.k-a.k)*k;hold.rot=a.rot*(1-k);});if(hold.mode==='fly')hold.mode='home';}
addEventListener('keydown',e=>{
  const on=(e.target as HTMLElement).tagName;if((on==='BUTTON'||on==='A')&&(e.key==='Enter'||e.key===' '))return;if(!canHold()||hold.mode==='drag'||!stage)return;const d=({ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]} as Record<string,number[]>)[e.key];
  if(d){e.preventDefault();audio.unlock();const all=places(now!.item,taken()).map(s=>({id:s.id,...stage.anchor(now!.item,s.id)!})),c=focus?all.find(a=>a.id===focus)!:null;let to=c?undefined:all.reduce((a,b)=>Math.hypot(b.x-1080,b.y-800)<Math.hypot(a.x-1080,a.y-800)?b:a);
    if(c){const f=all.filter(a=>a.id!==c.id).map(a=>({a,on:(a.x-c.x)*d[0]+(a.y-c.y)*d[1],off:Math.abs((a.x-c.x)*d[1])+Math.abs((a.y-c.y)*d[0])})).filter(a=>a.on>8&&a.off<a.on*2.5).sort((p,q)=>p.on+p.off*1.8-q.on-q.off*1.8);to=f[0]?.a;}
    if(to){hold.mode='peek';$('lift').hidden=true;setFocus(to.id);$('where').textContent=spotOf(to.id).is;note('Press Enter to put it there.');}}
  else if(e.key==='Enter'&&focus){e.preventDefault();void drop(focus);}else if(e.key===' '){e.preventDefault();void speak();}else if(e.key==='Escape'&&focus)void goHome();
});
/* ---- ekranlar ---- */
function show(s:Screen){screen=s;for(const [id,on] of [['title',s==='title'],['top',s!=='title'],['card',false],['end',s==='end']] as const)$(id).hidden=!on;$('lift').hidden=true;$('prizes').hidden=store.teams||s==='end';$('teams').hidden=!store.teams||s==='end';document.body.dataset.team='';layout();}
const note=(s:string,c='')=>{const n=$('note');n.textContent=s;n.className=c;};
/** Doğru cevaptan sonra cümledeki yer edatı renkli yazılır. */
function marked(t:Task){const f=document.createDocumentFragment(),w=t.prep.replaceAll('-',' '),i=t.text.indexOf(' '+w+' ')+1,e=document.createElement('em');e.textContent=w;f.append(t.text.slice(0,i),e,t.text.slice(i+w.length));return f;}
const key=(m:Mark)=>{const i=new Image();i.src=files[m.gold?'key_gold':'key_silver'];i.alt=m.gold?'gold key':'silver key';return i;};
function track(){
  $('prizes').replaceChildren(...Array.from({length:total},(_,i)=>{const l=document.createElement('li');if(i===score.length)l.className='now';if(score[i])l.append(key(score[i]));return l;}));if(!store.teams)return;
  document.querySelectorAll('#teams .team').forEach((e,i)=>{e.classList.toggle('on',i===team);const n=String(points(score,i)),b=e.querySelector('i')!;if(b.textContent!==n){b.textContent=n;if(n!=='0'){e.classList.remove('up');void (e as HTMLElement).offsetWidth;e.classList.add('up');}}});
  $('count').textContent=`${Math.min(score.length+1,total)}/${total}`;document.body.dataset.team=screen==='play'?['red','blue'][team]:'';
}
let first=true;
async function begin(){
  const id=++run;audio.unlock();audio.stop();tweens.clear();stage!.placed=[];stage!.touch();stage!.dusk=0;stage!.bits=[];total=dayLength(store.teams);if(query.has('jobs'))total=+query.get('jobs')!;
  tasks=[];score=[];now=undefined;hint=false;focus=null;said=null;Object.assign(hold,{item:'',mode:'none',a:0,pop:0});pose='idle';box=0;family=0;over=0;rain=0;busy=true;team=0;show('play');track();void audio.prepare();void tween(500,k=>{box=k;},back);audio.play('drop',.8);
  if(first){first=false;$('card').hidden=false;$('line').textContent='Welcome to my new house!';note('');pose='happy';jump=.6;await audio.say('Welcome to my new house!');if(id!==run)return;pose='idle';$('line').textContent="It's moving day!";await audio.say("It's moving day!");if(id!==run)return;$('line').textContent='Can you help me, please?';await audio.say('Can you help me, please?');if(id!==run)return;await sleep(200);}
  if(id===run)void ask(id);
}
async function ask(id:number){
  const t=nextTask(course,store.level,tasks,taken(),total-tasks.length-1);if(!t||tasks.length>=total)return void finish(id);
  now=t;tasks.push(t);tries=0;hint=false;busy=true;pose='idle';team=store.teams?(tasks.length-1)%2:0;track();$('card').hidden=true;layout();await sleep(120);if(id!==run)return;
  // Eşya kutudan zıplar
  Object.assign(hold,{item:t.item,mode:'fly',rot:0,a:0});const r=rest(),b=toScreen(crate.x,crate.y,base);hold.x=r.x;audio.play('lift');void tween(420,k=>{hold.pop=Math.sin(k*Math.PI);});
  $('card').hidden=false;if(store.listen){$('line').textContent='Listen!';}else $('line').textContent=t.text;note(store.teams?`${NAMES[team]}, your turn!`:'');
  await tween(430,k=>{hold.y=b.y-unit*.9+(r.y-b.y+unit*.9)*k;hold.k=r.k*(.3+.7*k);hold.a=Math.min(1,k*3);},back);if(id!==run)return;hold.mode='home';Object.assign(hold,rest());
  if(store.teams){await audio.say(`${NAMES[team]}, your turn!`);if(id!==run)return;}
  busy=false;ready();await speak();
}
/** Oyuncunun sırası: kısa yönerge ve kutunun üstündeki eşyanın adı */
function ready(){const l=$('lift');l.textContent=nameOf(now!.item);l.hidden=false;if(tries===0)note(store.teams?`${NAMES[team]}! Take the ${nameOf(now!.item)}.`:`Take the ${nameOf(now!.item)}.`);}
async function speak(){if(screen==='end'){if(said)await tellAgain();return;}if(!now||screen!=='play')return;$('who').classList.add('on');await audio.say(now.text);$('who').classList.remove('on');}
async function drop(spot:string){
  if(busy||!now||!stage)return;const id=run,t=now;busy=true;audio.stop();focus=null;hold.mode='none';$('lift').hidden=true;$('where').textContent='';const p={item:t.item,spot,a:1,shake:0};stage.placed.push(p);stage.touch();const a=stage.patch(t.item,spot)!;audio.play('drop');puff((a[8]+a[10])/2,a[11],9,'dust');
  if(fits(t,spotOf(spot)))await won(id,spot);else await missed(id,spot,p);
}
async function won(id:number,spot:string){
  const t=now!,a=stage!.patch(t.item,spot)!;hint=false;score.push({team,gold:tries===0});pose='happy';jump=1;audio.play('right');puff(a[6],a[7],20,'star');track();$('line').replaceChildren(marked(t));note(tries?'Thank you!':'Perfect! Thank you!','good');
  await sleep(650);if(id!==run)return;$('who').classList.add('on');await audio.say(praise(t,spotOf(spot)));$('who').classList.remove('on');if(id!==run)return;await sleep(650);if(id===run)void ask(id);
}
/** Yanlış yer: eşya orada bir an komik durur, oyun nerede olduğunu söyler, sonra geri zıplar. */
async function missed(id:number,spot:string,p:{shake:number}){
  const t=now!,s=spotOf(spot);tries++;await sleep(200);if(id!==run)return;pose='oops';jump=.35;audio.play('boing');note(where(s)+(store.teams&&tries===1?'':' Try again!'),'bad');
  void tween(1100,k=>{p.shake=k>=1?0:Math.sin(k*30)*(1-k);},k=>k).then(()=>stage!.touch());stage!.touch();
  await audio.say(where(s));if(id!==run)return;await sleep(350);if(id!==run)return;
  if(store.teams&&tries>=2)return void lost(id);
  // Geri zıplar
  const a=stage!.anchor(t.item,spot)!,f=toScreen(a.x,a.y);stage!.placed=stage!.placed.filter(x=>x!==p);stage!.touch();over=1;Object.assign(hold,{x:f.x,y:f.y,a:1,k:view.s*stage!.k/unit,rot:0,mode:'fly'});const r=rest(),k0=hold.k;audio.play('lift',.8,.8);pose='idle';
  await tween(620,k=>{hold.x=f.x+(r.x-f.x)*k;hold.y=f.y+(r.y-f.y)*k-Math.sin(k*Math.PI)*H*.13;hold.k=k0+(r.k-k0)*k;hold.rot=calm?0:-k*Math.PI*2;},k=>k);over=0;if(id!==run)return;hold.rot=0;hold.mode='home';Object.assign(hold,rest());
  if(store.teams){team=1-team;track();note(`${NAMES[team]}, your turn!`);await audio.say(`${NAMES[team]}, your turn!`);if(id!==run)return;}
  else if(tries>=2){hint=true;$('line').textContent=t.text;note('Look at the light!');}
  busy=false;$('lift').hidden=false;await speak();
}
/** İki takım da bilemedi: eşya doğru yerine kendiliğinden gider, puan verilmez. */
async function lost(id:number){
  const t=now!;stage!.placed.pop();stage!.touch();const s=rightPlaces(t,taken())[0];pose='idle';score.push({team:-1,gold:false});track();$('line').replaceChildren(marked(t));note('Look! It goes here.');hint=true;over=1;await audio.say(t.text);if(id!==run)return;hint=false;over=0;
  stage!.placed.push({item:t.item,spot:s.id,a:1,shake:0});stage!.touch();const a=stage!.patch(t.item,s.id)!;audio.play('drop');puff((a[8]+a[10])/2,a[11],9,'dust');note(where(s));await audio.say(where(s));if(id!==run)return;await sleep(700);if(id===run)void ask(id);
}
/** Gün sonu: akşam ışığı, aile gelir, döşenmiş oda seyredilir. */
async function finish(id:number){
  busy=true;now=undefined;hold.mode='none';hold.item='';$('card').hidden=true;$('lift').hidden=true;await tween(300,k=>{box=1-k;});if(id!==run)return;
  const p=[points(score,0),points(score,1)],title=store.teams?(p[0]===p[1]?"It's a draw!":`${NAMES[p[0]>p[1]?0:1]} wins!`):'What a lovely room!',h=$('etitle');h.textContent=title;h.className=store.teams&&p[0]!==p[1]?['red','blue'][p[0]>p[1]?0:1]:'';
  if(store.teams)$('keys').replaceChildren(...p.map((n,i)=>{const d=document.createElement('div'),b=document.createElement('b'),c=document.createElement('i');d.className='team '+['red','blue'][i];b.textContent=['Red','Blue'][i];c.textContent=String(n);d.append(b,c);return d;}));else $('keys').replaceChildren(...score.map(key));
  show('end');$('end').hidden=true;jump=1;rain=3.2;audio.play('win');audio.cheer();void tween(1600,k=>{stage!.dusk=k;});await tween(500,k=>{family=k;},back);if(id!==run)return;const cheer=setInterval(()=>{if(id!==run||rain<=0)clearInterval(cheer);else jump=1;},700);
  if(store.teams){await audio.say(title);if(id!==run)return;}await audio.say('What a lovely room!');if(id!==run)return;await audio.say('Thank you for your help!');if(id!==run)return;$('end').hidden=false;busy=false;
}
/** Bitmiş odada (ve girişte) dokunulan eşyanın yerini söyler. */
async function tellPlace(item:string,spot:string){
  const p=stage!.placed.find(x=>x.item===item)!;said=item;void tween(420,k=>{p.shake=k>=1?0:Math.sin(k*18)*(1-k)*.5;},k=>k).then(()=>stage!.touch());stage!.touch();
  if(screen==='end'){$('card').hidden=false;$('line').textContent=where(spotOf(spot));note('The '+nameOf(item));}audio.play('tap');await audio.say(where(spotOf(spot)));
}
const tellAgain=async()=>{const p=stage!.placed.find(x=>x.item===said);if(p)await tellPlace(p.item,p.spot);};
/** Girişte oda rastgele döşenmiş görünür. */
function dress(){const t=new Set<string>(),l:string[]=[];stage!.placed=[];for(const [i,s] of [['lamp','ot'],['picture','w2'],['teddy-bear','os'],['clock','oh'],['plant','wd'],['guitar','sa'],['robot','ab'],['hat','oa'],['book','ic'],['umbrella','ib']] as const)if(stage!.patch(i,s)&&!t.has(s)){t.add(s);l.push(i);stage!.placed.push({item:i,spot:s,a:1,shake:0});}stage!.dusk=0;stage!.touch();}
function home(){run++;tweens.clear();audio.stop();setFocus(null);hold.mode='none';hold.item='';hint=false;over=0;rain=0;now=undefined;busy=false;pointer=-1;stage!.bits=[];show('title');dress();}
/* ---- menü ---- */
const radios=(at:string,list:[string,string,boolean][],set:(i:number)=>void)=>$(at).replaceChildren(...list.map(([id,text,on],i)=>{const b=document.createElement('button');b.id=id;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(on));b.textContent=text;b.onclick=()=>{set(i);keep();audio.unlock();audio.play('tap');menu();$(id).focus();};return b;}));
function menu(){
  radios('levels',LEVELS.map(l=>['level-'+l.level,l.name,l.level===store.level]),i=>{store.level=LEVELS[i].level;});LEVELS.forEach((l,i)=>{const e=document.createElement('small');e.textContent=l.note;$('levels').children[i].append(e);});
  radios('players',[['one','1 player',!store.teams],['two','2 teams',store.teams]],i=>{store.teams=i===1;});$('quality').textContent=`Graphics: ${store.quality}`;$('mode').setAttribute('aria-pressed',String(store.listen));
}
async function quality(low:boolean){if(!stage||stage.low===low)return;await stage.load(low).catch(()=>{});layout();}
$('quality').onclick=()=>{store.quality=store.quality==='auto'?'high':store.quality==='high'?'low':'auto';if(store.quality==='auto')store.found='high';slow=frames=0;keep();audio.unlock();audio.play('tap');void quality(store.quality==='low');menu();};
$('play').onclick=()=>void begin();$('home').onclick=home;$('exit').onclick=home;$('again').onclick=()=>void begin();$('who').onclick=()=>{audio.unlock();void speak();};$<HTMLAnchorElement>('site').href=homeUrl(location.search);
$('mode').onclick=()=>{store.listen=!store.listen;keep();menu();audio.unlock();audio.play('tap');};
$('sound').onclick=()=>{store.sound=(store.sound===2?1:store.sound===1?0:2);keep();$('sound').dataset.level=String(store.sound);audio.unlock();audio.set(store.sound);audio.play('tap');};
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));document.addEventListener('contextmenu',e=>e.preventDefault());
/* ---- açılış ---- */
async function boot(){
  $('sound').dataset.level=String(store.sound);audio.set(store.sound);audio.onspeak=on=>{talking=on;};menu();const bad=(s:string)=>{$('loadnote').textContent=s;};
  if(!stage)return bad('This browser cannot show the game.');
  try{const [pool]=await Promise.all([loadLines(),stage.load(store.quality==='low'||store.quality==='auto'&&store.found==='low',k=>{$('bar').style.width=4+k*96+'%';})]);course=courseOf(askLines(pool,{pattern:LEVELS.flatMap(l=>['p-moving-put','p-moving-behind','p-moving-next','p-moving-front','p-moving-near','p-moving-between'])}));}
  catch(e){console.warn(e);return bad('The game could not load. Please try again.');}
  if(LEVELS.some(l=>course[l.level].length<12))return bad('The sentences for this game are not ready yet.');
  $<HTMLImageElement>('logo').src=files.logo;$<HTMLImageElement>('face').src=files.face;show('title');dress();requestAnimationFrame(frame);const l=$('loading');l.style.opacity='0';setTimeout(()=>{l.hidden=true;},test?0:500);
}
if(test)(window as unknown as {moving:unknown}).moving={
  get state(){return{screen,busy,at:tasks.length-1,task:now&&{...now},right:now?rightPlaces(now,taken()).map(s=>s.id):[],wrong:now?places(now.item,taken()).filter(s=>!fits(now!,s)).map(s=>s.id):[],tries,team,hint,score,focus,mode:hold.mode,low:stage?.low,placed:stage?.placed.map(p=>({item:p.item,spot:p.spot})),total};},
  /** Eşyanın ve bir yerin ekrandaki noktası (yakınlaşmadan önceki görüntüde) */
  hand(){return{x:hold.x,y:hold.y};},at(spot:string){const a=stage!.anchor(now!.item,spot)!;return toScreen(a.x,a.y,base);},fill(list:[string,string][]){stage!.placed=list.map(([item,spot])=>({item,spot,a:1,shake:0}));stage!.touch();},spots:SPOTS.map(s=>s.id)
};
void boot();
