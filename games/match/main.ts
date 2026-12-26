/// <reference types="vite/client" />
import {loadPictures,pictureOf,type WordPictures} from '../../engine/pictures';
import {createUnitPicker,type UnitPicker} from '../../engine/unit-picker';
import {closedNote,homeUrl,storeKey,world} from '../../engine/world';
import {listUnits,shuffled,type BankUnit} from '../../engine/bank';
import {Match,OctoBrain,Chest,chooseWords,deal,chestSentences,type Card,type Flip,type Mode,type Players} from './rules';
import {Clam,calm,el,frame,layout,make,preload,smooth,tween,wait} from './view';
import {GameAudio,type Level} from './audio';
import {Stage,type Quality} from './stage';

const audio=new GameAudio(),stage=new Stage(el<HTMLCanvasElement>('back'),el<HTMLCanvasElement>('front'),()=>applyQuality());
const query=new URLSearchParams(location.search),NEED={words:4};
let picker:UnitPicker,drafts=query.get('drafts')==='1';
let units:BankUnit[]=[],unitKey='',pictures:WordPictures;
let match:Match,clams:Clam[]=[],octo:OctoBrain,busy=true,run=0,lastWord='',skip=()=>{};
const usedWords=new Set<string>(),usedLocks=new Set<string>();
const TEAMS={solo:['You'],teams:['Red team','Blue team'],octo:['You','Octo']};

// ---- Ayarlar (yalnız bu cihazda; öğrenci bilgisi yok) ----
const KEY=storeKey('word-match');
const saved=(()=>{try{return JSON.parse(localStorage.getItem(KEY)??'{}') as Record<string,unknown>;}catch{return {};}})();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({players:pick('players'),mode:pick('mode'),size:pick('size'),tricks:el<HTMLInputElement>('tricks').checked,sound:audio.level,quality:stage.auto?'auto':stage.quality,found:stage.quality}));}catch{/* saklanamazsa oyun yine çalışır */}};
const pick=(name:string)=>document.querySelector<HTMLInputElement>(`input[name=${name}]:checked`)!.value;
for(const name of ['players','mode','size']){const i=[...document.querySelectorAll<HTMLInputElement>(`input[name=${name}]`)].find(x=>x.value===saved[name]);if(i)i.checked=true;}
if(world&&pick('mode')==='tr')document.querySelector<HTMLInputElement>('input[name=mode][value=pic]')!.checked=true;
if(saved.tricks===false)el<HTMLInputElement>('tricks').checked=false;
if(saved.sound===0||saved.sound===1)audio.set(saved.sound);

// ---- Görüntü kalitesi ----
const LEVELS=['low','medium','high'];
function applyQuality(){
  document.documentElement.dataset.quality=stage.quality;
  for(const i of document.querySelectorAll<HTMLInputElement>('input[name=quality]'))i.checked=i.value===(stage.auto?'auto':stage.quality);
  el('quality-now').textContent=stage.auto?`${world?'Now':'Şu an'}: ${{low:'Low',medium:'Medium',high:'High'}[stage.quality]}`:'';
  relayout();save();
}
/** Otomatikte cihazın geçen sefer bulunan basamağından başlanır; yeniden "Auto" seçmek ölçümü baştan yapar. */
const chosen=LEVELS.includes(String(saved.quality))?saved.quality as Quality:null;
stage.set(chosen??(LEVELS.includes(String(saved.found))?saved.found as Quality:'high'),!chosen);

function show(screen:'menu'|'play'|'chest'|'result'){
  document.body.dataset.screen=screen;
  for(const id of ['menu','play','chest','result'])el(id).hidden=id!==screen;
  el('home').hidden=screen==='menu';el('site').hidden=screen!=='menu';
}
function note(text:string){el('note').textContent=text;el('note').hidden=!text;}

// ---- Menü ----
async function openPicker(){
  picker=await createUnitPicker(el('units'),{need:NEED,drafts,onchange:()=>note('')});
  el('sign').hidden=!picker.ready;el('closed').hidden=picker.ready;
  if(!picker.ready){
    if(world){closedNote(el('closed'));return;}
    let reached=true;try{await listUnits();}catch{reached=false;}
    el('closed').querySelector('h2')!.textContent=reached?'Kelimeler henüz onaylanmadı':'Kelime bankası açılamadı';
    el('closed-text').textContent=reached?'Oyun yalnız öğretmenin onayladığı kelimeleri kullanır. Bankada bir üniteyi açıp “Onayla” düğmesine basın, sonra bu sayfayı yenileyin.':'Bu adreste PHP çalışmıyor ya da bağlantı yok. Başlangıç kelimeleriyle deneyebilirsiniz.';
    return;
  }
  if(drafts)note('Preview: these words are not approved by the teacher yet.');
  else{
    const g=Number(query.get('grade')),u=Number(query.get('unit')),c=picker.choice;
    if(g&&u&&(c.grade!==g||c.unit!==u))note(`Grade ${g}, Unit ${u} has no approved words yet. Choose another unit.`);
  }
}
el('try-drafts').onclick=()=>{tap();drafts=true;void openPicker();};
el('sign').onsubmit=e=>{e.preventDefault();audio.unlock();save();void start();};
for(const i of document.querySelectorAll('#sign input'))i.addEventListener('change',()=>{tap();tricksBox();});
const tricksBox=()=>el('tricks-box').classList.toggle('off',pick('players')==='octo');
const tap=()=>{audio.unlock();audio.play('tap');};

async function start(){
  const button=el<HTMLButtonElement>('dive'),me=++run;
  button.disabled=true;
  try{
    const c=picker.choice,key=`${c.grade}-${c.unit??'all'}`;
    if(key!==unitKey){
      const loaded=await picker.load();
      if(me!==run)return;
      units=loaded;unitKey=key;usedWords.clear();usedLocks.clear();
      pictures=await loadPictures(units);
      void audio.voice.prepare(units);
    }
    await preload(stage.quality==='low');
    if(me===run)await round(me);
  }catch{note('The word bank did not answer. Check the connection and try again.');}
  finally{button.disabled=false;}
}

// ---- Tur ----
async function round(me:number){
  const mode=pick('mode') as Mode,players=pick('players') as Players,want=Number(pick('size'))/2;
  if(mode==='sound'&&audio.level===0){audio.set(1);soundIcon();}
  const pool=units.flatMap(u=>u.words).filter(w=>!world||mode==='sound'||!!pictureOf(w));
  if(pool.length&&pool.every(w=>usedWords.has(w.id)))usedWords.clear();
  const words=chooseWords(pool,want,mode,usedWords);
  if(words.length<2){note(`This ${world?'level':'unit'} does not have enough words for the game.`);show('menu');return;}
  words.forEach(w=>usedWords.add(w.id));
  match=new Match(deal(words,mode,Math.random,world),players,el<HTMLInputElement>('tricks').checked);octo=new OctoBrain();
  const skins=shuffled(match.cards.map((_,i)=>i%3));
  clams=match.cards.map(c=>new Clam(c,skins[c.id],pictures));
  for(const c of clams)c.node.onclick=()=>void choose(c.card.id);
  el('board').replaceChildren(...[...clams].sort((a,b)=>a.card.slot-b.card.slot).map(c=>c.node));
  document.body.dataset.players=players;busy=true;lastWord='';
  TEAMS[players].forEach((name,i)=>{el('team'+i).querySelector('.name')!.textContent=name;});
  say(picker.title+(words.length<want?` · ${words.length} pairs`:''));
  show('play');scores();relayout();
  for(const c of clams)c.show(0);
  await intro(me);if(me!==run)return;
  busy=false;announce();
}
async function intro(me:number){
  if(calm())return;
  const rect=el('board').getBoundingClientRect();
  clams.forEach(c=>{c.node.style.opacity='0';});
  audio.play('swap',.6);
  await Promise.all(clams.map(async c=>{
    await wait(c.card.slot*45);if(me!==run)return;
    c.node.style.opacity='1';const s=c.spot;
    await tween(380,t=>{const q=1-(1-t)**3;c.move(s.x,s.y-(1-q)*rect.height*.35,.7+.3*q);});
    stage.burst(rect.left+s.x+s.w/2,rect.top+s.y+s.h*.8,3,.7);
  }));
}
function relayout(){
  if(document.body.dataset.screen!=='play')return;
  const b=el('board');layout(clams,b.clientWidth,b.clientHeight);
  for(const c of clams)if(c.card.open&&c.card.owner===null)c.lift(true,size());
}
const size=()=>({w:el('board').clientWidth,h:el('board').clientHeight});
addEventListener('resize',()=>{relayout();requestAnimationFrame(relayout);});

function scores(){
  match.scores.forEach((s,i)=>{
    const t=el('team'+i),o=t.querySelector('output')!,b=t.querySelector<HTMLButtonElement>('.sonar')!;
    if(o.textContent!==String(s)&&s){t.classList.remove('gain');void t.offsetWidth;t.classList.add('gain');}
    o.textContent=String(s);
    b.querySelector('span')!.textContent=String(match.sonars[i]);b.setAttribute('aria-label',`Sonar, ${match.sonars[i]} left`);
    b.disabled=!match.sonars[i]||match.turn!==i||!!match.opened||match.done;
    t.classList.toggle('on',match.turn===i&&!match.done);
  });
  el('tries').textContent=String(match.tries);el('pairs').textContent=`${match.found}/${match.pairs}`;
}
/** Alttaki büyük yazı: sınıfın en arkasından da okunur. */
function say(text:string,card?:Card,both=false){
  const pic=el('tray-pic'),key=card&&pictureOf(card.word),showPic=!!key&&(both||card?.face==='pic');
  pic.hidden=!showPic;if(showPic)pictures.show(pic,key);
  el('tray-text').textContent=text;el('tray').classList.toggle('pair',both);
  const hear=both||card?.face==='sound'||card?.face==='en'&&pick('mode')!=='sound';
  lastWord=hear?card!.word.en:'';el('again').hidden=!hear;
}
const announce=()=>{
  if(match.players==='solo')say('Open two clams.');
  else if(match.players==='octo')say(match.turn?'Octo is thinking…':'Your turn. Open two clams.');
  else say(`${TEAMS.teams[match.turn]}, open two clams.`);
};
const front=(c:Card)=>c.face==='tr'?c.word.tr:c.face==='sound'?'Listen!':c.face==='pic'?'?':c.word.en;

async function choose(id:number,byOcto=false){
  const clam=clams[id],me=run;
  if(!clam)return;
  if(clam.card.open||clam.card.owner!==null){if(clam.card.face!=='tr'&&(clam.card.owner!==null||clam.card.face!=='en'||pick('mode')!=='sound')&&clam.card.face!=='pic')void audio.say(clam.card.word.en);skip();return;}
  if(busy&&!byOcto){skip();return;}
  audio.unlock();
  const beside=match.opened,result=match.flip(id);
  if(result.kind==='no')return;
  octo.see(clam.card);scores();
  audio.play((['open1','open2','open3'] as const)[Math.floor(Math.random()*3)]);
  bubbles(clam);clam.lift(true,size(),beside?clams[beside.id]:undefined);clam.label();
  const swing=clam.swing(true);
  say(front(clam.card),clam.card);
  // Dinleme eşleşmesinde yazılı kelime okunmaz; yoksa cevap verilmiş olur.
  if(clam.card.face==='sound'||clam.card.face==='en'&&pick('mode')!=='sound')void audio.say(clam.card.word.en);
  if(result.kind==='first')return;
  busy=true;await swing;await wait(result.kind==='match'?260:420);if(me!==run)return;
  if(result.kind==='match')await good(result,me);else await bad(result,me);
}
function bubbles(c:Clam){const r=c.node.getBoundingClientRect();stage.burst(r.left+r.width/2,r.top+r.height*.62,9,Math.min(1.5,Math.max(.6,r.width/190)));}

/** Bekleme; oyuncu dokunursa kısalır. */
const pause=(ms:number)=>new Promise<void>(r=>{const t=setTimeout(r,ms);skip=()=>{clearTimeout(t);r();};});

async function good(r:Extract<Flip,{kind:'match'}>,me:number){
  const w=r.cards[0].word,pair=r.cards.map(c=>clams[c.id]);
  audio.play(r.cards[0].gold?'gold':r.streak>2?'match3':r.streak===2?'match2':'match');
  say(world?w.en:`${w.en} = ${w.tr}`,r.cards[0],true);
  const team=el('team'+match.turn),target=team.querySelector('.gem')!;
  await Promise.all(pair.map(async(c,i)=>{
    const from=c.pearlRect();stage.sparkle(from.left+from.width/2,from.top+from.height/2,r.cards[0].gold?30:18);
    await wait(180+i*130);if(me!==run)return;
    const p=make('i','flying'+(r.cards[0].gold?' gold':''));p.style.width=p.style.height=from.width+'px';document.body.append(p);c.hidePearl();
    await tween(calm()?200:720,t=>{
      const to=target.getBoundingClientRect(),q=smooth(t),x=from.left+(to.left-from.left)*q,y=from.top+(to.top-from.top)*q-Math.sin(q*Math.PI)*90,k=1+(to.width/from.width-1)*q;
      p.style.transform=`translate(${x}px,${y}px) scale(${k})`;
    });
    p.remove();if(me===run)audio.play('pearl',.8,1+i*.12);
  }));
  if(me!==run)return;
  scores();
  plus(team,`+${r.pearls}`);
  if(r.sonar)plus(team,'+1 sonar',1);
  void audio.say(w.en);
  await pause(1250);if(me!==run)return;
  for(const c of pair){c.won(match.turn);c.lift(false,size());}
  if(r.done){await finish(me);return;}
  busy=false;next(me);
}
function plus(team:HTMLElement,text:string,i=0){const b=make('b','plus',text);b.style.animationDelay=i*.25+'s';team.append(b);setTimeout(()=>b.remove(),1700+i*250);}

async function bad(r:Extract<Flip,{kind:'miss'}>,me:number){
  audio.play('miss');
  const pair=r.cards.map(c=>clams[c.id]);
  for(const c of pair){c.node.classList.add('no');}
  await pause(calm()?2200:1650);if(me!==run)return;
  for(const c of pair){c.node.classList.remove('no');c.lift(false,size());}
  audio.play('close');await Promise.all(pair.map(c=>c.swing(false)));if(me!==run)return;
  const before=match.turn;match.close();for(const c of pair)c.label();octo.rest();scores();
  if(r.trick)await trick(me);if(me!==run)return;
  if(match.turn!==before)audio.play('turn',.8);
  busy=false;next(me);
}
function next(me:number){
  scores();announce();
  if(match.players==='octo'&&match.turn===1)void octoTurn(me);
}
async function octoTurn(me:number){
  busy=true;await wait(900);
  for(let i=0;i<2;i++){
    if(me!==run)return;
    const c=octo.pick(match);
    if(i===0)await choose(c.id,true);else{await wait(1100);if(me!==run)return;await choose(c.id,true);return;}
  }
}

// ---- Ahtapotun oyunu ----
const pet=el('octo');let petFrame=0;
setInterval(()=>{if(pet.hidden&&document.body.dataset.players!=='octo')return;petFrame=(petFrame+1)%12;for(const n of document.querySelectorAll<HTMLElement>('.octo.swim'))frame(n,petFrame);},85);
pet.classList.add('swim');
const mood=(n:HTMLElement,m:'normal'|'happy'|'oops')=>{n.dataset.mood=m;n.classList.toggle('swim',m==='normal');if(m!=='normal')n.style.backgroundPosition='0 0';};
async function trick(me:number){
  const two=match.swap();if(!two)return;
  const [a,b]=two.map(c=>clams[c.id]),board=el('board').getBoundingClientRect(),S=Math.min(230,Math.max(130,board.width*.2));
  say('Look out! Octo swaps two clams!');
  mood(pet,'normal');pet.hidden=false;pet.style.width=pet.style.height=S+'px';
  const from={...a.spot},to={...b.spot},mx=board.left+(from.x+to.x+from.w)/2-S/2,my=board.top+(from.y+to.y)/2-S*.62,side=mx<innerWidth/2?-S*1.2:innerWidth+S*.2;
  const put=(x:number,y:number,r=0)=>{pet.style.transform=`translate(${x}px,${y}px) rotate(${r}deg)`;};
  audio.play('octo');
  await tween(calm()?300:950,t=>{const q=smooth(t);put(side+(mx-side)*q,my-Math.sin(q*Math.PI)*60,(1-q)*(side<0?14:-14));});if(me!==run)return;
  for(const c of [a,b])c.node.classList.add('grab');
  await wait(350);audio.play('swap');
  // İki istiridye zıt yaylarla yer değiştirir; dikkatli bakan takip edebilir.
  await tween(calm()?500:1150,t=>{const q=smooth(t),u=Math.sin(q*Math.PI);a.move(from.x+(to.x-from.x)*q,from.y+(to.y-from.y)*q-u*from.h*.45,1+u*.08);b.move(to.x+(from.x-to.x)*q,to.y+(from.y-to.y)*q+u*from.h*.35,1+u*.04);});
  if(me!==run)return;
  relayout();for(const c of [a,b]){c.node.classList.remove('grab');c.label();bubbles(c);}
  order();mood(pet,'happy');await wait(650);if(me!==run)return;mood(pet,'normal');
  await tween(calm()?200:750,t=>{const q=t*t;put(mx+(-side*.0+innerWidth*(side<0?1.1:-1.3)-mx*(side<0?1:0))*q,my-q*innerHeight*.35,q*16);});
  pet.hidden=true;
}
/** Klavye sırası ekrandaki sırayla aynı kalsın. */
const order=()=>el('board').append(...[...clams].sort((a,b)=>a.card.slot-b.card.slot).map(c=>c.node));

async function sonar(i:number){
  if(busy||match.turn!==i||!match.useSonar())return;
  const me=run;busy=true;scores();audio.play('sonar');
  const board=el('board').getBoundingClientRect(),b=el('team'+i).querySelector('.sonar')!.getBoundingClientRect(),ring=make('i','ring');
  ring.style.left=b.left+b.width/2+'px';ring.style.top=b.top+b.height/2+'px';document.body.append(ring);setTimeout(()=>ring.remove(),1500);
  say('Look carefully!');
  const list=match.closed.map(c=>clams[c.id]);
  await Promise.all(list.map(async c=>{await wait(Math.hypot(board.left+c.spot.x-b.left,board.top+c.spot.y-b.top)*.45);if(me===run){c.node.classList.add('peek');await c.swing(true);}}));
  await wait(1100+list.length*110);if(me!==run)return;
  audio.play('close');await Promise.all(list.map(async c=>{await c.swing(false);c.node.classList.remove('peek');}));if(me!==run)return;
  busy=false;next(me);
}
[0,1].forEach(i=>{el('team'+i).querySelector<HTMLButtonElement>('.sonar')!.onclick=()=>void sonar(i);});
el('again').onclick=()=>{if(lastWord)void audio.say(lastWord);};
el('tray').onclick=e=>{if(e.target!==el('again'))skip();};

// ---- Hazine sandığı ----
async function finish(me:number){
  busy=true;scores();
  const people=match.players==='teams'?2:1,locks=chestSentences(units,people,usedLocks);
  await wait(500);if(me!==run)return;
  for(let i=0;i<locks.length;i++){usedLocks.add(locks[i].id);await chest(new Chest(locks[i]),people===2?(match.turn+i)%2:0,me,i);if(me!==run)return;}
  results();
}
const box=el('box');
const lid=(i:number)=>frame(box,i,5,2);
function chest(c:Chest,team:number,me:number,turn:number):Promise<void>{
  return new Promise(done=>{
    show('chest');lid(0);const panel=el('chest');panel.dataset.team=match.players==='teams'?String(team):'';
    el('lock-who').textContent=match.players==='teams'?`${TEAMS.teams[team]}: put the words in order.`:world?'Listen and put the words in order to open the chest.':'Put the words in order to open the chest.';
    // Türkçesi yerine cümlenin kendisi okunur; yoksa neyin sıralandığı belli olmaz.
    el('lock-tr').textContent=world?'':c.sentence.tr;el('lock-tr').hidden=world;if(world)void audio.say(c.sentence.en);
    const slots=c.words.map(()=>make('span'));el('slots').replaceChildren(...slots);
    const next=el<HTMLButtonElement>('lock-next');next.textContent='Skip';
    let over=false;
    const end=()=>{if(over)return;over=true;next.onclick=null;done();};
    next.onclick=()=>{tap();end();};
    el('lock-hear').onclick=()=>{audio.unlock();void audio.say(c.sentence.en);};
    el('tiles').replaceChildren(...c.tiles.map(t=>{
      const b=make('button','',t.text);b.type='button';
      b.onclick=()=>{
        if(c.open)return;audio.unlock();
        if(!c.put(t.id)){audio.play('nope');b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');return;}
        audio.play('tile',1,1+c.placed*.05);b.disabled=true;slots[c.placed-1].textContent=t.text;
        if(c.open)void opened();
      };
      return b;
    }));
    async function opened(){
      match.scores[team]+=c.pearls;next.hidden=true;
      audio.play('chest');await wait(180);
      await tween(calm()?200:950,t=>lid(Math.round(t*9)));
      const r=box.getBoundingClientRect();stage.sparkle(r.left+r.width/2,r.top+r.height*.5,46);stage.burst(r.left+r.width/2,r.top+r.height*.4,14,1.2);
      plus(box.parentElement!,`+${c.pearls}`);
      await wait(700);if(me!==run){next.hidden=false;return;}
      await Promise.race([audio.say(c.sentence.en),wait(6000)]);await wait(500);
      next.hidden=false;next.textContent=turn===0&&match.players==='teams'?'Next team':'Finish';
      if(me===run&&!over)next.focus();
    }
  });
}

// ---- Sonuç ----
function results(){
  const s=match.scores,win=match.players==='solo'?0:s[0]===s[1]?-1:s[0]>s[1]?0:1,p=match.players;
  show('result');const stars=el('stars'),hero=el('hero');stars.replaceChildren();
  hero.className=win===1?(p==='octo'?'octo':'sub blue'):win<0&&p==='teams'?'duo':'sub red';hero.replaceChildren();
  if(hero.className==='duo')hero.append(make('b','sub red'),make('b','sub blue'));
  hero.style.backgroundPosition='';if(p==='octo'&&win===1)mood(hero,'happy');else delete hero.dataset.mood;
  if(p==='solo')for(let i=0;i<3;i++){const st=make('i',i<match.stars?'star':'star off');st.style.animationDelay=.25+i*.28+'s';stars.append(st);}
  el('result-title').textContent=p==='solo'?['Good dive!','Great dive!','Perfect dive!'][match.stars-1]:win<0?'It’s a draw!':p==='octo'?(win?'Octo wins this time!':'You beat Octo!'):`${TEAMS.teams[win]} wins!`;
  el('result-text').textContent=p==='solo'?`${s[0]} pearls · ${match.tries} tries`:`${TEAMS[p][0]} ${s[0]} · ${TEAMS[p][1]} ${s[1]}`;
  const words=[...new Map(match.cards.map(c=>[c.word.id,c.word])).values()].sort((a,b)=>(match.trouble.get(b.id)??0)-(match.trouble.get(a.id)??0));
  el('words').replaceChildren(...words.map(w=>{
    const li=make('li'),b=make('button');b.type='button';
    const key=pictureOf(w);if(key){const i=make('i');pictures.show(i,key);b.append(i);}
    b.append(make('b','',w.en),make('span','',world?'':w.tr));b.classList.toggle('practise',(match.trouble.get(w.id)??0)>=3);
    b.setAttribute('aria-label',`Hear ${w.en}`);b.onclick=()=>void audio.say(w.en);li.append(b);return li;
  }));
  audio.play('win');if(win>=0&&!(p==='octo'&&win===1))setTimeout(()=>void audio.voice.cheer(),500);
  for(let i=0;i<4;i++)setTimeout(()=>{if(document.body.dataset.screen==='result')stage.sparkle(innerWidth*(.2+Math.random()*.6),innerHeight*(.12+Math.random()*.25),22);},i*380);
}
el('new-round').onclick=()=>{tap();const me=++run;void round(me);};
function menu(){run++;busy=true;skip();audio.voice.stop();pet.hidden=true;show('menu');}
el<HTMLAnchorElement>('site').href=homeUrl(location.search);
el('to-menu').onclick=()=>{tap();menu();};el('home').onclick=()=>{tap();menu();};

// ---- Üst düğmeler ----
const soundIcon=()=>{const b=el('sound');b.dataset.level=String(audio.level);b.setAttribute('aria-label',['Sound off','Sound without music','Sound and music'][audio.level]);};
el('sound').onclick=()=>{audio.unlock();audio.set((audio.level+2)%3 as Level);soundIcon();save();audio.play('tap');};
el('full').onclick=()=>{if(document.fullscreenElement)void document.exitFullscreen();else void document.documentElement.requestFullscreen?.().catch(()=>{});};
if(!document.documentElement.requestFullscreen)el('full').hidden=true;
for(const i of document.querySelectorAll<HTMLInputElement>('input[name=quality]'))i.onchange=()=>{tap();stage.set(i.value==='auto'?'high':i.value as Quality,i.value==='auto');applyQuality();};
el('gear').onclick=()=>{tap();el<HTMLDialogElement>('settings').showModal();};el('settings-ok').onclick=()=>{tap();el<HTMLDialogElement>('settings').close();};
el('help').onclick=()=>{tap();el<HTMLDialogElement>('how').showModal();};el('how-ok').onclick=()=>{tap();el<HTMLDialogElement>('how').close();};
document.addEventListener('visibilitychange',()=>audio.refresh());

// Ok tuşları en yakın istiridyeye gider; Enter ya da boşluk açar.
el('board').addEventListener('keydown',e=>{
  const dir=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]} as Record<string,[number,number]>)[e.key],now=clams.find(c=>c.node===document.activeElement);
  if(!dir||!now)return;
  e.preventDefault();
  const far=(c:Clam)=>{const dx=c.spot.x-now.spot.x,dy=c.spot.y-now.spot.y,along=dx*dir[0]+dy*dir[1],off=Math.abs(dx*dir[1])+Math.abs(dy*dir[0]);return along>4?along+off*2.2:Infinity;};
  const best=clams.filter(c=>c!==now).sort((a,b)=>far(a)-far(b))[0];
  if(best&&far(best)<Infinity)best.node.focus();
});

soundIcon();tricksBox();applyQuality();void openPicker();void document.fonts.ready.then(relayout);
// Testler oyunun durumunu buradan okur; oyuncuya bir üstünlük sağlamaz.
if(query.get('test')==='1')Object.assign(window,{game:{get match(){return match;},get busy(){return busy;},trick:()=>trick(run),results}});
