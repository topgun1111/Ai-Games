/* Çizim: Blender'da çekilmiş boş oda ile eşya yamaları (img/room.json). Ölçü birimi P: büyük oda resminin pikseli. */
import {SPOTS,spotOf} from './rules';
import type raw from './img/room.json';
/** [sayfadaki x,y,g,y, odadaki x,y, görünen parçanın ortası x,y, kutusu x0,y0,x1,y1] */
export type Patch=number[];
export type Meta={w:number;h:number;items:Record<string,Record<string,Patch>>;/** [genişlik, yükseklik (piksel), genişlik (birim), ortanın yerden yüksekliği (birim)] */sprites:Record<string,number[]>};
export type RawMeta=typeof raw;
export interface View{s:number;ox:number;oy:number}
export interface Placed{item:string;spot:string;/** 0..1 */a:number;/** Komik sallanma */shake:number}
export interface Sprite{name:string;/** Ayak ya da orta nokta, P */x:number;y:number;/** 1: odadaki gerçek boy */k:number;foot:boolean;a:number;rot?:number;sy?:number}
export interface Bit{kind:'dust'|'star'|'paper'|'smoke';x:number;y:number;vx:number;vy:number;g:number;r:number;grow:number;rot:number;vr:number;life:number;age:number;color:string}
const UNIT=20.4,UP=3.4,YARD=34;
export class Stage{
  readonly c:HTMLCanvasElement;private g:CanvasRenderingContext2D;private room:HTMLCanvasElement;private rg:CanvasRenderingContext2D;private key='';private img=new Map<string,HTMLImageElement>();
  dpr=1;low=false;placed:Placed[]=[];bits:Bit[]=[];/** 0 gündüz, 1 akşamüstü */dusk=0;version=0;
  readonly k:number;readonly top:number;readonly bottom:number;
  constructor(c:HTMLCanvasElement,private files:Record<string,string>,readonly meta:Meta){this.c=c;this.g=c.getContext('2d',{alpha:false})!;this.room=document.createElement('canvas');this.rg=this.room.getContext('2d',{alpha:false})!;this.k=meta.w/UNIT;this.top=meta.h/2+(UP-YARD/2)*this.k;this.bottom=this.top+YARD*this.k;}
  size(w:number,h:number,dpr:number){this.dpr=dpr;this.c.width=Math.round(w*dpr);this.c.height=Math.round(h*dpr);this.key='';}
  private name(n:string){return this.low&&this.files[n+'-low']?n+'-low':n;}
  private pic(n:string){return this.img.get(this.name(n))??this.img.get(n)??this.img.get(n+'-low');}
  /** Bu kalitenin bütün resimlerini indirir ve çözer. */
  async load(low:boolean,step:(k:number)=>void=()=>{}){
    const names=['plate','yard',...Object.keys(this.meta.items).map(i=>'at_'+i),...Object.keys(this.meta.sprites)].map(n=>low&&this.files[n+'-low']?n+'-low':n);let done=0;
    await Promise.all(names.map(async n=>{if(!this.img.has(n)){const i=new Image();i.src=this.files[n];try{await i.decode();}catch{await new Promise<void>((ok,no)=>{if(i.complete&&i.naturalWidth)ok();else{i.onload=()=>ok();i.onerror=()=>no(Error('image '+n));}});}this.img.set(n,i);}step(++done/names.length);}));
    this.low=low;this.key='';for(const n of [...this.img.keys()])if(!names.includes(n))this.img.delete(n);
  }
  patch(item:string,spot:string):Patch|undefined{return this.meta.items[item]?.[spot];}
  touch(){this.version++;}
  private drawPatch(g:CanvasRenderingContext2D,item:string,spot:string,a:number,shake=0){
    const p=this.patch(item,spot),i=this.pic('at_'+item);if(!p||!i||a<=0)return;const q=this.img.get('at_'+item)===i?1:.5;
    g.save();g.globalAlpha=a;if(shake){const x=(p[8]+p[10])/2,y=p[11];g.translate(x,y);g.rotate(shake*.13);g.scale(1+Math.abs(shake)*.05,1-Math.abs(shake)*.07);g.translate(-x,-y);}
    g.drawImage(i,p[0]*q,p[1]*q,p[2]*q,p[3]*q,p[4],p[5],p[2],p[3]);g.restore();
  }
  /** Boş oda ile duran eşyalar */
  private paint(g:CanvasRenderingContext2D,v:View){
    const D=this.dpr,y=this.pic('yard')!,p=this.pic('plate')!;g.setTransform(v.s*D,0,0,v.s*D,v.ox*D,v.oy*D);g.imageSmoothingQuality='high';
    const t=-v.oy/v.s,b=(this.c.height/D-v.oy)/v.s;if(t<0||b>this.meta.h)g.drawImage(y,0,this.top,this.meta.w,this.bottom-this.top);g.drawImage(p,0,0,this.meta.w,this.meta.h);
    // Uzaktaki önce: eşyalar birbirinin önünde doğru durur.
    for(const s of [...this.placed].sort((a,b)=>spotOf(b.spot).at[1]-spotOf(a.spot).at[1]))if(!s.shake)this.drawPatch(g,s.item,s.spot,s.a);
  }
  /** Bütün kareyi çizer. still: görüntü duruyor, oda saklanan resimden kopyalanır. */
  draw(v:View,o:{still:boolean;sprites:Sprite[];ghost?:{item:string;spot:string;a:number};glow:{x:number;y:number;r:number;a:number}[];dots:{x:number;y:number}[];lamp:boolean}){
    const g=this.g,D=this.dpr,key=[v.s,v.ox,v.oy,this.version,this.c.width,this.c.height,this.low].join();
    if(o.still){if(this.key!==key){if(this.room.width!==this.c.width||this.room.height!==this.c.height){this.room.width=this.c.width;this.room.height=this.c.height;}this.paint(this.rg,v);this.key=key;}g.setTransform(1,0,0,1,0,0);g.drawImage(this.room,0,0);}
    else this.paint(g,v);
    g.setTransform(v.s*D,0,0,v.s*D,v.ox*D,v.oy*D);
    for(const s of o.glow){const r=g.createRadialGradient(s.x,s.y,0,s.x,s.y,s.r);r.addColorStop(0,`rgba(255,232,120,${.85*s.a})`);r.addColorStop(.45,`rgba(255,214,70,${.45*s.a})`);r.addColorStop(1,'rgba(255,214,70,0)');g.fillStyle=r;g.fillRect(s.x-s.r,s.y-s.r,s.r*2,s.r*2);}
    for(const s of this.placed)if(s.shake)this.drawPatch(g,s.item,s.spot,s.a,s.shake);
    if(o.ghost)this.drawPatch(g,o.ghost.item,o.ghost.spot,o.ghost.a);
    if(this.dusk>.01){g.save();g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='multiply';const h=g.createLinearGradient(0,0,0,this.c.height);h.addColorStop(0,`rgba(255,178,140,${.5*this.dusk})`);h.addColorStop(1,`rgba(255,226,186,${.32*this.dusk})`);g.fillStyle=h;g.fillRect(0,0,this.c.width,this.c.height);g.restore();
      const l=o.lamp&&this.placed.find(s=>s.item==='lamp'),p=l&&this.patch('lamp',l.spot);if(p){g.save();g.globalCompositeOperation='lighter';const x=(p[8]+p[10])/2,y=p[9]+30,r=330,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(255,214,130,${.5*this.dusk})`);q.addColorStop(1,'rgba(255,190,90,0)');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);g.restore();}}
    for(const d of o.dots){const r=Math.max(6.5,this.k*v.s*.09)/v.s;g.beginPath();g.arc(d.x,d.y,r,0,7);g.fillStyle='rgba(255,255,255,.88)';g.fill();g.lineWidth=2.2/v.s;g.strokeStyle='rgba(27,47,82,.75)';g.stroke();}
    for(const s of o.sprites)this.sprite(s);
    for(const b of this.bits){const q=b.age/b.life,a=b.kind==='smoke'?.5*Math.sin(Math.PI*Math.min(1,q)):Math.min(1,(1-q)*2.2);g.save();g.globalAlpha=Math.max(0,a);g.translate(b.x,b.y);g.rotate(b.rot);g.fillStyle=b.color;const r=b.r+b.grow*b.age;
      if(b.kind==='star'){g.beginPath();for(let i=0;i<10;i++){const e=i*Math.PI/5,q=i%2?r*.45:r;g.lineTo(Math.sin(e)*q,-Math.cos(e)*q);}g.closePath();g.fill();}
      else if(b.kind==='paper')g.fillRect(-r,-r*.5*Math.abs(Math.cos(b.age*7+b.rot)),r*2,r*Math.abs(Math.cos(b.age*7+b.rot))+1);
      else{const s=g.createRadialGradient(0,0,0,0,0,r);s.addColorStop(0,b.color);s.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=s;g.fillRect(-r,-r,r*2,r*2);}g.restore();}
  }
  private sprite(s:Sprite){
    const m=this.meta.sprites[s.name],i=this.pic(s.name),g=this.g;if(!m||!i||s.a<=.01)return;const w=m[2]*this.k*s.k,h=w*m[1]/m[0];g.save();g.globalAlpha=s.a;g.translate(s.x,s.y);if(s.rot)g.rotate(s.rot);
    // Çekimde kamera 16° yukarıdan bakar; ayağın yeri resmin ortasından cz·cos(16°) aşağıdadır.
    const foot=h/2+m[3]*.961*this.k*s.k;if(s.sy)g.scale(1/Math.sqrt(s.sy),s.sy);g.drawImage(i,-w/2,s.foot?-foot:-h/2,w,h);g.restore();
  }
  step(dt:number){for(const b of this.bits){b.age+=dt;b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;}this.bits=this.bits.filter(b=>b.age<b.life);}
  /** Yerin eşyaya göre ekrandaki noktası; yama yoksa undefined. */
  anchor(item:string,spot:string){const p=this.patch(item,spot);return p&&{x:p[6],y:p[7]};}
  /** Dokunulan duran eşya: en yakın olan */
  hit(x:number,y:number,slack:number){let best:Placed|undefined,d=Infinity;for(const s of this.placed){const p=this.patch(s.item,s.spot)!;if(x<p[8]-slack||x>p[10]+slack||y<p[9]-slack||y>p[11]+slack)continue;const q=Math.hypot(x-p[6],y-p[7]);if(q<d){d=q;best=s;}}return best;}
}
export const spotIds=SPOTS.map(s=>s.id);
