import {createUnitPicker} from '../../engine/unit-picker';
import {shuffled} from '../../engine/bank';
import {SoundEngine} from '../../engine/sound';
import {draw, pick} from './scene.js';

const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas'), sound = new SoundEngine();
const map = [
 '###########',
 '#...#.....#',
 '#.#.#.###.#',
 '#.#...#...#',
 '#.###.#.#.#',
 '#.........#',
 '#.#.#.###.#',
 '#...#...#.#',
 '#.###.#.#.#',
 '#.....#...#',
 '###########'
].join('');
const steps = [1,-1,11,-11];
function path(start, end) {
  const queue=[start], prev=new Map([[start,null]]);
  for(const cell of queue) {
    if(cell===end) {
      const route=[];
      for(let p=end;p!==start;p=prev.get(p)) route.unshift(p);
      return route;
    }
    for(const p of steps.map(d=>cell+d))
      if(map[p]==='.' && !prev.has(p)){ prev.set(p,cell); queue.push(p); }
  }
  return [];
}
const center=60;
const actor=cell=>({cell,from:cell,time:-500});
let hero, beasts, gems, lives, route, questions, state, direction, nextMove, nextHunt, shield, errors;
function reset(){
  hero=actor(center);
  beasts=[actor(36),actor(84)];
  gems=new Set([12,20,100,108]);
  lives=3; errors=0; route=[]; direction=0;
  hud();
}
function hud(){
  $('life').textContent='♥ '.repeat(lives);
  $('count').textContent='◆ '+(4-gems.size)+' / 4';
  $('hint').textContent=gems.size?'Kristallere dokun veya yön tuşlarını kullan':'Ortadaki yeşil portala dön!';
}
function menu(){
  state='menu'; sound.stop(); reset();
  $('menu').showModal();
}
for(const dialog of document.querySelectorAll('dialog')) dialog.oncancel=e=>e.preventDefault();
menu();
const pickerPromise=createUnitPicker($('units'),{need:{words:3},onchange:()=> $('status').textContent=''});
pickerPromise.then(picker=>{
  $('status').textContent=picker.ready?'':'Banka bağlantısını ve ünitede en az üç onaylı kelime olduğunu kontrol et.';
  $('play').disabled=!picker.ready;
});

function makeQuestions(units){
  const unique=items=>{
    const en=new Set(),tr=new Set();
    return shuffled(items).filter(item=>{
      const a=item.en.trim().toLowerCase(), b=item.tr.trim().toLocaleLowerCase('tr');
      if(!a||!b||en.has(a)||tr.has(b))return false;
      en.add(a);tr.add(b);return true;
    });
  };
  const words=unique(units.flatMap(u=>u.words)), sentences=unique(units.flatMap(u=>u.sentences));
  if(words.length<3) return [];
  let w=0,s=0;
  return Array.from({length:4},(_,i)=>{
    const sentence=i%2===1 && sentences.length>=3;
    const pool=sentence?sentences:words;
    const target=pool[(sentence?s++:w++)%pool.length];
    return {sentence,target,choices:shuffled([target,...shuffled(pool.filter(x=>x!==target)).slice(0,2)])};
  });
}
$('play').onclick=async()=>{
  sound.unlock();
  $('play').disabled=true;
  $('status').textContent='Sorular hazırlanıyor…';
  const picker=await pickerPromise;
  for(const el of $('units').querySelectorAll('select')) el.disabled=true;
  try{
    const units=await picker.load();
    questions=makeQuestions(units);
    if(!questions.length){$('status').textContent='Farklı anlamları olan üç kelime gerekli.';return;}
    sound.prepare(units).catch(()=>{});
    $('menu').close(); reset(); start();
  }catch{ $('status').textContent='Ünite yüklenemedi. Tekrar dene.'; }
  finally{
    $('play').disabled=false;
    for(const el of $('units').querySelectorAll('select')) el.disabled=false;
  }
};
function start(){
  state='run'; direction=0; route=[];
  nextMove=performance.now(); shield=nextHunt=nextMove+1800;
}
function finish(won){
  state='menu';
  if(won) sound.cheer(); else sound.encourage();
  $('story').textContent=(won?'Kaçtın! ':'Yakalandın! ')+(4-gems.size)+' kristal • '+errors+' yanlış cevap';
  $('play').textContent='Tekrar';
  $('status').textContent='';
  $('menu').showModal();
}
function quiz(){
  state='quiz'; direction=0;route=[];
  const q=questions[4-gems.size];
  $('kind').textContent=(q.sentence?'CÜMLE':'KELİME')+' • Türkçesini seç';
  $('prompt').textContent=q.target.en;
  $('feedback').textContent=$('note').textContent='';
  $('answers').replaceChildren();
  const speak=async()=>{
    if(sound.muted){$('note').textContent='Ses kapalı';return;}
    const result=await sound.say(q.target.en);
    $('note').textContent=result==='device'?'Cihaz sesi':result==='none'?'Ses kaydı açılamadı':'';
  };
  $('listen').onclick=speak;
  for(const item of q.choices){
    const btn=document.createElement('button');
    btn.textContent=item.tr;
    btn.onclick=()=>{
      if(item!==q.target){
        errors++;btn.disabled=true;sound.effect('wrong');
        $('feedback').textContent='Tekrar dene!';
        return;
      }
      gems.delete(hero.cell);hud();sound.stop();sound.effect('correct');
      $('answers').replaceChildren();
      $('feedback').textContent='✓ '+item.tr;
      const back=document.createElement('button');
      back.className='gold'; back.textContent='Devam';
      back.onclick=()=>{ $('quiz').close(); start(); };
      $('answers').append(back);back.focus();
    };
    $('answers').append(btn);
  }
  $('quiz').showModal();speak();
}
function pause(){
  if(state!=='run')return;
  state='pause';$('rest').showModal();
}
$('pause').onclick=pause;
$('resume').onclick=()=>{ $('rest').close(); state='run'; direction=0;route=[]; };
$('reset').onclick=()=>{ $('rest').close();$('story').textContent='Dört kristali topla ve portala dön.';$('status').textContent=''; menu(); };
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
const keys={ArrowUp:-11,ArrowDown:11,ArrowLeft:-1,ArrowRight:1,w:-11,s:11,a:-1,d:1};
window.onkeydown=e=>{
  if(state!=='run')return;
  if(e.key==='Escape')return pause();
  if(keys[e.key]){
    e.preventDefault();direction=keys[e.key];route=e.repeat?[]:[hero.cell+direction];
  }
};
window.onkeyup=e=>{if(keys[e.key]===direction)direction=0;};
window.onblur=()=>direction=0;
canvas.onpointerdown=e=>{
  if(state!=='run')return;
  const cell=pick(canvas,e);
  if(map[cell]==='.'){direction=0; route=path(hero.cell,cell);}
};
function move(a,cell,time){
  a.from=a.cell; a.cell=cell; a.time=time;
}
function caught(t){
  if(t<shield||!beasts.some(b=>b.cell===hero.cell))return false;
  lives--;hud();
  if(!lives)finish(false);
  else{
    sound.effect('wrong');hero=actor(center);beasts=[actor(36),actor(84)];
    if(!gems.size)hero=actor(56);
    start();
  }
  return true;
}
function tick(t){
  if(t>=nextMove && (direction||route.length)){
    const dest=route.shift()??hero.cell+direction;
    if(map[dest]==='.'){
      move(hero,dest,t);nextMove=t+175;
      if(caught(t))return;
      if(gems.has(dest))return quiz();
      if(!gems.size&&dest===center)return finish(true);
    }
  }
  if(caught(t))return;
  if(t>=nextHunt){
    nextHunt=t+Number($('speed').value);
    for(const b of beasts){
      const dest=path(b.cell,hero.cell)[0];
      if(dest!==undefined&&!beasts.some(other=>other.cell===dest))move(b,dest,t);
    }
    caught(t);
  }
}
let last=-100;
function frame(t){
  if(t-last>=(state==='run'?30:85)){
    last=t;
    if(state==='run')tick(t);
    draw(canvas,map,hero,beasts,gems,route,t,state==='run'&&t<shield);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

$('audio').onclick=()=>{
  const muted=$('audio').getAttribute('aria-pressed')!=='true';
  sound.mute(muted);
  $('audio').setAttribute('aria-pressed',String(muted));
  $('audio').textContent=muted?'🔇':'🔊';
};
