import {LINES,MIX,MIXED,ROUNDS,WHO,WORDS,mixOf,points,shuffle,spotOf,wordOf,type Ask,type Grade,type Mark,type Round,type View} from './rules';
import {FRAME,Stage,smooth,type Art,type Bit,type Camera,type Kid,type Mouth,type Wire} from './stage';
import {BodyAudio} from './audio';
import {homeUrl} from '../../engine/world';
import art from '../crazy-weather/img/art.json';
import parts from './img/parts.json';
const imgs={...import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}),...import.meta.glob('../crazy-weather/img/{can,elif,all,beach-*,school-*,autumn-*,windy-*,party-*}.webp',{eager:true,query:'?url',import:'default'})} as Record<string,string>,files=Object.fromEntries(Object.entries(imgs).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const query=new URLSearchParams(location.search),test=query.has('test'),fast=test?.1:1,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,audio=new BodyAudio(),ART={...art,sheets:{...art.sheets,parts}} as unknown as Art;
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms*fast)),rnd=(a:number,b:number)=>a+Math.random()*(b-a),clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
/* ---- ayarlar: yalnız bu cihazda; öğrenci bilgisi yok ---- */
const store={sound:2 as 0|1|2,low:false,grade:2 as Grade,part:'all',teams:false};
try{Object.assign(store,JSON.parse(localStorage.getItem('body-words')||'{}'));}catch{/* gizli pencere */}
const asked=Number(query.get('grade'));if(asked===2||asked===3)store.grade=asked;else if(store.grade!==3)store.grade=2;
const keep=()=>{try{localStorage.setItem('body-words',JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'review'|'end';
interface Slot{en:string;el:HTMLButtonElement;wire:Wire;on:boolean;x:number;y:number;misses:number}
let screen:Screen='title',run=0,busy=true,total=1,at=0,marks:Mark[]=[],team:0|1=0,view:View='body',round='',slots:Slot[]=[],picked:HTMLElement|null=null,missed:string[]=[],answered:(()=>void)|null=null,party=false,talk=false;
const stage=new Stage($<HTMLCanvasElement>('stage'),files,ART);stage.low=store.low;
const kid:Kid={who:WHO[store.grade],back:false,turn:1,mouth:'smile',joy:false,blink:2,look:[0,0],lift:0,squash:0,lean:0,wave:0};
const COLORS=['#d9622b','#2b7fc4','#2e8f55','#8a5cc9','#cf4377','#a86a00','#147f8c','#c23c3c'];
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),back=(k:number)=>1+2.7*Math.pow(k-1,3)+1.7*Math.pow(k-1,2);
function tween(ms:number,f:(k:number)=>void,ease:(k:number)=>number=smooth){return new Promise<void>(ok=>{let a=0;const T=calm?1:ms*fast,g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
const PAPER=['#F2607A','#FFD235','#4FB4F0','#5FC96B','#B07AF0','#FF8A3C'];
const bit=(b:Partial<Bit>&Pick<Bit,'kind'|'x'|'y'>)=>{if(stage.bits.length<240)stage.bits.push({vx:0,vy:0,g:0,r:8,grow:0,rot:0,vr:0,age:0,life:1,color:'#fff',...b});};
function burst(x:number,y:number,n:number){if(calm)return;const u=EM*2.6;for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(1,3.6)*u;bit({kind:i%3?'star':'dot',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-u*1.2,g:u*6,r:rnd(.09,.2)*u,rot:a,vr:rnd(-7,7),life:rnd(.5,1.1),color:PAPER[i%6]});}bit({kind:'ring',x,y,r:u*.2,grow:u*2.6,life:.4});}
/* ---- yerleşim: ortada çocuk, iki yanda çerçeveler, altta kartlar ---- */
let W=0,H=0,EM=17,FW=120,FH=50,area={top:0,bottom:0};
/** Dik ekranda yüz ve ağız büyük durur: çerçeveler yanda değil, üstte ve alttadır. */
const rows=(v:View)=>innerWidth<innerHeight&&(v==='face'||v==='mouth');
function camera(v:View,title=false):Camera{
  const [x0,x1,y0,y1]=FRAME[v],h=area.bottom-area.top,cy=(y0+y1)/2,cx=v==='body'&&!title?(W<H?.15:.06):(x0+x1)/2;
  if(title||screen==='end'){const tall=W<H,wide=tall?W*.92:W*.42;return{cx,cy,u:Math.min(h/(y1-y0),wide/(x1-x0)),sx:tall?W/2:W*.235,sy:area.top+h/2};}
  if(rows(v)){const t=area.top+FH+EM*1.5,b=area.bottom-FH-EM*1.5;return{cx,cy,u:Math.min((b-t)/(y1-y0),(W-EM*.6)/(x1-x0)),sx:W/2,sy:(t+b)/2};}
  const free=W-2*(FW+EM*.8)-EM*(W<H?-2.3:2.4);return{cx,cy,u:Math.min(h/(y1-y0),free/(x1-x0)),sx:W/2,sy:area.top+h/2};
}
function layout(jump=true){
  W=innerWidth;H=innerHeight;const tall=W<H;let d=Math.min(devicePixelRatio||1,stage.low?1:2);d=Math.min(d,Math.sqrt((stage.low?1.15e6:3.4e6)/(W*H)));if(stage.c.width!==Math.round(W*d)||stage.c.height!==Math.round(H*d)||stage.dpr!==d)stage.size(W,H,d);
  const k=tall?clamp(Math.min(W/400,H/780),.75,2.6):clamp(Math.min(W/1080,H/620),.55,4),css=document.documentElement.style;css.setProperty('--k',String(k));EM=17*k;stage.side=tall?'tall':'wide';void stage.load([`${stage.room}-${stage.side}`,`${stage.from}-${stage.side}`]).catch(()=>{});
  // Kartlar: yatayda tek sıra, dikeyde dörderli
  const n=$('tray').childElementCount||8,per=tall?n===4?2:n<=6?3:4:n,gap=EM*(tall?.4:.6),cw=Math.min(EM*8.4,(W-EM*2.6-gap*(per-1))/per),ch=Math.min(cw*.46,EM*3.1);css.setProperty('--cw',cw+'px');css.setProperty('--ch',Math.max(ch,EM*2.5)+'px');css.setProperty('--gap',gap+'px');css.setProperty('--cf',Math.min(cw/5.5,EM*1.7)+'px');$('tray').style.maxWidth=per*cw+(per-1)*gap+EM*1.5+'px';
  FW=tall?Math.min(rows(view)&&screen!=='title'?W*.232:W*.255,EM*8.2):EM*8.4;FH=tall?EM*2.7:EM*3;css.setProperty('--fw',FW+'px');css.setProperty('--fh',FH+'px');css.setProperty('--ff',Math.min(FW/5.5,EM*1.7)+'px');
  if(screen==='title')area=tall?{top:$('logo').offsetHeight+EM*1.6,bottom:H-$('menu').offsetHeight-EM*2.4}:{top:EM*1.2,bottom:H*.94};
  else if(screen==='end')area=tall?{top:EM*4.4,bottom:H-$('end').offsetHeight-EM*1.8}:{top:EM*4.2,bottom:H*.95};
  else area={top:EM*4.4,bottom:H-EM*3.4-Math.max($('tray').offsetHeight,EM*(tall?6.6:4.2))};
  if(area.bottom<area.top+EM*4)area.bottom=area.top+EM*4;
  const keepU=screen;stage.base=(()=>{const c=camera('body',keepU==='title');return c.u;})();if(jump)stage.cam=camera(view,screen==='title');
  place();
}
/** Çerçeveler kendi yanında, gösterdikleri yerin sırasıyla dizilir; böylece çizgiler kesişmez. */
function place(){
  const c=camera(view),[,,y0,y1]=FRAME[view],Y=(y:number)=>c.sy+(y-c.cy)*c.u;
  const put=(s:Slot,x:number,y:number,wx:number,wy:number)=>{s.x=x;s.y=y;s.wire.x=wx;s.wire.y=wy;s.el.style.left=x-FW/2+'px';s.el.style.top=y-FH/2+'px';};
  if(rows(view)){
    const l=[...slots].sort((a,b)=>low(a)-low(b)),n=Math.floor(l.length/2),mean=(s:Slot)=>s.wire.spot.to.reduce((a,p)=>a+p[0],0)/s.wire.spot.to.length;
    for(const [part,up] of [[l.slice(0,n),true],[l.slice(n),false]] as const){const q=[...part].sort((a,b)=>mean(a)-mean(b)),step=Math.min(FW*1.32,(W-FW-EM*.5)/Math.max(1,q.length-1)),y=up?area.top+FH/2:area.bottom-FH/2;q.forEach((s,i)=>{const x=W/2+(i-(q.length-1)/2)*step;put(s,x,y,x,y+(up?FH/2:-FH/2));});}
    return;
  }
  for(const side of ['L','R'] as const){
    const l=slots.filter(s=>s.wire.spot.side===side).sort((a,b)=>low(a)-low(b)),n=l.length;if(!n)continue;const lo=area.top+FH/2,hi=area.bottom-FH/2,step=Math.min(n>1?(hi-lo)/(n-1):0,FH*2.1);
    let ys=l.map(s=>Y(clamp(low(s),y0,y1)));for(let k=0;k<40;k++){for(let i=1;i<n;i++){const d=Math.max(FH*1.16,step*.82)-(ys[i]-ys[i-1]);if(d>0){ys[i-1]-=d/2;ys[i]+=d/2;}}ys=ys.map(y=>clamp(y,lo,hi));}
    for(let i=1;i<n;i++)ys[i]=Math.max(ys[i],ys[i-1]+FH*1.08);const over=ys[n-1]-hi;if(over>0)ys=ys.map((y,i)=>y-over*(i+1)/n);
    const [x0,x1]=FRAME[view],half=Math.max(-x0,x1)*c.u+EM*(W<H?-.5:1.6),x=Math.min(W/2-FW/2-EM*.5,Math.max(half+FW/2,Math.min(EM*16,W*.3)));
    l.forEach((s,i)=>{const X=W/2+(side==='L'?-x:x);put(s,X,ys[i],X+(side==='L'?FW/2:-FW/2),ys[i]);});
  }
}
const low=(s:Slot)=>s.wire.spot.to.reduce((a,p)=>a+p[1],0)/s.wire.spot.to.length;
/* ---- döngü ---- */
let before=0,slow=0,frames=0,look={x:0,y:0,at:-9e9};
function frame(ms:number){
  requestAnimationFrame(frame);const wide=Math.min(.34,(ms-before)/1000||.016),dt=Math.min(.05,wide),t=ms/1000;before=ms;if(document.hidden)return;
  for(const f of [...tweens])f(wide);stage.step(dt);const u=stage.cam.u;
  kid.blink-=dt;if(kid.blink<-.13)kid.blink=rnd(2,5);const close=screen==='play'||screen==='review',dance=party&&!calm;
  kid.mouth=(close&&(view==='face'||view==='mouth')?'big':talk&&audio.talking?(['talk','smile','oh','talk'] as Mouth[])[Math.floor(t*8)%4]:party||screen==='title'?'laugh':'smile');kid.joy=party&&!close&&Math.sin(t*.9)>.2;
  const hop=dance?Math.abs(Math.sin(t*6))*.3:0;if(!tweens.size||dance)kid.lift+=(hop-kid.lift)*Math.min(1,dt*14);
  if(!calm){kid.wave=screen==='title'||party?Math.sin(t*6)*9:Math.sin(t*1.6)*1.2;kid.squash=Math.sin(t*2.1)*.004;kid.lean=party?Math.sin(t*3)*.03:0;}
  const e=stage.at(kid,[0,-3.2]),fresh=ms-look.at<3000,lx=fresh?(look.x-e.x)/(u*2):Math.sin(t*.6)*.5,ly=fresh?(look.y-e.y)/(u*2):Math.sin(t*.9)*.25,m=Math.max(1,Math.hypot(lx,ly));kid.look[0]+=(lx/m-kid.look[0])*Math.min(1,dt*9);kid.look[1]+=(ly/m-kid.look[1])*Math.min(1,dt*9);
  if(party&&!calm&&Math.random()<dt*18)bit({kind:'paper',x:rnd(0,W),y:-10,vx:rnd(-20,20),vy:rnd(60,140),g:60,r:rnd(4,8),rot:rnd(0,6),vr:rnd(-4,4),life:5,color:PAPER[Math.floor(rnd(0,6))]});
  stage.draw(kid,calm?0:t,EM);
  if(!store.low&&!test&&++frames>90){slow=Math.max(0,slow+(wide>.045?1:-1.2));if(slow>70){store.low=stage.low=true;keep();layout();}}
}
/* ---- söz: yalnız bilgi ve tekrar ---- */
const small=(s:string)=>{const m=document.createElement('small');m.lang='tr';m.textContent=s;return m;};
function show(text:string,hot='',tr=''){const l=$('say'),i=hot?text.toLowerCase().search(new RegExp(`\\b${hot.toLowerCase()}\\b`)):-1;if(i<0)l.replaceChildren(text);else{const e=document.createElement('em');e.textContent=text.slice(i,i+hot.length);l.replaceChildren(text.slice(0,i),e,text.slice(i+hot.length));}if(tr)l.append(small(tr));}
const words=()=>WORDS[store.grade];
function light(s:Slot|null){for(const x of slots){x.wire.hot=x===s?1:0;x.el.classList.toggle('hot',x===s);}}
/** Kelime, sonra cümlesi. Söz sonuna kadar okunduysa true. */
async function tell(en:string,s:Slot|null=null):Promise<boolean>{
  const w=wordOf(store.grade,en);light(s);show(w.say,w.hot,`${w.en} = ${w.tr}`);talk=false;if(!await audio.say(w.en))return false;await sleep(220);talk=store.grade===2;if(!await audio.say(w.say,store.grade===2?1.13:1))return false;light(null);return true;
}
/* ---- çerçeveler ve kartlar ---- */
function build(v:View,list:readonly string[],ask=false){
  $('slots').replaceChildren();slots=list.map((en,i)=>{
    const el=document.createElement('button'),spot=spotOf(v,en),color=COLORS[i%COLORS.length];el.className='slot'+(ask?' ask':'');el.dataset.slot=en;el.setAttribute('aria-label','Empty box');el.style.setProperty('--c',color);if(ask)el.textContent='?';const s:Slot={en,el,on:false,x:0,y:0,misses:0,wire:{spot,x:0,y:0,color,on:false,hot:0,show:0}};
    el.onclick=()=>{audio.unlock();if(s.on){if(!busy)void tell(en,s);return;}if(busy)return;if(picked)void put(picked,s);else{el.classList.remove('no');void el.offsetWidth;el.classList.add('no');}};$('slots').append(el);return s;});
  stage.wires=slots.map(s=>s.wire);
}
let drag:{el:HTMLElement;id:number;x:number;y:number;moved:boolean}|null=null;
const pick=(e:HTMLElement|null)=>{picked?.classList.remove('picked');picked=e;e?.classList.add('picked');$('board').classList.toggle('picking',!!e);};
/** Kart nereye bırakıldı: çerçeveye ya da doğrudan vücuttaki yere */
function under(x:number,y:number):Slot|null{
  let best:Slot|null=null,d=1e9;for(const s of slots)if(!s.on){const dx=Math.max(0,Math.abs(x-s.x)-FW/2),dy=Math.max(0,Math.abs(y-s.y)-FH/2),a=Math.hypot(dx,dy);if(a<EM*1.6&&a<d){d=a;best=s;}}if(best)return best;
  for(const s of slots)if(!s.on)for(const p of s.wire.spot.to){const q=stage.at(kid,p),a=Math.hypot(x-q.x,y-q.y);if(a<EM*2.2&&a<d){d=a;best=s;}}return best;
}
function deal(list:readonly string[]){
  pick(null);$('tray').hidden=false;$('review').hidden=true;$('tray').replaceChildren(...list.map((en,i)=>{
    const nest=document.createElement('div'),e=document.createElement('button');nest.className='nest';e.className='word';e.dataset.word=en;e.textContent=en;e.style.animationDelay=i*45+'ms';nest.append(e);
    e.addEventListener('pointerdown',v=>{if(v.button||busy||drag)return;audio.unlock();drag={el:e,id:v.pointerId,x:v.clientX,y:v.clientY,moved:false};try{e.setPointerCapture(v.pointerId);}catch{/* eski tarayıcı */}});
    e.addEventListener('pointermove',v=>{if(!drag||drag.el!==e||drag.id!==v.pointerId)return;const dx=v.clientX-drag.x,dy=v.clientY-drag.y;look={x:v.clientX,y:v.clientY,at:performance.now()};if(!drag.moved&&Math.hypot(dx,dy)<12)return;if(!drag.moved)pick(null);drag.moved=true;e.classList.add('held');e.style.transform=`translate(${dx}px,${dy}px) scale(1.08)`;const n=under(v.clientX,v.clientY);for(const s of slots)s.el.classList.toggle('near',s===n);});
    const end=(v:PointerEvent,ok:boolean)=>{if(!drag||drag.el!==e||drag.id!==v.pointerId)return;const d=drag;drag=null;for(const s of slots)s.el.classList.remove('near');if(d.moved){const s=ok&&!busy?under(v.clientX,v.clientY):null;if(s)void put(e,s);else home(e);}else if(ok&&!busy){audio.play('tap',.7);if(slots.filter(s=>!s.on).length===1&&slots.length===1)void put(e,slots[0]);else pick(picked===e?null:e);}};
    e.addEventListener('pointerup',v=>end(v,true));e.addEventListener('pointercancel',v=>end(v,false));e.addEventListener('click',v=>{if(v.detail===0&&!busy){audio.unlock();if(slots.length===1)void put(e,slots[0]);else pick(picked===e?null:e);}});return nest;}));
}
const home=(e:HTMLElement)=>{e.classList.remove('held','picked');e.style.transform='';};
const shift=(e:HTMLElement)=>{const b=e.style.transform.match(/translate\(([-\d.]+)px, ?([-\d.]+)px\)/);return b?[+b[1],+b[2]]:[0,0];};
async function fly(e:HTMLElement,s:Slot){const r=e.getBoundingClientRect(),[a,b]=shift(e),x=r.left+r.width/2,y=r.top+r.height/2,z=FW/(e.offsetWidth||FW);e.classList.add('held');await tween(Math.hypot(s.x-x,s.y-y)<FW?120:300,q=>{e.style.transform=`translate(${a+(s.x-x)*q}px,${b+(s.y-y)*q}px) scale(${1.08+(z-1.08)*q})`;});}
const wait=()=>new Promise<void>(ok=>{answered=ok;}),answer=()=>{const f=answered;answered=null;f?.();};
async function turn(id:number,say=false){if(!store.teams)return id===run;team=team?0:1;hud();if(say){const s=team?'Blue team, your turn!':'Red team, your turn!';show(s);talk=false;await audio.say(s);}return id===run;}
/** Kart çerçeveye kondu. Doğruysa kelime ve cümlesi okunur; yanlışsa kart sessizce yerine döner. */
async function put(e:HTMLElement,s:Slot){
  if(busy||s.on)return;const id=run,en=e.dataset.word!;busy=true;pick(null);audio.stop();light(null);audio.play('whoosh',.6);await fly(e,s);if(id!==run)return;
  if(en!==s.en){
    s.misses++;missed.push(s.en,en);audio.play('boing',.6);s.el.classList.remove('no');void s.el.offsetWidth;s.el.classList.add('no');home(e);await sleep(420);if(id!==run)return;if(s.misses>1){const right=slots.find(x=>x.en===en)??(slots.length===1?null:s);if(right&&!right.on)right.el.classList.add('hint');if(slots.length===1)document.querySelector(`.word[data-word="${s.en}"]`)?.classList.add('picked');}
    if(store.teams&&!await turn(id))return;busy=false;return;
  }
  const nest=e.parentElement!;nest.replaceChildren();nest.classList.add('used');s.on=s.wire.on=true;s.el.classList.remove('hint','no','ask');s.el.classList.add('on');s.el.textContent=en;s.el.setAttribute('aria-label',en);
  audio.play('pop');audio.play('right',.55);for(const p of s.wire.spot.to){const q=stage.at(kid,p);burst(q.x,q.y,s.wire.spot.to.length>1?8:14);}marks.push({team,gold:!s.misses});at++;hud();if(!calm&&view!=='mouth')void tween(420,q=>{kid.lift=Math.sin(q*Math.PI)*.12;},q=>q);
  const last=slots.every(x=>x.on),said=tell(en,s);
  // Kelime sonuna kadar duyulur; cümle okunurken yeni kart konabilir. Takımlarda ve bölüm sonunda cümle de beklenir.
  if(last||store.teams){await said;if(id!==run)return;}else{await Promise.race([said,sleep(1300)]);if(id!==run)return;}
  if(last){answer();return;}if(!await turn(id))return;busy=false;
}
/* ---- oyun ---- */
function hud(){
  $('prog').querySelector('i')!.style.width=at/Math.max(1,total)*100+'%';$('prog').querySelector('b')!.textContent=`${Math.min(at,total)} / ${total}`;$('teams').hidden=!store.teams;document.body.dataset.team=(screen==='play'||screen==='review')&&store.teams?(team?'blue':'red'):'';
  document.querySelectorAll('#teams .team').forEach((e,i)=>{e.querySelector('i')!.textContent=String(points(marks,i));e.classList.toggle('on',i===team);});
}
/** Yeni görünüme geçer: kamera kayar, gerekiyorsa çocuk arkasını döner, arka plan değişir. */
async function go(v:View,room:string,id:number,ms=900){
  await Promise.race([stage.load([`${room}-${stage.side}`]).catch(()=>{}),new Promise(r=>setTimeout(r,8000))]);if(id!==run)return;const a={...stage.cam},flip=(v==='back')!==kid.back;view=v;const b=camera(v);
  if(room!==stage.room){stage.from=stage.room;stage.room=room;stage.fade=0;void tween(ms,q=>{stage.fade=q;}).then(()=>{if(stage.room===room){stage.from=room;stage.fade=1;}});}
  if(flip){audio.play('whoosh',.8,.8);void tween(ms*.45,q=>{kid.turn=1-q;}).then(()=>{if(id!==run)return;kid.back=v==='back';return tween(ms*.45,q=>{kid.turn=q;});});}
  await tween(ms,q=>{const e=q;stage.cam={cx:a.cx+(b.cx-a.cx)*e,cy:a.cy+(b.cy-a.cy)*e,u:a.u*Math.pow(b.u/a.u,e),sx:a.sx+(b.sx-a.sx)*e,sy:a.sy+(b.sy-a.sy)*e};});if(id!==run)return;kid.turn=1;kid.back=v==='back';stage.cam=camera(v);
}
const reveal=()=>{slots.forEach((s,i)=>{setTimeout(()=>void tween(420,q=>{s.wire.show=q;}),i*70*fast);});return sleep(420+slots.length*70);};
async function start(){
  const id=++run;audio.unlock();audio.stop();drag=null;screen='play';busy=true;party=false;answered=null;at=0;marks=[];missed=[];team=1;stage.bits=[];pick(null);
  for(const s of ['title','end','review'])$(s).hidden=true;for(const s of ['top','bottom','board'])$(s).hidden=false;$('slots').replaceChildren();slots=[];stage.wires=[];$('tray').replaceChildren();
  let list:readonly Round[]=ROUNDS[store.grade].filter(r=>store.part==='all'||r.id===store.part);const mix=store.part==='all'||store.part===MIX.id;if(!mix&&!list.length)list=ROUNDS[store.grade];const cut=test&&query.has('rounds')?+query.get('rounds')!:0,plan=list.map(r=>({...r,words:cut?r.words.slice(0,cut):r.words})),n=mix?Math.min(cut||99,MIXED[store.grade]):0;
  total=plan.reduce((s,r)=>s+r.words.length,0)+n;hud();layout(false);
  for(let i=0;i<plan.length;i++){const nx=plan[i+1];void stage.load([`${nx?.room??MIX.room}-${stage.side}`]).catch(()=>{});await chapter(plan[i],id,!nx&&!mix);if(id!==run)return;}
  if(mix)await mixed(mixOf(store.grade,missed,n),id);if(id===run)void finish(id);
}
async function chapter(r:Round,id:number,last:boolean){
  screen='play';round=r.id;busy=true;light(null);$('slots').replaceChildren();slots=[];stage.wires=[];$('review').hidden=true;$('tray').hidden=false;show(r.title,'',ROUND_TR[r.id]);
  deal(shuffle(r.words));view=r.view;layout(false);await go(r.view,r.room,id);if(id!==run)return;build(r.view,r.words);place();await reveal();if(id!==run)return;show('Put the words in place.','','Kelimeleri yerine koy.');if(!await turn(id,!at))return;
  if(store.teams&&!at)show('Put the words in place.','','Kelimeleri yerine koy.');busy=false;await wait();if(id!==run)return;
  // Tekrar: dokunulan kelime yeniden okunur; "Listen again" hepsini sırayla okur, aralarda sınıf tekrar eder
  screen='review';$('tray').hidden=true;$('review').hidden=false;$('next').textContent=last?'Finish':'Next';show('Listen again!','','Kelimelere dokun, yeniden dinle.');busy=false;audio.play('win',.5);await new Promise<void>(ok=>{$('next').onclick=()=>{audio.play('tap');ok();};});if(id!==run)return;chorus++;audio.stop();
}
let chorus=0;
$('all').onclick=async()=>{const me=++chorus,id=run;audio.unlock();audio.stop();for(const s of [...slots].sort((a,b)=>low(a)-low(b))){if(!await tell(s.en,s)||id!==run||me!==chorus)return;light(s);await sleep(1100);if(id!==run||me!==chorus)return;}light(null);};
/** Son bölüm: bir yer gösterilir, dört kelimeden doğrusu konur */
async function mixed(l:readonly Ask[],id:number){
  screen='play';round=MIX.id;$('review').hidden=true;
  for(const q of l){busy=true;light(null);$('slots').replaceChildren();slots=[];stage.wires=[];deal(q.shown);view=q.view;layout(false);show('Which word?','','Hangi kelime?');await go(q.view,MIX.room,id,650);if(id!==run)return;build(q.view,[q.en],true);place();await reveal();if(id!==run)return;if(!await turn(id,!at))return;if(store.teams&&!at)show('Which word?','','Hangi kelime?');busy=false;await wait();if(id!==run)return;await sleep(250);if(id!==run)return;}
}
async function finish(id:number){
  screen='end';busy=true;light(null);$('slots').replaceChildren();slots=[];stage.wires=[];for(const s of ['board','bottom'])$(s).hidden=true;$('top').hidden=true;document.body.dataset.team='';const a=points(marks,0),b=points(marks,1),win=!store.teams?'Well done!':a===b?"It's a draw!":a>b?'Red team wins!':'Blue team wins!';
  $('etitle').textContent=win;$('etitle').className=store.teams&&a!==b?(a>b?'red':'blue'):'';$('result').replaceChildren(...store.teams?(['red','blue'] as const).map((n,i)=>{const e=document.createElement('div');e.className='team '+n;const t=document.createElement('b'),p=document.createElement('i');t.textContent=i?'Blue':'Red';p.textContent=String(i?b:a);e.append(t,p);return e;}):[`${marks.filter(m=>m.gold).length} / ${total} ★`]);
  const used=new Set(store.part==='all'||store.part===MIX.id?words().map(w=>w.en):ROUNDS[store.grade].find(r=>r.id===store.part)?.words??[]);
  $('words').replaceChildren(...words().filter(w=>used.has(w.en)).map(w=>{const e=document.createElement('button');e.dataset.word=w.en;if(missed.includes(w.en))e.className='again';e.append(w.en,small(w.tr));e.onclick=()=>{audio.unlock();document.querySelectorAll('#words .on').forEach(x=>x.classList.remove('on'));e.classList.add('on');void tell(w.en).then(()=>e.classList.remove('on'));};return e;}));
  $('end').hidden=false;layout(false);await go('body',MIX.room,id,700);if(id!==run)return;layout();party=true;audio.play('win');await sleep(400);talk=false;show(win);await audio.say(win);if(id===run)$('more').focus({preventScroll:true});
}
/* ---- giriş ---- */
const ROUND_TR:Record<string,string>={all:'Hepsi',face:'Yüz',mouth:'Ağız',body:'Vücut',back:'Arka',mix:'Karışık'};
function title(){
  run++;chorus++;answered=null;drag=null;audio.stop();screen='title';busy=true;party=false;light(null);slots=[];stage.wires=[];stage.bits=[];view='body';round='';Object.assign(kid,{who:WHO[store.grade],back:false,turn:1,lift:0});stage.room=stage.from='beach';stage.fade=1;$('slots').replaceChildren();$('tray').replaceChildren();for(const s of ['board','top','bottom','end','review'])$(s).hidden=true;$('title').hidden=false;document.body.dataset.team='';menu();layout();
}
function radio<T extends string>(host:string,list:readonly [T,string,string][],get:()=>T,set:(v:T)=>void){$(host).replaceChildren(...list.map(([v,en,t])=>{const b=document.createElement('button');b.setAttribute('role','radio');b.dataset.v=v;b.setAttribute('aria-checked',String(get()===v));b.append(en,small(t));b.onclick=()=>{set(v);audio.unlock();audio.play('tap');keep();menu();layout();};return b;}));}
function menu(){
  const rs=ROUNDS[store.grade];if(store.part!=='all'&&store.part!==MIX.id&&!rs.some(r=>r.id===store.part))store.part='all';
  radio<'2'|'3'>('grades',[['2','Grade 2',`Elif, ${WORDS[2].length} kelime`],['3','Grade 3',`Can, ${WORDS[3].length} kelime`]],()=>String(store.grade) as '2'|'3',v=>{store.grade=Number(v) as Grade;kid.who=WHO[store.grade];void stage.load([kid.who]).catch(()=>{});});
  radio('parts',[['all','All',ROUND_TR.all],...rs.map(r=>[r.id,r.title,ROUND_TR[r.id]] as [string,string,string]),[MIX.id,MIX.title,ROUND_TR.mix]],()=>store.part,v=>store.part=v);
  radio<'1'|'2'>('players',[['1','1 player','Tek kişi'],['2','2 teams','İki takım']],()=>store.teams?'2':'1',v=>store.teams=v==='2');$('sound').dataset.level=String(store.sound);
}
$('play').onclick=$('more').onclick=()=>void start();$('home').onclick=$('exit').onclick=title;
$('sound').onclick=()=>{store.sound=((store.sound+2)%3) as 0|1|2;audio.unlock();audio.set(store.sound);keep();$('sound').dataset.level=String(store.sound);};
($('site') as HTMLAnchorElement).href=homeUrl(location.search||`?grade=${store.grade}&unit=3`);
$('stage').addEventListener('pointerdown',v=>{look={x:v.clientX,y:v.clientY,at:performance.now()};audio.unlock();if(screen==='title'){audio.play('giggle',.8);void tween(420,q=>{kid.lift=Math.sin(q*Math.PI)*.35;},q=>q);return;}
  if((screen==='play'||screen==='review')&&!busy){if(picked){const s=under(v.clientX,v.clientY);if(s){void put(picked,s);return;}}
    // Yerine konmuş kelimenin vücuttaki yerine dokununca yeniden okunur
    let best:Slot|null=null,d=EM*2;for(const s of slots)if(s.on)for(const p of s.wire.spot.to){const q=stage.at(kid,p),a=Math.hypot(v.clientX-q.x,v.clientY-q.y);if(a<d){d=a;best=s;}}if(best)void tell(best.en,best);}});
addEventListener('resize',()=>layout());addEventListener('contextmenu',e=>e.preventDefault());audio.set(store.sound);
/* ---- açılış ---- */
void(async()=>{
  $<HTMLImageElement>('logo').src=files.logo;requestAnimationFrame(frame);layout();
  const all=async()=>{await stage.load([kid.who,'all','parts',`beach-${stage.side}`],k=>{$('bar').style.width=k*100+'%';});await Promise.all(['400 20px Titan','700 20px Andika'].map(f=>document.fonts?.load?.(f).catch(()=>{})));};
  try{await all();}catch{$('loadnote').textContent='Resimler inmedi. Yeniden deneniyor…';await new Promise(r=>setTimeout(r,1500));try{await all();}catch{$('loadnote').textContent='Bağlantı yok. Sayfayı yenileyin.';return;}}
  await $<HTMLImageElement>('logo').decode?.().catch(()=>{});$('loading').hidden=true;title();audio.warm();void stage.load([WHO[store.grade===2?3:2]]).catch(()=>{});
})();
if(test)Object.assign(window,{body:{get state(){return{screen,busy,at,total,grade:store.grade,round,view,who:kid.who,back:kid.back,team,marks,gold:marks.filter(m=>m.gold).length,missed,slots:slots.map(s=>({en:s.en,on:s.on,x:s.x,y:s.y,to:s.wire.spot.to.map(p=>stage.at(kid,p))})),frame:[FW,FH],say:$('say').textContent};},lines:LINES.length}});
