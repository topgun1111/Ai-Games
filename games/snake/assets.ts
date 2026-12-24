import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer';
import {BoundingInfo} from '@babylonjs/core/Culling/boundingInfo';
import {Vector3} from '@babylonjs/core/Maths/math.vector';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import type {Scene} from '@babylonjs/core/scene';
import type {Engine} from '@babylonjs/core/Engines/engine';
import '@babylonjs/core/Meshes/thinInstanceMesh';

/** scripts/art/snake/pack.py ile üretilen model dosyasını ve dokuları okur. */
const urls=import.meta.glob('./art/*.{webp,bin}',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export const artUrl=(name:string)=>{const u=urls['./art/'+name];if(!u)throw Error('Eksik dosya: '+name);return new URL(u,document.baseURI).href;};
export const hasArt=(name:string)=>'./art/'+name in urls;

interface Entry {v:number;i:number;p:number;n:number;t:number;c:number;x:number}
/** [x, z, y, dönüş, ölçek] */
export type Place=[number,number,number,number,number];
export class Models {
  readonly place:Record<string,Place[]>;readonly rocks:[number,number,number,number,number,number][];
  private entries:Record<string,Entry>;private base:number;
  constructor(private data:ArrayBuffer){
    const n=new Uint32Array(data,0,1)[0],head=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,n))) as {mesh:Record<string,Entry>;place:Record<string,Place[]>;rocks:[number,number,number,number,number,number][]};
    this.entries=head.mesh;this.place=head.place;this.rocks=head.rocks;this.base=4+n;
  }
  /** Ham köşe konumları; gövde birleştirme gibi işler için. */
  raw(name:string){
    const e=this.entries[name],b=this.base;
    return {v:e.v,p:new Float32Array(this.data,b+e.p,e.v*3),n:new Int8Array(this.data,b+e.n,e.v*4),uv:new Float32Array(this.data,b+e.t,e.v*2),c:new Uint8Array(this.data,b+e.c,e.v*4),i:e.v>65535?new Uint32Array(this.data,b+e.x,e.i):new Uint16Array(this.data,b+e.x,e.i)};
  }
  mesh(name:string,scene:Scene,newName=name):Mesh{
    const e=this.entries[name];if(!e)throw Error('Eksik model: '+name);
    const r=this.raw(name),engine=scene.getEngine(),m=new Mesh(newName,scene);
    m.setVerticesData(VertexBuffer.PositionKind,r.p.slice(),false,3);
    const buf=(kind:string,data:Int8Array|Uint8Array,type:number,size:number)=>m.setVerticesBuffer(new VertexBuffer(engine as Engine,data.slice() as unknown as Float32Array,kind,false,false,4,false,0,size,type,true,true));
    buf(VertexBuffer.NormalKind,r.n,VertexBuffer.BYTE,3);
    m.setVerticesData(VertexBuffer.UVKind,r.uv.slice(),false,2);
    buf(VertexBuffer.ColorKind,r.c,VertexBuffer.UNSIGNED_BYTE,4);
    m.setIndices(r.i.slice() as unknown as Uint16Array,e.v);
    m.hasVertexAlpha=false;m.isPickable=false;m.receiveShadows=true;
    return m;
  }
}
/** Sabit parçalar için: aynı ağın birçok kopyası tek çizimde. */
export function instances(m:Mesh,places:readonly Place[]){
  const a=new Float32Array(places.length*16);
  let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;
  const b=m.getBoundingInfo().boundingBox,rad=Math.hypot(Math.max(-b.minimum.x,b.maximum.x),Math.max(-b.minimum.z,b.maximum.z));
  places.forEach(([x,z,y,r,k],i)=>{
    const c=Math.cos(r)*k,s=Math.sin(r)*k,o=i*16;
    a[o]=c;a[o+2]=-s;a[o+5]=k;a[o+8]=s;a[o+10]=c;a[o+12]=x;a[o+13]=y;a[o+14]=z;a[o+15]=1;
    x0=Math.min(x0,x-rad*k);x1=Math.max(x1,x+rad*k);z0=Math.min(z0,z-rad*k);z1=Math.max(z1,z+rad*k);y0=Math.min(y0,y+b.minimum.y*k);y1=Math.max(y1,y+b.maximum.y*k);
  });
  m.thinInstanceSetBuffer('matrix',a,16,true);
  m.setBoundingInfo(new BoundingInfo(new Vector3(x0,y0-.3,z0),new Vector3(x1,y1+.3,z1)));
  m.doNotSyncBoundingInfo=true;
  return m;
}

export class Loader {
  total=1;done=0;
  constructor(private scene:Scene,private onprogress:(share:number)=>void){}
  private step(){this.done++;this.onprogress(Math.min(1,this.done/this.total));}
  async models(){this.total++;const r=await fetch(artUrl('models.bin'));if(!r.ok)throw Error('models.bin HTTP '+r.status);const b=await r.arrayBuffer();this.step();return new Models(b);}
  /** v=0 resmin ilk satırıdır (invertY kapalı). */
  texture(name:string,o:{color?:boolean;clamp?:boolean;aniso?:number;mips?:boolean}={}):Promise<Texture>{
    this.total++;
    return new Promise((ok,no)=>{
      const t:Texture=new Texture(artUrl(name+'.webp'),this.scene,o.mips===false,false,Texture.TRILINEAR_SAMPLINGMODE,()=>{this.step();ok(t);},(m)=>no(Error(name+': '+(m??''))));
      t.anisotropicFilteringLevel=o.aniso??4;
      t.wrapU=t.wrapV=o.clamp?Texture.CLAMP_ADDRESSMODE:Texture.WRAP_ADDRESSMODE;
    });
  }
}
