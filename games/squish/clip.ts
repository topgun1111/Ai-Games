import strong from './clip/strong.json';import curl from './clip/curl.json';
import strongUrl from './clip/strong.bin?url';import curlUrl from './clip/curl.bin?url';
import boyWide from './clip/boy.webp?url';import girlWide from './clip/girl.webp?url';
import type {Who} from './rules';
/** Karakterin kareleri. Kareler sıkıştırılmış durur; yalnız gerekenler açılır, böylece telefonda az bellek tutar. */
export class Clip{
  /** Aynı sahnenin boş ve geniş resmi */readonly plate=new Image();
  private data?:Blob;private open=new Map<number,ImageBitmap|HTMLImageElement|null>();
  constructor(private index:number[][],private url:string,wide:string,/** Arka planın rengi */readonly wall:string,readonly idle:[[number,number],[number,number]],/** Ezilmeye başladığı ve değişimin bittiği kare */readonly from:number,readonly to:number,/** Yanlışta ezilip geri geldiği kare */readonly dent:number){this.plate.src=wide;}
  async load(){const u=this.url;if(u.startsWith('data:')){const s=atob(u.slice(u.indexOf(',')+1)),b=new Uint8Array(s.length);for(let i=0;i<b.length;i++)b[i]=s.charCodeAt(i);this.data=new Blob([b]);}else{const r=await fetch(u);if(!r.ok)throw Error('HTTP '+r.status);this.data=await r.blob();}}
  /** Yavaş yerlerde bir kare iki kez gösterilir. */
  at(f:number){let i=0;while(i+1<this.index.length&&this.index[i+1][0]<=f)i++;return i;}
  want(f:number){
    const i=this.at(f);if(this.open.has(i)||!this.data)return;this.open.set(i,null);const [,o,n]=this.index[i],b=this.data.slice(o,o+n,'image/webp');
    const done=(x:ImageBitmap|HTMLImageElement)=>{this.open.set(i,x);};
    if('createImageBitmap' in window)createImageBitmap(b).then(done,()=>this.open.delete(i));else{const m=new Image(),u=URL.createObjectURL(b);m.onload=()=>{done(m);URL.revokeObjectURL(u);};m.src=u;}
    if(this.open.size>26)for(const [k,v] of this.open){if(this.open.size<=20)break;if(v&&Math.abs(k-i)>9){if('close' in v)v.close();this.open.delete(k);}}
  }
  get(f:number){return this.open.get(this.at(f))||null;}
}
export const CLIPS:Record<Who,Clip>={
  boy:new Clip(strong,strongUrl,boyWide,'#d8962a',[[0,33],[80,95]],34,95,39),
  girl:new Clip(curl,curlUrl,girlWide,'#2f9a8c',[[0,15],[40,56]],15,56,20)
};
