import {AGAIN,HELP,ME,NO,SHORT,SIZE,SLOWLY,WHO,YES,ACTS,Mumbles,answerOf,ask,isShe,likes,planOf,points,puzzleOf,starsOf,toClose,type Act,type Answer,type Child,type Found,type Level,type Puzzle,type Sound} from './rules';
import {Stage,WIN,smooth,type Bit,type Cell} from './stage';
import {FriendAudio,type How} from './audio';
import {homeUrl} from '../../engine/world';
import {loadPictures,type WordPictures} from '../../engine/pictures';
import type {BankWord} from '../../engine/bank';
import type {Atlas} from '../detective/puppet';
import atlas from '../detective/img/parts.json';
import house from './img/house.json';
const name=(p:string)=>p.replace(/^.*\/|\.webp$/g,''),own=import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>,dolls=import.meta.glob('../detective/img/{base,hair-black,hair-brown,hair-red,cloth-*}.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
const files:Record<string,string>={...Object.fromEntries(Object.entries(own).map(([p,u])=>[name(p),u])),...Object.fromEntries(Object.entries(dolls).map(([p,u])=>['d-'+name(p),u]))},DOLLS=Object.keys(files).filter(f=>f.startsWith('d-'));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const query=new URLSearchParams(location.search),test=query.has('test'),fast=test?.1:1,calm=matchMedia('(prefers-reduced-motion:reduce)').matches,audio=new FriendAudio();
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms*fast)),rnd=(a:number,b:number)=>a+Math.random()*(b-a),clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
/* ---- ayarlar: yalnız bu cihazda; öğrenci bilgisi yok ---- */
const store={sound:2 as 0|1|2,low:false,level:'six' as Level,long:true,teams:false};
try{Object.assign(store,JSON.parse(localStorage.getItem('secret-friend')||'{}'));}catch{/* gizli pencere */}if(!(store.level in SIZE))store.level='six';
const keep=()=>{try{localStorage.setItem('secret-friend',JSON.stringify(store));}catch{/* gizli pencere */}};
/* ---- durum ---- */
/** ask: soru seçilir; help: cevap anlaşılmadı; close: perdeler kapanır; found: kapı açıldı */
type Phase='ask'|'help'|'close'|'found'|'';
let screen:'title'|'play'|'end'='title',phase:Phase='',busy=true,run=0,round=0,rounds=1,team:0|1=0,puzzle:Puzzle|null=null,open:boolean[]=[],asked:Answer[]=[],now:Act|null=null,sound:Sound='clear',wrong=0,misses=0,found:Found[]=[],mumbles=new Mumbles(),party=false,done:(()=>void)|null=null,idle=0,friend:Child|null=null;
const stage=new Stage($<HTMLCanvasElement>('stage'),files,house as Record<string,number[]>,atlas as unknown as Atlas);stage.low=store.low;
let pictures:WordPictures|undefined;const pics=new Map<Act,string|undefined>(),words=new Map(ACTS.map(a=>[a.en,a]));
/* ---- canlandırma ---- */
const tweens=new Set<(dt:number)=>void>();
function tween(ms:number,f:(k:number)=>void,ease:(k:number)=>number=smooth){return new Promise<void>(ok=>{let a=0;const T=calm?1:ms*fast,g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);f(ease(k));if(k>=1){tweens.delete(g);ok();}};tweens.add(g);});}
const PAPER=['#F2607A','#FFD235','#4FB4F0','#5FC96B','#B07AF0','#FF8A3C'];
const bit=(b:Partial<Bit>&Pick<Bit,'kind'|'x'|'y'>)=>{if(stage.bits.length<240)stage.bits.push({vx:0,vy:0,g:0,r:8,grow:0,rot:0,vr:0,age:0,life:1,color:'#fff',...b});};
function burst(x:number,y:number,n:number){if(calm)return;const u=EM*2.6;for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(1,3.6)*u;bit({kind:i%3?'star':'dot',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-u*1.2,g:u*6,r:rnd(.09,.2)*u,rot:a,vr:rnd(-7,7),life:rnd(.5,1.1),color:PAPER[i%6]});}bit({kind:'ring',x,y,r:u*.2,grow:u*2.6,life:.4});}
/* ---- yerleşim ---- */
let W=0,H=0,EM=17;const tall=()=>innerWidth<innerHeight;
function layout(){
  W=innerWidth;H=innerHeight;const T=tall();let d=Math.min(devicePixelRatio||1,stage.low?1:2);d=Math.min(d,Math.sqrt((stage.low?1.15e6:3.4e6)/(W*H)));if(stage.c.width!==Math.round(W*d)||stage.c.height!==Math.round(H*d)||stage.dpr!==d)stage.size(W,H,d);
  const k=T?clamp(Math.min(W/400,H/780),.75,2.6):clamp(Math.min(W/1080,H/620),.55,4),css=document.documentElement.style,px=(e:string,s:Partial<Record<'left'|'top'|'right'|'bottom'|'width'|'height',number|string>>)=>{for(const [a,b] of Object.entries(s))$(e).style.setProperty(a,typeof b==='number'?b+'px':b!);};css.setProperty('--k',String(k));const em=EM=17*k,n=stage.cells.length||6,acts=puzzle?.acts.length??6,hud=em*4.2;
  if(screen==='title'||screen==='end'){ // Girişte altı pencere süs olarak durur
    const cols=T?3:n>6?6:3,rows=Math.ceil(n/cols),top=T?(screen==='title'?$('logo').offsetHeight+em*1.6:hud):em*2.6,low=T?H-$('menu').offsetHeight-em*2:H*.93,wide=T?W:W*.48,u=Math.max(16,Math.min((low-top)/(rows*WIN.row+.1),wide/(cols*WIN.cell+.15)));cells(cols,rows,u,T?W/2:wide/2+em*.4,top+Math.max(0,(low-top-rows*WIN.row*u)/2));stage.plan={W,H,u,roof:T?em*1.2:em*1.8,wall:0,street:T?low+em:H*.95,ledge:0,pillar:0};stage.door={...stage.door,x:-9999,sign:false,clip:null};place();return;
  }
  if(!T){
    const left=W*.69,gap=em*.5,cw=Math.min((left-em*2.2-gap*(acts-1))/acts,em*8.6),ch=em*5.9;css.setProperty('--cw',cw+'px');css.setProperty('--ch',ch+'px');css.setProperty('--gap',gap+'px');css.setProperty('--pic',ch*.56+'px');css.setProperty('--cf',Math.min(cw/7.2,em*1.02)+'px');$('tray').style.gridTemplateColumns=`repeat(${acts},auto)`;px('tray',{left:em*.7,right:'auto'});
    const top=hud+em*.1,low=H-em*3.4-ch-em*1.3,cols=n>6?6:3,rows=n/cols,u=Math.min((low-top)/(rows*WIN.row+.08),(left-em)/(cols*WIN.cell+.12));cells(cols,rows,u,left/2,top+Math.max(0,(low-top-rows*WIN.row*u)/2));
    const street=low+em*.35,rx=left+(W-left)/2+em*.3,du=Math.min((W-left-em)/5.4,(street-top)/6.55);stage.plan={W,H,u,roof:hud*.98,wall:0,street,ledge:0,pillar:left+em*.3};Object.assign(stage.door,{x:rx,y:street,u:du,clip:null,sign:true});px('bubble',{left:rx,top:street-du*5.05});px('help',{left:left+em*.9,right:em*.6+'px',top:street+em*.55,bottom:'auto',width:'auto'});
  }else{
    const per=acts>6?4:3,gap=em*.35,cw=Math.min((W-em*1.8-gap*(per-1))/per,em*9),ch=clamp(H*.082,em*3.4,em*5.2);css.setProperty('--cw',cw+'px');css.setProperty('--ch',ch+'px');css.setProperty('--gap',gap+'px');css.setProperty('--pic',ch*.47+'px');css.setProperty('--cf',Math.min(cw/7,ch*.195,em*.9)+'px');$('tray').style.gridTemplateColumns=`repeat(${per},auto)`;const tw=per*cw+(per-1)*gap+em;px('tray',{left:(W-tw)/2,right:'auto'});
    const tray=ch*2+gap+em,street=H-em*2.6-tray-em*.7,strip=clamp(H*.14,em*5.6,em*9),top=hud+strip,cols=n>6?4:3,rows=n/cols,low=street-em*.2,u=Math.min((low-top)/(rows*WIN.row+.12),(W-em*.4)/(cols*WIN.cell+.06));cells(cols,rows,u,W/2,top+em*.25+Math.max(0,(low-top-rows*WIN.row*u)/2));
    const du=strip/3.05;stage.plan={W,H,u,roof:hud*.98,wall:0,street,ledge:top,pillar:0};Object.assign(stage.door,{x:Math.max(du*1.95,W*.2),y:top+du*2.05,u:du,clip:[hud*.98,top-u*.06] as [number,number],sign:false});px('bubble',{left:W*.66,top:hud+strip*.48});px('help',{left:em*.8,right:em*.8+'px',top:street+em*.9,bottom:'auto',width:'auto'});
  }
  place();
}
function cells(cols:number,rows:number,u:number,cx:number,top:number){stage.cells.forEach((c,i)=>{c.x=cx+(i%cols-(cols-1)/2)*WIN.cell*u;c.y=top+(WIN.top+Math.floor(i/cols)*WIN.row)*u;});}
function place(){const u=stage.plan.u;stage.cells.forEach((c,i)=>{const e=$('windows').children[i] as HTMLElement|undefined;if(!e)return;const w=(WIN.w+.3)*u,h=3.35*u;e.style.left=c.x-w/2+'px';e.style.top=c.y-WIN.h/2*u-.1*u+'px';e.style.width=w+'px';e.style.height=h+'px';const l=e.firstElementChild as HTMLElement;l.style.left=.1*u+'px';l.style.right=.1*u+'px';l.style.height=.74*u+'px';l.style.top=(WIN.h/2+.1+WIN.panel-.37)*u+'px';});}
/* ---- döngü ---- */
let before=0,slow=0,frames=0;
function frame(ms:number){
  requestAnimationFrame(frame);const wide=Math.min(.34,(ms-before)/1000||.016),dt=Math.min(.05,wide),t=ms/1000;before=ms;if(document.hidden)return;
  for(const f of [...tweens])f(wide);stage.step(dt);stage.cells.forEach((c,i)=>{c.blink-=dt;if(c.blink<-.14)c.blink=rnd(1.8,6);c.shake=Math.max(0,c.shake-dt*1.6);c.hop=party&&!calm?Math.abs(Math.sin(t*5+i)):Math.max(0,c.hop-dt*2.5);});stage.door.knock=Math.max(0,stage.door.knock-dt*1.5);
  if(party&&!calm&&Math.random()<dt*18)bit({kind:'paper',x:rnd(0,W),y:-10,vx:rnd(-20,20),vy:rnd(60,140),g:60,r:rnd(4,8),rot:rnd(0,6),vr:rnd(-4,4),life:5,color:PAPER[Math.floor(rnd(0,6))]});
  stage.draw(calm?0:t);if(friend)stage.portrait($<HTMLCanvasElement>('friend'),friend.look,audio.talking&&Math.sin(t*18)>0?'open':'laugh',calm?0:t);
  // Uzun süre perde kapanmazsa kapanacak pencereler parlar
  if(screen==='play'&&phase==='close'&&!busy&&!test){idle+=dt;if(idle>12&&!document.querySelector('.win.hint'))hint();}
  if(!store.low&&!test&&++frames>90){slow=Math.max(0,slow+(wide>.045?1:-1.2));if(slow>70){store.low=stage.low=true;keep();stage.forget();layout();}}
}
/* ---- yazılar ---- */
const small=(s:string)=>{const m=document.createElement('small');m.lang='tr';m.textContent=s;return m;};
function show(text:string,hot='',tr=''){const l=$('say'),i=hot?text.indexOf(hot):-1;if(i<0)l.replaceChildren(text);else{const e=document.createElement('em');e.textContent=hot;l.replaceChildren(text.slice(0,i),e,text.slice(i+hot.length));}if(tr)l.append(small(tr));}
function pic(a:Act){const e=document.createElement('span');e.className='pic';const k=pics.get(a);if(k&&pictures)pictures.show(e,k);else{e.textContent=a.en;e.classList.add('txt');}return e;}
const SPEAKER='<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path class="wave" d="M15 9a4 4 0 0 1 0 6M17.4 6.6a7.6 7.6 0 0 1 0 10.8"/></svg>';
function bubble(text:string,cls=''){const b=$('bubble');b.hidden=!text;b.className=cls;b.innerHTML=SPEAKER;b.append(text);b.style.animation='none';void b.offsetWidth;b.style.animation='';}
function mode(p:Phase){phase=p;idle=0;const b=$('board').classList;b.toggle('closing',p==='close');b.toggle('waiting',p!=='ask');$('help').classList.toggle('call',p==='help');$('help').classList.toggle('off',p==='ask'&&!asked.length);$('help').hidden=tall()&&p!=='help';$('tray').style.visibility=tall()&&p==='help'?'hidden':'';}
function hud(){
  $('prog').querySelector('i')!.style.width=round/Math.max(1,rounds)*100+'%';$('prog').querySelector('b')!.textContent=`Friend ${Math.min(round+1,rounds)} / ${rounds}`;$('teams').hidden=!store.teams;$('tries').hidden=store.teams;document.body.dataset.team=screen==='play'&&store.teams?(team?'blue':'red'):'';
  const s=starsOf(store.level,Math.max(1,asked.length),wrong),e=document.createElement('b');e.textContent='★'.repeat(s)+'☆'.repeat(3-s);$('tries').replaceChildren(`Questions: ${asked.length}`,e);
  document.querySelectorAll('#teams .team').forEach((x,i)=>{x.querySelector('i')!.textContent=String(points(found,i));x.classList.toggle('on',i===team);});
}
/* ---- sesler ---- */
/** Kapının arkasından hep aynı ses gelir: kız mı erkek mi, belli olmaz. */
const DOOR:Record<Sound,How>={clear:{rate:1.12},fast:{rate:2.15},low:{rate:1.05,low:true}};
const voice=(c:Child):How=>isShe(c.look)?{voice:'second',rate:1.08}:{rate:1.12};
/** Çocuk sevdiklerini tek tek söyler; söylenenin resmi parlar. */
async function tells(c:Child,mark:(i:number)=>void,first=false):Promise<boolean>{if(first&&!await audio.say(ME,voice(c)))return false;for(let i=0;i<c.likes.length;i++){mark(i);if(!await audio.say(likes(c.likes[i]),voice(c)))return false;await sleep(140);}mark(-1);return true;}
/* ---- bölüm ---- */
/** Kartın yazı boyu: uzun söz küçülür */
const fit=(en:string)=>{const l=Math.max(...en.split(' ').map(w=>w.length));return'act'+(en.length>16||l>9?' long':'')+(l>11?' huge':'');};
function build(p:Puzzle){
  stage.cells=p.kids.map((k,i):Cell=>({x:0,y:0,look:k.look,open:0,mouth:i%3===1?'smile':i%3?'laugh':'open',blink:rnd(1,5),shake:0,hop:0,tone:(i*5+round)%6}));stage.forget();
  $('windows').replaceChildren(...p.kids.map((k,i)=>{const b=document.createElement('button'),l=document.createElement('span');b.className='win';b.dataset.kid=String(i);b.setAttribute('aria-label',k.likes.map(a=>a.en).join(', '));l.className='loves';l.append(...k.likes.map(pic));b.append(l);b.onclick=()=>void tap(i);return b;}));
  $('tray').className=store.level==='read'?'read':'';$('tray').replaceChildren(...p.acts.map((a,i)=>{const b=document.createElement('button');b.className=fit(a.en);b.dataset.act=a.en;b.style.animationDelay=i*45+'ms';if(store.level!=='read')b.append(pic(a));b.append(a.en);b.onclick=()=>void question(a);return b;}));
}
const win=(i:number)=>$('windows').children[i] as HTMLElement,card=(a:Act)=>document.querySelector<HTMLElement>(`.act[data-act="${a.en}"]`)!;
const glow=(a:Act|null)=>puzzle?.kids.forEach((k,i)=>[...win(i).querySelectorAll('.pic')].forEach((e,j)=>e.classList.toggle('glow',!!a&&open[i]&&k.likes[j]===a)));
const hint=()=>{if(puzzle)for(const i of toClose(puzzle,open,asked))win(i).classList.add('hint');};
const turnLine=()=>team?'Blue team, your turn!':'Red team, your turn!';
function prompt(){show(asked.length?'Ask again!':WHO,'',asked.length?'Bir etkinlik seç, yeni soru sor.':'Bir etkinlik seç, soru sor.');}
/** Öğrenci sorar: "Do you like flying a kite?" */
async function question(a:Act){
  if(busy||phase!=='ask'||!puzzle||asked.some(x=>x.act===a))return;audio.unlock();const id=run;busy=true;now=a;audio.stop();audio.play('tap',.7);document.querySelectorAll('.act.hot').forEach(e=>e.classList.remove('hot'));card(a).classList.add('hot');bubble('');mode('');show(ask(a),a.en,a.tr);
  await audio.say(ask(a));if(id!==run)return;await sleep(250);if(id!==run)return;sound=mumbles.take();await answer(id);
}
async function answer(id:number){
  const a=answerOf(puzzle!,now!),line=a.yes?YES:NO;stage.door.knock=1;
  if(sound!=='clear'){bubble(sound==='fast'?'?!?!':'. . . ?','odd');await audio.say(line,DOOR[sound]);if(id!==run)return;show('Pardon?','',sound==='fast'?'Çok hızlı söyledi! Ne dersin?':'Çok kısık söyledi! Ne dersin?');mode('help');busy=false;return;}
  bubble(line,a.yes?'yes':'no');const said=audio.say(line,DOOR.clear);if(!asked.some(x=>x.act===a.act)){asked.push(a);const c=card(a.act).classList;c.add('used',a.yes?'yes':'not');audio.play(a.yes?'right':'pop',.4);}glow(now);hud();await said;if(id!==run)return;
  const l=toClose(puzzle!,open,asked);if(!l.length){await sleep(500);if(id===run)await next(id);return;}
  if(tall())show(ask(now!),now!.en,a.yes?'Bunu sevmeyenlerin perdesini kapat.':'Bunu sevenlerin perdesini kapat.');else show(`${ask(now!)} ${line}`,line,a.yes?'Bunu sevmeyenlerin perdesini kapat.':'Bunu sevenlerin perdesini kapat.');mode('close');busy=false;
}
/** "Slowly, please." çok hızlı cevabı, "Can you say that again, please?" kısık cevabı düzeltir. Cevap netse yalnız yeniden duyulur. */
async function help(which:'fast'|'low'){
  if(!puzzle||!now||busy||(phase!=='help'&&phase!=='close'&&phase!=='ask')||(phase!=='help'&&!asked.length))return;audio.unlock();const id=run,was=phase;busy=true;audio.stop();audio.play('tap',.7);$('help').classList.remove('call');const last=was==='ask'?asked[asked.length-1]:null;
  await audio.say(which==='fast'?SLOWLY:AGAIN);if(id!==run)return;await sleep(200);if(id!==run)return;
  if(was==='help'){if(sound===which){sound='clear';const r=document.querySelector(`[data-help=${which}]`)!.getBoundingClientRect();burst(r.left+r.width/2,r.top+r.height/2,10);}mode('');await answer(id);return;}
  const a=last??asked[asked.length-1],line=a.yes?YES:NO;bubble(line,a.yes?'yes':'no');stage.door.knock=1;await audio.say(line,{rate:which==='fast'?.86:1.12});if(id===run)busy=false;
}
/** Pencereye dokunuldu: cevaba uymayanın perdesi kapanır; soru sırasında çocuk sevdiklerini söyler. */
async function tap(i:number){
  if(!puzzle||busy||!open[i])return;audio.unlock();const id=run,c=stage.cells[i],k=puzzle.kids[i];
  if(phase==='ask'){c.hop=1;const l=win(i).querySelectorAll('.pic');void tells(k,j=>l.forEach((e,n)=>e.classList.toggle('glow',n===j)));return;}
  if(phase!=='close')return;idle=0;const need=toClose(puzzle,open,asked);
  if(!need.includes(i)){wrong++;misses++;c.shake=1;audio.play('boing',.6);const e=win(i);e.classList.remove('no');void e.offsetWidth;e.classList.add('no');hud();if(misses>1)hint();if(store.teams){team=team?0:1;hud();}return;}
  open[i]=false;win(i).classList.add('shut');win(i).classList.remove('hint');win(i).setAttribute('aria-disabled','true');audio.play('whoosh',.5,1.3);void tween(380,q=>{c.open=1-q;}).then(()=>{if(id===run)audio.play('pop',.35);});
  if(need.length===1){busy=true;audio.stop();await sleep(520);if(id===run)await next(id);}
}
async function next(id:number){
  glow(null);misses=0;document.querySelectorAll('.win.hint').forEach(e=>e.classList.remove('hint'));if(open.filter(Boolean).length===1){await reveal(id);return;}
  if(store.teams){team=team?0:1;hud();}card(now!).classList.remove('hot');bubble('');prompt();mode('ask');busy=false;
}
/** Tek pencere kaldı: kapı açılır, gizli arkadaş kendini tanıtır. */
async function reveal(id:number){
  busy=true;mode('found');bubble('');const c=puzzle!.kids[puzzle!.secret],stars=starsOf(store.level,asked.length,wrong);stage.door.look=c.look;found.push({child:c,stars,team,questions:asked.length});hud();show("It's you!",'','Buldun!');stage.door.knock=1;await sleep(500);if(id!==run)return;
  audio.play('win');const d=stage.door;void tween(700,q=>{d.open=q;});burst(d.x,Math.max(d.y-d.u*3,EM*7),26);for(const x of stage.cells)if(x.open>.5)x.hop=1;await sleep(1500);if(id!==run)return;
  friend=c;const l=$('loves');l.replaceChildren(...c.likes.map(a=>{const b=document.createElement('button'),t=document.createElement('span');t.textContent=likes(a);b.append(pic(a),t);b.onclick=()=>{audio.unlock();void audio.say(likes(a),voice(c));};return b;}));const p=$('score');p.className=store.teams?(team?'blue':'red'):'';p.textContent=store.teams?`${team?'Blue':'Red'} team +1`:'★'.repeat(stars)+'☆'.repeat(3-stars);
  $('next').textContent=round+1<rounds?'Next friend':'Finish';$('reveal').hidden=false;void tells(c,i=>[...l.children].forEach((e,n)=>e.classList.toggle('on',n===i)),true);$('next').onclick=()=>{audio.play('tap');audio.stop();done?.();};$('next').focus({preventScroll:true});
}
/* ---- oyun ---- */
async function start(){
  const id=++run;audio.unlock();audio.stop();screen='play';busy=true;party=false;friend=null;found=[];round=0;team=0;mumbles=new Mumbles();stage.bits=[];rounds=test&&query.has('rounds')?+query.get('rounds')!:store.long?SIZE[store.level].rounds:SHORT;const plan=planOf(store.level,rounds);
  for(const s of ['title','end','reveal'])$(s).hidden=true;for(const s of ['top','bottom','board'])$(s).hidden=false;$('board').className='';
  for(;round<rounds;round++){
    busy=true;puzzle=puzzleOf(store.level,plan[round]);open=puzzle.kids.map(()=>true);asked=[];now=null;wrong=misses=0;friend=null;$('reveal').hidden=true;Object.assign(stage.door,{open:0,look:null});bubble('');team=(round%2) as 0|1;build(puzzle);mode('');layout();hud();
    if(store.teams){show(turnLine());void audio.say(turnLine());}else{prompt();void audio.say(WHO);}
    stage.cells.forEach((c,i)=>setTimeout(()=>{if(id===run)void tween(420,q=>{c.open=q;});},i*60*fast));await sleep(700+stage.cells.length*60);if(id!==run)return;prompt();mode('ask');busy=false;await new Promise<void>(ok=>{done=ok;});done=null;if(id!==run)return;
  }
  void finish(id);
}
async function finish(id:number){
  screen='end';phase='';busy=true;friend=null;puzzle=null;for(const s of ['board','top','bottom','reveal'])$(s).hidden=true;document.body.dataset.team='';const a=points(found,0),b=points(found,1),line=!store.teams?'Well done!':a===b?"It's a draw!":a>b?'Red team wins!':'Blue team wins!',sum=found.reduce((s,f)=>s+f.stars,0);
  $('etitle').textContent=line;$('etitle').className=store.teams&&a!==b?(a>b?'red':'blue'):'';$('result').replaceChildren(...store.teams?(['red','blue'] as const).map((n,i)=>{const e=document.createElement('div');e.className='team '+n;const t=document.createElement('b'),p=document.createElement('i');t.textContent=i?'Blue':'Red';p.textContent=String(i?b:a);e.append(t,p);return e;}):[`${sum} / ${rounds*3} ★`]);
  $('line').textContent='Your secret friends';$('album').replaceChildren(...found.map(f=>{const e=document.createElement('button'),c=document.createElement('canvas'),s=document.createElement('span');c.width=210;c.height=240;stage.portrait(c,f.child.look,'laugh');s.append(...f.child.likes.map(pic));e.append(c,s);e.setAttribute('aria-label',f.child.likes.map(likes).join(' '));e.onclick=()=>{audio.unlock();document.querySelectorAll('#album .on').forEach(x=>x.classList.remove('on'));e.classList.add('on');void tells(f.child,i=>{$('line').textContent=i<0?'Your secret friends':likes(f.child.likes[i]);});};return e;}));
  $('end').hidden=false;stage.cells=[];layout();party=true;audio.play('win');await sleep(400);await audio.say(line);if(id===run)$('more').focus({preventScroll:true});
}
/* ---- giriş ---- */
function title(){
  run++;done=null;audio.stop();screen='title';phase='';busy=true;party=false;friend=null;puzzle=null;stage.bits=[];for(const s of ['board','top','bottom','end','reveal'])$(s).hidden=true;$('title').hidden=false;document.body.dataset.team='';
  const p=puzzleOf('six',planOf('six',1)[0]);round=0;open=p.kids.map(()=>true);build(p);$('board').className='deco';$('board').hidden=false;stage.cells=p.kids.map((k,i):Cell=>({x:0,y:0,look:k.look,open:1,mouth:i%2?'laugh':'open',blink:rnd(1,5),shake:0,hop:0,tone:i}));stage.forget();menu();layout();
}
function radio<T extends string>(host:string,list:readonly [T,string,string][],get:()=>T,set:(v:T)=>void){$(host).replaceChildren(...list.map(([v,en,t])=>{const b=document.createElement('button');b.setAttribute('role','radio');b.dataset.v=v;b.setAttribute('aria-checked',String(get()===v));b.append(en,small(t));b.onclick=()=>{set(v);audio.unlock();audio.play('tap');keep();menu();};return b;}));}
function menu(){
  radio<Level>('levels',[['six','6 friends','Kolay'],['twelve','12 friends','Zor'],['read','Read','12 çocuk, yazılı kart']],()=>store.level,v=>store.level=v);
  radio<'long'|'short'>('length',[['short','Short',`${SHORT} arkadaş bul`],['long','Long',`${SIZE[store.level].rounds} arkadaş bul`]],()=>store.long?'long':'short',v=>store.long=v==='long');
  radio<'1'|'2'>('players',[['1','1 player','Tek kişi'],['2','2 teams','İki takım']],()=>store.teams?'2':'1',v=>store.teams=v==='2');$('sound').dataset.level=String(store.sound);
}
$('play').onclick=$('more').onclick=()=>void start();$('home').onclick=$('exit').onclick=title;$('bubble').onclick=()=>{if(phase==='close'||phase==='ask')void help('low');};
document.querySelectorAll<HTMLButtonElement>('#help button').forEach(b=>{b.onclick=()=>void help(b.dataset.help as 'fast'|'low');});
$('sound').onclick=()=>{store.sound=((store.sound+2)%3) as 0|1|2;audio.unlock();audio.set(store.sound);keep();$('sound').dataset.level=String(store.sound);};
($('site') as HTMLAnchorElement).href=homeUrl(location.search||'?grade=4&unit=4');
$('stage').addEventListener('pointerdown',v=>{audio.unlock();if(screen!=='title')return;for(const c of stage.cells)if(Math.abs(v.clientX-c.x)<stage.plan.u&&Math.abs(v.clientY-c.y)<stage.plan.u*1.2){c.hop=1;audio.play('giggle',.7);}});
addEventListener('resize',()=>{layout();if(screen==='play')mode(phase);});addEventListener('contextmenu',e=>e.preventDefault());audio.set(store.sound);
/* ---- açılış ---- */
void(async()=>{
  $<HTMLImageElement>('logo').src=files.logo;requestAnimationFrame(frame);layout();
  const word=(a:Act):BankWord=>({id:a.id,en:a.word,tr:a.tr,type:'verb',group:'',approved:true,...a.emoji?{emoji:a.emoji}:{}});
  const all=async()=>{const list=ACTS.map(word);await Promise.all([stage.load(['house','roof','street','duo',...DOLLS],k=>{$('bar').style.width=k*100+'%';}),loadPictures([3,4].map(unit=>({grade:4,unit,words:list.filter(w=>w.id.startsWith(`g4u${unit}-`))}))).then(p=>{pictures=p;ACTS.forEach((a,i)=>pics.set(a,list[i].picture));}),...['400 20px Titan','700 20px Andika'].map(f=>document.fonts?.load?.(f).catch(()=>{}))]);};
  try{await all();}catch{$('loadnote').textContent='Resimler inmedi. Yeniden deneniyor…';await new Promise(r=>setTimeout(r,1500));try{await all();}catch{$('loadnote').textContent='Bağlantı yok. Sayfayı yenileyin.';return;}}
  await $<HTMLImageElement>('logo').decode?.().catch(()=>{});$('loading').hidden=true;title();audio.warm();
})();
if(test)Object.assign(window,{friend:{get state(){return{screen,phase,busy,round,rounds,team,level:store.level,open:[...open],asked:asked.map(a=>[a.act.en,a.yes]),now:now?.en??'',sound,wrong,secret:puzzle?.secret??-1,need:puzzle?toClose(puzzle,open,asked):[],kids:puzzle?.kids.map(k=>k.likes.map(a=>a.en))??[],acts:puzzle?.acts.map(a=>a.en)??[],found:found.map(f=>({stars:f.stars,team:f.team,questions:f.questions})),cells:stage.cells.map(c=>({x:c.x,y:c.y,open:c.open})),u:stage.plan.u};},set sound(v:Sound){mumbles.take=()=>v;},all:[...words.keys()],cls:fit}});
