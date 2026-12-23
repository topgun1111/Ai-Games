import {createSource} from './source'
import {createMenu} from './menu'
import {createTeams} from './teams'
import {medals,save,saved} from './save'
import {flat} from './flat'
import {createSky} from './sky'
import {BOSS_LEAD,DAYS,HATS,KARTS,PACES,LANE,LANES,bossDeck,chapterStars,dayOrder,hazard,answerStars,buildRide,hop,makePuzzle,medal,mix,move,multiplier,nearest,newPlayer,pickMissions,puzzleView,quickStars,requeue,rideType,stepRide} from './rules'
import * as audio from './audio'
import {SoundEngine} from '../../bank/voice.js'
const $=id=>document.getElementById(id)
const canvas=$('scene'),panel=$('panel'),{play}=audio
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches

// ---- Görüntü: 3D sahne arka planda yüklenir, menü hemen açılır ----
const backdrop=createSky($('sky'))
let level='high',slow=0
let view={resize(){},draw(){},burst(){},bump(){},land(){},setTheme(){},setLook(){},firework(){}}
let theme='street',team=false
const dress=()=>{view.setTheme(theme);const s=saved();view.setLook(team?'red':s.kart,team?'none':s.hat)}
function plain(error){
 console.warn('Using 2D mode',error)
 view=flat($('scene'));$('quality').textContent='2D';$('quality').disabled=true;dress();resize()
}
const resize=()=>view.resize(level)
const gl=document.createElement('canvas'),probe=gl.getContext('webgl2')||gl.getContext('webgl')
if(!probe)plain('no WebGL')
else{
 probe.getExtension('WEBGL_lose_context')?.loseContext()
 import('./world').then(m=>{view=m.world(canvas);dress();resize()}).catch(plain)
}
addEventListener('resize',resize)
$('quality').onclick=()=>{
 const q=$('quality')
 q.textContent=({Auto:'Low',Low:'High',High:'Auto'})[q.textContent]
 level=q.textContent==='Low'?'low':'high';slow=0;resize()
}

// ---- Ses ----
// İnsan sesi kayıtları ortak ses motorundan gelir; okuma sırasında müzik kısılır.
const voice=new SoundEngine({onspeak:on=>audio.duck(on)})
const speak=s=>{if(audio.audible())void voice.say(s)}
const applaud=()=>{if(audio.audible())void voice.cheer()}
$('audio').onclick=()=>{
 audio.unlock()
 const m=audio.cycle(),b=$('audio')
 b.textContent=['×♫','FX','♫'][m];b.title=['Sound off','Effects only','Music and effects'][m]
 if(m)play('star',2);else voice.stop()
}
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=async()=>{try{await(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}catch{$('full').hidden=true}}

// ---- Menü ----
for(const [k,p] of Object.entries(PACES))$('pace').add(new Option(p.name,k))
$('pace').value=calm?'quiz':'fast'
const menu=createMenu({source:()=>source,pick:(r,t)=>t?startTeams(r):start(r),look:dress,play:n=>{audio.unlock();play(n)}})
// Ünite değişince harita, başlıklar ve sesler yenilenir. İlk çağrı source atanmadan önce de gelebilir.
let source={course:{chapters:[]},key:'2-1',grade:2,unit:1,name:'School Life',units:[],loading:true}
function badge(){const b=document.createElement('b');b.textContent='•';$('badge').replaceChildren('GRADE '+source.grade+' ',b,source.unit?' UNIT '+source.unit:' ALL UNITS')}
let heard=''
function unitChanged(){
 if(mode==='home')badge()
 $('unit-name').textContent=$('panel-unit').textContent=source.name
 menu.refresh()
 if(!source.loading&&heard!==source.key+source.units.length){heard=source.key+source.units.length;voice.prepare(source.units)}
}
let curtain=0
/** Bölüm değişimi: perde kapanırken yeni sahne kurulur. */
function travel(id,title){
 if(id===theme&&!title)return
 theme=id;document.body.dataset.theme=id;backdrop.set(id);audio.setTheme(id)
 const c=$('curtain');c.firstElementChild.textContent=title||'';c.className='on'
 clearTimeout(curtain);curtain=setTimeout(()=>{c.className=''},title?1000:350)
 requestAnimationFrame(()=>requestAnimationFrame(dress))
}

// ---- Oyun durumu ----
let mode='home',deck=[],index=0,total=0,done=0,stars=0,first=0,tries=0,focus=1,elapsed=0,asked=0
let course=source.course,route=0,pace='fast',streak=0,bestStreak=0,nitro=0,rides=0,ride=null,chain=0,chainTime=0,nudge=0,last=false
let missions=[],stats={},missed=[],boss=null,passengers=0
const best={} // Yalnız bu oturumda tutulur; öğrenci verisi kaydedilmez.
let p=newPlayer()
const state={x:0,y:0,distance:0,turn:0,t:0,items:[],angle:Math.PI-.28,gates:null,speed:0,fx:{},calm,boss:null,duel:null,guest:null,aboard:[],sign:null,day:0}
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
 backdrop.evening(state.day=theme==='sky'&&total?done/total:0)
 $('riders').textContent=passengers?'Passengers: '+passengers:''
 $('boss').hidden=!boss;if(boss)$('boss').lastElementChild.textContent='●'.repeat(Math.max(0,boss.lead))+'○'.repeat(BOSS_LEAD-Math.max(0,boss.lead))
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
 // Büyük turda konu değişince dünya da değişir.
 if(!route&&!card.again&&!card.boss){const c=course.chapters.find(c=>c.theme===card.theme);if(c&&c.theme!==theme)travel(c.theme,c.name)}
 mode='ask';elapsed=asked=0;tries=0;focus=1;ride=null;state.items=[];p.turbo=false;p.target=0;p.stun=p.boost=0
 state.gates=drives()?{z:index?62:44,open:[false,false,false],shut:[false,false,false]}:null
 state.guest=theme==='forest'&&drives()&&!card.again&&!card.boss?{kind:index%3,x:index%2?-4.6:4.6,y:0,z:state.gates.z-1.5,size:1,fly:-1}:null
 if(boss)boss.drop=false
 hud();powers()
 $('topic').textContent=card.boss?'Catch Rocky!':card.again?'Second chance • +5 ★':card.topic
 $('question').className=card.boss?'boss':card.again?'again':''
 $('prompt').textContent=card.q
 $('listen').hidden=!card.voice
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
/** Cümle bulmacasının çeldiricileri yalnız bu ünitenin cümlelerinden gelir. */
const spare=()=>mix(deck).filter(c=>c.kind==='sentence').flatMap(c=>/[çğıöşü]/i.test(c.say)?[]:c.say.split(' '))
function start(r){
 audio.unlock();play('click');team=false
 route=r;pace=$('pace').value;course=source.course;deck=course.cards(route);if(!deck.length)return;total=deck.length
 index=stars=first=done=streak=bestStreak=nitro=rides=chain=0;last=false;stats={};missed=[];boss=state.boss=state.duel=state.sign=null;passengers=0;state.aboard=[]
 missions=drives()?pickMissions(total,Math.random,deck.some(c=>makePuzzle(c,spare()))):[]
 p=newPlayer();state.angle=0;state.x=0
 menu.hide();$('teams').hidden=true;$('game').hidden=$('pause').hidden=false;$('game').classList.toggle('quiz',!drives())
 document.activeElement?.blur();$('pops').textContent=''
 const ch=course.chapters.find(c=>c.route===route)||course.chapters[0];travel(ch.theme,ch.name)
 if(missions.length)setTimeout(()=>mode==='ask'&&pop('Mission: '+missions[0].text,'mission'),1300)
 question()
}
function select(i){
 if(panel.open||mode!=='ask'||buttons[i].disabled||(drives()&&asked<.2))return
 const a=deck[index],ok=a.choices[i]===a.answer
 focus=i;buttons.forEach(b=>b.classList.remove('focus'))
 if(!ok){
  play('wrong');buttons[i].className='bad';buttons[i].disabled=true
  if(!tries&&!a.again&&!a.boss){missed.push(a);requeue(deck,index)}
  tries++;streak=0;charge(-10)
  if(state.gates)state.gates.shut[i]=true
  if(!calm){view.bump();p.target=(i-1)*1.4;nudge=.2}
  do{focus=(focus+1)%3}while(buttons[focus].disabled)
  $('status').textContent='Try again!';return
 }
 buttons[i].className='right'
 let won
 if(a.boss){
  won=add(tries?1:quickStars(asked,a.q.length+a.choices.join('').length)*2)
  if(!tries){boss.lead--;charge(12);missed=missed.filter(m=>m.q!==a.q)}
 }else if(a.again)won=add(tries?1:5)
 else{
  done++
  if(!tries){first++;streak++;bestStreak=Math.max(bestStreak,streak);count('streak',streak,true)}
  const quick=quickStars(asked,a.q.length+a.choices.join('').length)
  won=add(answerStars(quick,tries,streak))
  if(!tries){charge(12+quick*2);if(quick===3)count('quick')}
  if(!tries&&quick===3)pop('Quick!  +'+won+' ★','good')
 }
 if(!tries&&multiplier(streak)>multiplier(streak-1)&&!a.again&&!a.boss)pop('Combo ×'+multiplier(streak)+'!','combo')
 if(a.again&&!tries){missed=missed.filter(m=>m.q!==a.q);pop('Word saved!  +'+won+' ★','good')}
 $('status').textContent='Well done!  +'+won+' ★'
 play('correct',tries?0:streak);hud();speak(a.say)
 p.target=(i-1)*LANE;elapsed=0
 if(state.guest)state.guest.fly=0
 if(theme==='festival'&&!tries){setTimeout(()=>{view.firework(2);play('firework')},350)}
 if(drives()){mode='dash';play('dash')}else mode='correct'
}

// ---- Sürüş ----
function begin(){
 const card=deck[index],lane=p.target,final=boss&&(boss.lead<=0||index===deck.length-1)
 if(final)last=true
 const turbo=nitro>=100&&!last
 let type=last?'rush':boss?'mix':rideType(rides),puzzle=null
 if(turbo)type='mix'
 if(type==='puzzle'){
  if(course.week&&DAYS.includes(card.say)&&Math.random()<.6)puzzle=dayOrder()
  else puzzle=makePuzzle(card,spare())
  if(!puzzle)type='mix'
 }
 rides++;slips.clear()
 let base=PACES[pace].speed*(1+Math.min(.25,streak*.025))
 if(turbo){base*=1.35;nitro=0;p.turbo=true;play('turbo');pop('TURBO TIME!','turbo')}
 if(puzzle)base=PACES[pace].speed
 ride=buildRide(type,{speed:base,pace,lane,puzzle,theme,boxes:!puzzle&&!boss&&rides>1&&Math.random()<.5,rows:boss&&!last?4:undefined})
 if(boss){boss.drop=!last;if(last){boss.passing=true;pop(boss.lead<=0?'Now! Pass Rocky!':'Photo finish!','turbo')}}
 if(theme==='school'&&card.kind==='word'&&card.say.length<25)state.sign={text:card.say,z:36}
 state.items=ride.items;mode='ride';elapsed=0;chain=0
 $('choices').className=puzzle&&puzzle.mode!=='letters'?'drive words':'drive';$('listen').hidden=true;$('question').className=puzzle?'puzzle':''
 buttons.forEach(b=>{b.className='';b.disabled=false})
 if(puzzle){$('topic').textContent=({letters:'Spell the word!',words:'Build the sentence!',order:'Put the days in order!'})[puzzle.mode];spell()}
 else{
  $('topic').textContent=boss?(last?'Pass Rocky!':'Rocky is dropping things!'):last?'Last lap • star rain!':type==='rush'?'Star rain!':type==='jump'?'Jump!':card.topic
  $('prompt').textContent=card.q+(card.reply?'  →  ':'  =  ')+card.answer
 }
 $('status').textContent=puzzle?'Drive into the missing '+(({letters:'letter',words:'word',order:'day'})[puzzle.mode]):rides<4||type==='jump'?'◀ ▶ change lane  •  tap your lane to jump':''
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
  if(z.mode!=='letters'&&i<v.length-1)box.append(' ')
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
  case 'bump':case 'splash':case 'fall':
   play(e.type);view.bump();view.burst(i.x,.7,.8,10,e.type==='splash'?2:e.type==='fall'?3:4);charge(-8)
   {const lost=Math.min(3,stars);stars-=lost;hud();pop(lost?'Oops!  −'+lost+' ★':'Oops!','bad')};break
  case 'tile':
   if(!e.ok)slips.add(i.row)
   spell()
   if(e.ok){play('tile',i.row);add(3);charge(4);view.burst(i.x,1.4,.5,14)}
   else{play('wrong');pop(ride.puzzle.options[i.row][0],'bad')}
   if(ride.puzzle.filled===ride.puzzle.options.length){
    speak(ride.puzzle.say);count('puzzles')
    if(!ride.puzzle.wrong){pop(({letters:'Super speller!',words:'Great sentence!',order:'Perfect order!'})[ride.puzzle.mode]+'  +'+add(10)+' ★','good');play('perfect')}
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
 if(drives()&&!boss)startBoss();else finish()
}
// ---- Son yarış: Rocky önden gider, her ilk denemede doğru cevap farkı kapatır ----
function startBoss(){
 deck.push(...bossDeck(deck,missed));index++
 boss=state.boss={lead:BOSS_LEAD,x:0,z:70,turn:0,spin:0,drop:false,passing:false,passed:false}
 play('rival');question();pop('Rocky wants a race!','turbo')
}
function moveBoss(dt){
 if(!boss)return
 let lane=Math.sin(state.t*1.3)*2.2,z=19+Math.max(0,boss.lead)*2.5
 // Soru sırasında kapının yanında bekleyip el sallar gibi sallanır.
 if(mode==='ask'){lane=index%2?-5.3:5.3;z=11.5;boss.spin=Math.PI+Math.sin(state.t*5)*.35}else if(!boss.passing)boss.spin*=Math.exp(-dt*7)
 if(boss.drop&&ride){const next=ride.items.find(i=>i.z>boss.z&&hazard(i.kind));if(next)lane=LANES[next.lane]}
 if(boss.passing){lane=p.x>.5?-LANE:LANE;z=boss.z-14*dt-.01}
 const d=lane-boss.x;boss.x+=d*(1-Math.exp(-dt*6));boss.turn=Math.max(-1,Math.min(1,d*.5))
 if(boss.passing){boss.z=z;boss.spin+=boss.passed?dt*9:0}
 else boss.z+=(z-boss.z)*(1-Math.exp(-dt*3.2))
 if(boss.passing&&!boss.passed&&boss.z<0){
  boss.passed=true;const n=add(boss.lead<=0?25:10);play('pass');play('perfect');view.firework(3);pop('You passed Rocky!  +'+n+' ★','good')
 }
}
function moveGuest(dt){
 const g=state.guest
 if(!g||g.fly<0)return
 if(!g.fly){g.from=[g.x,g.y,g.z];play('hello')}
 g.fly=Math.min(1,g.fly+dt/.55)
 const u=g.fly;g.x=g.from[0]+(p.x-g.from[0])*u;g.y=1.25*u+9*u*(1-u);g.z=g.from[2]+(-1-g.from[2])*u;g.size=1-.6*u;g.spin=u*6.28
 if(u===1){state.guest=null;state.aboard=[...state.aboard,g.kind].slice(-3);passengers++;hud();view.burst(p.x,p.y+1.5,-1,8)}
}

// ---- İki takım ----
const race=createTeams($('teams'),{play,pop,win(r,name){
 play('finish');applaud();view.firework(6);pop(name+' wins!',r.winner?'blue':'redteam')
 setTimeout(()=>{if(mode!=='teams')return
  mode='done';silence();$('medals').hidden=true
  panel.querySelector('h2').textContent=name+' wins!'
  panel.querySelector('p').textContent=r.teams.map((t,i)=>['Red team','Blue team'][i]+': '+t.pos+' / '+r.goal+' • '+t.right+' right, '+t.wrong+' wrong').join('\n')
  $('resume').textContent='Race again';panel.showModal()
 },2200)
}})
function startTeams(r){
 course=source.course;const cards=course.cards(r,20);if(!cards.length)return
 audio.unlock();route=r;team=true;pace='fast';p=newPlayer()
 Object.assign(state,{items:[],gates:null,boss:null,guest:null,aboard:[],sign:null,angle:0,day:0});boss=null
 menu.hide();$('game').hidden=true;$('teams').hidden=$('pause').hidden=false;$('pops').textContent=''
 $('badge').textContent='2 TEAMS'
 const ch=course.chapters.find(c=>c.route===r)||course.chapters[0];travel(ch.theme,ch.name)
 race.start(cards,Number($('goal').value));mode='teams'
}

function silence(){voice.stop();audio.setMood(0);audio.engine(0,0)}
function finish(){
 mode='done';silence();play('finish');applaud()
 Object.assign(state,{items:[],gates:null,boss:null,guest:null,sign:null});p.turbo=false;p.v=0
 stars+=passengers*2
 const s=saved(),before=s.total,total2=before+stars,list=course.chapters,chapter=list.findIndex(c=>c.route===route),got=chapterStars(first,total)
 const chapters=medals(source.key).slice(),slot=list[chapter]?.slot,next=chapter>=0&&!chapters[slot]&&!s.open&&list[chapter+1]
 if(chapter>=0)chapters[slot]=Math.max(chapters[slot],got)
 save({total:total2,units:{...s.units,[source.key]:chapters}})
 const key=source.key+route+pace,old=best[key]||0,m=medal(first,total);best[key]=Math.max(old,stars)
 panel.querySelector('h2').textContent=chapter>=0?list[chapter].name+' complete!':'Tour complete!'
 $('medals').hidden=false;$('medals').innerHTML=[1,2,3].map(k=>'<i class="'+(k<=got?'on':'')+'">★</i>').join('')
 const lines=[({gold:'Gold medal!',silver:'Silver medal!',bronze:'Bronze medal!'})[m]+'  •  +'+stars+' ★'+(old&&stars>old?' • new best!':''),first+' / '+total+' correct on the first try','Longest streak: '+bestStreak]
 if(passengers)lines.push('Passengers: '+passengers+' (+'+passengers*2+' ★)')
 const fresh=[...KARTS,...HATS].filter(([,,need])=>need>before&&need<=total2)
 if(next)lines.push('','New chapter open: '+next.name)
 if(fresh.length){lines.push(next?'':'\u200b','New in the garage: '+fresh.map(f=>f[1]).join(', '));setTimeout(()=>play('unlock'),1500)}
 if(missions.length)lines.push('',...missions.map(x=>(x.done?'✔ ':'○ ')+x.text))
 if(missed.length)lines.push('','Practise again:',...missed.slice(0,6).map(c=>c.q+' = '+c.answer))
 panel.querySelector('p').textContent=lines.filter(l=>l!=='\u200b').join('\n')
 $('resume').textContent='Play again';panel.showModal()
}
function pause(){
 if(mode==='home'||mode==='done'||panel.open)return
 silence();$('medals').hidden=true;panel.querySelector('h2').textContent='Paused'
 panel.querySelector('p').textContent=mode==='teams'?'2 teams • '+course.topic(route):[course.topic(route)+' • '+done+' / '+total,...missions.map(x=>(x.done?'✔ ':'○ ')+x.text)].join('\n')
 $('resume').textContent='Resume';panel.showModal()
}
$('pause').onclick=pause
$('resume').onclick=()=>{panel.close();if(mode==='done')team?startTeams(route):start(route)}
panel.oncancel=e=>{e.preventDefault();if(mode!=='done')panel.close()}
$('back').onclick=()=>{
 panel.close();silence();race.stop();mode='home';$('game').hidden=$('teams').hidden=$('pause').hidden=true;menu.map(team)
 badge()
 state.angle=Math.PI-.28;Object.assign(state,{items:[],gates:null,boss:null,duel:null,guest:null,aboard:[],sign:null,day:0});boss=null;total=0;p=newPlayer();backdrop.evening(0)
 if(team){team=false;dress()}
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
  if(e.key==='Enter'&&!$('home').hidden&&!e.target.closest('button'))$('play').click()
  if(e.key==='Escape'&&$('home').hidden&&!$('confirm').open)menu.show('home')
  return
 }
 if(e.key==='Escape'||e.key==='p'){e.preventDefault();pause();return}
 if(mode==='teams'){if(race.key(e.key))e.preventDefault();return}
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

source=createSource(()=>unitChanged())
unitChanged()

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
  if(!calm){state.distance+=dt*3;state.angle=menu.garage?state.t*.9:Math.PI-.28+.14*Math.sin(state.t)}
 }else if(mode==='teams'){
  const d=race.tick(dt)
  if(d){p.x=p.target=-1.9;p.v+=(d.speed-p.v)*(1-Math.exp(-dt*4));state.duel={x:1.9,z:d.b.z,z0:d.a.z}}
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
 if(state.guest&&state.guest.fly<0){state.guest.z-=moved;if(state.guest.z<-9)state.guest=null}
 if(state.sign&&(state.sign.z-=moved)<-8)state.sign=null
 moveGuest(dt);moveBoss(dt)
 const diff=p.target-p.x
 state.x=p.x;state.y=p.y;state.speed=p.v
 state.turn=calm&&!drives()?0:Math.max(-1,Math.min(1,diff*.55))
 state.fx={turbo:p.turbo,boost:p.boost>0||mode==='dash',shield:p.shield,magnet:p.magnet>0,stun:p.stun,lift:p.jump?1-2*p.jump.u:0}
 const busy=mode==='ride'||mode==='dash'||mode==='ask'||mode==='correct'||mode==='teams'
 audio.setMood(!busy?0:mode==='teams'?2:boss?4:mode==='ride'?(p.turbo?3:2):1)
 audio.engine(p.v,busy&&drives()?(mode==='ride'||mode==='dash'?1:.45):0)
 // Beklerken az çizim: tahta ve telefon ısınmasın.
 if(mode==='ask'&&asked>1.2&&p.v<.2&&Math.abs(diff)<.01&&!boss&&!state.guest&&++idle%3)return
 view.draw(state)
}
requestAnimationFrame(frame)
