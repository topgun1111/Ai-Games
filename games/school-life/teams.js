// İki takım yarışı: akıllı tahtada iki öğrenci aynı anda dokunabilir.
import {lesson} from './lesson'
import {mix,newRace,raceAnswer} from './rules'
const keys=[['1','2','3'],['8','9','0']],names=['Red team','Blue team']
export function createTeams(root,{play,win,pop}){
 let race=null,cards=[],clock=0,view=[]
 root.innerHTML=names.map((n,i)=>'<section class="team t'+i+'"><header><b>'+n+'</b><span class="road"><i></i></span><em></em></header><p></p><div class="answers"></div></section>').join('')
 const panels=[...root.children].map((el,side)=>{
  const buttons=[0,1,2].map(i=>{
   const b=document.createElement('button');el.querySelector('.answers').append(b)
   // pointerdown: iki parmak aynı anda basınca tarayıcı ikinci tıklamayı yutabiliyor.
   b.onpointerdown=e=>{e.preventDefault();answer(side,i)}
   b.onclick=e=>{if(!e.detail)answer(side,i)}
   return b
  })
  return {el,buttons,q:el.querySelector('p'),bar:el.querySelector('i'),num:el.querySelector('em')}
 })
 function bars(){panels.forEach((p,s)=>{const t=race.teams[s];p.bar.style.width=100*t.pos/race.goal+'%';p.num.textContent=t.pos+' / '+race.goal})}
 function ask(side){
  const v=view[side],p=panels[side]
  if(v.at>=v.deck.length){v.deck=mix(cards);v.at=0}
  v.card=v.deck[v.at++];v.next=0;v.choices=mix(v.card.choices)
  p.q.textContent=v.card.q;p.el.classList.remove('wait')
  p.buttons.forEach((b,i)=>{b.textContent=v.choices[i];b.className='';b.disabled=false})
 }
 function answer(side,i){
  if(!race||race.winner>=0)return
  const v=view[side],t=race.teams[side],p=panels[side]
  if(v.next||clock<t.lock||p.buttons[i].disabled)return
  const ok=v.choices[i]===v.card.answer,step=raceAnswer(race,side,ok,clock)
  if(!ok){play('wrong');p.buttons[i].className='bad';p.buttons[i].disabled=true;p.el.classList.add('wait');return}
  p.buttons[i].className='right';play('step',side);v.boost=1;v.next=clock+.55
  if(step>1){play('pad');pop(names[side]+' turbo!',side?'blue':'redteam')}
  bars()
  if(race.winner>=0)win(race,names[race.winner])
 }
 return {
  start(route,goal){
   race=newRace(goal);cards=lesson(route);clock=0
   view=[0,1].map(()=>({deck:mix(cards),at:0,boost:0,next:0,z:0}))
   bars();ask(0);ask(1)
  },
  key(k){for(const s of [0,1]){const i=keys[s].indexOf(k);if(i>=0){answer(s,i);return true}}return false},
  stop(){race=null},
  /** Kartların yol üstündeki yeri. Fark büyüse de iki kart ekranda kalır. */
  tick(dt){
   if(!race)return null
   clock+=dt
   const gap=(race.teams[0].pos-race.teams[1].pos)/race.goal
   view.forEach((v,s)=>{
    v.boost=Math.max(0,v.boost-dt)
    if(v.next&&clock>=v.next&&race.winner<0)ask(s)
    panels[s].el.classList.toggle('wait',clock<race.teams[s].lock)
    const want=10+(s?-1:1)*Math.max(-1,Math.min(1,gap*1.8))*5
    v.z+=(want-v.z)*(1-Math.exp(-dt*3.5))
   })
   return {a:view[0],b:view[1],speed:16+8*Math.max(view[0].boost,view[1].boost)}
  },
 }
}
