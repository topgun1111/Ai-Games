/// <reference types="vite/client" />
import {loadPictures,pictureOf,type WordPictures} from '../../engine/pictures';
import {createUnitPicker,type UnitPicker} from '../../engine/unit-picker';
import {closedNote,homeUrl,storeKey,world} from '../../engine/world';
import {listUnits,type BankUnit,type BankWord} from '../../engine/bank';
import {Deck,Game,SLICES,SOLO,pickSlice,type Mode,type Quiz} from './rules';
import {Wheel} from './wheel';
import {WheelAudio,type Level} from './audio';
import confettiUrl from './img/confetti.webp';

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const make=(tag:string,cls='',text='')=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
const wait=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const audio=new WheelAudio(),query=new URLSearchParams(location.search),test=query.get('test')==='1';
const wheel=new Wheel(el<HTMLCanvasElement>('wheel'),speed=>audio.play(('tick'+(1+Math.floor(Math.random()*3))) as 'tick1',Math.min(1,.3+speed/9),.93+Math.random()*.16));
const COLOURS=['red','blue','green','yellow'],NAMES=['Red team','Blue team','Green team','Yellow team'];
let picker:UnitPicker,drafts=query.get('drafts')==='1',units:BankUnit[]=[],unitKey='',pictures:WordPictures;
let game:Game,deck:Deck,quiz:Quiz|null=null,run=0,busy=true,answered=true,goOn=()=>{},force:number|null=null;
const missed=new Map<string,{text:string;word?:BankWord}>();

// ---- Ayarlar (yalnız bu cihazda; öğrenci bilgisi yok) ----
const KEY=storeKey('word-wheel'),saved=(()=>{try{return JSON.parse(localStorage.getItem(KEY)??'{}') as Record<string,unknown>;}catch{return {};}})();
const pick=(name:string)=>document.querySelector<HTMLInputElement>(`input[name=${name}]:checked`)!.value;
/** Tek kişilik oyunun en iyi puanı: ünite ve soru türü başına, yalnız bu cihazda, adsız. */
const best=(saved.best&&typeof saved.best==='object'?saved.best:{}) as Record<string,number>;
const spins=()=>[el<HTMLButtonElement>('spin-left'),el<HTMLButtonElement>('spin-right')];
let quality:'low'|'high'='high',auto=true;
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({teams:pick('teams'),mode:pick('mode'),rounds:pick('rounds'),timer:pick('timer'),sound:audio.level,quality:auto?'auto':quality,found:quality,best}));}catch{/* saklanamazsa oyun yine çalışır */}};
for(const name of ['teams','mode','rounds','timer']){const i=[...document.querySelectorAll<HTMLInputElement>(`input[name=${name}]`)].find(x=>x.value===saved[name]);if(i)i.checked=true;}
if(saved.sound===0||saved.sound===1)audio.set(saved.sound);
function setQuality(q:'low'|'high',byDevice:boolean){
  quality=q;auto=byDevice;document.documentElement.dataset.quality=q;
  for(const i of document.querySelectorAll<HTMLInputElement>('input[name=quality]'))i.checked=i.value===(auto?'auto':q);
  el('quality-now').textContent=auto?`${world?'Now':'Şu an'}: ${q==='low'?'Low':'High'}`:'';layout();
}
function show(screen:'menu'|'play'|'result'){
  document.body.dataset.screen=screen;for(const id of ['menu','play','result'])el(id).hidden=id!==screen;
  el('home').hidden=screen==='menu';el('site').hidden=screen!=='menu';if(screen!=='play'){el('quiz').hidden=true;el('flash').hidden=true;audio.hush(false);}layout();
}
function layout(){
  const spot=el('spot');if(el('play').hidden)return;const r=spot.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  // Çark, iki yanındaki SPIN düğmelerinin altına girmez (düğme atarken %6 büyür).
  const free=spins().map(b=>{const k=b.getBoundingClientRect(),w=b.offsetWidth*.53+6;return 2*(Math.hypot(k.left+k.width/2-x,k.top+k.height/2-y)-w);});
  wheel.resize(Math.max(180,Math.min(r.width*.97,r.height*.93,...free)),quality==='low');
}
const note=(text:string)=>{el('note').textContent=text;el('note').hidden=!text;};

// ---- Menü ----
/** Tek kişilik oyunda "Turns each" yerine canlar ve en iyi puan görünür. */
const bestKey=()=>{const c=picker.choice;return `${c.grade}-${c.unit??'all'}-${pick('mode')}`;};
function who(){
  const solo=pick('teams')==='1';el('rounds').hidden=solo;el('solo').hidden=!solo;
  const b=picker?.ready?best[bestKey()]??0:0;el('best').textContent=b?`Best score: ${b}`:'No best score yet';
}
async function openPicker(){
  picker=await createUnitPicker(el('units'),{need:{words:4},drafts,onchange:()=>{note('');who();}});who();
  el('sign').hidden=!picker.ready;el('closed').hidden=picker.ready;
  if(!picker.ready){
    if(world){closedNote(el('closed'));return;}
    let reached=true;try{await listUnits();}catch{reached=false;}
    el('closed').querySelector('h2')!.textContent=reached?'Kelimeler henüz onaylanmadı':'Kelime bankası açılamadı';
    el('closed-text').textContent=reached?'Oyun yalnız öğretmenin onayladığı kelimeleri kullanır. Bankada bir üniteyi açıp “Onayla” düğmesine basın, sonra bu sayfayı yenileyin.':'Bu adreste PHP çalışmıyor ya da bağlantı yok. Başlangıç kelimeleriyle deneyebilirsiniz.';
    return;
  }
  if(drafts)note('Preview: these words are not approved by the teacher yet.');
  else{const g=Number(query.get('grade')),u=Number(query.get('unit')),c=picker.choice;if(g&&(c.grade!==g||u&&c.unit!==u))note('That unit is not approved yet. You can choose another one.');}
}
const tap=()=>{audio.unlock();audio.play('tap');};
el('try-drafts').onclick=()=>{tap();drafts=true;void openPicker();};
for(const i of document.querySelectorAll('#sign input'))i.addEventListener('change',()=>{tap();who();});
el('sign').onsubmit=e=>{e.preventDefault();audio.unlock();save();void start();};
async function start(){
  const button=el<HTMLButtonElement>('start'),me=++run;button.disabled=true;
  try{
    const c=picker.choice,key=`${c.grade}-${c.unit??'all'}`;
    if(key!==unitKey){const loaded=await picker.load();if(me!==run)return;units=loaded;unitKey=key;pictures=await loadPictures(units);void audio.voice.prepare(units);}
    await ready;if(me===run)begin();
  }catch{note('The word bank did not answer. Check the connection and try again.');}
  finally{button.disabled=false;}
}

// ---- Oyun ----
function begin(){
  const me=++run,mode=pick('mode') as Mode;
  if(mode==='listening'&&audio.level===0){audio.set(1);soundIcon();}
  deck=new Deck(units,mode,audio.level>0);game=pick('teams')==='1'?new Game(1,SOLO.turns,SOLO.hearts):new Game(Number(pick('teams')),Number(pick('rounds')));missed.clear();
  document.body.dataset.teams=String(game.teams);
  el('cards').replaceChildren(...game.scores.map((_,i)=>{
    const card=make('div',`team ${COLOURS[i]}`),who=make('div','who');card.id='team'+i;
    who.append(make('b','name',game.teams===1?'You':NAMES[i]),make('output','','0'),make('span',game.solo?'hearts':'pips'));card.append(make('i','kid'),who);return card;
  }));
  show('play');turn(me);
}
function mood(team:number,m:'idle'|'happy'|'sad'){const k=el('team'+team)?.querySelector<HTMLElement>('.kid');if(k)k.dataset.mood=m;}
function hearts(p:Element){p.replaceChildren(...Array.from({length:SOLO.hearts},(_,k)=>make('i',k<game.hearts?'':'off')));p.setAttribute('role','img');p.setAttribute('aria-label',`${game.hearts} hearts left`);}
function board(){
  game.scores.forEach((s,i)=>{
    const c=el('team'+i),o=c.querySelector('output')!,p=c.querySelector('.pips,.hearts')!;c.classList.toggle('on',game.turn===i&&!game.done);
    if(o.textContent!==String(s)){const up=s>Number(o.textContent);o.textContent=String(s);c.classList.remove('gain','drop');void c.offsetWidth;c.classList.add(up?'gain':'drop');}
    if(game.solo){
      c.querySelector('.name')!.textContent=`Turn ${game.round} of ${game.rounds}`;
      hearts(p);return;
    }
    p.replaceChildren(...Array.from({length:game.rounds},(_,k)=>make('i',k<game.left[i]?'':'off')));p.setAttribute('aria-label',`${game.left[i]} turns left`);
  });
}
const teamName=(i:number)=>game.teams===1?'You':NAMES[i];
function turn(me:number){
  if(me!==run)return;quiz=null;el('quiz').hidden=true;audio.hush(false);
  if(game.done){void finish(me);return;}
  game.scores.forEach((_,i)=>mood(i,'idle'));board();
  el('tell').textContent=game.teams===1?'Spin the wheel!':`${teamName(game.turn)}, spin the wheel!`;
  // İki takımda soldaki düğme kırmızının, sağdaki mavinindir: sırası gelmeyenin düğmesi çevirmez.
  spins().forEach((b,i)=>{b.disabled=game.teams===2&&i!==game.turn;});busy=false;document.body.dataset.wait='1';
}
async function spin(){
  if(busy||wheel.spinning||el('play').hidden)return;
  const me=run,score=game.scores[game.turn],i=force??pickSlice(score);force=null;busy=true;delete document.body.dataset.wait;
  audio.unlock();audio.play('spin_start',.9);for(const b of spins())b.disabled=true;el('tell').textContent='';
  const {frame}=await wheel.spin(i,test?.5:calm()?1.6:4.2+Math.random()*1.4);
  if(auto&&quality==='high'&&frame>42&&!test){setQuality('low',true);save();}
  if(me!==run)return;
  const got=game.land(i),t=game.turn,s=SLICES[i];
  if(got.kind==='question'){
    if(got.points===10000){audio.play('big_win');confetti();}else audio.play('win',.7);
    await flash('good',got.points===10000?'WOW!':'For',String(got.points),'points',test?150:1150);if(me===run)ask(me);return;
  }
  if(s.kind==='bonus'){audio.play('bonus');mood(t,'happy');board();await flash('bonus','BONUS','× 2',`${game.scores[t]} points. Spin again!`,test?200:2100);if(me===run)turn(me);return;}
  audio.play(got.kind==='bankrupt'?'bankrupt':'lose_turn');mood(t,'sad');board();
  await flash('bad','Oh no!',got.kind==='bankrupt'?'BANKRUPT':'LOSE A TURN',got.kind==='bankrupt'?'All your points are gone.':game.solo?'You lose a heart!':'Next time!',test?200:2300);
  if(me!==run)return;game.next();if(!game.done)audio.play('turn',.7);turn(me);
}
async function flash(kind:string,small:string,big:string,rest:string,ms:number){
  const f=el('flash');f.className=kind;f.querySelector('p')!.textContent=small;f.querySelector('b')!.textContent=big;f.querySelector('span')!.textContent=rest;f.hidden=false;await wait(ms);f.hidden=true;
}

// ---- Soru ----
function ask(me:number){
  const q=quiz=deck.next();
  if(!q){note(`This ${world?'level':'unit'} does not have enough words for the game.`);show('menu');return;}
  answered=false;audio.hush(true);
  const box=el('quiz');box.className=`${q.kind} ${q.options[0].picture?'pics':'texts'} ${COLOURS[game.turn]}`;
  el('worth').textContent=`${game.pending}`;el('ask').textContent=q.ask;
  const card=el('card');card.hidden=!q.picture;if(q.picture)pictures.show(card.querySelector('i')!,q.picture);
  el('hear').hidden=!(q.voice||q.kind==='find');
  const text=el('text');text.replaceChildren();text.hidden=!q.text;
  if(q.text)q.text.split('_____').forEach((t,i)=>{if(i)text.append(make('span','blank'));text.append(t);});
  el('options').replaceChildren(...q.options.map((o,i)=>{
    const b=make('button','option') as HTMLButtonElement;b.type='button';b.dataset.i=String(i);
    if(o.picture){const p=make('i');pictures.show(p,o.picture);b.append(p);b.setAttribute('aria-label',`Picture ${i+1}`);}else b.append(make('span','',o.text));
    b.onclick=()=>answer(me,i);return b;
  }));
  el('next').hidden=true;box.hidden=false;fit();void document.fonts?.ready.then(()=>{if(quiz===q)fit();});
  if(q.voice)setTimeout(()=>{if(me===run&&quiz===q&&!answered)void audio.voice.say(q.voice!,{voice:q.voiceWho});},test?0:420);
  clock(me,q,Number(pick('timer')));
}
/** Uzun seçenekler kutusuna sığana kadar küçülür. */
function fit(){
  for(const n of document.querySelectorAll<HTMLElement>('.texts .option span,#text')){
    n.style.fontSize='';if(!n.offsetParent)continue;
    const box=n.parentElement!,base=parseFloat(getComputedStyle(n).fontSize),over=()=>{
      const kids=[...box.children].filter(k=>(k as HTMLElement).offsetHeight) as HTMLElement[],gap=parseFloat(getComputedStyle(box).rowGap)||0;
      return n.scrollWidth>n.clientWidth+1||kids.reduce((h,k)=>h+k.offsetHeight,gap*(kids.length-1))>box.clientHeight+1;
    };
    for(let k=1;k>.55&&over();k-=.06)n.style.fontSize=base*k+'px';
  }
}
let clockTimer=0;
function clock(me:number,q:Quiz,seconds:number){
  clearInterval(clockTimer);const c=el('clock');c.hidden=!seconds;if(!seconds)return;
  let left=seconds;const paint=()=>{c.querySelector('span')!.textContent=String(left);c.style.setProperty('--left',String(left/seconds));c.classList.toggle('hot',left<=5);};paint();
  clockTimer=window.setInterval(()=>{if(me!==run||quiz!==q||answered){clearInterval(clockTimer);return;}if(document.hidden)return;left--;paint();if(left<=5&&left>0)audio.play('tick1',.8);if(left<=0)answer(me,-1);},1000);
}
function answer(me:number,i:number){
  const q=quiz;if(!q||answered||me!==run)return;answered=true;clearInterval(clockTimer);audio.voice.stop();
  const ok=i===q.answer,t=game.turn,won=game.pending;game.answer(ok);
  document.querySelectorAll<HTMLButtonElement>('.option').forEach((b,k)=>{b.disabled=true;b.classList.add(k===q.answer?'yes':k===i?'no':'dim');});
  const gap=document.querySelector('#text .blank');if(gap){gap.textContent=q.options[q.answer].text!;gap.classList.add('full');}
  audio.play(ok?'right':'wrong');mood(t,ok?'happy':'sad');
  if(ok){for(let k=0;k<Math.min(6,Math.ceil(won/200));k++)setTimeout(()=>audio.play('coin',.6,.95+k*.04),260+k*85);}
  else{const key=q.word?.en??q.say;missed.set(key,{text:key,word:q.word});}
  el('ask').textContent=ok?(won>=10000?'Fantastic!':['Great!','Well done!','Brilliant!','That’s right!'][Math.floor(Math.random()*4)]):i<0?'Time’s up!':'Not quite.';
  if(!ok&&game.solo){const h=make('span','hearts');hearts(h);el('ask').append(h);}
  el('quiz').classList.add(ok?'won':'lost');
  const heard=wait(test?60:380).then(()=>me===run&&quiz===q?audio.voice.say(q.say,{voice:q.sayWho}):undefined).catch(()=>undefined);
  let gone=false;const next=()=>{if(gone||me!==run)return;gone=true;goOn=()=>{};if(won>=10000&&ok)confetti();game.next();if(!game.done)audio.play('turn',.6);turn(me);};
  el('clock').hidden=true;goOn=next;const button=el('next');button.hidden=false;button.focus({preventScroll:true});
  // Doğruysa ses bitince kendisi geçer; yanlışsa sınıf doğru cevaba baksın diye düğmeyi bekler.
  if(ok)void Promise.all([Promise.race([heard,wait(6000)]),wait(test?100:1700)]).then(()=>wait(test?0:500)).then(next);
}
el('next').onclick=()=>{tap();goOn();};
el('hear').onclick=()=>{if(quiz)void audio.voice.say(quiz.voice??quiz.say,{voice:quiz.voiceWho});};
for(const b of spins())b.onclick=()=>void spin();el('wheel').onclick=()=>void spin();

// ---- Sonuç ----
async function finish(me:number){
  board();await wait(test?50:500);if(me!==run)return;
  const rank=game.ranking,first=rank.filter(r=>r.place===1),solo=game.solo,record=solo&&game.top>(best[unitKey+'-'+deck.mode]??0);
  if(record){best[unitKey+'-'+deck.mode]=game.top;save();}
  el('podium').replaceChildren(...(solo?rank:[rank[1],rank[0],rank[2],rank[3]].filter(Boolean)).map(r=>{
    const d=make('div',`step p${r.place} ${COLOURS[r.team]}`),k=make('i','kid');k.dataset.mood=r.place===1&&(r.score>0||!solo)?'happy':'idle';
    d.append(k,make('b','',String(r.score)),make('span','',solo?'points':String(r.place)));return d;
  }));
  el('result-title').textContent=solo?(record?'New best score!':game.hearts?'You did it!':'Game over!'):first.length>1?'It’s a draw!':`${teamName(first[0].team)} wins!`;
  el('result-text').textContent=solo?`Right answers: ${game.right[0]}. Best score: ${best[unitKey+'-'+deck.mode]??0}`:missed.size?'Listen again to these:':'No mistakes. Fantastic!';
  if(solo&&missed.size)el('result-text').textContent+='. Listen again to these:';
  el('words').replaceChildren(...[...missed.values()].map(({text,word})=>{
    const li=make('li'),b=make('button') as HTMLButtonElement,key=word&&pictureOf(word);b.type='button';if(key){const p=make('i');pictures.show(p,key);b.append(p);}
    b.append(make('b','',text));b.setAttribute('aria-label','Hear '+text);b.onclick=()=>void audio.voice.say(text);li.append(b);return li;
  }));
  show('result');audio.play('big_win');confetti();setTimeout(()=>{if(me===run)void audio.voice.cheer();},700);
}
el('again').onclick=()=>{tap();begin();};
const menu=()=>{run++;busy=true;quiz=null;audio.voice.stop();who();show('menu');};
el<HTMLAnchorElement>('site').href=homeUrl(location.search);
el('to-menu').onclick=()=>{tap();menu();};el('home').onclick=()=>{tap();menu();};

// ---- Konfeti: 48 karelik hazır görüntü, 16 kare/sn ----
let paper:HTMLImageElement|undefined,party=0;
function confetti(){
  if(quality==='low'||calm())return;
  audio.play('confetti',.8);const c=el<HTMLCanvasElement>('confetti'),g=c.getContext('2d')!,t0=performance.now(),me=++party;
  const go=()=>{const S=Math.min(1080,Math.max(innerWidth,innerHeight));c.width=c.height=S;const step=()=>{const f=Math.floor((performance.now()-t0)/1000*16);g.clearRect(0,0,S,S);if(f>=48||me!==party)return;g.drawImage(paper!,f%8*360,Math.floor(f/8)*360,360,360,0,0,S,S);requestAnimationFrame(step);};step();};
  if(paper?.complete)go();else{paper=new Image();paper.onload=go;paper.src=confettiUrl;}
}

// ---- Araçlar ----
function soundIcon(){el('sound').dataset.level=String(audio.level);el('sound').setAttribute('aria-label',['Sound off','Effects and voice only','Sound on'][audio.level]);}
el('sound').onclick=()=>{audio.unlock();audio.set((audio.level?audio.level-1:2) as Level);soundIcon();audio.play('tap');save();};
const dialog=(id:string)=>{const d=el<HTMLDialogElement>(id);tap();if(d.showModal)d.showModal();else d.setAttribute('open','');};
el('help').onclick=()=>dialog('how');el('gear').onclick=()=>dialog('settings');
for(const id of ['how','settings'])el(id+'-ok').onclick=()=>{tap();const d=el<HTMLDialogElement>(id);if(d.close)d.close();else d.removeAttribute('open');};
for(const i of document.querySelectorAll<HTMLInputElement>('input[name=quality]'))i.addEventListener('change',()=>{tap();setQuality(i.value==='low'?'low':'high',i.value==='auto');save();});
const full=el('full');if(!document.documentElement.requestFullscreen)full.hidden=true;
full.onclick=()=>{tap();void (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{});};
addEventListener('resize',()=>{layout();if(!el('quiz').hidden)fit();});document.addEventListener('visibilitychange',()=>audio.refresh());
addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||el('play').hidden)return;
  if(!el('quiz').hidden){const n=Number(e.key);if(n>=1&&n<=4)document.querySelector<HTMLButtonElement>(`.option[data-i="${n-1}"]`)?.click();return;}
  if((e.key===' '||e.key==='Enter')&&document.activeElement?.tagName!=='BUTTON'){e.preventDefault();void spin();}
});
soundIcon();
const known=saved.quality==='low'||saved.quality==='high'?saved.quality:null;setQuality(known??(saved.found==='low'?'low':'high'),!known);
const ready=wheel.load();void openPicker();
if(test)Object.assign(window,{game:{get rules(){return game;},get quiz(){return quiz;},get busy(){return busy;},force:(i:number)=>{force=i;},ask:()=>ask(run),wheel}});
