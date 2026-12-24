import {Engine} from '@babylonjs/core/Engines/engine';
import {Scene} from '@babylonjs/core/scene';
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera';
import {Vector3 as V,Matrix,Quaternion} from '@babylonjs/core/Maths/math.vector';
import {Plane} from '@babylonjs/core/Maths/math.plane';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight';
import {PointLight} from '@babylonjs/core/Lights/pointLight';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial';
import {ShaderMaterial} from '@babylonjs/core/Materials/shaderMaterial';
import {Effect} from '@babylonjs/core/Materials/effect';
import type {Texture} from '@babylonjs/core/Materials/Textures/texture';
import type {CubeTexture} from '@babylonjs/core/Materials/Textures/cubeTexture';
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture';
import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture';
import {resolution} from '../../engine/quality';
import type {Loader,Models} from './assets';
import type {Spot,Stop} from './rules';

/**
 * Sahne: arkada Blender'da çekilmiş büyük resim (levha), önünde aynı çekimin siperi; arada gerçek zamanlı 3B hedefler,
 * en önde tabanca. Kamera yalnız döner (yer değiştirmez), bu yüzden levha her açıda doğru görünür.
 * Çizim sırası: 0 levha ve uzaktakiler, 1 hedefler, 2 siper, 3 kıymıklar, toz ve tabanca.
 */
export type Quality='low'|'high';
/** Levhanın yarım açılarının tanjantı; scripts/art/cowboy/west.py CAM ile aynı olmalı. */
const PLATE={tx:.81,ty:.70,y:1.7,pitch:2*Math.PI/180};
/** floor: hedefin alt kenarı en az bu yükseklikte durur (siperdeki fenerlerin üstü); y: asılı hedefin istenen yeri. */
const R=.78,POP={floor:1.42,z:8.75},HANG={tall:3.4,wide:2.95,z:8.86,beam:4.5};
/** Ekrandaki dikdörtgen (CSS pikseli): tabela, şerif, düğme. */
export interface Box {left:number;right:number;bottom:number}
interface Look {sun:Color3;power:number;/** yükseklik, yön (derece; 0 ileri, 90 sağ) */at:[number,number];env:number;exposure:number;dust:Color3;mote:number;warm:number;flash:number}
const LOOK:Record<Stop,Look>={
  town:{sun:new Color3(1,.78,.52),power:4.6,at:[27,222],env:.85,exposure:1.02,dust:new Color3(.86,.66,.46),mote:.55,warm:0,flash:1},
  canyon:{sun:new Color3(1,.93,.8),power:4.4,at:[44,236],env:.9,exposure:1.0,dust:new Color3(.84,.52,.34),mote:.35,warm:0,flash:.8},
  ranch:{sun:new Color3(.62,.72,1),power:1.1,at:[36,214],env:1.5,exposure:1.15,dust:new Color3(.42,.36,.36),mote:.8,warm:17,flash:1.8},
};
Effect.ShadersStore.plateVertexShader='precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 worldViewProjection;varying vec2 v;void main(){v=uv;gl_Position=worldViewProjection*vec4(position,1.);}';
// Lambalar hafifçe titrer, uzak hava sıcakta dalgalanır.
Effect.ShadersStore.plateFragmentShader='precision highp float;varying vec2 v;uniform sampler2D pic;uniform float time,warm,haze,light;void main(){vec2 q=v;float far=haze*smoothstep(.055,.0,abs(v.y-.515));q.x+=sin(v.y*420.+time*3.1)*.00045*far;q.y+=sin(v.x*260.+time*2.3)*.0003*far;vec4 c=texture2D(pic,q);float hot=smoothstep(.62,1.,c.r)*smoothstep(.0,.35,c.r-c.b);float f=.5*sin(time*7.+floor(v.x*9.)*2.)+.5*sin(time*12.7+floor(v.x*9.)*5.);c.rgb*=1.+warm*hot*.07*f;c.rgb+=light*vec3(1.,.72,.38)*c.rgb*c.a;gl_FragColor=c;}';
Effect.ShadersStore.spriteVertexShader='precision highp float;attribute vec3 position;attribute vec4 a;attribute vec4 b;attribute vec4 color;uniform mat4 view,projection;varying vec2 v;varying vec4 c;varying float t;void main(){vec4 p=view*vec4(a.xyz,1.);float s=sin(b.x),k=cos(b.x);p.xy+=mat2(k,s,-s,k)*(position.xy*a.w);v=position.xy+.5;c=color;t=b.y;gl_Position=projection*p;}';
Effect.ShadersStore.spriteFragmentShader='precision highp float;varying vec2 v;varying vec4 c;varying float t;uniform sampler2D puff,star,glow,flash;void main(){vec4 x=t<.5?texture2D(puff,v):t<1.5?texture2D(star,v):t<2.5?texture2D(glow,v):texture2D(flash,v);x*=c;gl_FragColor=vec4(x.rgb*x.a,x.a*(t<1.5?1.:0.));}';

export interface Target {
  index:number;spot:Spot;root:TransformNode;spin:TransformNode;disc:Mesh;tex:DynamicTexture;state:'up'|'hit'|'gone';
  x:number;/** Yerindeki yüksekliği ve boyu */y:number;k:number;/** 0 gizli, 1 yerinde */show:number;vel:number;wait:number;turn:number;turnV:number;fall:number;fallV:number;drop:boolean;labels:string;glow:number;
}
interface Chip {m:Mesh;v:V;w:V;life:number;k:number}
interface Dot {x:number;y:number;z:number;vx:number;vy:number;vz:number;g:number;size:number;grow:number;rot:number;vr:number;life:number;age:number;kind:0|1|2|3;c:[number,number,number];a:number;layer:1|3}
const MAX=260;
/** Kameranın imlece doğru dönebildiği en büyük açı (radyan). Hedefler tabelanın altına kaymasın diye küçüktür. */
const LOOK_X=.022,LOOK_Y=.012;

export class Stage {
  readonly engine:Engine;readonly scene:Scene;readonly camera:FreeCamera;readonly targets:Target[]=[];
  quality:Quality='high';stop:Stop='town';calm=false;/** Hedeflerin gezinmesi 0..1 */ motion=0;tall=false;
  private sun:DirectionalLight;private lamp:PointLight;private blast:PointLight;private plate!:Mesh;private cover!:Mesh;private plateMat!:ShaderMaterial;private coverMat!:ShaderMaterial;
  private gun!:TransformNode;private kick!:TransformNode;private drum!:TransformNode;private hammer!:TransformNode;private recoil=0;private recoilV=0;private drumAt=0;private drumTo=0;private cocked=0;private gunUp=0;private flashMesh!:Mesh;private flashT=0;private muzzle=new V();
  private aimX=0;private aimY=0;private lookX=0;private lookY=0;private pull=0;
  private chips:Chip[]=[];private pool:Mesh[]=[];private dots:Dot[]=[];private weeds:{m:Mesh;x:number;z:number;v:number;t:number}[]=[];private weedWait=4;
  private sprites:{mesh:Mesh;a:Float32Array;b:Float32Array;c:Float32Array}[]=[];
  private plates=new Map<string,{plate:Texture;cover:Texture;env:CubeTexture;box:[number,number]}>();private mats=new Map<string,PBRMaterial>();private face!:HTMLImageElement;private chipsPic!:HTMLImageElement;private hole!:HTMLImageElement;private faceN!:Texture;private wood!:Texture;private rope!:Texture;
  private smoke=0;private motes=0;private time=0;private covers!:Record<Stop,[number,number]>;
  constructor(readonly canvas:HTMLCanvasElement){
    this.engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:false,antialias:true,powerPreference:'high-performance',audioEngine:false},false);
    const s=this.scene=new Scene(this.engine);s.skipPointerMovePicking=s.skipPointerDownPicking=s.skipPointerUpPicking=true;s.clearColor=new Color4(.1,.07,.05,1);s.ambientColor=Color3.Black();s.detachControl();
    this.camera=new FreeCamera('kamera',new V(0,PLATE.y,0),s);this.camera.minZ=.08;this.camera.maxZ=80;this.camera.inputs.clear();
    this.sun=new DirectionalLight('gunes',new V(0,-1,1),s);this.lamp=new PointLight('fener',new V(0,2.3,5.6),s);this.lamp.diffuse=new Color3(1,.8,.56);this.lamp.radius=.3;this.blast=new PointLight('ates',new V(0,1.6,2),s);this.blast.diffuse=new Color3(1,.7,.35);this.blast.intensity=0;
    const ip=s.imageProcessingConfiguration;ip.toneMappingEnabled=true;ip.toneMappingType=2;ip.contrast=1.12;
    addEventListener('resize',()=>this.resize());
  }
  private quad(name:string,w:number,h:number,y0=0,y1=1){
    // y0..y1: resmin alttan yukarı hangi dilimi
    const d=new VertexData(),a=(y0*2-1)*h,b=(y1*2-1)*h;d.positions=[-w,a,0,w,a,0,w,b,0,-w,b,0];d.uvs=[0,0,1,0,1,1,0,1];d.normals=[0,0,-1,0,0,-1,0,0,-1,0,0,-1];d.indices=[0,2,1,0,3,2];
    const m=new Mesh(name,this.scene);d.applyToMesh(m,true);m.isPickable=false;m.alwaysSelectAsActiveMesh=true;return m;
  }
  /** Tabanca, hedef malzemesi ve ilk mekân. */
  async load(loader:Loader,stop:Stop,covers:Record<Stop,[number,number]>){
    this.covers=covers;const s=this.scene;
    const [models,wood,rope,leather,faceN,puff,star,glow,flash,face,chipsPic,hole]=await Promise.all([loader.models(),loader.texture('wood',{aniso:4}),loader.texture('rope'),loader.texture('leather_n'),loader.texture('face_n',{clamp:true,aniso:4}),loader.texture('puff',{clamp:true}),loader.texture('star',{clamp:true}),loader.texture('glow',{clamp:true}),loader.texture('flash',{clamp:true}),loader.image('face'),loader.image('chips'),loader.image('hole'),this.loadStop(stop,loader)]);
    this.face=face;this.chipsPic=chipsPic;this.hole=hole;this.faceN=faceN;this.wood=wood;this.rope=rope;
    this.scene.setRenderingAutoClearDepthStencil(1,false);this.scene.setRenderingAutoClearDepthStencil(2,false);this.scene.setRenderingAutoClearDepthStencil(3,true,true,false);
    const D=40,frame=new TransformNode('cerceve',s);frame.position.set(0,PLATE.y,0);frame.rotation.x=-PLATE.pitch;
    const shader=(name:string,blend:boolean)=>{const m=new ShaderMaterial(name,s,'plate',{attributes:['position','uv'],uniforms:['worldViewProjection','time','warm','haze','light'],samplers:['pic'],needAlphaBlending:blend});m.disableDepthWrite=true;m.depthFunction=519;/* her zaman */m.backFaceCulling=false;if(blend)m.alphaMode=2;return m;};
    this.plateMat=shader('levha',false);this.coverMat=shader('siper',true);
    this.plate=this.quad('levha',PLATE.tx*D,PLATE.ty*D);this.plate.position.z=D;this.plate.parent=frame;this.plate.material=this.plateMat;this.plate.renderingGroupId=0;this.plate.alphaIndex=0;
    this.cover=this.quad('siper',PLATE.tx*D,PLATE.ty*D);this.cover.position.z=D;this.cover.parent=frame;this.cover.material=this.coverMat;this.cover.renderingGroupId=2;
    this.makeSprites({puff,star,glow,flash});this.makeGun(models,leather);for(let i=0;i<3;i++)this.targets.push(this.makeTarget(i));this.makeWeed();
    this.setStop(stop);this.resize();
  }
  async loadStop(stop:Stop,loader:Loader){
    if(this.plates.has(stop))return;const small=this.quality==='low'?'_s':'';
    const [plate,cover,env]=await Promise.all([loader.texture(stop+small,{clamp:true,mips:false}),loader.texture(stop+'_cover'+small,{clamp:true,mips:false}),loader.env(stop)]);
    this.plates.set(stop,{plate,cover,env,box:this.covers?.[stop]??[0,1]});
  }
  hasStop(stop:Stop){return this.plates.has(stop);}
  /** Eski mekânın resimleri bellekten atılır (telefon). */
  setStop(stop:Stop){
    const p=this.plates.get(stop);if(!p)return;const l=LOOK[stop];this.stop=stop;
    this.plateMat.setTexture('pic',p.plate);this.coverMat.setTexture('pic',p.cover);
    const [y0,y1]=this.covers[stop],D=40,h=PLATE.ty*D,a=(y0*2-1)*h,b=(y1*2-1)*h,w=PLATE.tx*D;this.cover.updateVerticesData(VertexBuffer.PositionKind,[-w,a,0,w,a,0,w,b,0,-w,b,0]);
    for(const m of [this.plateMat,this.coverMat]){m.setFloat('warm',stop==='ranch'?1:stop==='town'?.5:0);m.setFloat('haze',stop==='canyon'?1:0);m.setFloat('light',0);m.setFloat('time',0);}
    const [e,z]=l.at.map(x=>x*Math.PI/180);this.sun.direction=new V(-Math.sin(z)*Math.cos(e),-Math.sin(e),-Math.cos(z)*Math.cos(e));this.sun.diffuse=this.sun.specular=l.sun;this.sun.intensity=l.power;this.lamp.intensity=l.warm;
    this.scene.environmentTexture=p.env;this.scene.environmentIntensity=l.env;this.scene.imageProcessingConfiguration.exposure=l.exposure;this.dots=[];
    for(const w of this.weeds)w.m.setEnabled(false);
    for(const [k,o] of this.plates)if(k!==stop){o.plate.dispose();o.cover.dispose();o.env.dispose();this.plates.delete(k);}
  }
  setQuality(q:Quality){this.quality=q;this.resize();}
  resize(){
    const w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight,tall=h>w,max=this.quality==='low'?1280:2560,min=this.quality==='low'?720:1440;
    const r=resolution(w,h,Math.min(devicePixelRatio||1,this.quality==='low'?1.25:2.25),{maxWidth:tall?min:max,maxHeight:tall?max:min,fps:60,shadows:true,particles:0,detail:0});
    if(this.engine.getRenderWidth()!==r.width||this.engine.getRenderHeight()!==r.height)this.engine.setSize(r.width,r.height);
    const a=w/h;let ty=.364,tx=ty*a;if(tx<.292){tx=.292;ty=tx/a;}if(ty>.63){ty=.63;tx=ty*a;}if(tx>.735){tx=.735;ty=tx/a;}
    this.tall=a<1;this.tx=tx;this.ty=ty;this.camera.fov=2*Math.atan(ty);this.onresize();
  }
  /** Ekran döndüğünde hedefler yeniden dizilir. */ onresize=()=>{};
  private tx=.6;private ty=.364;

  private pbr(name:string,f:(m:PBRMaterial)=>void){let m=this.mats.get(name);if(!m){m=new PBRMaterial(name,this.scene);m.metallic=0;m.roughness=.6;m.maxSimultaneousLights=3;m.sideOrientation=0;f(m);this.mats.set(name,m);}return m;}
  private makeGun(models:Models,leather:Texture){
    const c=(h:string)=>Color3.FromHexString(h).toLinearSpace(),t=(u:Texture,k:number)=>{const x=u.clone()!;x.uScale=x.vScale=k;return x;};
    const mat=(n:string)=>this.pbr('gun_'+n,m=>{
      const [col,rough,metal]=({steel:['#6b6a6e',.33,.9],brass:['#eda83e',.3,.65],wood:['#ffffff',.38,0],tip:['#ff6a1c',.42,0],glove:['#c98d4b',.7,0],cloth:['#e9d9b8',.92,0],dark:['#0d0c0d',.7,0]} as Record<string,[string,number,number]>)[n];
      m.albedoColor=c(col);m.roughness=rough;m.metallic=metal;if(n==='wood'){m.albedoTexture=t(this.wood,9);m.albedoColor=c('#d98a55');m.clearCoat.isEnabled=true;m.clearCoat.intensity=.6;m.clearCoat.roughness=.2;}if(n==='glove'){m.bumpTexture=t(leather,14);m.bumpTexture.level=.9;}
    });
    this.gun=new TransformNode('tabanca',this.scene);this.gun.parent=this.camera;this.kick=new TransformNode('tepme',this.scene);this.kick.parent=this.gun;this.drum=new TransformNode('top',this.scene);this.drum.parent=this.kick;this.hammer=new TransformNode('horoz',this.scene);this.hammer.parent=this.kick;this.hammer.position.set(0,.0,-.04);
    for(const [n,p] of [['gun_body',this.kick],['gun_hand',this.kick],['gun_drum',this.drum],['gun_hammer',this.hammer]] as const)for(const m of models.parts(n,this.scene,mat)){m.parent=p;if(p===this.hammer)m.position.z=.04;m.renderingGroupId=3;m.alwaysSelectAsActiveMesh=true;}
    const f=this.flashMesh=this.quad('parlama',.5,.5);f.parent=this.kick;f.position.set(0,.0135,.225);f.renderingGroupId=3;f.setEnabled(false);
    const m=new ShaderMaterial('parlama',this.scene,'plate',{attributes:['position','uv'],uniforms:['worldViewProjection','time','warm','haze','light'],samplers:['pic'],needAlphaBlending:true});m.alphaMode=1;m.backFaceCulling=false;m.disableDepthWrite=true;m.setTexture('pic',(this.sprites[0].mesh.material as ShaderMaterial&{flashTex:Texture}).flashTex);for(const k of ['time','warm','haze','light'])m.setFloat(k,0);f.material=m;
  }
  /* ---- hedefler ---- */
  private makeTarget(index:number):Target{
    const s=this.scene,root=new TransformNode('hedef'+index,s),spin=new TransformNode('don'+index,s);spin.parent=root;const small=this.quality==='low'?512:1024,tex=new DynamicTexture('yazi'+index,small,s,true);tex.anisotropicFilteringLevel=4;
    const front=this.pbr('yuz'+index,m=>{m.albedoTexture=tex;m.bumpTexture=this.faceN;m.roughness=.62;m.emissiveColor=Color3.Black();}),woodMat=this.woodMat();
    // Tahta daire: ön yüz, arka yüz, kenar
    const n=64,T=.045,disc=new Mesh('disk'+index,s),d=new VertexData(),P:number[]=[0,0,-T],N:number[]=[0,0,-1],U:number[]=[.5,.5],I:number[]=[];
    for(let i=0;i<=n;i++){const a=i/n*2*Math.PI,x=Math.cos(a),y=Math.sin(a);P.push(x*R,y*R,-T);N.push(0,0,-1);U.push(.5+x*.5,.5+y*.5);if(i)I.push(0,i+1,i);}
    d.positions=P;d.normals=N;d.uvs=U;d.indices=I;d.applyToMesh(disc);disc.material=front;disc.parent=spin;
    const back=new Mesh('arka'+index,s),b=new VertexData(),bp:number[]=[0,0,T],bn:number[]=[0,0,1],bu:number[]=[.5,.5],bi:number[]=[];for(let i=0;i<=n;i++){const a=i/n*2*Math.PI;bp.push(Math.cos(a)*R,Math.sin(a)*R,T);bn.push(0,0,1);bu.push(.5+Math.cos(a)*.75,.5+Math.sin(a)*.75);if(i)bi.push(0,i,i+1);}
    for(let i=0;i<=n;i++){const a=i/n*2*Math.PI,x=Math.cos(a),y=Math.sin(a),k=bp.length/3;bp.push(x*R,y*R,-T,x*R,y*R,T);bn.push(x,y,0,x,y,0);bu.push(i/8,0,i/8,.1);if(i)bi.push(k-2,k,k-1,k,k+1,k-1);}
    b.positions=bp;b.normals=bn;b.uvs=bu;b.indices=bi;b.applyToMesh(back);back.material=woodMat;back.parent=spin;
    const rim=new Mesh('cember'+index,s),r=new VertexData(),rp:number[]=[],ri:number[]=[],M=8;for(let i=0;i<=n;i++)for(let j=0;j<=M;j++){const a=i/n*2*Math.PI,q=j/M*2*Math.PI,rr=R+.004+Math.cos(q)*.022;rp.push(Math.cos(a)*rr,Math.sin(a)*rr,Math.sin(q)*.062);if(i&&j){const k=i*(M+1)+j;ri.push(k,k-1,k-M-1,k-1,k-M-2,k-M-1);}}
    const rn:number[]=[];VertexData.ComputeNormals(rp,ri,rn);r.positions=rp;r.indices=ri;r.normals=rn;r.applyToMesh(rim);rim.material=this.pbr('demir',m=>{m.albedoColor=new Color3(.1,.095,.09);m.metallic=.85;m.roughness=.48;m.backFaceCulling=false;});rim.parent=spin;
    const post=this.stick('direk'+index,.055,2.4,woodMat);post.position.set(0,-R-1.12,.06);post.parent=root;post.name='direk';
    const ropeMat=this.pbr('halat',m=>{const t=this.rope.clone()!;t.uScale=1;t.vScale=1;m.albedoTexture=t;m.roughness=.9;});
    for(const q of [-1,1]){const h=this.stick('halat'+index,.016,3,ropeMat,14);h.position.set(q*.42,.64+1.5,0);h.parent=root;h.name='halat';}
    // Siperin altından görünmesin: yerden 30 cm aşağısı çizilmez.
    for(const m of root.getChildMeshes()){m.renderingGroupId=1;m.isPickable=false;m.alwaysSelectAsActiveMesh=true;m.material!.clipPlane=new Plane(0,-1,0,.3);}
    root.setEnabled(false);
    return {index,spot:{how:'pop',x:0},root,spin,disc,tex,state:'gone',x:0,y:2,k:1,show:0,vel:0,wait:0,turn:0,turnV:0,fall:0,fallV:0,drop:false,labels:'',glow:0};
  }
  private woodMat(){return this.pbr('tahta',m=>{const t=this.wood.clone()!;t.uScale=t.vScale=1.1;m.albedoTexture=t;m.albedoColor=new Color3(.62,.5,.42);m.roughness=.78;});}
  private stick(name:string,r:number,h:number,m:PBRMaterial,vs=1){
    const n=12,d=new VertexData(),P:number[]=[],N:number[]=[],U:number[]=[],I:number[]=[];for(let i=0;i<=n;i++){const a=i/n*2*Math.PI,x=Math.cos(a),z=Math.sin(a);P.push(x*r,-h/2,z*r,x*r,h/2,z*r);N.push(x,0,z,x,0,z);U.push(i/n*(vs>1?1:.25),0,i/n*(vs>1?1:.25),vs);if(i){const k=i*2;I.push(k-2,k-1,k,k,k-1,k+1);}}
    d.positions=P;d.normals=N;d.uvs=U;d.indices=I;const o=new Mesh(name,this.scene);d.applyToMesh(o);o.material=m;return o;
  }
  /** Hedefin yüzüne yazıyı boyar; boya tahtayla birlikte eskimiştir. */
  private paint(t:Target,label:string){
    const g=t.tex.getContext() as CanvasRenderingContext2D,S=t.tex.getSize().width,k=S/1024;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.clearRect(0,0,S,S);g.drawImage(this.face,0,0,S,S);
    const c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d')!;x.textAlign='center';(x as unknown as {fontVariantCaps:string}).fontVariantCaps='normal';x.textBaseline='alphabetic';x.fillStyle='#2a1710';
    const digit=/^\d+$/.test(label),lines=digit?[label]:label.includes('-')?label.split('-').map((s,i)=>i?s:s+'-'):label.split(' '),font=(z:number)=>`700 ${z}px 'Cowboy Slab',serif`;
    x.font=font(100);const w=Math.max(...lines.map(l=>x.measureText(l).width)),lh=digit?74:80,H=(lines.length-1)*lh+(digit?72:66),fit=Math.min(3.55*k*100/100*(digit?1.16:1.02),352*k/Math.hypot(w/2,H/2*(lines.length>1?.72:.8))),z=100*fit;
    x.font=font(z);lines.forEach((l,i)=>x.fillText(l,S/2,S/2+(i-(lines.length-1)/2)*lh*fit+(digit?.36:.26)*z));
    x.globalCompositeOperation='destination-out';x.globalAlpha=.9;x.drawImage(this.chipsPic,0,0,S,S);g.globalAlpha=.94;g.drawImage(c,0,0);g.globalAlpha=1;t.tex.update(true);t.labels=label;
  }
  private bullet(t:Target,u:number,v:number){const g=t.tex.getContext() as CanvasRenderingContext2D,S=t.tex.getSize().width,z=S*.15;g.drawImage(this.hole,(.5+u*.5)*S-z/2,(.5-v*.5)*S-z/2,z,z);t.tex.update(true);}
  /** Üç hedefi yerleştirir ve sırayla çıkarır. blocks: hedeflerin altına girmemesi gereken ekran parçaları. */
  present(list:readonly Spot[],labels:readonly string[],blocks:readonly Box[]=[]){
    list.forEach((s,i)=>{
      const t=this.targets[i];t.spot=s;this.paint(t,labels[i]);t.state='up';t.show=0;t.vel=0;t.wait=.12+i*.16;t.turn=t.turnV=t.fall=t.fallV=0;t.drop=false;t.glow=0;t.spin.setEnabled(true);
      for(const m of t.root.getChildMeshes(false)){if(m.name==='direk')m.setEnabled(s.how==='pop');if(m.name==='halat')m.setEnabled(s.how==='hang');}
    });
    this.sway=Math.random()*6;this.arrange(blocks);
  }
  /**
   * Hedefleri boş kalan yere dizer: hiçbiri tabelanın, şerifin ya da ekran kenarının altında kalmaz, birbirine de değmez.
   * Yer dar gelirse üçü birlikte küçülür. Bütün hedefler aynı adımla gezindiği için aralarındaki uzaklık değişmez.
   */
  arrange(blocks:readonly Box[]){
    const w=this.canvas.clientWidth,h=this.canvas.clientHeight,l=this.targets,W=this.tx*POP.z,amp=this.reach();
    const px=(x:number)=>(x/(this.tx*POP.z)+1)*w/2,world=(y:number,z:number)=>PLATE.y+z*Math.tan(PLATE.pitch+Math.atan((1-y/h*2)*this.ty)-LOOK_Y);
    // Bu yatay aralıkta ne kadar yukarı çıkılabilir?
    const roof=(x:number,r:number)=>{const a=px(x-r-amp)-6,b=px(x+r+amp)+6;return Math.min(4.35,...blocks.filter(q=>q.right>a&&q.left<b).map(q=>world(q.bottom+8,HANG.z)));};
    for(let k=1;;k-=.03){
      const r=R*k,side=W-r-amp-.1,at=l.map(t=>{
        const x=this.tall?Math.sign(t.spot.x)*Math.min(side,Math.max(Math.abs(t.spot.x),(2*r+.08)*.5)):Math.max(-side,Math.min(side,t.spot.x)),low=POP.floor+r,top=roof(x,r)-r;
        return{x,y:t.spot.how==='pop'?low:Math.min(top,this.tall?HANG.tall:HANG.wide),ok:top>=low-.01};});
      const fits=at.every(p=>p.ok)&&at.every((p,i)=>at.every((q,j)=>j<=i||Math.hypot(p.x-q.x,p.y-q.y)>=2*r+.1));
      if(fits||k<.5){l.forEach((t,i)=>{t.x=at[i].x;t.y=Math.max(at[i].y,POP.floor+r);t.k=k;t.root.scaling.setAll(k);});return;}
    }
  }
  private sway=0;private reach(){return this.motion*(this.tall?.26:.55);}
  /** Kalan hedefler iner. */
  clear(){for(const t of this.targets)if(t.state==='up'){t.state='hit';t.drop=true;t.vel=0;}}
  hint(i:number){this.targets[i].glow=1;}
  get busy(){return this.targets.some(t=>t.state==='up'&&t.show<.95);}
  private place(t:Target){return t.x+Math.sin(this.sway*.62)*this.reach();}
  /** Hedefin ortası ekranda (CSS pikseli) ve yarıçapı. */
  screen(i:number){const t=this.targets[i],w=this.canvas.clientWidth,h=this.canvas.clientHeight;t.spin.computeWorldMatrix(true);const c=t.spin.getAbsolutePosition(),v=V.Project(c,Matrix.IdentityReadOnly,this.scene.getTransformMatrix(),this.camera.viewport.toGlobal(w,h));return{x:v.x,y:v.y,r:R*t.k/V.Distance(c,this.camera.position)/this.ty*h/2};}
  /** Bu noktada hangi hedef var? Küçük ekranda parmak payı verilir. */
  at(x:number,y:number):number{
    let best=-1,d=1;this.targets.forEach((t,i)=>{if(t.state!=='up'||t.show<.5)return;const s=this.screen(i),q=Math.hypot(x-s.x,y-s.y)/Math.max(s.r*1.08,34);if(q<d){d=q;best=i;}});return best;
  }
  /* ---- atış ---- */
  aim(x:number,y:number){this.aimX=x/this.canvas.clientWidth*2-1;this.aimY=1-y/this.canvas.clientHeight*2;}
  raise(on:boolean){this.gunUp=on?1:0;}
  /** Ateş: parlama, tepme, duman, topun dönmesi. */
  fire(){
    this.recoilV=this.calm?5:11;this.flashT=.07;this.drumTo+=Math.PI/3;this.cocked=1;this.pull=.12;const l=LOOK[this.stop];this.blast.intensity=5*l.flash;
    this.flashMesh.computeWorldMatrix(true);this.muzzle.copyFrom(this.flashMesh.getAbsolutePosition());const f=this.camera.getDirection(V.Forward());
    if(!this.calm)for(let i=0;i<7;i++)this.dot({x:this.muzzle.x+f.x*.05,y:this.muzzle.y,z:this.muzzle.z+f.z*.05,vx:f.x*(.25+i*.1)+rnd(-.05,.05),vy:.10+rnd(0,.1),vz:f.z*(.25+i*.1),g:-.05,size:.05+i*.012,grow:.22,rot:rnd(0,6),vr:rnd(-1,1),life:rnd(.5,.95),kind:0,c:[.8,.78,.76],a:.34,layer:3});
  }
  /** Doğru hedef: parçalanır, yıldızlar saçılır. */
  smash(i:number,x:number,y:number){
    const t=this.targets[i],c=t.spin.getAbsolutePosition().clone(),[u,v]=this.local(i,x,y);this.bullet(t,u,v);t.state='hit';t.spin.setEnabled(false);this.shatter(t,c,u*R,v*R);
    const d=LOOK[this.stop].dust;for(let k=0;k<(this.calm?4:12);k++)this.dot({x:c.x+rnd(-.5,.5),y:c.y+rnd(-.5,.5),z:c.z-.2,vx:rnd(-1.4,1.4),vy:rnd(-.3,1.3),vz:rnd(-1.2,.1),g:.4,size:rnd(.4,.8),grow:.9,rot:rnd(0,6),vr:rnd(-1,1),life:rnd(.5,1.1),kind:0,c:[d.r,d.g,d.b],a:.5,layer:3});
    for(let k=0;k<(this.calm?6:22);k++){const a=rnd(0,6.283),s=rnd(1.4,4.2);this.dot({x:c.x,y:c.y,z:c.z-.3,vx:Math.cos(a)*s,vy:Math.sin(a)*s+1.6,vz:rnd(-1.6,0),g:5.5,size:rnd(.16,.34),grow:0,rot:rnd(0,6),vr:rnd(-7,7),life:rnd(.8,1.5),kind:1,c:[1,1,1],a:1,layer:3});}
    this.dot({x:c.x,y:c.y,z:c.z-.3,vx:0,vy:0,vz:0,g:0,size:2.6,grow:5,rot:0,vr:0,life:.28,kind:2,c:[1,.75,.35],a:.7,layer:3});t.drop=true;t.vel=0;
  }
  /** Yanlış hedef: delinir, fırıldak gibi döner ve iner. */
  spinAway(i:number,x:number,y:number){
    const t=this.targets[i],c=t.spin.getAbsolutePosition(),[u,v]=this.local(i,x,y);this.bullet(t,u,v);t.state='hit';t.turnV=this.calm?6:19*(u>=0?1:-1);t.drop=false;t.fall=0;const k=t;setTimeout(()=>{if(k.state==='hit'){k.drop=true;k.vel=0;}},650);
    for(let q=0;q<9;q++)this.dot({x:c.x+u*R*t.k,y:c.y+v*R*t.k,z:c.z-.12,vx:rnd(-1.2,1.2),vy:rnd(-.4,1.6),vz:rnd(-1.4,-.2),g:3,size:rnd(.1,.24),grow:.5,rot:rnd(0,6),vr:rnd(-2,2),life:rnd(.35,.7),kind:0,c:[.62,.46,.32],a:.75,layer:3});
  }
  /** Boşa giden atış: yerden ya da siperden toz kalkar. */
  puff(x:number,y:number){
    const p=this.ray(x,y,7.2);const d=LOOK[this.stop].dust;if(p.y>4.4)return;for(let k=0;k<8;k++)this.dot({x:p.x+rnd(-.05,.05),y:p.y,z:p.z,vx:rnd(-.6,.6),vy:rnd(.2,1.5),vz:rnd(-.5,0),g:1.6,size:rnd(.12,.26),grow:.8,rot:rnd(0,6),vr:rnd(-2,2),life:rnd(.35,.8),kind:0,c:[d.r,d.g,d.b],a:.75,layer:3});
  }
  private ray(x:number,y:number,z:number){const w=this.canvas.clientWidth,h=this.canvas.clientHeight,nx=(x/w*2-1)*this.tx,ny=(1-y/h*2)*this.ty,m=this.camera.getWorldMatrix(),d=V.TransformNormal(new V(nx,ny,1),m);return this.camera.position.add(d.scale(z/d.z));}
  private local(i:number,x:number,y:number):[number,number]{const s=this.screen(i),u=(x-s.x)/s.r,v=(s.y-y)/s.r,q=Math.hypot(u,v),k=q>.82?.82/q:1;return[u*k,v*k];}
  private shatter(t:Target,c:V,hx:number,hy:number){
    // Dilimler: içte 5, dışta 11 parça; hepsi hedefin kendi yüzünü taşır, sayı da birlikte dağılır.
    const cut=(n:number,o:number)=>Array.from({length:n+1},(_,i)=>o+(i+(i&&i<n?rnd(-.22,.22):0))/n*2*Math.PI),mid=R*.46,inner=cut(5,rnd(0,6)),outer=cut(11,rnd(0,6)),polys:number[][][]=[];
    const pt=(a:number,r:number)=>[Math.cos(a)*r,Math.sin(a)*r];
    for(let i=0;i<5;i++){const a=inner[i],b=inner[i+1];polys.push([[hx*.4,hy*.4],pt(a,mid),pt((a+b)/2,mid),pt(b,mid)]);}
    for(let i=0;i<11;i++){const a=outer[i],b=outer[i+1];polys.push([pt(a,mid),pt(a,R),pt((a*2+b)/3,R),pt((a+b*2)/3,R),pt(b,R),pt(b,mid)]);}
    for(const p of polys){
      const m=this.pool.pop()??new Mesh('parca',this.scene),cx=p.reduce((s,q)=>s+q[0],0)/p.length,cy=p.reduce((s,q)=>s+q[1],0)/p.length,P:number[]=[],U:number[]=[],N:number[]=[],I:number[]=[],T=.045,n=p.length;
      for(const z of [-T,T]){const o=P.length/3;for(const [x,y] of p){P.push(x-cx,y-cy,z);N.push(0,0,Math.sign(z));U.push(z<0?.5+x/R*.5:.01,z<0?.5+y/R*.5:.5);}for(let i=1;i<n-1;i++)z<0?I.push(o,o+i+1,o+i):I.push(o,o+i,o+i+1);}
      for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],o=P.length/3,nx=b[1]-a[1],ny=a[0]-b[0],l=Math.hypot(nx,ny)||1;P.push(a[0]-cx,a[1]-cy,-T,b[0]-cx,b[1]-cy,-T,b[0]-cx,b[1]-cy,T,a[0]-cx,a[1]-cy,T);for(let k=0;k<4;k++)N.push(nx/l,ny/l,0);U.push(.03,.45,.03,.55,.06,.55,.06,.45);I.push(o,o+1,o+2,o,o+2,o+3);}
      const d=new VertexData();d.positions=P;d.normals=N;d.uvs=U;d.indices=I;d.applyToMesh(m,true);m.material=this.shardMat(t);m.renderingGroupId=3;m.isPickable=false;m.alwaysSelectAsActiveMesh=true;m.setEnabled(true);m.position.set(c.x+cx*t.k,c.y+cy*t.k,c.z);m.scaling.setAll(t.k);m.rotationQuaternion=Quaternion.Identity();
      const dx=cx-hx,dy=cy-hy,q=Math.hypot(dx,dy)+.12,f=1.5/q*rnd(.6,1.25);this.chips.push({m,v:new V(dx*f*1.7,dy*f*1.5+rnd(.8,2.4),rnd(-3.2,-.6)),w:new V(rnd(-7,7),rnd(-7,7),rnd(-5,5)),life:1.5,k:t.k});
    }
  }
  private shardMat(t:Target){return this.pbr('parca'+t.index,m=>{m.albedoTexture=t.tex;m.roughness=.66;m.backFaceCulling=false;m.twoSidedLighting=false;});}
  /* ---- çalı topu ---- */
  private makeWeed(){
    for(let k=0;k<2;k++){
      const P:number[]=[],N:number[]=[],I:number[]=[];
      for(let i=0;i<90;i++){const a=V.Normalize(new V(rnd(-1,1),rnd(-1,1),rnd(-1,1))),b=V.Normalize(V.Cross(a,new V(rnd(-1,1),rnd(-1,1),rnd(-1,1)))),r=rnd(.62,1),s=rnd(0,6);for(let j=0;j<=9;j++){const q=s+j*.3,p=a.scale(Math.cos(q)).add(b.scale(Math.sin(q))).scale(r),w=V.Cross(a,b).normalize().scale(.012),o=P.length/3;P.push(p.x-w.x,p.y-w.y,p.z-w.z,p.x+w.x,p.y+w.y,p.z+w.z);N.push(p.x,p.y,p.z,p.x,p.y,p.z);if(j)I.push(o-2,o-1,o,o,o-1,o+1);}}
      const d=new VertexData();d.positions=P;d.normals=N;d.indices=I;const m=new Mesh('cali'+k,this.scene);d.applyToMesh(m);m.material=this.pbr('cali',x=>{x.albedoColor=new Color3(.42,.28,.13);x.roughness=.95;x.backFaceCulling=false;x.twoSidedLighting=true;});m.renderingGroupId=0;m.alphaIndex=5;m.isPickable=false;m.setEnabled(false);m.rotationQuaternion=Quaternion.Identity();this.weeds.push({m,x:0,z:14,v:0,t:0});
    }
  }
  /* ---- parçacıklar ---- */
  private makeSprites(t:Record<'puff'|'star'|'glow'|'flash',Texture>){
    for(const layer of [0,1]){
      const mesh=this.quad('nokta'+layer,.5,.5),a=new Float32Array(MAX*4),b=new Float32Array(MAX*4),c=new Float32Array(MAX*4),e=this.engine;
      for(const [k,d] of [['a',a],['b',b],['color',c]] as const)mesh.setVerticesBuffer(new VertexBuffer(e,d,k,true,false,4,true));
      const m=new ShaderMaterial('nokta'+layer,this.scene,'sprite',{attributes:['position','a','b','color'],uniforms:['view','projection'],samplers:['puff','star','glow','flash'],needAlphaBlending:true}) as ShaderMaterial&{flashTex:Texture};
      for(const [k,x] of Object.entries(t))m.setTexture(k,x);m.flashTex=t.flash;m.alphaMode=7;m.backFaceCulling=false;m.disableDepthWrite=true;mesh.material=m;mesh.renderingGroupId=layer?3:0;mesh.alphaIndex=10;mesh.forcedInstanceCount=0;mesh.setEnabled(false);this.sprites.push({mesh,a,b,c});
    }
  }
  private dot(d:Omit<Dot,'age'>){if(this.dots.length<MAX*1.6)this.dots.push({...d,age:0});}
  private drawDots(dt:number){
    let k=0;for(const d of this.dots){d.age+=dt;if(d.age>=d.life)continue;d.vy-=d.g*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.z+=d.vz*dt;d.rot+=d.vr*dt;if(d.kind===0){const f=Math.pow(.25,dt);d.vx*=f;d.vz*=f;d.vy*=f;}d.size+=d.grow*dt;this.dots[k++]=d;}this.dots.length=k;
    [1,3].forEach((layer,i)=>{
      const s=this.sprites[i];let n=0;for(const d of this.dots){if(d.layer!==layer||n>=MAX)continue;const q=d.age/d.life,o=n*4,f=d.kind===1?Math.min(1,(1-q)*3):d.life>2.5?Math.min(1,q*5,(1-q)*3):Math.min(1,q*14)*(1-q);s.a.set([d.x,d.y,d.z,d.size],o);s.b[o]=d.rot;s.b[o+1]=d.kind;s.c.set([d.c[0],d.c[1],d.c[2],d.a*f],o);n++;}
      s.mesh.setEnabled(n>0);if(!n)return;s.mesh.forcedInstanceCount=n;s.mesh.getVertexBuffer('a')!.update(s.a);s.mesh.getVertexBuffer('b')!.update(s.b);s.mesh.getVertexBuffer('color')!.update(s.c);
    });
  }
  private weather(dt:number){
    if(this.calm)return;const l=LOOK[this.stop];
    this.motes-=dt;if(this.motes<0){this.motes=.16;const night=this.stop==='ranch',z=rnd(3,11),x=rnd(-1,1)*z*this.tx*1.1;this.dot({x,y:rnd(.3,4.2),z,vx:rnd(.02,.3),vy:rnd(-.05,.09),vz:0,g:0,size:night?rnd(.03,.07):rnd(.02,.05),grow:0,rot:0,vr:0,life:rnd(3,6),kind:2,c:night?[.75,1,.35]:[1,.9,.7],a:l.mote*(night&&z<7?1:.75),layer:1});}
    if(this.stop==='canyon'){this.smoke-=dt;if(this.smoke<0){this.smoke=.24;this.dot({x:1.22,y:4.05,z:15.5,vx:rnd(-.5,-.2),vy:rnd(.9,1.3),vz:0,g:-.25,size:rnd(.45,.7),grow:1.05,rot:rnd(0,6),vr:rnd(-.5,.5),life:rnd(2.6,3.8),kind:0,c:[1,1,1],a:.5,layer:1});}}
    this.weedWait-=dt;if(this.weedWait<0){this.weedWait=rnd(7,15);const w=this.weeds.find(w=>!w.m.isEnabled());if(w&&this.stop!=='canyon'){const s=Math.random()<.5?-1:1;w.z=rnd(10.5,13.5);w.x=-s*(w.z*this.tx+1);w.v=s*rnd(1.5,2.6);w.t=0;w.m.setEnabled(true);const k=rnd(.24,.4);w.m.scaling.setAll(k);}}
    for(const w of this.weeds)if(w.m.isEnabled()){const k=w.m.scaling.x,h=Math.abs(Math.sin(w.t*2.4))*.42;w.t+=dt;w.x+=w.v*dt;w.m.position.set(w.x,k+h,w.z);w.m.rotationQuaternion=Quaternion.RotationAxis(V.Forward(),-w.x/k*.8).multiply(Quaternion.RotationAxis(V.Right(),w.t*.7));if(Math.abs(w.x)>w.z*this.tx*1.35+2)w.m.setEnabled(false);}
  }
  /* ---- kare ---- */
  frame(dt:number){
    this.time+=dt;const k=1-Math.pow(.0006,dt);
    // Kamera: imlece doğru biraz döner; levhanın dışına taşmaz.
    const mx=Math.max(0,Math.atan(PLATE.tx)-Math.atan(this.tx)-.006),my=Math.max(0,Math.atan(PLATE.ty)-Math.atan(this.ty)-.03),idle=this.calm?0:1,sx=idle*Math.sin(this.time*.23)*.35,sy=idle*Math.sin(this.time*.31)*.3;
    this.lookX+=((this.aimX*.8+sx*(1-this.gunUp*.6))*Math.min(mx,LOOK_X)-this.lookX)*k*.5;this.lookY+=((this.aimY*.7+sy*(1-this.gunUp*.6))*Math.min(my,LOOK_Y)-this.lookY)*k*.5;this.pull*=Math.pow(.0005,dt);
    this.camera.rotation.set(-PLATE.pitch-this.lookY-Math.min(my,this.pull*.11),this.lookX,0);
    for(const m of [this.plateMat,this.coverMat]){m.setFloat('time',this.time);m.setFloat('light',Math.max(0,this.flashT/.07)*.10*LOOK[this.stop].flash);}
    this.lamp.intensity=LOOK[this.stop].warm*(1+.06*Math.sin(this.time*7)+.05*Math.sin(this.time*12.7));
    // Tabanca
    this.recoilV+=(-this.recoil*260-this.recoilV*19)*dt;this.recoil+=this.recoilV*dt;this.drumAt+=(this.drumTo-this.drumAt)*(1-Math.pow(.0002,dt));this.drum.rotation.z=this.drumAt;this.cocked=Math.max(0,this.cocked-dt*3.2);this.hammer.rotation.x=(this.cocked>.6?0:Math.sin(this.cocked/.6*Math.PI))*-.55;
    this.shown+=(this.gunUp-this.shown)*(1-Math.pow(.02,dt));const a=this.tall?1:0,gx=a?.5*this.tx:.36*this.tx,px=gx+this.aimX*this.tx*(a?.18:.22),z=a?.52:.47,py=-this.ty*(a?.68:.71)+this.aimY*this.ty*.05-(1-this.shown)*.9*this.ty;
    this.gun.position.set(px*z,py*z+(this.calm?0:Math.sin(this.time*1.3)*.0016),z);
    const tx=this.aimX*this.tx*8.7,ty=this.aimY*this.ty*8.7,yaw=Math.atan2(tx-this.gun.position.x,8.7-z),pit=Math.atan2(ty-this.gun.position.y,8.7-z);this.gun.rotation.set(-pit*.9,yaw,-.10-yaw*.25);const g=a?.92:1.06;this.gun.scaling.setAll(g);
    this.kick.rotation.x=-this.recoil*1.25;this.kick.position.set(0,this.recoil*.03,-this.recoil*.17);
    this.flashT=Math.max(0,this.flashT-dt);const on=this.flashT>0;if(on!==this.flashMesh.isEnabled()){this.flashMesh.setEnabled(on);if(on){this.flashMesh.rotation.z=rnd(0,6);this.flashMesh.scaling.setAll(rnd(.3,.42)*(this.calm?.6:1));}}this.blast.intensity=on?5*LOOK[this.stop].flash:0;
    this.step(dt);
    let n=0;for(const c of this.chips){c.life-=dt;if(c.life<=0||c.m.position.y<-1.5){c.m.setEnabled(false);this.pool.push(c.m);continue;}c.v.y-=9.4*dt;c.m.position.addInPlace(c.v.scale(dt));const w=c.w.length();c.m.rotationQuaternion=c.m.rotationQuaternion!.multiply(Quaternion.RotationAxis(c.w.scale(1/w),w*dt));c.m.scaling.setAll(c.k*Math.min(1,c.life/.3));this.chips[n++]=c;}this.chips.length=n;
    this.weather(dt);this.drawDots(dt);this.scene.render();
  }
  /** Yalnız hedefleri ilerletir. */
  step(dt:number){if(this.targets.some(t=>t.state==='up'))this.sway+=dt;for(const t of this.targets)this.move(t,dt);}
  private shown=0;
  private move(t:Target,dt:number){
    if(t.state==='gone'){if(t.root.isEnabled())t.root.setEnabled(false);return;}
    if(t.wait>0){t.wait-=dt;t.root.setEnabled(false);return;}
    t.root.setEnabled(true);const pop=t.spot.how==='pop',goal=t.drop?0:1;
    if(this.calm)t.show+=(goal-t.show)*(1-Math.pow(.001,dt));else if(t.drop){t.vel-=dt*(pop?13:9)*(pop?1:-1)*(pop?1:-1);t.show+=t.vel*dt;}else{t.vel+=((1-t.show)*(pop?170:95)-t.vel*(pop?15:9))*dt;t.show+=t.vel*dt;}
    if(t.drop&&t.show<=.02){t.state='gone';t.root.setEnabled(false);return;}
    t.turn+=t.turnV*dt;if(t.state==='hit'&&!t.drop)t.turnV*=Math.pow(.35,dt);
    const x=this.place(t),swing=pop?0:Math.sin(this.sway*1.3+t.index)*.022+(1-Math.min(1,t.show))*.25,hidden=pop?-(t.y+R*t.k-.9):4.2;
    if(pop){t.root.position.set(x,t.y+(t.show-1)*-hidden,POP.z);t.root.rotation.set(0,0,(1-t.show)*.12);}
    else{const L=Math.max(.4,HANG.beam-t.y),y=HANG.beam+(1-t.show)*hidden;t.root.position.set(x+Math.sin(swing)*L,y-Math.cos(swing)*L,HANG.z);t.root.rotation.set(0,0,swing);}
    t.spin.rotation.y=t.turn;const m=t.disc.material as PBRMaterial,g=t.glow?.10+.10*Math.sin(this.time*6):0;m.emissiveColor.set(g*1.2,g*.9,g*.4);
  }
}
const rnd=(a:number,b:number)=>a+Math.random()*(b-a);
