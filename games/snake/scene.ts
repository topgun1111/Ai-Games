import {Engine} from '@babylonjs/core/Engines/engine';
import {Scene} from '@babylonjs/core/scene';
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera';
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight';
import {PointLight} from '@babylonjs/core/Lights/pointLight';
import {ShadowGenerator} from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import {CubeTexture} from '@babylonjs/core/Materials/Textures/cubeTexture';
import '@babylonjs/core/Materials/Textures/Loaders/envTextureLoader';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial';
import type {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {DefaultRenderingPipeline} from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline';
import {SSAO2RenderingPipeline} from '@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/ssao2RenderingPipeline';
import {DepthOfFieldEffectBlurLevel} from '@babylonjs/core/PostProcesses/depthOfFieldEffect';
import '@babylonjs/core/Rendering/depthRendererSceneComponent';
import '@babylonjs/core/Rendering/prePassRendererSceneComponent';
import '@babylonjs/core/Rendering/geometryBufferRendererSceneComponent';
import type {AbstractMesh} from '@babylonjs/core/Meshes/abstractMesh';
import {resolution} from '../../engine/quality';
import {artUrl,type Loader} from './assets';

export type Quality='low'|'medium'|'high'|'ultra';
export type Theme='day'|'sunset'|'night';
/** Kalite basamakları. Kurallar ve kelimeler hepsinde aynıdır. */
export const LEVEL:Record<Quality,{w:number;h:number;dpr:number;shadow:number;grass:number;props:number;post:boolean;ssao:boolean;small:boolean;fx:number;trail:number}>={
  low:{w:1120,h:640,dpr:1,shadow:0,grass:900,props:.35,post:false,ssao:false,small:true,fx:.35,trail:0},
  medium:{w:1440,h:810,dpr:1.35,shadow:1024,grass:3600,props:.6,post:false,ssao:false,small:true,fx:.65,trail:128},
  high:{w:1920,h:1080,dpr:2,shadow:2048,grass:9000,props:1,post:true,ssao:false,small:false,fx:1,trail:256},
  ultra:{w:2560,h:1440,dpr:2,shadow:4096,grass:16000,props:1,post:true,ssao:true,small:false,fx:1.4,trail:256},
};
interface Look {file:string;sun:Color3;power:number;/** güneşin yönü: yükseklik, yön (derece; 0 doğu, 90 kuzey) */ at:[number,number];env:number;sky:number;fog:Color3;thick:number;exposure:number;glow:number}
export const LOOK:Record<Theme,Look>={
  day:{file:'gunduz',sun:new Color3(1,.92,.76),power:6.2,at:[52,215],env:1.0,sky:4,fog:new Color3(.55,.72,.62),thick:.0085,exposure:1.0,glow:.16},
  sunset:{file:'aksam',sun:new Color3(1,.55,.25),power:5.2,at:[27,232],env:.95,sky:4,fog:new Color3(.82,.42,.26),thick:.009,exposure:1.22,glow:.45},
  night:{file:'gece',sun:new Color3(.50,.68,1),power:2.0,at:[50,150],env:1.9,sky:7,fog:new Color3(.03,.09,.17),thick:.011,exposure:1.45,glow:.8},
};

export class Stage {
  readonly engine:Engine;readonly scene:Scene;readonly camera:FreeCamera;readonly sun:DirectionalLight;readonly fires:PointLight[]=[];
  shadow:ShadowGenerator|null=null;readonly casters:AbstractMesh[]=[];
  quality:Quality='high';theme:Theme='day';
  private pipe:DefaultRenderingPipeline|null=null;private ssao:SSAO2RenderingPipeline|null=null;
  private dome:Mesh;private domeMat:PBRMaterial;private envs=new Map<Theme,CubeTexture>();private skies=new Map<Theme,Texture>();
  /** Gölge haritasının baktığı yer */ readonly focus=new V(0,0,0);private span=0;
  onresize=()=>{};
  constructor(readonly canvas:HTMLCanvasElement){
    this.engine=new Engine(canvas,true,{preserveDrawingBuffer:false,stencil:false,antialias:true,powerPreference:'high-performance',audioEngine:false},false);
    this.engine.disableUniformBuffers=false;
    const s=this.scene=new Scene(this.engine,{useGeometryUniqueIdsMap:true,useMaterialMeshMap:true});
    s.skipPointerMovePicking=true;s.skipPointerDownPicking=true;s.skipPointerUpPicking=true;s.autoClear=true;s.clearColor=new Color4(0,0,0,1);s.ambientColor=Color3.Black();
    s.detachControl();
    this.camera=new FreeCamera('kamera',new V(0,20,-14),s);this.camera.minZ=.4;this.camera.maxZ=280;this.camera.fov=.62;this.camera.inputs.clear();
    this.sun=new DirectionalLight('gunes',new V(-.4,-1,.4),s);this.sun.autoUpdateExtends=false;this.sun.autoCalcShadowZBounds=false;
    const ip=s.imageProcessingConfiguration;ip.toneMappingEnabled=true;ip.toneMappingType=2;ip.contrast=1.2;
    // Gökyüzü: Blender'da çekilmiş ormanın çevre görüntüsü.
    const p:number[]=[],uv:number[]=[],ix:number[]=[],nu=48,nv=24;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=(i/nu-.5)*Math.PI*2,b=j/nv*Math.PI;p.push(Math.sin(b)*Math.sin(a),Math.cos(b),Math.sin(b)*Math.cos(a));uv.push(i/nu,j/nv);}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i;ix.push(a,a+1,a+nu+1,a+1,a+nu+2,a+nu+1);}
    const d=new VertexData();d.positions=p;d.uvs=uv;d.indices=ix;this.dome=new Mesh('gok',s);d.applyToMesh(this.dome);
    this.dome.scaling.setAll(120);this.dome.infiniteDistance=false;this.dome.applyFog=false;this.dome.isPickable=false;
    const m=this.domeMat=new PBRMaterial('gok',s);m.unlit=true;m.backFaceCulling=false;m.fogEnabled=false;m.metallic=0;m.roughness=1;this.dome.material=m;
    addEventListener('resize',()=>this.resize());
  }
  /** Temanın ışığını ve gökyüzünü yükler. */
  async loadTheme(t:Theme,loader:Loader){
    if(!this.envs.has(t)){
      loader.total++;
      const f=LOOK[t].file,[env,sky]=await Promise.all([
        new Promise<CubeTexture>((ok,no)=>{const c:CubeTexture=new CubeTexture(artUrl(f+'_env.bin'),this.scene,null,false,null,()=>{loader.done++;ok(c);},m=>no(Error(m??'env')),undefined,true,'.env');}),
        loader.texture('sky_'+f,{aniso:2}),
      ]);
      env.gammaSpace=false;
      this.envs.set(t,env);this.skies.set(t,sky);
    }
  }
  setTheme(t:Theme){
    this.theme=t;const l=LOOK[t],s=this.scene;
    s.environmentTexture=this.envs.get(t)!;s.environmentIntensity=l.env;
    this.domeMat.albedoTexture=this.skies.get(t)!;this.domeMat.albedoColor=new Color3(l.sky,l.sky,l.sky);
    s.fogMode=Scene.FOGMODE_EXP2;s.fogColor=l.fog;s.fogDensity=l.thick;
    this.sun.diffuse=l.sun;this.sun.specular=l.sun;this.sun.intensity=l.power;
    const [el,az]=l.at.map(x=>x*Math.PI/180);
    this.sun.direction=new V(-Math.cos(el)*Math.cos(az),-Math.sin(el),-Math.cos(el)*Math.sin(az));
    s.imageProcessingConfiguration.exposure=l.exposure;
    if(this.pipe)this.pipe.bloomWeight=l.glow;
    for(const f of this.fires)f.setEnabled(t!=='day'&&this.quality!=='low');
    this.span=0;
  }
  setQuality(q:Quality){
    this.quality=q;const o=LEVEL[q],s=this.scene;
    this.shadow?.dispose();this.shadow=null;this.span=0;
    if(o.shadow){
      const g=this.shadow=new ShadowGenerator(o.shadow,this.sun);
      g.usePercentageCloserFiltering=true;g.filteringQuality=q==='medium'?ShadowGenerator.QUALITY_LOW:ShadowGenerator.QUALITY_HIGH;
      g.bias=.0016;g.normalBias=.012;g.transparencyShadow=false;g.setDarkness(0);
      const map=g.getShadowMap()!;map.renderList=this.casters;map.refreshRate=1;
      // Yalnız görünen bölgeye gölgesi düşebilecek parçalar çizilir.
      const list:AbstractMesh[]=[];
      map.getCustomRenderList=()=>{
        list.length=0;const r=this.span+4,d=this.sun.direction,f=this.focus;
        for(const m of this.casters){
          if(!m.isEnabled())continue;const b=m.getBoundingInfo().boundingBox,h=Math.max(0,b.maximumWorld.y)/Math.max(.2,-d.y),dx=d.x*h,dz=d.z*h,lo=b.minimumWorld,hi=b.maximumWorld;
          if(m.alwaysSelectAsActiveMesh||Math.min(lo.x,lo.x+dx)<f.x+r&&Math.max(hi.x,hi.x+dx)>f.x-r&&Math.min(lo.z,lo.z+dz)<f.z+r&&Math.max(hi.z,hi.z+dz)>f.z-r)list.push(m);
        }
        return list;
      };
    }
    this.pipe?.dispose();this.pipe=null;this.ssao?.dispose();this.ssao=null;
    if(o.post){
      const p=this.pipe=new DefaultRenderingPipeline('son',true,s,[this.camera]);
      p.samples=4;p.fxaaEnabled=true;p.bloomEnabled=true;p.bloomThreshold=.86;p.bloomKernel=72;p.bloomScale=.5;p.bloomWeight=LOOK[this.theme].glow;
      p.imageProcessing.vignetteEnabled=true;p.imageProcessing.vignetteWeight=1.6;p.imageProcessing.vignetteColor=new Color4(0,.05,.03,0);p.imageProcessing.vignetteStretch=.4;
      p.depthOfFieldBlurLevel=DepthOfFieldEffectBlurLevel.Medium;
      if(o.ssao){const a=this.ssao=new SSAO2RenderingPipeline('ssao',s,{ssaoRatio:.5,blurRatio:1},[this.camera]);a.radius=1.6;a.totalStrength=1.1;a.samples=12;a.expensiveBlur=true;a.maxZ=160;a.minZAspect=.4;}
    }
    this.resize();
  }
  /** Menüde arka planı bulanıklaştırır (yalnız High ve Ultra). */
  focusBlur(distance:number|null){
    if(!this.pipe)return;
    const on=distance!==null;
    if(this.pipe.depthOfFieldEnabled!==on)this.pipe.depthOfFieldEnabled=on;
    if(on){const d=this.pipe.depthOfField;d.focusDistance=distance*1000;d.fStop=this.quality==='ultra'?1.6:2;d.focalLength=68;}
  }
  resize(){
    const o=LEVEL[this.quality],w=this.canvas.clientWidth||innerWidth,h=this.canvas.clientHeight||innerHeight;
    const tall=h>w,r=resolution(w,h,Math.min(devicePixelRatio||1,o.dpr),{maxWidth:tall?o.h:o.w,maxHeight:tall?o.w:o.h,fps:60,shadows:true,particles:0,detail:0});
    if(this.engine.getRenderWidth()!==r.width||this.engine.getRenderHeight()!==r.height)this.engine.setSize(r.width,r.height);
    this.onresize();
  }
  cast(...m:AbstractMesh[]){this.casters.push(...m);}
  uncast(m:AbstractMesh){const i=this.casters.indexOf(m);if(i>=0)this.casters.splice(i,1);}
  /** Gölge haritasını bakılan yere taşır. Kenarlar titremesin diye doku adımına yuvarlanır. */
  aim(x:number,z:number,span:number,haze=1){
    this.dome.position.set(this.camera.position.x,0,this.camera.position.z);
    this.scene.fogDensity=LOOK[this.theme].thick*haze;
    const l=this.sun,size=LEVEL[this.quality].shadow||1024;
    if(Math.abs(span-this.span)>this.span*.08){this.span=span;l.orthoLeft=l.orthoBottom=-span;l.orthoRight=l.orthoTop=span;l.shadowMinZ=1;l.shadowMaxZ=110;}
    const d=l.direction,texel=this.span*2/size;
    // Işık düzleminde yuvarla
    const right=V.Cross(V.Up(),d).normalize(),up=V.Cross(d,right);
    const p=new V(x,0,z),a=Math.round(V.Dot(p,right)/texel)*texel,b=Math.round(V.Dot(p,up)/texel)*texel,c=V.Dot(p,d);
    const q=right.scale(a).add(up.scale(b)).add(d.scale(c));
    l.position.copyFrom(q.subtract(d.scale(55)));this.focus.copyFrom(p);
  }
}
