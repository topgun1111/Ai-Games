import {HALLS,LEVELS,VERB,WHO,key,nights,past,points,roundLength,sentence,type Action,type Form,type Level,type Mark,type Night,type Star,type Statue} from './rules';
import {homeUrl,storeKey} from '../../engine/world';
import {loadHidden} from '../../engine/world-bank';
import {MuseumAudio} from './audio';
import meta from './img/meta.json';
const files=Object.fromEntries(Object.entries(import.meta.glob('./img/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>).map(([p,u])=>[p.replace(/^.*\/|\.webp$/g,''),u]));
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const audio=new MuseumAudio(),query=new URLSearchParams(location.search),test=query.has('test'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches,FAST=test?.15:1;
const sleep=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms*FAST));
const KEY=storeKey('freeze'),store={level:1 as Level,teams:false,listen:false,sound:2 as 0|1|2,quality:'auto' as 'auto'|'high'|'low',found:'high' as 'high'|'low',/** Menüde seçili salon */hall:1,/** Yarım kalan tur: biten salonların yıldızları */saved:null as null|{level:Level;teams:boolean;hall:number;marks:Mark[]}};
try{const old=localStorage.getItem(KEY);if(old)Object.assign(store,JSON.parse(old));else if(((navigator as unknown as {deviceMemory?:number}).deviceMemory??8)<4)store.found='low';if(!LEVELS[store.level-1])store.level=1;if(!HALLS[store.hall-1])store.hall=1;if(!Array.isArray(store.saved?.marks))store.saved=null;}catch{/* gizli pencere */}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(store));}catch{/* gizli pencere */}},TEAM=['Red team','Blue team'],COLOUR=['red','blue'];
let low=false,who=[...WHO],/** Ekrandaki salon; resimleri bellekte olan */hall=1,open_=HALLS.map(h=>h.id),shown_=(h:number)=>[...HALLS[h-1].acts];
/* ---- resimler ---- */
const pic=new Map<string,HTMLImageElement>(),ROWS=9,UNITS=2.96,FOOT=.965,RATIO=350/288;
/** Heykel sayfaları salona göredir: knight, knight-2 ... */
const page=(n:string,h=hall)=>n+(h>1&&n!=='guard'?'-'+h:'');
/** Bir karenin eni ve boyu; düşük kalitede sayfa küçüktür. */
const sheet=(who:string)=>{const n=page(who),im=(pic.get(n+(low?'-low':''))??pic.get(n)??pic.get(n+'-low'))!;return{im,w:im.naturalWidth/6,h:n==='guard'?im.naturalHeight:im.naturalHeight/ROWS};};
async function load(names:string[],step:()=>void=()=>{}){await Promise.all(names.map(async n=>{if(!pic.has(n)){const i=new Image();i.src=files[n];try{await i.decode();}catch{await new Promise<void>((ok,no)=>{if(i.complete&&i.naturalWidth)ok();else{i.onload=()=>ok();i.onerror=()=>no(Error('image '+n));}});}pic.set(n,i);}step();}));}
/* ---- durum ---- */
type Mode='stone'|'alive'|'caught'|'still';
interface Actor extends Statue{mode:Mode;/** 0 taş, 1 renkli */warm:number;frame:number;pop:number;off:number;stone?:HTMLCanvasElement}
let screen:'title'|'play'|'end'='title',run=0,busy=true,list:Night[]=[],at=0,tries=0,marks:Mark[]=[],before:Mark[]=[],/** Son gecede bulunmuş heykeller */got:number[]=[],missed:{s:Statue;f:Form}[]=[],total=8,team:0|1=0;
let cast:Actor[]=[],light=1,rings:number[]=[],flash=0,left=0,limit=18,ticking=false,shown=false,watching=false;
const guard={x:-.3,on:false,dir:1};
const torch={x:.5,y:.6,tx:.5,ty:.6,on:0};
let bits:{x:number;y:number;vx:number;vy:number;r:number;age:number;life:number;c:string}[]=[];
const tweens=new Set<(dt:number)=>void>(),smooth=(k:number)=>k*k*(3-2*k);
function tween(ms:number,f:(k:number)=>void,ease=smooth){const id=run;return new Promise<void>(ok=>{let a=0;const T=calm?1:ms*FAST,g=(dt:number)=>{a+=dt*1000;const k=Math.min(1,a/T);if(id===run)f(ease(k));if(k>=1||id!==run){tweens.delete(g);ok();}};tweens.add(g);});}
/* ---- yerleşim ---- */
const c=$<HTMLCanvasElement>('stage'),g=c.getContext('2d',{alpha:false})!,layer=()=>{const e=document.createElement('canvas');return{c:e,g:e.getContext('2d')!};},people=layer(),beam=layer();
let W=1,H=1,D=1,tall=false,S=1,ox=0,oy=0,PW=1920,PH=1080,ready=false;
const names=(h=hall)=>[tall?'tall-day':'wide-day',tall?'tall-night':'wide-night'].map(n=>page(n,h)+(low?'-low':''));
function layout(){
  W=innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,Math.sqrt((low?8e5:2.1e6)/(W*H)),low?1.25:2);tall=W/H<1.15;[PW,PH]=tall?[1080,2160]:[1920,1080];for(const e of [c,people.c,beam.c]){e.width=Math.round(W*D);e.height=Math.round(H*D);}
  // Geniş tablette iki sıra heykel de sığsın diye sahne küçülür; yanlar aynadaki devamıyla dolar.
  S=Math.max(W/PW,H/PH);if(tall)S=Math.max(H/PH,Math.min(S,(H-Math.max(74,H*.13)-Math.max(64,H*.075))/(PH*(M()[2][1]+.05-M()[0][1])+M()[0][2]*PW*3.45)));ox=(W-PW*S)/2;const free=H-PH*S,base=Math.max(...M().map(p=>p[1]))*PH*S,room=Math.max(74,H*.13);
  // Öndeki kaideler alttaki düğmenin üstünde kalır; fazlalık üstten kesilir.
  oy=Math.max(free,Math.min(0,H-room-base-(tall?W*.13:H*.06)));$('note').style.top=(tall?H*.5:H*.2)+'px';if(ready)void load(names()).catch(()=>{});
}
const M=()=>(meta as unknown as Record<string,number[][]>)[tall?'tall':'wide'];
const spot=(i:number)=>{const [x,y,u]=M()[i];return{x:x*PW*S+ox,y:y*PH*S+oy,u:u*PW*S};};
const box=(i:number)=>{const p=spot(i),w=UNITS*p.u,h=w*RATIO;return{x:p.x-w/2,y:p.y-h*FOOT,w,h};};
const hit=(x:number,y:number)=>{let best=-1,d=1e9;for(let i=0;i<cast.length;i++){const b=box(i);if(Math.abs(x-b.x-b.w/2)<b.w*.46&&y>b.y-b.h*.02&&y<b.y+b.h*1.2){const q=Math.hypot(x-b.x-b.w/2,y-b.y-b.h/2);if(q<d){d=q;best=i;}}}return best;};
/* ---- çizim ---- */
/** Karenin sayfadaki yeri: iş satırı ya da son satırdaki duruş */
function cellOf(a:Actor):[number,number]{return a.mode==='stone'?[0,ROWS-1]:a.mode==='caught'?[1,ROWS-1]:[a.frame,HALLS[hall-1].acts.indexOf(a.act)];}
/** Şimdiki duruşun taş rengi; yalnız donarken bir kez üretilir. */
function petrify(a:Actor){const e=a.stone??=document.createElement('canvas');const {im,w:CW,h:CH}=sheet(a.who);e.width=Math.round(CW);e.height=Math.round(CH);const q=e.getContext('2d')!,[x,y]=cellOf(a),put=()=>q.drawImage(im,x*CW,y*CH,CW,CH,0,0,CW,CH);put();q.globalCompositeOperation='color';q.fillStyle='#b9b3a8';q.fillRect(0,0,CW,CH);q.globalCompositeOperation='soft-light';q.fillStyle='rgba(255,250,240,.45)';q.fillRect(0,0,CW,CH);if(a.who==='mummy'){q.globalCompositeOperation='multiply';q.fillStyle='#a9adb8';q.fillRect(0,0,CW,CH);}q.globalCompositeOperation='destination-in';put();q.globalCompositeOperation='source-over';}
function drawCast(q:CanvasRenderingContext2D){
  cast.forEach((a,i)=>{const b=box(i),p=spot(i),e=1+.12*a.pop;q.save();q.translate(p.x+(a.off?Math.sin(a.off*40)*a.off*p.u*.12:0),p.y);q.fillStyle='rgba(20,12,30,.26)';q.beginPath();q.ellipse(0,0,p.u*.62,p.u*.15,0,0,7);q.fill();q.scale(e,e);const x=-b.w/2,y=-b.h*FOOT;
    if(a.warm>0){const [u,v]=cellOf(a),{im,w:CW,h:CH}=sheet(a.who);q.drawImage(im,u*CW,v*CH,CW,CH,x,y,b.w,b.h);}
    if(a.warm<1&&a.stone){q.globalAlpha=1-a.warm;q.drawImage(a.stone,x,y,b.w,b.h);}q.restore();});
}
function drawGuard(q:CanvasRenderingContext2D,t:number){if(!guard.on)return;const u=(tall?W*.15:H*.135),w=UNITS*u,h=w*389/320,{im,w:CW,h:CH}=sheet('guard'),y=H-Math.max(4,H*.01);q.save();q.translate(guard.x*W,y);q.scale(guard.dir,1);q.drawImage(im,Math.floor(t*9)%6*CW,0,CW,CH,-w/2,-h*FOOT,w,h);q.restore();}
const plate=(q:CanvasRenderingContext2D,n:string)=>{const p=pic.get(n)??pic.get(n.replace('-low',''))??pic.get(n+'-low');if(!p)return;const w=PW*S,h=PH*S;q.drawImage(p,ox,oy,w,h);if(ox>0)for(const x of [ox,ox+2*w]){q.save();q.translate(x,0);q.scale(-1,1);q.drawImage(p,-.5,oy,w+1,h);q.restore();}};
const PACE:Partial<Record<Action,number>>={sleeping:3,reading:4,drawing:4,colouring:4,comics:4,cartoons:5,english:4,chess:4,marbles:5,puzzles:4,swimming:5,tabletennis:6,volleyball:6,skateboarding:5,karate:5,kite:5,fishing:4,camping:4,origami:4,hiding:3,music:5,piano:5,guitar:5};
let last=0,stepAt=0,slow=0,frames=0;
function frame(ms:number){
  requestAnimationFrame(frame);const dt=Math.min(.05,(ms-last)/1000||.016),t=ms/1000;last=ms;if(document.hidden)return;for(const f of [...tweens])f(dt);
  for(const a of cast){if(a.mode==='alive')a.frame=Math.floor(t*(PACE[a.act]??7)+WHO.indexOf(a.who)*2)%6;a.pop=Math.max(0,a.pop-dt*4);a.off=Math.max(0,a.off-dt*2);}flash=Math.max(0,flash-dt*1.8);
  torch.x+=(torch.tx-torch.x)*Math.min(1,dt*14);torch.y+=(torch.ty-torch.y)*Math.min(1,dt*14);
  if(ticking&&!busy){left-=dt*(test?query.has('late')?12:0:1);$('cop').style.left=100-Math.max(0,left/limit)*100+'%';$('clock').classList.toggle('hurry',left<5);if(t>stepAt){stepAt=t+(left<5?.28:.55);audio.play('step',left<5?.75:.32);}if(left<=0)void late();}
  // Oto kalite: sürekli yavaşsa küçük resimlere geçilir ve cihazda hatırlanır.
  if(!low&&!test&&ready&&store.quality==='auto'&&++frames>90){slow=Math.max(0,slow+(dt>.042?1:-1.2));if(slow>70){slow=0;store.found='low';keep();void quality();}}
  if(guard.on&&t>stepAt){stepAt=t+.33;audio.play('step',.6);}
  g.setTransform(D,0,0,D,0,0);g.imageSmoothingQuality='high';g.fillStyle='#0f1638';g.fillRect(0,0,W,H);const [day,night]=names(),dim=1-light;
  if(dim>0){
    plate(g,night);const p=people.g;p.setTransform(D,0,0,D,0,0);p.globalCompositeOperation='source-over';p.clearRect(0,0,W,H);drawCast(p);p.globalCompositeOperation='source-atop';p.fillStyle='rgba(16,24,84,.66)';p.fillRect(0,0,W,H);g.drawImage(people.c,0,0,W,H);
    if(torch.on>0){const x=torch.x*W,y=torch.y*H,r=(tall?W*.3:H*.31)*(1+.012*Math.sin(t*9)),q=beam.g;q.setTransform(D,0,0,D,0,0);q.globalCompositeOperation='source-over';q.clearRect(0,0,W,H);q.save();q.beginPath();q.rect(x-r,y-r,2*r,2*r);q.clip();plate(q,day);drawCast(q);q.restore();q.globalCompositeOperation='destination-in';const m=q.createRadialGradient(x,y,r*.55,x,y,r);m.addColorStop(0,'#000');m.addColorStop(.75,'rgba(0,0,0,.75)');m.addColorStop(1,'rgba(0,0,0,0)');q.fillStyle=m;q.fillRect(0,0,W,H);
      g.globalAlpha=torch.on;g.drawImage(beam.c,0,0,W,H);const w=g.createRadialGradient(x,y,0,x,y,r*1.25);w.addColorStop(0,'rgba(255,226,150,.16)');w.addColorStop(1,'rgba(255,226,150,0)');g.fillStyle=w;g.fillRect(x-r*1.3,y-r*1.3,r*2.6,r*2.6);g.globalAlpha=1;}
  }
  if(light>0){g.globalAlpha=light;plate(g,day);drawCast(g);g.globalAlpha=1;}
  for(const i of rings){const b=box(i),k=.6+.4*Math.sin(t*7);g.strokeStyle=`rgba(255,211,90,${k})`;g.lineWidth=Math.max(4,b.w*.03);g.beginPath();g.ellipse(b.x+b.w/2,b.y+b.h*.55,b.w*.47,b.h*.52,0,0,7);g.stroke();}
  drawGuard(g,t);
  for(const b of bits){b.age+=dt;b.vy+=420*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;g.globalAlpha=Math.max(0,Math.min(1,(1-b.age/b.life)*2));g.fillStyle=b.c;g.save();g.translate(b.x,b.y);g.rotate(b.age*5+b.r);g.fillRect(-b.r,-b.r*.22,b.r*2,b.r*.44);g.rotate(1.05);g.fillRect(-b.r,-b.r*.22,b.r*2,b.r*.44);g.rotate(1.05);g.fillRect(-b.r,-b.r*.22,b.r*2,b.r*.44);g.restore();}g.globalAlpha=1;bits=bits.filter(b=>b.age<b.life);
  if(flash>0){g.fillStyle=`rgba(190,235,255,${flash*.75})`;g.fillRect(0,0,W,H);}
}
function flakes(i:number,n=26){if(calm)return;if(low)n=Math.ceil(n/2);const b=box(i),k=b.w/220;for(let j=0;j<n;j++){const a=Math.random()*6.3,v=(80+Math.random()*260)*k;bits.push({x:b.x+b.w/2,y:b.y+b.h*.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v-150*k,r:(7+Math.random()*8)*k,age:0,life:.7+Math.random()*.6,c:['#fff','#bfeaff','#7fd8ff','#ffe27a'][j%4]});}}
/* ---- akış ---- */
function note(s='',cls=''){const n=$('note');n.hidden=true;if(!s)return;n.textContent=s;n.className=cls;void n.offsetWidth;n.hidden=false;}
const STAR='<svg viewBox="0 0 24 24"><path fill="currentColor" d="m12 2.4 2.9 6.2 6.7.8-5 4.6 1.4 6.7-6-3.4-6 3.4 1.4-6.7-5-4.6 6.7-.8z"/></svg>';
function track(){
  $('where').textContent=HALLS[hall-1].name;
  $('stars').hidden=store.teams;$('teams').hidden=!store.teams;document.body.dataset.team=store.teams&&screen==='play'?COLOUR[team]:'';
  if(store.teams){document.querySelectorAll('#teams .team').forEach((e,i)=>{e.classList.toggle('on',i===team);e.querySelector('i')!.textContent=String(points([...before,...marks],i));});$('count').textContent=`${Math.min(marks.length+1,total)}/${total}`;return;}
  $('stars').replaceChildren(...Array.from({length:total},(_,i)=>{const l=document.createElement('li');l.innerHTML=STAR;l.className=marks[i]?.star??(i===marks.length?'now':'');return l;}));
}
function show(s:typeof screen){screen=s;$('title').hidden=s!=='title';$('top').hidden=s!=='play';$('end').hidden=true;$('again').hidden=true;$('clock').classList.remove('on');note();if(s!=='play')document.body.dataset.team='';layout();}
const actor=(s:Statue,mode:Mode,warm:number):Actor=>{const a:Actor={...s,mode,warm,frame:0,pop:0,off:0};petrify(a);return a;};
const said=()=>key(list[at].said,list[at].form),text=()=>sentence(list[at].said,list[at].form);
/** Dinleme düğmesi; ses kapalıysa ya da ilk yanlıştan sonra cümle yazılı gelir ("Listening only"de yalnız ses kapalıysa). */
function ask(){$('again').hidden=busy;$('say').textContent=shown&&!store.listen||!store.sound?text():'Listen again';}
async function speak(){const id=run,b=$('again');b.classList.add('on');await audio.say(said());if(id===run)b.classList.remove('on');}
function home(){run++;tweens.clear();audio.stop();ticking=false;busy=true;guard.on=false;rings=[];light=0;torch.on=1;show('title');pose();menu();if(hall!==store.hall)void enter(store.hall).then(ok=>{if(ok&&screen==='title')pose();});}
/** Giriş ekranındaki heykeller: seçili salondan */
function pose(){const a=HALLS[hall-1].acts,at=[[6,5,0,7],[2,6,4,7],[0,4,5,6],[7,4,0,1]][hall-1];cast=(['pirate','queen','robot','dinosaur'] as const).map((who,i)=>actor({who,act:a[at[i]]},'alive',1));}
let going=0,arrive:Promise<boolean>=Promise.resolve(true);
/** Salona geçer: önce resimler iner, sonra eskiler bellekten çıkar. Bu arada başka salon istenirse false. */
function enter(h:number){
  const me=++going;return arrive=(async()=>{audio.enter(h);if(h===hall){document.body.classList.remove('wait');return true;}document.body.classList.add('wait');
    try{await load(need(h));}catch{if(me===going){document.body.classList.remove('wait');audio.enter(hall);}return false;}
    if(me!==going)return false;cast=[];hall=h;const keepers=new Set(need(h));for(const n of [...pic.keys()])if(!keepers.has(n))pic.delete(n);document.body.classList.remove('wait');layout();return true;})();
}
/** go: sıradaki salon (yıldızlar sürer); yoksa menüde seçilen salondan başlar ya da yarım turu sürdürür. */
async function begin(go=false){
  audio.unlock();const id=++run,h=go?hallAfter(hall)??open_[0]:store.hall,old=resumed();if(!await enter(h)){if(id===run){store.hall=hall;home();}return;}if(id!==run)return;
  tweens.clear();audio.stop();total=+(query.get('nights')??0)||roundLength(store.teams);if(go)before=[...before,...marks];else before=old?old.marks:[];list=nights(store.level,total,Math.random,who,shown_(hall),total>1);at=0;marks=[];missed=[];bits=[];ticking=false;team=0;show('play');track();guard.on=false;await night(id,true);
}
const hallAfter=(h:number)=>open_.find(x=>x>h),resumed=()=>{const s=store.saved;return s&&s.hall===store.hall&&s.level===store.level&&s.teams===store.teams?s:null;};
/** Sıra kimde: yazılır ve söylenir. Bu arada çıkılırsa false. */
async function turn(id:number){track();note(TEAM[team]+', your turn!',COLOUR[team]);await audio.say('turn'+team);if(id!==run)return false;note();return true;}
async function walk(id:number,dir:1|-1,ms:number){guard.dir=dir;guard.on=true;await tween(ms,k=>{guard.x=dir>0?-.2+1.4*k:1.2-1.4*k;},k=>k);if(id===run)guard.on=false;}
/** Işıklar açık, heykeller taş; bekçi çıkar, ışık söner, heykeller canlanır. Zor seviyede bir süre izlenir, sonra hepsi taşa döner ve soru gelir. */
async function night(id:number,first=false){
  busy=true;tries=0;got=[];shown=false;rings=[];torch.on=0;team=(at%2) as 0|1;const n=list[at];cast=n.statues.map(s=>actor(s,'stone',0));track();
  if(light<1)await tween(300,k=>{light=Math.max(light,k);});light=1;
  if(store.teams&&!await turn(id))return;
  const go=walk(id,1,first?3600:1500);if(first){note(HALLS[hall-1].name);await audio.say('hall'+hall);if(id!==run)return;if(!before.length)await audio.say('intro');}await go;if(id!==run)return;note();if(n.targets.length>1){note('Two statues! Find them both!');await audio.say('both');}if(id!==run)return;note();
  audio.play('click');light=0;await sleep(350);if(id!==run)return;audio.play('alive');torch.tx=torch.x=.5;torch.ty=torch.y=tall?.55:.5;cast.forEach(a=>{a.mode='alive';a.pop=1;});
  await tween(520,k=>{torch.on=k;cast.forEach(a=>{a.warm=k;});});if(id!==run)return;
  if(past(n.form)){
    watching=true;if(first){note('Watch and remember!');await audio.say('watch');if(id!==run)return;}await sleep(first?5200:6000);if(id!==run)return;watching=false;note();audio.play('freeze');flash=.7;cast.forEach(a=>{a.mode='stone';petrify(a);a.warm=0;});await tween(400,k=>{light=k;});if(id!==run)return;torch.on=0;
  }
  busy=false;ask();left=limit=n.targets.length>1?26:18;$('cop').style.left='0%';$('clock').classList.add('on');await speak();if(id===run&&!busy)ticking=true;
}
const still=(a:Actor)=>{if(a.mode==='alive'){a.mode='still';petrify(a);}};
const open=(a?:Actor)=>!!a&&(past(list[at].form)?a.mode==='stone':a.mode==='alive');
async function choose(i:number){
  if(busy||screen!=='play'||!open(cast[i]))return;busy=true;const id=run,n=list[at],a=cast[i],b=box(i),was=past(n.form);torch.tx=(b.x+b.w/2)/W;torch.ty=(b.y+b.h*.52)/H;audio.stop();ticking=false;$('again').hidden=true;$('again').classList.remove('on');note();
  if(n.targets.includes(i)&&got.length+1<n.targets.length){
    // İki heykelden ilki bulundu; öteki aranır, süre sürer.
    got.push(i);audio.play(was?'alive':'freeze');flakes(i,24);a.pop=1.2;if(was){a.mode='alive';void tween(350,k=>{a.warm=k;});}else{a.mode='caught';petrify(a);void tween(350,k=>{a.warm=1-k;});}
    note('One more!');await audio.say('one');if(id!==run)return;note();busy=false;ask();ticking=true;return;
  }
  if(n.targets.includes(i)){
    const star:Star=tries?'silver':'gold';marks.push({star,team});if(tries)missed.push({s:n.said,f:n.form});flash=1;audio.play(was?'alive':'freeze');flakes(i,34);a.pop=1.4;track();$('clock').classList.remove('on');
    // Zor seviyede doğru heykel canlanıp yaptığını gösterir; ötekilerde taşa döner.
    if(was){a.mode='alive';void tween(350,k=>{a.warm=k;});}else{note('Freeze!');a.mode='caught';petrify(a);cast.forEach(still);void tween(420,k=>{cast.forEach(q=>{q.warm=1-k;});});await audio.say('freeze'+(star==='gold'?1+at%3:1));if(id!==run)return;}
    note(text());if(!was)await tween(300,k=>{light=k;});await audio.say(said());if(id!==run)return;await sleep(was?1300:650);if(id!==run)return;note();next(id);return;
  }
  // Yanlış heykelin ne yaptığı söylenir; sonra asıl cümle yinelenir. İki takımda hak öteki takıma geçer.
  tries++;audio.play('wrong');a.off=1;const f:Form=was?'was':'is';if(was){a.mode='alive';void tween(300,k=>{a.warm=k;});}else{still(a);void tween(300,k=>{a.warm=1-k;});}
  note(sentence(a,f),'bad');await sleep(250);await audio.say(key(a,f));if(id!==run)return;await sleep(was?900:500);if(id!==run)return;if(was){still(a);await tween(250,k=>{a.warm=1-k;});if(id!==run)return;}note();
  if(store.teams){if(tries>=2)return void reveal(id);team=team?0:1;left=limit;if(!await turn(id))return;}
  shown=true;busy=false;ask();await speak();if(id===run&&!busy)ticking=true;
}
/** Doğru heykel gösterilir; puan yok. */
async function reveal(id:number){
  busy=true;const n=list[at],a=n.targets.map(i=>cast[i]);marks.push({star:'none',team});missed.push({s:n.said,f:n.form});track();$('clock').classList.remove('on');cast.forEach(still);if(light<1){void tween(300,k=>{light=k;cast.forEach(q=>{q.warm=Math.min(q.warm,1-k);});});await sleep(320);}if(id!==run)return;
  rings=[...n.targets];a.forEach(q=>{q.mode='alive';});void tween(300,k=>{a.forEach(q=>{q.warm=Math.max(q.warm,k);});});note(text());await audio.say(said());if(id!==run)return;await sleep(1200);if(id!==run)return;note();next(id);
}
/** Süre bitti: bekçi döner, heykeller yerinde donar. */
async function late(){
  if(busy)return;busy=true;ticking=false;const id=run;audio.stop();$('again').hidden=true;$('clock').classList.remove('on');audio.play('click');cast.forEach(still);light=1;void tween(300,k=>{cast.forEach(q=>{q.warm=Math.min(q.warm,1-k);});});note('Too late!','bad');
  const go=walk(id,-1,2600);await audio.say('late');await go;if(id===run)void reveal(id);
}
function next(id:number){rings=[];at++;if(at>=total)void finish(id);else void night(id);}
/** Salon bitti: yıldızlar yazılır ve sıradaki salon açılır; son salondan sonra bütün oyunun sonucu gelir. */
async function finish(id:number){
  const next=hallAfter(hall),all=[...before,...marks],gold=all.filter(m=>m.star==='gold').length;store.hall=next??open_[0];store.saved=next?{level:store.level,teams:store.teams,hall:next,marks:all}:null;keep();
  busy=true;show('end');light=1;torch.on=0;const acts=HALLS[hall-1].acts,party=hall===1?[0,0,0,0]:[1,3,4,6];cast=(['knight','queen','robot','mummy'] as const).map((who,i)=>actor({who,act:acts[party[i]]},'alive',1));cast.forEach((_,i)=>flakes(i,next?8:16));audio.play('win');await sleep(900);if(id!==run)return;
  await audio.say(next?'done':gold===all.length?'champion':'end');if(id!==run)return;const title=$('etitle');title.className='';
  if(store.teams){const p=[points(all,0),points(all,1)],w=p[0]===p[1]?-1:p[0]>p[1]?0:1;if(next)title.textContent=HALLS[hall-1].name+' is safe!';else{title.textContent=w<0?"It's a draw!":TEAM[w]+' wins!';title.className=COLOUR[w]??'';await audio.say(w<0?'draw':'win'+w);if(id!==run)return;}$('row').innerHTML=p.map((n,i)=>`<div class="team on ${COLOUR[i]}"><b>${['Red','Blue'][i]}</b><i>${n}</i></div>`).join('');}
  else{title.textContent=next?HALLS[hall-1].name+' is safe!':gold===all.length?'You saved the museum!':'Good morning!';$('row').innerHTML=marks.map(m=>STAR.replace('<svg',`<svg class="${m.star}"`)).join('');}
  $('sum').textContent=before.length&&!store.teams?`Gold stars${next?' so far':''}: ${gold} of ${all.length}`:'';$('sum').hidden=!$('sum').textContent;$('more').textContent=next?'Next: '+HALLS[next-1].name:'Play again';$('more').dataset.go=next?'1':'';if(next)void load(need(next)).catch(()=>{});
  const l=missed.slice(0,4);$('etip').textContent=l.length?'Tap and listen again:':`All ${total} on the first try!`;
  $('lines').replaceChildren(...l.map(({s,f})=>{const b=document.createElement('button');b.textContent=sentence(s,f);b.onclick=async()=>{document.querySelectorAll('#lines .on').forEach(e=>e.classList.remove('on'));b.classList.add('on');await audio.say(key(s,f));b.classList.remove('on');};return b;}));$('end').hidden=false;
}
/* ---- giriş: sürükleyince fener gezer, dokununca yakalar ---- */
let down:{x:number;y:number;t:number}|undefined;
const aim=(e:PointerEvent)=>{torch.tx=e.clientX/W;torch.ty=e.clientY/H;};
c.addEventListener('pointerdown',e=>{audio.unlock();down={x:e.clientX,y:e.clientY,t:performance.now()};if(!busy||watching||screen==='title')aim(e);});
c.addEventListener('pointermove',e=>{if((e.pointerType==='mouse'||down)&&(!busy||watching||screen==='title'))aim(e);if(e.pointerType==='mouse')c.style.cursor=!busy&&hit(e.clientX,e.clientY)>=0?'pointer':'';});
addEventListener('pointerup',e=>{const d=down;down=undefined;if(!d||busy||screen!=='play'||Math.hypot(e.clientX-d.x,e.clientY-d.y)>18)return;const i=hit(e.clientX,e.clientY);if(i>=0)void choose(i);});addEventListener('pointercancel',()=>{down=undefined;});
addEventListener('keydown',e=>{if((e.target as HTMLElement).tagName==='BUTTON'&&(e.key==='Enter'||e.key===' '))return;if(/^[1-4]$/.test(e.key))void choose(+e.key-1);else if(e.key===' '&&!busy&&screen==='play'){e.preventDefault();void speak();}else if(e.key==='Enter'&&screen==='title')void begin();});
$('play').onclick=()=>{(document.activeElement as HTMLElement|null)?.blur();void begin();};$('more').onclick=()=>{(document.activeElement as HTMLElement|null)?.blur();void begin($('more').dataset.go==='1');};$('home').onclick=$('exit').onclick=home;$('again').onclick=()=>{$('again').blur();audio.unlock();void speak();};
$('sound').onclick=()=>{store.sound=store.sound===2?1:store.sound===1?0:2;keep();$('sound').dataset.level=String(store.sound);audio.unlock();audio.set(store.sound);audio.play("tap");if(!busy)ask();};
/* ---- menü ---- */
const radios=(at:string,list:[string,string,boolean,string?][],set:(i:number)=>void)=>$(at).replaceChildren(...list.map(([id,text,on,small],i)=>{const b=document.createElement('button');b.id=id;b.setAttribute('role','radio');b.setAttribute('aria-checked',String(on));b.textContent=text;if(small){const e=document.createElement('small');e.textContent=small;b.append(e);}b.onclick=()=>{set(i);keep();audio.unlock();audio.play('tap');menu();$(id).focus({preventScroll:true});};return b;}));
function menu(){
  radios('halls',HALLS.filter(h=>open_.includes(h.id)).map(h=>['hall-'+h.id,h.name,h.id===store.hall]),i=>{store.hall=open_[i];void enter(store.hall).then(ok=>{if(ok&&screen==='title')pose();});});
  $('play').textContent=resumed()?'Continue':'Play';$('fresh').hidden=!resumed();
  radios('levels',LEVELS.map(l=>['level-'+l.level,l.name,l.level===store.level,l.note]),i=>{store.level=LEVELS[i].level;});
  radios('players',[['one','1 player',!store.teams],['two','2 teams',store.teams]],i=>{store.teams=i===1;});$('mode').setAttribute('aria-pressed',String(store.listen));$('quality').textContent=`Graphics: ${store.quality}`;
}
async function quality(){const want=store.quality==='low'||store.quality==='auto'&&store.found==='low';if(want===low)return;const was=low;low=want;try{await load(need());}catch{low=was;}layout();cast.forEach(petrify);}
$('fresh').onclick=()=>{store.saved=null;store.hall=open_[0];keep();audio.unlock();audio.play('tap');home();};
$('mode').onclick=()=>{store.listen=!store.listen;keep();menu();audio.unlock();audio.play('tap');};
$('quality').onclick=()=>{store.quality=store.quality==='auto'?'high':store.quality==='high'?'low':'auto';if(store.quality==='auto')store.found='high';slow=frames=0;keep();audio.unlock();audio.play('tap');void quality();menu();};
$<HTMLAnchorElement>('site').href=homeUrl(location.search);
addEventListener('resize',layout);addEventListener('orientationchange',()=>setTimeout(layout,250));document.addEventListener('contextmenu',e=>e.preventDefault());
const need=(h=hall)=>[...WHO.map(w=>page(w,h)+(low?'-low':'')),'guard',...names(h)];
async function boot(){
  $('sound').dataset.level=String(store.sound);audio.set(store.sound);layout();menu();low=store.quality==='low'||store.quality==='auto'&&store.found==='low';hall=store.hall;layout();const all=need();let n=0;
  try{const [hidden]=await Promise.all([loadHidden(),load(all,()=>{$('bar').style.width=4+96*++n/all.length+'%';}),document.fonts?.load('700 20px Andika').catch(()=>{})]);who=WHO.filter(w=>!hidden.has(w));shown_=h=>HALLS[h-1].acts.filter(a=>!hidden.has(VERB[a]));open_=HALLS.filter(h=>shown_(h.id).length>=3).map(h=>h.id);if(who.length<3||!open_.length){$('loadnote').textContent='The words for this game are not ready yet.';return;}}catch(e){console.warn(e);$('loadnote').textContent='The game could not load. Please try again.';return;}
  ready=true;if(!open_.includes(store.hall)){store.hall=open_[0];if(!await enter(store.hall)){$('loadnote').textContent='The game could not load. Please try again.';return;}}audio.enter(hall);$('cop').style.backgroundImage=`url("${files.guard}")`;home();requestAnimationFrame(frame);const l=$('loading');l.style.opacity='0';setTimeout(()=>{l.hidden=true;},test?0:500);
}
if(test)(window as unknown as {freeze:unknown}).freeze={get state(){return{screen,busy,at,tries,marks,team,low,left,ticking,text:list[at]&&text(),targets:list[at]?.targets,got,hall,before,night:list[at],modes:cast.map(a=>a.mode)};},box};
void boot();
