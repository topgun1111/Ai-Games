import {FIELD,KINDS,NORMAL,PLACES,Side,Stream,TIME,ask,deckOf,leader,numberOf,type Ask,type Kind,type Option} from './rules';
import {Stage,TINT,type Ball,type Half} from './stage';
import {BattleAudio} from './audio';
import {listUnits,loadBank,type BankWord,type UnitInfo} from '../../engine/bank';
import {loadPictures,pictureOf,type WordPictures} from '../../engine/pictures';
import {homeUrl} from '../../engine/world';
import art from './img/sprites.json';
const files=Object.fromEntries(Object.entries(import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const query=new URLSearchParams(location.search),test=query.has('test'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,GRADE=2,ROUND=Number(query.get('seconds'))||TIME.round,audio=new BattleAudio();
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,test?ms*.25:ms)),rnd=(a:number,b:number)=>a+Math.random()*(b-a),clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
/* ---- ayarlar: yalnız bu cihazda ---- */
const store={sound:2 as 0|1|2,low:false,unit:'1',rounds:3};
try{Object.assign(store,JSON.parse(localStorage.getItem('balloon-battle')||'{}'));}catch{/* gizli pencere */}
if(query.get('grade')===String(GRADE)&&/^[1-6]$/.test(query.get('unit')??''))store.unit=query.get('unit')!;
const keep=()=>{try{localStorage.setItem('balloon-battle',JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
type Screen='title'|'count'|'play'|'break'|'end';
interface Player{i:0|1;side:Side;H:Half;ask:Ask|null;/** Cevaptan sonraki kısa bekleme */busy:boolean;held:number;spawn:number;cursor:number;keys:boolean;pose:number;el:{score:HTMLElement;pips:HTMLElement[];tray:HTMLElement;note:HTMLElement}}
let screen:Screen='title',run=0,round=0,left=ROUND,tie=false,golds:number[]=[],goldWord:BankWord|null=null,goldLeft=0,ids=0,deck:BankWord[]=[],pictures:WordPictures|null=null,loaded='',stream=new Stream(),units:UnitInfo[]=[];
const stage=new Stage($<HTMLCanvasElement>('stage'),files,art as unknown as Record<string,number[]>);stage.low=store.low;
const players=([0,1] as const).map((i):Player=>{const e=document.querySelector<HTMLElement>(`.side[data-side="${i}"]`)!,q=(s:string)=>e.querySelector<HTMLElement>(s)!;return{i,side:new Side([],stream),H:stage.halves[i],ask:null,busy:false,held:0,spawn:0,cursor:-1,keys:false,pose:0,el:{score:q('.score'),pips:[...e.querySelectorAll<HTMLElement>('.pips i')],tray:q('.tray'),note:q('.note')}};});
const double=()=>screen==='play'&&!tie&&left<=TIME.double;
/* ---- yerleşim ---- */
function layout(){
  const W=innerWidth,H=innerHeight,tall=H>W;let d=Math.min(devicePixelRatio||1,stage.low?1:2);d=Math.min(d,Math.sqrt((stage.low?1.2e6:3.6e6)/(W*H)));
  document.documentElement.style.setProperty('--k',String(clamp(tall?Math.min(W/400,H/800):Math.min(W/1100,H/640),.78,3)));const w=stage.w,h=stage.h;stage.size(W,H,d,tall&&screen!=='title');
  if(w)for(const p of players)for(const b of p.H.balls){b.x*=stage.w/w;b.y*=stage.h/h;b.r=radius(b.kind);b.tick=-9;}
  cards();
}
const radius=(k:Kind)=>k==='gold'?stage.U*.17:stage.U*(Math.min(stage.w,stage.h)<520?.132:.142)*KINDS[k].size;
/** Resim kartları kahramanın yanında, dört tane de sığacak boyda durur */
function cards(){for(const p of players){const q=stage.hero(p.i),wide=stage.w-q.u*2.75,gap=Math.max(5,stage.w*.012),c=Math.min((wide-gap*4.5)/4,stage.h*.21),t=p.el.tray.style;t.setProperty('--card',c+'px');t.setProperty('--gap',gap+'px');const right=!stage.facing&&p.i===1;t.left=right?'0':q.u*2.75+'px';t.right=right?q.u*2.75+'px':'0';}}
/* ---- balonlar ---- */
const count=()=>Math.min(stage.w,stage.h)<520?FIELD-1:FIELD;
function add(p:Player,kind:Kind,en:string,y=stage.h+radius(kind)*1.2){
  const r=radius(kind),lanes=5;let x=stage.w/2,far=-1;const q=stage.hero(p.i),out=Math.max(r*1.1,screen==='title'?0:q.u*2.3+r*.6),lo=q.x<stage.w/2?out:r*1.1,hi=stage.w-(q.x<stage.w/2?r*1.1:out);for(let i=0;i<lanes;i++){const c=lo+(hi-lo)*((i+rnd(.2,.8))/lanes),near=Math.min(9e9,...p.H.balls.map(b=>Math.hypot(b.x-c,(b.y-y)*.8)));if(near>far){far=near;x=c;}}
  const b:Ball={id:++ids,kind,en,x,y,r,age:rnd(0,3),seed:rnd(0,9),push:0,px:x,py:y,tick:-9,state:'up',k:0,from:[0,0,0],off:0};p.H.balls.push(b);return b;
}
const words=new Map<number,BankWord>();
function spawn(p:Player,y?:number){
  if(screen==='title'){add(p,NORMAL[Math.floor(rnd(0,5))],'',y);return;}
  const n=p.side.balloon([...p.H.balls.map(b=>b.en),goldWord?.en??'']),b=add(p,n.kind,n.word.en,y);words.set(b.id,n.word);
}
function fly(p:Player,dt:number){
  const l=p.H.balls,live=l.filter(b=>b.state==='up'&&!b.gold),h=stage.h,w=stage.w,slow=calm?.8:1;
  for(const b of l){b.age+=dt;if(b.state==='off'){b.off+=dt;continue;}if(b.state==='held'){b.k=Math.min(1,b.k+dt*4.5);continue;}if(b.gold){stage.move(b);continue;}
    b.y-=KINDS[b.kind].speed*h*dt*slow*(p.H.held?.55:1);
    if(p.H.wind>0&&!calm)b.push+=(Math.sin(b.age*5.5+b.seed*7)*3.6+(p.i&&!stage.facing?1:-1)*.7)*w*dt;b.push*=Math.exp(-dt*2.4);b.x=clamp(b.x+b.push*dt,b.r*1.05,w-b.r*1.05);}
  for(let i=0;i<live.length;i++)for(let j=i+1;j<live.length;j++){const a=live[i],b=live[j],dx=b.x-a.x,dy=(b.y-a.y)*.8,D=(Math.max(a.r,(a.half??0)*.9)+Math.max(b.r,(b.half??0)*.9))*1.1,q=Math.hypot(dx,dy);if(q<D){const f=(D-q)*dt*2.2*(dx<0||!dx&&a.id>b.id?-1:1);a.x-=f;b.x+=f;}}
  if(!stage.facing&&stage.gold)for(const b of live){const e=stage.goldAt()[2]*1.25+b.r,x=p.i?b.x:w-b.x;if(x<e&&Math.abs(b.y-stage.goldAt()[1])<e*1.1)b.x+=(p.i?1:-1)*(e-x)*dt*3;}
  for(const b of l)stage.move(b);
  const gone=(b:Ball)=>b.state==='off'?b.off>1.25:b.state==='up'&&b.y<-b.r*2.2;for(const b of l)if(gone(b))words.delete(b.id);p.H.balls=l.filter(b=>!gone(b));
  if(screen==='title'||screen==='play'&&!tie){p.spawn-=dt;if(p.spawn<=0&&p.H.balls.filter(b=>!b.gold).length<count()){spawn(p);p.spawn=.55;}}
}
/* ---- soru ---- */
const TOP=()=>stage.h*.08;
const inside=(b:Ball,x:number,y:number)=>{const [gx,gy]=stage.goldAt(),r=Math.max(b.r*1.12,30);return b.gold?Math.hypot(x-(stage.facing?gx:0),y-gy)<b.r*1.25:Math.abs(x-b.px)<r*1.05&&y>b.py-r&&y<b.py+r*1.45;};
function choose(p:Player,b:Ball){
  const w=words.get(b.id);if(screen!=='play'||p.busy||p.H.held||b.state!=='up'||!w)return;
  const a=ask(w,KINDS[b.kind].choices,deck);if(!a){b.state='off';return;}
  const [gx,gy]=stage.goldAt();b.from=b.gold?[stage.facing?gx:p.i?0:stage.w,gy,b.r]:[b.px,b.py,b.r];b.state='held';b.k=0;p.H.held=b;p.H.cursor=null;p.ask=a;p.held=TIME.hold;p.cursor=-1;audio.tap(p.i);
  p.el.tray.replaceChildren(...a.options.map((o,i)=>{const e=document.createElement('button');e.className='card';e.dataset.i=String(i);e.setAttribute('aria-label',`Picture ${i+1}`);e.append(face(o,'div'));e.addEventListener('pointerdown',ev=>{ev.preventDefault();ev.stopPropagation();void answer(p,i);});e.addEventListener('click',()=>void answer(p,i));return e;}));if(p.keys){p.cursor=0;mark(p);}
}
function face(o:Pick<Option,'picture'|'text'>,tag:string){const d=document.createElement(tag);if(o.text)d.textContent=o.text;else if(o.picture&&pictures)pictures.show(d,o.picture);return d;}
/** Balonu bırakır, kartları kaldırır */
function release(p:Player,b:Ball|null=p.H.held){if(b&&b.state==='held'){b.state='off';[b.px,b.py]=stage.heldAt();b.r=stage.heldAt()[2]*.8;}p.H.held=null;p.ask=null;p.el.tray.replaceChildren();p.cursor=-1;}
async function answer(p:Player,i:number){
  const a=p.ask,b=p.H.held,me=run;if(!a||!b||p.busy||screen!=='play')return;p.busy=true;p.ask=null;
  const ok=i===a.answer,el=[...p.el.tray.children] as HTMLElement[],good=el[a.answer],two=double(),gold=!!b.gold;
  el.forEach((e,n)=>e.classList.add(n===a.answer?'right':n===i?'no':'gone'));const g=p.side.answer(ok,b.kind,a.word,two);
  if(ok){
    if(gold)takeGold(p);const [x,y,r]=stage.heldAt(),q=stage.hero(p.i);pose(p,'shoot',.6);audio.shoot(p.i);p.H.shots.push({x:q.x,y:q.y-q.u*2.2,tx:x,ty:y,age:0});await new Promise(s=>setTimeout(s,150));if(me!==run)return;
    p.H.balls=p.H.balls.filter(o=>o!==b);p.H.held=null;stage.pop(p.i,b.kind,x,y,r,calm);audio.pop(p.i,b.kind);stage.add(p.i,{kind:'text',x,y:y-r*(b.kind==='ink'?1.5:.2),vy:-stage.h*.12,r:stage.U*(gold?.17:.12),life:1.1,color:TINT[b.kind],text:'+'+g.points});scores(p);
    void audio.voice[p.i].say(a.word.en);if(g.wind&&!tie)gust(p);
    if(tie){await sleep(1100);if(me===run)finish();return;}
    await sleep(620);
  }else{
    release(p,b);audio.fart(p.i);pose(p,'sad',1.5);el.forEach(e=>p.el.tray.append(e));const t=document.createElement('b');t.textContent=a.word.en;good.append(t);pips(p);void audio.voice[p.i].say(a.word.en);await sleep(1650);
    if(me===run&&tie&&!players.some(q=>q.H.balls.some(o=>o.gold&&o.state!=='off')))goldIn();
  }
  if(me!==run)return;p.el.tray.replaceChildren();p.busy=false;
}
function pose(p:Player,n:Half['pose'],s:number){p.H.pose=n;p.H.hop=0;p.pose=s;}
/** Üst üste üç doğru: rakibin tarafında rüzgâr çıkar */
function gust(p:Player){const o=players[1-p.i];o.H.wind=TIME.wind;audio.wind(o.i);note(o,'Windy!');note(p,'3 in a row!');for(let i=0;i<16;i++)setTimeout(()=>{if(screen==='play')stage.add(o.i,{kind:'streak',x:rnd(0,stage.w),y:rnd(.1,.8)*stage.h,vx:(o.i&&!stage.facing?1:-1)*stage.w*rnd(.6,1.2),r:stage.w*rnd(.08,.2),life:.7});},i*190);}
/* ---- altın yıldız: iki taraf için tek yıldız ---- */
function goldIn(){
  const used=[...players.flatMap(p=>p.H.balls.map(b=>b.en)),goldWord?.en];goldWord=players[0].side.draw(w=>!used.includes(w.en))??deck[0];goldLeft=TIME.goldStay;
  for(const p of players){const [gx,gy,r]=stage.goldAt(),b=add(p,'gold',goldWord.en,gy);b.gold=true;b.r=r;b.age=0;b.x=b.px=stage.facing?gx:p.i?0:stage.w;b.y=b.py=gy;words.set(b.id,goldWord);note(p,'Golden star!');}
  audio.gold();
}
function takeGold(p:Player){const o=players[1-p.i],b=o.H.balls.find(x=>x.gold);goldWord=null;if(!b)return;if(o.H.held===b&&!o.busy){release(o,b);note(o,'Too late!');}else if(b.state==='up')o.H.balls=o.H.balls.filter(x=>x!==b);}
function goldOut(){goldWord=null;for(const p of players)p.H.balls=p.H.balls.filter(b=>!(b.gold&&b.state==='up'));}
/* ---- yazılar ---- */
const notes=new Map<number,number>();
function note(p:Player,t:string){p.el.note.textContent=t;p.el.note.classList.add('on');clearTimeout(notes.get(p.i));notes.set(p.i,window.setTimeout(()=>p.el.note.classList.remove('on'),1500));}
function pips(p:Player){p.el.pips.forEach((e,i)=>e.classList.toggle('on',i<p.side.streak));}
function scores(p?:Player){
  for(const q of players){q.el.score.textContent=String(q.side.score);pips(q);}if(p){p.el.score.classList.remove('up');void p.el.score.offsetWidth;p.el.score.classList.add('up');}
  const [a,b]=players.map(q=>q.side.score),l=leader(players[0].side,players[1].side);$('tug').firstElementChild!.setAttribute('style',`width:${a+b?clamp(a/(a+b)*100,6,94):50}%`);players.forEach(q=>{q.H.crown=l===q.i;});
}
function clock(){const e=$('clock'),t=tie?'★':String(Math.max(0,Math.ceil(left)));if(e.textContent!==t){e.textContent=t;if(screen==='play'&&!tie&&left<=5&&left>0)audio.tick();}e.style.setProperty('--p',String(tie?1:clamp(left/ROUND,0,1)));}
/* ---- akış ---- */
const show=(s:Screen)=>{screen=s;$('title').hidden=s!=='title';$('board').hidden=s==='title';$('end').hidden=s!=='break'&&s!=='end';};
function clear(){run++;for(const p of players){p.H.balls=[];p.H.bits=[];p.H.shots=[];p.H.held=p.H.cursor=null;p.H.wind=0;p.H.pose='idle';p.H.double=false;p.ask=null;p.busy=false;p.cursor=-1;p.el.tray.replaceChildren();p.el.note.classList.remove('on');}goldWord=null;stage.gold=null;tie=false;words.clear();$('board').classList.remove('double');$('count').hidden=true;audio.hurry(false);}
async function scenery(){const n=PLACES[round%3];await stage.load(['meadow-'+n,'desert-'+n]).catch(()=>{});stage.place=n;stage.paint();}
async function start(){
  const b=$<HTMLButtonElement>('play');if(b.disabled)return;b.disabled=true;audio.unlock();
  try{
    if(loaded!==store.unit){const l=await loadBank({grade:GRADE,unit:store.unit==='all'?undefined:Number(store.unit),drafts:import.meta.env.DEV});pictures=await loadPictures(l);deck=deckOf(l.flatMap(u=>u.words));if(deck.length<FIELD+2)throw Error('few');loaded=store.unit;for(const v of audio.voice)void v.prepare(l);}
    round=0;stream=new Stream();for(const p of players)p.side=new Side(deck,stream);await begin();
  }catch{closed();}finally{b.disabled=false;}
}
async function begin(){
  clear();const me=run;await scenery();if(me!==run)return;show('count');layout();left=ROUND;const f=ROUND/TIME.round;golds=TIME.gold.map(t=>ROUND-t*f);scores();clock();for(const p of players){p.spawn=0;for(let i=0;i<count()-1;i++)spawn(p,stage.h*(.42+.17*i));}
  const c=$('count');c.hidden=false;c.className='';for(const t of ['3','2','1']){c.textContent=t;audio.beep(false);await sleep(650);if(me!==run)return;}
  c.textContent='Pop!';c.className='go';audio.beep(true);screen='play';await sleep(600);if(me===run)c.hidden=true;
}
function timeUp(){
  for(const p of players)if(p.H.held&&!p.busy)release(p);goldOut();
  if(round===store.rounds-1&&leader(players[0].side,players[1].side)===null&&players.some(p=>p.side.right+p.side.wrong)){tie=true;run++;for(const p of players){p.busy=false;p.H.balls=[];p.H.held=null;p.H.wind=0;p.el.tray.replaceChildren();note(p,'One more star!');}audio.hurry(false);$('board').classList.remove('double');goldIn();return;}
  finish();
}
function finish(){
  run++;const last=round===store.rounds-1,l=leader(players[0].side,players[1].side),me=run;for(const p of players){p.H.held=null;p.busy=false;p.ask=null;p.el.note.classList.remove('on');p.el.tray.replaceChildren();p.H.balls=[];p.H.wind=0;p.H.double=false;p.H.pose=l===null?'idle':l===p.i?'win':last?'sad':'idle';p.pose=9e9;}
  tie=false;goldWord=null;stage.gold=null;$('board').classList.remove('double');audio.hurry(false);audio.bell();show(last?'end':'break');if(last)audio.cheer();
  const h=$('etitle');h.className=l===null?'':['red','blue'][l];h.textContent=last?l===null?'It’s a draw!':['Red wins!','Blue wins!'][l]:l===null?`Round ${round+1}: a draw!`:`Round ${round+1}: ${['Red','Blue'][l]} is winning!`;
  $('result').replaceChildren(...players.map((p,i)=>{const d=document.createElement('div'),b=document.createElement('b');d.className=['red','blue'][i];b.textContent=String(p.side.score);d.append(b,`✓ ${p.side.right}   ✗ ${p.side.wrong}`);return d;}));
  // Önce yanlış yapılan kelimeler, sonra bilinenler; dokununca okunur
  const miss=new Set(players.flatMap(p=>[...p.side.missed])),all=[...miss,...players.flatMap(p=>[...p.side.known]).filter(w=>!miss.has(w))].filter((w,i,a)=>a.indexOf(w)===i).slice(0,last?14:8);
  $('words').replaceChildren(...all.map(en=>{const w=deck.find(d=>d.en===en)!,b=document.createElement('button'),n=numberOf(w);b.classList.toggle('again',miss.has(en));b.append(face(n?{text:String(n)}:{picture:pictureOf(w)},'i'),en);b.onclick=()=>{document.querySelector('#words .on')?.classList.remove('on');b.classList.add('on');void audio.voice[0].say(en).then(()=>b.classList.remove('on'));};return b;}));
  $('more').textContent=last?'Play again':'Next round';if(last&&!calm&&l!==null)for(let i=0;i<60;i++)setTimeout(()=>{if(me===run)stage.add(l,{kind:'paper',x:rnd(0,stage.w),y:-10,vx:rnd(-20,20),vy:stage.h*rnd(.12,.25),r:stage.U*rnd(.01,.02),rot:rnd(0,6),vr:rnd(-3,3),life:5,color:['#F2607A','#FFD235','#4FB4F0','#5FC96B','#B07AF0'][i%5]});},i*70);
}
function menu(){clear();round=0;show('title');layout();void scenery();for(const p of players){p.H.crown=false;p.spawn=0;for(let i=0;i<4;i++)spawn(p,stage.h*(.15+.22*i));}}
function closed(){show('title');$('menu').hidden=true;$('closed').hidden=false;$('closednote').textContent='Kelime bankası açılamadı ya da bu ünitenin kelimeleri henüz onaylanmadı. Bağlantınızı denetleyip yeniden deneyin.';$('closednote').lang='tr';}
/* ---- döngü ---- */
let before=0,slow=0,frames=0,T=0;
function frame(ms:number){
  requestAnimationFrame(frame);const wide=(ms-before)/1000||.016,dt=Math.min(.05,wide),real=Math.min(.25,wide);before=ms;if(document.hidden)return;T+=dt;stage.step(dt);
  if(screen==='play'&&!tie){const was=double();left-=real;if(double()&&!was){for(const p of players)note(p,'Double points!');$('board').classList.add('double');audio.hurry(true);audio.beep(true);}clock();
    if(golds.length&&left<=golds[0]){golds.shift();goldIn();}if(goldWord){goldLeft-=real;if(goldLeft<=0)goldOut();}if(left<=0)timeUp();}else if(tie)clock();
  for(const p of players){
    if(screen!=='count')fly(p,screen==='play'?real:dt);p.H.double=double();if((p.pose-=dt)<=0&&p.H.pose!=='idle')p.H.pose='idle';
    if(p.H.held&&!p.busy&&(p.held-=real)<=0){const g=p.H.held.gold;release(p);if(g&&tie&&!players.some(q=>q.H.balls.some(o=>o.gold&&o.state!=='off')))goldIn();}
    p.H.cursor=p.keys&&!p.H.held&&!p.busy&&screen==='play'?aim(p):null;}
  stage.gold=players.map(p=>p.H.balls.find(b=>b.gold&&b.state==='up')).find(Boolean)??null;stage.draw(T);
  if(!store.low&&!test&&++frames>90){slow=Math.max(0,slow+(wide>.045?1:-1.2));if(slow>70){store.low=stage.low=true;keep();layout();}}
}
/* ---- dokunma: iki oyuncu aynı anda ---- */
$('stage').addEventListener('pointerdown',e=>{
  if(screen!=='play')return;const q=stage.local(e.clientX,e.clientY),p=players[q.side],l=p.H.balls.filter(b=>b.state==='up');
  const at=(b:Ball)=>b.gold?inside(b,stage.facing?q.x:p.i?q.x:q.x-stage.w,q.y):inside(b,q.x,q.y),hit=l.filter(at).sort((a,b)=>Number(!!b.gold)-Number(!!a.gold)||Math.hypot(a.px-q.x,a.py-q.y)-Math.hypot(b.px-q.x,b.py-q.y))[0];if(hit){p.keys=false;choose(p,hit);}
});
/* ---- klavye: kırmızı A D W, mavi oklar ---- */
let target=[0,0];const near=(p:Player)=>p.H.balls.filter(b=>b.state==='up'&&b.py>TOP()&&b.py<stage.h).sort((a,b)=>a.px-b.px);
function aim(p:Player):Ball|null{const l=near(p);return l.find(b=>b.id===target[p.i])??(target[p.i]=l[Math.floor(l.length/2)]?.id??0,l[Math.floor(l.length/2)]??null);}
function mark(p:Player){[...p.el.tray.children].forEach((e,i)=>e.classList.toggle('key',i===p.cursor));}
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&screen!=='title'){menu();return;}
  const k=({KeyA:[0,-1],KeyD:[0,1],KeyW:[0,0],ArrowLeft:[1,-1],ArrowRight:[1,1],ArrowUp:[1,0]} as Record<string,[0|1,number]>)[e.code];if(!k||screen!=='play'||e.repeat)return;e.preventDefault();const p=players[k[0]];
  if(!p.keys){p.keys=true;if(p.ask){p.cursor=0;mark(p);}else aim(p);if(k[1])return;}
  if(p.ask){const n=p.el.tray.children.length;if(k[1]){p.cursor=(p.cursor+k[1]+n)%n;mark(p);}else if(p.cursor>=0)void answer(p,p.cursor);}
  else if(!p.busy){const l=near(p),b=aim(p);if(!b)return;if(k[1])target[p.i]=l[(l.indexOf(b)+k[1]+l.length)%l.length].id;else choose(p,b);}
});
/* ---- düğmeler ---- */
$('play').onclick=()=>void start();$('home').onclick=menu;$('exit').onclick=menu;$('retry').onclick=()=>location.reload();
$('more').onclick=()=>{audio.unlock();if(screen==='break'){round++;void begin();}else void start();};
$('sound').onclick=()=>{store.sound=((store.sound+2)%3) as 0|1|2;keep();sound();audio.unlock();};
function sound(){audio.set(store.sound);$('sound').dataset.level=String(store.sound);$('sound').setAttribute('aria-label',['Sound: off','Sound: no music','Sound: on'][store.sound]);}
for(const id of ['site','site2'])$<HTMLAnchorElement>(id).href=homeUrl(query.has('grade')?location.search:'?grade=2');
function radios(host:string,list:{value:string;label:string;small?:string;off?:boolean}[],get:()=>string,set:(v:string)=>void){
  const h=$(host);h.replaceChildren(...list.map(o=>{const b=document.createElement('button');b.setAttribute('role','radio');b.dataset.value=o.value;b.disabled=!!o.off;b.append(o.label);if(o.small){const s=document.createElement('small');s.textContent=o.small;b.append(s);}b.onclick=()=>{set(o.value);keep();paint();audio.unlock();};return b;}));
  const paint=()=>h.querySelectorAll('button').forEach(b=>b.setAttribute('aria-checked',String(b.dataset.value===get())));paint();
}
/** Girişteki puan tablosu: balonlar oyundaki gibi canlanır */
function legend(){
  const l=[...NORMAL,'gold' as Kind].map(k=>{const d=document.createElement('div'),c=document.createElement('canvas');c.width=c.height=132;d.append(c,String(KINDS[k].points));d.style.color=TINT[k];return{k,c,d};});$('legend').replaceChildren(...l.map(x=>x.d));
  setInterval(()=>{if(screen!=='title')return;for(const {k,c} of l)stage.sample(c,k,T);},100);
}
async function boot(){
  try{
    await stage.load(['sprites','meadow-day','desert-day'],k=>{$('bar').style.width=k*100+'%';});$<HTMLImageElement>('logo').src=files.logo;
    layout();addEventListener('resize',layout);$('loading').hidden=true;sound();menu();legend();
    radios('rounds',[{value:'1',label:'1 round',small:'1 minute'},{value:'3',label:'3 rounds',small:'day, sunset, night'}],()=>String(store.rounds),v=>{store.rounds=Number(v);});requestAnimationFrame(frame);
    try{units=(await listUnits({drafts:import.meta.env.DEV})).filter(u=>u.grade===GRADE);}catch{units=[];}
    const ok=units.filter(u=>u.words>=FIELD+4);if(!ok.length){closed();return;}if(store.unit!=='all'&&!ok.some(u=>String(u.unit)===store.unit))store.unit=String(ok[0].unit);
    radios('units',[...units.map(u=>({value:String(u.unit),label:'Unit '+u.unit,small:({5:'Homes & Houses',6:'City & World'} as Record<number,string>)[u.unit]??u.name,off:!ok.includes(u)})),{value:'all',label:'All units',small:'Grade 2'}],()=>store.unit,v=>{store.unit=v;});layout();
  }catch(e){$('loadnote').textContent='The game could not load. Check the connection and open the page again.';console.warn(e);}
}
if(test)Object.assign(window,{battle:{get state(){return{screen,round,left,tie,double:double(),place:stage.place,deck:deck.map(w=>w.en),players:players.map(p=>({score:p.side.score,streak:p.side.streak,right:p.side.right,wrong:p.side.wrong,missed:[...p.side.missed],busy:p.busy,wind:p.H.wind,held:p.H.held&&{kind:p.H.held.kind,en:p.H.held.en,gold:!!p.H.held.gold},answer:p.ask?.answer??-1,options:p.ask?.options.length??0,crown:p.H.crown,balls:p.H.balls.filter(b=>b.state==='up').map(b=>({id:b.id,kind:b.kind,en:b.en,r:b.r,gold:!!b.gold,...(b.gold?stage.facing?stage.screen(p.i,...stage.goldAt().slice(0,2) as [number,number]):{x:innerWidth/2+(p.i?1:-1)*b.r*.5,y:stage.goldAt()[1]}:stage.screen(p.i,b.px,b.py))}))}))};},skip(s:number){left=Math.min(left,s);},gold:goldIn,/** Tanıtım resmi için: [tür, kelime, x, y] (yarı ekranın oranı) */scene(i:0|1,l:[Kind,string,number,number][]){const p=players[i];p.H.balls=[];p.spawn=9;for(const [k,en,x,y] of l){const b=add(p,k,en,y*stage.h);b.x=x*stage.w;}}}});
void boot();
