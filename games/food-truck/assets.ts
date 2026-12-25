import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {CubeTexture} from '@babylonjs/core/Materials/Textures/cubeTexture';
import '@babylonjs/core/Materials/Textures/Loaders/envTextureLoader';
import type {Scene} from '@babylonjs/core/scene';
import type {Material} from '@babylonjs/core/Materials/material';

/** scripts/art/food-truck/pack.py ile üretilen dosyalar. */
const urls=import.meta.glob('./art/*.{webp,bin}',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export const artUrl=(name:string)=>{const u=urls['./art/'+name];if(!u)throw Error('Eksik dosya: '+name);return new URL(u,document.baseURI).href;};
export const hasArt=(name:string)=>'./art/'+name in urls;

interface Part{v:[number,number];i:[number,number]}
const linear=Float32Array.from({length:256},(_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});
/** models.bin: köşe başına konum (int16), normal, gölgelik (AO) ve renk (sRGB). Blender'ın z'si burada y olur. */
export class Models{
  private head:Record<string,Record<string,Part>>;private base:number;private made=new Map<string,Mesh[]>();
  constructor(private data:ArrayBuffer,private scene:Scene,private material:(kind:string)=>Material){const n=new Uint32Array(data,0,1)[0];this.head=JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,n)));this.base=4+n;}
  /** Modelin malzeme türü başına bir ağı. İkinci istekte aynı köşeler paylaşılır. */
  parts(name:string):Mesh[]{
    let own=this.made.get(name);if(!own){own=this.build(name);for(const m of own)m.setEnabled(false);this.made.set(name,own);}
    return own.map(m=>{const c=m.clone(m.name,null)!;c.setEnabled(true);c.isPickable=false;return c;});
  }
  private build(name:string){
    const parts=this.head[name];if(!parts)throw Error('Eksik model: '+name);
    return Object.entries(parts).map(([kind,p])=>{
      const [vs,vn]=p.v,[is,n]=p.i,view=new DataView(this.data,this.base+vs,vn*16),pos=new Float32Array(vn*3),nor=new Float32Array(vn*3),col=new Float32Array(vn*4);
      for(let k=0;k<vn;k++){
        const o=k*16,g=kind==='drink'?1:.32+.68*view.getUint8(o+11)/255;pos[k*3]=view.getInt16(o,true)/16000;pos[k*3+1]=view.getInt16(o+4,true)/16000;pos[k*3+2]=view.getInt16(o+2,true)/16000;
        nor[k*3]=view.getInt8(o+8)/126;nor[k*3+1]=view.getInt8(o+10)/126;nor[k*3+2]=view.getInt8(o+9)/126;for(let c=0;c<3;c++)col[k*4+c]=linear[view.getUint8(o+12+c)]*g;col[k*4+3]=1;
      }
      const I=new Uint16Array(this.data.slice(this.base+is,this.base+is+n*2)),d=new VertexData();for(let k=0;k<n;k+=3){const a=I[k+1];I[k+1]=I[k+2];I[k+2]=a;}// y ile z yer değişince üçgenlerin yönü de döner
      d.positions=pos;d.normals=nor;d.colors=col;d.indices=I;const m=new Mesh(name+'_'+kind,this.scene);d.applyToMesh(m);m.hasVertexAlpha=false;m.isPickable=false;m.material=this.material(kind);return m;
    });
  }
}
export class Loader{
  total=1;done=0;
  constructor(readonly scene:Scene,private onprogress:(share:number)=>void){}
  private step(){this.done++;this.onprogress(Math.min(1,this.done/this.total));}
  async bytes(name:string){this.total++;const r=await fetch(artUrl(name));if(!r.ok)throw Error(name+' HTTP '+r.status);const b=await r.arrayBuffer();this.step();return b;}
  texture(name:string,mips=false):Promise<Texture>{
    this.total++;
    return new Promise((ok,no)=>{const t:Texture=new Texture(artUrl(name+'.webp'),this.scene,!mips,true,mips?Texture.TRILINEAR_SAMPLINGMODE:Texture.BILINEAR_SAMPLINGMODE,()=>{this.step();ok(t);},m=>no(Error(name+': '+(m??''))));t.wrapU=t.wrapV=Texture.CLAMP_ADDRESSMODE;});
  }
  env(name:string):Promise<CubeTexture>{
    this.total++;
    return new Promise((ok,no)=>{const c:CubeTexture=new CubeTexture(artUrl(name+'_env.bin'),this.scene,null,false,null,()=>{c.gammaSpace=false;this.step();ok(c);},m=>no(Error(m??'env')),undefined,true,'.env');});
  }
}
