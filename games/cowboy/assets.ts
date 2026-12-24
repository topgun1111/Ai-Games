import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {CubeTexture} from '@babylonjs/core/Materials/Textures/cubeTexture';
import '@babylonjs/core/Materials/Textures/Loaders/envTextureLoader';
import type {Scene} from '@babylonjs/core/scene';
import type {Material} from '@babylonjs/core/Materials/material';

/** scripts/art/cowboy/pack.py ile üretilen dosyalar. */
const urls=import.meta.glob('./art/*.{webp,bin}',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export const artUrl=(name:string)=>{const u=urls['./art/'+name];if(!u)throw Error('Eksik dosya: '+name);return new URL(u,document.baseURI).href;};

interface Part {v:[number,number];i:[number,number]}
export class Models {
  private head:Record<string,Record<string,Part>>;private base:number;
  constructor(private data:ArrayBuffer){const n=new Uint32Array(data,0,1)[0];this.head=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,n)));this.base=4+n;}
  /** Modelin her malzemesi için bir ağ. Köşe başına: konum (3 float), normal + gölgelik (4 int8). */
  parts(name:string,scene:Scene,material:(name:string)=>Material):Mesh[]{
    const parts=this.head[name];if(!parts)throw Error('Eksik model: '+name);
    return Object.entries(parts).map(([mat,p])=>{
      const [vs,vn]=p.v,[is,n]=p.i,view=new DataView(this.data,this.base+vs,vn*16),pos=new Float32Array(vn*3),nor=new Float32Array(vn*3),uv=new Float32Array(vn*2),col=new Float32Array(vn*4);
      for(let k=0;k<vn;k++){
        const o=k*16,x=view.getFloat32(o,true),y=view.getFloat32(o+4,true),z=view.getFloat32(o+8,true),nx=view.getInt8(o+12)/127,ny=view.getInt8(o+13)/127,nz=view.getInt8(o+14)/127,a=view.getUint8(o+15)/255;
        pos.set([x,z,y],k*3);nor.set([nx,nz,ny],k*3);const ax=Math.abs(nx),ay=Math.abs(ny),az=Math.abs(nz),X=ax>=ay&&ax>=az,Z=!X&&az>ay;uv.set([X?y:x,Z?y:z],k*2);const g=.25+.75*a;col.set([g,g,g,1],k*4);
      }
      const d=new VertexData();d.positions=pos;d.normals=nor;d.uvs=uv;d.colors=col;const I=new Uint32Array(this.data.slice(this.base+is,this.base+is+n*4));for(let k=0;k<n;k+=3){const a=I[k+1];I[k+1]=I[k+2];I[k+2]=a;}d.indices=I; // y ile z yer değişince üçgenlerin yönü de döner
      const m=new Mesh(name+'_'+mat,scene);d.applyToMesh(m);m.hasVertexAlpha=false;m.isPickable=false;m.material=material(mat);return m;
    });
  }
}
export class Loader {
  total=1;done=0;
  constructor(readonly scene:Scene,private onprogress:(share:number)=>void){}
  private step(){this.done++;this.onprogress(Math.min(1,this.done/this.total));}
  async models(){this.total++;const r=await fetch(artUrl('models.bin'));if(!r.ok)throw Error('models.bin HTTP '+r.status);const b=await r.arrayBuffer();this.step();return new Models(b);}
  texture(name:string,o:{clamp?:boolean;aniso?:number;mips?:boolean}={}):Promise<Texture>{
    this.total++;
    return new Promise((ok,no)=>{
      const t:Texture=new Texture(artUrl(name+'.webp'),this.scene,o.mips===false,true,o.mips===false?Texture.BILINEAR_SAMPLINGMODE:Texture.TRILINEAR_SAMPLINGMODE,()=>{this.step();ok(t);},m=>no(Error(name+': '+(m??''))));
      t.anisotropicFilteringLevel=o.aniso??1;t.wrapU=t.wrapV=o.clamp?Texture.CLAMP_ADDRESSMODE:Texture.WRAP_ADDRESSMODE;
    });
  }
  env(name:string):Promise<CubeTexture>{
    this.total++;
    return new Promise((ok,no)=>{const c:CubeTexture=new CubeTexture(artUrl(name+'_env.bin'),this.scene,null,false,null,()=>{c.gammaSpace=false;this.step();ok(c);},m=>no(Error(m??'env')),undefined,true,'.env');});
  }
  image(name:string):Promise<HTMLImageElement>{
    this.total++;
    return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{this.step();ok(i);};i.onerror=()=>no(Error(name));i.src=artUrl(name+'.webp');});
  }
}
