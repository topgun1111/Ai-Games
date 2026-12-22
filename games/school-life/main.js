import {routes,lesson,shuffle} from './lesson'
import {flat} from './flat'
import {PACES,LANE,answerStars,buildRide,hop,makePuzzle,medal,move,multiplier,nearest,newPlayer,pickMissions,puzzleView,quickStars,requeue,rideType,stepRide} from './rules'
import * as audio from './audio'
const $=id=>document.getElementById(id)
const canvas=$('scene'),panel=$('panel'),{play}=audio
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches

// ---- Görüntü: 3D sahne arka planda yüklenir, menü hemen açılır ----
let level='high',slow=0
let view={resize(){},draw(){},burst(){},bump(){},land(){}}
function plain(error){
 console.warn('Using 2D mode',error)
 view=flat($('scene'));$('quality').textContent='2D';$('quality').disabled=true;resize()
}
const resize=()=>view.resize(level)
const gl=document.createElement('canvas'),probe=gl.getContext('webgl2')||gl.getContext('webgl')
if(!probe)plain('no WebGL')
else{
 probe.getExtension('WEBGL_lose_context')?.loseContext()
 import('./world').then(m=>{view=m.world(canvas);resize()}).catch(plain)
}
addEventListener('resize',resize)
$('quality').onclick=()=>{
 const q=$('quality')
 q.textContent=({Auto:'Low',Low:'High',High:'Auto'})[q.textContent]
 level=q.textContent==='Low'?'low':'high';slow=0;resize()
}

// ---- Ses ----
const synth=window.speechSynthesis
let quiet=0
function speak(s){
 synth?.cancel()
 if(!audio.audible()||!synth||!s)return
 const u=new SpeechSynthesisUtterance(s);u.lang='en-GB';u.rate=.85
 // Bazı Android tarayıcılar bitiş olayını göndermez; zamanlayıcı müziği geri açar.
 const end=()=>{clearTimeout(quiet);audio.duck(false)}
 u.onstart=()=>{audio.duck(true);clearTimeout(quiet);quiet=setTimeout(end,1200+s.length*110)}
 u.onend=u.onerror=end;synth.speak(u)
}
$('audio').onclick=()=>{
 audio.unlock()
 const m=audio.cycle(),b=$('audio')
 b.textContent=['×♫','FX','♫'][m];b.title=['Sound off','Effects only','Music and effects'][m]
 if(m)play('star',2);else synth?.cancel()
}
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=async()=>{try{await(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}catch{$('full').hidden=true}}

// ---- Menü ----
routes.forEach((name,i)=>$('route').add(new Option(name+' · '+lesson(i).length,i)))
for(const [k,p] of Object.entries(PACES))$('pace').add(new Option((k==='quiz'?'':'Speed: ')+p.name,k))
$('pace').value=calm?'quiz':'fast'

// ---- Oyun durumu ----
let mode='home',deck=[],index=0,total=0,done=0,stars=0,first=0,tries=0,focus=1,elapsed=0,asked=0
let route=0,pace='fast',streak=0,bestStreak=0,nitro=0,rides=0,ride=null,chain=0,chainTime=0,nudge=0,last=false
let missions=[],stats={},missed=[],wrongLane=-1
const best={} // Yalnız bu oturumda tutulur; öğrenci verisi kaydedilmez.
let p=newPlayer()
const state={x:0,y:0,distance:0,turn:0,t:0,items:[],angle:Math.PI-.28,gates:null,speed:0,fx:{},calm}
const drives=()=>pace!=='quiz'
const buttons=[0,1,2].map(i=>{
 const b=document.createElement('button');$('choices').append(b)
 b.onclick=e=>{
  if(mode==='ride'){if(!e.detail)steer(i);return} // dokunma, aşağıdaki pointer kodunda işlenir
  if(e.detail&&downMode==='ride')return // sürüşten kalan dokunuş cevap sayılmasın
  select(i)
 }
 return b
})

function hud(){
 $('badge').innerHTML='<b>★ '+stars+'</b> '+done+' / '+total
 $('track').firstElementChild.style.width=100*done/total+'%'
 const m=multiplier(streak)
 $('combo').textContent=streak>1?streak+' in a row'+(m>1?' • ×'+m:''):'';$('combo').className='x'+m
 $('nitro').firstElementChild.style.width=nitro+'%';$('nitro').classList.toggle('full',nitro>=100)
}
function powers(){
 const list=[]
 if(p.turbo)list.push('TURBO ×2')
 if(p.shield)list.push('Shield')
 if(p.magnet)list.push('Magnet '+Math.ceil(p.magnet))
 if(p.double)list.push('Stars ×2 '+Math.ceil(p.double))
 const s=list.join('  •  ')
 if($('powers').textContent!==s)$('powers').textContent=s
}
function pop(text,kind=''){
 const e=document.createElement('div');e.textContent=text;e.className=kind
 const box=$('pops');while(box.children.length>2)box.firstChild.remove()
 box.append(e);setTimeout(()=>e.remove(),1300)
}
function add(n){
 const k=n*(mode==='ride'&&(p.double||p.turbo)?2:1)
 stars+=k;hud();return k
}
function charge(n){nitro=Math.max(0,Math.min(100,nitro+n));hud()}
function count(stat,n=1,top=false){
 stats[stat]=top?Math.max(stats[stat]||0,n):(stats[stat]||0)+n
 for(const m of missions)if(!m.done&&m.stat===stat&&stats[stat]>=m.goal){
  m.done=true;stars+=10;hud();play('mission');pop('Mission: '+m.text+'  +10 ★','mission')
 }
}

// ---- Soru ----
function question(){
 const card=deck[index]
 mode='ask';elapsed=asked=0;tries=0;focus=1;wrongLane=-1;ride=null;state.items=[];p.turbo=false;p.target=0;p.stun=p.boost=0
 state.gates=drives()?{z:index?62:44,open:[false,false,false],shut:[false,false,false]}:null
 hud();powers()
 $('topic').textContent=card.again?'Second chance • +5 ★':card.topic
 $('question').className=card.again?'again':''
 $('prompt').textContent=card.q
 $('listen').hidden=!card.voice||!synth
 $('listen').onclick=()=>speak(card.voice)
 $('status').textContent='Choose a gate • 1   2   3'
 $('choices').className=''
 if($('choices').contains(document.activeElement))document.activeElement.blur()
 buttons.forEach((b,i)=>{
  b.removeAttribute('aria-label');b.disabled=false;b.className='';b.innerHTML='<i>'+(i+1)+'</i>'
  b.append(document.createTextNode(card.choices[i]))
 })
 speak(card.voice)
}
function start(){
 audio.unlock();play('click')
 route=Number($('route').value);pace=$('pace').value;deck=lesson(route);total=deck.length
 index=stars=first=done=streak=bestStreak=nitro=rides=chain=0;last=false;stats={};missed=[]
 missions=drives()?pickMissions(total,Math.random,routes[route]!=='Celebrations'):[]
 p=newPlayer();state.angle=0;state.x=0
 $('home').hidden=true;$('game').hidden=$('pause').hidden=false;$('game').classList.toggle('quiz',!drives())
 document.activeElement?.blur();$('pops').textContent=''
 if(missions.length)setTimeout(()=>mode==='ask'&&pop('Mission: '+missions[0].text,'mission'),900)
 question()
}
$('start').onclick=start
function select(i){
 if(panel.open||mode!=='ask'||buttons[i].disabled||(drives()&&asked<.2))return
 const a=deck[index],ok=a.choices[i]===a.answer
 focus=i;buttons.forEach(b=>b.classList.remove('focus'))
 if(!ok){
  play('wrong');buttons[i].className='bad';buttons[i].disabled=true
  if(!tries&&!a.again){missed.push(a);requeue(deck,index)}
  tries++;streak=0;charge(-10)
  if(state.gates)state.gates.shut[i]=true
  if(!calm){view.bump();p.target=(i-1)*1.4;nudge=.2}
  do{focus=(focus+1)%3}while(buttons[focus].disabled)
  $('status').textContent='Try again!';return
 }
 buttons[i].className='right'
 let won
 if(a.again)won=add(tries?1:5)
 else{
  done++
  if(!tries){first++;streak++;bestStreak=Math.max(bestStreak,streak);count('streak',streak,true)}
  const quick=quickStars(asked,a.q.length+a.choices.join('').length)
  won=add(answerStars(quick,tries,streak))
  if(!tries){charge(12+quick*2);if(quick===3)count('quick')}
  if(!tries&&quick===3)pop('Quick!  +'+won+' ★','good')
 }
 if(!tries&&multiplier(streak)>multiplier(streak-1)&&!a.again)pop('Combo ×'+multiplier(streak)+'!','combo')
 if(a.again&&!tries){missed=missed.filter(m=>m.q!==a.q);pop('Word saved!  +'+won+' ★','good')}
 $('status').textContent='Well done!  +'+won+' ★'
 play('correct',tries?0:streak);hud();speak(a.say)
 p.target=(i-1)*LANE;elapsed=0
 if(drives()){mode='dash';play('dash')}else mode='correct'
}

// ---- Sürüş ----
function begin(){
 const card=deck[index],lane=p.target,turbo=nitro>=100&&!last
 let type=last?'rush':rideType(rides),puzzle=null
 if(turbo)type='mix'
 if(type==='puzzle'){
  // Çeldirici kelimeler yalnız bu ünitenin cümlelerinden gelir.
  puzzle=makePuzzle(card,shuffle(deck).filter(c=>c.topic==='Let’s talk').flatMap(c=>/[çğıöşü]/i.test(c.say)?[]:c.say.split(' ')))
  if(!puzzle)type='mix'
 }
 rides++;slips.clear()
 let base=PACES[pace].speed*(1+Math.min(.25,streak*.025))
 if(turbo){base*=1.35;nitro=0;p.turbo=true;play('turbo');pop('TURBO TIME!','turbo')}
 if(puzzle)base=PACES[pace].speed
 ride=buildRide(type,{speed:base,pace,lane,puzzle,boxes:!puzzle&&rides>1&&Math.random()<.5})
 state.items=ride.items;mode='ride';elapsed=0;chain=0
 $('choices').className=puzzle?.mode==='words'?'drive words':'drive';$('listen').hidden=true;$('question').className=puzzle?'puzzle':''
 buttons.forEach(b=>{b.className='';b.disabled=false})
 if(puzzle){$('topic').textContent=puzzle.mode==='letters'?'Spell the word!':'Build the sentence!';spell()}
 else{
  $('topic').textContent=last?'Last lap • star rain!':type==='rush'?'Star rain!':type==='jump'?'Jump!':card.topic
  $('prompt').textContent=card.q+(card.topic==='Let’s talk'&&card.say===card.answer?'  →  ':'  =  ')+card.answer
 }
 $('status').textContent=puzzle?'Drive into the missing '+(puzzle.mode==='letters'?'letter':'word'):rides<4||type==='jump'?'◀ ▶ change lane  •  tap your lane to jump':''
 shown='';labels();hud()
}
function spell(){
 const z=ride.puzzle,v=puzzleView(z),box=$('prompt');box.textContent=''
 let now=true
 v.forEach((s,i)=>{
  const e=document.createElement('span')
  if(s===null){e.className=now?'gap now':'gap';e.textContent=now?'?':z.mode==='letters'?'_':'____';now=false}
  else{e.textContent=s;const k=z.gaps.indexOf(i);if(k>=0)e.className=slips.has(k)?'slip':'got'}
  box.append(e)
  if(z.mode==='words'&&i<v.length-1)box.append(' ')
 })
}
let shown='',slips=new Set()
function labels(){
 const row=ride.puzzle&&ride.items.filter(i=>i.kind==='tile'&&i.row===ride.puzzle.filled&&!i.hit)
 const at=nearest(p.target),key=at+'|'+(row?.length?ride.puzzle.filled:'-')
 if(key===shown)return
 shown=key
 buttons.forEach((b,i)=>{
  const t=row?.find(o=>o.lane===i)
  b.textContent=t?t.text:i===at?'⤒ Jump':i<at?'◀':'▶'
  b.setAttribute('aria-label',(i===at?'Jump':['Left lane','Middle lane','Right lane'][i])+(t?': '+t.text:''))
  b.classList.toggle('here',i===at)
 })
}
function jump(){if(mode==='ride'&&hop(p,ride.base)){play('jump');count('jumps')}}
function steer(i){
 if(mode!=='ride'||panel.open)return
 if(nearest(p.target)===i){jump();return}
 p.target=(i-1)*LANE;play('lane');labels()
}
const shift=n=>{const i=nearest(p.target)+n;if(i>=0&&i<3)steer(i)}
function event(e){
 const i=e.item,at=i?[p.x,p.y+1,1]:[0,0,0]
 switch(e.type){
  case 'star':play('star',chain++);chainTime=.7;add(1);charge(1.3);view.burst(...at,3,0,.5);break
  case 'gem':play('gem');add(5);charge(5);count('gems');view.burst(...at,9,2,.8);pop('Diamond!','good');break
  case 'jackpot':play('jackpot');add(15);count('boxes');view.burst(...at,24);pop('Jackpot!  +15 ★','good');break
  case 'power':play(e.power);count('boxes');view.burst(...at,18);pop(({magnet:'Star magnet!',shield:'Shield!',double:'Double stars!'})[e.power],'combo');break
  case 'pad':play('pad');view.burst(p.x,.3,-1,6,2);break
  case 'ramp':play('ramp');pop('Fly!','combo');break
  case 'land':play('land');view.land();view.burst(p.x,.1,0,4,3,.5);break
  case 'smash':play('smash');add(2);count('smash');view.burst(i.x,.8,.8,12,4);break
  case 'saved':play('saved');view.burst(...at,16,2);pop('Shield saved you!','good');break
  case 'bump':case 'splash':
   play(e.type);view.bump();view.burst(i.x,.7,.8,10,e.type==='splash'?2:4);charge(-8)
   {const lost=Math.min(3,stars);stars-=lost;hud();pop(lost?'Oops!  −'+lost+' ★':'Oops!','bad')};break
  case 'tile':
   if(!e.ok)slips.add(i.row)
   spell()
   if(e.ok){play('tile',i.row);add(3);charge(4);view.burst(i.x,1.4,.5,14)}
   else{play('wrong');pop(ride.puzzle.options[i.row][0],'bad')}
   if(ride.puzzle.filled===ride.puzzle.options.length){
    speak(ride.puzzle.say);count('puzzles')
    if(!ride.puzzle.wrong){pop((ride.puzzle.mode==='letters'?'Super speller!':'Great sentence!')+'  +'+add(10)+' ★','good');play('perfect')}
   }
 }
}
function endRide(){
 if(ride.stars&&ride.got===ride.stars&&!ride.hits&&!ride.puzzle){
  count('perfect');pop('Perfect drive!  +'+add(10)+' ★','good');play('perfect')
 }
 advance()
}
function advance(){
 if(last){finish();return}
 if(++index<deck.length){question();return}
 index=deck.length-1
 if(drives()){last=true;begin()}else finish()
}
function silence(){synth?.cancel();audio.duck(false);audio.setMood(0);audio.engine(0,0)}
function finish(){
 mode='done';silence();play('finish')
 state.items=[];state.gates=null;p.turbo=false;p.v=0
 const key=route+pace,old=best[key]||0,m=medal(first,total);best[key]=Math.max(old,stars)
 panel.querySelector('h2').textContent='Tour complete!'
 const lines=[({gold:'🥇 Gold medal!',silver:'🥈 Silver medal!',bronze:'🥉 Bronze medal!'})[m],'★ '+stars+' stars'+(old&&stars>old?' • new best!':old?' • best '+best[key]:''),first+' / '+total+' correct on the first try','Longest streak: '+bestStreak]
 if(missions.length)lines.push('',...missions.map(x=>(x.done?'✔ ':'○ ')+x.text))
 if(missed.length)lines.push('','Practise again:',...missed.slice(0,6).map(c=>c.q+' = '+c.answer))
 panel.querySelector('p').textContent=lines.join('\n')
 $('resume').textContent='Play again';panel.showModal()
}
function pause(){
 if(mode==='home'||mode==='done'||panel.open)return
 silence();panel.querySelector('h2').textContent='Paused'
 panel.querySelector('p').textContent=[routes[route]+' • '+done+' / '+total,...missions.map(x=>(x.done?'✔ ':'○ ')+x.text)].join('\n')
 $('resume').textContent='Resume';panel.showModal()
}
$('pause').onclick=pause
$('resume').onclick=()=>{panel.close();if(mode==='done')start()}
panel.oncancel=e=>{e.preventDefault();if(mode!=='done')panel.close()}
$('back').onclick=()=>{
 panel.close();silence();mode='home';$('home').hidden=false;$('game').hidden=$('pause').hidden=true
 $('badge').innerHTML='GRADE 2 <b>•</b> UNIT 1'
 state.angle=Math.PI-.28;state.items=[];state.gates=null;p=newPlayer()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})

// ---- Dokunma: dokun = şerit, kaydır = şerit değiştir / zıpla ----
let down=null,downMode='home'
$('game').addEventListener('pointerdown',e=>{downMode=mode;down=mode==='ride'?{x:e.clientX,y:e.clientY,id:e.pointerId,b:buttons.indexOf(e.target.closest('button'))}:null})
$('game').addEventListener('pointermove',e=>{
 if(!down||down.id!==e.pointerId)return
 const x=e.clientX-down.x,y=e.clientY-down.y
 if(Math.max(Math.abs(x),Math.abs(y))<28)return
 down=null
 if(Math.abs(x)>Math.abs(y))shift(x<0?-1:1);else if(y<0)jump()
})
$('game').addEventListener('pointerup',e=>{
 if(down&&down.id===e.pointerId)steer(down.b>=0?down.b:Math.min(2,Math.floor(e.clientX*3/innerWidth)))
 down=null
})
$('game').addEventListener('pointercancel',()=>{down=null})
addEventListener('keydown',e=>{
 if(e.repeat||panel.open)return
 if(mode==='home'){
  if(e.key==='Enter'&&!e.target.closest('select,button'))start()
  return
 }
 if(e.key==='Escape'||e.key==='p'){e.preventDefault();pause();return}
 if(mode==='ride'){
  if(e.key==='ArrowLeft'||e.key==='a')shift(-1)
  else if(e.key==='ArrowRight'||e.key==='d')shift(1)
  else if(e.key==='ArrowUp'||e.key===' '||e.key==='w')jump()
  else if(['1','2','3'].includes(e.key))steer(+e.key-1)
  else return
  e.preventDefault();return
 }
 if(['1','2','3'].includes(e.key))select(+e.key-1)
 if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&mode==='ask'){
  e.preventDefault()
  const n=e.key==='ArrowLeft'?-1:1
  do{focus=(focus+n+3)%3}while(buttons[focus].disabled)
  buttons.forEach((b,i)=>b.classList.toggle('focus',i===focus))
  buttons[focus].focus()
 }
 if(e.key==='Enter'&&!e.target.closest('button'))select(focus)
})

// ---- Ana döngü ----
let before=performance.now(),idle=0
function frame(now){
 requestAnimationFrame(frame)
 if(panel.open||document.hidden){before=now;return}
 const ms=now-before
 if(ms<6)return
 before=now
 // Uzun süre yavaş kalırsa çözünürlüğü düşür; tek tük takılma saymaz.
 if($('quality').textContent==='Auto'&&level==='high'&&ms<250){slow=ms>27?slow+1:Math.max(0,slow-.3);if(slow>24){level='low';resize()}}
 const dt=Math.min(.1,ms/1000),g=state.gates
 state.step=dt;elapsed+=dt
 if(!calm||mode==='ride')state.t+=dt
 if(chainTime&&(chainTime-=dt)<=0)chainTime=chain=0
 if(mode==='home'){
  if(!calm){state.distance+=dt*3;state.angle=Math.PI-.28+.14*Math.sin(state.t)}
 }else if(mode==='ask'){
  asked+=dt
  if(nudge&&(nudge-=dt)<=0){nudge=0;p.target=0}
  // Kapılar hızla yaklaşır, sonra kart cevap için bekler: süre sınırı yoktur.
  move(p,g?Math.max(0,Math.min(PACES[pace].speed,(g.z-13)*2.6)):0,dt)
 }else if(mode==='dash'){
  p.v=Math.max(p.v,Math.min(p.v+dt*170,Math.max(42,g.z/.4)))
  p.x+=(p.target-p.x)*(1-Math.exp(-dt*17))
 }else if(mode==='correct'){
  move(p,0,dt);if(calm)p.x=p.target
  if(elapsed>1.1)advance()
 }else if(mode==='ride'){
  if(stepRide(ride,p,dt,event))endRide()
  else{labels();powers()}
 }
 const moved=mode==='home'?0:p.v*dt
 if(mode!=='done')state.distance+=mode==='home'?0:moved
 if(state.gates){
  state.gates.z-=moved
  if(mode==='dash'&&state.gates.z<=.7){
   const lane=nearest(p.target)
   state.gates.open[lane]=true;view.burst(p.x,1.2,1.2,34,-1,1.3);view.bump();play('gate')
   begin()
  }else if(state.gates.z<-9)state.gates=null
 }
 const diff=p.target-p.x
 state.x=p.x;state.y=p.y;state.speed=p.v
 state.turn=calm&&!drives()?0:Math.max(-1,Math.min(1,diff*.55))
 state.fx={turbo:p.turbo,boost:p.boost>0||mode==='dash',shield:p.shield,magnet:p.magnet>0,stun:p.stun,lift:p.jump?1-2*p.jump.u:0}
 const busy=mode==='ride'||mode==='dash'||mode==='ask'||mode==='correct'
 audio.setMood(!busy?0:mode==='ride'?(p.turbo?3:2):1)
 audio.engine(p.v,busy&&drives()?(mode==='ride'||mode==='dash'?1:.45):0)
 // Beklerken az çizim: tahta ve telefon ısınmasın.
 if(mode==='ask'&&asked>1.2&&p.v<.2&&Math.abs(diff)<.01&&++idle%3)return
 view.draw(state)
}
requestAnimationFrame(frame)
