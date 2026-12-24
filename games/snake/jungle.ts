import {MaterialPluginBase} from '@babylonjs/core/Materials/materialPluginBase';
import type {Material} from '@babylonjs/core/Materials/material';
import type {UniformBuffer} from '@babylonjs/core/Materials/uniformBuffer';
import type {MaterialDefines} from '@babylonjs/core/Materials/materialDefines';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {RawTexture} from '@babylonjs/core/Materials/Textures/rawTexture';
import {Constants} from '@babylonjs/core/Engines/constants';
import {Color3} from '@babylonjs/core/Maths/math.color';
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector';
import {PointLight} from '@babylonjs/core/Lights/pointLight';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import type {BaseTexture} from '@babylonjs/core/Materials/Textures/baseTexture';
import {instances,type Models,type Place,type Loader} from './assets';
import {LEVEL,type Stage,type Theme} from './scene';
import type {Trail} from './rules';

/** Rüzgâr ve basılan ot: yaprak ve ot malzemelerine eklenen küçük shader parçası. */
class Sway extends MaterialPluginBase {
  time=0;wind=1;trail:BaseTexture|null=null;ground:BaseTexture|null=null;
  constructor(material:Material,private grass:boolean){super(material,'Sway',150,{SWAY_GRASS:false,SWAY_TRAIL:false});this._enable(true);}
  prepareDefines(d:MaterialDefines){const x=d as unknown as Record<string,boolean>;x.SWAY_GRASS=this.grass&&!!this.ground;x.SWAY_TRAIL=!!this.trail;}
  isReadyForSubMesh(){return (!this.trail||this.trail.isReady())&&(!this.ground||this.ground.isReady());}
  getClassName(){return 'Sway';}
  getUniforms(){return {ubo:[{name:'swayInfo',size:4,type:'vec4'}],vertex:'uniform vec4 swayInfo;'};}
  getSamplers(s:string[]){s.push('swayTrail','swayGround');}
  bindForSubMesh(u:UniformBuffer){
    u.updateFloat4('swayInfo',this.time,this.wind,0,0);
    if(this.trail)u.setTexture('swayTrail',this.trail);
    if(this.grass&&this.ground)u.setTexture('swayGround',this.ground);
  }
  getCustomCode(type:string):Record<string,string>|null{
    if(type==='vertex')return {
      CUSTOM_VERTEX_DEFINITIONS:`
#ifdef SWAY_TRAIL
uniform sampler2D swayTrail;
#endif
#ifdef SWAY_GRASS
uniform sampler2D swayGround;
varying vec4 vSoil;
#endif`,
      CUSTOM_VERTEX_UPDATE_NORMAL:this.grass?'normalUpdated=normalize(mix(normalUpdated,vec3(0.,1.,0.),.82));':'',
      CUSTOM_VERTEX_UPDATE_WORLDPOS:`{
float sw=color.a;vec3 rt=finalWorld[3].xyz;
float ph=swayInfo.x*1.25+rt.x*.31+rt.z*.27;
float gust=.55+.45*sin(swayInfo.x*.43+rt.x*.09-rt.z*.07);
vec2 wv=vec2(sin(ph)+.45*sin(ph*2.3+worldPos.x*.8),.6*cos(ph*.83)+.4*sin(ph*1.9+worldPos.z*.9))*gust*swayInfo.y*${this.grass?'.085':'.10'};
worldPos.xz+=wv*sw;worldPos.y-=abs(wv.x)*sw*.25;
#ifdef SWAY_TRAIL
vec4 tr=textureLod(swayTrail,${this.grass?'rt.xz':'worldPos.xz'}/64.+.5,0.);
vec2 pd=tr.rg*2.-1.;float ps=tr.b;
worldPos.xz+=pd*ps*sw*${this.grass?'.75':'.5'};
worldPos.y-=${this.grass?'(worldPos.y-.02)*ps*.80':'ps*sw*.25'};
#endif
#ifdef SWAY_GRASS
vSoil=vec4(textureLod(swayGround,rt.xz/64.+.5,4.).rgb,sw);
#endif
vPositionW=worldPos.xyz;}`,
    };
    return this.grass?{
      CUSTOM_FRAGMENT_DEFINITIONS:`
#ifdef SWAY_GRASS
varying vec4 vSoil;
#endif`,
      // Otun dibi zeminin rengini alır; ot zemine kaynaşır.
      CUSTOM_FRAGMENT_UPDATE_ALBEDO:`
#ifdef SWAY_GRASS
{vec3 soil=vSoil.rgb*vSoil.rgb;surfaceAlbedo*=mix(vec3(.55),vec3(1.),smoothstep(0.,.5,vSoil.a));surfaceAlbedo=mix(soil*1.1,surfaceAlbedo*(.75+soil*2.6),clamp(.35+vSoil.a*1.1,0.,1.));}
#endif`,
    }:null;
  }
}

const SECTORS=10;
export class Jungle {
  readonly mats:Record<'stone'|'bark'|'leaf'|'grass'|'plain'|'ground'|'glow',PBRMaterial>;
  private sways:Sway[]=[];private grassMeshes:Mesh[]=[];private props:{mesh:Mesh;keep:number;front:boolean}[]=[];
  private groundMesh:Mesh;private field?:{data:Uint8Array;w:Float32Array;size:number;tex:RawTexture};
  private canopy:Mesh[]=[];private flames:{mesh:Mesh;x:number;z:number;s:number}[]=[];
  private mask:Uint8Array|null=null;
  constructor(private stage:Stage,private models:Models,t:Record<'stone'|'stone_n'|'bark'|'bark_n'|'leaf'|'leaf_n'|'ground'|'ground_n',Texture>){
    const s=stage.scene,mat=(name:string,rough:number,a?:Texture,n?:Texture,bump=1)=>{
      const m=new PBRMaterial(name,s);m.metallic=0;m.roughness=rough;m.albedoColor=new Color3(2,2,2);
      if(a)m.albedoTexture=a;if(n){m.bumpTexture=n;n.level=bump;}
      m.useRadianceOverAlpha=false;m.useSpecularOverAlpha=false;return m;
    };
    const leaf=mat('yaprak',.46,t.leaf,t.leaf_n);t.leaf.hasAlpha=true;leaf.transparencyMode=PBRMaterial.PBRMATERIAL_ALPHATEST;leaf.alphaCutOff=.42;leaf.useAlphaFromAlbedoTexture=true;leaf.backFaceCulling=false;leaf.twoSidedLighting=true;
    leaf.subSurface.isTranslucencyEnabled=true;leaf.subSurface.translucencyIntensity=.55;leaf.subSurface.tintColor=new Color3(.75,1,.35);
    const grass=mat('ot',.72);grass.albedoColor=new Color3(.34,.56,.12);grass.backFaceCulling=false;
    const ground=mat('zemin',.86,t.ground,t.ground_n,1.15);ground.albedoColor=new Color3(1.12,1.12,1.12);
    const glow=mat('alev',1);glow.unlit=true;
    this.mats={stone:mat('tas',.88,t.stone,t.stone_n,1.1),bark:mat('kabuk',.92,t.bark,t.bark_n,1.1),leaf,grass,plain:mat('duz',.5),ground,glow};
    for(const [m,g] of [[leaf,false],[grass,true]] as const){const p=new Sway(m,g);p.ground=t.ground;this.sways.push(p);}
    // Zemin: ortası düz, dışarısı hafif engebeli
    const p:number[]=[],uv:number[]=[],ix:number[]=[],rings=[0,8,16,22,26,28,30,32,36,42,50,62,80,110],n=64;
    rings.forEach((r,j)=>{for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r;p.push(x,r>30?Math.sin(a*5+r*.2)*.25*Math.min(1,(r-30)/8)-.02:0,z);uv.push(x/64+.5,z/64+.5);if(j&&i<n){const b=j*(n+1)+i,c=b-n-1;ix.push(c,b,b+1,c,b+1,c+1);}}});
    const d=new VertexData();d.positions=p;d.indices=ix;d.uvs=uv;d.normals=[];VertexData.ComputeNormals(p,ix,d.normals);
    if(d.normals[1]<0)d.normals=d.normals.map(x=>-x);
    this.groundMesh=new Mesh('zemin',s);d.applyToMesh(this.groundMesh);this.groundMesh.material=ground;this.groundMesh.receiveShadows=true;
    t.ground.wrapU=t.ground.wrapV=t.ground_n.wrapU=t.ground_n.wrapV=Texture.MIRROR_ADDRESSMODE;
    this.place();
  }
  setGround(a:Texture,n:Texture){
    for(const t of [a,n])t.wrapU=t.wrapV=Texture.MIRROR_ADDRESSMODE;n.level=1.15;a.anisotropicFilteringLevel=8;
    this.mats.ground.albedoTexture=a;this.mats.ground.bumpTexture=n;for(const w of this.sways)w.ground=a;this.mats.grass.markDirty();
  }
  private kind(name:string){return name.startsWith('plant')||name.startsWith('foliage')?'leaf':name.startsWith('tree')?'bark':/^(wall|gate|bowl|rock)/.test(name)?'stone':'plain' as const;}
  private add(name:string,places:Place[],keep=1,cast=true,front=false){
    if(!places.length)return;
    const m=instances(this.models.mesh(name,this.stage.scene),places);m.material=this.mats[this.kind(name)];
    if(cast)this.stage.cast(m);
    this.props.push({mesh:m,keep,front});return m;
  }
  private place(){
    // Kopyalar dilimlere bölünür; görünmeyen dilim çizilmez.
    for(const [name,all] of Object.entries(this.models.place)){
      if(name==='wall'){this.add(name,all);continue;}
      const parts=new Map<number,Place[]>();
      all.forEach((p,i)=>{
        const a=Math.floor((Math.atan2(p[1],p[0])/Math.PI/2+1)*SECTORS)%SECTORS;
        const far=name.startsWith('foliage')?(i%3===0?0:i%3):0,k=a*10+far;
        (parts.get(k)??parts.set(k,[]).get(k)!).push(p);
      });
      for(const [k,p] of parts)this.add(name,p,k%10===0?0:k%10===1?.5:.9,!name.startsWith('foliage'),/^(tree|foliage|plant_(monstera|banana|palm)|gate)/.test(name)&&k>=SECTORS*5);
    }
    const rocks=new Map<number,Place[]>();
    for(const [x,z,,i,k,a] of this.models.rocks)(rocks.get(i)??rocks.set(i,[]).get(i)!).push([x,z,k*.28,a,k]);
    for(const [i,p] of rocks)this.add('rock_'+i,p);
    // Kayaların dibinde bitkiler
    const around:Record<string,Place[]>={plant_fern:[],shroom_a:[],shroom_b:[],plant_leafy:[]};
    this.models.rocks.forEach(([x,z,r],i)=>{for(let j=0;j<4;j++){const a=i*1.7+j*1.55,n=Object.keys(around)[(i+j)%4];around[n].push([x+Math.cos(a)*r*.98,z+Math.sin(a)*r*.98,-.02,a*3,n.startsWith('shroom')?.85:.42+.1*(j%3)]);}});
    for(const [n,p] of Object.entries(around))this.add(n,p);
    // Görünmeyen yaprak kümeleri: yalnız gölgeleri yere düşer.
    const c=instances(this.models.mesh('foliage_a',this.stage.scene,'golgelik'),Array.from({length:9},(_,i)=>{const a=i*2.4+.6,r=9+19*Math.sqrt(i/9);return [Math.cos(a)*r,Math.sin(a)*r,24+i%4,a,.8+.2*(i%3)] as Place;}));
    c.material=this.mats.leaf;c.layerMask=0x10000000;c.alwaysSelectAsActiveMesh=true;this.canopy.push(c);this.stage.cast(c);
    this.fire();
  }
  private fire(){
    const s=this.stage.scene,bowls=this.models.place.bowl??[];
    const p:number[]=[],col:number[]=[],ix:number[]=[],R=[.05,.30,.34,.22,.08,0],Y=[0,.12,.38,.75,1.1,1.4],n=10;
    R.forEach((r,j)=>{for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;p.push(Math.cos(a)*r,Y[j],Math.sin(a)*r);const t=j/5;col.push(.5,.5*(.62-.42*t),.5*(.16-.14*t),1);if(j&&i<n){const b=j*(n+1)+i,c=b-n-1;ix.push(c,b,b+1,c,b+1,c+1);}}});
    const d=new VertexData();d.positions=p;d.colors=col;d.indices=ix;
    this.mats.glow.albedoColor=new Color3(9,9,9);this.mats.glow.backFaceCulling=false;
    bowls.forEach(([x,z,,,k],i)=>{const m=new Mesh('alev'+i,s);d.applyToMesh(m);m.material=this.mats.glow;m.position.set(x,2.15*k,z);m.scaling.setAll(k);m.isPickable=false;this.flames.push({mesh:m,x,z,s:k});});
    for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,l=new PointLight('ates'+i,new V(Math.cos(a)*24.2,3.2,Math.sin(a)*24.2),s);l.diffuse=new Color3(1,.48,.14);l.specular=l.diffuse;l.range=24;l.radius=.3;this.stage.fires.push(l);}
  }
  async loadMask(url:string){
    const i=new Image();i.src=url;await i.decode();
    const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true})!;g.drawImage(i,0,0);
    const d=g.getImageData(0,0,256,256).data;this.mask=new Uint8Array(65536);for(let k=0;k<65536;k++)this.mask[k]=d[k*4];
  }
  private open(x:number,z:number){const i=Math.floor((x/64+.5)*256),j=Math.floor((z/64+.5)*256);return this.mask?this.mask[Math.max(0,Math.min(255,j))*256+Math.max(0,Math.min(255,i))]:255;}
  private playing=false;
  /** Oyunda kamera güneyden bakar; öndeki ağaçlar ve büyük yapraklar oyunu kapatmasın diye gizlenir. */
  view(play:boolean){if(this.playing!==play){this.playing=play;this.show();}}
  private show(){const q=LEVEL[this.stage.quality];for(const p of this.props)p.mesh.setEnabled((p.keep<=q.props+.0001||p.keep===1)&&!(this.playing&&p.front));}
  /** Kaliteye göre ot, çalı ve iz haritasını kurar. */
  setQuality(){
    const q=LEVEL[this.stage.quality];
    this.show();
    for(const m of this.grassMeshes){m.dispose();}this.grassMeshes=[];
    let seed=9;const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
    const cells=new Map<string,Place[]>(),flowers=new Map<string,Place[]>();
    const patch=(x:number,z:number)=>.5+.5*Math.sin(x*.42+Math.sin(z*.31)*1.7)*Math.cos(z*.37+Math.sin(x*.23)*1.3);
    for(let i=0,k=0;i<q.grass&&k<q.grass*8;k++){
      const r=Math.sqrt(rnd())*31,a=rnd()*Math.PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r,d=patch(x,z);
      if(this.open(x,z)<200||rnd()>.18+.95*d||(r>26.3&&r<28.5))continue;
      i++;const cell=`${Math.floor((x+32)/11)},${Math.floor((z+32)/11)}`;
      const p:Place=[x,z,-.02,rnd()*6.3,(.55+.55*d+.25*rnd())*(r>25?1.3:.92)];
      (cells.get(cell)??cells.set(cell,[]).get(cell)!).push(p);
      if(i%46===0){const n=i%92?'daisy_a':'daisy_b';(flowers.get(n)??flowers.set(n,[]).get(n)!).push([x+.3,z,0,rnd()*6,.75+.4*rnd()]);}
    }
    const small=q.grass<5000;
    for(const p of cells.values()){const m=instances(this.models.mesh(small?'grass_b':'grass_a',this.stage.scene,'ot'),p.map(([x,z,y,a,k])=>[x,z,y,a,small?k*1.45:k]));m.material=this.mats.grass;m.receiveShadows=true;this.grassMeshes.push(m);}
    for(const [n,p] of flowers){const m=instances(this.models.mesh(n,this.stage.scene),p);m.material=this.mats.plain;this.grassMeshes.push(m);}
    this.field?.tex.dispose();this.field=undefined;
    if(q.trail){
      const size=q.trail,data=new Uint8Array(size*size*4);for(let i=0;i<size*size;i++){data[i*4]=data[i*4+1]=128;data[i*4+3]=255;}
      const tex=new RawTexture(data,size,size,Constants.TEXTUREFORMAT_RGBA,this.stage.scene,false,false,Texture.BILINEAR_SAMPLINGMODE);tex.wrapU=tex.wrapV=Texture.CLAMP_ADDRESSMODE;
      this.field={data,w:new Float32Array(size*size),size,tex};
    }
    for(const s of this.sways){s.trail=this.field?.tex??null;}
    this.mats.leaf.markDirty();this.mats.grass.markDirty();
  }
  setTheme(t:Theme){
    const night=t==='night';
    this.mats.plain.emissiveColor=night?new Color3(.02,.05,.06):Color3.Black();
    for(const f of this.flames)f.mesh.setEnabled(t!=='day');
    for(const c of this.canopy)c.setEnabled(true);
  }
  private wipe=0;
  /** Yılanın gövdesi otu yana yatırır; arkasında ot yavaşça kalkar. */
  update(time:number,dt:number,trail:readonly Trail[],length:number,step:number,radius:number){
    for(const s of this.sways)s.time=time;
    for(const f of this.flames)if(f.mesh.isEnabled()){const k=f.s*(1+.12*Math.sin(time*11+f.x)+.08*Math.sin(time*17.3+f.z));f.mesh.scaling.set(f.s*(1.05+.08*Math.sin(time*9+f.z)),k,f.s*(1.05+.08*Math.cos(time*8+f.x)));f.mesh.rotation.y=time*1.3+f.x;}
    this.stage.fires.forEach((l,i)=>{l.intensity=(this.stage.theme==='night'?210:90)*(1+.10*Math.sin(time*10+i*2)+.07*Math.sin(time*23+i));});
    const f=this.field;if(!f)return;
    const n=f.size,k=n/64,fade=Math.exp(-dt*.9);
    for(let i=0;i<n*n;i++)if(f.w[i]>.004)f.w[i]*=fade;else f.w[i]=0;
    const rad=(radius+.45)*k,every=Math.max(1,Math.floor(.45/step));
    for(let j=0;j<Math.min(trail.length-1,length/step);j+=every){
      const p=trail[j],q=trail[j+1],hx=p.x-q.x,hz=p.z-q.z,l=Math.hypot(hx,hz)||1,cx=(p.x+32)*k,cz=(p.z+32)*k;
      for(let y=Math.max(0,Math.floor(cz-rad));y<=Math.min(n-1,cz+rad);y++)for(let x=Math.max(0,Math.floor(cx-rad));x<=Math.min(n-1,cx+rad);x++){
        const dx=x+.5-cx,dz=y+.5-cz,d=Math.hypot(dx,dz)/rad;if(d>=1)continue;
        const w=Math.min(1,(1-d)*1.9),i=y*n+x;
        if(w>=f.w[i]){f.w[i]=w;const side=Math.sign(dx*-hz+dz*hx)||1;f.data[i*4]=128+Math.round((-hz/l*side*.8+hx/l*.35)*127);f.data[i*4+1]=128+Math.round((hx/l*side*.8+hz/l*.35)*127);}
      }
    }
    for(let i=0;i<n*n;i++)f.data[i*4+2]=f.w[i]*255;
    f.tex.update(f.data);this.wipe++;
  }
}
