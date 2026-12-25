import type {Scene} from '@babylonjs/core/scene';
import {Mesh} from '@babylonjs/core/Meshes/mesh';
import '@babylonjs/core/Meshes/instancedMesh';
import {VertexData} from '@babylonjs/core/Meshes/mesh.vertexData';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {Color3} from '@babylonjs/core/Maths/math.color';

/** Işığı resmine işlenmiş model (scripts/art/taxi/bake.py). Çizerken ışık hesaplanmaz. */
export function baked(tex:Texture,scene:Scene):StandardMaterial{
  const m=new StandardMaterial('m',scene);m.disableLighting=true;m.emissiveTexture=tex;m.diffuseColor=Color3.Black();m.specularColor=Color3.Black();m.emissiveColor=Color3.Black();return m;
}
const files=import.meta.glob<string>('./models/*',{query:'?url',import:'default',eager:true});
export const file=(name:string)=>{const u=files['./models/'+name];if(!u)throw Error('Model yok: '+name);return u;};
const waiting=new Map<string,Promise<Mesh>>();
/** Gizli ana parça; kullanılacak yerlere createInstance ile konur. */
export const model=(name:string,scene:Scene):Promise<Mesh>=>{let p=waiting.get(name);if(!p)waiting.set(name,p=load(name,scene).catch(e=>{waiting.delete(name);throw e;}));return p;};
async function load(name:string,scene:Scene):Promise<Mesh>{
  const r=await fetch(file(name+'.bin'));if(!r.ok)throw Error(`${name}: ${r.status}`);const b=await r.arrayBuffer(),d=new DataView(b);if(d.getUint32(0,false)!==0x54583100)throw Error(name+': tanınmayan model');
  const n=d.getUint32(4,true),t=d.getUint32(8,true),f=(i:number)=>d.getFloat32(12+i*4,true),v=new Uint16Array(b,36,n*5),raw=b.slice(36+n*10),idx=n<65536?new Uint16Array(raw,0,t*3):new Uint32Array(raw,0,t*3);
  const pos=new Float32Array(n*3),uv=new Float32Array(n*2);
  for(let i=0;i<n;i++){for(let k=0;k<3;k++)pos[i*3+k]=f(k)+v[i*5+k]/65535*f(3+k);uv[i*2]=v[i*5+3]/65535;uv[i*2+1]=v[i*5+4]/65535;}
  const m=new Mesh(name,scene),x=new VertexData();x.positions=pos;x.uvs=uv;x.indices=idx;x.applyToMesh(m);
  await new Promise<void>((ok,no)=>{const tex=new Texture(file(name+'.webp'),scene,false,true,Texture.TRILINEAR_SAMPLINGMODE,()=>ok(),e=>no(Error(e)));tex.anisotropicFilteringLevel=4;m.material=baked(tex,scene);});
  m.isVisible=false;m.isPickable=false;return m;
}
