import {Engine} from '@babylonjs/core/Engines/engine'
import {Scene} from '@babylonjs/core/scene'
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector'
import {Color3,Color4} from '@babylonjs/core/Maths/math.color'
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight'
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {CreateSphere} from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import {CreatePlane} from '@babylonjs/core/Meshes/Builders/planeBuilder'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture'
import '@babylonjs/core/Meshes/instancedMesh'
import {profiles,resolution} from '../../engine/quality'
import {makeKit,ink,white,gold,turq,half} from './kit'
import {buildDriver,buildShadow,guests as guestModels,looks,rival as rivalLook,teams} from './driver'
import {themes} from './themes'

export function world(canvas){
 const engine=new Engine(canvas,true,{stencil:false,alpha:true},false)
 const scene=new Scene(engine)
 scene.clearColor=new Color4(0,0,0,0)
 scene.fogMode=Scene.FOGMODE_LINEAR
 scene.skipPointerMovePicking=true
 const camera=new FreeCamera('driver',new V(0,3.55,-7.6),scene)
 camera.minZ=.1;camera.maxZ=110
 const sky=new HemisphericLight('sky',new V(0,1,0),scene)
 const sun=new DirectionalLight('sun',new V(-.5,-.85,.34),scene)
 const mat=new StandardMaterial('paint',scene)
 mat.specularColor=new Color3(.065,.065,.075)
 const shine=new StandardMaterial('shine',scene);shine.disableLighting=true;shine.emissiveColor=Color3.White()
 const kit=makeKit(scene,mat,shine),{box,ball,tube,cone,bake}=kit
 // ---- Kartlar ----
 let car=buildDriver(kit,looks('red')),shadow=buildShadow(kit),shadow2=shadow.clone(),other=null,otherKind='',look='red none'
 function setLook(kart,hat){
  if(look===kart+' '+hat)return
  look=kart+' '+hat;car.dispose();car=buildDriver(kit,looks(kart),hat)
 }
 // İkinci kart: son yarışın rakibi ya da mavi takım
 function second(kind){
  if(kind===otherKind)return
  other?.dispose();other=null;otherKind=kind
  if(kind)other=kind==='rival'?buildDriver(kit,rivalLook,'none'):buildDriver(kit,teams[1],'cap')
 }
 const riders=guestModels.map(g=>g(kit)),seats=[0,1,2].map(i=>riders.map(m=>{const c=m.clone('seat'+i);c.setEnabled(false);return c}))
 for(const m of riders)m.setEnabled(false)
 // Golden collectibles with a raised star.
 tube('ff9708',0,0,0,.88,.19,.88,0,0,half)
 tube('ffdd22',0,0,0,.77,.22,.77,0,0,half)
 for(let i=0;i<5;i++){
  const a=2*Math.PI*i/5
  for(const side of [-1,1])cone('fffaba',-.16*Math.sin(a),.16*Math.cos(a),side*.121,.33,.34,.035,a)
 }
 const coin=bake('star')
 // ---- Oyun nesneleri: her tür tek çizim çağrısıyla çoğaltılır (instancing) ----
 function pool(mesh,n){
  mesh.isVisible=false
  const list=Array.from({length:n},()=>{const m=mesh.createInstance('');m.setEnabled(false);m.isPickable=false;return m})
  let used=0,shown=0
  return {list,next(){return used<n?(list[used].setEnabled(true),list[used++]):null},flush(){for(let i=used;i<shown;i++)list[i].setEnabled(false);shown=used;used=0}}
 }
 const pools={star:pool(coin,48)}
 // Elmas
 cone('54e6ff',0,.36,0,.95,.62,.95);cone('16a5ee',0,-.3,0,.95,.72,.95,Math.PI)
 pools.gem=pool(bake('gem'),8)
 // Su birikintisi
 ball('2b9be0',0,.03,0,2.3,.05,1.9);ball('7fd8ff',-.2,.05,.1,1.6,.05,1.2);ball('dff7ff',-.4,.07,.3,.5,.04,.25)
 pools.puddle=pool(bake('puddle'),5)
 // Gökyüzü yolundaki boşluk: altında bulutlar görünür
 box('6a5fcf',0,.012,0,3,.02,2.7);box('7cc8ff',0,.03,0,3,.02,2.3)
 for(const [x,z,w] of [[-1,.3,1.1],[.1,-.35,1.3],[1.05,.25,1]])ball('ffffff',x,.045,z,w,.04,.7)
 pools.gap=pool(bake('gap'),9)
 // Rampa
 box('30365c',0,.33,.05,2.5,.16,2.9,0,0,-.24)
 for(let i=0;i<4;i++)box(i%2?white:turq,0,.43+(i-1.5)*.165,.03+(i-1.5)*.68,2.26,.09,.68,0,0,-.24)
 for(const q of [-1,1])box(gold,q*1.2,.5,.05,.13,.2,2.9,0,0,-.24)
 pools.ramp=pool(bake('ramp'),3)
 // Hızlanma şeridi
 box('263a7a',0,.03,0,2.3,.05,3.6)
 for(let i=0;i<3;i++)for(const q of [-1,1])box('37f0ff',q*.42,.075,i*1.05-1.15,1.02,.04,.3,0,q*.62)
 pools.pad=pool(bake('pad'),3)
 // Sürpriz kutusu: beslenme çantası
 box('8a4df0',0,0,0,1.35,1.2,1.1);box('ffd42e',0,0,0,1.42,.24,1.16);box('ffd42e',0,0,0,.27,1.26,1.16)
 for(const q of [-1,1])ball('ff5ea2',q*.3,.74,0,.62,.36,.36,q*.5)
 pools.box=pool(bake('box'),3)
 // Harf ve kelime kutuları
 const tiles=Array.from({length:9},()=>{
  const m=CreatePlane('',{width:2.55,height:1.75},scene),tex=new DynamicTexture('',{width:256,height:176},scene,false)
  const tm=new StandardMaterial('',scene);tm.disableLighting=true;tm.emissiveTexture=tex;tm.fogEnabled=false
  m.material=tm;m.isPickable=false;m.setEnabled(false)
  return {m,tex,key:''}
 })
 function write(t,item){
  const key=item.text+item.lane
  if(t.key===key)return
  t.key=key
  const c=t.tex.getContext()
  c.fillStyle='#'+laneInk[item.lane];c.fillRect(0,0,256,176)
  c.fillStyle='#fffdf4';c.fillRect(13,13,230,150)
  let size=item.text.length<3?138:76
  c.fillStyle='#102e5d';c.textAlign='center';c.textBaseline='middle'
  do c.font='900 '+size+'px Trebuchet MS,Arial,sans-serif';while(c.measureText(item.text).width>214&&(size-=6)>20)
  c.fillText(item.text,128,size>100?86:92);t.tex.update(true)
 }
 // Koridorun üstünden geçen yer tabelası
 const board=CreatePlane('',{width:7.4,height:1.7},scene),boardTex=new DynamicTexture('',{width:640,height:147},scene,false)
 {const m=new StandardMaterial('',scene);m.disableLighting=true;m.emissiveTexture=boardTex;m.fogEnabled=false;board.material=m;board.isPickable=false;board.setEnabled(false)}
 let boardText=''
 function writeBoard(s){
  if(s===boardText)return
  boardText=s
  const c=boardTex.getContext()
  c.fillStyle='#123265';c.fillRect(0,0,640,147);c.fillStyle='#ffdc39';c.fillRect(8,8,624,131);c.fillStyle='#123265';c.fillRect(16,16,608,115)
  let size=92;c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
  do c.font='900 '+size+'px Trebuchet MS,Arial,sans-serif';while(c.measureText(s).width>570&&(size-=6)>20)
  c.fillText(s,320,78);boardTex.update(true)
 }
 // Konfeti ve kıvılcımlar
 const bits=['ffdc39','ff5b93','37d5ff','ffffff','ff7a1a'].map(c=>{box(c,0,0,0,.2,.2,.045);return pool(bake('bit'),20)})
 const flying=[]
 function burst(x,y,z,n,colour=-1,power=1){
  if(level==='low')n=Math.ceil(n/3)
  for(let i=0;i<n&&flying.length<90;i++){
   const a=Math.random()*6.28,r=2+Math.random()*5*power
   flying.push({x,y:y+Math.random()*.7,z,vx:Math.cos(a)*r,vy:2.5+Math.random()*6*power,vz:Math.sin(a)*r*.6,life:.5+Math.random()*.5,c:colour<0?Math.floor(Math.random()*5):colour,s:Math.random()*6})
  }
 }
 // Havai fişek
 const sparks=['ffd84a','ff5b93','5fe0ff','9dff7a'].map(c=>{const m=CreateSphere('',{segments:2,diameter:.42},scene),g=new StandardMaterial('',scene);g.disableLighting=true;g.emissiveColor=Color3.FromHexString('#'+c);g.fogEnabled=false;m.material=g;return pool(m,48)})
 const glow=[]
 function firework(n=1){
  for(let q=0;q<n;q++){
   const x=(Math.random()<.5?-1:1)*(3+Math.random()*11),y=10+Math.random()*6,z=30+Math.random()*16,c=Math.floor(Math.random()*4),many=level==='low'?12:26
   for(let i=0;i<many&&glow.length<170;i++){
    const u=Math.random()*2-1,a=Math.random()*6.28,r=Math.sqrt(1-u*u),p=6+Math.random()*2.5
    glow.push({x,y,z,vx:Math.cos(a)*r*p,vy:u*p+1.5,vz:Math.sin(a)*r*p,life:1+Math.random()*.6,c:i%5?c:(c+1)%4,wait:q*.22})
   }
  }
 }
 // Yarı saydam efektler
 const glass=(hex,alpha)=>{const g=new StandardMaterial('',scene);g.disableLighting=true;g.emissiveColor=Color3.FromHexString('#'+hex);g.alpha=alpha;g.fogEnabled=false;return g}
 const effect=(m,g)=>{m.material=g;m.isPickable=false;m.setEnabled(false);return m}
 const bubble=effect(CreateSphere('',{segments:10,diameter:4.3},scene),glass('63e6ff',.27))
 const halo=effect(CreateTorus('',{diameter:3.7,thickness:.13,tessellation:28},scene),glass('ff4d9a',.8))
 const flames=[-1,1].map(q=>[effect(CreateCylinder('',{diameterTop:0,diameterBottom:.55,height:1,tessellation:8},scene),glass('ff7a12',.85)),effect(CreateCylinder('',{diameterTop:0,diameterBottom:.3,height:1,tessellation:8},scene),glass('fff29a',.95)),q])
 const wind=effect(CreateBox('',{width:.045,height:.045,depth:5},scene),glass('ffffff',.5))
 const lines=pool(wind,12),lineAt=lines.list.map((_,i)=>({x:(i%2?1:-1)*(3.5+Math.random()*4),y:.6+Math.random()*5,z:i*6}))
 // ---- Bölüm sahnesi: yalnız oynanan bölüm bellekte tutulur ----
 let themed=[],sections=[],gates=[],themeId=''
 const laneInk=['2f8cff','ffb81c','ff5b93']
 function buildGate(c,i,door){
  if(door)for(const q of [-1,1]){box('8a4a2b',q*1.38,1.62,0,.26,3.3,.3);box('ffe0a0',q*1.38,.16,0,.32,.32,.36)}
  else for(const q of [-1,1]){tube(white,q*1.36,1.55,0,.2,3.1,.2);ball(c,q*1.36,3.2,0,.42,.42,.42);tube(ink,q*1.36,.12,0,.5,.24,.5)}
  box(door?'8a4a2b':ink,0,door?3.25:3.05,0,door?3:2.7,.22,door?.3:.2)
  const frame=bake('gate')
  if(door){box(c,0,1.62,0,2.52,3.1,.12);box('d9f6ff',0,2.35,-.08,1.9,1.1,.05);box(c,0,2.35,-.12,.1,1.1,.03);for(const q of [-.62,.62])box(white,q,.85,-.08,1,1.05,.04);ball(gold,.98,1.55,-.14,.24,.24,.2)}
  else{box(c,0,1.62,0,2.52,2.62,.08);box(white,0,1.62,-.05,2.2,2.3,.05);box(c,0,1.62,-.09,2.06,2.16,.05)}
  // Kapıdaki noktalar alttaki düğmenin numarasıyla aynıdır.
  for(let d=0;d<=i;d++)ball(door?ink:white,(d-i/2)*.6,door?2.35:1.65,-.16,.46,.46,.12)
  const paper=bake('paper')
  for(const r of [.72,-.72])box('e62b3b',0,1.62,-.18,2.5,.36,.1,r)
  const cross=bake('cross')
  for(const m of [frame,paper,cross]){m.position.x=(i-1)*3;m.setEnabled(false)}
  return {frame,paper,cross}
 }
 const colour=a=>new Color3(...a)
 function setTheme(id){
  if(id===themeId)return
  themeId=id;const T=themes[id]
  for(const m of themed)m.dispose()
  themed=[]
  const keep=m=>{themed.push(m);return m}
  T.hills(kit);keep(bake('hills')).freezeWorldMatrix()
  sections=[]
  const first=[0,1,2].map(k=>{T.section(kit,k);return keep(bake('block'))})
  for(let i=0;i<6;i++)sections.push(i<3?first[i]:keep(first[i-3].clone('block')))
  for(const [k,n] of [['cone',18],['wall',12],['ball',4]]){T[k](kit);const m=bake(k);pools[k]=pool(m,n);keep(m)}
  gates=laneInk.map((c,i)=>buildGate(c,i,T.door))
  for(const g of gates)themed.push(g.frame,g.paper,g.cross)
  scene.fogStart=T.near;scene.fogEnd=T.far;scene.fogColor=colour(T.fog)
  sky.intensity=T.sky;sky.groundColor=colour(T.ground);sun.diffuse=colour(T.sun);sun.intensity=T.power
 }
 let narrow=false,baseFov,drive=0,level='high',kick=0,shake=0,squash=0
 function resize(l){
  level=l
  const w=innerWidth,h=innerHeight
  const {width,height}=resolution(w,h,devicePixelRatio,profiles[level])
  engine.setSize(width,height)
  narrow=w/h<1
  camera.position.set(0,narrow?4.6:3.55,narrow?-10:-7.6)
  baseFov=Math.max(.97,Math.min(1.44,1.24/(w/h)**.58))
  camera.rotation.x=narrow?.265:.235
 }
 setTheme('street')
 return {resize,setTheme,setLook,burst,firework,
 bump(){shake=1},
 land(){squash=1},
 draw({x,y=0,turn,distance,t,items,angle,step,gates:g,speed=0,fx={},calm,boss,duel,guest,aboard=[],sign,day}){
  // Sürüşte kamera yükselir; kapılarda orta şerit de görünsün diye yarım yükselir.
  const want=g?.6:items.length?1:0,ease=1-Math.exp(-step*6)
  drive+=((duel?1.15:want)-drive)*ease
  kick+=((calm?0:fx.turbo?.2:fx.boost?.15:Math.max(0,speed-14)*.005)-kick)*ease
  shake=calm?0:Math.max(0,shake-step*3);squash=Math.max(0,squash-step*5)
  camera.position.y=(narrow?4.6:3.55)+drive*(narrow?3:2.65)+y*.28+Math.sin(t*61)*shake*.13
  camera.position.z=(narrow?-10:-7.6)-drive*1.35
  camera.rotation.x=(narrow?.265:.217)+drive*(narrow?.165:.205)
  camera.rotation.z=calm?0:-turn*.022+Math.sin(t*47)*shake*.018
  camera.fov=baseFov+kick
  const size=angle===0?.87:1
  car.scaling.set(size*(1+squash*.1),size*(1-squash*.17),size*(1+squash*.05))
  shadow.scaling.setAll(size*(1-Math.min(.45,y*.13)))
  for(let i=0;i<sections.length;i++)sections[i].position.z=((16*i+96-distance%96)%96)-16
  car.position.set(x,y+.017*Math.sin(t*7),0);shadow.position.x=x
  car.rotation.y=angle+turn*.2+(fx.stun&&!calm?Math.sin(fx.stun*14)*.5:0)
  car.rotation.z=-turn*.1;car.rotation.x=calm?0:-Math.max(-.3,Math.min(.3,(fx.lift||0)*.3))
  camera.position.x=x*(narrow?.8:.57)
  second(duel?'team':boss?'rival':'')
  if(other){
   const o=duel||boss
   other.position.set(o.x,o.y||0,o.z);other.scaling.setAll(.87);other.rotation.set(0,(o.turn||0)*.2+(o.spin||0),-(o.turn||0)*.1)
   shadow2.position.set(o.x,0,o.z);shadow2.scaling.setAll(.87)
   other.setEnabled(o.z>-12)
  }
  shadow2.setEnabled(!!other&&other.isEnabled())
  if(duel){car.position.z=shadow.position.z=duel.z0;camera.position.x=0}else car.position.z=shadow.position.z=0
  if(day!==undefined&&themeId==='sky'){ // Gün ilerledikçe akşam olur
   const f=day;scene.fogColor.set(.72-.5*f,.86-.62*f,1-.52*f);sky.intensity=.92-.2*f;sun.diffuse.set(1-.25*f,.95-.3*f,.85+.1*f);sun.intensity=.7-.25*f
  }
  riders.forEach((m,i)=>{
   const on=guest&&guest.kind===i;m.setEnabled(!!on)
   if(on){m.position.set(guest.x,guest.y+Math.abs(Math.sin(t*5))*.18,guest.z);m.scaling.setAll(guest.size);m.rotation.y=guest.spin||0}
  })
  seats.forEach((row,i)=>row.forEach((m,k)=>{
   const on=aboard[i]===k;m.setEnabled(on)
   if(on){m.position.set(x+(i-1)*.62,y+1.22+.05*Math.sin(t*9+i),-1.02);m.scaling.setAll(.4);m.rotation.set(0,car.rotation.y,car.rotation.z)}
  }))
  board.setEnabled(!!sign&&sign.z>-6&&sign.z<60)
  if(sign){writeBoard(sign.text);board.position.set(0,4.55,sign.z)}
  let tile=0
  for(const a of items){
   if(a.hit||a.z>72||a.z<-9||boss?.drop&&a.z>boss.z&&a.kind!=='star'&&a.kind!=='gem')continue
   if(a.kind==='tile'){
    const o=tiles[tile++];if(!o)continue
    write(o,a);o.m.setEnabled(true);o.m.position.set(a.x,1.35+.08*Math.sin(t*4+a.lane),a.z);continue
   }
   const m=pools[a.kind].next();if(!m)continue
   const spin=t*2.6+a.z*.16
   if(a.kind==='star'){m.position.set(a.x,1+a.y,a.z);m.rotation.y=spin}
   else if(a.kind==='gem'){m.position.set(a.x,1.2+a.y+.14*Math.sin(t*4),a.z);m.rotation.y=spin}
   else if(a.kind==='box'){m.position.set(a.x,1.15+.17*Math.sin(t*4),a.z);m.rotation.y=t*1.7}
   else if(a.kind==='ball'){m.position.set(a.x,.75,a.z);m.rotation.set(-a.z*.8,0,-a.x*1.3)}
   else m.position.set(a.x,0,a.z)
  }
  for(;tile<9;tile++)tiles[tile].m.setEnabled(false)
  gates.forEach((o,i)=>{
   const on=!!g
   o.frame.setEnabled(on);o.paper.setEnabled(on&&!g.open[i]);o.cross.setEnabled(on&&!!g.shut[i])
   if(on)for(const m of [o.frame,o.paper,o.cross])m.position.z=g.z
  })
  for(let i=flying.length-1;i>=0;i--){
   const b=flying[i]
   b.life-=step;b.vy-=15*step;b.x+=b.vx*step;b.y=Math.max(.05,b.y+b.vy*step);b.z+=(b.vz-speed*.35)*step
   if(b.life<=0){flying[i]=flying[flying.length-1];flying.pop();continue}
   const m=bits[b.c].next()
   if(m){m.position.set(b.x,b.y,b.z);m.rotation.set(b.s+b.life*9,b.s*2,b.life*7);m.scaling.setAll(Math.min(1.25,b.life*3))}
  }
  for(let i=glow.length-1;i>=0;i--){
   const b=glow[i]
   if(b.wait>0){b.wait-=step;continue}
   b.life-=step;const drag=Math.exp(-step*1.7);b.vx*=drag;b.vy=b.vy*drag-4*step;b.vz*=drag
   b.x+=b.vx*step;b.y+=b.vy*step;b.z+=b.vz*step
   if(b.life<=0){glow[i]=glow[glow.length-1];glow.pop();continue}
   const m=sparks[b.c].next();if(m){m.position.set(b.x,b.y,b.z);m.scaling.setAll(Math.min(1.3,b.life*1.6))}
  }
  bubble.setEnabled(!!fx.shield);bubble.position.set(x,y+1.35,0);bubble.scaling.setAll(1+.03*Math.sin(t*6))
  halo.setEnabled(!!fx.magnet);halo.position.set(x,y+.45+.35*Math.sin(t*5),0)
  const fire=fx.turbo||fx.boost
  for(const [a,b,q] of flames)for(const [m,k] of [[a,1],[b,.62]]){
   m.setEnabled(!!fire)
   const len=k*(1.25+.4*Math.sin(t*43+q*2))*(fx.turbo?1.3:.85)
   m.scaling.set(1,len,1);m.rotation.x=-half;m.position.set(x+q*.56,y+.72,car.position.z-1.2-len/2)
  }
  if(!calm&&(fire||speed>30))for(const l of lineAt){
   l.z-=speed*1.7*step;if(l.z<-9)l.z+=72
   lines.next().position.set(l.x,l.y,l.z)
  }
  for(const p of [...Object.values(pools),...bits,...sparks,lines])p.flush()
  scene.render()
 }}
}
