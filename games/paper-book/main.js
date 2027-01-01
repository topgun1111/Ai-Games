import {PI,calm,circ,closePage,coverArt,cut,bake,isOpen,mood,openCover,paint,page,puff,run,scal,scene,setMargins,setQuality,setSpeed,showPage,shutCover,size,smooth,spot,start,star,to,tw,view,wait,elas,sin,max,min,label} from './paper.js';
import {mouse} from './cover.js';
import {bubble,hat,K,makePip,pip,shake} from './pip.js';
import {ambience,hush,isMuted,log,mute,prepare,say,sfx,unlock} from './sound.js';
import {FOREST} from './forest.js';
import {SEA} from './sea.js';
import {homeUrl,noGraphics,storeKey} from '../../engine/world';
import STORY from './story.json';

const $=id=>document.getElementById(id),CHAPTERS=[FOREST,SEA],NAMES=['The Forest','The Sea'],test=new URLSearchParams(location.search).has('test');
const keep={level:1,aloud:false,chapter:0,quality:'auto',sound:true,stars:[[],[]]},KEY=storeKey('paper-book');
try{const s=JSON.parse(localStorage.getItem(KEY)??'{}');if([1,2,3].includes(s.level))keep.level=s.level;keep.aloud=s.aloud===true;if(s.chapter===1)keep.chapter=1;if(['auto','high','low'].includes(s.quality))keep.quality=s.quality;keep.sound=s.sound!==false}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({level:keep.level,aloud:keep.aloud,chapter:keep.chapter,quality:keep.quality,sound:keep.sound}))}catch{}};

/* ---- Oyun ---- */
let at=0,busy=true,wrong=0,stars=[],idle=0,token=0,current=null,spoken=['',''];
const def=()=>CHAPTERS[keep.chapter][at];
function paper(text,kind='',btn='',act=null,id=['','']){const n=$('note');spoken=id;const long=!kind&&keep.level===3;$('say').className=long?'long':'';$('say').replaceChildren(...[].concat(text).flatMap(t=>{const s=document.createElement('span');s.textContent=t;return[s,' ']}));
  n.classList.remove('yes','oops');if(kind)n.classList.add(kind);$('next').hidden=!btn;$('next').textContent=btn;$('next').onclick=act}
const showNote=()=>{$('note').hidden=false;void $('note').offsetWidth;$('note').classList.remove('away');if(!$('next').hidden)$('next').focus({preventScroll:true});if(keep.aloud)void say(...spoken)};
const hideNote=()=>{$('note').classList.add('away');hush()};
function dots(){$('dots').replaceChildren(...CHAPTERS[keep.chapter].map((_,i)=>{const l=document.createElement('li');l.className=i===at?'now '+(stars[i]??''):stars[i]??'';l.setAttribute('aria-label',`Page ${i+1}`+(i===at?', now':stars[i]?', read':''));return l}))}
async function go(i,again){const me=++token;busy=true;hideNote();at=i;const d=def();if(!again){wrong=0;dots()}
  await wait(again?0:120);if(me!==token)return;
  const ask=()=>paper(STORY[d.id].say[keep.level-1],'','',null,[d.id,String(keep.level)]);$('note').hidden=false;ask();noteRoom=$('note').offsetHeight+24;size();prepare(d.id);
  const old=pip.visible;if(old)void tw(240,t=>{pip.scale.y=K*max(.02,1-t)});
  await showPage(d,!again,{paper:()=>sfx.paper(),turn:()=>sfx.turn(),pop:n=>sfx.pop(n)},()=>{});if(me!==token)return;
  pip.visible=false;pip.scale.setScalar(K);pip.rotation.set(0,0,0);pip.h.rotation.set(0,0,0);pip.mood('ok');hat.visible=keep.chapter===1||at>5;bubble.visible=!!d.bubble;if(!d.boat)pip.position.set(d.start[0],0,d.start[1]);
  void ambience(d.air);current=d.scene;pip.visible=true;pip.scale.y=.02;sfx.pop(8);await tw(600,t=>{pip.scale.y=K*max(.02,t)},elas);if(me!==token)return;pip.scale.y=K;showNote();idle=performance.now();busy=false}
async function act(id){const me=token,d=def(),s=STORY[d.id];busy=true;hideNote();try{await current.on[id]()}catch(e){console.error(e)}if(me!==token)return;
  if(id===s.right){stars[at]=wrong?'done':'gold';dots();sfx.tone(880,1320,.25,.15,.1);const last=at===CHAPTERS[keep.chapter].length-1;paper(s.end[id],'yes',last?'Finish':'Turn the page',()=>last?finish():go(at+1),[d.id,id])}
  else{wrong++;paper(s.end[id],'oops','Read again',()=>go(at,true),[d.id,id])}showNote()}
function finish(){token++;hideNote();const n=stars.filter(s=>s==='gold').length,total=CHAPTERS[keep.chapter].length,last=keep.chapter===1;$('etitle').textContent=`You finished ${last?'the book':'chapter 1'}!`;$('etext').textContent=n===total?'You read every page right the first time. Fantastic!':`You read ${n} of ${total} pages right the first time.`;
  $('estars').replaceChildren(...stars.map(s=>{const l=document.createElement('li');l.className=s;return l}));$('more').textContent=last?'Read chapter 1':'Next: The Sea';$('end').hidden=false;$('more').focus();sfx.yes();if(keep.aloud)void say('book',last?'end2':'end1')}
async function open(){unlock();mute(!keep.sound);save();$('title').hidden=true;$('end').hidden=true;$('top').hidden=false;stars=[];at=0;dots();const d=def();void ambience(d.air);
  if(!isOpen()){paint(d.floor,d.sky,d.glow);sfx.turn();void to(view,{k:1},1700);await openCover()}void go(0,!page)}
async function home(){token++;busy=true;hideNote();void ambience({});$('end').hidden=true;$('top').hidden=true;pip.visible=false;closePage();void to(view,{k:0},1100);sfx.turn();await shutCover();$('note').hidden=true;$('title').hidden=false;size()}

/* ---- Menü ---- */
const QUALITY={auto:'Graphics: auto',high:'Graphics: high',low:'Graphics: low'};
function menu(){for(const[id,v]of[['level',keep.level],['aloud',+keep.aloud],['chapter',keep.chapter]])for(const b of $(id).children)b.setAttribute('aria-checked',String(+b.dataset.v===v));$('quality').textContent=QUALITY[keep.quality];$('read').setAttribute('aria-pressed',String(keep.aloud));$('sound').setAttribute('aria-pressed',String(keep.sound))}
for(const id of['level','aloud','chapter'])for(const b of $(id).children)b.onclick=()=>{unlock();const v=+b.dataset.v;keep[id]=id==='aloud'?!!v:v;menu();save();if(id==='aloud'){if(v)void say('book','title');else hush()}};
$('quality').onclick=()=>{keep.quality={auto:'high',high:'low',low:'auto'}[keep.quality];setQuality(keep.quality==='low'?'low':'high');menu();save()};
$('read').onclick=()=>{unlock();keep.aloud=!keep.aloud;menu();save();if(keep.aloud){if(!busy||!$('next').hidden)void say(...spoken)}else hush()};
$('sound').onclick=()=>{unlock();keep.sound=!keep.sound;mute(!keep.sound);menu();save()};
$('ear').onclick=()=>{unlock();if(isMuted()){keep.sound=true;mute(false);menu()}void say(...spoken)};
$('play').onclick=()=>void open();$('home').onclick=$('exit').onclick=()=>void home();
$('again').onclick=()=>void open();$('more').onclick=()=>{keep.chapter=keep.chapter?0:1;menu();void open()};
$('site').href=homeUrl(location.search);

/* ---- Dokunma ve klavye ---- */
function find(x,y){let best=null,b=1.15;for(const[id,h]of Object.entries(current.hits)){const[a,c,r]=spot(h),q=Math.hypot(a-x,c-y)/max(r,32);if(q<b){b=q;best=id}}return best}
const ready=()=>!busy&&current&&$('end').hidden;
$('stage').addEventListener('pointerdown',e=>{if(!ready()||e.button)return;const id=find(e.clientX,e.clientY);idle=performance.now();if(id){unlock();void act(id)}});
$('stage').addEventListener('pointermove',e=>{$('stage').style.cursor=ready()&&find(e.clientX,e.clientY)?'pointer':''});
addEventListener('keydown',e=>{if(e.repeat||e.ctrlKey||e.metaKey||$('top').hidden)return;if(e.code==='Space'&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();$('ear').click()}else if(/^[1-3]$/.test(e.key)&&ready()){const L=Object.entries(current.hits).sort((a,b)=>spot(a[1])[0]-spot(b[1])[0]);if(L[+e.key-1]){unlock();void act(L[+e.key-1][0])}}});
let noteRoom=110;

/* ---- Başlangıç ---- */
try{start($('stage'))}catch(e){$('title').hidden=true;noGraphics($('loading'));throw e}
setMargins(()=>({top:innerHeight<480?8:16,bottom:noteRoom,coverBottom:min(innerHeight*.72,$('title').offsetHeight||190)}));
addEventListener('resize',()=>{if(!$('note').hidden)noteRoom=Math.max(70,$('note').offsetHeight+24);size()});
void Promise.race([Promise.all([document.fonts.load('800 40px Grandstander'),document.fonts.load('700 30px Andika')]),new Promise(r=>setTimeout(r,2500))]).then(()=>{
mouse(coverArt());makePip();menu();$('loading').hidden=true;$('title').hidden=false;setQuality(keep.quality==='low'?'low':'high');
run(now=>{const b=now%3700;if(!pip.asleep)pip.eyes.scale.y=b<130?.12:1;if(page)for(const c of page.cast)if(!c.asleep)c.eyes.scale.y=(now+c.id*977)%4300<130?.12:1;
  if(!ready())return;pip.h.rotation.z=sin(now/700)*.04;
  // Uzun süre dokunulmazsa hepsi kıpırdar (neye dokunulabildiğini gösterir). İki yanlıştan sonra yalnız doğrusu kıpırdar.
  if(now-idle>(wrong>1?2600:7000)){idle=now;const s=STORY[def().id];Object.entries(current.hits).forEach(([id,[g]],i)=>{if(g!==page.root&&(wrong<2||id===s.right)&&!calm)setTimeout(()=>void shake(g,2,.05),i*260)})}},
 ()=>{if(keep.quality==='auto')setQuality('low')});
if(test)window.paperBook={spot:id=>spot(current.hits[id]),ids:()=>Object.keys(current.hits),ready,right:()=>STORY[def().id].right,page:()=>def().id,go:(c,i)=>{keep.chapter=c;at=i;stars=CHAPTERS[c].slice(0,i).map(()=>'gold');$('title').hidden=true;$('top').hidden=false;if(!isOpen()){view.k=1;void openCover()}void go(i,true)},speed:setSpeed,log,level:n=>{keep.level=n}};
});
