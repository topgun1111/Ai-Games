/* Parça sayfası ve boyama. Her parça iki kez çekildi: renk 0 ve renk .5 iken (scripts/art/monster/parts.py). Işık renkle doğrusal
   arttığından her rengin görüntüsü bu ikisinden hesaplanır; parlaklık, gölge ve kenar ışığı çekimin aynısı kalır. */
import type {Paint} from './rules';
/** [sayfada x,y,g,y, merkezin parçadaki yeri x,y, boyanır mı, (gövde: tepe yüksekliği, yarı genişlikler)] */
export type Cell=[number,number,number,number,number,number,number,number?,number[]?];
export interface PartsMeta{ppu:number;scale:number;parts:Record<string,Cell>}
export interface Pic{c:HTMLCanvasElement;/** Bir birim kaç piksel */ppu:number;/** Merkez */ox:number;oy:number;/** Son kullanıldığı iş */used:number}
/** Boyaların gerçek renkleri: çocuk hangisi olduğunu bir bakışta söyleyebilmeli (turuncu kırmızıya ve sarıya, mor maviye benzemesin). */
export const HEX:Record<Paint,string>={red:'#E3231F',blue:'#1F6FE5',yellow:'#FFC400',green:'#2BA83F',orange:'#FF7A0A',purple:'#7F3FD0',pink:'#FF6FAE',plain:'#EBDDC4'};
const toLin=(v:number)=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4),OUT=new Uint8ClampedArray(4097);
for(let i=0;i<=4096;i++){const v=i/4096;OUT[i]=Math.round(255*(v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055));}
export const linear=(hex:string)=>[1,3,5].map(i=>toLin(parseInt(hex.slice(i,i+2),16)/255));
/** Khronos PBR Neutral ve sRGB; d'ye 8 bit yazar */
function put(d:Uint8ClampedArray,i:number,r:number,g:number,b:number){
  const x=Math.min(r,g,b),o=x<.08?x-6.25*x*x:.04;r-=o;g-=o;b-=o;const p=Math.max(r,g,b);
  if(p>=.76){const n=1-.0576/(p-.52),k=n/p,q=1-1/(.15*(p-n)+1);r=r*k*(1-q)+n*q;g=g*k*(1-q)+n*q;b=b*k*(1-q)+n*q;}
  d[i]=OUT[r<=0?0:r>=1?4096:r*4096|0];d[i+1]=OUT[g<=0?0:g>=1?4096:g*4096|0];d[i+2]=OUT[b<=0?0:b>=1?4096:b*4096|0];
}
export class Paints{
  private made=new Map<string,Pic>();private lut:Float32Array;private work:CanvasRenderingContext2D;private queue:[string,Paint|undefined,boolean][]=[];round=0;
  constructor(private a:CanvasImageSource,private b:CanvasImageSource,readonly meta:PartsMeta,/** Sayfa bu oranda küçültülmüş (düşük kalite) */readonly k=1){
    this.lut=new Float32Array(256);for(let i=0;i<256;i++)this.lut[i]=toLin(i/255)*meta.scale;
    const c=document.createElement('canvas');this.work=c.getContext('2d',{willReadFrequently:true})!;
  }
  get size(){return this.made.size;}
  private key(name:string,paint:Paint|undefined,half:boolean){return(this.meta.parts[name][6]?name+'|'+(paint??'plain'):name)+(half?'/2':'');}
  /** half: yarı boy; tepsideki, uzaktaki ve telefondaki parçalar için. */
  get(name:string,paint:Paint='plain',half=false):Pic{
    const key=this.key(name,paint,half),old=this.made.get(key);if(old){old.used=this.round;return old;}
    const cell=this.meta.parts[name],k=this.k,z=half?.5:1,[X,Y,W,H]=cell,x=X*k,y=Y*k,w=Math.max(1,Math.round(W*k*z)),h=Math.max(1,Math.round(H*k*z)),q=this.work,c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d')!;
    if(!cell[6]){g.imageSmoothingQuality='high';g.drawImage(this.a,x,y,W*k,H*k,0,0,w,h);}
    else{
      const read=(i:CanvasImageSource)=>{q.canvas.width=w;q.canvas.height=h;q.imageSmoothingQuality='high';q.drawImage(i,x,y,W*k,H*k,0,0,w,h);return q.getImageData(0,0,w,h);};
      const A=read(this.a),B=read(this.b).data,d=A.data,l=this.lut,[r2,g2,b2]=linear(HEX[paint]).map(v=>v*2);
      for(let i=0;i<d.length;i+=4)if(d[i+3]){const r=l[d[i]],e=l[d[i+1]],b=l[d[i+2]];put(d,i,r+(l[B[i]]-r)*r2,e+(l[B[i+1]]-e)*g2,b+(l[B[i+2]]-b)*b2);}
      g.putImageData(A,0,0);
    }
    const p:Pic={c,ppu:this.meta.ppu*k*z,ox:cell[4]*k*z,oy:cell[5]*k*z,used:this.round};this.made.set(key,p);return p;
  }
  /** Gerekecek boyalar sıraya girer; her karede biri hazırlanır ki oyun takılmasın. */
  want(name:string,paint:Paint|undefined,half:boolean){if(!this.made.has(this.key(name,paint,half)))this.queue.push([name,paint,half]);}
  prepare(){const q=this.queue.shift();if(q)this.get(...q);}
  /** Yeni iş: iki iştir kullanılmayan boyalar bırakılır (bellek). */
  next(){this.round++;this.queue=[];for(const [k,p] of this.made)if(p.used<this.round-1)this.made.delete(k);}
}
