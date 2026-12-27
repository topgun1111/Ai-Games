import {FACTS,DIMS,LEVELS,WHO,aKey,answer,program,qKey,question,roundCount,shuffle,word,type Level,type Round,type Who} from './rules';
import {homeUrl,storeKey} from '../../engine/world';
import {loadHidden} from '../../engine/world-bank';
import {ChampionsAudio} from './audio';
import meta from './img/meta.json';
const files=Object.fromEntries(Object.entries(import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=new ChampionsAudio(),query=new URLSearchParams(location.search),test=query.has('test'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,FAST=test?.2:1;
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms*FAST));
const KEY=storeKey('champions'),store={level:1 as Level,teams:false,listen:false,sound:2 as 0|1|2,quality:'auto' as 'auto'|'high'|'low',found:'high' as 'high'|'low'};
try{const old=localStorage.getItem(KEY);if(old)Object.assign(store,JSON.parse(old));else if(((navigator as unknown as {deviceMemory?:number}).deviceMemory??8)<4)store.found='low';if(!LEVELS[store.level-1])store.level=1;}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));}catch{/* gizli pencere */}},TEAM=['Red team','Blue team'],COLOUR=['red','blue'];
let low=false,hidden=new Set<string>();
const got=(n:string)=>pic.get(n+(low?'-low':''))??pic.get(n)??pic.get(n+'-low');
const pic=new Map<string,HTMLImageElement>(),FOOT=.945,FRAME=meta.frame as Record<Who,number>,TOP=meta.top as unknown as Record<Who,[number,number]>;
async function load(names:string[],step:()=>void=()=>{}){await Promise.all(names.map(async n=>{if(!pic.has(n)){const i=new Image();i.src=files[n];try{await i.decode();}catch{await new Promise<void>((ok,no)=>{if(i.complete&&i.naturalWidth)ok();else{i.onload=()=>ok();i.onerror=()=>no(Error('image '+n));}});}pic.set(n,i);}step();}));}
/* ---- durum ---- */
type Pose='idle'|'joy'|'sad'|'run';
/** x, y ayak noktası (ekran pikseli), u: bir model biriminin pikseli */
interface Actor{who:Who;x:number;y:number;u:number;pose:Pose;flip:boolean;rate:number;hop:number;tag:string;medal:number;a:number}
let screen:'title'|'play'|'end'='title',run=0,busy=true,list:Round[]=[],at=0,/** Her soruda tahminler: tek kişi [0], iki takım [kırmızı, mavi] */marks:boolean[][]=[],turnOf:0|1=0,picks:(Who|undefined)[]=[],missed:Round[]=[],total=8,actors:Actor[]=[],ring:Who|undefined;
/** Araçlar: tahterevalli açısı, ölçü çizgileri, halat */
let gear:{kind:'none'|'race'|'heavy'|'tall'|'strong';show:number;tilt:number;lines:number;shift:number}={kind:'none',show:0,tilt:0,lines:0,shift:0};
let bits:{x:number;y:number;vx:number;vy:number;r:number;age:number;life:number;c:string}[]=[],shake=0;
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k*k*(3-2*k),back=(k:number)=>1+2.4*Math.pow(k-1,3)+1.4*Math.pow(k-1,2);
function tween(ms:number,f:(k:number)=>void,ease=smooth){const id=run;return new Promise<void>(ok=>{let a=0;const T=calm?1:ms*FAST,g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);if(id===run)f(ease(k));if(k>=1||id!==run){tweens.delete(g);ok();}};tweens.add(g);});}
/* ---- yerleşim ---- */
const c=$<HTMLCanvasElement>('stage'),g=c.getContext('2d',{alpha:false})!;
let W=1,H=1,D=1,tall=false,S=1,ox=0,oy=0,PW=1920,PH=1080;
const M=()=>(meta as unknown as Record<string,Record<string,[number,number]>>)[tall?'tall':'wide'];
const lineY=(n:string)=>M()[n][0]*PH*S+oy;
function layout(){
  W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,Math.sqrt((low?9e5:2.6e6)/(W*H)),low?1.25:2);tall=W/H<1.15;[PW,PH]=tall?[1080,2160]:[1920,1080];c.width=Math.round(W*D);c.height=Math.round(H*D);S=Math.max(W/PW,H/PH);ox=(W-PW*S)/2;
  oy=Math.max(H-PH*S,Math.min(0,H*(tall?.72:.79)-M().main[0]*PH*S));$('note').style.top=H*(tall?.36:.4)+'px';if(ready)void load([scene()]).catch(()=>{});
}
let ready=false;
const scene=()=>(tall?'tall':'wide')+(low?'-low':''),need=()=>[...WHO.map(w=>w+(low?'-low':'')),'base','plank','pole','finish','medal','mud',scene()];
/** Tanıtım boyu: küçük hayvanlar görülebilsin diye farklar yumuşatılır; zürafanın başı sorunun altında kalır. */
const unit=(who:Who,n=2)=>Math.min((tall?Math.min(W*(n>2?.135:.2),H*.12):Math.min(H*.178,W*(n>2?.095:.13)))*Math.pow(2.9/FRAME[who],.42),(lineY('main')-H*(tall?.29:H>480?.23:.17))/(FRAME[who]*(TOP[who][0]-(1-FOOT))));
const slot=(i:number,n:number)=>tall?W*(n>2?[.18,.5,.82][i]:[.27,.73][i]):W/2+(i-(n-1)/2)*Math.min(W*.3,H*.62);
const top=(a:Actor)=>FRAME[a.who]*a.u*(TOP[a.who][0]-(1-FOOT));
const hit=(x:number,y:number)=>{let b=-1,d=1e9;actors.forEach((a,i)=>{const s=FRAME[a.who]*a.u;if(Math.abs(x-a.x)<Math.max(s*.45,W*.12)&&y>a.y-s*1.05&&y<a.y+s*.25){const q=Math.abs(x-a.x);if(q<d){d=q;b=i;}}});return b;};
/* ---- çizim ---- */
const CELL:Record<Pose,number>={idle:0,joy:1,sad:2,run:3};
function drawActor(a:Actor,t:number){
  const im=got(a.who);if(!im||a.a<=0)return;const s=FRAME[a.who]*a.u,z=im.naturalWidth/3,i=a.pose==='run'?3+Math.floor(t*a.rate+WHO.indexOf(a.who))%6:CELL[a.pose],jump=a.pose==='joy'?Math.abs(Math.sin(t*6+WHO.indexOf(a.who)))*s*.07:0,breathe=a.pose==='idle'?1+.012*Math.sin(t*3+WHO.indexOf(a.who)):1;
  g.save();g.globalAlpha=a.a;g.translate(a.x,a.y);if(a.hop<s*.5&&gear.kind!=='heavy'){g.fillStyle='rgba(30,20,20,.22)';g.beginPath();g.ellipse(0,0,s*TOP[a.who][1]*.46,s*.05,0,0,7);g.fill();}
  g.translate(0,-a.hop-jump);if(a.flip)g.scale(-1,1);g.scale(1,breathe);g.drawImage(im,i%3*z,Math.floor(i/3)*z,z,z,-s/2,-s*FOOT,s,s);g.restore();
}
function label(s:string,x:number,y:number,k=1){const f=Math.max(15,Math.min(W*.045,H*.04))*k;g.font=`700 ${f}px Andika,Verdana,sans-serif`;g.textAlign='center';g.textBaseline='middle';const w=g.measureText(s).width+f*.9;x=Math.max(w/2+4,Math.min(W-w/2-4,x));g.fillStyle='#1d3a6e';g.beginPath();g.roundRect?.(x-w/2,y-f*.78,w,f*1.56,f*.6);g.fill();g.fillStyle='#fff';g.fillText(s,x,y+f*.04);}
const seesaw=()=>{const w=tall?W*.86:Math.min(W*.6,H*1.05),y=lineY('main')+H*.02,p=w*.135;return{w,y,p,h:w*.17};};
function drawGear(){
  const G=gear;if(G.kind==='none')return;g.globalAlpha=G.show;
  if(G.kind==='heavy'){const q=seesaw(),b=pic.get('base')!,p=pic.get('plank')!,bw=q.w*.27,bh=bw*b.naturalHeight/b.naturalWidth;g.save();g.translate(W/2,q.y-q.h);g.rotate(G.tilt);const ph=q.w*p.naturalHeight/p.naturalWidth;g.drawImage(p,-q.w/2,-ph*.6,q.w,ph);g.restore();g.drawImage(b,W/2-bw/2,q.y-bh,bw,bh);}
  if(G.kind==='race'){const f=pic.get('finish')!,y=lineY('lane1')-H*.012,h=tall?H*.2:H*.36,w=h*f.naturalWidth/f.naturalHeight;g.fillStyle='#fff';for(let i=0;i<8;i++){const y0=lineY('lane1')-H*.02,y1=Math.max(...actors.map(a=>a.y))+H*.03,e=(y1-y0)/8,s=W*.013;g.fillStyle=i%2?'#fff':'#22283c';g.fillRect(finishX()-s,y0+i*e,s,e+1);g.fillStyle=i%2?'#22283c':'#fff';g.fillRect(finishX(),y0+i*e,s,e+1);}g.drawImage(f,finishX()-w*.1,y-h,w,h);}
  if(G.kind==='strong'){const m=pic.get('mud')!,w=tall?W*.3:H*.36,y=lineY('main');g.drawImage(m,W/2-w/2,y-w*.12,w,w*.34);}
  g.globalAlpha=1;
}
/** Halat ve ölçü çizgileri hayvanların önündedir. */
function drawFront(){
  const G=gear;g.globalAlpha=G.show;
  if(G.kind==='strong'&&actors.length===2){const [a,b]=actors,y=(q:Actor)=>q.y-Math.min(top(q)*.42,H*.13),x=(q:Actor,d:number)=>q.x+d*FRAME[q.who]*q.u*TOP[q.who][1]*.3,x0=x(a,1),x1=x(b,-1),y0=y(a),y1=y(b);for(const [w,cl] of [[H*.016,'#8a5a2c'],[H*.01,'#e8c48a']] as const){g.strokeStyle=cl;g.lineWidth=w;g.lineCap='round';g.beginPath();g.moveTo(x0,y0);g.quadraticCurveTo(W/2,(y0+y1)/2+H*.008,x1,y1);g.stroke();}const k=.5-G.shift*.5,fx=W/2+G.shift*W*.12,fy=y0+(y1-y0)*k;g.fillStyle='#e5484d';g.beginPath();g.moveTo(fx-H*.016,fy);g.lineTo(fx+H*.016,fy);g.lineTo(fx,fy+H*.05);g.fill();}
  if(G.kind==='tall'){const p=pic.get('pole')!,y=lineY('main'),h=Math.max(...actors.map(top))*1.12,w=h*p.naturalWidth/p.naturalHeight,x=poleX();g.drawImage(p,x-w/2,y-h,w,h);for(const a of actors){const k=G.lines,yy=a.y-top(a)*k;g.strokeStyle='rgba(229,72,77,.9)';g.lineWidth=Math.max(2,H*.004);g.setLineDash([H*.012,H*.008]);g.beginPath();g.moveTo(x,yy);g.lineTo(a.x,yy);g.stroke();g.setLineDash([]);}}
  g.globalAlpha=1;for(const a of actors){if(a.tag)label(a.tag,a.x,Math.min(a.y+H*.035,H-18));if(a.medal>0){const m=pic.get('medal')!,h=(tall?H*.11:H*.15)*back(Math.min(1,a.medal)),w=h*m.naturalWidth/m.naturalHeight;g.drawImage(m,a.x-w/2,a.y-a.hop-top(a)*1.13-h*.98,w,h);}}
  if(!ring&&gear.kind!=='tall')picks.forEach((w,i)=>{const a=actors.find(q=>q.who===w);if(!a)return;const both=store.teams&&picks[0]===picks[1],r=H*.02,x=a.x+(both?(i?1:-1)*r*1.3:0),y=a.y-a.hop-top(a)*1.05-H*.035-Math.abs(Math.sin(last/220))*H*.012;g.fillStyle=store.teams?['#e5484d','#2f86de'][i]:'#ffd84a';g.strokeStyle=store.teams?'#fff':'#1d3a6e';g.lineWidth=3;g.beginPath();g.moveTo(x-r,y-r);g.lineTo(x+r,y-r);g.lineTo(x,y+r*.6);g.closePath();g.stroke();g.fill();});
}
const finishX=()=>W*(tall?.86:.87),poleX=()=>actors.length>2?W*(tall?.5:.5)-(tall?W*.165:Math.min(W*.15,H*.31)):W/2;
let last=0,stepAt=0,slow=0,frames=0;
function frame(ms:number){
  requestAnimationFrame(frame);const dt=Math.min(.05,(ms-last)/1000||.016),t=ms/1000;last=ms;if(document.hidden)return;for(const f of [...tweens])f(dt);shake*=Math.pow(.02,dt);
  g.setTransform(D,0,0,D,0,0);g.imageSmoothingQuality='high';g.fillStyle='#6fc24f';g.fillRect(0,0,W,H);g.save();if(shake>.02)g.translate(0,Math.sin(t*60)*shake*8);
  const p=got(tall?'tall':'wide');if(p)g.drawImage(p,ox,oy,PW*S,PH*S);drawGear();for(const a of [...actors].sort((a,b)=>a.y-b.y))drawActor(a,t);drawFront();g.restore();
  // Oto kalite: sürekli yavaşsa küçük resimlere geçilir ve cihazda hatırlanır.
  if(!low&&!test&&ready&&store.quality==='auto'&&++frames>90){slow=Math.max(0,slow+(dt>.042?1:-1.2));if(slow>70){slow=0;store.found='low';keep();void quality();}}
  if(actors.some(a=>a.pose==='run')&&screen==='play'&&t>stepAt){stepAt=t+.15;audio.play('step',.3,.9+Math.random()*.3);}
  for(const b of bits){b.age+=dt;b.vy+=430*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;g.globalAlpha=Math.max(0,Math.min(1,(1-b.age/b.life)*2));g.fillStyle=b.c;g.save();g.translate(b.x,b.y);g.rotate(b.age*7+b.r);g.fillRect(-b.r,-b.r*.5,b.r*2,b.r);g.restore();}g.globalAlpha=1;bits=bits.filter(b=>b.age<b.life);
}
function confetti(x:number,y:number,n:number,cs=['#e5484d','#f7c933','#4fa845','#3d8bff','#fff']){if(calm)return;if(low)n=Math.ceil(n/2);const k=Math.max(1,Math.min(W,H)/520);for(let i=0;i<n;i++){const a=Math.random()*6.3,v=(70+Math.random()*300)*k;bits.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-190*k,r:(3+Math.random()*4)*k,age:0,life:.9+Math.random()*.9,c:cs[i%cs.length]});}}
/* ---- akış ---- */
function note(s='',cls=''){const n=$('note');n.hidden=true;if(!s)return;n.textContent=s;n.className=cls;void n.offsetWidth;n.hidden=false;}
/** Üstteki soru ya da cevap; karşılaştırma sözü renklidir. */
function panel(s='',w='',good=false){const n=$('ask');n.hidden=true;if(!s)return;const i=s.indexOf(w),b=document.createElement('b');b.textContent=w;n.replaceChildren(s.slice(0,i),b,s.slice(i+w.length));n.className=good?'good':'';void n.offsetWidth;n.hidden=false;}
const MEDAL='<svg viewBox="0 0 24 24"><path fill="currentColor" d="M6 2h4l2 4 2-4h4l-3.4 7A6.6 6.6 0 1 1 9.400 9z"/><path fill="rgba(255,255,255,.75)" d="m12 11.200 1.200 2.500 2.700.3-2 1.900.6 2.700-2.500-1.400-2.500 1.400.6-2.700-2-1.900 2.700-.3z"/></svg>';
const points=(t:number)=>marks.filter(m=>m[t]).length;
function track(){
  $('stars').hidden=store.teams;$('teams').hidden=!store.teams;document.body.dataset.team=store.teams&&screen==='play'&&!busy?COLOUR[turnOf]:'';
  if(store.teams){document.querySelectorAll('#teams .team').forEach((e,i)=>{e.classList.toggle('on',i===turnOf);e.querySelector('i')!.textContent=String(points(i));});$('count').textContent=`${Math.min(marks.length+1,total)}/${total}`;return;}
  $('stars').replaceChildren(...Array.from({length:total},(_,i)=>{const l=document.createElement('li');l.innerHTML=MEDAL;l.className=i<marks.length?marks[i][0]?'gold':'none':i===marks.length?'now':'';return l;}));
}
function show(s:typeof screen){screen=s;$('title').hidden=s!=='title';$('top').hidden=s!=='play';$('end').hidden=true;$('again').hidden=true;note();panel();if(s!=='play')document.body.dataset.team='';layout();}
const actor=(who:Who,x:number,y:number,u:number,pose:Pose='idle'):Actor=>({who,x,y,u,pose,flip:false,rate:12,hop:0,tag:'',medal:0,a:1});
/** Giriş ve bitiş: hayvanlar kutunun iki yanında (telefonda üstünde) durur. */
function parade(who:readonly Who[],pose:Pose){const y=tall?screen==='title'?$('menu').getBoundingClientRect().top+H*.012:H*.52:lineY('main'),at=tall?[.18,.5,.82]:[.1,.25,.75,.9];actors=who.slice(0,at.length).map((w,i)=>{const a=actor(w,W*at[i],y,unit(w,3)*.92,pose);a.flip=i>=at.length/2;return a;});}
function home(){run++;tweens.clear();audio.stop();busy=true;gear.kind='none';ring=undefined;picks=[];show('title');const l=shuffle(WHO);parade(l,'idle');}
async function begin(){const id=++run;tweens.clear();audio.unlock();audio.stop();total=+(query.get('rounds')??0)||roundCount(store.teams);list=program(store.level,total,Math.random,w=>hidden.has(w));const d=query.get('dim');if(test&&d)list=list.filter(r=>r.dim===d);total=list.length;at=0;marks=[];missed=[];bits=[];show('play');track();await round(id,true);}
/** Hayvanlar gelir, soru okunur ve yazılır; dokunulan hayvan tahmindir. */
async function round(id:number,first=false){
  busy=true;ring=undefined;picks=[];turnOf=(store.teams?at%2:0) as 0|1;gear={kind:'none',show:0,tilt:0,lines:0,shift:0};const r=list[at],n=r.order.length,y=lineY('main');track();note();panel();
  actors=r.order.map((w,i)=>{const a=actor(w,i<n/2?-W*.25:W*1.25,y,unit(w,n),'run');a.flip=i>=n/2;return a;});const from=actors.map(a=>a.x);
  if(first)void audio.say('intro');await tween(first?1500:950,k=>actors.forEach((a,i)=>{a.x=from[i]+(slot(i,n)-from[i])*k;}));if(id!==run)return;actors.forEach(a=>{a.pose='idle';});if(first)await sleep(900);if(id!==run)return;
  if(store.teams){await speak();if(id!==run)return;if(!await turn(id))return;busy=false;ask();written();}
  else{busy=false;ask();await speak();if(id===run&&!busy)written();}
}
/** Sıra kimde: yazılır ve söylenir. Bu arada çıkılırsa false. */
async function turn(id:number){track();note(TEAM[turnOf]+', your turn!',COLOUR[turnOf]);await audio.say('turn'+turnOf);if(id!==run)return false;note();return true;}
function ask(){$('say').textContent='Listen again';$('again').hidden=false;track();}
/** Soru okunduktan sonra yazılır; "Listening only"de yazılmaz. Ses kapalıysa hep yazar. */
function written(){if(!store.listen||!store.sound)panel(question(list[at]),word(list[at]));}
async function speak(){const id=run,b=$('again');if(!store.sound)written();b.classList.add('on');await audio.say(qKey(list[at]));if(id===run)b.classList.remove('on');}
async function choose(i:number){
  if(busy||screen!=='play'||!actors[i])return;busy=true;const id=run,r=list[at],a=actors[i];picks[turnOf]=a.who;audio.stop();audio.play('tap');$('again').hidden=true;$('again').classList.remove('on');note();written();
  void tween(420,k=>{a.hop=Math.sin(k*Math.PI)*a.u*.7;},k=>k);await sleep(450);if(id!==run)return;
  // İki takım da yarışmadan önce tahmin eder; her soruda başka takım başlar.
  if(store.teams&&picks.filter(Boolean).length<2){turnOf=turnOf?0:1;if(!await turn(id))return;busy=false;ask();return;}
  panel(question(r),word(r));await ({fast:race,heavy:weigh,tall:measure,strong:tug})[r.dim](id,r);if(id!==run)return;
  const mark=(store.teams?[0,1]:[0]).map(t=>picks[t]===r.answer),ok=mark.some(Boolean);marks.push(mark);if(!mark.every(Boolean))missed.push(r);ring=r.answer;track();const w=actors.find(q=>q.who===r.answer)!;for(const q of actors)q.pose=q===w?'joy':gear.kind==='strong'?'sad':'idle';void tween(450,k=>{w.medal=k;},k=>k);confetti(w.x,w.y-w.hop-top(w)*.7,ok?46:12);
  audio.play(ok?'right':'wrong');if(ok)audio.play('cheer',.8);note(!ok?'Surprise!':!store.teams?"That's right!":mark[0]&&mark[1]?'Both teams!':TEAM[mark[0]?0:1]+'!',!ok?'bad':store.teams&&mark[0]!==mark[1]?COLOUR[mark[0]?0:1]:'');await sleep(500);await audio.say(ok?'well'+(1+at%3):'oops');if(id!==run)return;note();panel(answer(r),word(r),true);await audio.say(aKey(r));if(id!==run)return;await sleep(1500);if(id!==run)return;
  at++;panel();const x=actors.map(q=>q.x);actors.forEach(q=>{q.pose='run';q.tag='';q.flip=false;q.medal=0;});ring=undefined;picks=[];void tween(500,k=>{gear.show=1-k;});await tween(700,k=>actors.forEach((q,i)=>{q.x=x[i]+W*1.2*k;q.hop*=1-k;}),k=>k*k);if(id!==run)return;if(at>=total)void finish(id);else void round(id);
}
/** Hayvanlar yeni yerlerine geçer, yarışmanın araçları belirir. */
async function set(id:number,kind:typeof gear.kind,to:(a:Actor,i:number)=>{x:number;y:number;u:number;hop?:number;flip?:boolean}){
  gear={kind,show:0,tilt:0,lines:0,shift:0};const a0=actors.map(a=>({x:a.x,y:a.y,u:a.u,hop:a.hop})),z=actors.map(to);actors.forEach((a,i)=>{if(z[i].flip!==undefined)a.flip=z[i].flip!;});
  await tween(750,k=>{gear.show=k;actors.forEach((a,i)=>{a.x=a0[i].x+(z[i].x-a0[i].x)*k;a.y=a0[i].y+(z[i].y-a0[i].y)*k;a.u=a0[i].u+(z[i].u-a0[i].u)*k;a.hop=a0[i].hop+((z[i].hop??0)-a0[i].hop)*k+Math.sin(k*Math.PI)*H*.05;});});return id===run;
}
const fact=(w:Who,r:Round,k=1)=>{const v=FACTS[w][r.dim]!,n=v*k;return `${v<1?n.toFixed(1):v<10&&k<1?n.toFixed(0):Math.round(n).toLocaleString('en-US')} ${DIMS[r.dim].unit}`;};
async function race(id:number,r:Round){
  const n=actors.length,x0=W*(tall?.13:.1);if(!await set(id,'race',(a,i)=>({x:x0,y:lineY('lane'+(n>2?i+1:i*2+1)),u:unit(a.who,3)*(tall?.72:.52),flip:false})))return;await audio.say('go');if(id!==run)return;audio.play('whistle');
  // Gerçek hızlarla orantılı ama sonuncu da görülsün: kök alınır
  const v=actors.map(a=>Math.pow(FACTS[a.who].fast!/FACTS[r.rank[0]].fast!,.55));actors.forEach((a,i)=>{a.pose='run';a.rate=7+9*v[i];});const end=finishX()+W*.045-x0;
  await tween(tall?2900:3500,k=>actors.forEach((a,i)=>{a.x=x0+end*v[i]*(.86*k+.14*k*k);}),k=>k);if(id!==run)return;audio.play('cheer');actors.forEach(a=>{a.tag=fact(a.who,r);a.pose=a.who===r.rank[0]?'joy':'idle';});await sleep(1100);
}
async function weigh(id:number,r:Round){
  const q=seesaw(),arm=q.w*.41,low=.19,u=(a:Actor)=>Math.min(unit(a.who,3)*(tall?1.05:.76),q.w*.4/(FRAME[a.who]*TOP[a.who][1]),(q.y-q.h-q.w*.09-H*(tall?.24:.22))/(FRAME[a.who]*(TOP[a.who][0]-(1-FOOT))));if(!await set(id,'heavy',(a,i)=>({x:W/2+(i?arm:-arm),y:q.y-q.h-q.w*.022,u:u(a),hop:0,flip:i===1})))return;audio.play('roll');
  const put=(z:number)=>{gear.tilt=z;actors.forEach((a,i)=>{const d=i?1:-1;a.x=W/2+d*arm*Math.cos(z)+Math.sin(z)*q.w*.022;a.y=q.y-q.h+d*arm*Math.sin(z)-q.w*.022;});};
  await tween(1100,k=>put(Math.sin(k*Math.PI*4)*.05*(1-k)),k=>k);if(id!==run)return;const h=actors.findIndex(a=>a.who===r.rank[0]),sg=h?1:-1,light=actors[1-h];audio.play('boing');shake=1;actors.forEach(a=>{a.tag=fact(a.who,r,0);});void tween(1100,k=>actors.forEach(a=>{a.tag=fact(a.who,r,k);}));
  await tween(1000,k=>{const z=Math.min(1,k*3);put(sg*low*z*z);light.hop=Math.max(0,Math.sin(Math.min(1,Math.max(0,(k-.2)/.8))*Math.PI))*H*.13;},k=>k);if(id!==run)return;audio.play('boing',.5,1.3);await sleep(650);
}
/** Ölçü duvarı: burada boylar gerçekle orantılıdır. */
const TALL:Record<Who,number>={giraffe:4.2,elephant:2.75,kangaroo:1.6,lion:1.25,penguin:.85,rabbit:.55,turtle:.42,frog:.26};
async function measure(id:number,r:Round){
  const n=actors.length,k0=Math.min((tall?H*.4:H*.5)/TALL[r.rank[0]],W*(tall?.12:.09)*(n>2?.8:1.15)),y=lineY('main');if(!await set(id,'tall',(a,i)=>({x:slot(i,n),y,u:k0*TALL[a.who]/(FRAME[a.who]*(TOP[a.who][0]-(1-FOOT)))})))return;audio.play('roll');
  await tween(1500,k=>{gear.lines=k;actors.forEach(a=>{a.tag=fact(a.who,r,k);});});if(id!==run)return;audio.play('tap');await sleep(900);
}
async function tug(id:number,r:Round){
  const far=tall?W*.3:Math.min(W*.24,H*.42),y=lineY('main');if(!await set(id,'strong',(a,i)=>({x:W/2+(i?far:-far),y,u:unit(a.who,3)*(tall?1:.8),flip:i===1})))return;await audio.say('go');if(id!==run)return;audio.play('whistle');actors.forEach(a=>{a.pose='run';a.rate=9;});const x=actors.map(a=>a.x),w=actors.findIndex(a=>a.who===r.rank[0]),sg=w?1:-1,l=actors[1-w];
  await tween(1900,k=>{const z=Math.sin(k*Math.PI*5)*.1*(1-k*.4);gear.shift=z;actors.forEach((a,i)=>{a.x=x[i]+z*far;});},k=>k);if(id!==run)return;const s0=gear.shift;await tween(700,k=>{gear.shift=s0+(sg-s0)*k;actors.forEach((a,i)=>{a.x=x[i]+(s0+(sg*.92-s0)*k)*far*(i===w?.3:1);});},k=>k*k);if(id!==run)return;
  audio.play('splash');shake=1;l.pose='sad';actors[w].pose='joy';confetti(l.x,l.y,26,['#7a5230','#8f6540','#5e3d22']);await sleep(950);
}
async function finish(id:number){
  busy=true;show('end');gear.kind='none';const l=shuffle(WHO);parade(l,'joy');audio.play('win');confetti(W*.25,H*.3,40);confetti(W*.75,H*.3,40);await sleep(1500);await audio.say('end');if(id!==run)return;const n=points(0),title=$('etitle');title.className='';
  if(store.teams){const p=[n,points(1)],w=p[0]===p[1]?-1:p[0]>p[1]?0:1;title.textContent=w<0?"It's a draw!":TEAM[w]+' wins!';title.className=COLOUR[w]??'';await audio.say(w<0?'draw':'win'+w);if(id!==run)return;$('row').innerHTML=p.map((n,i)=>`<div class="team on ${COLOUR[i]}"><b>${['Red','Blue'][i]}</b><i>${n}</i></div>`).join('');}
  else{title.textContent=n===total?'Gold for you!':`${n} of ${total} right!`;$('row').innerHTML=marks.map(m=>MEDAL.replace('<svg',`<svg class="${m[0]?'gold':'none'}"`)).join('');}
  const q=missed.slice(0,4);$('etip').textContent=q.length?'Tap and listen again:':'You know your animals!';
  $('lines').replaceChildren(...q.map(r=>{const b=document.createElement('button');b.textContent=answer(r);b.onclick=async()=>{document.querySelectorAll('#lines .on').forEach(e=>e.classList.remove('on'));b.classList.add('on');await audio.say(aKey(r));b.classList.remove('on');};return b;}));$('end').hidden=false;
}
/* ---- giriş ---- */
c.addEventListener('pointerdown',e=>{audio.unlock();if(busy||screen!=='play')return;const i=hit(e.clientX,e.clientY);if(i>=0)void choose(i);});c.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')c.style.cursor=!busy&&hit(e.clientX,e.clientY)>=0?'pointer':'';});
addEventListener('keydown',e=>{if((e.target as HTMLElement).tagName==='BUTTON'&&(e.key==='Enter'||e.key===' '))return;if(/^[1-3]$/.test(e.key))void choose(+e.key-1);else if(e.key===' '&&!busy&&screen==='play'){e.preventDefault();void speak();}else if(e.key==='Enter'&&screen==='title')void begin();});
$('play').onclick=$('more').onclick=()=>{(document.activeElement as HTMLElement|null)?.blur();void begin();};$('home').onclick=$('exit').onclick=home;$('again').onclick=()=>{$('again').blur();audio.unlock();void speak();};
$('sound').onclick=()=>{store.sound=store.sound===2?1:store.sound===1?0:2;keep();$('sound').dataset.level=String(store.sound);audio.unlock();audio.set(store.sound);audio.play("tap");if(!busy)written();};
/* ---- menü ---- */
const radios=(at:string,list:[string,string,boolean,string?][],set:(i:number)=>void)=>$(at).replaceChildren(...list.map(([id,text,on,small],i)=>{const b=document.createElement('button');b.id=id;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(on));b.textContent=text;if(small){const e=document.createElement('small');e.textContent=small;b.append(e);}b.onclick=()=>{set(i);keep();audio.unlock();audio.play('tap');menu();$(id).focus({preventScroll:true});};return b;}));
function menu(){
  radios('levels',LEVELS.map(l=>['level-'+l.level,l.name,l.level===store.level,l.note]),i=>{store.level=LEVELS[i].level;});
  radios('players',[['one','1 player',!store.teams],['two','2 teams',store.teams]],i=>{store.teams=i===1;});$('mode').setAttribute('aria-pressed',String(store.listen));$('quality').textContent=`Graphics: ${store.quality}`;
}
async function quality(){const want=store.quality==='low'||store.quality==='auto'&&store.found==='low';if(want===low)return;const was=low;low=want;try{await load(need());}catch{low=was;}layout();}
$('mode').onclick=()=>{store.listen=!store.listen;keep();menu();audio.unlock();audio.play('tap');};
$('quality').onclick=()=>{store.quality=store.quality==='auto'?'high':store.quality==='high'?'low':'auto';if(store.quality==='auto')store.found='high';slow=frames=0;keep();audio.unlock();audio.play('tap');void quality();menu();};
$<HTMLAnchorElement>('site').href=homeUrl(location.search);
/** Ekran dönünce bekleyen hayvanlar yerlerine oturur. */
addEventListener('resize',()=>{layout();if(screen!=='play')parade(shuffle(WHO),actors[0]?.pose??'idle');else if(!busy)actors.forEach((a,i)=>{a.x=slot(i,actors.length);a.y=lineY('main');a.u=unit(a.who,actors.length);});});document.addEventListener('contextmenu',e=>e.preventDefault());
async function boot(){
  $('sound').dataset.level=String(store.sound);audio.set(store.sound);layout();menu();low=store.quality==='low'||store.quality==='auto'&&store.found==='low';layout();const all=need();let n=0;
  try{const [h]=await Promise.all([loadHidden(),load(all,()=>{$('bar').style.width=4+96*++n/all.length+'%';}),document.fonts?.load('700 20px Andika').catch(()=>{})]);hidden=h;if(LEVELS.some(l=>program(l.level,8,Math.random,w=>hidden.has(w)).length<4)){$('loadnote').textContent='The words for this game are not ready yet.';return;}}catch(e){console.warn(e);$('loadnote').textContent='The game could not load. Please try again.';return;}
  ready=true;home();requestAnimationFrame(frame);const l=$('loading');l.style.opacity='0';setTimeout(()=>{l.hidden=true;},test?0:500);
}
if(test)(window as unknown as {champions:unknown}).champions={get state(){return{screen,busy,at,marks,picks,turn:turnOf,low,text:list[at]&&question(list[at]),round:list[at],kind:gear.kind,actors:actors.map(a=>({who:a.who,x:a.x,y:a.y,s:FRAME[a.who]*a.u,top:top(a)}))};}};
void boot();
