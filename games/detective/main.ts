import {LEVELS,PATTERNS,SAY,Solve,about,courseOf,fits,makeCase,planOf,points,randomGuest,unlike,type Course,type Guest,type Level,type Mark} from './rules';
import {homeUrl,storeKey} from '../../engine/world';
import {askLines,loadLines} from '../../engine/world-bank';
import {neighbour,plan,type Plan,type Spot} from './layout';
import {KID,type Atlas} from './puppet';
import {Stage,type Actor,type Bit,type Lens,type Mood,type Prop} from './stage';
import {DetectiveAudio} from './audio';
import atlas from './img/parts.json';
const imgs=import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const files=Object.fromEntries(Object.entries(imgs).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const DOM=['logo','icon','badge_gold','badge_silver'],drawn=Object.fromEntries(Object.entries(files).filter(([k])=>!DOM.includes(k)));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=new DetectiveAudio(),query=new URLSearchParams(location.search),test=query.has('test');
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,test?ms*.15:ms));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* ---- ayarlar (yalnız bu cihazda; öğrenci bilgisi yok) ---- */
const KEY=storeKey('little-detective'),store={level:1 as Level,listen:false,sound:2 as 0|1|2,teams:false,quality:'auto' as 'auto'|'high'|'low',found:'high' as 'high'|'low',best:{} as Record<string,number>};
try{Object.assign(store,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'end';
const NAMES=['Red team','Blue team'],DETAILS=['bunch','cat','airballoon','drum','dog','lantern'];
let screen:Screen='title',run=0,busy=false,course:Course={1:[],2:[],3:[]},wishes=planOf(1,false),at=0,solve:Solve|undefined,used=new Set<string>(),score:Mark[]=[],team=0,clueNo=0,aim=false,met:{g:Guest;ate:boolean}[]=[],said='';
let actors:Actor[]=[],away:number[]=[],kid:Actor,lens:Lens={x:0,y:0,r:60,handle:true,a:0},focus:number|null=null,peek:{id:number;by:'finger'|'key'}|null=null,hinting=0,rain=0,table=0,cakeIn=1,talking=false,notes=0;
const stage=(()=>{try{return new Stage($<HTMLCanvasElement>('stage'),drawn,atlas as unknown as Atlas);}catch{return null;}})();
const now=()=>performance.now()/1000;
const actor=(who:Actor['who'],id:number,s:Spot):Actor=>({who,id,x:s.x,y:s.y,s:s.s,a:1,seed:(id+1)*2.13+Math.random()*3,mood:'idle',since:now(),hop:0,glow:0});
const feel=(a:Actor,m:Mood)=>{if(a.mood!==m){a.mood=m;a.since=now();}};
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,back=(k:number)=>1+2.4*Math.pow(k-1,3)+1.4*Math.pow(k-1,2),line=(k:number)=>k;
function tween(ms:number,f:(k:number)=>void,ease=smooth){return new Promise<void>(ok=>{let a=0;const T=calm?1:(test?ms*.15:ms),g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
/* ---- yerleşim ---- */
let W=0,H=0,P:Plan,moved=0;
/** Telefonda parti, bitiş kutusunun altında kalan yere sığar */
const partyU=()=>Math.min(W*.185,H*.079),partyY=()=>H*.93-partyU()*2.95;
const endSpots=():Spot[]=>{// sondaki parti: pasta ortada, herkes çevresinde; öndekiler yanda durur ki pasta görünsün
  if(P.portrait){const u=partyU(),a=partyY();return([[.5,-1.75],[.2,-1.35],[.8,-1.35],[.13,.55],[.87,.55],[.3,2.1],[.7,2.1],[.5,2.75]] as const).map(([x,y])=>({x:W*x,y:a+y*u,s:u}));}
  const u=Math.min(H*.158,W*.078),f=H*.955;return([[.335,-1.72],[.665,-1.72],[.205,-1.5],[.795,-1.5],[.265,-.05],[.735,-.05],[.13,-.02],[.87,-.02]] as const).map(([x,y])=>({x:W*x,y:f+y*u,s:u}));};
const cakeSpot=():Spot=>P.portrait?{x:W*.5,y:partyY()+partyU()*.95,s:Math.min(W*.095,H*.045)}:{x:W*.5,y:H*.80,s:Math.min(H*.115,W*.07)};
function titleSpots():Spot[]{
  const logo=$('logo').getBoundingClientRect(),box=$('menu').getBoundingClientRect();
  if(P.portrait){const f=box.top-14,free=f-logo.bottom,u=Math.min(W*.2,free/2.5);return([[.14,-.5],[.38,-.62],[.64,-.6],[.87,-.5]] as const).map(([x,y])=>({x:W*x,y:f+y*u,s:u*.92}));}
  if(H<521){const w=box.left,u=Math.min(w*.2,(H-logo.bottom)/2.3);return[.42,.64,.87].map((x,i)=>({x:w*x,y:H-12-(i%2)*u*.2,s:u}));}
  const f=box.top-H*.02,u=Math.min(H*.15,W*.085);return([[.25,0],[.36,-.35],[.47,-.02],[.58,-.38],[.69,-.03]] as const).map(([x,y])=>({x:W*x,y:f+y*u,s:u}));
}
function kidSpot():Spot{
  if(screen==='title'){const s=titleSpots(),u=s[0].s;if(P.portrait)return{x:W*.5,y:s[0].y+u*.5,s:u};if(H<521)return{x:$('menu').getBoundingClientRect().left*.15,y:H-8,s:u};return{x:W*.125,y:s[0].y+u*.05,s:u*1.12};}
  if(screen==='end')return P.portrait?{x:W*.16,y:partyY()+partyU()*2.95,s:partyU()}:{x:W*.375,y:H*.975,s:Math.min(H*.15,W*.074)};
  return P.kid;
}
/** Kişinin şu an durması gereken yer */
function spotOf(a:Actor):Spot{
  if(a.who===KID)return kidSpot();if(screen==='title')return titleSpots()[a.id]??titleSpots()[0];if(screen==='end')return endSpots()[a.id]??endSpots()[0];
  const n=solve?.k.guests.length??6,i=away.indexOf(a.id);return i>=0?P.dance(i,n-1):P.slots(n)[a.id];
}
function layout(){
  if(!stage)return;W=innerWidth;H=innerHeight;let dpr=Math.min(devicePixelRatio||1,stage.low?1.25:2.5);dpr=Math.min(dpr,Math.sqrt((stage.low?1.1e6:3.7e6)/(W*H)));if(stage.c.width!==Math.round(W*dpr)||stage.c.height!==Math.round(H*dpr)||stage.dpr!==dpr)stage.size(W,H,dpr);
  const root=document.documentElement.style,card=$('card'),portrait=W/H<1.02,big=Math.min(W/1366,H/768),round=Math.round(Math.max(H<520?40:46,Math.min(120,46*big)));root.setProperty('--round',round+'px');const grown=portrait&&W<700||H<521||W<900?1:Math.max(1,Math.min(3,big*1.13));for(const i of ['menu','end'])$(i).style.setProperty('zoom',String(grown));
  let top:number;
  if(portrait){const l=Math.max(19,Math.min(34,W*.058)),face=Math.max(50,Math.min(96,W*.14)),h=Math.max(face+20,l*3.35+16),y=Math.max(60,round+18);root.setProperty('--line',l+'px');root.setProperty('--face',face+'px');Object.assign(card.style,{left:'12px',right:'12px',width:'auto',top:y+'px',minHeight:h+'px'});top=y+h;}
  else{const l=Math.max(17,Math.min(90,W*.0225,H*.05));root.setProperty('--line',l+'px');root.setProperty('--face',l*2.7+'px');const h=Math.max(46,l*3.15),x=round+(H<520?20:32);Object.assign(card.style,{left:x+'px',right:'auto',width:Math.min(W*.56,l*25)+'px',top:H<520?'7px':'12px',minHeight:h+'px'});top=12+h;}
  if(screen==='end')Object.assign(card.style,portrait?{top:'auto',bottom:'14px',left:'12px',right:'12px',width:'auto',transform:'none'}:{left:'50%',top:'auto',bottom:'14px',width:'auto',transform:'translateX(-50%)'});else Object.assign(card.style,{bottom:'auto',transform:'none'});
  P=plan({W,H,top,wide:(atlas as unknown as Atlas).wide,tall:(atlas as unknown as Atlas).tall});stage.view=P.view;
  const next=$('next').style;if(portrait)Object.assign(next,{left:'50%',right:'auto',bottom:Math.max(14,H*.022)+'px',transform:'translateX(-46%)'});else Object.assign(next,{left:'auto',right:Math.max(12,W*.018)+'px',bottom:Math.max(10,H*.028)+'px',transform:'none'});
  for(const a of [...actors,...kid?[kid]:[]]){const s=spotOf(a);Object.assign(a,s,{a:1,hop:0});if(a.mood==='walk'||a.mood==='wave')feel(a,a.who!==KID&&screen==='play'&&away.includes(a.id)?'dance':'idle');}
  moved++;
}
/* ---- parçacıklar ---- */
const rnd=(a:number,b:number)=>a+Math.random()*(b-a),PAPER=['#F0605A','#FFC93A','#4E9BE0','#66B95E','#FFFFFF','#A678DA'];
function puff(x:number,y:number,n:number,kind:Bit['kind'],k=1){if(calm||!stage)return;const u=Math.min(W,H)/560*k;for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(60,210)*u,dust=kind==='dust';stage.bits.push({kind,x:x+Math.cos(a)*8*u,y:y+(dust?0:Math.sin(a)*8*u),vx:Math.cos(a)*v,vy:dust?-Math.abs(Math.sin(a))*v*.3:Math.sin(a)*v-160*u,g:dust?0:480*u,r:(dust?rnd(8,15):kind==='crumb'?rnd(2,5):rnd(5,11))*u,rot:a,vr:rnd(-6,6),life:rnd(.5,1.2),age:0,color:dust?'rgba(255,250,232,.8)':kind==='crumb'?['#D9984A','#F0C987','#FFF6E8'][i%3]:kind==='star'?['#FFC93A','#FFF3C4'][i%2]:PAPER[i%6]});}}
function weather(dt:number){
  if(calm||!stage)return;if(rain>0){rain-=dt;if(Math.random()<dt*46)stage.bits.push({kind:'paper',x:rnd(0,W),y:-14,vx:rnd(-30,30),vy:rnd(70,150),g:70,r:rnd(5,9)*Math.min(W,H)/560,rot:rnd(0,6),vr:rnd(-4,4),life:4.6,age:0,color:PAPER[Math.floor(rnd(0,6))]});}
  // Dans edenlerin üstünden notalar yükselir.
  notes-=dt;const d=actors.filter(a=>a.mood==='dance');if(notes<0&&d.length){notes=rnd(.5,1.1);const a=d[Math.floor(rnd(0,d.length))];stage.bits.push({kind:'note',x:a.x+rnd(-.5,.5)*a.s,y:a.y-a.s*2.2,vx:rnd(-12,12),vy:-a.s*.55,g:0,r:a.s*.17,rot:rnd(-.3,.3),vr:rnd(-.4,.4),life:1.8,age:0,color:PAPER[[0,2,5][Math.floor(rnd(0,3))]]});}
}
/* ---- döngü ---- */
let before=0,slow=0,frames=0;const pointer={id:-1,x:0,y:0,sx:0,sy:0,timer:0,touch:false,over:null as number|null};
const headOf=(a:Actor)=>({x:a.x,y:a.y-1.4*a.s});
const lensHome=()=>({x:kid.x+kid.s*.9,y:kid.y-kid.s*2.05,r:kid.s*.42});
function frame(ms:number){
  requestAnimationFrame(frame);if(!stage||!P)return;const wide=Math.min(.34,(ms-before)/1000||.016),dt=Math.min(.05,wide),t=ms/1000;before=ms;if(document.hidden)return;
  for(const f of [...tweens])f(wide);stage.step(dt);weather(dt);
  const pulse=.55+.45*Math.sin(t*5);for(const a of actors){const on=screen==='play'&&solve&&(hinting&&!busy&&!aim&&solve.hint&&solve.here.has(a.id)&&fits(solve.k.guests[a.id],solve.clue)===true||aim&&!busy&&solve.here.size===1&&solve.here.has(a.id));const want=on?pulse:0;a.glow+=(want-a.glow)*Math.min(1,dt*9);}
  if(talking&&screen!=='end'&&kid.mood==='idle')feel(kid,'talk');else if(!talking&&kid.mood==='talk')feel(kid,'idle');
  drive(dt,t);
  const props:Prop[]=[];
  if(screen==='play'){
    const i=at%6,T=P.table;props.push({name:'table'+table,...T,y:T.y+(1-cakeIn)*-0,a:cakeIn,sy:.85+.15*cakeIn});P.crumbs.forEach((s,k)=>props.push({name:'crumbs',...s,back:true,rot:k}));
    const d=DETAILS[i];props.push({name:d,...(d==='airballoon'?{x:P.sky.x,y:P.sky.y+Math.sin(t*.8)*P.sky.s*.25,s:P.sky.s}:d==='bunch'||d==='drum'||d==='lantern'?P.left:P.right),...d==='cat'||d==='dog'?{sy:1+Math.sin(t*2.6)*.014+(petted>0?Math.sin(petted*22)*.07*petted:0)}:{}});
  }else{const c=cakeSpot();if(screen==='end')props.push({name:'bigcake',...c,s:c.s*Math.max(.01,cakeIn),sy:1+(cakeIn<1?.12*Math.sin(cakeIn*9):0)});props.push({name:'airballoon',x:P.sky.x,y:P.sky.y+Math.sin(t*.8)*P.sky.s*.25,s:P.sky.s});if(!P.portrait&&H>520)props.push({name:'lantern',...P.left},{name:screen==='title'?'cat':'dog',...P.right});}
  petted=Math.max(0,petted-dt);
  const f=focus!==null&&screen!=='title'&&!busy?actors.find(a=>a.id===focus):undefined;
  stage.draw({t,props,actors:[...actors,kid],lens:lens.a>.01?lens:undefined,focus:f});
  // Oto kalite: ilk saniyelerden sonra sürekli yavaşsa küçük görsellere geçilir.
  if(!stage.low&&!test){frames++;if(frames>90){slow=Math.max(0,slow+(dt>.042?1:-1.2));if(slow>70&&store.quality==='auto'){store.found='low';keep();void quality(true);}}}
}
let petted=0;
/** Büyüteç: yüze yakından bakarken parmağın üstünde, gösterme anında imlecin ucunda. */
function drive(dt:number,t:number){
  if(showing)return;const k=calm?1:1-Math.pow(.00002,dt);
  if(peek&&screen!=='title'){
    const a=actors.find(x=>x.id===peek!.id);if(!a){peek=null;return;}const h=headOf(a),r=Math.min(W,H)*(P.portrait?.29:.255),x=Math.max(r+10,Math.min(W-r-10,peek.by==='finger'?pointer.x:h.x)),up=(peek.by==='finger'?Math.min(pointer.y,h.y+a.s):h.y)-r*1.12-a.s*.2;const roof=$('card').hidden?0:$('card').getBoundingClientRect().bottom+6;let y=up,X=x;if(up<roof+r+8){y=Math.min(H-r-8,roof+r+8);X=(h.x<W/2?Math.min(W-r-10,h.x+r*1.25+a.s*.3):Math.max(r+10,h.x-r*1.25-a.s*.3));}
    if(lens.a<.02||!lens.look)Object.assign(lens,{x:h.x,y:h.y,r:a.s*.6,face:undefined,cream:0});lens.look=a;lens.handle=false;lens.x+=(X-lens.x)*k;lens.y+=(y-lens.y)*k;lens.r+=(r-lens.r)*k;lens.a+=(1-lens.a)*k;return;
  }
  if(aim&&screen==='play'&&!busy){
    const only=solve!.here.size===1?actors.find(a=>a.id===[...solve!.here][0]):undefined,tgt=pointer.over??focus??(pointer.id>=0||!pointer.touch&&pointer.x>0?null:only?.id??null),a=tgt===null?undefined:actors.find(x=>x.id===tgt),h=a?headOf(a):null,r=Math.min(W,H)*.085;
    const goal=h?{x:h.x+Math.sin(t*2.4)*a!.s*.10,y:h.y-a!.s*.12+Math.sin(t*3.1)*a!.s*.08}:pointer.x>0&&pointer.y>0&&(pointer.id>=0||!pointer.touch)?{x:pointer.x,y:pointer.y}:lensHome();if(lens.a<.02||lens.look)Object.assign(lens,lensHome());lens.look=undefined;lens.handle=true;lens.x+=(goal.x-lens.x)*k;lens.y+=(goal.y-lens.y)*k;lens.r+=((h?a!.s*.74:r)-lens.r)*k;lens.a+=(1-lens.a)*k;return;
  }
  lens.a*=1-k;if(lens.a<.02){lens.a=0;lens.look=undefined;}
}
let showing=false;
/* ---- dokunma ---- */
const canAct=()=>screen==='play'&&!busy&&!!solve&&!solve.closed;
function hit(x:number,y:number):Actor|undefined{
  let best:Actor|undefined,d=1;for(const a of actors){const u=a.s,top=a.y-2.35*u;if(Math.abs(x-a.x)>.8*u||y<top||y>a.y+.12*u)continue;const q=Math.min(Math.hypot(x-a.x,y-(a.y-1.36*u))/(.82*u),Math.hypot((x-a.x)/.62,(y-(a.y-.5*u))/.72)/u)-(a.y/H)*.05;if(q<d){d=q;best=a;}}return best;
}
const reachable=()=>actors.filter(a=>screen==='end'||!!solve?.here.has(a.id));
function startPeek(id:number,by:'finger'|'key'){peek={id,by};audio.play('glass');}
$('stage').addEventListener('pointerdown',e=>{
  audio.unlock();if(!stage||pointer.id>=0||screen==='title')return;const x=e.clientX,y=e.clientY;Object.assign(pointer,{id:e.pointerId,x,y,sx:x,sy:y,touch:e.pointerType!=='mouse'});try{$('stage').setPointerCapture(e.pointerId);}catch{/* eski tarayıcı */}
  focus=null;const a=hit(x,y);pointer.over=a&&aim&&solve?.here.has(a.id)?a.id:null;if(a&&!aim){clearTimeout(pointer.timer);pointer.timer=window.setTimeout(()=>{if(pointer.id===e.pointerId&&(screen==='end'||solve&&!showing))startPeek(a.id,'finger');},380);}
});
$('stage').addEventListener('pointermove',e=>{
  if(pointer.id>=0&&e.pointerId!==pointer.id)return;pointer.x=e.clientX;pointer.y=e.clientY;if(pointer.id<0)pointer.touch=e.pointerType!=='mouse';
  if(aim){const a=hit(e.clientX,e.clientY);pointer.over=a&&solve?.here.has(a.id)?a.id:null;}
  if(pointer.id<0){$('stage').style.cursor=screen!=='title'&&hit(e.clientX,e.clientY)?'pointer':'';return;}
  if(peek){const a=hit(e.clientX,e.clientY);if(a&&a.id!==peek.id){peek.id=a.id;audio.play('step',.6);}}else if(Math.hypot(e.clientX-pointer.sx,e.clientY-pointer.sy)>Math.max(18,P.kid.s*.35))clearTimeout(pointer.timer);
});
const release=(e:PointerEvent)=>{
  if(e.pointerId!==pointer.id)return;pointer.id=-1;clearTimeout(pointer.timer);if(peek?.by==='finger'){peek=null;pointer.over=null;return;}if(e.type!=='pointerup'){pointer.over=null;return;}
  const x=e.clientX,y=e.clientY,a=hit(x,y),start=hit(pointer.sx,pointer.sy);if(aim){if(a&&canAct()&&solve!.here.has(a.id))void accuse(a.id);if(pointer.touch)pointer.over=null;return;}
  if(a&&a===start)return void tap(a.id);
  if(Math.abs(x-kid.x)<kid.s&&y>kid.y-2.4*kid.s&&y<kid.y+9){if(screen==='play')void speak();else feel(kid,'cheer');return;}
  if(screen==='play'&&['cat','dog'].includes(DETAILS[at%6])&&Math.hypot(x-P.right.x,y-P.right.y+P.right.s*.7)<P.right.s*1.1){petted=1;audio.play('boing',.5,1.5);puff(P.right.x,P.right.y-P.right.s*1.4,5,'star',.5);}
};
$('stage').addEventListener('pointerup',release);$('stage').addEventListener('pointercancel',release);
function tap(id:number){
  if(screen==='end')return void tellAbout(id);if(!solve)return;if(away.includes(id)){const a=actors.find(x=>x.id===id)!;audio.play('pop',.6,1.3);puff(a.x,a.y-a.s*2,5,'paper',.5);return;}if(canAct())void send(id);
}
const ARROWS:Record<string,[number,number]>={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
addEventListener('keydown',e=>{
  const on=(e.target as HTMLElement).tagName;if((on==='BUTTON'||on==='A')&&(e.key==='Enter'||e.key===' '||screen==='title'))return;if(screen==='title')return;const d=ARROWS[e.key],k=e.key.toLowerCase();
  if(d){e.preventDefault();audio.unlock();pointer.over=null;pointer.x=0;const l=reachable().map(a=>({id:a.id,x:a.x,y:a.y})),n=neighbour(l,focus!==null&&l.some(p=>p.id===focus)?focus:null,...d);if(n!==focus){focus=n;audio.play('step',.7);if(peek)peek.id=n!;}(document.activeElement as HTMLElement)?.blur();}
  else if(e.key==='Enter'&&focus!==null){e.preventDefault();if(peek?.by==='key')peek=null;if(aim){if(canAct())void accuse(focus);}else tap(focus);}
  else if(k==='n'&&!$('next').hidden&&!$<HTMLButtonElement>('next').disabled)$('next').click();
  else if(k==='l'){if(peek)peek=null;else if(focus!==null)startPeek(focus,'key');}
  else if(e.key==='Escape')peek=null;
  else if(e.key===' '){e.preventDefault();audio.unlock();void speak();}
});
/* ---- ekranlar ---- */
function show(s:Screen){screen=s;for(const [id,on] of [['title',s==='title'],['top',s!=='title'],['card',false],['end',s==='end'],['next',false],['stamp',false]] as const)$(id).hidden=!on;$('prizes').hidden=store.teams||s==='end';$('teams').hidden=!store.teams||s==='end';document.body.dataset.team='';document.body.dataset.screen=s;peek=null;focus=null;aim=false;lens.a=0;showing=false;layout();}
const note=(s:string,c='')=>{const n=$('note');n.textContent=s;n.className=c;};
const key=(m:Mark)=>{const i=new Image();i.src=files[m.gold?'badge_gold':'badge_silver'];i.alt=m.gold?'gold badge':'silver badge';return i;};
function track(){
  $('prizes').replaceChildren(...wishes.map((_,i)=>{const l=document.createElement('li');if(i===score.length)l.className='now';if(score[i])l.append(key(score[i]));return l;}));
  if(solve)$('pips').replaceChildren(...solve.k.clues.map((_,i)=>{const l=document.createElement('li');l.className=i<solve!.step||solve!.closed?'done':i===solve!.step?'now':'';return l;}));if(!store.teams)return;
  document.querySelectorAll('#teams .team').forEach((e,i)=>{e.classList.toggle('on',i===team);const n=String(points(score,i)),b=e.querySelector('i')!;if(b.textContent!==n){b.textContent=n;if(n!=='0'){e.classList.remove('up');void (e as HTMLElement).offsetWidth;e.classList.add('up');}}});
  $('count').textContent=`${Math.min(at+1,wishes.length)}/${wishes.length}`;document.body.dataset.team=screen==='play'?['red','blue'][team]:'';
}
function button(){const b=$<HTMLButtonElement>('next'),last=!!solve?.last,one=solve?.here.size===1;b.hidden=screen!=='play'||!solve||solve.closed||last&&one&&aim||$('card').hidden;b.disabled=busy;b.className='big '+(last?'last':'');b.querySelector('span')!.textContent=last?(aim?'Back':'I know who!'):'Next clue';}
const hold=(b:boolean)=>{busy=b;button();if(b)peek=null;};
/** Cümle yazılır mı? Yalnız dinleme seçiliyse iki yanlıştan sonra yazılır. */
const written=()=>!store.listen||!store.sound||!!solve?.hint;
function card(text?:string){$('card').hidden=false;$('line').textContent=text??(written()?solve!.clue.text:'Listen!');}
let first=true;
async function begin(){
  const id=++run;audio.unlock();audio.stop();audio.party=false;audio.mix();tweens.clear();stage!.bits=[];stage!.clear();wishes=planOf(store.level,store.teams);const n=+(query.get('cases')??0);if(n)wishes=wishes.slice(0,n);at=-1;score=[];used=new Set();met=[];team=0;clueNo=0;solve=undefined;actors=[];away=[];rain=0;hinting=0;stage!.dusk=0;hold(true);show('play');feel(kid,'idle');kid.hold=true;track();void audio.prepare();await nextCase(id);
}
/** Yeni misafirler iki yandan zıplayarak gelir. */
async function arrive(id:number,k:Solve){
  actors=k.k.guests.map((g,i)=>actor(g,i,P.slots(k.k.guests.length)[i]));const mid=W/2;for(const a of actors){const to=a.x,from=to<mid?-a.s*2:W+a.s*2;a.x=from;feel(a,'walk');}
  await Promise.all(actors.map(async(a,i)=>{const from=a.x,v=moved;await sleep(i*70);if(id!==run||v!==moved)return;const to=P.slots(k.k.guests.length)[a.id].x;await tween(620+Math.abs(to-from)*.45,q=>{if(v===moved)a.x=from+(to-from)*q;},line);if(id===run){feel(a,'idle');if(i%2===0)audio.play('step',.5,.9+i*.05);}}));
}
async function nextCase(id:number){
  at++;if(at>=wishes.length)return void finish(id);const k=makeCase(course,store.level,{...wishes[at],used});if(!k)return void finish(id);for(const c of k.clues)used.add(c.id);
  solve=new Solve(k);away=[];aim=false;hinting=0;focus=null;met.push(...k.guests.map((g,i)=>({g,ate:i===k.who})));table=at%6;cakeIn=0;stage!.dusk=wishes.length>1?Math.max(0,at-1)/(wishes.length-1)*.62:0;team=store.teams?clueNo%2:0;track();$('card').hidden=true;button();
  void tween(520,q=>{cakeIn=q;},back);audio.play('pop');await arrive(id,solve);if(id!==run)return;
  kid.mood='idle';$('who').classList.add('on');card(SAY.who);note('');puff(P.table.x-P.table.s,P.table.y-P.table.s*2,14,'crumb',.8);await audio.say(SAY.who);if(id!==run)return;if(first){first=false;card(SAY.look);await audio.say(SAY.look);if(id!==run)return;}$('who').classList.remove('on');await sleep(180);if(id===run)await giveClue(id,false);
}
function advice(){
  const s=solve!,close=s.clue.needs.some(n=>n.what==='eyes'||n.what==='freckles');
  if(s.hint)return'Look at the lights! These guests match.';if(close)return'Press and hold a guest to look closely.';return s.last?'Send them away, then find the cake eater!':'Tap the guests who do not match.';
}
async function giveClue(id:number,again:boolean){
  track();audio.play('paper');const c=$('card');c.hidden=true;void c.offsetWidth;
  if(again){card(SAY.next);note('');c.hidden=false;if(solve!.step===1){await audio.say(SAY.next);if(id!==run)return;}}
  if(store.teams){card(`${NAMES[team]}, your turn!`);note('');await audio.say(`${NAMES[team]}, your turn!`);if(id!==run)return;}
  card();note(store.teams?`${NAMES[team]}! ${advice()}`:advice());hold(false);await speak();
}
async function speak(){
  if(screen==='end'){if(said)await audio.say(said);return;}if(!solve||screen!=='play'||solve.closed||showing)return;const id=run;$('who').classList.add('on');await audio.say(solve.clue.text);if(id===run)$('who').classList.remove('on');
}
/** Uymayan misafir el sallar, dans pistine gider. Beklenmez: çocuk hızlı hızlı gönderebilir. */
async function send(i:number){
  // Uymayan kimse kalmadıysa sıradaki ipucuna kendisi geçer; kalan misafire dokunmak yanlış sayılmaz.
  if(!solve!.last&&!solve!.out.length)return void next();
  const id=run,s=solve!,a=actors.find(x=>x.id===i)!,step=s.step,v=s.send(i);if(v==='gone')return;if(v==='stays')return void refuse(id,a);
  away.push(i);if(focus===i)focus=null;audio.play('bye',.9,.94+Math.random()*.14);feel(a,'wave');puff(a.x,a.y-a.s*2.1,7,'star',.6);button();const done=s.last&&s.here.size===1;if(done)startAim();else if(!s.last&&!s.out.length){note('Well done!','good');void sleep(1100).then(()=>{if(id===run&&s===solve&&s.step===step)void next();});}
  const m=moved;await sleep(620);if(id!==run||m!==moved||!actors.includes(a))return;feel(a,'walk');const p={...a},q=P.dance(away.indexOf(i),s.k.guests.length-1);puff(a.x,a.y,4,'dust',.6);
  await tween(900,k=>{if(id!==run||m!==moved)return;a.x=p.x+(q.x-p.x)*k;a.y=p.y+(q.y-p.y)*k;a.s=p.s+(q.s-p.s)*k;},k=>k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2);if(id===run&&actors.includes(a)&&screen==='play')feel(a,'dance');
}
function startAim(){aim=true;pointer.over=null;audio.play('glass');note(solve!.here.size===1?'Point the magnifying glass at the cake eater!':'Who ate the cake? Tap the cake eater.');feel(kid,'think');button();}
/** Bir yanlıştan sonra: takım oyununda hak geçer, iki yanlıştan sonra ışık ve yazı gelir, ipucu yeniden okunur. */
async function wrong(id:number,text:string,all=false){
  hold(true);audio.stop();audio.play('wrong');note(text,'bad');await sleep(1050);if(id!==run)return;
  if(store.teams){team=1-team;track();card(`${NAMES[team]}, your turn!`);note('');await audio.say(`${NAMES[team]}, your turn!`);if(id!==run)return;}
  if(solve!.hint)hinting=1;for(const a of actors)if(a.mood==='no'||a.mood==='shuffle')feel(a,'idle');
  if(all&&solve!.k.clues.length>1){// Yanlış kişi gösterildi: bütün ipuçları baştan okunur.
    $('who').classList.add('on');for(let i=0;i<solve!.step;i++){card(written()?solve!.k.clues[i].text:'Listen!');note(`Clue ${i+1}`);await audio.say(solve!.k.clues[i].text);if(id!==run)return;await sleep(160);}$('who').classList.remove('on');
  }
  card();note(store.teams?`${NAMES[team]}! ${advice()}`:advice());hold(false);if(solve!.last&&solve!.here.size===1)startAim();await speak();
}
async function refuse(id:number,a:Actor){feel(a,'no');await wrong(id,'No! This guest matches the clue.');}
/** Sıradaki ipucu; unutulan varsa o misafir ayak değiştirir ve ipucu yinelenir. */
async function next(){
  if(!canAct())return;const id=run,s=solve!;audio.unlock();peek=null;
  if(s.last){if(aim){aim=false;feel(kid,'idle');note(advice());audio.play('tap');button();}else startAim();return;}
  const forgot=s.next();if(forgot.length){for(const i of forgot)feel(actors.find(a=>a.id===i)!,'shuffle');audio.play('boing');return void wrong(id,forgot.length===1?'Look again! One guest does not match.':'Look again! Some guests do not match.');}
  hold(true);clueDone(s);audio.stop();audio.play('right');feel(kid,'cheer');for(const i of s.here){const a=actors.find(x=>x.id===i)!;puff(a.x,a.y-a.s*2.1,5,'star',.6);}note('Well done!','good');await sleep(700);if(id!==run)return;feel(kid,'idle');if(store.teams)team=clueNo%2;await giveClue(id,true);
}
let clueTries=0;
/** Takımlarda her ipucu, tek kişide her olay bir rozettir. */
function clueDone(s:Solve){clueNo++;if(store.teams){score.push({team,gold:s.wrong===clueTries});clueTries=s.wrong;track();}hinting=0;}
async function accuse(i:number){
  if(!canAct())return;const id=run,s=solve!,a=actors.find(x=>x.id===i)!;hold(true);aim=false;focus=null;audio.stop();showing=true;const h=headOf(a),R=Math.min(W,H)*(P.portrait?.36:.31),c={x:W/2,y:P.portrait?H*.47:H*.56},l0=lens.a>.2?{...lens}:{...lensHome(),a:0};
  Object.assign(lens,{look:undefined,handle:true,face:{mouth:'oh',eyes:0},cream:0});audio.play('glass');await tween(260,k=>{lens.x=l0.x+(h.x-l0.x)*k;lens.y=l0.y+(h.y-l0.y)*k;lens.r=l0.r+(a.s*.74-l0.r)*k;lens.a=Math.max(l0.a,k);});if(id!==run)return;
  lens.look=a;lens.handle=false;feel(a,'shy');a.mouth='oh';audio.play('reveal');await tween(520,k=>{lens.x=h.x+(c.x-h.x)*k;lens.y=h.y+(c.y-h.y)*k;lens.r=a.s*.74+(R-a.s*.74)*k;},back);if(id!==run)return;await sleep(330);if(id!==run)return;const right=s.accuse(i);
  if(right){
    kid.mood='idle';feel(kid,'cheer');audio.play('pop');puff(c.x,c.y+R*.3,26,'crumb',1.6);lens.face={mouth:'laugh',eyes:0};void tween(260,k=>{lens.cream=k;});a.cream=true;a.mouth=undefined;card(SAY.me);note('');track();button();await audio.say(SAY.me);if(id!==run)return;lens.face={mouth:'laugh',eyes:'shut'};await sleep(450);if(id!==run)return;
    await shrink(a);if(id!==run)return;feel(a,'cheer');clueDone(s);if(!store.teams)score.push({team:0,gold:s.wrong===0});clueTries=0;await closeCase(id,s,a);
  }else{lens.face={mouth:'open',eyes:0};card(SAY.notMe);note('');await audio.say(SAY.notMe);if(id!==run)return;await shrink(a);if(id!==run)return;a.mouth=undefined;feel(a,'no');await wrong(id,'Look at the clues again!',true);}
}
async function shrink(a:Actor){const f={...lens};await tween(300,k=>{const h=headOf(a);lens.x=f.x+(h.x-f.x)*k;lens.y=f.y+(h.y-f.y)*k;lens.r=f.r+(a.s*.5-f.r)*k;lens.a=1-k*k;});lens.a=0;lens.look=undefined;showing=false;}
/** Pasta paylaşılır, rozet gelir, herkes dans ederek gider. */
async function closeCase(id:number,s:Solve,a:Actor){
  const m=store.teams?score[score.length-1]:score[score.length-1];$<HTMLImageElement>('medal').src=files[m.gold?'badge_gold':'badge_silver'];$('stamp').querySelector('b')!.textContent=SAY.closed;$('card').hidden=true;$('stamp').hidden=false;audio.play('stamp');rain=1.2;feel(kid,'cheer');for(const x of actors)if(x!==a&&x.mood!=='dance')feel(x,'cheer');
  if(!calm){// dilimler masadan dans edenlere uçar
    const T=P.table;for(const x of actors){const f=.75,u=Math.min(W,H)/560;stage!.bits.push({kind:'crumb',x:T.x,y:T.y-T.s*2,vx:(x.x-T.x)/f,vy:(x.y-x.s*1.2-T.y+T.s*2)/f-430*u*f,g:860*u,r:6*u,rot:0,vr:8,life:f,age:0,color:'#FFF3DA'});}
  }
  track();await audio.say(SAY.closed);if(id!==run)return;if(at===wishes.length-1){audio.cheer();}await sleep(620);if(id!==run)return;$('stamp').hidden=true;const v=moved;audio.play('bye',.8);
  const from=actors.map(x=>({...x})),mid=W/2;actors.forEach(x=>feel(x,'walk'));await tween(820,k=>{if(v!==moved)return;actors.forEach((x,i)=>{const o=from[i].x<mid?-1:1;x.x=from[i].x+o*(W*.62)*k;});cakeIn=Math.max(0,1-k*1.6);},k=>k*k);void s;if(id!==run)return;feel(kid,'idle');await nextCase(id);
}
/** Sondaki parti: pastayı yiyenler başta, birbirine benzemeyen sekiz misafir, yeni pasta. */
async function finish(id:number){
  hold(true);solve=undefined;away=[];const party:Guest[]=[];for(const m of [...met.filter(m=>m.ate),...met.filter(m=>!m.ate).sort(()=>Math.random()-.5)])if(party.length<8&&party.every(g=>unlike(g,m.g)>2))party.push(m.g);
  const p=[points(score,0),points(score,1)],title=store.teams?(p[0]===p[1]?"It's a draw!":`${NAMES[p[0]>p[1]?0:1]} wins!`):SAY.great,h=$('etitle');h.textContent=title;h.className=store.teams&&p[0]!==p[1]?['red','blue'][p[0]>p[1]?0:1]:'';
  if(store.teams)$('keys').replaceChildren(...p.map((n,i)=>{const d=document.createElement('div'),b=document.createElement('b'),c=document.createElement('i');d.className='team '+['red','blue'][i];b.textContent=['Red','Blue'][i];c.textContent=String(n);d.append(b,c);return d;}));else{$('keys').replaceChildren(...score.map(key));const b=String(store.level),n=points(score,0);if(!(store.best[b]>=n)){store.best[b]=n;keep();}}
  cakeIn=0;said='';actors=party.map((g,i)=>({...actor(g,i,{x:0,y:0,s:1}),mood:'dance' as Mood}));show('end');$('end').hidden=true;stage!.dusk=.5;for(const a of actors)a.a=0;audio.party=true;audio.mix();kid.hold=true;feel(kid,'cheer');rain=4;audio.play('win');void tween(900,k=>{cakeIn=k;},back);const v=moved;
  actors.forEach((a,i)=>void sleep(i*90).then(()=>tween(420,k=>{a.a=Math.min(1,k*2);if(v===moved)a.hop=(1-k)*1.2;},k=>1-(1-k)*(1-k))));await sleep(900);if(id!==run)return;for(const a of actors)a.a=1;audio.cheer();
  for(const s of [...store.teams?[title]:[],SAY.great,SAY.thanks]){await audio.say(s);if(id!==run)return;}$('end').hidden=false;hold(false);feel(kid,'idle');kid.hold=true;
}
/** Partide dokunulan misafir için doğru ve kayıtlı bir cümle; her dokunuşta başka biri. */
const told=new Map<string,number>();
async function tellAbout(id:number){
  const a=actors.find(x=>x.id===id);if(!a||a.who===KID||screen!=='end'||busy)return;const g=a.who,l=about(course,g);if(!l.length)return;const k=JSON.stringify(g),n=told.get(k)??0;told.set(k,n+1);const c=l[(n*7)%l.length];said=c.text;$('pips').replaceChildren();$('card').hidden=false;$('line').textContent=c.text;note('');
  for(const x of actors)x.glow=0;audio.play('tap');feel(a,'cheer');puff(a.x,a.y-a.s*2.2,8,'star',.7);const r=run;await audio.say(c.text);if(r===run&&screen==='end')feel(a,'dance');
}
function home(){run++;tweens.clear();audio.stop();audio.party=false;audio.mix();solve=undefined;busy=false;pointer.id=-1;rain=0;away=[];hinting=0;stage!.bits=[];stage!.dusk=0;welcome();show('title');}
/** Girişte rastgele misafirler dans eder. */
function welcome(){const l:Guest[]=[];while(l.length<5){const g=randomGuest(l.length%2===0,Math.random);if(l.every(x=>unlike(x,g)>3&&x.colour!==g.colour))l.push(g);}actors=l.map((g,i)=>({...actor(g,i,{x:0,y:0,s:40}),mood:(i%2?'dance':'idle') as Mood}));feel(kid,'idle');kid.hold=true;}
/* ---- menü ---- */
const radios=(where:string,list:[string,string,boolean][],set:(i:number)=>void)=>$(where).replaceChildren(...list.map(([id,text,on],i)=>{const b=document.createElement('button');b.id=id;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(on));b.textContent=text;b.onclick=()=>{set(i);keep();audio.unlock();audio.play('tap');menu();$(id).focus();};return b;}));
function menu(){
  radios('levels',LEVELS.map(l=>['level-'+l.level,l.name,l.level===store.level]),i=>{store.level=LEVELS[i].level;});LEVELS.forEach((l,i)=>{const e=document.createElement('small');e.textContent=l.note;$('levels').children[i].append(e);});
  radios('players',[['one','1 player',!store.teams],['two','2 teams',store.teams]],i=>{store.teams=i===1;});$('quality').textContent=`Graphics: ${store.quality}`;$('mode').setAttribute('aria-pressed',String(store.listen));
}
async function quality(low:boolean){if(!stage||stage.low===low)return;await stage.load(low).catch(()=>{});stage.clear();layout();}
$('quality').onclick=()=>{store.quality=store.quality==='auto'?'high':store.quality==='high'?'low':'auto';if(store.quality==='auto')store.found='high';slow=frames=0;keep();audio.unlock();audio.play('tap');void quality(store.quality==='low');menu();};
$('play').onclick=()=>void begin();$('home').onclick=home;$('exit').onclick=home;$('again').onclick=()=>void begin();$('next').onclick=()=>void next();$('who').onclick=()=>{audio.unlock();void speak();};$<HTMLAnchorElement>('site').href=homeUrl(location.search);
$('mode').onclick=()=>{store.listen=!store.listen;keep();menu();audio.unlock();audio.play('tap');};
$('sound').onclick=()=>{store.sound=(store.sound===2?1:store.sound===1?0:2);keep();$('sound').dataset.level=String(store.sound);audio.unlock();audio.set(store.sound);audio.play('tap');if(!store.sound&&$('line').textContent==='Listen!')$('line').textContent=solve!.clue.text;};
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));document.addEventListener('contextmenu',e=>e.preventDefault());
/* ---- açılış ---- */
async function boot(){
  $('sound').dataset.level=String(store.sound);audio.set(store.sound);audio.onspeak=on=>{talking=on;};menu();const bad=(s:string)=>{$('loadnote').textContent=s;};
  if(!stage)return bad('This browser cannot show the game.');
  try{const [pool]=await Promise.all([loadLines(),stage.load(store.quality==='low'||store.quality==='auto'&&store.found==='low',k=>{$('bar').style.width=4+k*96+'%';})]);course=courseOf(askLines(pool,{pattern:Object.values(PATTERNS).flat()}));}
  catch(e){console.warn(e);return bad('The game could not load. Please try again.');}
  if(LEVELS.some(l=>!makeCase(course,l.level,{guests:6,clues:3})))return bad('The sentences for this game are not ready yet.');
  const logo=$<HTMLImageElement>('logo');logo.src=files.logo;await logo.decode().catch(()=>{});kid=actor(KID,-1,{x:0,y:0,s:40});stage.face($<HTMLCanvasElement>('face'));welcome();show('title');requestAnimationFrame(frame);await document.fonts?.ready.catch(()=>{});layout();const l=$('loading');l.style.opacity='0';setTimeout(()=>{l.hidden=true;},test?0:500);
}
if(test)(window as unknown as {detective:unknown}).detective={
  get state(){const s=solve;return{screen,busy,at,total:wishes.length,step:s?.step??-1,clue:s&&!s.closed?s.clue.text:'',clues:s?.k.clues.map(c=>c.text)??[],guests:s?.k.guests.length??0,here:s?[...s.here]:[],out:s&&!s.closed?s.out:[],right:s&&!s.closed?s.right:[],who:s?.k.who??-1,closed:!!s?.closed,tries:s?.tries??0,wrong:s?.wrong??0,team,hint:!!s?.hint,score,aim,focus,peek:peek?.id??null,low:stage?.low,said,party:screen==='end'?actors.map(a=>a.id):[],missing:audio.missing};},
  /** Misafirin yüzünün ekrandaki yeri */
  at(i:number){const a=actors.find(x=>x.id===i)!;return headOf(a);},dusk(k:number){stage!.dusk=k;}
};
void boot();
