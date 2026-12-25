/**
 * Görüntü: Blender'da çekilmiş liman (levha) üstünde gerçek zamanlı oyuncaklar, araçlar ve vinç (Babylon.js).
 * Kamera durur; levha ile modeller aynı kamerayı ve güneşi kullanır (scene.json). Koordinatlar Blender gibidir: x sağa, y uzağa, z yukarı; Babylon'a (x,z,y) olarak verilir.
 * Doku ve sahne ışığı yoktur: modellerin ışığını, parlamasını ve desenini tek gölgelendirici hesaplar; yerdeki gölge küçük bir resme çizilip yumuşatılır.
 */
import {Engine} from '@babylonjs/core/Engines/engine';
import {Scene} from '@babylonjs/core/scene';
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer';
import {ShaderMaterial} from '@babylonjs/core/Materials/shaderMaterial';
import {Effect} from '@babylonjs/core/Materials/effect';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {RenderTargetTexture} from '@babylonjs/core/Materials/Textures/renderTargetTexture';
import {Matrix,Vector3,Vector4} from '@babylonjs/core/Maths/math.vector';
import {Color4} from '@babylonjs/core/Maths/math.color';
import '@babylonjs/core/Engines/Extensions/engine.dynamicBuffer';
import type {Colour,Look} from './rules';
import S from './scene.json';
import {LAYOUTS,project,type Layout,type Name,type Win} from './layout';

export type P3=[number,number,number];
interface Geo{pos:Float32Array;nrm:Float32Array;col:Uint8Array;mat:Uint8Array;idx:number[]|Uint16Array;lo:number[];sz:number[]}
const lin=(h:string)=>[1,3,5].map(i=>{const v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}) as P3;
export const PAINT=Object.fromEntries(Object.entries(S.paint).map(([k,v])=>[k,lin(v)])) as Record<Colour,P3>;
const rad=Math.PI/180,mix=(a:number,b:number,k:number)=>a+(b-a)*k;
const toSun=(tilt:number,turn:number):P3=>[Math.sin(tilt*rad)*Math.cos(turn*rad),Math.sin(tilt*rad)*Math.sin(turn*rad),Math.cos(tilt*rad)];
/** Gündüz ve akşam ışığı: güneş, gök, yer yansıması, ufuk */
const DAY={sun:toSun(S.sun[0],S.sun[1]),light:[1.08,1.0,.88],sky:[.58,.70,.93],low:[.50,.47,.42],rim:[.95,.98,1.02]},DUSK={sun:toSun(58,205),light:[.86,.50,.28],sky:[.40,.33,.52],low:[.36,.25,.22],rim:[1.1,.62,.42]};

const HEAD='precision highp float;';
Effect.ShadersStore.toyVertexShader=HEAD+`attribute vec3 position,normal;attribute vec4 color,surf;uniform mat4 world,viewProjection;varying vec3 vP,vN,vO,vW;varying vec4 vC,vS;
void main(){vP=position;vO=normal;vN=mat3(world)*normal;vec4 w=world*vec4(position,1.);vW=w.xyz;vC=color;vS=surf;gl_Position=viewProjection*w;}`;
Effect.ShadersStore.toyFragmentShader=HEAD+`varying vec3 vP,vN,vO,vW;varying vec4 vC,vS;uniform vec3 paint,eye,sun,light,sky,low,rim,glow;uniform float look,soft,floorY,box;
float edge(float d,float w){return smoothstep(-w,w,d);}
float pattern(){
 if(look<1.5){float s=vP.y+vP.x*(box>.5?.62:.42),f=abs(fract(s*(box>.5?2.55:2.75)+.12)-.5);return edge(.235-f,soft*2.6);}
 if(box<.5){vec3 n=normalize(vP-vec3(0.,.5,0.));float a=.5257,b=.8507,m=0.;m=max(m,abs(dot(n,vec3(0.,a,b))));m=max(m,abs(dot(n,vec3(0.,-a,b))));m=max(m,abs(dot(n,vec3(a,b,0.))));m=max(m,abs(dot(n,vec3(-a,b,0.))));m=max(m,abs(dot(n,vec3(b,0.,a))));m=max(m,abs(dot(n,vec3(-b,0.,a))));return edge(m-.952,soft*1.3);}
 vec3 q=abs(vO);vec2 p=q.y>q.x&&q.y>q.z?vP.xz:q.x>q.z?vP.zy:vP.xy;p=p*2.35+vec2(.5,.12);float r=floor(p.y);p.x+=mod(r,2.)*.5;return edge(.27-length(fract(p)-.5),soft*2.4);}
vec3 tone(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
void main(){
 if(vW.y<floorY)discard;
 vec3 n=normalize(vN),v=normalize(eye-vW),base=vC.rgb*vC.rgb;float ao=vS.x,rough=vS.y,metal=vS.z,coat=vS.w;
 if(vC.a>.5){base=paint;if(look>.5)base=mix(base,vec3(.93,.92,.88),pattern());}
 float nl=max(dot(n,sun),0.),nv=max(dot(n,v),0.);ao=ao*ao*.45+ao*.55;
 vec3 amb=mix(low,sky,n.y*.5+.5)*ao,c=base*(1.-metal)*(light*nl*mix(ao,1.,.55)+amb);
 vec3 r=reflect(-v,n);float w=.05+rough*.7;vec3 e=mix(low*.9,mix(rim,sky*1.05,smoothstep(.0,.75,r.y)),smoothstep(-w,w,r.y+.02));
 float f=.04+.96*pow(1.-nv,5.),s=max(dot(r,sun),0.),hot=pow(s,mix(260.,10.,rough))*mix(7.,.5,rough);float gloss=max(coat*.95,(1.-rough)*.6);
 c+=(e*ao*f*gloss+light*hot*f*3.*gloss)*(1.-metal)+metal*base*(e*ao+light*hot*.5);
 c+=glow*(.35+.9*pow(1.-nv,1.6));
 gl_FragColor=vec4(pow(tone(c),vec3(1./2.2)),1.);}`;
/** Yere düşen gölge: bütün köşeler güneş yönünde yere bastırılır. */
Effect.ShadersStore.dropVertexShader=HEAD+`attribute vec3 position;uniform mat4 world;uniform vec3 sun;uniform vec4 rect;void main(){vec3 w=(world*vec4(position,1.)).xyz;w.y=max(w.y,0.);vec2 g=w.xz-sun.xz/sun.y*w.y;gl_Position=vec4((g-rect.xy)/rect.zw*2.-1.,.5,1.);}`;
Effect.ShadersStore.dropFragmentShader=HEAD+'uniform float air;void main(){gl_FragColor=vec4(1.-air,air,0.,1.);}';
Effect.ShadersStore.floorVertexShader=HEAD+'attribute vec3 position;uniform mat4 world,viewProjection;varying vec2 g;void main(){vec4 w=world*vec4(position,1.);g=w.xz;gl_Position=viewProjection*w;}';
Effect.ShadersStore.floorFragmentShader=HEAD+`varying vec2 g;uniform sampler2D drop;uniform vec4 rect;uniform vec3 shade;
float near(vec2 o){return texture2D(drop,(g+o-rect.xy)/rect.zw).r;}float far(vec2 o){return texture2D(drop,(g+o-rect.xy)/rect.zw).g;}
void main(){float a=near(vec2(0.))*2.,b=far(vec2(0.));for(int i=0;i<8;i++){float t=float(i)*.7854;vec2 d=vec2(cos(t),sin(t));a+=near(d*(mod(float(i),2.)<.5?.05:.1));b+=far(d*.13)+far(d.yx*.27);}
 a/=10.;b/=17.;gl_FragColor=vec4(mix(vec3(1.),shade,max(a,b*.9)),1.);}`;
/** Eşyanın hemen altındaki koyuluk */
Effect.ShadersStore.quadVertexShader=HEAD+'attribute vec3 position;attribute vec2 uv;uniform mat4 world,viewProjection;varying vec2 v;void main(){v=uv;gl_Position=viewProjection*world*vec4(position,1.);}';
Effect.ShadersStore.blobFragmentShader=HEAD+'varying vec2 v;uniform float dark;void main(){float d=length(v-.5)*2.,k=1.-smoothstep(.25,1.,d);gl_FragColor=vec4(vec3(1.-dark*k),1.);}';
Effect.ShadersStore.ringFragmentShader=HEAD+`varying vec2 v;uniform vec3 tint;uniform float time,power,soft;void main(){vec2 p=(v-.5)*2.;float d=length(p),a=atan(p.y,p.x);
 float line=smoothstep(.075+soft,.05,abs(d-.84)),dash=smoothstep(.18,.3,abs(fract(a*1.2732+time*.18)-.5)),disc=(1.-smoothstep(.2,.8,d))*.34+smoothstep(.45,.8,d)*(1.-step(.8,d))*.16,edge_=smoothstep(.14,.0,abs(d-.84))*.28;float k=max(line*dash,max(disc,edge_))*power;gl_FragColor=vec4(tint,k);}`;
Effect.ShadersStore.picFragmentShader=HEAD+'varying vec2 v;uniform sampler2D pic;uniform vec4 cell;uniform vec3 tint;void main(){vec4 c=texture2D(pic,cell.xy+v*cell.zw);if(c.a<.02)discard;gl_FragColor=vec4(c.rgb*tint,c.a);}';
Effect.ShadersStore.plateVertexShader=HEAD+'attribute vec3 position;uniform vec4 win;varying vec2 t;void main(){t=mix(win.xy,win.zw,position.xy*.5+.5);gl_Position=vec4(position.xy,.99999,1.);}';
/** Levha: gündüz ile akşam karışır; denizde küçük kıpırtı ve ışıltı vardır. */
Effect.ShadersStore.plateFragmentShader=HEAD+`varying vec2 t;uniform sampler2D day,dusk,sea;uniform vec4 span,cam;uniform float evening,time,has,move;
float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){vec2 q=(t-span.xy)/span.zw;float m=move>.5?texture2D(sea,q).r:0.,s=0.;
 if(m>.02){float down=cam.w-t.y*cam.z,k=cam.y/max(down,.004);vec2 w=vec2(t.x*k,cam.x+(cam.z+t.y*cam.w)*k);
  q+=m*vec2(sin(w.y*2.1+time*1.1)+sin(w.x*1.3+time*.8),sin(w.x*1.7-time*.9))*.0007/(1.+k*.02);
  vec2 c=w*vec2(1.1,.55)*(k>70.?.5:1.),i=floor(c),f=fract(c)-.5;float r=h(i),b=pow(max(0.,sin(time*(1.+r)+r*40.)),14.);s=m*step(.82,r)*b*smoothstep(.42,.0,length(f*vec2(1.,1.+k*.012)))*smoothstep(150.,60.,k);}
 vec3 c=texture2D(day,q).rgb;if(evening>.001&&has>.5)c=mix(c,texture2D(dusk,q).rgb,evening);c+=s*mix(vec3(.75,.8,.78),vec3(.9,.6,.35),evening);gl_FragColor=vec4(c,1.);}`;
Effect.ShadersStore.bitVertexShader=HEAD+'attribute vec3 position;attribute vec3 uv3;attribute vec4 color;uniform mat4 viewProjection;varying vec3 v;varying vec4 c;void main(){v=uv3;c=color;gl_Position=viewProjection*vec4(position,1.);}';
Effect.ShadersStore.bitFragmentShader=HEAD+`varying vec3 v;varying vec4 c;void main(){float d=length(v.xy),a;if(v.z<.5)a=(1.-smoothstep(.1,1.,d))*.9;else if(v.z<1.5){float t=atan(v.x,v.y),r=mix(.42,1.,pow(abs(fract(t*.7958)-.5)*2.,1.35));a=1.-smoothstep(r-.12,r,d);}else a=1.;gl_FragColor=vec4(c.rgb,c.a*a);}`;

export type Kind='puff'|'star'|'paper';
interface Bit{kind:number;p:P3;v:P3;g:number;r:number;grow:number;rot:number;vr:number;life:number;age:number;c:P3;a:number}
const BITS=170;
export interface Paint{colour?:Colour;look?:Look;box?:boolean}
export interface Thing3D extends Mesh{toy:ShaderMaterial}

export class Stage{
  readonly engine:Engine;readonly scene:Scene;private cam:FreeCamera;private geos=new Map<string,Geo>();
  name:Name='wide';L:Layout=LAYOUTS.wide;/** Görünen pencere: tanjant */win:Win={u0:-.6,u1:.6,v0:-.3,v1:.3};W=1;H=1;low=false;calm=false;evening=0;time=0;
  private toys=new Set<ShaderMaterial>();private rings=new Set<ShaderMaterial>();private plate:ShaderMaterial;private ground:ShaderMaterial;private groundMesh:Mesh;private pier?:Mesh;private drop:RenderTargetTexture;private flat:ShaderMaterial;private flatAir:ShaderMaterial;private quad:Mesh;private tex=new Map<string,Promise<Texture>>();private has=0;
  private bits:Bit[]=[];private bitMesh:Mesh;private bp=new Float32Array(BITS*12);private bc=new Float32Array(BITS*16);private bu=new Float32Array(BITS*12);private tick=0;
  constructor(readonly canvas:HTMLCanvasElement){
    const e=this.engine=new Engine(canvas,true,{audioEngine:false,powerPreference:'high-performance',stencil:false,preserveDrawingBuffer:false}),s=this.scene=new Scene(e);s.clearColor=new Color4(.35,.72,.85,1);s.skipPointerMovePicking=true;s.autoClear=true;
    const c=this.cam=new FreeCamera('k',Vector3.Zero(),s);c.minZ=1;c.maxZ=400;c.rotationQuaternion=null as never;for(const g of [1,2,3])s.setRenderingAutoClearDepthStencil(g,false);
    // Levha
    const full=new Mesh('levha',s),v=new VertexData();v.positions=[-1,-1,0,1,-1,0,1,1,0,-1,1,0];v.indices=[0,1,2,0,2,3];v.applyToMesh(full);full.alwaysSelectAsActiveMesh=true;full.isPickable=false;
    this.plate=new ShaderMaterial('levha',s,'plate',{attributes:['position'],uniforms:['win','span','cam','evening','time','has','move'],samplers:['day','dusk','sea']});this.plate.backFaceCulling=false;this.plate.disableDepthWrite=true;full.material=this.plate;full.renderingGroupId=0;full.setEnabled(false);
    // Birim kare (yerde): izler, halkalar
    const q=this.quad=new Mesh('kare',s),d=new VertexData();d.positions=[-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5];d.uvs=[0,0,1,0,1,1,0,1];d.indices=[0,1,2,0,2,3];d.applyToMesh(q);q.setEnabled(false);
    // Yerdeki gölge
    const flat=(air:number)=>{const m=new ShaderMaterial('golge',s,'drop',{attributes:['position'],uniforms:['world','sun','rect','air'],needAlphaBlending:true});m.backFaceCulling=false;m.alphaMode=1;m.disableDepthWrite=true;m.depthFunction=519;m.setFloat('air',air);return m;};this.flat=flat(0);this.flatAir=flat(1);
    this.drop=new RenderTargetTexture('golge',{width:1024,height:768},s,false,true);this.drop.clearColor=new Color4(0,0,0,1);this.drop.renderList=[];this.drop.wrapU=this.drop.wrapV=0;s.customRenderTargets.push(this.drop);this.drop.activeCamera=c;
    const g=this.ground=new ShaderMaterial('zemin',s,'floor',{attributes:['position'],uniforms:['world','viewProjection','rect','shade'],samplers:['drop'],needAlphaBlending:true});g.alphaMode=4;g.backFaceCulling=false;g.forceDepthWrite=true;g.setTexture('drop',this.drop);
    const f=this.groundMesh=new Mesh('zemin',s),z=new VertexData(),y=S.edge;z.positions=[-34,0,-14,34,0,-14,34,0,y,-34,0,y];z.indices=[0,1,2,0,2,3];z.applyToMesh(f);f.material=g;f.renderingGroupId=1;f.alphaIndex=0;f.alwaysSelectAsActiveMesh=true;
    // Parçacıklar
    const b=this.bitMesh=new Mesh('parca',s),k=new VertexData();k.positions=this.bp;k.colors=this.bc;k.indices=Array.from({length:BITS},(_,i)=>[0,1,2,0,2,3].map(j=>i*4+j)).flat();k.applyToMesh(b,true);b.setVerticesBuffer(new VertexBuffer(e,this.bu,'uv3',true,false,3));b.alwaysSelectAsActiveMesh=true;b.renderingGroupId=3;
    const bm=new ShaderMaterial('parca',s,'bit',{attributes:['position','uv3','color'],uniforms:['viewProjection'],needAlphaBlending:true});bm.backFaceCulling=false;bm.disableDepthWrite=true;b.material=bm;b.hasVertexAlpha=true;
  }
  /* ---- yükleme ---- */
  async load(models:string,step:(k:number)=>void=()=>{}){
    const r=await fetch(models);if(!r.ok)throw Error('models '+r.status);const b=await r.arrayBuffer(),d=new DataView(b);if(d.getUint32(0,false)!==0x43523100)throw Error('Tanınmayan model dosyası');step(.4);
    const n=d.getUint32(4,true),head=JSON.parse(new TextDecoder().decode(new Uint8Array(b,8,n))) as {mats:(keyof typeof S.mats)[];models:Record<string,number[]>},M=head.mats.map(m=>{const [c,rough,metal,coat]=S.mats[m] as [string,number,number,number];return {c:lin(c).map(v=>Math.round(Math.sqrt(v)*255)),a:m==='body'?255:0,s:[rough,metal,coat].map(v=>Math.round(v*255))};});
    for(const [name,h] of Object.entries(head.models)){
      const [v,t,at]=h,lo=h.slice(3,6),sz=h.slice(6,9),o=8+n+at,p=new Uint16Array(b,o,v*3),q=new Int8Array(b,o+v*6,v*3),m=new Uint8Array(b,o+v*9,v),ao=new Uint8Array(b,o+v*10,v),end=v*11+(v*11)%2,g:Geo={pos:new Float32Array(v*3),nrm:new Float32Array(v*3),col:new Uint8Array(v*4),mat:new Uint8Array(v*4),idx:new Uint16Array(b.slice(o+end,o+end+t*6)),lo,sz};
      // Blender (x,y,z) → Babylon (x,z,y)
      for(let i=0;i<v;i++){for(const [k,j] of [[0,0],[1,2],[2,1]]){g.pos[i*3+j]=lo[k]+p[i*3+k]/65535*sz[k];g.nrm[i*3+j]=q[i*3+k]/127;}const x=M[m[i]];g.col.set([...x.c,x.a],i*4);g.mat.set([ao[i],...x.s],i*4);}
      this.geos.set(name,g);
    }
  }
  private texture(url:string,mips=false){let p=this.tex.get(url);if(!p){p=new Promise<Texture>((ok,no)=>{const t:Texture=new Texture(url,this.scene,!mips,true,mips?Texture.TRILINEAR_SAMPLINGMODE:Texture.BILINEAR_SAMPLINGMODE,()=>ok(t),e=>no(Error(e??url)));t.wrapU=t.wrapV=0;});p.catch(()=>this.tex.delete(url));this.tex.set(url,p);}return p;}
  /** Yerleşimin levhası; akşam resmi arkadan gelir. */
  async scenery(name:Name,file:(n:string)=>string){
    const day=await this.texture(file(name+(this.low?'_s':''))),sea=await this.texture(file(name+'_water'));this.plate.setTexture('day',day);this.plate.setTexture('sea',sea);this.plate.setTexture('dusk',day);this.has=0;this.scene.getMeshByName('levha')!.setEnabled(true);
    void this.texture(file(name+'_dusk')).then(t=>{if(this.name===name){this.plate.setTexture('dusk',t);this.has=1;}}).catch(()=>{});
    for(const [u,p] of [...this.tex])if(/(wide|tall)/.test(u)&&!u.includes(name))void p.then(t=>{t.dispose();this.tex.delete(u);}).catch(()=>{});
  }
  /* ---- görünüm ---- */
  use(name:Name){
    this.name=name;const L=this.L=LAYOUTS[name];this.cam.position.set(L.cam[0],L.cam[2],L.cam[1]);this.cam.rotation.set(L.pitch*rad,0,0);
    this.pier?.dispose();const p=this.pier=new Mesh('iskele',this.scene),v=new VertexData(),n=40,pos:number[]=[L.crane[0],0,L.crane[1]],idx:number[]=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2;pos.push(L.crane[0]+Math.cos(a)*2.14,0,L.crane[1]+Math.sin(a)*2.14);idx.push(0,1+(i+1)%n,1+i);}v.positions=pos;v.indices=idx;v.applyToMesh(p);p.renderingGroupId=1;p.alphaIndex=1;p.alwaysSelectAsActiveMesh=true;
    // Vinç ayağının altı: yalnız derinlik yazar, kenar taşının arkasındaki gemi görünmesin.
    p.material=this.ground;p.position.y=-.001;
  }
  size(W:number,H:number,dpr:number){this.W=W;this.H=H;this.engine.setHardwareScalingLevel(1/dpr);this.engine.resize(true);this.window(this.win);}
  /** Pencere (tanjant) değişince iz düşümü yeniden kurulur; kamera yerinden oynamaz. */
  window(w:Win){
    this.win={...w};const n=1,f=400,l=w.u0,r=w.u1,b=w.v0,t=w.v1,m=[2*n/(r-l),0,0,0,0,2*n/(t-b),0,0,-(l+r)/(r-l),-(t+b)/(t-b),(f+n)/(f-n),1,0,0,-2*f*n/(f-n),0];this.cam.freezeProjectionMatrix(Matrix.FromArray(m));
  }
  /** Dünya noktasının ekrandaki yeri (css piksel) ve o derinlikte bir birimin boyu */
  at(x:number,y:number,z:number){const q=project(this.L,x,y,z),w=this.win,k=this.W/(w.u1-w.u0);return{x:(q.u-w.u0)*k,y:(w.v1-q.v)*k,k:k/q.d};}
  /** Ekrandaki noktanın yerdeki (z yüksekliğindeki) karşılığı */
  under(px:number,py:number,z=0){const L=this.L,p=L.pitch*rad,w=this.win,k=this.W/(w.u1-w.u0),u=px/k+w.u0,v=w.v1-py/k,dy=Math.cos(p)+v*Math.sin(p),dz=v*Math.cos(p)-Math.sin(p),t=(z-L.cam[2])/Math.min(-.02,dz);return{x:L.cam[0]+u*t,y:L.cam[1]+dy*t};}
  /* ---- modeller ---- */
  bounds(name:string){const g=this.geos.get(name)!;return{lo:g.lo,sz:g.sz};}
  private build(name:string,g:Geo):Mesh{
    const m=new Mesh(name,this.scene),d=new VertexData(),e=this.engine;d.positions=g.pos;d.normals=g.nrm;d.indices=g.idx;d.applyToMesh(m);
    m.setVerticesBuffer(new VertexBuffer(e,g.col,'color',false,false,4,false,0,4,VertexBuffer.UNSIGNED_BYTE,true));m.setVerticesBuffer(new VertexBuffer(e,g.mat,'surf',false,false,4,false,0,4,VertexBuffer.UNSIGNED_BYTE,true));return m;
  }
  private masters=new Map<string,Mesh>();
  /** Modelin yeni bir kopyası (geometri ortaktır). shadow: yerde ince ya da havada geniş gölge */
  add(name:string,paint:Paint={},parent?:TransformNode,shadow:'floor'|'air'|'none'='floor'):Thing3D{
    let a=this.masters.get(name);if(!a){a=this.build(name,this.geos.get(name)!);a.setEnabled(false);this.masters.set(name,a);}
    return this.dress(a.clone(name,null)!,paint,parent,shadow);
  }
  /** Birçok parçayı tek ağ yapar: vinç gövdesi ve kolu tek çizimdir. */
  join(name:string,parts:[string,P3,number?][],paint:Paint={},parent?:TransformNode,shadow:'floor'|'air'|'none'='floor'):Thing3D{
    const gs=parts.map(([n])=>this.geos.get(n)!),v=gs.reduce((s,g)=>s+g.pos.length/3,0),o:Geo={pos:new Float32Array(v*3),nrm:new Float32Array(v*3),col:new Uint8Array(v*4),mat:new Uint8Array(v*4),idx:[],lo:[0,0,0],sz:[1,1,1]},idx=o.idx as number[];let at=0;
    gs.forEach((g,i)=>{const [,p,k=1]=parts[i],n=g.pos.length/3;for(let j=0;j<n;j++){o.pos[(at+j)*3]=g.pos[j*3]*k+p[0];o.pos[(at+j)*3+1]=g.pos[j*3+1]*k+p[2];o.pos[(at+j)*3+2]=g.pos[j*3+2]*k+p[1];}o.nrm.set(g.nrm,at*3);o.col.set(g.col,at*4);o.mat.set(g.mat,at*4);for(const j of g.idx)idx.push(j+at);at+=n;});
    return this.dress(this.build(name,o),paint,parent,shadow);
  }
  private dress(mesh:Mesh,paint:Paint,parent:TransformNode|undefined,shadow:'floor'|'air'|'none'):Thing3D{
    const m=new ShaderMaterial('oyuncak',this.scene,'toy',{attributes:['position','normal','color','surf'],uniforms:['world','viewProjection','paint','eye','sun','light','sky','low','rim','glow','look','soft','floorY','box']});m.backFaceCulling=true;m.sideOrientation=0;
    m.setVector3('paint',new Vector3(...PAINT[paint.colour??'red']));m.setFloat('look',paint.look==='striped'?1:paint.look==='spotted'?2:0);m.setFloat('box',paint.box?1:0);m.setVector3('glow',Vector3.Zero());m.setFloat('floorY',-90);m.setFloat('soft',.01);this.toys.add(m);this.lamp(m);
    const t=mesh as Thing3D;t.toy=m;t.material=m;t.isPickable=false;t.setEnabled(true);t.renderingGroupId=2;t.alwaysSelectAsActiveMesh=true;if(parent)t.parent=parent;this.shade(t,shadow);return t;
  }
  shade(t:Mesh,kind:'floor'|'air'|'none'){const l=this.drop.renderList!,i=l.indexOf(t);if(kind==='none'){if(i>=0)l.splice(i,1);return;}if(i<0)l.push(t);this.drop.setMaterialForRendering(t,kind==='air'?this.flatAir:this.flat);}
  remove(t:Mesh){this.shade(t,'none');const m=(t as Thing3D).toy;if(m){this.toys.delete(m);m.dispose();}t.dispose();}
  glow(t:Thing3D,c:P3,k:number){t.toy.setVector3('glow',new Vector3(c[0]*k,c[1]*k,c[2]*k));}
  node(name:string,parent?:TransformNode){const n=new TransformNode(name,this.scene);if(parent)n.parent=parent;return n;}
  place(n:TransformNode,x:number,y:number,z:number){n.position.set(x,z,y);}
  /** Eşyanın altındaki yumuşak koyuluk; araçta aracın parçası olur. */
  blob(w:number,d:number,dark:number,parent?:TransformNode){
    const b=this.quad.clone('iz',null)!;b.setEnabled(true);b.scaling.set(w,1,d);if(parent)b.parent=parent;const m=new ShaderMaterial('iz',this.scene,{vertex:'quad',fragment:'blob'},{attributes:['position','uv'],uniforms:['world','viewProjection','dark'],needAlphaBlending:true});
    m.alphaMode=4;m.disableDepthWrite=true;m.setFloat('dark',dark);m.zOffset=-1;b.material=m;b.renderingGroupId=parent?2:1;b.alphaIndex=5;b.alwaysSelectAsActiveMesh=true;b.isPickable=false;return b;
  }
  ring(){
    const b=this.quad.clone('halka',null)!;b.setEnabled(true);const m=new ShaderMaterial('halka',this.scene,{vertex:'quad',fragment:'ring'},{attributes:['position','uv'],uniforms:['world','viewProjection','tint','time','power','soft'],needAlphaBlending:true});m.alphaMode=2;m.disableDepthWrite=true;m.zOffset=-2;m.setVector3('tint',new Vector3(1,1,1));m.setFloat('power',1);m.setFloat('soft',.02);m.setFloat('time',0);this.rings.add(m);
    b.material=m;b.renderingGroupId=2;b.alphaIndex=20;b.alwaysSelectAsActiveMesh=true;b.isPickable=false;return b as Mesh&{material:ShaderMaterial};
  }
  /** Ekrana bakan resim (görevli). cell: sayfadaki yeri [x,y,en,boy] 0..1 */
  async picture(url:string){
    const t=await this.texture(url,true),b=new Mesh('resim',this.scene),d=new VertexData(),p=this.L.pitch*rad;d.positions=[-.5,0,0,.5,0,0,.5,Math.cos(p),Math.sin(p),-.5,Math.cos(p),Math.sin(p)];d.uvs=[0,0,1,0,1,1,0,1];d.indices=[0,1,2,0,2,3];d.applyToMesh(b);
    const m=new ShaderMaterial('resim',this.scene,{vertex:'quad',fragment:'pic'},{attributes:['position','uv'],uniforms:['world','viewProjection','cell','tint'],samplers:['pic'],needAlphaBlending:true});m.alphaMode=2;m.backFaceCulling=false;m.disableDepthWrite=true;m.setTexture('pic',t);m.setVector4('cell',new Vector4(0,0,1,1));m.setVector3('tint',new Vector3(1,1,1));b.material=m;b.renderingGroupId=2;b.alphaIndex=30;b.alwaysSelectAsActiveMesh=true;return b as Mesh&{material:ShaderMaterial};
  }
  /* ---- ışık ---- */
  private now(){const k=this.evening,l=(a:number[],b:number[])=>new Vector3(mix(a[0],b[0],k),mix(a[1],b[1],k),mix(a[2],b[2],k)),s=l(DAY.sun,DUSK.sun).normalize();return{sun:new Vector3(s.x,s.z,s.y),light:l(DAY.light,DUSK.light),sky:l(DAY.sky,DUSK.sky),low:l(DAY.low,DUSK.low),rim:l(DAY.rim,DUSK.rim)};}
  private lamp(m:ShaderMaterial,n=this.now()){for(const [k,v] of Object.entries(n))m.setVector3(k,v);m.setVector3('eye',this.cam.position);}
  /** 0 gündüz, 1 akşam */
  light(k:number){
    this.evening=k;const n=this.now();for(const m of this.toys)this.lamp(m,n);for(const m of [this.flat,this.flatAir])m.setVector3('sun',n.sun);
    this.ground.setVector3('shade',new Vector3(mix(.66,.62,k),mix(.70,.60,k),mix(.77,.70,k)));
  }
  /* ---- parçacıklar ---- */
  burst(kind:Kind,p:P3,n:number,o:{speed?:number;up?:number;g?:number;r?:number;grow?:number;life?:number;c?:P3[];a?:number;spread?:number}={}){
    if(this.calm)n=Math.min(n,kind==='puff'?3:0);const {speed=1.6,up=.6,g=0,r=.3,grow=.6,life=.9,c=[[1,.98,.93]],a=.7,spread=.3}=o;
    for(let i=0;i<n&&this.bits.length<BITS;i++){const t=Math.random()*6.283,s=speed*(.4+.6*Math.random());this.bits.push({kind:['puff','star','paper'].indexOf(kind),p:[p[0]+Math.cos(t)*spread,p[1]+Math.sin(t)*spread*.7,p[2]],v:[Math.cos(t)*s,Math.sin(t)*s*.7,up*(.5+Math.random())],g,r:r*(.7+.6*Math.random()),grow,rot:t,vr:kind==='puff'?0:(Math.random()-.5)*9,life:life*(.7+.6*Math.random()),age:0,c:c[i%c.length],a});}
  }
  clearBits(){this.bits=[];}
  private stepBits(dt:number){
    this.bits=this.bits.filter(b=>(b.age+=dt)<b.life);const p=this.L.pitch*rad,uy=Math.sin(p),uz=Math.cos(p);this.bp.fill(0);
    this.bits.forEach((b,i)=>{
      for(const k of [0,1,2])b.p[k]+=b.v[k]*dt;b.v[2]-=b.g*dt;const drag=Math.pow(b.kind?.45:.12,dt);b.v[0]*=drag;b.v[1]*=drag;if(!b.g)b.v[2]*=drag;b.rot+=b.vr*dt;b.r+=b.grow*dt;const q=b.age/b.life,a=b.a*(b.kind?Math.min(1,(1-q)*3):Math.min(1,q*8)*(1-q)),flat=b.kind===2?Math.cos(b.rot*1.7):1;
      [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([x,y],j)=>{const c=Math.cos(b.rot),s=Math.sin(b.rot),yy=y*flat*(b.kind===2?.62:1),X=(x*c-yy*s)*b.r,Y=(x*s+yy*c)*b.r,o=(i*4+j)*3,w=(i*4+j)*4;this.bp[o]=b.p[0]+X;this.bp[o+1]=b.p[2]+Y*uz;this.bp[o+2]=b.p[1]+Y*uy;this.bu[o]=x;this.bu[o+1]=y;this.bu[o+2]=b.kind;this.bc[w]=b.c[0];this.bc[w+1]=b.c[1];this.bc[w+2]=b.c[2];this.bc[w+3]=a;});
    });
    this.bitMesh.setEnabled(this.bits.length>0);if(!this.bits.length)return;this.bitMesh.updateVerticesData('position',this.bp);this.bitMesh.updateVerticesData('color',this.bc);this.bitMesh.updateVerticesData('uv3',this.bu);
  }
  get count(){return this.bits.length;}
  /* ---- çizim ---- */
  draw(dt:number){
    this.time+=dt;const w=this.win,L=this.L,p=L.pitch*rad,t=L.tan,m=this.plate,wide=this.name==='wide',rect=wide?new Vector4(-15,-9,30,18.2):new Vector4(-8.5,-9.5,17,20);
    m.setVector4('win',new Vector4(w.u0,w.v0,w.u1,w.v1));m.setVector4('span',new Vector4(-t[0],t[1],2*t[0],t[2]-t[1]));m.setVector4('cam',new Vector4(L.cam[1],L.cam[2]-S.water,Math.cos(p),Math.sin(p)));m.setFloat('evening',this.evening);m.setFloat('time',this.time);m.setFloat('has',this.has);m.setFloat('move',this.low||this.calm?0:1);
    for(const f of [this.flat,this.flatAir,this.ground])f.setVector4('rect',rect);for(const r of this.rings)r.setFloat('time',this.calm?0:this.time);
    this.drop.refreshRate=this.low?2:1;this.stepBits(dt);this.tick++;this.scene.render();
  }
  /** Yavaş cihaz: küçük gölge resmi ve yarım boy levha */
  thrifty(low:boolean){this.low=low;this.drop.resize(low?{width:512,height:384}:{width:1024,height:768});}
}
