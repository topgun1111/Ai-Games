import {Engine} from '@babylonjs/core/Engines/engine';
import {Scene} from '@babylonjs/core/scene';
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera';
import {Vector3 as V,Vector4,Matrix} from '@babylonjs/core/Maths/math.vector';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight';
import {ShadowGenerator} from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial';
import {BackgroundMaterial} from '@babylonjs/core/Materials/Background/backgroundMaterial';
import {ShaderMaterial} from '@babylonjs/core/Materials/shaderMaterial';
import {Effect} from '@babylonjs/core/Materials/effect';
import type {Texture} from '@babylonjs/core/Materials/Textures/texture';
import type {CubeTexture} from '@babylonjs/core/Materials/Textures/cubeTexture';
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture';
import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture';
import {resolution} from '../../engine/quality';
import {Loader,Models} from './assets';
import type {Base,Topping} from './rules';
import VIEW from './view.json';
import PEOPLE from './people.json';

/**
 * Sahne. Arkada Blender'da çekilmiş levha (gündüz ve akşam, oyun ikisini karıştırır), onun önünde müşteriler: kamyonun duvarı ve tezgâhı bir maske ile onları örter.
 * Yiyecekler, küvetler, zil ve kavanoz gerçek zamanlı 3B modellerdir. Kamera sabittir; ekran biçimine göre levhanın bir penceresi gösterilir (games/food-truck/view.json, Blender ile ortak).
 * Dünya: x sağa, y yukarı, z uzağa; tezgâhın üstü y=0, kesme tahtası (0,0,0). Çizim sırası: 0 levha ve müşteriler, 1 yiyecekler, 2 parçacıklar.
 */
export type Quality='low'|'high';
export type Pose='idle'|'talk'|'happy'|'oops'|'yum';
const POSES:readonly Pose[]=['idle','talk','happy','oops','yum'];
type Plate=keyof typeof VIEW;
export const WHO=PEOPLE.who as {id:string;female:boolean;/** Resimde baş tepesinin yerden yüksekliği (birim) */head:number}[];
/** Resmin eni ve boyu (birim); ayakların alt kenardan yüksekliği */
const PIC=PEOPLE.pic;
export interface Person{who:number;/** Ayaklarının yeri */x:number;y:number;z:number;k:number;pose:Pose;a:number;rot:number;squash:number;/** Bu sıradaki ve daha öndeki masalar onu örter (yalnız dış sahne) */row:number;dim:number}
export interface Tub{id:string;x:number;z:number;k:number;node:TransformNode;show:number;to:number;wait:number;press:number;glow:number;lift:number;shade:Mesh}
export interface Piece{id:Topping;node:TransformNode;mode:'fly'|'rest'|'drag';x:number;y:number;z:number;vy:number;rot:number;spin:number;tilt:number;tx:number;ty:number;tz:number;tr:number;t:number;from:number[];shake:number;squash:number;sv:number;bad:boolean}
interface Dot{x:number;y:number;vx:number;vy:number;g:number;r:number;grow:number;rot:number;vr:number;life:number;age:number;kind:number;c:readonly number[];a:number}
const MAX=240,rnd=(a:number,b:number)=>a+Math.random()*(b-a);
export const KINDS={star:0,dot:1,puff:2,heart:3,paper:4,glow:5} as const;
Effect.ShadersStore.ftPlateVertexShader='precision highp float;attribute vec3 position;uniform vec4 win;varying vec2 v;void main(){v=mix(win.xy,win.zw,position.xy*.5+.5);gl_Position=vec4(position.xy,.9999,1.);}';
// dusk: 0 sabah, 1 akşam. Sabah ışığı biraz serin ve parlak, öğleden sonra sıcak; akşam ampuller hafifçe titrer.
Effect.ShadersStore.ftPlateFragmentShader='precision highp float;varying vec2 v;uniform sampler2D day,eve;uniform float dusk,time,dim;void main(){vec3 a=texture2D(day,v).rgb,b=texture2D(eve,v).rgb;float d=smoothstep(.45,1.,dusk);vec3 c=mix(a*mix(vec3(.985,1.,1.03),vec3(1.05,.99,.88),smoothstep(0.,.6,dusk)),b,d);float hot=smoothstep(.72,1.,b.r)*smoothstep(.12,.5,b.r-b.b)*d;c*=1.+hot*.07*(sin(time*3.+floor(v.x*31.)*2.1)+.5*sin(time*7.3+floor(v.x*31.)*4.7));gl_FragColor=vec4(c*dim,1.);}';
Effect.ShadersStore.ftManVertexShader='precision highp float;attribute vec3 position;uniform vec4 box,win,cell;uniform vec2 turn;varying vec2 v,p,q;void main(){q=position.xy;v=mix(cell.xy,cell.zw,vec2(q.x*.5+.5,q.y));vec2 o=vec2(q.x*box.z,q.y*box.w);o.x-=turn.x*o.y;o.y+=turn.x*o.x*.6;vec2 s=box.xy+o;p=mix(win.xy,win.zw,s*.5+.5);gl_Position=vec4(s,.5,1.);}';
Effect.ShadersStore.ftManFragmentShader='precision highp float;varying vec2 v,p,q;uniform float shade,foot;uniform sampler2D pic,mask;uniform vec3 tint,rows;uniform float a;void main(){vec4 c=texture2D(pic,v);c.rgb*=c.a*tint;float g=shade*pow(clamp(1.-length((q-vec2(0.,foot))*vec2(1.6,20.5)),0.,1.),.8);c+=vec4(vec3(.03,.10,.09)*g,g)*(1.-c.a);vec3 m=texture2D(mask,p).rgb*rows;float k=a*(1.-max(m.r,max(m.g,m.b)));gl_FragColor=c*k;}';
Effect.ShadersStore.ftDotVertexShader='precision highp float;attribute vec3 position;attribute vec2 uv;attribute vec4 color;varying vec2 v;varying vec4 c;void main(){v=uv;c=color;gl_Position=vec4(position.xy,0.,1.);}';
Effect.ShadersStore.ftDotFragmentShader='precision highp float;varying vec2 v;varying vec4 c;uniform sampler2D pic;void main(){vec4 x=texture2D(pic,v)*vec4(c.rgb,1.);float k=x.a*abs(c.a);gl_FragColor=vec4(x.rgb*k,c.a<0.?0.:k);}';
/** Malzeme türleri: pürüz, metal, vernik (scripts/art/food-truck/food.py KIND ile aynı). */
const KIND:Record<string,[number,number,number]>={soft:[.8,0,0],wet:[.3,0,.55],wax:[.45,0,.2],honey:[.2,0,.55],enamel:[.24,0,.7],brass:[.27,.95,0],silver:[.28,.95,0],glass:[.06,0,0],drink:[.2,0,.4]};
/** Yığında bir malzemenin kapladığı kalınlık */
const THICK:Record<Topping,number>={tomato:.105,cheese:.066,lettuce:.1,onion:.108,egg:.12,cucumber:.115,mushroom:.115,strawberry:0,banana:0,cherry:0,honey:0,chocolate:0};
const BASE:Record<Base,{parts:[string,number][];top:number;cap:string;capH:number}>={hamburger:{parts:[['bun_bottom',0],['patty',.185]],top:.355,cap:'bun_top',capH:.43},sandwich:{parts:[['bread',0]],top:.135,cap:'bread',capH:.13},pancake:{parts:[['pancakes',0]],top:.446,cap:'pick',capH:.4}};
/** Pankekin üstündeki yerler: ortada bir, çevrede altı; dolunca ikinci kat. */
const RING:readonly [number,number][]=[[0,-.36],[-.33,.02],[.34,.0],[-.17,.34],[.19,.33],[0,.0],[-.36,-.27],[.36,-.27]];
const PLATE_Y=.07,FOOD_Y=PLATE_Y+.035;
export const TUB_W=.8;

export class Stage{
  readonly engine:Engine;readonly scene:Scene;readonly camera:FreeCamera;quality:Quality='high';calm=false;
  /** 0 sabah, 1 akşam */dusk=0;portrait=false;outside=true;/** Giriş mi, gün sonu mu (dış sahnenin iki kadrajı) */title=true;people:Person[]=[];tubs:Tub[]=[];stack:Piece[]=[];base?:Base;/** Ekmeğin üstü kondu mu */ capped=false;
  /** Tabağın yeri ve boyu; servis edilince müşteriye gider. */
  readonly dish:TransformNode;readonly food:TransformNode;private baseNode?:TransformNode;private capNode?:TransformNode;private drinkNode?:TransformNode;drink='';
  private bell!:TransformNode;private bellTop=0;private bellV=0;private jar!:TransformNode;private coins:{node:TransformNode;y:number;v:number;to:number;x:number;z:number}[]=[];
  private sun:DirectionalLight;private shadow?:ShadowGenerator;private floor!:Mesh;private models!:Models;private mats=new Map<string,PBRMaterial>();private envs:Record<string,CubeTexture>={};
  private plate!:Mesh;private plateMat!:ShaderMaterial;private quads:{mesh:Mesh;mat:ShaderMaterial}[]=[];private dots:Dot[]=[];private dotMesh!:Mesh;private dp=new Float32Array(MAX*12);private du=new Float32Array(MAX*8);private dc=new Float32Array(MAX*16);
  private pics=new Map<string,Texture|Promise<Texture>>();private shades:Mesh[]=[];private dishShade!:Mesh;private squash=0;private sv=0;private time=0;private rings:Mesh[]=[];
  /** Penceredeki levha alanı (tanjant): sol, sağ, alt, üst */
  win={l:-.5,r:.5,b:-.4,t:.3};private rect=[0,0,1,1];W=1;H=1;/** Bu ekranda hedef baş yüksekliği */ headY=2.3;
  constructor(readonly canvas:HTMLCanvasElement){
    this.engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:false,antialias:true,powerPreference:'high-performance',audioEngine:false},false);
    const s=this.scene=new Scene(this.engine);s.skipPointerMovePicking=s.skipPointerDownPicking=s.skipPointerUpPicking=true;s.clearColor=new Color4(.2,.45,.42,1);s.ambientColor=Color3.Black();s.detachControl();
    this.camera=new FreeCamera('kamera',new V(0,3,-8),s);this.camera.minZ=.5;this.camera.maxZ=60;this.camera.inputs.clear();
    this.sun=new DirectionalLight('gunes',new V(.42,-1,.5).normalize(),s);this.sun.intensity=3;this.sun.autoUpdateExtends=false;this.sun.autoCalcShadowZBounds=false;this.sun.orthoLeft=-3.6;this.sun.orthoRight=3.6;this.sun.orthoTop=3.2;this.sun.orthoBottom=-3.2;this.sun.shadowMinZ=1;this.sun.shadowMaxZ=16;this.sun.position=this.sun.direction.scale(-8).add(new V(0,0,-.6));
    const ip=s.imageProcessingConfiguration;ip.toneMappingEnabled=true;ip.toneMappingType=2;ip.contrast=1.06;
    this.dish=new TransformNode('tabak',s);this.food=new TransformNode('yemek',s);this.food.parent=this.dish;
  }
  /* ---- malzemeler ---- */
  private material(kind:string){
    let m=this.mats.get(kind);if(m)return m;const [r,metal,coat]=KIND[kind];m=new PBRMaterial(kind,this.scene);m.roughness=r;m.metallic=metal;m.maxSimultaneousLights=1;m.sideOrientation=0;m.backFaceCulling=kind!=='glass';
    if(coat&&this.quality==='high'){m.clearCoat.isEnabled=true;m.clearCoat.intensity=coat;m.clearCoat.roughness=.12;}
    if(kind==='glass'){m.alpha=.17;m.albedoColor=Color3.White();m.emissiveColor=new Color3(.3,.37,.4);m.separateCullingPass=true;m.forceIrradianceInFragment=false;}
    this.mats.set(kind,m);return m;
  }
  private node(name:string,parts:readonly [string,number][],parent?:TransformNode){const n=new TransformNode(name,this.scene);if(parent)n.parent=parent;for(const [p,y] of parts)for(const m of this.models.parts(p)){m.parent=n;m.position.y=y;m.renderingGroupId=1;m.receiveShadows=true;if(!m.name.endsWith('glass'))this.shadow?.addShadowCaster(m,false);}return n;}
  private drop(n?:TransformNode){if(!n)return;for(const m of n.getChildMeshes())this.shadow?.removeShadowCaster(m,false);n.dispose(false,false);}
  private shadeMat!:ShaderMaterial;private glowMat!:ShaderMaterial;
  private blob(size:number,glow=false){
    const m=new Mesh('golge',this.scene),d=new VertexData();d.positions=[-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5];d.uvs=[0,0,1,0,1,1,0,1];d.indices=[0,2,1,0,3,2];d.applyToMesh(m);m.scaling.setAll(size);m.material=glow?this.glowMat:this.shadeMat;m.renderingGroupId=1;m.isPickable=false;m.alwaysSelectAsActiveMesh=true;m.alphaIndex=glow?2:1;return m;
  }
  async load(loader:Loader,low:boolean){
    this.quality=low?'low':'high';const s=this.scene;s.setRenderingAutoClearDepthStencil(2,false);
    Effect.ShadersStore.ftBlobVertexShader='precision highp float;attribute vec3 position;attribute vec2 uv;uniform mat4 worldViewProjection;varying vec2 v;void main(){v=uv*2.-1.;gl_Position=worldViewProjection*vec4(position,1.);}';
    Effect.ShadersStore.ftBlobFragmentShader='precision highp float;varying vec2 v;uniform vec4 col;uniform float ring;void main(){float d=length(v),a=ring>.5?smoothstep(1.,.72,d)*smoothstep(.45,.7,d)+.35*smoothstep(1.,0.,d):pow(smoothstep(1.,.25,d),1.4);gl_FragColor=vec4(col.rgb*col.a*a,col.a*a);}';
    const blob=(n:string,c:number[],ring:number)=>{const m=new ShaderMaterial(n,s,'ftBlob',{attributes:['position','uv'],uniforms:['worldViewProjection','col','ring'],needAlphaBlending:true});m.alphaMode=7;m.disableDepthWrite=true;m.backFaceCulling=false;m.setColor4('col',new Color4(c[0],c[1],c[2],c[3]));m.setFloat('ring',ring);return m;};
    this.shadeMat=blob('golge',[.02,.1,.11,.5],0);this.glowMat=blob('isik',[1,.74,.12,.95],1);
    const [bytes,day]=await Promise.all([loader.bytes('models.bin'),loader.env('day'),this.plates(loader)]);this.envs.day=day;s.environmentTexture=day;this.models=new Models(bytes,s,k=>this.material(k));
    if(!low)this.makeShadow();
    // Tezgâhın üstüne yalnız gölge düşüren görünmez yüzey
    const f=this.floor=new Mesh('yer',s),d=new VertexData();d.positions=[-6,0,-4,6,0,-4,6,0,1.4,-6,0,1.4];d.normals=[0,1,0,0,1,0,0,1,0,0,1,0];d.indices=[0,2,1,0,3,2];d.applyToMesh(f);const b=new BackgroundMaterial('yer',s);b.shadowOnly=true;b.shadowLevel=.55;b.primaryColor=new Color3(.05,.2,.2);b.alpha=1;f.material=b;f.receiveShadows=true;f.renderingGroupId=1;f.isPickable=false;f.alphaIndex=0;f.position.y=.004;f.setEnabled(!low);
    this.makePlate();this.makeDots();
    for(const [p,y] of [['plate',0]] as const)for(const m of this.models.parts(p)){m.parent=this.dish;m.position.y=y;m.renderingGroupId=1;m.receiveShadows=true;this.shadow?.addShadowCaster(m,false);}
    this.food.position.y=.035;this.dishShade=this.blob(2.15);this.bell=this.node('zil',[['bell',0]]);this.jar=this.node('kavanoz',[['jar',0]]);this.jar.getChildMeshes().forEach(m=>{m.alphaIndex=5;});
    this.bellShade=this.blob(1.02);this.jarShade=this.blob(.95);this.bellRing=this.blob(1.2,true);this.bellRing.setEnabled(false);this.resetDish();this.resize();
  }
  private bellShade!:Mesh;private jarShade!:Mesh;private bellRing!:Mesh;/** Zil "çal beni" diye parlar */ bellGlow=0;
  /* ---- levha ---- */
  private sets=new Map<string,Promise<{day:Texture;eve:Texture;mask:Texture}>>();private ready=new Map<string,{day:Texture;eve:Texture;mask:Texture}>();private loader?:Loader;
  private async set(p:Plate){
    const k=p+(this.quality==='low'?'_s':'');let q=this.sets.get(k);if(!q){const l=this.loader??new Loader(this.scene,()=>{});q=Promise.all([l.texture(p+'_day'+k.slice(p.length)),l.texture(p+'_eve'+k.slice(p.length)),l.texture(p+'_mask')]).then(([day,eve,mask])=>({day,eve,mask}));this.sets.set(k,q);}
    const r=await q;this.ready.set(p,r);return r;
  }
  private async plates(l:Loader){this.loader=l;this.measure();await Promise.all([this.set(this.view(true)),this.set(this.view(false))]);this.loader=undefined;}
  private view(outside=this.outside):Plate{return outside?(this.portrait?'outp':'outl'):(this.portrait?'port':'land');}
  private makePlate(){
    const quad=(name:string,y0:number)=>{const m=new Mesh(name,this.scene),d=new VertexData();d.positions=[-1,y0,0,1,y0,0,1,1,0,-1,1,0];d.indices=[0,1,2,0,2,3];d.applyToMesh(m);m.isPickable=false;m.alwaysSelectAsActiveMesh=true;m.renderingGroupId=0;return m;};
    const mat=this.plateMat=new ShaderMaterial('levha',this.scene,'ftPlate',{attributes:['position'],uniforms:['win','dusk','time','dim'],samplers:['day','eve']});mat.disableDepthWrite=true;mat.depthFunction=519;mat.backFaceCulling=false;mat.setFloat('dim',1);this.plate=quad('levha',-1);this.plate.material=mat;
    for(let i=0;i<14;i++){
      const m=new ShaderMaterial('kisi'+i,this.scene,'ftMan',{attributes:['position'],uniforms:['box','win','cell','turn','tint','rows','a','shade','foot'],samplers:['pic','mask'],needAlphaBlending:true});m.alphaMode=7;m.disableDepthWrite=true;m.depthFunction=519;m.backFaceCulling=false;const q=quad('kisi'+i,0);q.material=m;q.alphaIndex=10+i;q.setEnabled(false);this.quads.push({mesh:q,mat:m});
    }
  }
  /** Kişinin poz resmini getirir; henüz inmediyse undefined. */
  private pic(who:number,small:boolean){const k='p_'+WHO[who].id+(small||this.quality==='low'?'_s':''),t=this.pics.get(k);if(t instanceof Promise)return undefined;if(t)return t;const p=new Loader(this.scene,()=>{}).texture(k,true).then(x=>{this.pics.set(k,x);return x;});p.catch(()=>setTimeout(()=>this.pics.delete(k),1500));this.pics.set(k,p);return undefined;}
  /** Sıradaki müşterilerin resimleri önceden iner. */
  async meet(list:readonly number[],small=false){for(const w of list)this.pic(w,small);await Promise.all(list.map(w=>this.pics.get('p_'+WHO[w].id+(small||this.quality==='low'?'_s':''))).map(p=>p instanceof Promise?p.catch(()=>{}):p));}
  /** Artık görünmeyen büyük resimler bellekten atılır. */
  forget(keep:readonly number[]){for(const [k,t] of this.pics)if(!k.endsWith('_s')&&!(t instanceof Promise)&&!keep.some(w=>k==='p_'+WHO[w].id)){t.dispose();this.pics.delete(k);}}
  private drawPeople(){
    const set=this.ready.get(this.view());const l=[...this.people].filter(p=>p.a>.01).sort((a,b)=>b.z-a.z);let i=0;const d=this.dusk*this.dusk*(3-2*this.dusk),warm=this.outside?[1-.05*d,1-.17*d,1-.25*d]:[1-.06*d,1-.2*d,1-.32*d];
    if(set)for(const p of l){
      if(i>=this.quads.length)break;const small=this.outside||p.z>4,t=this.pic(p.who,small)??(small?undefined:this.pic(p.who,true));if(!t)continue;const {mesh,mat}=this.quads[i++],c=this.tan(p.x,p.y,p.z),w=this.win,sx=2/(w.r-w.l),sy=2/(w.t-w.b),k=p.k/c.d,q=p.squash;
      mesh.setEnabled(true);mat.setVector4('box',new Vector4((c.x-w.l)*sx-1,(c.y-PIC.foot*k-w.b)*sy-1,PIC.w/2*k*(1+q*.5)*sx,PIC.h*k*(1-q)*sy));mat.setVector4('win',new Vector4(...(this.rect as [number,number,number,number])));const n=POSES.indexOf(p.pose)/POSES.length,e=.0008;
      mat.setVector4('cell',new Vector4(n+e,0,n+1/POSES.length-e,1));mat.setVector2('turn',{x:Math.sin(p.rot),y:0} as never);mat.setColor3('tint',new Color3(warm[0]*p.dim,warm[1]*p.dim,warm[2]*p.dim));mat.setVector3('rows',(this.outside?new V(p.row<=0?1:0,p.row<=1?1:0,p.row<=2?1:0):new V(1,0,0)));mat.setFloat('a',p.a);mat.setFloat('shade',.5);mat.setFloat('foot',PIC.foot/PIC.h);mat.setTexture('pic',t);mat.setTexture('mask',set.mask);
    }
    for(;i<this.quads.length;i++)this.quads[i].mesh.setEnabled(false);
  }
  /* ---- kamera penceresi ---- */
  private measure(){this.W=this.canvas.clientWidth||innerWidth;this.H=this.canvas.clientHeight||innerHeight;this.portrait=this.W/this.H<1.12;}
  resize(){
    const was=this.portrait;this.measure();const {W,H}=this,a=W/H,low=this.quality==='low',max=low?1280:2560,min=low?720:1440;
    const r=resolution(W,H,Math.min(devicePixelRatio||1,low?1.25:2.25),{maxWidth:a>1?max:min,maxHeight:a>1?min:max,fps:60,shadows:true,particles:0,detail:0});if(this.engine.getRenderWidth()!==r.width||this.engine.getRenderHeight()!==r.height)this.engine.setSize(r.width,r.height);
    const v=VIEW[this.view()],hw=v.w/2;let l:number,b:number,t:number;const fit=(w0:number,h0:number)=>{const w=Math.min(v.w,Math.max(w0,h0*a)),h=w/a;return[w,Math.min(v.t-v.b,h)] as const;};
    let w:number,h:number;
    let mid=0;
    if(this.outside){
      const t0=this.title;[w,h]=this.portrait?fit(.42,.68):t0?fit(.86,.545):fit(.94,.53);b=this.portrait?(t0?-.52:-.47)-Math.max(0,h-.8)*.2:t0?-.405:-.46;b=Math.max(v.b,b);t=Math.min(v.t,b+h);b=t-h;
      mid=this.portrait?.014:-.125;mid=Math.max(w/2-hw,Math.min(hw-w/2,mid));
    }
    else{[w,h]=this.portrait?fit(.468,.74):fit(.965,.545);b=this.portrait?-.475-Math.max(0,h-.8)*.1:-.372-Math.max(0,h-.6)*.25;b=Math.max(v.b,b);t=Math.min(v.t,b+h);b=t-h;}
    l=mid-w/2;this.win={l,r:l+w,b,t};this.rect=[(l+hw)/v.w,(b-v.b)/(v.t-v.b),(l+w+hw)/v.w,(t-v.b)/(v.t-v.b)];
    const c=this.camera,pitch=v.pitch*Math.PI/180,n=c.minZ,f=c.maxZ,W2=this.win;c.position.set(0,v.z,v.y);c.rotation.set(pitch,0,0);const sx=2/(W2.r-W2.l),sy=2/(W2.t-W2.b),z=this.engine.isNDCHalfZRange;
    c.freezeProjectionMatrix(Matrix.FromValues(sx,0,0,0, 0,sy,0,0, -(W2.r+W2.l)*sx/2,-(W2.t+W2.b)*sy/2,z?f/(f-n):(f+n)/(f-n),1, 0,0,z?-n*f/(f-n):-2*n*f/(f-n),0));c.computeWorldMatrix();
    this.pc=Math.cos(pitch);this.ps=Math.sin(pitch);this.placeThings();
    if(this.plateMat){void this.set(this.view()).then(()=>this.showPlate()).catch(()=>{});this.showPlate();}
    if(was!==this.portrait)this.onturn();
  }
  setQuality(q:Quality){
    if(q===this.quality&&!!this.shadow===(q==='high'))return;this.quality=q;const on=q==='high';
    if(on&&!this.shadow)this.makeShadow();else if(!on&&this.shadow){this.shadow.dispose();this.shadow=undefined;}
    for(const [k,m] of this.mats){const c=KIND[k][2];if(c){m.clearCoat.isEnabled=on;m.clearCoat.intensity=c;m.clearCoat.roughness=.12;}}this.resize();
  }
  private makeShadow(){
    const g=this.shadow=new ShadowGenerator(1536,this.sun);g.usePercentageCloserFiltering=true;g.filteringQuality=ShadowGenerator.QUALITY_MEDIUM;g.bias=.0012;g.normalBias=.012;g.setDarkness(.25);
    for(const m of this.scene.meshes)if(m.isEnabled()&&m.renderingGroupId===1&&m.receiveShadows&&m!==this.floor&&!m.name.endsWith('glass'))g.addShadowCaster(m,false);
  }
  onturn=()=>{};private pc=1;private ps=0;
  private showPlate(){const s=this.ready.get(this.view());if(!s||!this.plateMat)return;this.plateMat.setTexture('day',s.day);this.plateMat.setTexture('eve',s.eve);this.plateMat.setVector4('win',new Vector4(...(this.rect as [number,number,number,number])));}
  /** Dünyadaki nokta -> görüntü düzlemi (tanjant) ve uzaklık */
  private tan(x:number,y:number,z:number){const c=this.camera.position,dz=z-c.z,dy=y-c.y,d=dz*this.pc-dy*this.ps;return{x:(x-c.x)/d,y:(dz*this.ps+dy*this.pc)/d,d};}
  /** Dünyadaki nokta ekranda (css piksel); k: orada bir birimin boyu */
  screen(x:number,y:number,z:number){const t=this.tan(x,y,z),w=this.win;return{x:(t.x-w.l)/(w.r-w.l)*this.W,y:(w.t-t.y)/(w.t-w.b)*this.H,k:this.W/(w.r-w.l)/t.d};}
  /** Ekrandaki noktanın, verilen z derinliğindeki dik düzlemde karşılığı */
  world(px:number,py:number,z:number){const w=this.win,tx=w.l+px/this.W*(w.r-w.l),ty=w.t-py/this.H*(w.t-w.b),c=this.camera.position,dy=(ty*this.pc-this.ps),dz=(ty*this.ps+this.pc),k=(z-c.z)/dz;return{x:c.x+tx*k,y:c.y+dy*k};}
  /** Müşterinin başının, kartın altında kalacağı yükseklik ve boy */
  fitPerson(who:number,topPx:number,z:number){
    const head=WHO[who].head,ledge=this.world(this.W/2,this.screen(0,.2,2).y,z).y,small=Math.max(0,2.5-head)*.42,top=Math.min(this.world(this.W/2,topPx,z).y,this.portrait?3.6:2.62)-small,k=Math.max(this.portrait?1.36:1.12,(top-ledge)/(head-.3));return{k,y:top-head*k};
  }
  /* ---- tezgâh düzeni ---- */
  bellAt(){return this.portrait?{x:1.46,z:-.12,k:1.12}:{x:1.85,z:-.35,k:1.2};}
  jarAt(){return this.portrait?{x:-1.5,z:.42,k:1}:{x:-1.85,z:.3,k:1.12};}
  spots(n:number):{x:number;z:number;k:number}[]{
    if(!this.portrait){const g=n>6?.83:n>5?.92:n>3?1.0:1.52,k=n>6?1:n>3?1.08:1;return Array.from({length:n},(_,i)=>({x:(i-(n-1)/2)*g,z:n===3?-2.2:-2.12,k}));}
    if(n===3)return [-1.03,0,1.03].map(x=>({x,z:-1.95,k:.72}));const top=Math.floor(n/2),row=(m:number,z:number,g:number,k:number)=>Array.from({length:m},(_,i)=>({x:(i-(m-1)/2)*g,z,k}));
    return n===7?[...row(3,-1.36,.92,1.02).map(s=>({...s,x:s.x+.1})),...row(4,-2.48,.79,1)]:[...row(top,-1.36,.98,1.08),...row(n-top,-2.48,.95,1.1)];
  }
  private placeThings(){
    if(!this.bell)return;const b=this.bellAt(),j=this.jarAt();this.bell.position.set(b.x,0,b.z);this.bell.scaling.setAll(b.k);this.jar.position.set(j.x,0,j.z);this.jar.scaling.setAll(j.k);this.bellShade.position.set(b.x+.05,.006,b.z+.03);this.bellRing.position.set(b.x,.012,b.z);this.jarShade.position.set(j.x+.05,.006,j.z+.04);
    const live=this.tubs.filter(t=>t.to),s=this.spots(live.length);live.forEach((t,i)=>{t.x=s[i].x;t.z=s[i].z;t.k=s[i].k;});
    const on=!this.outside;for(const n of [this.bell,this.jar,this.dish])n.setEnabled(on);for(const m of [this.bellShade,this.jarShade,this.dishShade,...this.tubs.map(t=>t.shade)])m.setEnabled(on);for(const t of this.tubs)t.node.setEnabled(on);this.floor.setEnabled(on&&this.quality==='high');for(const c of this.coins)c.node.setEnabled(on);
  }
  go(outside:boolean,title=false){this.outside=outside;this.title=title;this.resize();}
  /** Küvetleri değiştirir: eskiler tezgâhın altına iner, yeniler sırayla çıkar. */
  serve(ids:readonly string[],kind:'base'|'topping'|'drink'){
    if(this.tubs.filter(t=>t.to).map(t=>t.id).join()===ids.join())return false;
    for(const t of this.tubs)t.to=0;const s=this.spots(ids.length);
    ids.forEach((id,i)=>{
      const parts:[string,number][]=kind==='topping'?[['tub',0],['heap_'+id,0]]:kind==='drink'?[['d_'+(id==='fruit-juice'?'juice':id),0]]:[['tray',0],...(id==='hamburger'?[['bun_bottom',.035],['patty',.22],['bun_top',.39]]:id==='sandwich'?[['bread',.035],['bread',.17]]:[['pancakes',.035]]) as [string,number][]];
      const node=this.node('kap_'+id,parts),big=kind==='drink'?1.2:kind==='base'?.98:1;for(const m of node.getChildMeshes())if(m.name.endsWith('glass'))m.alphaIndex=6;
      if(kind==='base'&&id==='sandwich')node.getChildMeshes().filter(m=>m.position.y>.1).forEach(m=>{m.rotation.y=.35;});
      const t:Tub={id,...s[i],node,show:0,to:1,wait:.05+i*.06,press:0,glow:0,lift:big,shade:this.blob(kind==='topping'?1.12:kind==='drink'?.78:1.85)};node.setEnabled(false);t.shade.setEnabled(false);this.tubs.push(t);// Sırası gelene kadar görünmez; yoksa bir an tabağın üstünde durur.
    });
    return true;
  }
  tub(id:string){return this.tubs.find(t=>t.id===id&&t.to);}
  /** Ekrandaki noktada hangi kap var? */
  tubAt(x:number,y:number){let best:Tub|undefined,d=1;for(const t of this.tubs){if(!t.to)continue;const c=this.screen(t.x,.2,t.z),w=Math.max(30,TUB_W*.56*t.k*c.k*(this.tubs.filter(q=>q.to).length===3?1.5:1)),q=Math.max(Math.abs(x-c.x)/w,Math.abs(y-c.y)/(w*1.02));if(q<d){d=q;best=t;}}return best;}
  bellHit(x:number,y:number){const b=this.bellAt(),c=this.screen(b.x,.2,b.z);return Math.hypot(x-c.x,y-c.y)<Math.max(34,.46*b.k*c.k);}
  /* ---- yemek ---- */
  resetDish(){for(const p of this.stack)this.drop(p.node);this.stack=[];this.drop(this.baseNode);this.drop(this.capNode);this.drop(this.drinkNode);this.baseNode=this.capNode=this.drinkNode=undefined;this.base=undefined;this.capped=false;this.drink='';this.dish.position.set(0,PLATE_Y,0);this.dish.scaling.setAll(1);this.dish.rotation.set(0,0,0);this.food.scaling.setAll(1);this.squash=this.sv=0;}
  private baseDrop=0;private baseV=0;private capY=0;private capV=0;private capping=false;private onland?:()=>void;
  putBase(b:Base,from?:Tub){this.base=b;this.baseNode=this.node('taban',BASE[b].parts,this.food);this.baseDrop=this.calm?0:1.5;this.baseV=0;if(from)from.press=1;}
  /** Hazır yemek: her şey yerinde durur. */
  fill(b:Base,items:readonly Topping[]){this.putBase(b);this.baseDrop=0;for(const i of items)this.add(i,{x:0,y:1,z:0});for(const p of this.stack){p.mode='rest';p.x=p.tx;p.y=p.ty;p.z=p.tz;p.rot=p.tr;p.tilt=0;}}
  takeBase(){this.drop(this.baseNode);this.baseNode=undefined;this.base=undefined;}
  /** Malzemelerin oturacağı yerler yeniden hesaplanır (biri alınınca üsttekiler iner). */
  settle(){
    if(!this.base)return;let y=BASE[this.base].top,slot=0,pool=0;const sweet=this.base==='pancake',n=this.stack.filter(p=>p.id!=='honey').length;
    this.stack.forEach((p,i)=>{
      if(sweet){
        if(p.id==='honey'){p.tx=p.tz=0;p.ty=y+.014*pool;p.tr=pool*2.2;pool++;return;}
        const up=slot>=RING.length,[x,z]=RING[slot%RING.length],k=n<=1?0:n===2?.72:1;p.tx=(n<=1?0:up?x*.45:x)*k;p.tz=(n<=1?-.05:up?z*.45:z)*k;p.ty=y+(up?.24:0)+(p.id==='chocolate'?.0:.0);p.tr=p.id==='banana'?x*1.6+(slot%2?.25:-.25):p.id==='strawberry'?x*1.1:p.id==='chocolate'?x*1.4+.2:slot*1.9;slot++;
      }else{const a=i*2.4+1;p.tx=Math.cos(a)*.045;p.tz=Math.sin(a)*.035;p.ty=y;p.tr=p.id==='mushroom'||p.id==='cheese'?((i*37)%7-3)*.09+(p.id==='cheese'?.785*0+.12:0):i*2.1;y+=THICK[p.id];}
    });
  }
  height(){if(!this.base)return 0;return BASE[this.base].top+(this.base==='pancake'?(this.stack.length?.32:0):this.stack.reduce((s,p)=>s+THICK[p.id],0));}
  /** Malzeme kaptan ya da parmaktan uçup yığına düşer. */
  add(id:Topping,from:{x:number;y:number;z:number},drag=false){
    const node=this.node('parca_'+id,[[id,0]],this.food),p:Piece={id,node,mode:drag?'drag':'fly',x:from.x,y:from.y-FOOD_Y,z:from.z,vy:0,rot:rnd(-1,1),spin:0,tilt:.5,tx:0,ty:0,tz:0,tr:0,t:0,from:[from.x,from.y-FOOD_Y,from.z],shake:0,squash:0,sv:0,bad:false};
    this.stack.push(p);this.settle();if(this.calm&&!drag){p.mode='rest';p.x=p.tx;p.y=p.ty;p.z=p.tz;p.rot=p.tr;p.tilt=0;}return p;
  }
  /** Sürüklenen parça bırakıldı. */
  release(p:Piece){p.from=[p.x,p.y,p.z];p.t=.35;p.mode='fly';this.settle();}
  take(p:Piece){const i=this.stack.indexOf(p);if(i>=0)this.stack.splice(i,1);this.settle();return p;}
  /** Yığından alınan parça kabına (yoksa sağa) uçup kaybolur. */
  async away(p:Piece){const t=this.tub(p.id),a=[p.x,p.y,p.z],b=t?[t.x,.25,t.z]:[2.6,1,-1.5];await this.tween(.34,k=>{p.node.position.set(a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k+Math.sin(k*Math.PI)*.75,a[2]+(b[2]-a[2])*k);p.node.rotation.set(k*2,p.rot+k*3,0);p.node.scaling.setAll(1-.55*k*k);});if(t)t.press=.6;this.drop(p.node);}
  /** Ekrandaki noktada yığının hangi parçası var? Üstteki önce gelir. */
  pieceAt(x:number,y:number){
    let best:Piece|undefined,d=1e9;for(const p of this.stack){if(p.mode!=='rest')continue;const flat=THICK[p.id]>0,w=this.dish.position,c=this.screen(w.x+p.x,FOOD_Y+p.y+(flat?THICK[p.id]*.5:.12),w.z+p.z-(flat?.45:.05)),rx=(flat?.72:.24)*c.k,ry=(flat?.1:.24)*c.k,q=Math.hypot(Math.max(0,Math.abs(x-c.x)-rx),Math.max(0,Math.abs(y-c.y)-ry))*4+Math.hypot(x-c.x,y-c.y)*(flat?.0:1)+Math.abs(y-c.y);if(q<d&&Math.abs(x-c.x)<rx+14&&Math.abs(y-c.y)<ry+18){d=q;best=p;}}
    if(best)return best;const top=this.stack[this.stack.length-1];if(top&&THICK[top.id]&&top.mode==='rest'){const c=this.screen(top.x,FOOD_Y+top.y+THICK[top.id],top.z);if(Math.hypot((x-c.x)/(.62*c.k),(y-c.y)/(.3*c.k))<1)return top;}return undefined;
  }
  /** Tahtanın üstü: bırakma alanı ve müşteri dışındaki dokunuşlar için */
  overBoard(x:number,y:number){const c=this.screen(0,.35+this.height()*.4,0);return Math.abs(x-c.x)<1.25*c.k&&y>c.y-(1.15+this.height()*.5)*c.k&&y<c.y+.75*c.k;}
  /** Üst ekmek (pankekte küçük bayrak) düşer. */
  cap(){if(!this.base)return Promise.resolve();const b=BASE[this.base];this.capNode=this.node('kapak',[[b.cap,0]],this.food);this.capped=true;this.capY=this.height()+(this.calm?0:1.5);this.capV=0;this.capping=true;return new Promise<void>(ok=>{this.onland=ok;setTimeout(ok,900);});}
  async uncap(){const c=this.capNode;if(!c)return;this.capNode=undefined;this.capped=false;const y=c.position.y;await this.tween(.4,k=>{c.position.set(k*1.6,y+Math.sin(k*2.6)*.9,-.3*k);c.rotation.z=-k*3;c.scaling.setAll(1-.7*k*k);});this.drop(c);}
  putDrink(id:string,from:Tub){this.drop(this.drinkNode);this.drink=id;const n=this.drinkNode=this.node('icecek',[['d_'+(id==='fruit-juice'?'juice':id),0]],this.food);const a=[from.x,0,from.z];from.press=1;void this.tween(.42,k=>{n.position.set(a[0]*(1-k),Math.sin(k*Math.PI)*1.0,a[2]*(1-k));n.scaling.setAll(1.2+.12*k);n.rotation.y=k*6.283;}).then(()=>{if(n===this.drinkNode){this.kick(.7);this.landed('drink');}});}
  takeDrink(){this.drop(this.drinkNode);this.drinkNode=undefined;this.drink='';}
  shakeDrink(){const n=this.drinkNode;if(n)void this.tween(.7,k=>{n.rotation.z=Math.sin(k*28)*(1-k)*.22;});}
  landed=(_:string)=>{};
  kick(v:number){this.sv+=this.calm?0:v*1.6;}
  /** Tabak müşteriye gider. */
  async give(x:number,y:number,z:number){const p=this.dish.position,a=p.clone();await this.tween(.62,k=>{p.set(a.x+(x-a.x)*k,a.y+(y-a.y)*k+Math.sin(k*Math.PI)*.5,a.z+(z-a.z)*k);this.dish.scaling.setAll(1-.2*k);});}
  /** Bir ısırık: yemek küçülür. */
  async bite(left:number){const s=this.food.scaling.x;await this.tween(.16,k=>this.food.scaling.setAll(s+(left-s)*k));if(left<=.02)this.food.scaling.setAll(.001);}
  async dishAway(){const p=this.dish.position,a=p.clone();await this.tween(.4,k=>{p.y=a.y-k*.35;this.dish.scaling.setAll(Math.max(.001,.8*(1-k)));});}
  async newDish(){this.resetDish();await this.slideDish();}
  /** Tabak tezgâhın solundan kayarak gelir. */
  async slideDish(){const p=this.dish.position;await this.tween(.45,k=>{p.x=-4.2*(1-k)*(1-k);this.dish.rotation.y=-3*(1-k);});}
  /* ---- zil, kavanoz ---- */
  ring(){this.bellV=this.calm?2:7;}
  coin(gold:boolean){
    const n=this.coins.length,layer=Math.floor(n/3),a=n*2.094+layer*.9,j=this.jarAt(),node=this.node('para',[[gold?'coin':'coin_silver',0]]);node.scaling.setAll(j.k*.98);node.rotation.set(rnd(-.18,.18),rnd(0,6),rnd(-.18,.18));node.setEnabled(!this.outside);
    this.coins.push({node,x:Math.cos(a)*.115,z:Math.sin(a)*.115,y:this.calm?0:2.2,v:0,to:.05+layer*.078+(n%3)*.012});
  }
  noCoins(){for(const c of this.coins)this.drop(c.node);this.coins=[];}
  /* ---- parçacıklar: ekran yerinde (css piksel) ---- */
  private makeDots(){
    const s=this.scene,t=new DynamicTexture('parca',{width:384,height:64},s,false),g=t.getContext() as CanvasRenderingContext2D;g.clearRect(0,0,384,64);g.fillStyle='#fff';
    g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?13:29;g.lineTo(32+Math.cos(a)*r,33+Math.sin(a)*r);}g.closePath();g.fill();g.beginPath();g.arc(96,32,26,0,7);g.fill();
    for(const [x,k] of [[160,1],[352,2.2]]){const q=g.createRadialGradient(x,32,0,x,32,31);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.5,`rgba(255,255,255,${.5/k})`);q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(x-32,0,64,64);}
    g.fillStyle='#fff';g.beginPath();g.moveTo(224,56);g.bezierCurveTo(190,34,198,8,212,8);g.bezierCurveTo(219,8,224,14,224,19);g.bezierCurveTo(224,14,229,8,236,8);g.bezierCurveTo(250,8,258,34,224,56);g.fill();g.fillRect(270,18,36,28);t.update(true);t.wrapU=t.wrapV=0;
    const m=this.dotMesh=new Mesh('parcaciklar',s),ix:number[]=[];for(let i=0;i<MAX;i++)ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3);m.setVerticesData(VertexBuffer.PositionKind,this.dp,true);m.setVerticesData(VertexBuffer.UVKind,this.du,true);m.setVerticesData(VertexBuffer.ColorKind,this.dc,true);m.setIndices(ix);m.alwaysSelectAsActiveMesh=true;m.isPickable=false;m.renderingGroupId=2;
    const q=new ShaderMaterial('parcaciklar',s,'ftDot',{attributes:['position','uv','color'],samplers:['pic'],needAlphaBlending:true});q.alphaMode=7;q.disableDepthWrite=true;q.depthFunction=519;q.backFaceCulling=false;q.setTexture('pic',t);m.material=q;
  }
  dot(d:Partial<Dot>&{x:number;y:number}){if(this.dots.length>=MAX)this.dots.shift();this.dots.push({vx:0,vy:0,g:0,r:8,grow:0,rot:0,vr:0,life:1,age:0,kind:KINDS.dot,c:[1,1,1],a:1,...d});}
  burst(x:number,y:number,n:number,kind:number,colors:readonly (readonly number[])[],k=1){if(this.calm)n=Math.ceil(n/4);const u=Math.min(this.W,this.H)/390*(this.W>this.H?1.0:1);for(let i=0;i<n;i++){const a=rnd(0,6.283),v=rnd(60,230)*k*u;this.dot({x:x+Math.cos(a)*8,y:y+Math.sin(a)*8,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120*k*u,g:430*u*k,r:rnd(5,11)*u*Math.sqrt(k),rot:a,vr:rnd(-6,6),life:rnd(.5,1.1),kind,c:colors[i%colors.length]});}}
  puff(x:number,y:number,n:number,c:readonly number[],size=1){if(this.calm)return;const u=Math.min(this.W,this.H)/390;for(let i=0;i<n;i++){const a=rnd(0,6.283);this.dot({x:x+Math.cos(a)*14*u*size,y:y+Math.sin(a)*5*u*size,vx:Math.cos(a)*rnd(30,90)*u*size,vy:Math.sin(a)*12*u-10*u,r:rnd(9,17)*u*size,grow:18*u,life:rnd(.35,.7),kind:KINDS.puff,c,a:.55});}}
  private drawDots(dt:number){
    const W=this.W,H=this.H;let n=0;for(let i=this.dots.length-1;i>=0;i--){const d=this.dots[i];d.age+=dt;if(d.age>d.life){this.dots.splice(i,1);continue;}d.vy+=d.g*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.r+=d.grow*dt;d.rot+=d.vr*dt;}
    for(const d of this.dots){
      const f=d.age/d.life,a=d.a*(f>.7?(1-f)/.3:1),flip=d.kind===KINDS.paper?Math.cos(d.age*7+d.rot):1,s=Math.sin(d.rot),c=Math.cos(d.rot),o=n*12,u=d.kind/6;
      for(let k=0;k<4;k++){const qx=(k===0||k===3?-1:1)*d.r,qy=(k<2?-1:1)*d.r*flip,x=(d.x+qx*c-qy*s)/W*2-1,y=1-(d.y+qx*s+qy*c)/H*2;this.dp[o+k*3]=x;this.dp[o+k*3+1]=y;this.dp[o+k*3+2]=0;this.du[n*8+k*2]=u+(k===0||k===3?.004:1/6-.004);this.du[n*8+k*2+1]=k<2?.02:.98;const e=n*16+k*4;this.dc[e]=d.c[0];this.dc[e+1]=d.c[1];this.dc[e+2]=d.c[2];this.dc[e+3]=d.kind===KINDS.glow?-a:a;}n++;
    }
    this.dotMesh.setEnabled(n>0);if(n){this.dp.fill(0,n*12);this.dotMesh.updateVerticesData(VertexBuffer.PositionKind,this.dp);this.dotMesh.updateVerticesData(VertexBuffer.UVKind,this.du);this.dotMesh.updateVerticesData(VertexBuffer.ColorKind,this.dc);}
  }
  /* ---- kare ---- */
  private tweens=new Set<(dt:number)=>void>();speed=1;
  tween(sec:number,f:(k:number)=>void,ease=(k:number)=>k<.5?2*k*k:1-2*(1-k)*(1-k)){return new Promise<void>(ok=>{let t=0;const g=(dt:number)=>{t+=dt;const k=Math.min(1,this.calm?1:t/sec);f(ease(k));if(k>=1){this.tweens.delete(g);ok();}};this.tweens.add(g);});}
  stopAll(){this.tweens.clear();this.dots=[];for(const p of this.stack)p.shake=0;}
  step(dt:number){
    dt*=this.speed;this.time+=dt;for(const f of [...this.tweens])f(dt);
    if(!this.outside){
      // Yığın: yay gibi ezilir, parçalar düşer.
      const n=Math.max(1,Math.ceil(dt/.012)),h=dt/n;
      for(let i=0;i<n;i++){
        this.sv+=(-this.squash*420-this.sv*17)*h;this.squash+=this.sv*h;
        if(this.baseNode&&(this.baseDrop>0||this.baseV)){this.baseV-=16*h;this.baseDrop+=this.baseV*h;if(this.baseDrop<=0){this.baseDrop=0;this.baseV=0;this.kick(.9);this.landed('base');}}
        if(this.capNode&&this.capping){const to=this.height();this.capV-=17*h;this.capY+=this.capV*h;if(this.capY<=to){this.capY=to;this.capV=0;this.capping=false;this.kick(1.5);this.landed('cap');const f=this.onland;this.onland=undefined;f?.();}}
        for(const p of this.stack)this.move(p,h);
      }
      const q=Math.max(-.12,Math.min(.24,this.squash)),keep=this.food.scaling.x;this.food.scaling.y=keep*(1-q);this.food.scaling.z=this.food.scaling.x;
      if(this.baseNode){this.baseNode.position.y=this.baseDrop;const w=1+q*.35;this.baseNode.scaling.set(w,1,w);}if(this.capNode){this.capNode.position.set(0,this.capY-(this.base==='pancake'?.32:0)*(this.stack.length?1:0),0);if(this.capping)this.capNode.rotation.x=.12;else this.capNode.rotation.x*=.8;}
      for(const p of this.stack){const s=Math.sin(this.time*31+p.tx*40)*p.shake;p.node.position.set(p.x+s*.12,p.y+(p.bad?.03+.03*Math.sin(this.time*7):0),p.z);p.node.rotation.set(p.tilt,p.rot+s*.25,s*.12);const k=1+p.squash*.6;p.node.scaling.set(k,1-p.squash,k);p.shake=Math.max(0,p.shake-dt*.9);}
      const dp=this.dish.position;this.dishShade.position.set(dp.x+.05,.075,dp.z+.04);this.dishShade.setEnabled(dp.y<.3&&Math.abs(dp.x)<5);
      for(let i=this.tubs.length-1;i>=0;i--){
        const t=this.tubs[i];if(t.wait>0&&t.to){t.wait-=dt;continue;}if(!t.node.isEnabled())t.node.setEnabled(true);t.show+=((t.to-t.show)*(1-Math.pow(t.to?.0004:.00001,dt)))||0;if(!t.to&&t.show<.04){this.drop(t.node);t.shade.dispose();this.tubs.splice(i,1);continue;}
        t.press*=Math.pow(.004,dt);const up=t.to?Math.sin(Math.min(1,t.show)*Math.PI*.5)+Math.sin(t.show*Math.PI)*.18:t.show,g=t.glow>0?.5+.5*Math.sin(this.time*5):0,k=t.k*t.lift;t.node.position.set(t.x,(up-1)*1.1+g*t.glow*.07,t.z);t.node.scaling.set(k*(1+t.press*.05),k*(1-t.press*.16),k*(1+t.press*.05));t.node.rotation.y=0;t.shade.position.set(t.x+.04,.005,t.z+.03);t.shade.visibility=1;t.shade.setEnabled(up>.8);t.shade.scaling.x=1.0*t.shade.scaling.z*1.0;
      }
      let r=0;for(const t of this.tubs)if(t.glow>0&&t.show>.8){const m=this.rings[r]??(this.rings[r]=this.blob(1,true));const s=1.75+.12*Math.sin(this.time*5);m.scaling.set(s,1,s*.95);m.position.set(t.x,.012,t.z);m.setEnabled(true);r++;}for(;r<this.rings.length;r++)this.rings[r].setEnabled(false);
      for(let i=0;i<n;i++){this.bellV+=(-this.bellTop*300-this.bellV*9)*h;this.bellTop+=this.bellV*h;}const e=this.bellGlow*(.5+.5*Math.sin(this.time*4));this.bell.rotation.z=this.bellTop*.35;this.bell.position.y=e*.05;this.bellRing.setEnabled(this.bellGlow>0);const bs=1.35+.15*e;this.bellRing.scaling.set(bs,1,bs);
      const j=this.jarAt();for(const c of this.coins){if(c.y>c.to||c.v){c.v-=13*dt;c.y+=c.v*dt;if(c.y<c.to){c.y=c.to;c.v=c.v<-1.2?-c.v*.28:0;if(c.v===0)c.v=0;}}c.node.position.set(j.x+c.x*j.k,c.y*j.k+.0,j.z+c.z*j.k);}
    }else{for(const r of this.rings)r.setEnabled(false);this.bellRing?.setEnabled(false);}
    if(this.plateMat){this.plateMat.setFloat('dusk',this.dusk);this.plateMat.setFloat('time',this.calm?0:this.time);this.drawPeople();this.drawDots(dt);}
    const d=this.dusk;this.sun.intensity=3.1-1.9*d;this.sun.diffuse.set(1,.95-.24*d,.86-.42*d);this.scene.environmentIntensity=.92-.12*d;this.scene.imageProcessingConfiguration.exposure=1;
  }
  private move(p:Piece,h:number){
    p.sv+=(-p.squash*380-p.sv*16)*h;p.squash+=p.sv*h;
    if(p.mode==='rest'){
      if(p.y>p.ty+.0005||p.vy){p.vy-=15*h;p.y+=p.vy*h;if(p.y<=p.ty){const v=-p.vy;p.y=p.ty;p.vy=v>1.1?v*.22:0;if(v>1.1)p.sv+=v*.5;}}else p.y=Math.max(p.ty,p.y);
      const k=1-Math.pow(1e-5,h);p.x+=(p.tx-p.x)*k;p.z+=(p.tz-p.z)*k;p.rot+=(p.tr-p.rot)*k;p.tilt*=1-k;return;
    }
    if(p.mode==='drag'){p.tilt+=(.35-p.tilt)*Math.min(1,h*8);return;}
    // Uçuş: kaptan tahtanın üstüne yay çizer, son kısımda düşer.
    p.t=Math.min(1,p.t+h/.36);const k=p.t,e=1-(1-k)*(1-k),top=p.ty+.55,[a,b,c]=p.from;p.x=a+(p.tx-a)*e;p.z=c+(p.tz-c)*e;p.y=b+(top-b)*e+Math.sin(k*Math.PI)*.55;p.tilt=(1-k)*2.4;p.rot=p.tr+(1-k)*3;
    if(k>=1){p.mode='rest';p.vy=-2.6;p.tilt=0;const v=()=>{if(p.vy>-.01||p.y<=p.ty+.001){this.kick(.75);this.landed(p.id);}else requestAnimationFrame(v);};requestAnimationFrame(v);}
  }
  render(){this.scene.render();}
  /** Öbür ışık ve kalite dosyaları arka planda iner. */
  async evening(){try{const l=new Loader(this.scene,()=>{});this.envs.eve=await l.env('eve');}catch{/* gündüz yansıması yeter */}}
  useEnv(){const e=this.dusk>.75&&this.envs.eve?this.envs.eve:this.envs.day;if(e&&this.scene.environmentTexture!==e)this.scene.environmentTexture=e;}
}
