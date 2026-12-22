import {routes,lesson} from './lesson'
import {world} from './world'
const $=id=>document.getElementById(id)
const canvas=$('scene'),panel=$('panel')
let view
try{view=world(canvas)}catch(error){
 console.warn('Using 2D mode',error)
 const flat=canvas.cloneNode();canvas.replaceWith(flat)
 const c=flat.getContext('2d')
 view={resize(){flat.width=innerWidth;flat.height=innerHeight},draw({items,x}){
  const w=flat.width,h=flat.height
  c.clearRect(0,0,w,h);c.fillStyle='#627496';c.fillRect(.04*w,.47*h,.92*w,h)
  c.textAlign='center';c.font=Math.min(w*.16,h*.15)+'px sans-serif'
  c.fillText('🏫',w*.5,h*.47)
  c.fillText('🦊',w*(.5+x*.1),h*.66)
  c.font='30px sans-serif'
  items.forEach(a=>{if(!a.hit)c.fillText('⭐',w*(.5+a.x*.1),h*(.68-a.z*.017))})
 }}
 $('quality').textContent='2D';$('quality').disabled=true
}
let level='high',slow=0
function resize(){view.resize(level)}
resize();addEventListener('resize',resize)
$('quality').onclick=()=>{
 const q=$('quality')
 q.textContent=({Auto:'Low',Low:'High',High:'Auto'})[q.textContent]
 level=q.textContent==='Low'?'low':'high';slow=0;resize()
}
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
let sound=true,ctx
function chime(ok){
 if(!sound||!ctx)return
 for(const [i,f] of (ok?[659,988]:[294,247]).entries()){
  const o=ctx.createOscillator(),g=ctx.createGain(),t=ctx.currentTime+i*.1
  o.frequency.value=f;g.gain.setValueAtTime(.075,t);g.gain.exponentialRampToValueAtTime(.001,t+.21)
  o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+.24)
 }
}
const synth=window.speechSynthesis
function speak(s){
 synth?.cancel()
 if(!sound||!synth||!s)return
 const u=new SpeechSynthesisUtterance(s);u.lang='en-GB';u.rate=.82;synth.speak(u)
}
$('audio').onclick=()=>{
 sound=!sound;$('audio').textContent=sound?'♫':'×♫';synth?.cancel()
 if(sound)chime(true)
}
if(!document.fullscreenEnabled)$('full').hidden=true
$('full').onclick=async()=>{try{await(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())}catch{$('full').hidden=true}}
routes.forEach((name,i)=>$('route').add(new Option(name+' · '+lesson(i).length,i)))
let mode='home',deck,index,stars,first,tries,focus=1,elapsed=0,limit=0,route
const state={x:0,distance:0,turn:0,t:0,items:[],angle:Math.PI-.28}
let target=0
const buttons=[0,1,2].map(i=>{
 const b=document.createElement('button');$('choices').append(b)
 b.onclick=()=>select(i);return b
})
function score(){
 $('badge').innerHTML='<b>★ '+stars+'</b> '+Math.min(index+1,deck.length)+' / '+deck.length
 $('track').firstElementChild.style.width=100*(index+(mode==='correct'||mode==='ride'?1:0))/deck.length+'%'
}
function question(){
 const card=deck[index]
 mode='ask';elapsed=0;tries=0;focus=1;score()
 $('topic').textContent=card.topic
 $('prompt').textContent=card.q
 $('listen').hidden=!card.voice||!synth
 $('listen').onclick=()=>speak(card.voice)
 $('status').textContent='Choose a lane • 1   2   3'
 if($('choices').contains(document.activeElement))document.activeElement.blur()
 buttons.forEach((b,i)=>{
  b.removeAttribute('aria-label');b.disabled=false;b.className='';b.innerHTML='<i>'+(i+1)+'</i>'
  b.append(document.createTextNode(card.choices[i]))
 })
 speak(card.voice)
}
function start(){
 if(window.AudioContext){ctx??=new AudioContext();ctx.resume()}
 route=Number($('route').value);deck=lesson(route)
 index=stars=first=0;state.items=[];target=state.x=0
 $('home').hidden=true;$('game').hidden=$('pause').hidden=false
 state.angle=0;document.activeElement?.blur();question()
}
$('start').onclick=start
function select(i){
 if(panel.open)return
 if(mode==='ride'){target=(i-1)*3;return}
 if(mode!=='ask'||buttons[i].disabled)return
 const a=deck[index],ok=a.choices[i]===a.answer
 chime(ok);focus=i
 buttons.forEach(b=>b.classList.remove('focus'))
 if(!ok){
  buttons[i].className='bad';buttons[i].disabled=true;tries++
  do{focus=(focus+1)%3}while(buttons[focus].disabled)
  $('status').textContent='Try again!';return
 }
 buttons[i].className='right'
 if(!tries)first++
 stars++;mode='correct';elapsed=0;target=(i-1)*3;score()
 $('status').textContent='Well done!  +1 ★'
 speak(a.say)
}
function ride(){
 if(index+1===deck.length){finish();return}
 mode='ride';elapsed=0;limit=3.6
 $('prompt').textContent='Collect the stars!'
 $('topic').textContent='Schoolyard Express';$('listen').hidden=true
 $('status').textContent='Tap a lane or use ← →'
 buttons.forEach((b,i)=>{b.className='';b.disabled=false;b.textContent=['◀','●','▶'][i];b.setAttribute('aria-label',['Left','Middle','Right'][i])})
 const lane=target===0?(Math.random()<.5?-3:3):0
 state.items=[target,lane,lane===0?-target:0].map((x,i)=>({x,z:5+i*8,hit:false}))
}
function finish(){
 mode='done';synth?.cancel()
 panel.querySelector('h2').textContent='Tour complete!'
 panel.querySelector('p').textContent='★ '+stars+' stars\n'+deck.length+' deliveries\n'+first+' / '+deck.length+' correct on the first try'
 $('resume').textContent='Play again';panel.showModal()
}
function pause(){
 if(mode==='home'||mode==='done'||panel.open)return
 synth?.cancel();panel.querySelector('h2').textContent='Paused'
 panel.querySelector('p').textContent=routes[route]+' • '+(index+1)+' / '+deck.length
 $('resume').textContent='Resume';panel.showModal()
}
$('pause').onclick=pause
$('resume').onclick=()=>{panel.close();if(mode==='done')start()}
panel.oncancel=e=>{e.preventDefault();if(mode!=='done')panel.close()}
$('back').onclick=()=>{
 panel.close();mode='home';$('home').hidden=false;$('game').hidden=$('pause').hidden=true
 $('badge').innerHTML='GRADE 2 <b>•</b> UNIT 1'
 state.angle=Math.PI-.28;state.items=[];target=state.x=0
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
$('game').onpointerdown=e=>{
 if(mode==='ride'&&!e.target.closest('button'))select(Math.min(2,Math.floor(e.clientX*3/innerWidth)))
}
addEventListener('keydown',e=>{
 if(e.repeat||panel.open)return
 if(mode==='home'){
  if(e.key==='Enter'&&!e.target.closest('select,button'))start()
  return
 }
 if(e.key==='Escape'||e.key==='p')pause()
 if(['1','2','3'].includes(e.key))select(+e.key-1)
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
  e.preventDefault()
  const n=e.key==='ArrowLeft'?-1:1
  if(mode==='ride')select(Math.min(2,Math.max(0,target/3+1+n)))
  if(mode==='ask'){
   do{focus=(focus+n+3)%3}while(buttons[focus].disabled)
   buttons.forEach((b,i)=>b.classList.toggle('focus',i===focus))
   buttons[focus].focus()
  }
 }
 if(e.key==='Enter'&&!e.target.closest('button'))select(focus)
})
let last=performance.now(),idle=0
function frame(now){
 requestAnimationFrame(frame)
 if(panel.open||document.hidden){last=now;return}
 const ms=now-last
 if(ms<1000/(level==='low'?31:65))return
 last=now
 if($('quality').textContent==='Auto'&&ms>43&&++slow>18&&level==='high'){level='low';resize()}
 const dt=Math.min(.1,ms/1000)
 state.step=dt;elapsed+=dt
 if(!calm)state.t+=dt
 if(mode==='home'&&!calm){state.distance+=dt*1.8;state.angle=Math.PI-.28+.14*Math.sin(state.t)}
 if(mode==='correct'&&elapsed>1.45){
   if(calm){if(++index===deck.length)finish();else question()}else ride()
 }
 if(mode==='ride'){
  state.distance+=dt*7
  for(const item of state.items){
   item.z-=dt*7
   if(!item.hit&&Math.abs(item.z)<1.05&&Math.abs(item.x-state.x)<1.15){item.hit=true;stars++;chime(true);score()}
  }
  if(elapsed>limit){
   state.items=[];index++;question()
  }
 }
 const diff=target-state.x
 state.x+=diff*(calm?1:1-Math.exp(-dt*8))
 state.turn=calm?0:Math.max(-1,Math.min(1,diff*.55))
 if(mode==='ask'&&elapsed>1&&Math.abs(diff)<.001&&++idle%3)return
 view.draw(state)
}
requestAnimationFrame(frame)
