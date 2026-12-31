import {ASK,WEATHER,fateOf,its,plan,puton,ready,skyOf,wearing,type Cloth,type Fate,type Round,type Sky,type Who} from './rules';
import {CELLS,SCENE,Stage,newKid,type Art,type Bit,type Kid} from './stage';
import {SwitchAudio} from './audio';
import {homeUrl} from '../../engine/world';
import art from '../crazy-weather/img/art.json';
type Mouth=Kid['mouth'];
const theirs=import.meta.glob('../crazy-weather/img/{can,elif,all,autumn-wide,autumn-tall,snow-wide,snow-tall}.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>,own=import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const files=Object.fromEntries(Object.entries({...theirs,...own}).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const query=new URLSearchParams(location.search),test=query.has('test'),fast=test?.1:1,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,audio=new SwitchAudio(),ART=art as unknown as Art,CLOSET=ready(ART.sheets);
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms*fast)),rnd=(a:number,b:number)=>a+Math.random()*(b-a),clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v)),pick=<T>(l:readonly T[])=>l[Math.floor(Math.random()*l.length)];
/* ---- ayarlar: yalnız bu cihazda; öğrenci bilgisi yok ---- */
const store={sound:2 as 0|1|2,low:false};
try{Object.assign(store,JSON.parse(localStorage.getItem('weather-switch')||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem('weather-switch',JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'play'|'end';
let screen:Screen='title',run=0,busy=true,rounds:Round[]=[],at=0,misses=0,stars=0,answered:(()=>void)|null=null,repeat:()=>void=()=>{},mood:Mouth='smile',party=false,lost=0;
const stage=new Stage($<HTMLCanvasElement>('stage'),files,ART);stage.low=store.low;stage.calm=calm;let kid:Kid=newKid('can',0);
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k*k*(3-2*k),back=(k:number)=>1+2.7*Math.pow(k-1,3)+1.7*Math.pow(k-1,2);
function tween(ms:number,f:(k:number)=>void,ease:(k:number)=>number=smooth){return new Promise<void>(ok=>{let a=0;const T=calm?1:ms*fast,g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
const PAPER=['#F2607A','#FFD235','#4FB4F0','#5FC96B','#B07AF0','#FF8A3C'];
const bit=(b:Partial<Bit>&Pick<Bit,'kind'|'x'|'y'>)=>{if(stage.bits.length<260)stage.bits.push({vx:0,vy:0,g:0,r:8,grow:0,rot:0,vr:0,age:0,life:1,color:'#fff',...b});};
function burst(x:number,y:number,n:number,k=1){if(calm)return;const u=stage.foot.u;for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(1,3.4)*u*k;bit({kind:i%3?'star':'dot',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-u*1.4*k,g:u*6,r:rnd(.06,.16)*u*k,rot:a,vr:rnd(-7,7),life:rnd(.5,1.1),color:PAPER[i%6]});}bit({kind:'ring',x,y,r:u*.2,grow:u*2.6,life:.4});}
function cloudOf(n=14){if(calm)return;const u=stage.foot.u,m=stage.toScreen(kid,0,-1.7);for(let i=0;i<n;i++)bit({kind:'puff',x:m.x+rnd(-1,1)*u,y:m.y+rnd(-1.4,1.4)*u,vx:rnd(-2,2)*u,vy:rnd(-1,1)*u,r:.32*u,grow:u,life:.6});}
function shards(){if(calm)return;const u=stage.foot.u;for(let i=0;i<34;i++){const p=stage.toScreen(kid,rnd(-1.5,1.5),rnd(-5,-.2)),s=p.x-stage.foot.x-kid.x*u;bit({kind:'shard',x:p.x,y:p.y,vx:s*rnd(1,2.6)+rnd(-.5,.5)*u,vy:rnd(-4,-.5)*u,g:u*13,r:rnd(.1,.3)*u,rot:rnd(0,6),vr:rnd(-9,9),life:rnd(.7,1.2),color:i%3?'#bfe4ff':'#eaf7ff'});}}
/* ---- hava ---- */
const AIR:Record<Sky,SwitchAudio['air']>={sunny:{birds:1},hot:{birds:.35},warm:{birds:1},raining:{rain:.8},stormy:{rain:1,wind:.7},snowing:{wind:.3},cold:{wind:.65},windy:{wind:1},cloudy:{wind:.12},foggy:{wind:.2}};
const now=()=>stage.next??stage.sky;let going=0,thunderAt=0;
function scenes(s:Sky){const n=`${SCENE[s]}-${stage.room}`;return stage.has(n)?Promise.resolve():stage.load([n]).catch(()=>{});}
/** Hava, basılan yerden bütün ekrana yayılır. */
async function go(s:Sky,x=stage.foot.x,y=stage.foot.y-stage.foot.u*3){
  const me=++going;if(stage.next){stage.sky=stage.next;stage.next=null;}await scenes(s);if(me!==going||stage.sky===s)return;stage.from={x,y};stage.turn=0;stage.next=s;audio.air=AIR[s];audio.mix();thunderAt=s==='stormy'?.75:0;
  await tween(850,k=>{if(me===going)stage.turn=k;},k=>k*k*(1.6-.6*k));if(me!==going)return;stage.sky=s;stage.next=null;
}
/* ---- kıyafet ---- */
const SUMMER=['swimsuit','shorts','sandals','sunglasses'],spotY=(c:Cloth)=>({hat:-4.1,scarf:-2.1,gloves:-1.1,sunglasses:-3.2,sandals:-.3,boots:-.4,shorts:-1,jeans:-.9,skirt:-1.1} as Record<string,number>)[c.en]??-1.6;
function dress(c:Cloth|null,quiet=false){
  kid.on.clear();kid.trial='';kid.fresh='';kid.pop=1;if(!c)return;if(SUMMER.includes(c.en))kid.trial=c.en;else if(!c.base)kid.on.add(c.en);kid.fresh=c.en;kid.pop=0;const k=kid;void tween(520,q=>{k.pop=q;},q=>q);
  if(!c.base)cloudOf();if(!quiet){audio.play('pop',.9);const p=stage.toScreen(kid,0,spotY(c));burst(p.x,p.y,14,.8);}void tween(300,q=>{k.squash=-.05*Math.sin(q*Math.PI);});
}
/* ---- yerleşim ---- */
let W=0,H=0;
function layout(){
  W=innerWidth;H=innerHeight;const tall=W<H;let d=Math.min(devicePixelRatio||1,stage.low?1:2);d=Math.min(d,Math.sqrt((stage.low?1.15e6:3.4e6)/(W*H)));if(stage.c.width!==Math.round(W*d)||stage.c.height!==Math.round(H*d)||stage.dpr!==d)stage.size(W,H,d);
  const k=tall?clamp(W/400,.8,2.6):clamp(Math.min(W/1080,H/620),.55,4);document.documentElement.style.setProperty('--k',String(k));const em=17*k;stage.room=tall?'tall':'wide';void scenes(now());
  const title=screen==='title',end=screen==='end',hud=em*4.6;let foot:number,u:number,x=W/2;
  if(tall){const low=title?$('menu').offsetHeight+em*1.6:end?$('side').offsetHeight+em*1.6:em*15.4,top=title?$('logo').offsetHeight+em*1.2:end?em:em*5.6;foot=H-low-em*.8;u=Math.min((foot-top)/5.35,W/5.6);}
  else{foot=H*(title||end?.93:.9);u=Math.min((foot-(title||end?em*1.2:hud))/5.3,W*.105);if(title||end)x=Math.max(u*2.6,(W-(end?$('side').offsetWidth+em*2.4:W*.5))/2);}
  stage.place(W,H,{x,y:foot,u});
  // Kartlar
  const box=$('cards').style;box.left='0';box.top='0';box.right='0';box.bottom='0';const l=[...$('cards').children] as HTMLElement[];if(!l.length)return;
  if(tall){const gap=em*.75,w=(W-gap*3)/2,h=em*6.2,y=H-em*3-h*2-gap;$('cards').style.setProperty('--pic',em*4.5+'px');$('cards').style.setProperty('--word','1.35em');l.forEach((e,i)=>Object.assign(e.style,{left:gap+i%2*(w+gap)+'px',top:y+Math.floor(i/2)*(h+gap)+'px',width:w+'px',height:h+'px'}));}
  else{const side=W/2-u*2.45,top=hud+em*.3,free=H-top-em*3.2,gap=em*1.1,s=Math.min(side-em*1.6,(free-gap)/2),mx=(side-s)/2;$('cards').style.setProperty('--pic',s*.68+'px');$('cards').style.setProperty('--word',s*.17+'px');const y=top+(free-gap-s*2)/2;l.forEach((e,i)=>Object.assign(e.style,{left:(i%2?W-mx-s:mx)+'px',top:y+Math.floor(i/2)*(s+gap)+'px',width:s+'px',height:s+'px'}));}
}
/* ---- döngü ---- */
let before=0,slow=0,frames=0,look={x:0,y:0,at:-9e9};
function frame(ms:number){
  requestAnimationFrame(frame);const wide=Math.min(.34,(ms-before)/1000||.016),dt=Math.min(.05,wide),t=ms/1000;before=ms;if(document.hidden)return;
  for(const f of [...tweens])f(wide);stage.step(dt);const k=kid,f=stage.fx;
  if(now()==='stormy'&&!calm&&(thunderAt-=dt)<0){thunderAt=rnd(5.5,9);stage.bolt=1;stage.boltAt=pick([rnd(.14,.3),rnd(.7,.86)]);stage.flash=.8;const id=run;setTimeout(()=>{if(id===run&&now()==='stormy')audio.play('thunder',.75,rnd(.9,1.1));},260);}
  const talk=audio.talking&&!f.sweat&&!k.ice;k.mouth=k.ice?'cold':talk&&mood==='smile'?(['talk','smile','oh','talk'] as const)[Math.floor(t*8)%4]:mood;
  k.blink-=dt;if(k.blink<-.13)k.blink=rnd(1.6,4.6);k.shake=Math.max(0,k.shake-dt*1.8);if(!k.ice)k.cheer=party?.85:Math.max(0,k.cheer-dt*.55);
  const arm=k.ice?52:k.cheer>.1?20+Math.min(1,k.cheer*1.6)*112:f.blow>.3?74+Math.sin(t*13)*12:f.sweat>.4?6:k.cold>.3?9:f.wet>.4?30:16+Math.sin(t*1.7)*2;k.arm+=(arm-k.arm)*Math.min(1,dt*10);
  const hop=k.cheer>.45&&!calm&&!k.ice?Math.abs(Math.sin(t*7))*.3:0;k.lift+=(hop-k.lift)*Math.min(1,dt*16);
  if(!calm&&!k.ice){k.lean+=(Math.sin(t*1.2)*.012-k.lean)*Math.min(1,dt*6);if(!tweens.size)k.squash+=((Math.sin(t*2.2)*.007+f.sweat*.03+(hop?(.18-hop)*.12:0))-k.squash)*Math.min(1,dt*9);}
  k.nod=f.sweat*6+(mood==='sad'?3:0);const p=stage.toScreen(k,0,-3.2),fresh=ms-look.at<2500,lx=lost?Math.sin(t*3.4):fresh?(look.x-p.x)/(stage.foot.u*3):Math.sin(t*.6)*.6,ly=lost?.1:fresh?(look.y-p.y)/(stage.foot.u*3):Math.sin(t*.9)*.3,m=Math.max(1,Math.hypot(lx,ly));if(!k.ice){k.look[0]+=(lx/m-k.look[0])*Math.min(1,dt*9);k.look[1]+=(ly/m-k.look[1])*Math.min(1,dt*9);}
  const u=stage.foot.u;if(!calm&&!k.ice&&!stage.next&&SCENE[stage.sky]==='snow'&&Math.random()<dt*1.1){const q=stage.toScreen(k,.1,-2.65);bit({kind:'puff',x:q.x,y:q.y,vx:.7*u,vy:-.25*u,r:.1*u,grow:.34*u,life:1.5});}
  if(!calm&&f.sweat>.4&&Math.random()<dt*9){const q=stage.toScreen(k,rnd(-.8,.8),-4.1);bit({kind:'puff',x:q.x,y:q.y,vx:rnd(-.3,.3)*u,vy:-1.7*u,r:.14*u,grow:.5*u,life:1.1});}
  if(party&&!calm&&Math.random()<dt*16)bit({kind:'paper',x:rnd(0,W),y:-10,vx:rnd(-20,20),vy:rnd(60,140),g:60,r:rnd(4,8),rot:rnd(0,6),vr:rnd(-4,4),life:5,color:pick(PAPER)});
  stage.draw(k,t);
  if(!store.low&&!test&&++frames>90){slow=Math.max(0,slow+(wide>.045?1:-1.2));if(slow>70){store.low=stage.low=true;keep();layout();}}
}
/* ---- söz ---- */
const small=(s:string)=>{const m=document.createElement('small');m.lang='tr';m.textContent=s;return m;};
/** Cümleyi yazar; vurgulanacak sözcükler renklidir. */
function show(text:string,hot:readonly string[]=[],tr=''){const l=$('say'),parts=hot.length?text.split(new RegExp(`\\b(${hot.join("|")})\\b`)):[text];l.replaceChildren(...parts.map(p=>{if(!hot.includes(p))return document.createTextNode(p);const e=document.createElement('em');e.textContent=p;return e;}));if(tr)l.append(small(tr));}
async function speak(...lines:string[]){const id=run,b=$('again');b.classList.add('on');for(const l of lines){const n=++spoken;await audio.say(l);if(n!==spoken||id!==run)return false;}b.classList.remove('on');return true;}
let spoken=0;
/* ---- kartlar ---- */
const place=(s:typeof CELLS[number])=>{const i=CELLS.indexOf(s);return`background-image:url("${files.sky}");background-position:${i%4/3*100}% ${Math.floor(i/4)/2*100}%`;};
function card(s:Sky,tap:(b:HTMLButtonElement)=>void){const b=document.createElement('button'),i=document.createElement('i'),w=document.createElement('b');b.className='sky';b.dataset.sky=s;b.setAttribute('aria-label',s);i.style.cssText=place(s);w.textContent=s;b.append(i,w);b.onclick=()=>tap(b);return b;}
const mid=(e:Element)=>{const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2};};
/* ---- yanlış hava ---- */
const calmDown=()=>{Object.assign(stage.fx,{sweat:0,wet:0,blow:0,fog:0});kid.cold=0;lost=0;};
/** Çocuk yanlış havaya yakalanır: kıyafete göre donar, titrer, terler, ıslanır, savrulur ya da siste kaybolur. */
async function suffer(f:Fate,id:number){
  const k=kid,x=stage.fx,to=(n:'sweat'|'wet'|'blow'|'fog',ms=600)=>tween(ms,q=>{if(id===run)x[n]=q;});k.shake=1;
  if(f==='ice'){mood='cold';void tween(300,q=>{k.cold=q;});audio.play('teeth',.8);await sleep(900);if(id!==run)return;audio.play('freeze',.8);await tween(420,q=>{k.ice=q;},back);k.ice=1;await sleep(1500);if(id!==run)return;k.shake=1;audio.play('crack',.9);shards();k.ice=0;k.cold=.6;k.squash=-.06;}
  else if(f==='cold'){mood='cold';audio.play('teeth',.8);await tween(400,q=>{k.cold=q;});await sleep(1900);k.cold=.6;}
  else if(f==='sweat'){mood='oh';await to('sweat',900);await sleep(1500);mood='sad';}
  else if(f==='wet'){mood='oh';audio.play('splash',.9);const p=stage.toScreen(k,0,-3.8),u=stage.foot.u;if(!calm)for(let i=0;i<26;i++)bit({kind:'drop',x:p.x+rnd(-1,1)*u,y:p.y,vx:rnd(-3,3)*u,vy:rnd(-4,-1)*u,g:12*u,r:rnd(.05,.12)*u,life:rnd(.6,1.1),color:'#a9d8ff'});await to('wet',500);await sleep(1700);mood='sad';}
  else if(f==='blow'){mood='oh';await to('blow',500);await sleep(1800);if(id===run)void tween(600,q=>{x.blow=1-q*.65;});mood='sad';}
  else if(f==='lost'){mood='oh';lost=1;await to('fog',900);await sleep(1500);if(id===run)void tween(700,q=>{x.fog=1-q*.7;});mood='sad';}
  else{mood='sad';await sleep(1900);}
}
/* ---- oyun ---- */
function hud(){$('prog').querySelector('i')!.style.width=at/Math.max(1,rounds.length)*100+'%';$('prog').querySelector('b')!.textContent=`${at} / ${rounds.length}`;}
const wait=()=>new Promise<void>(ok=>{answered=ok;});
async function choose(r:Round,s:Sky,b:HTMLButtonElement){
  if(busy)return;const id=run,m=mid(b),ok=s===r.sky||r.clue&&r.cloth.fit.includes(s);busy=true;audio.unlock();audio.stop();calmDown();mood='smile';look={...m,at:performance.now()};document.querySelectorAll('.sky').forEach(x=>x.classList.remove('hint','no'));b.classList.remove('mute');audio.play('whoosh',.8);
  if(ok){
    const w=skyOf(s);b.classList.add('yes');void go(s,m.x,m.y);audio.play('right',.7);burst(m.x,m.y,18);if(!misses)stars++;kid.cheer=1.2;mood='laugh';show(its(s),[s],'= '+w.tr);await Promise.all([speak(its(s)),sleep(1900)]);if(id!==run)return;const f=answered;answered=null;f?.();return;
  }
  misses++;void go(s,m.x,m.y);const hush=audio.play('bankrupt',.62);b.classList.add('no');show(`Oh no! ${its(s)}`,[s]);const f=suffer(fateOf(r.cloth,s),id);await sleep(1900);if(id!==run)return;hush();await Promise.all([f,speak('Oh no!',its(s))]);if(id!==run)return;
  b.classList.remove('no');b.classList.add('off');if(misses>1)document.querySelector(`.sky[data-sky=${r.sky}]`)?.classList.add('hint');busy=false;repeat();
}
async function swap(who:Who,id:number){ // İkinci bölümde öteki çocuk gelir
  const far=W/stage.foot.u/2+2.4;await tween(600,q=>{kid.x=-far*q;});if(id!==run)return;kid=newKid(who,far);await tween(700,q=>{kid.x=far*(1-q);});kid.x=0;
}
async function start(){
  const id=++run;audio.unlock();audio.stop();screen='play';busy=true;party=false;answered=null;at=misses=stars=0;stage.bits=[];calmDown();mood='smile';kid=newKid('can',0);rounds=plan(CLOSET);if(test&&query.has('rounds'))rounds=rounds.slice(0,+query.get('rounds')!);
  for(const s of ['title','end'])$(s).hidden=true;for(const s of ['top','bottom','cards'])$(s).hidden=false;$('cards').replaceChildren();hud();layout();show('Choose the weather!');
  void go(skyOf(rounds[0].sky).kin==='cloud'?'warm':'cloudy');await Promise.all([speak('Choose the weather!'),sleep(1200)]);if(id!==run)return;
  for(at=0;at<rounds.length;at++){
    const r=rounds[at];misses=0;calmDown();mood='smile';kid.cheer=0;hud();$('cards').classList.add('away');await sleep(at?260:0);if(id!==run)return;if(kid.who!==r.who){dress(null);await swap(r.who,id);if(id!==run)return;}
    $('cards').replaceChildren(...r.shown.map((s,i)=>{const b=card(s,e=>void choose(r,s,e));if(!r.clue)b.classList.add('mute');b.style.animationDelay=i*70+'ms';return b;}));$('cards').classList.remove('away');layout();
    const hot=r.clue?[r.cloth.en]:[r.cloth.en,r.sky];repeat=()=>{show(r.say.join(' '),hot);void speak(...r.say);};repeat();await sleep(r.say[0]===puton(r.cloth)?900:250);if(id!==run)return;dress(r.cloth);await sleep(250);if(id!==run)return;busy=false;await wait();if(id!==run)return;
  }
  hud();void finish(id);
}
/* ---- son: serbest hava ---- */
async function finish(id:number){
  busy=true;for(const s of ['cards','top','bottom'])$(s).hidden=true;calmDown();stage.bits=[];screen='end';$('stars').textContent=`${stars} / ${rounds.length} ★`;$('caption').textContent='Choose the weather!';$('end').hidden=false;
  $('all').replaceChildren(...WEATHER.map(w=>card(w.en,b=>{audio.unlock();party=false;for(const x of $('all').children)x.classList.toggle('on',x===b);const m=mid(b),l=CLOSET.filter(c=>(!c.only||c.only===kid.who)&&c.fit.includes(w.en)),c=pick(l.length?l:CLOSET.filter(c=>(!c.only||c.only===kid.who)&&c.also.includes(w.en)));void go(w.en,m.x,m.y);if(c)dress(c);kid.cheer=.6;mood='laugh';$('caption').textContent=its(w.en);void speak(its(w.en));})));
  layout();party=true;mood='laugh';audio.play('win');await sleep(500);await speak('Well done!','You look great!');if(id===run)await sleep(1500);if(id===run)party=false;
}
/* ---- giriş: hava ve kıyafet kendiliğinden değişir ---- */
const SHOW:readonly [Sky,string][]=[['sunny','sunglasses'],['snowing','hat'],['windy','scarf'],['hot','swimsuit'],['raining','raincoat'],['cold','coat']];
async function title(){
  const id=++run;answered=null;audio.stop();screen='title';busy=true;party=false;stage.bits=[];calmDown();mood='smile';kid=newKid('can',0);$('title').hidden=false;for(const s of ['cards','top','bottom','end'])$(s).hidden=true;layout();
  const l=SHOW.map(([s,n])=>[s,CLOSET.find(c=>c.en===n)] as const).filter(x=>x[1]);for(let i=0;;i++){const [s,c]=l[i%l.length];if(i&&i%l.length===0)kid=newKid(kid.who==='can'?'elif':'can',0);void go(s);await sleep(i?450:0);if(id!==run)return;dress(c!,true);kid.cheer=.6;mood='laugh';await new Promise(r=>setTimeout(r,1300));if(id!==run)return;mood='smile';await new Promise(r=>setTimeout(r,2400));if(id!==run)return;}
}
/* ---- düğmeler ---- */
$('play').onclick=$('more').onclick=()=>void start();$('home').onclick=$('exit').onclick=()=>void title();$('again').onclick=()=>{if(screen==='play'&&!busy){audio.unlock();repeat();}};
$('sound').onclick=()=>{store.sound=((store.sound+2)%3) as 0|1|2;audio.unlock();audio.set(store.sound);keep();$('sound').dataset.level=String(store.sound);};$('sound').dataset.level=String(store.sound);
($('site') as HTMLAnchorElement).href=homeUrl(location.search||'?grade=3&unit=3');
$('stage').addEventListener('pointerdown',v=>{look={x:v.clientX,y:v.clientY,at:performance.now()};if(!kid.ice&&!stage.fx.sweat&&Math.abs(v.clientX-stage.foot.x)<stage.foot.u*1.4&&v.clientY>stage.foot.y-stage.foot.u*5){audio.unlock();kid.cheer=Math.max(kid.cheer,.7);audio.play('pop',.7);}});
addEventListener('resize',layout);addEventListener('contextmenu',e=>e.preventDefault());audio.set(store.sound);
/* ---- açılış ---- */
void(async()=>{
  $<HTMLImageElement>('logo').src=files.logo;stage.room=innerWidth<innerHeight?'tall':'wide';const v=stage.room;
  // Önce giriş için gerekenler iner; kalan arka planlar oyun açıkken gelir.
  const go1=async()=>{await stage.load(['can','elif','all','sky','summer-'+v,'snow-'+v],k=>{$('bar').style.width=k*100+'%';});await Promise.all(['400 20px Titan','700 20px Andika'].map(f=>document.fonts?.load?.(f).catch(()=>{})));};
  try{await go1();}catch{$('loadnote').textContent='Resimler inmedi. Yeniden deneniyor…';await new Promise(r=>setTimeout(r,1500));try{await go1();}catch{$('loadnote').textContent='Bağlantı yok. Sayfayı yenileyin.';return;}}
  await $<HTMLImageElement>('logo').decode?.().catch(()=>{});requestAnimationFrame(frame);$('loading').hidden=true;void title();void stage.load(['autumn-'+v,'rain-'+v]).catch(()=>{});
})();
if(test)Object.assign(window,{weather:{get state(){const r=rounds[at];return{screen,busy,at,total:rounds.length,want:r?.sky,cloth:r?.cloth.en,who:r?.who,clue:r?.clue,shown:r?.shown,misses,stars,sky:now(),fx:{...stage.fx},ice:kid.ice,cold:kid.cold,on:[...kid.on],trial:kid.trial};},closet:CLOSET.map(c=>c.en),stage,
  /** Resim çekmek için: havayı, kıyafeti ve çocuğu elle kurar. */pose(s:Sky,c:string,who:Who='can',face:Mouth='laugh'){run++;kid=newKid(who,0);stage.next=null;stage.sky=s;calmDown();mood=face;const x=CLOSET.find(q=>q.en===c);if(x)dress(x,true);void scenes(s);}}});
