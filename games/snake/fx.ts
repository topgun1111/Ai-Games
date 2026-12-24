import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {CreateIcoSphere} from '@babylonjs/core/Meshes/Builders/icoSphereBuilder';
import {BoundingInfo} from '@babylonjs/core/Culling/boundingInfo';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial';
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {Constants} from '@babylonjs/core/Engines/constants';
import {Color3} from '@babylonjs/core/Maths/math.color';
import {Vector3 as V} from '@babylonjs/core/Maths/math.vector';
import type {Stage,Theme} from './scene';
import {LEVEL} from './scene';

interface Bit {x:number;y:number;z:number;vx:number;vy:number;vz:number;life:number;max:number;size:number;c:Color3;g:number;kind:'glow'|'drop'|'ring'|'mote'|'shade'}
const quad=(scene:Stage['scene'],name:string,flat=false)=>{const m=new Mesh(name,scene),d=new VertexData();d.positions=flat?[-1,0,-1,1,0,-1,1,0,1,-1,0,1]:[-1,-1,0,1,-1,0,1,1,0,-1,1,0];d.uvs=[0,0,1,0,1,1,0,1];d.indices=[0,1,2,0,2,3];d.normals=flat?[0,1,0,0,1,0,0,1,0,0,1,0]:[0,0,-1,0,0,-1,0,0,-1,0,0,-1];d.applyToMesh(m);m.isPickable=false;m.doNotSyncBoundingInfo=true;m.alwaysSelectAsActiveMesh=true;m.setBoundingInfo(new BoundingInfo(new V(-40,-5,-40),new V(40,20,40)));return m;};

/** Işıltı, meyve suyu damlası, halka, ateş böceği ve ışık huzmeleri. */
export class Fx {
  private bits:Bit[]=[];private motes:Bit[]=[];private max=420;
  private glow:Mesh;private drop:Mesh;private shade:Mesh;private ring:Mesh;private shafts:Mesh;private shaftMat:PBRMaterial;
  private buf=new Map<Mesh,{m:Float32Array;c:Float32Array;n:number}>();
  constructor(private stage:Stage){
    const s=stage.scene;
    const dot=(name:string,draw:(g:CanvasRenderingContext2D)=>void)=>{const t=new DynamicTexture(name,{width:128,height:128},s,true,Texture.TRILINEAR_SAMPLINGMODE),g=t.getContext() as unknown as CanvasRenderingContext2D;g.fillStyle='#000';g.fillRect(0,0,128,128);draw(g);t.update(false);return t;};
    const add=(name:string,t:Texture)=>{const m=new PBRMaterial(name,s);m.unlit=true;m.albedoTexture=t;m.alpha=.999;m.transparencyMode=PBRMaterial.PBRMATERIAL_ALPHABLEND;m.alphaMode=Constants.ALPHA_ONEONE;m.backFaceCulling=false;m.disableDepthWrite=true;m.fogEnabled=false;return m;};
    const soft=dot('ışık',g=>{const r=g.createRadialGradient(64,64,0,64,64,62);r.addColorStop(0,'#fff');r.addColorStop(.18,'#bbb');r.addColorStop(.5,'#333');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,128,128);});
    const hoop=dot('halka',g=>{const r=g.createRadialGradient(64,64,40,64,64,63);r.addColorStop(0,'#000');r.addColorStop(.62,'#444');r.addColorStop(.80,'#fff');r.addColorStop(1,'#000');g.fillStyle=r;g.fillRect(0,0,128,128);});
    this.glow=quad(s,'ışıltı');this.glow.material=add('ışıltı',soft);
    this.ring=quad(s,'halka',true);this.ring.material=add('halka',hoop);
    this.drop=CreateIcoSphere('damla',{radius:1,subdivisions:2,flat:false},s);this.drop.isPickable=false;this.drop.doNotSyncBoundingInfo=true;this.drop.alwaysSelectAsActiveMesh=true;
    const wet=new PBRMaterial('damla',s);wet.metallic=0;wet.roughness=.08;wet.clearCoat.isEnabled=true;wet.clearCoat.intensity=.8;wet.albedoColor=new Color3(1.2,1.2,1.2);this.drop.material=wet;
    // Low kalitede gölge yerine koyu leke
    const st=new DynamicTexture('leke',{width:64,height:64},s,true,Texture.TRILINEAR_SAMPLINGMODE),sg=st.getContext() as unknown as CanvasRenderingContext2D,sr=sg.createRadialGradient(32,32,0,32,32,31);sg.clearRect(0,0,64,64);sr.addColorStop(0,'rgba(0,0,0,.72)');sr.addColorStop(.5,'rgba(0,0,0,.42)');sr.addColorStop(1,'rgba(0,0,0,0)');sg.fillStyle=sr;sg.fillRect(0,0,64,64);st.update(false);st.hasAlpha=true;
    const sm=new PBRMaterial('leke',s);sm.unlit=true;sm.albedoColor=Color3.Black();sm.opacityTexture=st;sm.backFaceCulling=false;sm.disableDepthWrite=true;sm.zOffset=-1;
    this.shade=quad(s,'leke',true);this.shade.material=sm;
    for(const m of [this.glow,this.ring,this.drop,this.shade]){const b={m:new Float32Array(this.max*16),c:new Float32Array(this.max*4),n:0};this.buf.set(m,b);m.thinInstanceSetBuffer('matrix',b.m,16,false);m.thinInstanceSetBuffer('instanceColor',b.c,4,false);m.thinInstanceCount=1;m.setEnabled(false);}
    // Işık huzmeleri: güneş yönünde uzanan yumuşak şeritler
    const beam=dot('huzme',g=>{for(let x=0;x<128;x++)for(let y=0;y<128;y+=2){const a=Math.exp(-(((x-64)/24)**2))*Math.sin(y/128*Math.PI)**1.2;const v=Math.round(a*255);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,y,1,2);}});
    this.shaftMat=add('huzme',beam);this.shafts=quad(s,'huzme');this.shafts.material=this.shaftMat;
  }
  setTheme(t:Theme){
    const q=this.stage.quality,many=Math.round((t==='night'?90:46)*LEVEL[q].fx);
    this.motes=Array.from({length:many},(_,i)=>{const a=i*2.4,r=26*Math.sqrt((i+.5)/many);return {x:Math.cos(a)*r,y:.6+(i*7%31)/9,z:Math.sin(a)*r,vx:0,vy:0,vz:0,life:i*1.3,max:0,size:t==='night'?.16+.05*(i%3):.05+.02*(i%3),c:t==='night'?new Color3(1.6,2.6,.6):t==='sunset'?new Color3(.9,.5,.2):new Color3(.5,.48,.3),g:0,kind:'mote'} as Bit;});
    const on=q==='high'||q==='ultra';this.shafts.setEnabled(on);
    if(on){
      const d=this.stage.sun.direction.normalizeToNew(),side=V.Cross(d,V.Up()).normalize(),n=9,m=new Float32Array(n*16);
      for(let i=0;i<n;i++){
        const a=i*2.4+1,r=9+17*Math.sqrt(i/n),w=1.3+.9*(i%3),l=17,cx=Math.cos(a)*r,cz=Math.sin(a)*r,c=new V(cx,0,cz).subtract(d.scale(l*.86)),up=d.scale(-l),f=V.Cross(side,up).normalize();
        m.set([side.x*w,side.y*w,side.z*w,0,up.x,up.y,up.z,0,f.x,f.y,f.z,0,c.x,c.y,c.z,1],i*16);
      }
      this.shafts.thinInstanceSetBuffer('matrix',m,16,true);
      const k=t==='night'?.035:t==='sunset'?.10:.055,sun=this.stage.sun.diffuse;this.shaftMat.albedoColor=new Color3(sun.r*k,sun.g*k,sun.b*k);
    }
  }
  private add(b:Bit){if(this.bits.length<this.max)this.bits.push(b);}
  /** Işık huzmeleri tepeden bakışta görüntüyü soldurur; yalnız menüde görünür. */
  menu(on:boolean){this.shafts.visibility=on?1:0;}
  private count(n:number){return Math.max(2,Math.round(n*LEVEL[this.stage.quality].fx));}
  /** Meyve suyu patlaması */
  splash(x:number,y:number,z:number,color:string,n=26,power=1){
    const c=Color3.FromHexString(color).toLinearSpace();
    for(let i=0;i<this.count(n);i++){const a=Math.random()*6.28,s=(1.5+Math.random()*5)*power;this.add({x,y,z,vx:Math.cos(a)*s,vy:2+Math.random()*6*power,vz:Math.sin(a)*s,life:0,max:.7+Math.random()*.5,size:.07+Math.random()*.16*power,c,g:15,kind:'drop'});}
  }
  sparks(x:number,y:number,z:number,color:Color3,n=16,power=1){
    const c=color.toLinearSpace().scale(2.4);
    for(let i=0;i<this.count(n);i++){const a=Math.random()*6.28,s=(.8+Math.random()*3.4)*power;this.add({x,y,z,vx:Math.cos(a)*s,vy:.8+Math.random()*3.6*power,vz:Math.sin(a)*s,life:0,max:.45+Math.random()*.6,size:.12+Math.random()*.2*power,c,g:3,kind:'glow'});}
  }
  hoop(x:number,z:number,color:Color3,size:number,time=.6){this.add({x,y:.18,z,vx:0,vy:0,vz:0,life:0,max:time,size,c:color.toLinearSpace().scale(1.6),g:0,kind:'ring'});}
  /** Doğru meyvenin altında yanan halka ve başın üstündeki yıldızlar gibi sürekli işaretler tek karelik eklenir. */
  mark(x:number,y:number,z:number,size:number,c:Color3,kind:'glow'|'ring'|'shade'='glow'){this.add({x,y,z,vx:0,vy:0,vz:0,life:0,max:0,size,c,g:0,kind});}
  update(dt:number,time:number){
    for(const b of this.buf.values())b.n=0;
    const cam=this.stage.camera.getWorldMatrix().m,rx=cam[0],ry=cam[1],rz=cam[2],ux=cam[4],uy=cam[5],uz=cam[6];
    const put=(mesh:Mesh,b:Bit,k:number,dim:number)=>{
      const q=this.buf.get(mesh)!;if(q.n>=this.max)return;const o=q.n*16,m=q.m;
      if(mesh===this.glow){m[o]=rx*k;m[o+1]=ry*k;m[o+2]=rz*k;m[o+4]=ux*k;m[o+5]=uy*k;m[o+6]=uz*k;m[o+8]=0;m[o+9]=0;m[o+10]=1;}
      else{m[o]=k;m[o+1]=m[o+2]=m[o+4]=0;m[o+5]=k;m[o+6]=m[o+8]=m[o+9]=0;m[o+10]=k;}
      m[o+3]=m[o+7]=m[o+11]=0;m[o+12]=b.x;m[o+13]=b.y;m[o+14]=b.z;m[o+15]=1;
      q.c[q.n*4]=b.c.r*dim;q.c[q.n*4+1]=b.c.g*dim;q.c[q.n*4+2]=b.c.b*dim;q.c[q.n*4+3]=1;q.n++;
    };
    for(const b of this.motes){b.life+=dt;const w=Math.sin(b.life*.7+b.size*90);const p={...b,x:b.x+Math.sin(b.life*.31+b.z)*1.6,y:b.y+w*.5,z:b.z+Math.cos(b.life*.27+b.x)*1.6};put(this.glow,p,b.size,.35+.65*Math.max(0,Math.sin(b.life*1.4+b.x*3)));}
    this.bits=this.bits.filter(b=>{
      if(b.max===0){put(b.kind==='shade'?this.shade:b.kind==='ring'?this.ring:this.glow,b,b.size,1);return false;}
      b.life+=dt;const t=b.life/b.max;if(t>=1)return false;
      b.vy-=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;
      if(b.kind==='drop'){if(b.y<b.size*.4){b.y=b.size*.4;b.vx*=.3;b.vz*=.3;b.vy=0;}put(this.drop,b,b.size*(1-t**3),1);}
      else if(b.kind==='ring')put(this.ring,b,b.size*(.25+.75*(1-(1-t)**2)),1-t);
      else{b.vx*=1-dt*2;b.vz*=1-dt*2;put(this.glow,b,b.size*(1-t*.5),(1-t)**1.3);}
      return true;
    });
    for(const [m,b] of this.buf){m.thinInstanceCount=Math.max(1,b.n);m.setEnabled(b.n>0);if(b.n){m.thinInstanceBufferUpdated('matrix');m.thinInstanceBufferUpdated('instanceColor');}}
    void time;
  }
}
