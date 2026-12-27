import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer';
import {BoundingInfo} from '@babylonjs/core/Culling/boundingInfo';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial';
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {Color3} from '@babylonjs/core/Maths/math.color';
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector';
import type {BankWord} from '../../engine/bank';
import type {WordPictures} from '../../engine/pictures';
import type {Models} from './assets';
import type {Stage} from './scene';
import {BADGE,drawLabel,drawSpare,LABEL_H,LABEL_W} from './label';
import {BERRIES,FRUITS,WORMS,showsPicture,type Game,type Mode} from './rules';
import type {SnakeView} from './snake';

const FRUIT=['orange','apple','plum','peach','melon','lemon'];
/** Etiket kenarı ve su damlası rengi */
export const JUICE=['#ff8a00','#d8202a','#7a2a8c','#ff7a4a','#3f8f2f','#f2c200'];
const HALF=[.94,.95,1.0,.95,.95,.96];
export const WORM_COLORS=['#ff5fa2','#38d6ff','#ffd21f','#8f6bff','#7be04a','#ff8a2b'].map(c=>Color3.FromHexString(c).toLinearSpace());
export const BERRY_COLORS=['#5a7bff','#ff2f63','#ffb020','#ff2a35'].map(c=>Color3.FromHexString(c));
const wide=new BoundingInfo(new V(-34,-1,-34),new V(34,6,34));
const bounce=(t:number)=>{t=Math.min(1,t);const c=1.9;return 1+(c+1)*(t-1)**3+c*(t-1)**2;};

class Swarm {
  readonly data:Float32Array;private used=0;
  constructor(readonly mesh:Mesh,max:number,color=false){this.data=new Float32Array(max*16);mesh.thinInstanceSetBuffer('matrix',this.data,16,false);mesh.doNotSyncBoundingInfo=true;mesh.setBoundingInfo(wide);if(color)this.color=new Float32Array(max*4);if(this.color)mesh.thinInstanceSetBuffer('instanceColor',this.color,4,false);}
  color?:Float32Array;
  begin(){this.used=0;}
  /** a: yatay dönüş, k: ölçek, sy: dikey ezilme */
  put(x:number,y:number,z:number,a:number,k:number,sy=k,c?:Color3){
    const o=this.used*16,d=this.data,cs=Math.cos(a)*k,sn=Math.sin(a)*k;
    d[o]=cs;d[o+1]=0;d[o+2]=-sn;d[o+3]=0;d[o+4]=0;d[o+5]=sy;d[o+6]=0;d[o+7]=0;d[o+8]=sn;d[o+9]=0;d[o+10]=cs;d[o+11]=0;d[o+12]=x;d[o+13]=y;d[o+14]=z;d[o+15]=1;
    if(c&&this.color){const q=this.used*4;this.color[q]=c.r;this.color[q+1]=c.g;this.color[q+2]=c.b;this.color[q+3]=1;}
    this.used++;
  }
  /** Sayı hiç sıfıra inmez: sıfırken derlenen gölgelendirici kopya rengini tanımaz. */
  end(){const on=this.used>0;if(!on)this.put(0,-50,0,0,0);this.mesh.thinInstanceCount=this.used;this.mesh.thinInstanceBufferUpdated('matrix');if(this.color)this.mesh.thinInstanceBufferUpdated('instanceColor');this.mesh.setEnabled(on);}
}

interface Face {mesh:Mesh;tex:DynamicTexture;mat:PBRMaterial}
/** faces: yazılı etiket ve resimli yuvarlak etiket */
interface FruitNode {node:TransformNode;faces:[Face,Face];shown:number;/** Son boyama; geç inen eski resim yenisinin üstüne yazmasın */ job:number;/** Etikette şu an yazan kelime */ word:BankWord|null;/** Etiketin çizildiği tuval; küçük ekranda aynısı büyük gösterilir */ canvas:HTMLCanvasElement|null}
export class Things {
  private fruits:FruitNode[]=[];private berries:Swarm[]=[];private seg:Swarm;private heads:Swarm;private eyes:Swarm;
  private magnet:TransformNode;private moth:TransformNode;private wings:Mesh[]=[];
  readonly mothAt=new V(0,3,0);private mothOn=0;
  private game:Game|null=null;
  pictures:WordPictures|null=null;mode:Mode='tr';
  constructor(private stage:Stage,models:Models,t:{fruits:Texture;fruits_n:Texture;leaf:Texture},plain:PBRMaterial){
    const s=stage.scene;
    const skin=new PBRMaterial('meyve',s);skin.metallic=0;skin.roughness=.36;skin.albedoTexture=t.fruits;skin.albedoColor=new Color3(2.15,2.15,2.15);skin.bumpTexture=t.fruits_n;skin.clearCoat.isEnabled=true;skin.clearCoat.intensity=.38;skin.clearCoat.roughness=.14;
    // Sekiz meyve altı türden gelir.
    Array.from({length:FRUITS},(_,i)=>i).forEach(i=>{
      const k=i%6,name=FRUIT[k];
      const node=new TransformNode('meyve'+i,s),f=models.mesh('fruit_'+name,s),stem=models.mesh('stem_'+name,s),st=models.mesh('sticker_'+name,s);
      const uv=f.getVerticesData(VertexBuffer.UVKind)!;for(let j=0;j<uv.length;j+=2){uv[j]=(k%2+uv[j])/2;uv[j+1]=(Math.floor(k/2)+uv[j+1])/3;}f.setVerticesData(VertexBuffer.UVKind,uv,false,2);
      f.material=skin;stem.material=plain;
      f.parent=stem.parent=node;
      const face=(m:Mesh,w:number,h:number):Face=>{
        const tex=new DynamicTexture('etiket'+i,{width:w,height:h},s,true,Texture.TRILINEAR_SAMPLINGMODE);tex.anisotropicFilteringLevel=8;tex.wrapU=tex.wrapV=Texture.CLAMP_ADDRESSMODE;
        const p=new PBRMaterial('etiket'+i,s);p.metallic=0;p.roughness=.5;p.albedoTexture=tex;p.albedoColor=new Color3(1.2,1.2,1.2);p.emissiveTexture=tex;p.clearCoat.isEnabled=true;p.clearCoat.intensity=.2;p.clearCoat.roughness=.25;p.backFaceCulling=false;
        const su=m.getVerticesData(VertexBuffer.UVKind)!;for(let k=1;k<su.length;k+=2)su[k]=1-su[k];m.setVerticesData(VertexBuffer.UVKind,su,false,2);m.material=p;m.parent=node;m.setEnabled(false);return {mesh:m,tex,mat:p};
      };
      const faces:[Face,Face]=[face(st,LABEL_W,LABEL_H),face(models.mesh('badge_'+name,s),BADGE,BADGE)];
      stage.cast(f,stem);node.setEnabled(false);
      this.fruits.push({node,faces,shown:-1,job:0,word:null,canvas:null});
    });
    const shiny=new PBRMaterial('tane',s);shiny.metallic=0;shiny.roughness=.24;shiny.albedoColor=new Color3(2.1,2.1,2.1);shiny.clearCoat.isEnabled=true;shiny.clearCoat.intensity=.5;shiny.clearCoat.roughness=.1;shiny.backFaceCulling=false;
    for(let i=0;i<4;i++){const m=models.mesh('berry_'+i,s);m.material=shiny;stage.cast(m);this.berries.push(new Swarm(m,BERRIES));}
    const soft=new PBRMaterial('tirtil',s);soft.metallic=0;soft.roughness=.42;soft.albedoColor=new Color3(2.2,2.2,2.2);soft.sheen.isEnabled=true;soft.sheen.intensity=.4;
    const w=(n:string,m:PBRMaterial,k:number,c:boolean)=>{const x=models.mesh(n,s);x.material=m;stage.cast(x);return new Swarm(x,k,c);};
    this.seg=w('worm_seg',soft,WORMS*8,true);this.heads=w('worm_head',soft,WORMS,true);this.eyes=w('worm_eyes',shiny,WORMS,false);
    // Mıknatıs
    const red=new PBRMaterial('miknatis',s);red.metallic=0;red.roughness=.2;red.albedoColor=new Color3(2,2,2);red.clearCoat.isEnabled=true;red.clearCoat.intensity=1;red.clearCoat.roughness=.05;red.emissiveColor=new Color3(.10,.01,.02);
    this.magnet=new TransformNode('miknatis',s);const g=models.mesh('magnet',s);g.material=red;g.parent=this.magnet;stage.cast(g);
    // Kılavuz kelebek
    const wing=new PBRMaterial('kanat',s);wing.metallic=0;wing.roughness=.4;wing.albedoTexture=t.leaf;wing.albedoColor=new Color3(2,2,2);wing.emissiveTexture=t.leaf;wing.emissiveColor=new Color3(.55,.75,1.1);wing.transparencyMode=PBRMaterial.PBRMATERIAL_ALPHATEST;wing.useAlphaFromAlbedoTexture=true;wing.alphaCutOff=.4;wing.backFaceCulling=false;wing.twoSidedLighting=true;
    this.moth=new TransformNode('kelebek',s);const b=models.mesh('moth_body',s);b.material=plain;b.parent=this.moth;
    for(const side of [1,-1]){const x=models.mesh('wing',s);x.material=wing;x.parent=this.moth;x.scaling.x=side;stage.cast(x);this.wings.push(x);}
    this.moth.setEnabled(false);
  }
  setNight(on:boolean,sunset:boolean){const e=on?.55:sunset?.45:.40;for(const f of this.fruits)for(const x of f.faces)x.mat.emissiveColor=new Color3(e,e,e);}
  private paint(i:number,game:Game){
    const f=this.fruits[i],w=game.fruits[i];f.shown=w.id;f.word=null;
    const job=++f.job,round=!!this.pictures&&showsPicture(w.word,this.mode),face=f.faces[round?1:0],c=document.createElement('canvas');c.width=round?BADGE:LABEL_W;c.height=round?BADGE:LABEL_H;f.canvas=round?c:null;
    f.faces[0].mesh.setEnabled(false);f.faces[1].mesh.setEnabled(false);
    const g=c.getContext('2d')!,put=()=>{if(f.job!==job)return;(face.tex.getContext() as unknown as CanvasRenderingContext2D).drawImage(c,0,0);face.tex.update(false);face.mesh.setEnabled(true);f.word=w.word;};
    // Resim inmezse birkaç kez daha denenir; etiket boş kalmasın diye bu arada emojisi ya da yazısı durur.
    const draw=async(left:number):Promise<void>=>{
      try{await drawLabel(g,w.word,this.mode,JUICE[w.kind],this.pictures);put();}
      catch{if(f.job!==job)return;drawSpare(g,w.word);put();if(left>0){await new Promise(r=>setTimeout(r,900));if(f.job===job)await draw(left-1);}}
    };
    void draw(3);
  }
  /** Oyun dışında (menü) her şeyi gizler. */
  hide(){for(const f of this.fruits){f.node.setEnabled(false);f.shown=-1;}for(const b of [...this.berries,this.seg,this.heads,this.eyes]){b.begin();b.end();}this.magnet.setEnabled(false);this.moth.setEnabled(false);this.mothOn=0;}
  screenOf(i:number){return this.fruits[i].node.position;}
  /** Resimli etiketin tuvali; henüz çizilmediyse ya da etiket yazıysa null. */
  badge(i:number){const f=this.fruits[i];return f.word?f.canvas:null;}
  /** Küçük ekranda yazılar ekranda gösterilir; meyvenin üstündeki küçük etiket gizlenir. */
  bare=false;
  /** Meyvelerin etiketinde o an yazan kelimeler (test ve küçük ekran yazıları için). */
  get words(){return this.fruits.map(f=>f.word);}

  update(game:Game,snake:SnakeView,time:number,dt:number){
    // Yeni turda numaralar baştan başlar; önceki turun etiketi kalmasın diye hepsi yeniden çizilir.
    if(this.game!==game){this.game=game;for(const f of this.fruits){f.shown=-1;f.word=null;}}
    const R=game.fruitR;
    game.fruits.forEach((f,i)=>{
      const n=this.fruits[i],p=n.node;
      if(n.shown!==f.id)this.paint(i,game);
      p.setEnabled(true);for(const x of n.faces)x.mesh.isVisible=!this.bare;
      const h=R*HALF[f.kind]*.96,sway=Math.sin(time*1.5+i*1.7);
      if(f.state==='eaten'){
        // Ağza doğru küçülerek uçar.
        const t=f.gone,q=t*t,k=R*(1-q*.93);
        p.position.set(f.x+(snake.mouth.x-f.x)*q,h*(1-q)+snake.mouth.y*q+Math.sin(t*Math.PI)*.6,f.z+(snake.mouth.z-f.z)*q);
        p.scaling.setAll(k);p.rotation.set(-t*1.2,0,t*2.2);
        if(t>=1)p.setEnabled(false);
        return;
      }
      if(f.state==='spat'){
        const t=f.gone,k=R*(1-Math.max(0,(t-.72)/.28)**2);
        p.position.set(f.x,h*Math.max(.1,k/R)+Math.abs(Math.sin(t*Math.PI*2.4))*2.2*(1-t),f.z);p.scaling.setAll(Math.max(.001,k));p.rotation.set(f.vz*t*.9,0,-f.vx*t*.9);
        return;
      }
      const g=f.state==='grow'?bounce(f.grow):1,near=Math.max(0,1-Math.hypot(f.x-game.x,f.z-game.z)/6);
      const beat=game.guide&&f.word===game.target?.05*Math.sin(time*7):0;
      const k=Math.max(.001,R*g*(1+beat)),squash=1+.018*sway+near*.03*Math.sin(time*14);
      p.position.set(f.x,h*g*(1+beat)*squash,f.z);p.scaling.set(k*(2-squash),k*squash,k*(2-squash));p.rotation.set(.03*Math.sin(time*1.1+i),0,.035*sway);
    });
    for(let i=game.fruits.length;i<this.fruits.length;i++)this.fruits[i].node.setEnabled(false);
    for(const b of this.berries)b.begin();
    for(const b of game.berries){const g=bounce(b.grow),k=b.size*g;this.berries[b.kind].put(b.x,k*.88+.05*Math.sin(time*2.4+b.id),b.z,b.id*1.7+time*.25,Math.max(.001,k));}
    for(const b of this.berries)b.end();
    this.seg.begin();this.heads.begin();this.eyes.begin();
    for(const w of game.worms){
      const g=bounce(w.grow),c=WORM_COLORS[w.color];
      for(let j=1;j<=8;j++){
        const p=w.trail[Math.min(w.trail.length-1,j*4)],k=w.size*g*(1-.055*j),up=Math.max(0,Math.sin(time*7-j*.95+w.size*40));
        this.seg.put(p.x,k*.85+up*.16*g,p.z,w.a,k,k*(1+.12*up),j%2?c:c.scale(.72));
      }
      const k=w.size*g*1.12,y=k*1.05+.05*Math.sin(time*7);
      this.heads.put(w.x,y,w.z,Math.PI/2-w.a,k,k,c);this.eyes.put(w.x,y,w.z,Math.PI/2-w.a,k);
    }
    this.seg.end();this.heads.end();this.eyes.end();
    const m=game.magnet;this.magnet.setEnabled(m.on);
    if(m.on){this.magnet.position.set(m.x,1.15+.16*Math.sin(time*2.3),m.z);this.magnet.rotation.set(.35,time*1.3,0);this.magnet.scaling.setAll(.72);}
    this.fly(game,time,dt);
  }
  /** Kelebek: yılanın önünde uçar, doğru meyveye götürür ve üstünde bekler. */
  private fly(game:Game,time:number,dt:number){
    const R=game.fruitR,f=game.guide&&game.running?game.answer:undefined;
    this.mothOn+=((f?1:0)-this.mothOn)*Math.min(1,dt*4);
    if(this.mothOn<.02){this.moth.setEnabled(false);this.mothAt.set(game.x,2.4,game.z);return;}
    if(f){
      const dx=f.x-game.x,dz=f.z-game.z,d=Math.hypot(dx,dz)||1,lead=Math.min(d,5.5),near=d<8.5;
      const goal=near?new V(f.x+Math.cos(time*1.6)*.7,R*2.05+.5+.2*Math.sin(time*3),f.z-.6+Math.sin(time*1.6)*.7):new V(game.x+dx/d*lead+Math.sin(time*2.1)*.7,2.7+.4*Math.sin(time*3.1),game.z+dz/d*lead+Math.cos(time*1.8)*.7);
      const v=goal.subtract(this.mothAt),k=1-Math.exp(-dt*3.6);this.mothAt.addInPlace(v.scale(k));
      if(v.x*v.x+v.z*v.z>.05){const want=Math.atan2(v.x,v.z),r=this.moth.rotation.y;this.moth.rotation.y=r+Math.atan2(Math.sin(want-r),Math.cos(want-r))*Math.min(1,dt*7);}
    }
    this.moth.setEnabled(true);this.moth.position.copyFrom(this.mothAt);this.moth.rotation.x=-.25;this.moth.scaling.setAll(1.15*this.mothOn);
    const a=.25+.95*Math.sin(time*17);this.wings[0].rotation.z=a;this.wings[1].rotation.z=-a;
  }
}
