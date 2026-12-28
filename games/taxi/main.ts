/** Taxi Town. Kurallar town.ts, taksinin yolu drive.ts, şehrin görünüşü city.ts, taksi ve yolcular cab.ts, sesler audio.ts. */
import {Engine} from '@babylonjs/core/Engines/engine';
import {Scene} from '@babylonjs/core/scene';
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera';
import {Vector3 as V,Matrix} from '@babylonjs/core/Maths/math.vector';
import {Color4} from '@babylonjs/core/Maths/math.color';
import {SoundEngine} from '../../engine/sound';
import {homeUrl,noGraphics,storeKey} from '../../engine/world';
import {loadLines,type PoolLine} from '../../engine/world-bank';
import {Drive,S} from './drive';
import {City,SKY,preload} from './city';
import {Cab,RIDERS} from './cab';
import {TaxiAudio} from './audio';
import {DIRS,inside,linesFrom,plan,step,stopsOn,turn,type Go,type Lines,type Ride,type Town} from './town';

const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T,q=new URLSearchParams(location.search),GOES=['left','straight','right'] as const;
const audio=new TaxiAudio(),voice=new SoundEngine({onspeak:on=>audio.talk(on)}),wait=(ms:number)=>new Promise<void>(f=>setTimeout(f,ms));
const faces=import.meta.glob('./faces/*.webp',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
// ---- ayarlar
const KEY=storeKey('taxi'),save:{level:1|2|3;teams:boolean;quiet:boolean;sound:0|1|2}={level:1,teams:false,quiet:false,sound:2};
try{Object.assign(save,JSON.parse(localStorage.getItem(KEY)??'{}'));}catch{/* ilk açılış */}
const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(save));}catch{/* saklanamıyor */}};
// ---- sahne
$<HTMLAnchorElement>('out').href=homeUrl(location.search);
/** 3D çizemeyen cihazda oyun kurulamaz: sebebi yazılır, listeye dönülebilir. */
const engine=(()=>{try{return new Engine($<HTMLCanvasElement>('stage'),true,{audioEngine:false,powerPreference:'high-performance'});}catch(e){$('play').hidden=$('quiet').hidden=true;noGraphics($('note'));throw e;}})();
const scene=new Scene(engine);scene.clearColor=new Color4(SKY.r,SKY.g,SKY.b,1);scene.skipPointerMovePicking=true;
scene.fogMode=Scene.FOGMODE_LINEAR;scene.fogStart=55;scene.fogEnd=125;scene.fogColor=SKY;
const cam=new FreeCamera('k',V.Zero(),scene);cam.minZ=.3;cam.maxZ=130;cam.fovMode=FreeCamera.FOVMODE_VERTICAL_FIXED;
/** Ekran çözünürlüğü: cihaz yetişemezse adım adım düşer. */ let sharp=Math.min(2,devicePixelRatio||1);engine.setHardwareScalingLevel(1/sharp);
const city=new City(scene),cab=new Cab(scene);

// ---- oyun durumu
let lines:Lines,all:PoolLine[]=[],town:Town,rides:Ride[]=[],r=0,at=0,misses=0,here=0,busy=true,line:PoolLine|undefined,game=0,playing=false,/** Sıradaki takım: 0 kırmızı, 1 mavi */team=0,/** Dönerken basılan STOP, yola çıkınca sayılır */early=false,spoken='';const tips:number[]=[],/** Bahşişi alan takım */owner:number[]=[],log:string[]=[];
const drive=new Drive({ask:()=>choices(true),back:()=>{void tell();if(drive.waiting)choices(true);}});
const say=async(text:string,second=false)=>{const g=game;if(await voice.say(text,second?{voice:'second'}:{})==='none')await wait(1100);return g===game;};
const write=(text:string,wrong=false)=>{$('line').textContent=text;$('card').classList.toggle('wrong',wrong);};
/** Yolcunun sözü. "Listening only" açıksa iki yanlıştan sonra yazılır; ses kapalıysa hep yazılır. */
const talk=(text:string)=>{spoken=text;write(save.quiet&&save.sound>0&&here<2?'Listen…':text);};
const tell=()=>{if(!line)return;talk(line.en);void voice.say(line.en);};
const TEAM=['Red team','Blue team'],who=(i:number)=>owner[i]??i%2;
let shoutTimer=0;const shout=(t:string)=>{const e=$('shout');e.hidden=true;void e.offsetWidth;e.textContent=t;e.hidden=false;clearTimeout(shoutTimer);shoutTimer=window.setTimeout(()=>e.hidden=true,1100);};
function choices(on:boolean){const m=rides[r]?.moves[at];for(const g of GOES){const e=$(g);e.hidden=!on||!inside(step(drive.next,turn(drive.heading,g)));e.classList.toggle('hint',here>1&&m?.kind==='go'&&m.go===g);}}
const order=()=>{const o=rides[r].orders.find(x=>x.at===at);if(o){line=o.line;tell();}};
const next=()=>{at++;here=0;$('halt').classList.remove('hint');order();};
/** Yanlış: iki takımda hak öteki takıma geçer. */
const slip=(why:string)=>{misses++;here++;log.push(why);if(!save.teams)return;team=1-team;board();shout(TEAM[team]+'!');};
const yourTurn=()=>say(`${TEAM[team]}, your turn!`);
const wipe=async(shut:boolean)=>{$('wipe').classList.toggle('shut',shut);await wait(460);};
function board(){
  const ol=$('tips');ol.replaceChildren(...rides.map((_,i)=>{const li=document.createElement('li');li.className='tip'+(save.teams?(i===r?team:who(i))?' blue':' red':'')+(i===r&&tips[i]===undefined?' now':'');if(tips[i])li.dataset.t=String(tips[i]);return li;}));
  if(save.teams&&r<rides.length)$('ui').dataset.team=team?'blue':'red';else delete $('ui').dataset.team;
}
async function begin(){
  const g=game;if(r>=rides.length)return finish();
  busy=true;at=0;misses=0;here=0;line=undefined;early=false;team=save.teams?r%2:0;choices(false);$('halt').hidden=true;const ride=rides[r];drive.start(ride.from,ride.heading);snap=true;board();
  const f=faces[`./faces/${RIDERS[r%RIDERS.length]}.webp`];$<HTMLImageElement>('face').hidden=!f;if(f)$<HTMLImageElement>('face').src=f;write('…');
  await cab.enter(r);if(g!==game)return;await wipe(false);if(g!==game)return;audio.play('door');
  if(save.teams){shout(TEAM[team]+'!');await wait(700);if(g!==game)return;}
  const want=all.find(l=>l.pattern==='p-taxi'&&l.fill[0]===ride.place);
  if(want){talk(want.en);if(!await say(want.en))return;if(!await say(want.reply!,true))return;}
  audio.play('horn');busy=false;order();drive.go();$('halt').hidden=false;
}
function choose(go:Go){
  if(busy||!drive.waiting||$(go).hidden)return;const m=rides[r].moves[at],ok=m.kind==='go'&&m.go===go;choices(false);drive.choose(go,!ok);
  if(ok){log.push(go+'+');audio.play(m.named?'right':'tap');if(m.named)cab.cheer();next();}else{slip(go+'-');audio.play('wrong');write('Oops!',true);cab.shake();if(save.teams)void yourTurn();}
}
async function halt(){
  if(busy||drive.astray)return;if(drive.turning){early=true;audio.play('tap');return;}
  const g=game,/** "Stop here, please.": yer adı yoktur, yolun her yerinde durulur */any=line===lines.plain.stop,m=rides[r].moves[at],spot=stopsOn(town,drive.from,drive.heading).find(s=>s.after===(drive.along<.5));
  if(m.kind!=='stop'||!any&&(!spot||spot.place!==m.stop.place||spot.after!==m.stop.after)){slip('stop-');audio.play('wrong');cab.shake();if(!save.teams||await yourTurn()&&!busy&&!drive.astray)tell();return;}
  busy=true;drive.stop();choices(false);$('halt').hidden=true;log.push('stop+');audio.play('brake');const tip=misses===0?3:misses===1?2:1;
  write('Thank you for the ride!');await wait(500);if(g!==game)return;audio.play('ding');if(!await say('Thank you for the ride!'))return;
  audio.play('door');await cab.leave();if(g!==game)return;tips[r]=tip;owner[r]=team;audio.play('coin');shout(tip===3?'Gold tip!':tip===2?'Silver tip!':'Bronze tip!');board();await wait(1100);if(g!==game)return;
  r++;if(r<rides.length)await wipe(true);if(g===game)void begin();
}
const coin=(t:number)=>{const i=document.createElement('i');i.className='tip';i.dataset.t=String(t);return i;};
function finish(){
  playing=false;busy=true;audio.idle();audio.play('win');$('arrows').hidden=true;board();
  const box=$('rtips');box.replaceChildren();const sum=(k:number)=>tips.reduce((a,t,i)=>a+(who(i)===k?t:0),0);
  if(save.teams){for(const k of [0,1]){const d=document.createElement('div');d.className='team '+(k?'blue':'red');const b=document.createElement('b');b.textContent=(k?'Blue':'Red')+' '+sum(k);d.append(b,...tips.filter((_,i)=>who(i)===k).map(coin));box.append(d);}}
  else box.append(...tips.map(coin));
  $('rtitle').textContent=save.teams?sum(0)===sum(1)?"It's a draw!":sum(0)>sum(1)?'Red team wins!':'Blue team wins!':tips.every(t=>t===3)?'Perfect driving!':'Great driving!';
  $('rlist').replaceChildren(...rides.map(x=>{const l=x.orders.at(-1)!.line,li=document.createElement('li'),b=document.createElement('button');b.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 9.5v5h3.5L12 19V5L7.5 9.5z"/><path d="M15 9a4 4 0 0 1 0 6"/></svg>';b.append(l.en);b.onclick=()=>void voice.say(l.en);li.append(b);return li;}));
  $('result').hidden=false;
}
async function start(){
  const g=++game;audio.unlock();voice.unlock();audio.setLevel(save.sound);audio.play('tap');await wipe(true);
  const p=plan(save.level,save.teams?8:6,lines);town=p.town;rides=p.rides;if(save.teams&&rides.length%2)rides.pop();r=0;tips.length=owner.length=0;log.length=0;
  await city.show(town,rides);if(g!==game)return;$('title').hidden=true;$('result').hidden=true;for(const i of ['top','tips','arrows'])$(i).hidden=false;playing=true;void begin();
}
async function home(){game++;voice.stop();audio.idle();busy=true;await wipe(true);playing=false;for(const i of ['top','tips','arrows','result'])$(i).hidden=true;$('title').hidden=false;rides=[];delete $('ui').dataset.team;show();await wipe(false);}
/** Açılışın arkasında duran şehir. */
function show(){drive.start({x:1,y:0},0);cab.seat(0);snap=true;}

// ---- düğmeler
for(const g of GOES)$(g).onclick=()=>choose(g);
$('halt').onclick=()=>{$('halt').blur();void halt();};$('card').onclick=()=>{if(!busy)tell();};
addEventListener('keydown',e=>{if(!playing||e.repeat)return;const k=({ArrowLeft:'left',ArrowUp:'straight',ArrowRight:'right'} as Record<string,Go>)[e.key];if(k)choose(k);else if(e.key===' '||e.key==='Enter'||e.key==='ArrowDown'){if((e.target as HTMLElement).tagName==='BUTTON'&&e.key!=='ArrowDown')return;e.preventDefault();if(e.key!==' ')void halt();else if(!busy)tell();}});
$('play').onclick=$('again').onclick=()=>void start();$('home').onclick=$('exit').onclick=()=>void home();
$('sound').onclick=()=>{save.sound=((save.sound+2)%3) as 0|1|2;keep();sounds();if(!save.sound&&$('line').textContent==='Listen…')write(spoken);};const sounds=()=>{$('sound').dataset.level=String(save.sound);audio.setLevel(save.sound);voice.mute(save.sound===0);};sounds();
function radios(id:string,opts:[string,string?][],now:()=>number,set:(i:number)=>void){const box=$(id),draw=()=>[...box.children].forEach((b,i)=>{b.classList.toggle('on',i===now());b.setAttribute('aria-checked',String(i===now()));});
  box.replaceChildren(...opts.map(([t,s],i)=>{const b=document.createElement('button');b.setAttribute('role','radio');b.append(t);if(s){const m=document.createElement('small');m.textContent=s;b.append(m);}b.onclick=()=>{set(i);keep();draw();};return b;}));draw();}
radios('players',[['1 player'],['2 teams']],()=>save.teams?1:0,i=>save.teams=i===1);
$('quiet').onclick=()=>{save.quiet=!save.quiet;keep();$('quiet').setAttribute('aria-pressed',String(save.quiet));};$('quiet').setAttribute('aria-pressed',String(save.quiet));

// ---- her kare
let yaw=0,snap=true,slow=0,seen=0;const eye=new V(),aim=new V();
engine.runRenderLoop(()=>{
  const ms=engine.getDeltaTime(),dt=Math.min(.05,ms/1000);if(!cab.ready||document.hidden)return;
  const p=drive.update(dt);cab.move(p,drive.speed,dt);if(playing)audio.drive(drive.speed);
  // Kamera arkadan gelir, dönüşü biraz geç izler. Açılışta taksinin önünden yavaşça gezer.
  let d=p.yaw-yaw;d=Math.atan2(Math.sin(d),Math.cos(d));yaw=snap?p.yaw:yaw+d*(1-Math.exp(-dt*3.2));
  const tall=engine.getAspectRatio(cam)<1,fx=Math.sin(yaw),fz=Math.cos(yaw);let e:V,a:V;
  if($('title').hidden){const back=tall?11:10.5,up=tall?8.4:6.2,far=tall?9.5:7;e=new V(p.x-fx*back,up,p.y-fz*back);a=new V(p.x+fx*far,tall?3.4:1.9,p.y+fz*far);cam.fov=tall?1.3:.76;}
  else{const t=performance.now()/9000,w=Math.sin(t)*.45+.55,c=Math.cos(yaw+w),s=Math.sin(yaw+w);e=new V(p.x+s*9,3.4,p.y+c*9);a=new V(p.x,tall?.2:-.35,p.y);cam.fov=tall?1.05:.82;snap=true;}
  const k=snap?1:1-Math.exp(-dt*7);V.LerpToRef(eye,e,k,eye);V.LerpToRef(aim,a,k,aim);cam.position.copyFrom(eye);cam.setTarget(aim);snap=false;
  if(playing&&rides[r]){
    const m=rides[r].moves[at],on=!busy&&!drive.reversing&&m?.kind==='stop'&&drive.from.x+(m.stop.after?0:DIRS[drive.heading].x)===m.stop.node.x&&drive.from.y+(m.stop.after?0:DIRS[drive.heading].y)===m.stop.node.y;
    if(early&&!drive.turning){early=false;void halt();}
    else if(on&&m.kind==='stop'){
      $('halt').classList.toggle('hint',here>1&&(line===lines.plain.stop||(m.stop.after?drive.along<.5:drive.along>.5)));
      // Durulacak yer geçildi: taksi geri gelir, cümle yeniden okunur.
      if(m.stop.after&&line!==lines.plain.stop&&drive.along>.55){slip('miss');audio.play('wrong');write('Oops!',true);choices(false);drive.rewind();if(save.teams)void yourTurn();}
    }
    if(drive.waiting){const W=engine.getRenderWidth(),H=engine.getRenderHeight(),px=W/$('stage').clientWidth,b=.5*Math.min(Math.max(66,.13*Math.min(innerWidth,innerHeight)),150)+10;
      for(const g of GOES){const el=$(g);if(el.hidden)continue;const h=turn(drive.heading,g),n=drive.next,o=g==='straight'?9:8.5,v=V.Project(new V(n.x*S+DIRS[h].x*o,.6,n.y*S+DIRS[h].y*o),Matrix.IdentityReadOnly,scene.getTransformMatrix(),cam.viewport.toGlobal(W,H));el.style.left=Math.min(innerWidth-b,Math.max(b,v.x/px))+'px';el.style.top=Math.max(b*2.2,v.y/px)+'px';}}
  }
  scene.render();
  // Üst üste yavaş kareler: çözünürlüğü biraz düşür; yetmezse sis yaklaşır, uzaktaki evler çizilmez.
  seen++;slow+=ms>30?1:-.5;slow=Math.max(0,slow);if(seen>90&&slow>45&&sharp>.6){sharp=Math.max(.6,sharp*.8);engine.setHardwareScalingLevel(1/sharp);if(sharp<1){scene.fogStart=40;scene.fogEnd=88;cam.maxZ=92;}slow=0;seen=0;}
});
addEventListener('resize',()=>engine.resize());

// ---- açılış
void (async()=>{
  try{
    const [pool]=await Promise.all([loadLines(),document.fonts.load('700 92px Town').catch(()=>{}),city.sky(),cab.load()]);all=pool.lines;lines=linesFrom(all);
    radios('levels',[['Level 1',lines.plain.left.en],['Level 2',lines.turn[0].en],['Level 3',lines.route[0].en]],()=>save.level-1,i=>save.level=(i+1) as 1|2|3);
    const p=plan(2,1,lines);show();await city.show(p.town,p.rides);
    const b=$<HTMLButtonElement>('play');b.textContent='Play';b.disabled=false;void preload(scene);void voice.prepare(['w-town','p-town','teams']);
    if(q.has('test'))Object.assign(window,{taxi:{get state(){return {r,at,busy,playing,waiting:drive.waiting,along:drive.along,move:rides[r]?.moves[at],line:line?.en,log,tips,team,owner:tips.map((_,i)=>who(i)),turning:drive.turning,rides:rides.length,misses,fps:engine.getFps()};},choose,halt,scene,engine,end(){rides.forEach((_,i)=>tips[i]??=3-i%3);r=rides.length;finish();}}});
  }catch(e){console.error(e);$('play').hidden=true;$('note').hidden=false;$('note').textContent='The town could not be loaded. Please check your connection and open the page again.';}
})();
