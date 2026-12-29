import {QUICK,STOPS,Score,THINGS,ask,perStop,round,spots,word,type Ask,type Kind,type Level,type Stop} from './rules';
import {Loader,artUrl} from './assets';
import {Stage,type Box} from './stage';
import {CowboyAudio,type Clip} from './audio';
import {has3D,homeUrl,noGraphics} from '../../engine/world';
import info from './art/info.json';

const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const query=new URLSearchParams(location.search),test=query.has('test'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,fine=matchMedia('(hover:hover) and (pointer:fine)');
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,test?ms*.2:ms));
/* ---- ayarlar (yalnız bu cihazda; öğrenci bilgisi yok) ---- */
const store={level:1 as Level,players:1 as 1|2,moving:true,sound:2 as 0|1|2,quality:'auto' as 'auto'|'low',slow:false,best:{} as Record<string,number>};
try{Object.assign(store,JSON.parse(localStorage.getItem('cowboy-numbers')||'{}'));}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem('cowboy-numbers',JSON.stringify(store));}catch{/* gizli pencere */}};
if(/^[123]$/.test(query.get('level')??''))store.level=Number(query.get('level')) as Level;
const audio=new CowboyAudio();audio.level=store.sound;
type Screen='load'|'menu'|'play'|'result';
let stage:Stage,loader:Loader,screen:Screen='load',run=0,asks:Ask[]=[],at=0,tries=0,team=0,open=false,upAt=0,score=new Score(),layoutId='',shown='',idle=0,bestShown=0;
const teams=()=>store.players===2,TEAM=['Red team','Blue team'],SAY_TEAM=['Red team, your turn!','Blue team, your turn!'];
const PRAISE=['Yee-haw!','Great shot!','Bullseye!','Nice shooting!','You got it!','Sharp eyes!','Way to go!'],PLACE:Record<Stop,string>={town:'Welcome to Main Street!',canyon:'Next stop, Red Canyon!',ranch:'Last stop, Starlight Ranch!'},NAME:Record<Stop,string>={town:'Main Street',canyon:'Red Canyon',ranch:'Starlight Ranch'};
/* ---- şerif ---- */
type Pose='idle'|'talk'|'talk2'|'yeehaw'|'oops';
let talk=0;
const pose=(p:Pose)=>{const h=$<HTMLImageElement>('host'),u=artUrl(`host_${p}.webp`);if(h.src!==u)h.src=u;h.dataset.pose=p;};
async function speak(text:string,end:Pose='idle',mood?:Pose){
  clearInterval(talk);if(mood)pose(mood);else{let k=0;pose('talk');talk=window.setInterval(()=>pose(++k%2?'talk2':'talk'),190);}
  const id=run,mine=talk;await audio.say(text);if(id===run&&mine===talk){clearInterval(talk);pose(end);}
}
/* ---- ekranlar ---- */
function show(s:Screen){
  screen=s;document.body.dataset.screen=s;for(const id of ['load','menu','play','result'])$(id).hidden=id!==s;
  $('home').hidden=s==='play';$('leave').hidden=s!=='play';if(stage){stage.raise(s==='play');stage.motion=store.moving?[.25,.55,.85][store.level-1]:0;}
}
function menu(){
  run++;clearInterval(talk);audio.stop();open=false;stage?.clear();$('title').hidden=true;$('shade').className='';show('menu');
  const b=store.best[store.level];$('best').hidden=!b||teams();$('best').textContent=b?`Your best score: ${b}`:'';
  if(stage&&stage.stop!=='town')void travel('town',run,true);
}
function sync(){
  for(const [n,v] of [['level',store.level],['players',store.players]] as const)document.querySelector<HTMLInputElement>(`input[name=${n}][value="${v}"]`)!.checked=true;
  $<HTMLInputElement>('moving').checked=store.moving;$<HTMLInputElement>('low').checked=store.quality==='low'||store.slow;
  $('sound').dataset.level=String(store.sound);$('sound').setAttribute('aria-label','Sound: '+['off','no music','all on'][store.sound]);
}
/* ---- tabela ---- */
const el=(tag:string,cls='',text='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
function board(a:Ask){
  const big=$('big'),b=$('board');b.className='';b.dataset.kind=a.kind;$('text').textContent=a.text;big.className='';big.replaceChildren();
  if(a.count){const i=THINGS.findIndex(t=>t.pic===a.count!.pic),cols=a.count.n>10?10:Math.min(5,a.count.n);big.className='things';big.style.setProperty('--cols',String(cols));big.style.setProperty('--rows',String(Math.ceil(a.count.n/cols)));
    for(let k=0;k<a.count.n;k++){const s=el('i');s.style.backgroundPosition=`${i%info.cols/(info.cols-1)*100}% ${Math.floor(i/info.cols)/(info.rows-1)*100}%`;s.style.animationDelay=k*24+'ms';big.append(s);}}
  else if(a.row){big.className='row';big.append(...a.row.map(x=>el('span',x===null?'hole':'',x===null?'?':String(x))));}
  else if(a.big){big.className=/\d/.test(a.big)?'digits':'words';big.textContent=a.big;}
  // Ses kapalıysa duyulacak sayı yazıyla verilir.
  else if(a.kind==='hear'&&!store.sound){$('text').textContent='Hit the number!';big.className='words';big.textContent=word(a.values[a.answer]);}
  else if(a.kind==='hear'){big.className='ear';big.innerHTML='<svg viewBox="0 0 48 48"><path class="fill" d="M8 19v10h7l10 8V11L15 19z"/><path d="M31 18q4 6 0 12M36 13q8 11 0 22"/></svg>';}
  big.hidden=!big.childNodes.length;
}
function answer(a:Ask,good:boolean){const b=$('board');b.className=good?'good':'bad';$('text').textContent=good?'':'Here is the answer.';const g=$('big');g.hidden=false;g.className=/[a-z]{3}/.test(a.done)||a.done.length>16?'words':'digits';g.textContent=a.done;}
function track(){
  $('stars').replaceChildren(...asks.map((_,i)=>el('li',score.stars[i]??(i===at&&screen==='play'?'now':''))));
  $('teams').hidden=!teams();$('score').hidden=teams();
  document.querySelectorAll('#teams .team').forEach((t,i)=>{t.classList.toggle('on',i===team);t.querySelector('output')!.textContent=String(score.points[i]);});
  const s=$('streak');s.hidden=score.streak<2;s.textContent=`${score.streak} in a row!`;
}
/** Puan sayacı yavaşça artar. */
function count(){const goal=score.points[0];if(bestShown<goal)bestShown=Math.min(goal,bestShown+Math.max(1,Math.ceil((goal-bestShown)*.14)));else bestShown=goal;const t=String(bestShown);if(shown!==t){shown=t;$('points').textContent=t;}}
function float(x:number,y:number,text:string,cls:string){const f=el('b',cls,text);f.style.left=x+'px';f.style.top=y+'px';$('floats').append(f);setTimeout(()=>f.remove(),1400);}
/** Hedeflerin altına girmemesi gereken parçalar; şerifin resminin yanları boştur. Tabelanın iniş hareketi hesaba katılmaz. */
function blocks():Box[]{
  const b=$('board').getBoundingClientRect(),y=b.top-($('board').offsetTop),box=(id:string,cut=0)=>{const q=$(id).getBoundingClientRect();return{left:q.left+q.width*cut,right:q.right-q.width*cut,bottom:q.bottom-y};};
  return [box('board'),box('host',.16),box('again-say')];
}
/* ---- oyun ---- */
async function travel(s:Stop,id:number,quiet=false){
  const shade=$('shade');shade.className='on';await sleep(calm?50:420);
  try{await stage.loadStop(s,loader);}catch(e){console.error(e);}
  if(id!==run)return;if(stage.hasStop(s))stage.setStop(s);audio.setNight(s==='ranch');await sleep(80);if(id!==run)return;shade.className='';
  if(!quiet)await sleep(calm?0:260);
}
async function begin(){
  const id=++run;audio.unlock();audio.play('cock');asks=round(store.level,teams(),test?seeded(Number(query.get('test'))||1):Math.random);at=0;team=0;score=new Score();bestShown=0;layoutId='';
  audio.prepare([...asks.slice(0,5).map(a=>a.say),...PRAISE]);show('play');track();board(asks[0]);$('board').classList.add('away');pose('idle');
  if(stage.stop!=='town')await travel('town',id);if(id!==run)return;await arrive('town',id,true);if(id!==run)return;void next(id);
}
async function arrive(s:Stop,id:number,first=false){
  const t=$('title');t.replaceChildren(el('small','',`Stop ${STOPS.indexOf(s)+1} of ${STOPS.length}`),el('b','',NAME[s]));t.hidden=false;audio.play('stop',.8);
  const after=STOPS[STOPS.indexOf(s)+1];if(after)void stage.loadStop(after,loader).catch(()=>{});
  if(first){await audio.say('Howdy, partner!');if(id!==run)return;}await audio.say(PLACE[s]);if(id!==run)return;await sleep(250);t.hidden=true;
}
async function next(id:number){
  const a=asks[at],stop=STOPS[Math.floor(at/perStop(teams()))];
  if(stage.stop!==stop&&stage.hasStop(stop)||at&&at%perStop(teams())===0){$('board').classList.add('away');await travel(stop,id);if(id!==run)return;await arrive(stop,id);if(id!==run)return;}
  tries=0;team=teams()?at%2:0;track();board(a);audio.prepare([a.say,`That's ${word(a.values[0])}.`,`That's ${word(a.values[1])}.`,`That's ${word(a.values[2])}.`,...asks.slice(at+1,at+3).map(x=>x.say)]);
  const l=spots(stage.tall,layoutId,Math.random,a.kind==='count');layoutId=l.id;stage.present(l.list,a.labels,blocks());audio.play('up',.9);
  if(teams()){float(innerWidth/2,innerHeight*.5,`${TEAM[team]}!`,'turn '+['red','blue'][team]);await audio.say(SAY_TEAM[team]);if(id!==run)return;}
  open=true;upAt=performance.now()+500;idle=0;await speak(a.say);
}
function hear(){const a=asks[at];if(screen==='play'&&open&&a)void speak(a.say);}
function shoot(x:number,y:number){
  if(screen!=='play'||!stage)return;stage.aim(x,y);audio.unlock();if(!open)return;
  const i=stage.at(x,y),pan=(x/innerWidth-.5)*1.2;stage.fire();audio.play('shot',.95,.96+Math.random()*.08,pan*.4);buzz(18);
  if(i<0){audio.play('miss',.45,.9+Math.random()*.25,pan);stage.puff(x,y);return;}
  const a=asks[at];idle=0;if(i===a.answer)void right(i,x,y);else void wrong(i,x,y);
}
const buzz=(ms:number)=>{try{if(!fine.matches)navigator.vibrate?.(ms);}catch{/* desteklenmiyor */}};
async function right(i:number,x:number,y:number){
  const id=run,a=asks[at],s=stage.screen(i);open=false;stage.smash(i,x,y);const p=score.hit(team,tries,(performance.now()-upAt)/1000),star=score.stars[at],pan=(x/innerWidth-.5)*1.2;
  audio.play('smash',.9,1,pan);setTimeout(()=>audio.play(star==='gold'?'star':'silver',.7),120);float(s.x,s.y,`+${p}`,star);track();answer(a,true);await sleep(140);if(id!==run)return;stage.clear();
  const cheer=star==='gold'&&(score.streak%3===1||Math.random()<.4);if(cheer)await speak(PRAISE[Math.floor(Math.random()*PRAISE.length)],'idle','yeehaw');else pose('yeehaw');if(id!==run)return;
  await speak(`That's ${word(a.values[a.answer])}.`,'idle',cheer?undefined:'yeehaw');if(id!==run)return;await sleep(420);if(id!==run)return;
  at++;if(at<asks.length)void next(id);else void finish(id);
}
async function wrong(i:number,x:number,y:number){
  const id=run,a=asks[at],s=stage.screen(i),n=a.values[i];open=false;tries++;score.miss(a.values[a.answer]);stage.spinAway(i,x,y);audio.play('clang',.7,1,(x/innerWidth-.5));audio.play('spin',.7);setTimeout(()=>audio.play('wrong',.6),220);
  float(s.x,s.y,String(n),'no');track();$('board').classList.add('shake');setTimeout(()=>$('board').classList.remove('shake'),500);
  await speak(`That's ${word(n)}.`,'oops','oops');if(id!==run)return;
  if(teams()&&tries===1){team=1-team;track();float(innerWidth/2,innerHeight*.5,`${TEAM[team]}!`,'turn '+['red','blue'][team]);await audio.say(SAY_TEAM[team]);if(id!==run)return;}
  if(tries>=2)stage.hint(a.answer);open=true;upAt=performance.now();
  if(a.kind==='hear')await speak(a.say);else await speak('Try again!');
}
async function finish(id:number){
  await sleep(300);if(id!==run)return;show('result');audio.play('win');const p=score.points;
  const two=teams(),rank=['a deputy','a sheriff','a sharpshooter'][score.rank],line=two?(p[0]===p[1]?"It's a draw!":`${TEAM[p[0]>p[1]?0:1]} wins!`):`You are ${rank}!`;
  $('rank').textContent=line;$<HTMLImageElement>('badge').src=artUrl('badge.webp');$('badge').dataset.rank=String(two?2:score.rank);
  $('final').textContent=two?`Red ${p[0]}, Blue ${p[1]}`:`${p[0]} points, ${score.gold} of ${asks.length} with the first shot`;
  const old=store.best[store.level]??0;$('record').hidden=two||p[0]<=old;if(!two&&p[0]>old){store.best[store.level]=p[0];keep();}
  const l=score.missed.slice(0,8);$('practise').hidden=!l.length;
  $('numbers').replaceChildren(...l.map(n=>{const li=el('li'),b=el('button','') as HTMLButtonElement;b.type='button';b.append(el('b','',String(n)),el('span','',word(n)));b.onclick=()=>{audio.unlock();void audio.say(`That's ${word(n)}.`);};li.append(b);return li;}));
  setTimeout(()=>{if(id===run)void audio.say(line);},900);
}
function seeded(s:number){return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
/* ---- kumanda ---- */
const view=$<HTMLCanvasElement>('view'),cross=$('cross');
const point=(e:PointerEvent)=>{cross.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;stage?.aim(e.clientX,e.clientY);};
addEventListener('pointermove',e=>{if(e.pointerType!=='touch'||screen==='play')point(e);});
view.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();point(e);cross.classList.remove('shot');void cross.offsetWidth;cross.classList.add('shot');shoot(e.clientX,e.clientY);});
view.addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('keydown',e=>{
  if(screen!=='play'||e.repeat)return;if(e.key===' '||e.key==='Enter'){if((e.target as HTMLElement).tagName!=='BUTTON'){e.preventDefault();hear();}return;}
  // 1, 2, 3: soldan sağa hedefler
  const k=Number(e.key)-1;if(k>=0&&k<3){const t=stage.targets[k];if(t?.state==='up'&&t.show>.5){const s=stage.screen(k);shoot(s.x,s.y);}}
});
const tap=(c:Clip='tap')=>{audio.unlock();audio.play(c,.7);};
$('sign').addEventListener('submit',e=>{e.preventDefault();void begin();});
$('sign').addEventListener('change',()=>{
  store.level=Number(document.querySelector<HTMLInputElement>('input[name=level]:checked')!.value) as Level;store.players=Number(document.querySelector<HTMLInputElement>('input[name=players]:checked')!.value) as 1|2;store.moving=$<HTMLInputElement>('moving').checked;
  const low=$<HTMLInputElement>('low').checked;if(low!==(stage.quality==='low')){store.quality=low?'low':'auto';store.slow=false;stage.setQuality(low?'low':'high');}keep();tap();const b=store.best[store.level];$('best').hidden=!b||teams();$('best').textContent=b?`Your best score: ${b}`:'';
});
$('again-say').onclick=()=>{audio.unlock();hear();};$('again').onclick=()=>{tap();void begin();};$('to-menu').onclick=$('leave').onclick=()=>{tap();menu();};
$('sound').onclick=()=>{store.sound=((store.sound+2)%3) as 0|1|2;keep();audio.unlock();audio.set(store.sound);sync();tap();if(!store.sound&&screen==='play'&&$('big').className==='ear')board(asks[at]);};
($('home') as HTMLAnchorElement).href=homeUrl(location.search||'?world=1');
/* ---- döngü ---- */
let before=0,slow=0,frames=0;
function frame(ms:number){
  requestAnimationFrame(frame);const dt=Math.min(.05,(ms-before)/1000||.016),real=(ms-before)/1000;before=ms;if(document.hidden)return;stage.frame(dt);if(screen==='play'){count();if(open){idle+=dt;if(idle>14){idle=0;hear();}}}
  // Oyun ilk saniyelerden sonra sürekli yavaşsa hızlı görüntüye geçilir ve cihazda hatırlanır.
  if(stage.quality==='high'&&!test&&++frames>120){slow=Math.max(0,slow+(real>.042?1:-1.2));if(slow>80){store.slow=true;keep();stage.setQuality('low');sync();}}
}
async function boot(){
  $<HTMLImageElement>('logo').src=artUrl('logo.webp');$<HTMLImageElement>('menu-host').src=artUrl('host_talk.webp');document.documentElement.style.setProperty('--board',`url("${artUrl('board.webp')}")`);document.documentElement.style.setProperty('--things',`url("${artUrl('things.webp')}")`);document.documentElement.style.setProperty('--star',`url("${artUrl('star.webp')}")`);
  document.documentElement.style.setProperty('--sheet',`${info.cols*100}% ${info.rows*100}%`);
  stage=new Stage(view);stage.calm=calm;stage.quality=store.quality==='low'||store.slow||query.get('quality')==='low'?'low':'high';loader=new Loader(stage.scene,x=>{$('bar').style.width=Math.round(x*100)+'%';});
  await Promise.all([document.fonts.load("400 40px Rye",'0123'),document.fonts.load("700 40px 'Cowboy Slab'",'seven')]).catch(()=>{});
  await stage.load(loader,'town',info.covers as unknown as Record<Stop,[number,number]>);sync();show('menu');requestAnimationFrame(frame);stage.onresize=()=>{if(open)stage.arrange(blocks());};
  for(const p of ['idle','talk','talk2','yeehaw','oops'])new Image().src=artUrl(`host_${p}.webp`);
  if(test)(window as unknown as {cowboy:unknown}).cowboy={get stage(){return stage;},get ask(){return asks[at];},get at(){return at;},get open(){return open;},get score(){return score;},shoot,shot(k:number){const s=stage.screen(k);shoot(s.x,s.y);},travel:(s:Stop)=>travel(s,run,true),QUICK,
    /** Bir soruyu yerleştirir ve hedeflerin gezinirken neyle çakıştığını söyler. */
    fit(kind:Kind,level:Level,seed:number,how:string){
      const a=ask(kind,level,seeded(seed)),out:string[]=[];board(a);$('board').style.transition='none';stage.motion=.85;const list=[...how].map((c,i)=>({how:c==='p'?'pop' as const:'hang' as const,x:(stage.tall?1.36:2.9)*(i-1)}));
      stage.present(list,a.labels,blocks());for(const t of stage.targets){t.wait=0;t.show=1;t.vel=0;}
      for(let k=0;k<6;k++){for(let n=0;n<34;n++)stage.step(.05);const c=[0,1,2].map(i=>stage.screen(i)),b=blocks();
        c.forEach((p,i)=>{if(p.x-p.r<0||p.x+p.r>innerWidth)out.push(`${kind}: ${i} ekran dışında`);for(const [j,q] of b.entries()){const dx=Math.max(q.left-p.x,0,p.x-q.right);if(dx<p.r&&p.y-Math.sqrt(p.r*p.r-dx*dx)<q.bottom)out.push(`${kind}: ${i} ${['tabela','şerif','düğme'][j]} altında`);}
          for(let j=0;j<i;j++)if(Math.hypot(p.x-c[j].x,p.y-c[j].y)<p.r+c[j].r)out.push(`${kind}: ${j} ile ${i} çakışıyor`);});}
      return {out:[...new Set(out)],size:stage.targets[0].k};
    }};
}
boot().catch(e=>{console.error(e);for(const id of ['load','menu','play','result'])$(id).hidden=true;$('sorry').hidden=false;if(!has3D())noGraphics(document.querySelector<HTMLElement>('#sorry p')!);});
