/// <reference types="vite/client" />
import {Color3} from '@babylonjs/core/Maths/math.color';
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector';
import type {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {listUnits,type BankUnit} from '../../engine/bank';
import {loadPictures,pictureOf,type WordPictures} from '../../engine/pictures';
import {createUnitPicker,type UnitPicker} from '../../engine/unit-picker';
import {closedNote,has3D,homeUrl,noGraphics,storeKey,world} from '../../engine/world';
import {artUrl,Loader,type Models} from './assets';
import {SnakeAudio,type Level} from './audio';
import {Fx} from './fx';
import {Jungle} from './jungle';
import {ARENA,Deck,FRUIT_R,Game,showsPicture,stickerText,stars,type Event,type Mode} from './rules';
import {LEVEL,Stage,type Quality,type Theme} from './scene';
import {SKINS,SnakeView,type Skin} from './snake';
import {Aim} from './steering';
import {BERRY_COLORS,JUICE,Things,WORM_COLORS} from './things';

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const query=new URLSearchParams(location.search),NEED={words:4};
const audio=new SnakeAudio(),calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
let stage:Stage,loader:Loader,models:Models,jungle:Jungle,snake:SnakeView,things:Things,fx:Fx;
let picker:UnitPicker,drafts=query.get('drafts')==='1',units:BankUnit[]=[],unitKey='',pictures:WordPictures|null=null;
let game:Game|null=null,mode:Mode='tr',screen:'load'|'menu'|'play'|'result'='load',paused=false,run=0;

// ---- Ayarlar (yalnız bu cihazda; öğrenci bilgisi yok) ----
const KEY=storeKey('word-snake');
for(const a of document.querySelectorAll<HTMLAnchorElement>('a[href="../../"]'))a.href=homeUrl(location.search);
const saved=(()=>{try{return JSON.parse(localStorage.getItem(KEY)??'{}') as Record<string,unknown>;}catch{return {};}})();
const best=(saved.best??{}) as Record<string,number>;
const pick=(name:string)=>document.querySelector<HTMLInputElement>(`input[name=${name}]:checked`)?.value??'';
const LEVELS:Quality[]=['low','medium','high','ultra'];
let auto=!LEVELS.includes(saved.quality as Quality),quality:Quality=auto?(LEVELS.includes(saved.found as Quality)?saved.found as Quality:firstGuess()):saved.quality as Quality;
if(LEVELS.includes(query.get('quality') as Quality)){auto=false;quality=query.get('quality') as Quality;}
function firstGuess():Quality{const m=(navigator as {deviceMemory?:number}).deviceMemory??8,c=navigator.hardwareConcurrency??4;return m<=2?'low':m<4||c<=4&&Math.min(screen_().w,screen_().h)<700?'medium':'high';}
function screen_(){return {w:innerWidth,h:innerHeight};}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({mode:pick('mode'),time:pick('time'),skin:pick('skin'),theme:pick('theme'),steer:pick('steer'),guide:pick('guide'),sound:audio.level,quality:auto?'auto':quality,found:quality,best}));}catch{/* saklanamazsa oyun yine çalışır */}};

// ---- Kurulum ----
async function boot(){
  for(const k of SKINS){
    const l=document.createElement('label');l.innerHTML=`<input type="radio" name="skin" value="${k}"${k==='emerald'?' checked':''}><span></span>`;
    l.querySelector('input')!.setAttribute('aria-label',k);(l.querySelector('span') as HTMLElement).style.backgroundImage=`url("${artUrl(k+'_body.webp')}")`;el('skins').append(l);
  }
  for(const name of ['mode','time','skin','theme','steer','guide']){const i=[...document.querySelectorAll<HTMLInputElement>(`input[name=${name}]`)].find(x=>x.value===saved[name]);if(i)i.checked=true;}
  if(world&&pick('mode')==='tr')document.querySelector<HTMLInputElement>('input[name=mode][value=pic]')!.checked=true;
  for(const name of ['skin','theme'])if(query.get(name)){const i=[...document.querySelectorAll<HTMLInputElement>(`input[name=${name}]`)].find(x=>x.value===query.get(name));if(i)i.checked=true;}
  if(saved.sound===0||saved.sound===1)audio.set(saved.sound);soundIcon();
  stage=new Stage(el<HTMLCanvasElement>('view'));stage.quality=quality;
  loader=new Loader(stage.scene,share=>{(el('bar').firstElementChild as HTMLElement).style.transform=`scaleX(${Math.max(.02,share)})`;el('bar').setAttribute('aria-valuenow',String(Math.round(share*100)));});
  const T=(n:string,o={})=>loader.texture(n,o),small=LEVEL[quality].small,theme=pick('theme') as Theme;
  const names=['stone','stone_n','bark','bark_n','leaf','leaf_n','fruits','fruits_n','body_n','head_n','eye'];
  const fonts=Promise.all(['800 40px Sansita','700 20px Andika'].map(f=>document.fonts.load(f,'Aağşİ'))).catch(()=>{});
  const [m,ground,ground_n,...rest]=await Promise.all([loader.models(),T(small?'ground_s':'ground',{aniso:8}),T(small?'ground_ns':'ground_n',{aniso:4}),...names.map(n=>T(n,{clamp:['leaf','leaf_n','fruits','fruits_n','eye','head_n'].includes(n),aniso:n==='body_n'?8:4})),stage.loadTheme(theme,loader)]) as unknown as [Models,Texture,Texture,...Texture[]];
  await fonts;
  models=m;const t=Object.fromEntries(names.map((n,i)=>[n,rest[i]])) as Record<string,Texture>;t.ground=ground;t.ground_n=ground_n;
  jungle=new Jungle(stage,models,t as never);await jungle.loadMask(artUrl('mask.webp'));
  snake=new SnakeView(stage,models,t as never,quality==='ultra'?'high':quality);await snake.setSkin(pick('skin') as Skin,loader);
  things=new Things(stage,models,t as never,jungle.mats.plain);things.hide();fx=new Fx(stage);
  stage.setTheme(theme);applyQuality(quality,true);
  layMenu();
  await openPicker();
  show('menu');
  let last=performance.now();
  stage.engine.runRenderLoop(()=>{const now=performance.now(),dt=Math.min(.1,(now-last)/1000);last=now;if(!frozen){measure(now);frame(dt);}});
  if(query.get('test')==='1')Object.assign(window,{__snake:{get game(){return game;},stage,snake,things,overview,project,jungle,fx,intro:(v:number)=>{intro=v;},step:(dt:number,n=1,draw=true)=>{for(let i=0;i<n;i++)frame(dt,!draw||i<n-1);},freeze:(on:boolean)=>{frozen=on;},camera:(p:number[],q:number[])=>{fixed=p?[new V(...p as [number,number,number]),new V(...q as [number,number,number])]:null;},input}});
}
let frozen=false,fixed:[V,V]|null=null;

// ---- Görüntü kalitesi ----
let bigGround=false;
function applyQuality(q:Quality,first=false){
  quality=q;stage.setQuality(q);stage.setTheme(stage.theme);jungle.setQuality();jungle.setTheme(stage.theme);fx.setTheme(stage.theme);things.setNight(stage.theme==='night',stage.theme==='sunset');
  if(first)bigGround=!LEVEL[q].small;
  else if(!LEVEL[q].small&&!bigGround){bigGround=true;void Promise.all([loader.texture('ground',{aniso:8}),loader.texture('ground_n')]).then(([a,b])=>jungle.setGround(a,b)).catch(()=>{bigGround=false;});}
  for(const i of document.querySelectorAll<HTMLInputElement>('input[name=quality]'))i.checked=i.value===(auto?'auto':q);
  el('quality-now').textContent=auto?`Now: ${q[0].toUpperCase()+q.slice(1)}`:'';slow=0;frames=0;
}
/** Auto: kare süresi uzun kalırsa bir basamak iner. */
let frames=0,slow=0,since=0,settled=0;
function measure(now:number){
  if(document.hidden||paused){since=now;frames=0;return;}
  const d=now-since;since=now;if(d>1500||!auto)return;
  frames++;slow+=Math.min(d,400);
  if(frames<75&&!(slow>3500&&frames>6))return;
  const mean=slow/frames;frames=0;slow=0;settled++;
  if(settled>1&&mean>25.5&&quality!=='low'){settled=0;applyQuality(LEVELS[LEVELS.indexOf(quality)-1]);save();}
}

// ---- Menü ----
function show(s:typeof screen){
  screen=s;document.body.dataset.screen=s;
  for(const id of ['load','menu','play','result'])el(id).hidden=id!==s;
  el('leave').hidden=s!=='play';el('home').hidden=s==='play';
  audio.play_(s==='play');
}
function note(text:string){el('note').textContent=text;el('note').hidden=!text;}
async function openPicker(){
  picker=await createUnitPicker(el('units'),{need:NEED,drafts,onchange:()=>{note('');tap();}});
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
const tap=()=>{audio.unlock();audio.play('tap',.8);};
el('try-drafts').onclick=()=>{tap();drafts=true;void openPicker();};
el('sign').onsubmit=e=>{e.preventDefault();audio.unlock();save();void start();};
for(const name of ['mode','time','steer','guide'])for(const i of document.querySelectorAll(`input[name=${name}]`))i.addEventListener('change',()=>{tap();save();});
el('skins').onchange=async()=>{tap();save();await snake.setSkin(pick('skin') as Skin,loader).catch(()=>{});};
el('worlds').onchange=async()=>{tap();save();const t=pick('theme') as Theme;await stage.loadTheme(t,loader).catch(()=>{});if(pick('theme')===t){stage.setTheme(t);applyQuality(quality);}};
el('quality').onchange=()=>{tap();const v=pick('quality');auto=v==='auto';applyQuality(auto?firstGuess():v as Quality);save();};
function soundIcon(){el('sound').dataset.level=String(audio.level);el('sound').setAttribute('aria-label',['Sound off','Sound without music','Sound on'][audio.level]);}
el('sound').onclick=()=>{audio.unlock();audio.set(((audio.level+2)%3) as Level);soundIcon();audio.play('tap');save();};
el('full').onclick=()=>{tap();if(document.fullscreenElement)void document.exitFullscreen();else void document.documentElement.requestFullscreen?.().catch(()=>{});};
if(!document.documentElement.requestFullscreen)el('full').hidden=true;
for(const [b,d] of [['how','how-box'],['settings','settings-box']])el(b).onclick=()=>{tap();el<HTMLDialogElement>(d).showModal();};
for(const b of document.querySelectorAll<HTMLElement>('[data-close]'))b.onclick=()=>{tap();b.closest('dialog')!.close();};

// ---- Tur ----
async function start(){
  const button=el<HTMLButtonElement>('start'),me=++run;button.disabled=true;note('');
  try{
    const c=picker.choice,key=`${c.grade}-${c.unit??'all'}`;
    if(key!==unitKey){
      const loaded=await picker.load();if(me!==run)return;
      units=loaded;pictures=await loadPictures(units);unitKey=key;void audio.voice.prepare(units);
    }
    mode=pick('mode') as Mode;
    const deck=new Deck(units.flatMap(u=>u.words).filter(w=>!world||!!pictureOf(w)),mode);
    if(!deck.playable){note(`This ${world?'level':'unit'} does not have enough words for the game.`);show('menu');return;}
    if(me===run)await round(deck,me);
  }catch(e){console.error(e);note('The word bank did not answer. Check the connection and try again.');show('menu');}
  finally{button.disabled=false;}
}
const rocks=()=>models.rocks.map(([x,z,r])=>({x,z,r:r*.98}));
const wait=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
let intro=1,seconds=60;
async function round(deck:Deck,me:number){
  seconds=Number(pick('time'))||60;
  if(mode==='listen'&&audio.level===0){audio.set(1);soundIcon();}
  things.mode=mode;things.pictures=pictures;
  game=new Game(deck,rocks(),seconds,{guideAfter:Number(pick('guide')),size:Math.max(1,Math.min(1.5,96/(2*FRUIT_R*overview().ppu)))});game.drain();
  snake.reset();input.heading=null;input.dash=false;aim.reset();held.clear();
  paused=false;lastTick=11;intro=0;ask();hud(true);el('toast').hidden=true;show('play');el('dash').focus({preventScroll:true});(document.activeElement as HTMLElement)?.blur();
  for(const n of ['3','2','1']){
    if(me!==run)return;el('count').hidden=false;el('count').textContent=n;el('count').style.animation='none';void el('count').offsetWidth;el('count').style.animation='';audio.play('count');
    await wait(720);while(paused)await wait(100);
  }
  if(me!==run)return;
  el('count').hidden=true;audio.play('go');game.start();say();
}
function say(){if(game&&mode!=='en')void audio.voice.say(game.target.en);}
function ask(){
  const w=game!.target,t=el('target'),text=mode==='listen'?'Listen!':mode==='en'?(world?'Find the word':w.tr):w.en,key=pictureOf(w);
  el('target-text').textContent=text;t.setAttribute('aria-label',mode==='en'?text:text+', listen again');
  const showPic=(mode==='tr'||mode==='en')&&!!key&&!!pictures;el('target-pic').hidden=!showPic;if(showPic)pictures!.show(el('target-pic'),key!);
  (t.querySelector('svg') as unknown as HTMLElement).style.display=mode==='en'?'none':'';
  t.style.fontSize=text.length>16?`${Math.max(1.25,2.5*16/text.length)}rem`:'';
  t.classList.remove('new');void t.offsetWidth;t.classList.add('new');
}
el('target').onclick=()=>{audio.unlock();say();};
let shownScore=0;
function hud(force=false){
  if(!game)return;
  if(force)shownScore=game.score;else if(shownScore!==game.score){const d=game.score-shownScore;shownScore+=Math.sign(d)*Math.max(1,Math.ceil(Math.abs(d)*.16));}
  const s=el('score').querySelector('output')!,v=String(shownScore);if(s.textContent!==v)s.textContent=v;
  const c=el('clock').querySelector('output')!,t=String(Math.ceil(game.time));if(c.textContent!==t)c.textContent=t;
  el('clock').classList.toggle('last',game.time<=10&&game.running);
  el('combo').hidden=game.combo<2;el('combo').textContent='×'+Math.min(5,game.combo);
  el('energy').style.strokeDashoffset=String(100-game.energy*100);el('dash').classList.toggle('on',game.dashing);
  el('power').hidden=game.magnetLeft<=0;(el('power').firstElementChild as HTMLElement).style.transform=`scaleX(${game.magnetLeft/7})`;
}
let toastTimer=0;
function toast(text:string,bad=false,ms=2100){const t=el('toast');t.textContent=text;t.classList.toggle('no',bad);t.hidden=false;clearTimeout(toastTimer);toastTimer=window.setTimeout(()=>{t.hidden=true;},ms);}
function float(text:string,p:V,cls=''){
  const q=project(p);if(!q)return;const n=document.createElement('b');n.className='float '+cls;n.textContent=text;n.style.left=q[0]+'px';n.style.top=q[1]+'px';el('floats').append(n);setTimeout(()=>n.remove(),1050);
}
let berryNote=0,berryAt=0;
function handle(e:Event){
  const g=game!;
  if(e.kind==='ask'){ask();if(g.running){const me=run;setTimeout(()=>{if(me===run&&!g.over&&g.target===e.word)say();},mode==='en'?0:260);}}
  else if(e.kind==='right'){
    const f=e.fruit,c=JUICE[f.kind];
    audio.play('crunch');audio.play('right',.9,1+.06*Math.min(5,e.combo-1));if(mode==='en')void audio.voice.say(f.word.en);
    fx.splash(f.x,1.6,f.z,c,34,1.25);fx.sparks(f.x,2,f.z,new Color3(1,.85,.3),18,1.4);fx.hoop(f.x,f.z,new Color3(1,.9,.5),5.5,.7);
    setTimeout(()=>snake.swallow(1.05),240);
    float('+'+e.points,new V(f.x,3.5,f.z),'big');toast(world?f.word.en:`${f.word.en} = ${f.word.tr}`);
  }else if(e.kind==='wrong'){
    const f=e.fruit;audio.play('wrong');shake=1;fx.splash(f.x,1.6,f.z,JUICE[f.kind],12,.8);
    float('−'+e.points,new V(f.x,3.5,f.z),'bad');
    toast(world?`That was ${f.word.en}. ${mode==='listen'?'Listen again!':mode==='en'?'Look at the picture!':'Find: '+e.target.en}`:mode==='listen'?`That was ${f.word.en} (${f.word.tr}). Listen again!`:`${f.word.tr} = ${f.word.en}. Find: ${mode==='en'?e.target.tr:e.target.en}`,true,2800);
    const me=run;setTimeout(()=>{if(me===run&&!g.over)say();},700);
  }else if(e.kind==='berry'||e.kind==='worm'){
    const worm=e.kind==='worm',c=worm?WORM_COLORS[e.color].toGammaSpace():BERRY_COLORS[e.color],now=performance.now();
    berryNote=now-berryAt<650?Math.min(9,berryNote+1):0;berryAt=now;
    audio.play(worm?'worm':(['berry1','berry2','berry3'] as const)[berryNote%3],.75,2**([0,2,4,7,9,12,14,16,19,21][berryNote]/12));
    fx.splash(e.x,.5,e.z,c.toHexString(),worm?9:6,.5);fx.sparks(e.x,.6,e.z,c,5,.6);snake.swallow(worm?.35:.16);
    if(worm)float('+20',new V(e.x,1.2,e.z),'small');
  }else if(e.kind==='magnet'){audio.play('magnet');fx.sparks(g.x,1.5,g.z,new Color3(.5,.8,1),24,1.6);fx.hoop(g.x,g.z,new Color3(.4,.7,1),8,.8);toast('Magnet!',false,1100);}
  else if(e.kind==='bump'){audio.play('bump',.7);fx.sparks(e.x,.6,e.z,new Color3(.9,.8,.6),6,.7);}
  else if(e.kind==='over')void finish();
}
async function finish(){
  const g=game!,me=run,key=`${unitKey}-${mode}-${seconds}`,old=best[key]??0;
  audio.voice.stop();audio.play('win');toast('Time is up!',false,1500);
  await wait(1500);if(me!==run)return;
  const record=g.score>old&&g.score>0;if(record){best[key]=g.score;save();}
  const n=stars(g.correct,g.wrong,seconds);
  el('stars').innerHTML=[0,1,2].map(i=>`<svg viewBox="0 0 48 48" class="${i<n?'on':''}" style="animation-delay:${.15+i*.22}s"><path d="M24 3l6.4 13.4 14.6 2-10.700 10.300 2.600 14.700L24 36.300 11.100 43.400l2.600-14.700L3 18.400l14.600-2z"/></svg>`).join('');
  el('stars').setAttribute('aria-label',`${n} of 3 stars`);
  el('final').textContent=String(g.score);el('record').hidden=!record;el('r-right').textContent=String(g.correct);el('r-combo').textContent=String(g.best);el('r-best').textContent=String(Math.max(old,g.score));
  const list=(title:string,words:BankUnit['words'],cls:string)=>{
    if(!words.length)return;const h=document.createElement('h3'),ul=document.createElement('ul');h.textContent=title;ul.className=cls;
    for(const w of words){const li=document.createElement('li'),b=document.createElement('button'),s=document.createElement('span');b.type='button';b.append(document.createElement('b'),s);b.firstChild!.textContent=w.en;s.textContent=world?'':w.tr;b.onclick=()=>{audio.unlock();void audio.voice.say(w.en);};li.append(b);ul.append(li);}
    el('words').append(h,ul);
  };
  el('words').replaceChildren();list('Practise these again',[...g.deck.missed.values()],'miss');list('You know these',[...g.deck.right.values()],'ok');
  show('result');if(n>=2)void audio.voice.cheer();el('again').focus({preventScroll:true});
}
el('again').onclick=()=>{tap();void start();};
const toMenu=()=>{run++;game=null;paused=false;audio.voice.stop();things.hide();layMenu();show('menu');};
el('to-menu').onclick=()=>{tap();toMenu();};
const pauseBox=el<HTMLDialogElement>('pause-box');
function pause(){if(screen!=='play'||paused||!game||game.over)return;paused=true;audio.voice.stop();pauseBox.showModal();}
el('leave').onclick=()=>{tap();pause();};
// Pencerenin close olayı gecikmeli gelir; düğmeler oyunu hemen sürdürür.
const resume=()=>{paused=false;pauseBox.close();};
pauseBox.onclose=()=>{if(!pauseBox.open)paused=false;};
el('resume').onclick=()=>{tap();resume();};
el('restart').onclick=()=>{tap();resume();void start();};
el('quit').onclick=()=>{tap();resume();toMenu();};
document.addEventListener('visibilitychange',()=>{audio.refresh();if(document.hidden)pause();});

// ---- Kumanda ----
const input={heading:null as number|null,dash:false},aim=new Aim();
const view=el<HTMLCanvasElement>('view'),held=new Set<string>();
let point:[number,number]|null=null,stick:{id:number;x:number;y:number;/** Çubuğun itilişi (piksel, yukarı artı) */ dx:number;dy:number}|null=null,fingers=new Set<number>(),dashBtn=false,dashMouse=false;
const byStick=()=>{const v=pick('steer');return v==='stick'||v!=='follow'&&Math.min(innerWidth,innerHeight)<640;};
view.addEventListener('pointerdown',e=>{
  audio.unlock();if(screen!=='play')return;
  if(e.pointerType==='mouse'){point=[e.clientX,e.clientY];dashMouse=true;return;}
  fingers.add(e.pointerId);try{view.setPointerCapture(e.pointerId);}catch{/* eski tarayıcı */}
  if(stick||fingers.size>1){dashMouse=fingers.size>1;return;}
  if(byStick()){stick={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};const s=el('stick');s.hidden=false;s.style.transform=`translate(${e.clientX}px,${e.clientY}px)`;(s.firstElementChild as HTMLElement).style.transform='';}
  else{stick={id:e.pointerId,x:NaN,y:0,dx:0,dy:0};point=[e.clientX,e.clientY];}
});
view.addEventListener('pointermove',e=>{
  if(e.pointerType==='mouse'){point=[e.clientX,e.clientY];return;}
  if(!stick||stick.id!==e.pointerId)return;
  if(Number.isNaN(stick.x)){point=[e.clientX,e.clientY];return;}
  let dx=e.clientX-stick.x,dy=e.clientY-stick.y;const d=Math.hypot(dx,dy);
  if(d>70){stick.x+=dx*(1-70/d);stick.y+=dy*(1-70/d);el('stick').style.transform=`translate(${stick.x}px,${stick.y}px)`;dx*=70/d;dy*=70/d;}
  stick.dx=dx;stick.dy=-dy;
  (el('stick').firstElementChild as HTMLElement).style.transform=`translate(${dx*.55}px,${dy*.55}px)`;
});
const lift=(e:PointerEvent)=>{fingers.delete(e.pointerId);if(e.pointerType==='mouse'||fingers.size<2)dashMouse=false;if(stick?.id===e.pointerId){/* Kısa bir fiske de tam sayılsın */if(screen==='play'&&!paused)steer(.15);stick=null;point=e.pointerType==='mouse'?point:null;el('stick').hidden=true;}};
for(const n of ['pointerup','pointercancel','lostpointercapture'] as const)view.addEventListener(n,lift);
view.addEventListener('contextmenu',e=>e.preventDefault());
const dash=el('dash');dash.addEventListener('pointerdown',e=>{dashBtn=true;e.preventDefault();try{dash.setPointerCapture(e.pointerId);}catch{/* eski tarayıcı */}});
for(const n of ['pointerup','pointercancel','lostpointercapture'])dash.addEventListener(n,()=>{dashBtn=false;});dash.addEventListener('contextmenu',e=>e.preventDefault());
const ARROWS:Record<string,[number,number]>={ArrowUp:[0,1],KeyW:[0,1],ArrowDown:[0,-1],KeyS:[0,-1],ArrowLeft:[-1,0],KeyA:[-1,0],ArrowRight:[1,0],KeyD:[1,0]};
addEventListener('keydown',e=>{
  if(screen!=='play')return;
  if(e.code==='Escape'||e.code==='KeyP'){if(!paused){e.preventDefault();pause();}return;}
  if(paused)return;
  if(e.code in ARROWS||e.code==='Space'){held.add(e.code);point=null;e.preventDefault();audio.unlock();}
});
addEventListener('keyup',e=>held.delete(e.code));addEventListener('blur',()=>{held.clear();dashBtn=dashMouse=false;});
function steer(dt:number){
  let x=0,z=0;for(const k of held){const a=ARROWS[k];if(a){x+=a[0];z+=a[1];}}
  if(x||z)input.heading=aim.heading=Math.atan2(z,x);
  else if(stick&&!Number.isNaN(stick.x))input.heading=aim.stick(stick.dx,stick.dy,dt)??input.heading;
  else if(point&&game){const p=ground(point[0],point[1]);input.heading=aim.point(p.x-game.x,p.z-game.z,dt)??input.heading;}
  input.dash=dashBtn||dashMouse||held.has('Space');
}

// ---- Kamera ----
const TILT=57*Math.PI/180;let shake=0,clock=0,lastTick=11;
function basis(){const c=stage.camera,f=c.getTarget().subtract(c.position).normalize(),r=V.Cross(V.Up(),f).normalize();return {f,r,u:V.Cross(f,r)};}
function ground(px:number,py:number){
  const c=stage.camera,{f,r,u}=basis(),w=view.clientWidth,h=view.clientHeight,t=Math.tan(c.fov/2),x=(px/w*2-1)*t*w/h,y=(1-py/h*2)*t,d=f.add(r.scale(x)).add(u.scale(y));
  const k=d.y<-.02?-c.position.y/d.y:60;return c.position.add(d.scale(k));
}
function project(p:V):[number,number]|null{
  const c=stage.camera,{f,r,u}=basis(),d=p.subtract(c.position),z=V.Dot(d,f);if(z<.5)return null;
  const w=view.clientWidth,h=view.clientHeight,t=Math.tan(c.fov/2);return [(V.Dot(d,r)/z/(t*w/h)+1)/2*w,(1-V.Dot(d,u)/z/t)/2*h];
}
/** Bütün meydanı üstteki yazı alanının altına sığdıran kamera. ppu: ortada bir birimin piksel karşılığı. */
let seen:{key:string;fov:number;dist:number;z:number;ppu:number}|null=null;
function overview(){
  const w=view.clientWidth,h=view.clientHeight,key=w+'x'+h;if(seen?.key===key)return seen;
  const tall=h>w,rem=parseFloat(getComputedStyle(document.documentElement).fontSize)||16,top=tall?rem*9.5:rem*5.2,low=tall?rem*6:6,side=6;
  const fov=tall?.95:.62,t=Math.tan(fov/2),s=Math.sin(TILT),c=Math.cos(TILT),R=ARENA+.5;
  // Hedef noktası (0,0,z) ekranın ortasındadır; çemberin noktalarını izdüşürüp sınırları bulur.
  const box=(dist:number,z:number)=>{let up=-1e9,down=1e9,wide=0;for(let i=0;i<72;i++){const a=i/72*Math.PI*2,x=Math.cos(a)*R,q=Math.sin(a)*R-z,d=dist+q*c,y=q*s/d/t;up=Math.max(up,y);down=Math.min(down,y);wide=Math.max(wide,Math.abs(x)/d/t*h/w);}return {up,down,wide};};
  const hi=1-top/h*2,lo=low/h*2-1,wide=1-side/w*2;
  let a=30,b=400,z=0;
  for(let i=0;i<40;i++){
    const m=(a+b)/2;let p=-30,q=30;
    for(let j=0;j<30;j++){z=(p+q)/2;const o=box(m,z);if(o.up+o.down>hi+lo)p=z;else q=z;}
    const o=box(m,z);if(o.up<=hi&&o.down>=lo&&o.wide<=wide)b=m;else a=m;
  }
  return seen={key,fov,dist:b,z,ppu:h/(2*b*t)};
}
function camera(dt:number){
  const c=stage.camera,w=view.clientWidth,h=view.clientHeight;
  if(fixed){c.position.copyFrom(fixed[0]);c.setTarget(fixed[1]);stage.aim(fixed[1].x,fixed[1].z,26);return;}
  if(game&&(screen==='play'||screen==='result')){
    // Bütün meydan hep ekrandadır; kamera yılanı izlemez.
    const v=overview();c.fov=v.fov;
    intro=Math.min(1,intro+dt/2.0);const e=1-(1-intro)**3,tilt=.30+(TILT-.30)*e,dist=v.dist*(1-.45*(1-e)),turn=(1-e)*.38;
    const x=game.x*(1-e),z=game.z*(1-e)+v.z*e,back=Math.cos(tilt)*dist;
    c.position.set(x-Math.sin(turn)*back,Math.sin(tilt)*dist,z-Math.cos(turn)*back);
    if(shake>0){shake=Math.max(0,shake-dt*2.2);if(!calm()){c.position.x+=Math.sin(clock*61)*shake*.4;c.position.y+=Math.sin(clock*47)*shake*.3;}}
    c.setTarget(new V(x,0,z));
    stage.aim(0,0,30,.35*Math.min(1,75/v.dist));stage.focusBlur(null);
    return;
  }
  c.fov=.62;
  // Menü: kıvrılmış yılanın çevresinde alçaktan süzülür.
  const wide=w>h,a=-Math.PI/2-.35+Math.sin(clock*.10)*.32,d=wide?9.6:17,y=2.6+.35*Math.sin(clock*.17);
  const side=wide?-.27:0,up=wide?.1:.27,t=Math.tan(c.fov/2),look=new V(0,1.25,0),pos=new V(Math.cos(a)*d,y,Math.sin(a)*d);
  const f=look.subtract(pos).normalize(),r=V.Cross(V.Up(),f).normalize();
  const shift=r.scale(side*2*t*d*w/h*.5).add(V.Up().scale(-up*t*d));
  c.position.copyFrom(pos.add(shift));c.position.y=Math.max(.9,c.position.y);c.setTarget(look.add(shift));
  stage.aim(0,2,17,.55);stage.focusBlur(calm()?null:V.Distance(c.position,new V(0,1,0)));
}

// ---- Menüdeki yılan ----
let menuTrail:{x:number;z:number;y:number}[]=[];
function layMenu(){
  // Dışarıdan içeri sarmal, sonra yükselen boyun.
  const pts:{x:number;z:number;y:number}[]=[],step=.14;
  let a=-Math.PI/2+.15,r=1.15;
  for(let s=0;s<34;s+=step){
    const neck=Math.max(0,1-s/4.4),y=neck>0?2.25*neck*neck*(3-2*neck):0;
    pts.push({x:Math.cos(a)*r*(1-neck*.62),z:Math.sin(a)*r*(1-neck*.62)-neck*neck*.75,y});
    a+=step/Math.max(.9,r*(1-neck*.45))*(neck>.75?.25:1);r+=step*(s<3?.02:.205/Math.max(1,r)*1.15);
  }
  menuTrail=pts;snake.reset();
}

// ---- Kare ----
function frame(dt:number,quiet=false){
  if(!paused)clock+=dt;
  if(game&&(screen==='play'||screen==='result')){
    if(!paused){
      // Yavaş cihazda da aynı hızda: küçük adımlarla ilerler.
      let left=dt;while(left>1e-4){const s=Math.min(left,1/60);steer(s);game.update(s,input);left-=s;}
      for(const e of game.drain())handle(e);
      if(game.running&&game.time<=10&&Math.ceil(game.time)<lastTick){lastTick=Math.ceil(game.time);audio.play('tick',.7);}
    }
    const d=paused?0:dt,near=game.fruits.filter(f=>f.state==='on').map(f=>({f,d:Math.hypot(f.x-game!.x,f.z-game!.z)})).sort((a,b)=>a.d-b.d)[0];
    const front=near?Math.cos(Math.atan2(near.f.z-game.z,near.f.x-game.x)-game.heading):0,gulp=game.fruits.find(f=>f.state==='eaten');
    snake.update({trail:game.trail,step:game.step,x:game.x,z:game.z,heading:game.heading,length:game.length,radius:game.radius,speed:game.speed,dt:d,time:clock,dash:game.dashing,dizzy:game.freeze>0,
      gape:gulp?1.25*(1-Math.max(0,gulp.gone-.65)/.35):near&&near.d<5.6&&front>.6&&game.freeze<=0?Math.min(1.1,(5.6-near.d)/2.6):0,look:near&&near.d<11?new V(near.f.x,1.4,near.f.z):null});
    things.update(game,snake,clock,d);
    if(!LEVEL[quality].shadow)blobs(game);
    if(!paused){
      const t=game.answer;
      if(game.guide&&t&&game.running){const p=.5+.5*Math.sin(clock*4.5);fx.mark(t.x,.12,t.z,(3.0+.35*p)*game.size,new Color3(.25+.2*p,.75+.3*p,1.5),'ring');}
      if(game.freeze>0)for(let i=0;i<5;i++){const a=clock*4.2+i*Math.PI*.4,h=snake.head.position;fx.mark(h.x+Math.cos(a)*1.25,h.y+1.35+.12*Math.sin(clock*6+i),h.z+Math.sin(a)*1.25,.34,new Color3(2.6,1.9,.3));}
      if(game.magnetLeft>0){const q=clock*1.6%1;fx.mark(game.x,.25,game.z,7.5*(1-q),new Color3(.25*q,.6*q,1.3*q),'ring');}
      if(game.dashing)fx.sparks(snake.head.position.x,.5,snake.head.position.z,new Color3(1,.8,.35),1,.4);
      if(game.magnet.on)fx.mark(game.magnet.x,1.2,game.magnet.z,1.9+.2*Math.sin(clock*4),new Color3(.5,.12,.14));
      fx.mark(things.mothAt.x,things.mothAt.y,things.mothAt.z,game.guide?1.25:0,new Color3(.12,.32,.8));
    }
    jungle.update(clock,d,game.trail,game.length,game.step,game.radius);hud();
  }else{
    const c=stage.camera.position;
    snake.update({trail:menuTrail,step:.14,x:menuTrail[0].x,z:menuTrail[0].z,heading:-Math.PI/2,length:27,radius:.62,speed:0,dt,time:clock,dash:false,dizzy:false,gape:0,look:c.add(new V(Math.sin(clock*.4)*3,Math.sin(clock*.6)*.8,0)),rise:1});
    jungle.update(clock,dt,menuTrail,27,.14,.62);
  }
  fx.menu(screen==='menu');jungle.view(!!game&&screen!=='menu');fx.update(paused?0:dt,clock);camera(dt);tags();
  if(!quiet)stage.scene.render();
}
/** Küçük ekranda meyvenin üstündeki yazı okunmaz; aynı yazı ekran boyunda bir etiketle gösterilir. */
const tagEls:HTMLElement[]=[];
function tags(){
  const on=!!game&&screen==='play',small=on&&game!.fruitR*overview().ppu<74;
  things.bare=small;
  for(let i=0;i<Math.max(tagEls.length,game?.fruits.length??0);i++){
    const f=on?game!.fruits[i]:undefined,pic=!!f&&!!pictures&&showsPicture(f.word,mode),c=pic?things.badge(i):null,show=small&&!!f&&(!pic||!!c)&&f.state!=='eaten'&&(f.state!=='spat'||f.gone<.7);
    let n=tagEls[i];if(!n){if(!show)continue;n=tagEls[i]=document.createElement('b');el('tags').append(n);}
    n.hidden=!show;if(!show)continue;
    const p=project(things.screenOf(i));if(!p){n.hidden=true;continue;}
    n.classList.toggle('pic',pic);
    if(c){if(n.firstChild!==c)n.replaceChildren(c);}
    else{const text=stickerText(f!.word,mode);if(n.textContent!==text){n.textContent=text;n.style.borderColor=JUICE[f!.kind];}}
    const half=n.offsetWidth/2+4,x=Math.max(half,Math.min(view.clientWidth-half,p[0]));
    n.style.transform=`translate(${x}px,${p[1]}px) translate(-50%,-50%) scale(${f!.state==='grow'?f!.grow:1})`;
  }
}
/** Low kalitede gerçek gölge yoktur; altlara yumuşak koyu lekeler konur. */
function blobs(g:Game){
  const c=Color3.Black(),L=LEVEL[quality].shadow?0:1;if(!L)return;
  for(const f of g.fruits){const k=f.state==='grow'?f.grow:1-f.gone;if(k>.1)fx.mark(f.x+.25,.05,f.z+.2,2.5*k*g.size,c,'shade');}
  for(let i=4;i<g.length/g.step&&i<g.trail.length;i+=6){const t=1-i*g.step/g.length;fx.mark(g.trail[i].x+.12,.04,g.trail[i].z+.1,g.radius*(1.1+.7*Math.min(1,t*2)),c,'shade');}
  for(const b of g.berries)fx.mark(b.x+.06,.03,b.z+.05,b.size*1.35*b.grow,c,'shade');
  for(const w of g.worms)for(const j of [0,12,24])fx.mark(w.trail[j].x,.03,w.trail[j].z,w.size*1.6*w.grow,c,'shade');
}
function sorry(e:unknown){console.error(e);el('load').hidden=true;el('sorry').hidden=false;el('sorry-text').textContent=(world?'The browser could not start 3D graphics (WebGL), or the files did not load. Check the connection and update the browser. (':'Tarayıcı 3B çizimi (WebGL) açamadı ya da dosyalar inmedi. Bağlantıyı denetleyin, tarayıcıyı güncelleyin ve “donanım hızlandırma” ayarının açık olduğuna bakın. (')+String((e as Error)?.message??e).slice(0,160)+')';if(world&&!has3D())noGraphics(el('sorry-text'));}
void boot().catch(sorry);
