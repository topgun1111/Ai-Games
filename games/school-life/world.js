import {Engine} from '@babylonjs/core/Engines/engine'
import {Scene} from '@babylonjs/core/scene'
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera'
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector'
import {Color3,Color4} from '@babylonjs/core/Maths/math.color'
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight'
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight'
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {CreateSphere} from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import {CreateIcoSphere} from '@babylonjs/core/Meshes/Builders/icoSphereBuilder'
import {CreatePlane} from '@babylonjs/core/Meshes/Builders/planeBuilder'
import {CreateTorus} from '@babylonjs/core/Meshes/Builders/torusBuilder'
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture'
import '@babylonjs/core/Meshes/instancedMesh'
import {profiles,resolution} from '../../engine/quality'

export function world(canvas){
 const engine=new Engine(canvas,true,{stencil:false,alpha:true},false)
 const scene=new Scene(engine)
 scene.clearColor=new Color4(0,0,0,0)
 scene.fogMode=Scene.FOGMODE_LINEAR
 scene.fogStart=12;scene.fogEnd=71;scene.fogColor=new Color3(.75,.91,1)
 scene.skipPointerMovePicking=true
 const camera=new FreeCamera('driver',new V(0,3.55,-7.6),scene)
 camera.minZ=.1;camera.maxZ=110
 const sky=new HemisphericLight('sky',new V(0,1,0),scene)
 sky.intensity=.84;sky.groundColor=new Color3(.57,.55,.71)
 const sun=new DirectionalLight('sun',new V(-.5,-.85,.34),scene)
 sun.intensity=.76;sun.diffuse=new Color3(1,.92,.8)
 const mat=new StandardMaterial('paint',scene)
 mat.specularColor=new Color3(.065,.065,.075)
 const ink='202542',white='fff6dc',red='eb3a38',gold='ffb013',turq='009eaf',wood='91412a',orange='ff6517'
 // Bake each rigid part into a single vertex-coloured draw call.
 let parts=[]
 function add(m,c,x,y,z,w,h,d,rz=0,ry=0,rx=0){
  m.position.set(x,y,z);m.scaling.set(w,h,d);m.rotation.set(rx,ry,rz)
  const col=Color3.FromHexString('#'+c)
  const a=new Float32Array(m.getTotalVertices()*4)
  for(let j=0;j<a.length;j+=4){a[j]=col.r;a[j+1]=col.g;a[j+2]=col.b;a[j+3]=1}
  m.setVerticesData('color',a);m.material=mat;parts.push(m);return m
 }
 const box=(...p)=>add(CreateBox('',{},scene),...p)
 // Çiçek gibi küçük parçalar az üçgenle çizilir; yakından görünen tilki ve kart tam ayrıntılı kalır.
 let fine=false
 const ball=(...p)=>{const d=Math.max(p[4],p[5],p[6]);return add(CreateSphere('',{segments:fine||d>1.6?10:d>.5?5:2},scene),...p)}
 const bush=(...p)=>add(CreateIcoSphere('',{subdivisions:2,flat:true,radius:.5},scene),...p)
 const tube=(...p)=>add(CreateCylinder('',{tessellation:20},scene),...p)
 const cone=(...p)=>add(CreateCylinder('',{tessellation:4,diameterTop:0},scene),...p)
 function bake(name){
  const m=Mesh.MergeMeshes(parts,true,true);parts=[];m.name=name;m.isPickable=false;return m
 }
 const half=Math.PI/2
 box('86d448',0,-.26,25,130,.4,95)
 box('616c8e',0,-.11,25,10,.22,92)
 for(const s of [-1,1]){
  box('454e73',4.82*s,.005,25,.37,.01,92)
  box(white,4.48*s,.012,25,.105,.016,92)
  box('ffd59b',5.93*s,0,25,2,.22,92)
  for(let i=0;i<7;i++)bush(['469ea1','58b895','5cbb80'][i%3],s*(2+i*6),0,46-i*1.9,13,11+i%4*5,15)
  for(let i=0;i<4;i++)for(let j=-2;j<=2;j++)ball('ffffff',s*(5+i*8)+j*1.5,7+i%3*3-.35*Math.abs(j),33-i*4,4,3-Math.abs(j),3)
 }
 bake('hills').freezeWorldMatrix()
 const sections=[]
 for(let k=0;k<3;k++){
  for(const s of [-1,1]){
   const X=n=>n*s
   for(let i=0;i<8;i++){
    box(i%2?white:red,X(5),.07,i*2-7,.34,.32,2)
    box('d4a778',X(6),.115,i*2-7,1.65,.01,.034)
    if(i%2)box('fff1bf',X(1.5),.012,i*2-7,.10,.018,1.7)
    box('f4dfb5',X(7.9),.59,i*2-7,.19,1.38,.22)
    bush(['4aaa46','62bd38','2ea660'][i%3],X(7.35),.36,i*2-7,1.25,1.35,2.8)
    for(let j=0;j<3;j++)ball([white,'ff5881',gold][(j+i)%3],X(6.94),.84+j%2*.12,i*2-7+j*.42,.22,.23,.25)
   }
   for(let y of [.5,1.05])box(white,X(7.9),y,0,.13,.16,16)
   for(const z of [-5,3]){
    const x=X(6.54),h=3.1+((z+5)/8+k)%3*.44
    ball('c49667',x,.122,z,1.64,.01,3.5)
    tube(wood,x,h/2,z,.42,h,.42)
    tube(wood,x-.38,h*.72,z,.22,1.4,.22,.64)
    bush('25894f',x,h,z,3,3.4,3)
    bush(k===1?'ff937e':'67c835',x+.1,h+.75,z,3.35,3.2,3.12)
    bush(k===1?'ffba82':'98dc34',x-.72,h+.25,z-.55,2.3,2.44,2.16)
    bush(k===1?'fa6b58':'44b635',x+.8,h-.12,z-.6,2,2.08,2)
   }
   const wall=['f79445','ffcd69','fb7864'][(k+(s+1)/2)%3]
   const H=6+k%2*2.6
   box(wall,X(14),H/2,0,7,H,13)
   for(let i=0;i<3;i++){
    const y=H+i*.48
    box(i?red:ink,X(14),y,0,8-i*1.4,.53,14-i*1.4)
   }
   for(let j=0;j<2+k%2;j++){
    box(white,X(10.35),2.85+j*2.6,0,.34,.24,13)
    for(let i=-2;i<=2;i++){
     const z=i*2.48,y=1.63+j*2.6
     box(white,X(10.43),y,z,.23,2,1.8)
     box('24517a',X(10.29),y,z,.09,1.72,1.54)
     box('63bfe6',X(10.22),y-.22,z,.07,1.12,1.46)
     box(white,X(10.16),y,z,.09,1.8,.09)
    }
   }
   tube('264865',X(5.58),1.88,-1,.13,3.65,.13)
   tube(ink,X(5.58),.46,-1,.32,.72,.32)
   ball('ffef9f',X(5.58),3.8,-1,.66,.83,.66)
   tube(ink,X(5.58),4.16,-1,.75,.13,.75)
   box(k===1?red:turq,X(5.58),2.57,-1.12,.93,1.4,.1)
   box(white,X(5.58),2.64,-1.19,.48,.48,.04,.785)
  }
  if(k!==1)for(let i=-9;i<=9;i++){
    const x=i*.58,y=10.3+x*x*.036
    box(ink,x,y,6,.61,.038,.05,x*.07)
    cone([red,gold,turq,white][(i+9)%4],x,y-.31,6,.68,.63,.08,Math.PI+x*.07)
  }
  const mesh=bake('school block')
  for(let j=0;j<2;j++)sections.push(j?mesh.clone('block'):mesh)
 }
 fine=true
 // A red electric kart with a fox courier, goggles and a mail satchel.
 ball('373e60',0,.031,0,2.96,.03,2.86)
 ball('222846',0,.051,0,2.36,.025,2.36)
 const shadow=bake('contact')
 for(const s of [-1,1]){
  for(const z of [-.76,.76]){
   tube('191c36',s*.87,.43,z,.83,.46,.83,half)
   tube('414161',s*1.09,.43,z,.62,.08,.62,half)
   tube(gold,s*1.14,.43,z,.38,.1,.38,half)
   for(let j=-1;j<=1;j++)tube('2e314b',s*.87+j*.115,.43,z,.84,.046,.84,half)
  }
  ball(red,s*.79,.81,0,.58,.6,2.48)
  ball(gold,s*.65,.84,1.12,.42,.43,.26)
  ball(white,s*.65,.86,1.21,.31,.32,.15)
  box(ink,s*.61,.69,-1.15,.52,.32,.18)
  box('ff5639',s*.61,.7,-1.26,.38,.17,.1)
  tube(ink,s*.66,1.03,-.99,.08,.56,.08)
 }
 ball(red,0,.68,0,2.03,.95,2.77)
 box(ink,0,.41,0,1.84,.3,2.51)
 for(const s of [-1,1])box('414968',0,.4,s*1.36,1.96,.22,.18)
 box(gold,0,.68,-1.39,.61,.25,.06)
 box(red,0,1.28,-.99,2.14,.14,.41)
 box(white,0,1.36,-.99,.29,.025,.43)
 ball('ffbf17',0,.83,1.1,.87,.35,.72)
 ball(turq,0,1.29,0,1.02,1.15,.9)
 ball(white,0,1.65,0,1.12,.29,.98)
 for(const s of [-1,1]){
  ball(turq,s*.47,1.34,.22,.38,.43,.87)
  ball(ink,s*.48,1.33,.59,.31,.35,.34)
  cone(wood,s*.56,2.88,.04,.85,.96,.71,-s*.21)
  cone(orange,s*.56,2.79,.04,.94,.93,.76,-s*.21)
  cone('ffb698',s*.56,2.79,.24,.58,.69,.43,-s*.21)
 }
 ball(orange,0,2.24,0,1.82,1.55,1.52)
 for(const s of [-1,1]){
  ball(white,s*.31,2.04,.51,.95,.65,.52,s*.24)
  ball(ink,s*.34,2.34,.696,.17,.29,.11)
  ball('ffffff',s*.36,2.39,.75,.06,.075,.04)
  ball('ff806a',s*.55,2.13,.727,.21,.1,.047)
  tube(ink,s*.88,2.28,0,.61,.18,.61,half)
  tube(gold,s*.98,2.28,0,.48,.13,.48,half)
  ball(turq,s*.35,2.77,.5,.68,.44,.28)
  ball('70ecfa',s*.35,2.79,.56,.5,.31,.26)
 }
 ball(ink,0,2.11,.814,.26,.18,.19)
 ball('ffbc16',0,1.49,-.48,.86,.79,.36)
 box(white,0,1.51,-.667,.58,.36,.04)
 for(const s of [-1,1])box(red,s*.133,1.56,-.698,.34,.03,.02,s*.56)
 const car=bake('Pip');fine=false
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
 const pools={star:pool(coin,44)}
 // Elmas
 cone('54e6ff',0,.36,0,.95,.62,.95);cone('16a5ee',0,-.3,0,.95,.72,.95,Math.PI)
 pools.gem=pool(bake('gem'),8)
 // Trafik konisi
 box('30365c',0,.07,0,1.35,.14,1.35)
 for(const [c,y,w] of [['ff6a13',.32,.98],[white,.6,.78],['ff6a13',.86,.6],[white,1.1,.42],['ff6a13',1.3,.28]])tube(c,0,y,0,w,.29,w)
 pools.cone=pool(bake('cone'),16)
 // Su birikintisi
 ball('2b9be0',0,.03,0,2.3,.05,1.9);ball('7fd8ff',-.2,.05,.1,1.6,.05,1.2);ball('dff7ff',-.4,.07,.3,.5,.04,.25)
 pools.puddle=pool(bake('puddle'),5)
 // Üzerinden atlanamayan okul bariyeri
 for(const q of [-1,1]){box('30365c',q*.95,.12,0,.3,.24,.95);box('54608f',q*.95,1.05,0,.17,2.05,.17);ball(gold,q*.95,2.15,0,.34,.34,.34)}
 for(const y of [.72,1.5])for(let i=0;i<6;i++)box(i%2?white:red,(i-2.5)*.4,y,-.04,.4,.52,.16)
 pools.wall=pool(bake('wall'),10)
 // Futbol topu
 ball('ffffff',0,0,0,1.5,1.5,1.5)
 for(const [x,y,z] of [[0,1,0],[0,-1,0],[.9,.42,0],[-.9,.42,0],[0,.42,.9],[0,.42,-.9],[.64,-.42,.64],[-.64,-.42,.64],[.64,-.42,-.64],[-.64,-.42,-.64]]){
  const l=Math.hypot(x,y,z);ball(ink,x/l*.63,y/l*.63,z/l*.63,.44,.44,.44)
 }
 pools.ball=pool(bake('ball'),3)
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
 // Cevap kapıları: direkler sabit, kâğıt pano kırılır.
 const laneInk=['2f8cff','ffb81c','ff5b93']
 const gates=laneInk.map((c,i)=>{
  for(const q of [-1,1]){tube(white,q*1.36,1.55,0,.2,3.1,.2);ball(c,q*1.36,3.2,0,.42,.42,.42);tube(ink,q*1.36,.12,0,.5,.24,.5)}
  box(ink,0,3.05,0,2.7,.22,.2)
  const frame=bake('gate');frame.position.x=(i-1)*3
  box(c,0,1.62,0,2.52,2.62,.08);box(white,0,1.62,-.05,2.2,2.3,.05);box(c,0,1.62,-.09,2.06,2.16,.05)
  // Kapıdaki noktalar alttaki düğmenin numarasıyla aynıdır.
  for(let d=0;d<=i;d++)ball(white,(d-i/2)*.6,1.65,-.14,.46,.46,.12)
  const paper=bake('paper');paper.position.x=(i-1)*3
  for(const r of [.72,-.72])box('e62b3b',0,1.62,-.18,2.5,.36,.1,r)
  const cross=bake('cross');cross.position.x=(i-1)*3
  for(const m of [frame,paper,cross])m.setEnabled(false)
  return {frame,paper,cross}
 })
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
 // Yarı saydam efektler
 const glass=(hex,alpha)=>{const g=new StandardMaterial('',scene);g.disableLighting=true;g.emissiveColor=Color3.FromHexString('#'+hex);g.alpha=alpha;g.fogEnabled=false;return g}
 const effect=(m,g)=>{m.material=g;m.isPickable=false;m.setEnabled(false);return m}
 const bubble=effect(CreateSphere('',{segments:10,diameter:4.3},scene),glass('63e6ff',.27))
 const halo=effect(CreateTorus('',{diameter:3.7,thickness:.13,tessellation:28},scene),glass('ff4d9a',.8))
 const flames=[-1,1].map(q=>[effect(CreateCylinder('',{diameterTop:0,diameterBottom:.55,height:1,tessellation:8},scene),glass('ff7a12',.85)),effect(CreateCylinder('',{diameterTop:0,diameterBottom:.3,height:1,tessellation:8},scene),glass('fff29a',.95)),q])
 const wind=effect(CreateBox('',{width:.045,height:.045,depth:5},scene),glass('ffffff',.5))
 const lines=pool(wind,12),lineAt=lines.list.map((_,i)=>({x:(i%2?1:-1)*(3.5+Math.random()*4),y:.6+Math.random()*5,z:i*6}))
 mat.freeze()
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
 return {resize,
 burst,
 bump(){shake=1},
 land(){squash=1},
 draw({x,y=0,turn,distance,t,items,angle,step,gates:g,speed=0,fx={},calm}){
  // Sürüşte kamera yükselir; kapılarda orta şerit de görünsün diye yarım yükselir.
  const want=g?.6:items.length?1:0,ease=1-Math.exp(-step*6)
  drive+=(want-drive)*ease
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
  let tile=0
  for(const a of items){
   if(a.hit||a.z>72||a.z<-9)continue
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
  bubble.setEnabled(!!fx.shield);bubble.position.set(x,y+1.35,0);bubble.scaling.setAll(1+.03*Math.sin(t*6))
  halo.setEnabled(!!fx.magnet);halo.position.set(x,y+.45+.35*Math.sin(t*5),0)
  const fire=fx.turbo||fx.boost
  for(const [a,b,q] of flames)for(const [m,k] of [[a,1],[b,.62]]){
   m.setEnabled(!!fire)
   const len=k*(1.25+.4*Math.sin(t*43+q*2))*(fx.turbo?1.3:.85)
   m.scaling.set(1,len,1);m.rotation.x=-half;m.position.set(x+q*.56,y+.72,-1.2-len/2)
  }
  if(!calm&&(fire||speed>30))for(const l of lineAt){
   l.z-=speed*1.7*step;if(l.z<-9)l.z+=72
   lines.next().position.set(l.x,l.y,l.z)
  }
  for(const p of [...Object.values(pools),...bits,lines])p.flush()
  scene.render()
 }}
}
