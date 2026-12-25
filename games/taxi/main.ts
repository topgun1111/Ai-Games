/** Sürüş denemesi: gri kutular. Kurallar town.ts, taksinin yolu drive.ts. Görüntü sonra gerçek modellerle değişecek. */
import {Engine} from '@babylonjs/core/Engines/engine';
import {Scene} from '@babylonjs/core/scene';
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera';
import {Vector3 as V,Matrix} from '@babylonjs/core/Maths/math.vector';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder';
import {CreatePlane} from '@babylonjs/core/Meshes/Builders/planeBuilder';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture';
import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture';
import {SoundEngine} from '../../engine/sound';
import {loadLines,type PoolLine} from '../../engine/world-bank';
import {Drive,S} from './drive';
import {DIRS,N,inside,linesFrom,plan,sides,step,stopsOn,turn,type Go,type Lines,type Ride,type Town} from './town';

const $=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T,q=new URLSearchParams(location.search),sound=new SoundEngine();
const engine=new Engine($<HTMLCanvasElement>('stage'),true,{audioEngine:false}),scene=new Scene(engine);scene.clearColor=new Color4(.56,.78,.95,1);
scene.fogMode=Scene.FOGMODE_LINEAR;scene.fogStart=70;scene.fogEnd=170;scene.fogColor=new Color3(.56,.78,.95);
const cam=new FreeCamera('k',V.Zero(),scene);cam.minZ=.3;cam.maxZ=260;const sky=new HemisphericLight('g',new V(.2,1,-.3),scene);sky.intensity=.75;const sun=new DirectionalLight('s',new V(-.5,-1,.6),scene);sun.intensity=.7;
const mat=(c:string)=>{const m=new StandardMaterial(c,scene);m.diffuseColor=Color3.FromHexString(c);m.specularColor=Color3.Black();return m;},mats=new Map<string,StandardMaterial>(),M=(c:string)=>mats.get(c)??(mats.set(c,mat(c)),mats.get(c)!);
const box=(x:number,h:number,z:number,w:number,t:number,d:number,c:string,p?:TransformNode)=>{const m=CreateBox('b',{width:w,height:t,depth:d},scene);m.position.set(x,h,z);m.material=M(c);if(p)m.parent=p;return m;};
function sign(text:string,x:number,y:number,z:number,ry:number,w:number,p:TransformNode){
  const t=new DynamicTexture('t',{width:512,height:128},scene,true),c=t.getContext() as CanvasRenderingContext2D;c.fillStyle='#1f3557';c.fillRect(0,0,512,128);c.fillStyle='#ffd35a';c.textAlign='center';c.textBaseline='middle';
  let f=92;do c.font=`700 ${f}px Town,serif`;while(c.measureText(text).width>480&&(f-=4)>20);c.fillText(text,256,68);t.update();
  const m=new StandardMaterial('t',scene);m.diffuseTexture=t;m.emissiveColor=new Color3(.35,.35,.35);m.specularColor=Color3.Black();const pl=CreatePlane('t',{width:w,height:w/4},scene);pl.position.set(x,y,z);pl.rotation.y=ry;pl.material=m;pl.parent=p;
}
const COLORS=['#eadfc6','#f39a7b','#8f6fd0','#7cc07a','#c4583f','#9fd0e8','#f2b53a','#e9a0a8','#5aa9e6','#6fbf9b','#a9d08e','#d9574a','#b9803f','#9fa8da','#c98a4b','#b8b2a6'];
let world:TransformNode|undefined;
/** Kavşağın köşesinden binanın ortasına uzaklık */ const LOT=10.6;
function show(t:Town){
  world?.dispose(false,true);mats.clear();world=new TransformNode('sehir',scene);const mid=(N-1)*S/2,size=(N+1)*S;box(mid,-.3,mid,size*2,.4,size*2,'#76b955',world);
  for(let i=0;i<N;i++){box(i*S,-.06,mid,7.4,.1,(N-1)*S+7.4,'#5b6270',world);box(mid,-.05,i*S,(N-1)*S+7.4,.1,7.4,'#5b6270',world);}
  for(let i=0;i<N;i++)for(let k=0;k<(N-1)*S;k+=3)if(k%S>8&&k%S<S-8){box(i*S,.01,k,.18,.02,1.4,'#fff6dc',world);box(k,.01,i*S,1.4,.02,.18,'#fff6dc',world);}
  t.lots.forEach((l,i)=>{
    const cx=l.node.x*S,cz=l.node.y*S,[a,b]=sides(l.corner),sx=DIRS[b].x,sz=DIRS[a].y,h=5+i%3,g=new TransformNode('y',scene);g.parent=world!;box(cx+sx*LOT,h/2,cz+sz*LOT,9,h,9,COLORS[i],g);
    const name=l.place.replace('-',' ').toUpperCase(),e=4.55;
    for(let k=0;k<4;k++)sign(name,cx+sx*LOT+DIRS[k].x*e,h-1.4,cz+sz*LOT+DIRS[k].y*e,Math.atan2(-DIRS[k].x,-DIRS[k].y),7,g);
    // Köşe tabelası: telefonda bina kadraja sığmasa da okunur.
    for(const k of [0,1,2,3])sign(name,cx+sx*(5+(k%2?0:1.4))+DIRS[k].x*.06,k%2?5.4:4.1,cz+sz*(5+(k%2?1.4:0))+DIRS[k].y*.06,Math.atan2(-DIRS[k].x,-DIRS[k].y),4.4,g);box(cx+sx*5,1.8,cz+sz*5,.2,3.6,.2,'#1f3557',g);
  });
  for(let x=0;x<N;x++)for(let y=0;y<N;y++)for(let c=0;c<4;c++){const [a,b]=sides(c),n={x,y};if(t.lots.some(l=>l.node.x===x&&l.node.y===y&&l.corner===c))continue;const sx=DIRS[b].x,sz=DIRS[a].y;if((x*7+y*5+c)%3)box(n.x*S+sx*9,1.6,n.y*S+sz*9,5,3.2,5,'#d8d2c4',world);}
}
const taxi=new TransformNode('taksi',scene);box(0,.75,0,2,.8,4,'#ffc21a',taxi);box(0,1.45,-.2,1.7,.7,1.8,'#2b3a55',taxi);box(0,2,.4,1.1,.35,.3,'#fff1b8',taxi);for(const x of [-1,1])for(const z of [-1.25,1.25])box(x,.4,z,.3,.8,.8,'#23252b',taxi);

let lines:Lines,all:PoolLine[]=[],town:Town,rides:Ride[]=[],r=0,at=0,misses=0,busy=true,level:1|2|3=1,line:PoolLine|undefined;
const drive=new Drive({ask:()=>choices(true),back:()=>{void tell(true);if(drive.waiting)choices(true);}}),log:string[]=[];
const say=async(text:string,second=false)=>{if(await sound.say(text,second?{voice:'second'}:{})==='none')await new Promise(f=>setTimeout(f,900));};
const tell=async(again=false)=>{if(line){$('line').textContent=line.en;if(!again||level)await say(line.en);}};
function choices(on:boolean){for(const g of ['left','straight','right'] as const)$(g).hidden=!on||!inside(step(drive.next,turn(drive.heading,g)));}
/** Sıradaki kararda söylenecek cümle varsa söylenir. */
function order(){const o=rides[r].orders.find(x=>x.at===at);if(o){line=o.line;void tell();}}
async function begin(){
  if(r>=rides.length){$('line').textContent='The end!';$('count').textContent='';$('menu').hidden=false;return;}
  busy=true;at=0;misses=0;choices(false);$('halt').hidden=true;$('count').textContent=`Passenger ${r+1} / ${rides.length}`;const ride=rides[r];drive.start(ride.from,ride.heading);snap=true;
  const want=all.find(l=>l.pattern==='p-taxi'&&l.fill[0]===ride.place);if(want){$('line').textContent=want.en;await say(want.en);await say(want.reply!,true);}
  busy=false;order();drive.go();$('halt').hidden=false;
}
function choose(go:Go){
  if(busy||!drive.waiting||$(go).hidden)return;const m=rides[r].moves[at],ok=m.kind==='go'&&m.go===go;log.push(go+(ok?'+':'-'));choices(false);
  drive.choose(go,!ok);if(ok){at++;order();}else{misses++;$('line').textContent='Oops!';}
}
async function halt(){
  if(busy||drive.reversing)return;const m=rides[r].moves[at],here=stopsOn(town,drive.from,drive.heading).find(s=>s.after===(drive.along<.5));
  if(m.kind==='stop'&&here&&here.place===m.stop.place&&here.after===m.stop.after){busy=true;drive.stop();choices(false);log.push('stop+');$('line').textContent='Thank you for the ride!';await say('Thank you for the ride!');r++;void begin();}
  else{misses++;log.push('stop-');void tell(true);}
}
for(const g of ['left','straight','right'] as const)$(g).onclick=()=>choose(g);
$('halt').onclick=()=>void halt();$('say').onclick=()=>void tell(true);
addEventListener('keydown',e=>{const k=({ArrowLeft:'left',ArrowUp:'straight',ArrowRight:'right'} as Record<string,Go>)[e.key];if(k)choose(k);else if(e.key===' '||e.key==='ArrowDown'){e.preventDefault();void halt();}else if(e.key==='Enter')void tell(true);});
for(const b of document.querySelectorAll<HTMLElement>('#menu button'))b.onclick=()=>{sound.unlock();level=Number(b.dataset.level) as 1|2|3;const p=plan(level,level===3?5:6,lines);town=p.town;rides=p.rides;r=0;show(town);$('menu').hidden=true;void begin();};

let yaw=0,snap=true;const eye=new V(),aim=new V();
engine.runRenderLoop(()=>{
  const dt=Math.min(.05,engine.getDeltaTime()/1000);
  if(rides[r]){
    const p=drive.update(dt);taxi.position.set(p.x,0,p.y);taxi.rotation.y=p.yaw;
    // Kamera arkadan gelir, dönüşü biraz geç izler.
    let d=p.yaw-yaw;d=Math.atan2(Math.sin(d),Math.cos(d));yaw=snap?p.yaw:yaw+d*(1-Math.exp(-dt*3.2));
    const tall=engine.getAspectRatio(cam)<1,back=tall?11:10.5,up=tall?8.8:6.2,far=tall?9.5:7,fx=Math.sin(yaw),fz=Math.cos(yaw),e=new V(p.x-fx*back,up,p.y-fz*back),a=new V(p.x+fx*far,tall?3.4:1.8,p.y+fz*far),k=snap?1:1-Math.exp(-dt*7);
    V.LerpToRef(eye,e,k,eye);V.LerpToRef(aim,a,k,aim);cam.position.copyFrom(eye);cam.setTarget(aim);cam.fovMode=FreeCamera.FOVMODE_VERTICAL_FIXED;cam.fov=tall?1.3:.72;snap=false;
    // Durulacak yer geçildi: taksi geri gelir, cümle yeniden okunur.
    const m=rides[r].moves[at];if(!busy&&!drive.reversing&&m?.kind==='stop'&&m.stop.after&&drive.from.x===m.stop.node.x&&drive.from.y===m.stop.node.y&&drive.along>.55){misses++;log.push('miss');$('line').textContent='Oops!';choices(false);drive.rewind();}
    if(drive.waiting){const W=engine.getRenderWidth(),H=engine.getRenderHeight(),px=W/$('stage').clientWidth,b=.5*Math.min(Math.max(64,.12*Math.min(innerWidth,innerHeight)),130)+10;
      for(const g of ['left','straight','right'] as const){const el=$(g);if(el.hidden)continue;const h=turn(drive.heading,g),n=drive.next,o=g==='straight'?9:8.5,v=V.Project(new V(n.x*S+DIRS[h].x*o,.6,n.y*S+DIRS[h].y*o),Matrix.IdentityReadOnly,scene.getTransformMatrix(),cam.viewport.toGlobal(W,H));el.style.left=Math.min(innerWidth-b,Math.max(b,v.x/px))+'px';el.style.top=v.y/px+'px';}}
  }
  scene.render();
});
addEventListener('resize',()=>engine.resize());
for(const b of document.querySelectorAll<HTMLButtonElement>('#menu button'))b.disabled=true;
void loadLines().then(p=>{all=p.lines;lines=linesFrom(all);for(const b of document.querySelectorAll<HTMLButtonElement>('#menu button'))b.disabled=false;void sound.prepare(['w-town','p-town']);

if(q.has('test'))Object.assign(window,{taxi:{get state(){const p=taxi.position;return {x:p.x,z:p.z,r,at,busy,waiting:drive.waiting,along:drive.along,move:rides[r]?.moves[at],line:line?.en,log,rides:rides.length,misses};},choose,halt}});
});
