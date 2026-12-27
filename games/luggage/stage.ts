/* Çizim: Blender'da çekilmiş salon ve parçalar (img/air.json). Ölçü birimi: sahnedeki birim (salonun metresi).
   Kamera dik ve EL derece yukarıdan bakar: ekran x = x*s, ekran y = -(y*SE + z*CE)*s. */
import {RATIO,type Bag} from './rules';
/** [sayfa, x, y, g, y (sayfada piksel), birim başına piksel, ayak noktasından sol üst köşeye x ve y (birim)] */
export type Cell=[number,number,number,number,number,number,number,number];
export interface Place{A:number;Y:number;yb:number;r:number;door:number;doorh:number;x0:number;x1:number;bottom:number;top:number;who:number[];cart:number[]}
export interface Meta{sheets:string[];cells:Record<string,Cell>;hall:{el:number;beltz:number;w:number;l:Place;p:Place};/** Uçağın pencereleri: yarıçap ve merkezler (uçağın bağlantı noktasına göre, birim) */windows:{r:number;at:number[][]};/** Yolcuların başının ayaktan yüksekliği (ekran birimi) */heads:Record<string,number>;width:number[]}
export interface View{s:number;ox:number;oy:number}
export interface Point{x:number;y:number}
export interface Look{/** Bağlantı noktası ekranda (css piksel) */x:number;y:number;/** Birim başına piksel */k:number;a?:number;rot?:number;sx?:number;sy?:number}
export interface Bit{kind:'star'|'paper'|'puff'|'prop';x:number;y:number;vx:number;vy:number;g:number;r:number;grow:number;rot:number;vr:number;life:number;age:number;color:string;name?:string}
export const BIG=1.08,SMALL=BIG/RATIO,scaleOf=(b:Bag)=>b.size==='big'?BIG:SMALL;
export class Stage{
  readonly c:HTMLCanvasElement;private g:CanvasRenderingContext2D;private hall=document.createElement('canvas');private base=document.createElement('canvas');private hallKey='';private img=new Map<string,HTMLImageElement>();
  dpr=1;low=false;tall=false;v:View={s:1,ox:0,oy:0};bits:Bit[]=[];readonly SE:number;readonly CE:number;
  constructor(c:HTMLCanvasElement,private files:Record<string,string>,readonly meta:Meta){this.c=c;this.g=c.getContext('2d',{alpha:false})!;const e=meta.hall.el*Math.PI/180;this.SE=Math.sin(e);this.CE=Math.cos(e);}
  get p():Place{return this.tall?this.meta.hall.p:this.meta.hall.l;}
  get ctx(){return this.g;}
  size(w:number,h:number,dpr:number){this.dpr=dpr;this.c.width=Math.round(w*dpr);this.c.height=Math.round(h*dpr);this.hallKey='';}
  at=(x:number,y:number,z=0):Point=>({x:x*this.v.s+this.v.ox,y:this.v.oy-(y*this.SE+z*this.CE)*this.v.s});
  private pic(n:string){return this.img.get(n+(this.low?'-low':''))??this.img.get(n)??this.img.get(n+'-low');}
  get ready(){return !!this.pic(this.tall?'plate_p':'plate_l');}
  private async get(n:string){if(this.img.has(n))return;const i=new Image();i.src=this.files[n];try{await i.decode();}catch{await new Promise<void>((ok,no)=>{if(i.complete&&i.naturalWidth)ok();else{i.onload=()=>ok();i.onerror=()=>no(Error('image '+n));}});}this.img.set(n,i);}
  /** Ekranın yönüne ve kaliteye uygun resimleri indirir. */
  async load(low:boolean,tall:boolean,step:(k:number)=>void=()=>{}){
    const names=[tall?'plate_p':'plate_l','out',...this.meta.sheets].map(n=>low&&this.files[n+'-low']?n+'-low':n);let done=0;await Promise.all(names.map(async n=>{await this.get(n);step(++done/names.length);}));
    this.low=low;this.hallKey='';for(const n of [...this.img.keys()])if(n.endsWith('-low')!==low&&names.some(x=>x.replace('-low','')===n.replace('-low','')))this.img.delete(n);
  }
  /* ---- bandın yolu: u, soldaki perdeden başlayan uzaklık ---- */
  get length(){const p=this.p,a=p.Y-p.yb-p.r;return 2*a+Math.PI*p.r+2*(p.A-p.r);}
  /** u noktasının yeri ve dışa bakan yönü */
  path(u:number){
    const p=this.p,a=p.Y-p.yb-p.r,q=Math.PI*p.r/2,b=2*(p.A-p.r);if(u<a)return{x:-p.A,y:p.Y-u,nx:-1,ny:0};u-=a;
    if(u<q){const t=u/p.r;return{x:-p.A+p.r-p.r*Math.cos(t),y:p.yb+p.r-p.r*Math.sin(t),nx:-Math.cos(t),ny:-Math.sin(t)};}u-=q;if(u<b)return{x:-p.A+p.r+u,y:p.yb,nx:0,ny:-1};u-=b;
    if(u<q){const t=u/p.r;return{x:p.A-p.r+p.r*Math.sin(t),y:p.yb+p.r-p.r*Math.cos(t),nx:Math.sin(t),ny:-Math.cos(t)};}return{x:p.A,y:p.yb+p.r+u-q,nx:1,ny:0};
  }
  /* ---- salon ---- */
  begin(){this.g.setTransform(this.dpr,0,0,this.dpr,0,0);this.g.imageSmoothingEnabled=true;this.g.imageSmoothingQuality=this.low?'low':'medium';}
  /** Salon. jets: pencerelerin ardından geçen uçakları çizer; yoksa hazır, saydamsız resim basılır. */
  room(jets?:()=>void){
    const D=this.dpr,p=this.p,i=this.pic(this.tall?'plate_p':'plate_l'),o=this.pic('out');if(!i||!o)return;
    const sky=(g:CanvasRenderingContext2D)=>{const w=30*this.v.s,h=w*o.naturalHeight/o.naturalWidth,q=this.at(this.tall?-19.6:-15,p.Y,.7);g.drawImage(o,q.x,q.y-h,w,h);};
    const key=[this.v.s,this.v.ox,this.v.oy,this.c.width,this.c.height,this.tall,this.low].join();
    if(key!==this.hallKey){
      const fresh=(c:HTMLCanvasElement)=>{c.width=this.c.width;c.height=this.c.height;const g=c.getContext('2d')!;g.setTransform(D,0,0,D,0,0);g.imageSmoothingQuality='high';return g;};
      const g=fresh(this.hall),a=this.at(p.x0,p.Y,p.top),b=this.at(p.x1,p.bottom);g.drawImage(i,a.x,a.y,b.x-a.x,b.y-a.y);
      // Resmin dışında kalan ekran (çok geniş ya da çok uzun pencereler) duvar ve zemin rengiyle dolar.
      const W=this.c.width/D,H=this.c.height/D;if(a.y>0){g.fillStyle='#e9ae6b';g.fillRect(0,0,W,a.y+1);}if(b.y<H){g.fillStyle='#d9c49a';g.fillRect(0,b.y-1,W,H-b.y+1);}
      const m=fresh(this.base);sky(m);m.setTransform(1,0,0,1,0,0);m.drawImage(this.hall,0,0);this.hallKey=key;
    }
    const g=this.g;if(jets){sky(g);jets();}g.setTransform(1,0,0,1,0,0);g.drawImage(jets?this.hall:this.base,0,0);g.setTransform(D,0,0,D,0,0);
  }
  /** Kayan bandın dilimleri: roll, bandın aldığı yol */
  slats(roll:number){
    const g=this.g,m=this.meta.hall,step=.62,w=m.w-.03,z=m.beltz,L=this.length,s=this.v.s;const draw=(off:number)=>{g.beginPath();for(let u=((roll+off)%step+step)%step-.5;u<L+.5;u+=step){const q=this.path(u),c=this.path(u+.2),a=this.at(q.x+q.nx*w,q.y+q.ny*w,z),b=this.at(q.x-q.nx*w,q.y-q.ny*w,z),k=this.at(c.x,c.y,z);g.moveTo(a.x,a.y);g.quadraticCurveTo(k.x*2-(a.x+b.x)/2,k.y*2-(a.y+b.y)/2,b.x,b.y);}g.stroke();};
    g.lineCap='butt';g.lineWidth=Math.max(1,s*.055);g.strokeStyle='rgba(8,10,18,.5)';draw(0);g.lineWidth=Math.max(.7,s*.03);g.strokeStyle='rgba(190,205,225,.2)';draw(.06);
  }
  /** Ağzın önündeki lastik şeritler; push: 0..1, her şeridin itilmesi */
  curtain(side:number,push:(x:number)=>number){
    const g=this.g,p=this.p,n=8,W=3,w=W/n,s=this.v.s,x0=side*p.A-W/2,top=3.78,len=(top-this.meta.hall.beltz-.08)*this.CE;
    for(let i=0;i<n;i++){const x=x0+(i+.5)*w,k=push(x),a=this.at(x,p.Y,top),h=len*s*(1-.62*k),q=w*s*.94,sway=Math.sin(i*7+k*4)*k*q*.35;
      const f=g.createLinearGradient(a.x-q/2,0,a.x+q/2,0);f.addColorStop(0,'#1b1d26');f.addColorStop(.35,'#454a59');f.addColorStop(1,'#23252f');g.fillStyle=f;g.beginPath();g.moveTo(a.x-q/2,a.y);g.lineTo(a.x+q/2,a.y);g.lineTo(a.x+q/2+sway,a.y+h-q*.22);g.quadraticCurveTo(a.x+sway,a.y+h+q*.18,a.x-q/2+sway,a.y+h-q*.22);g.closePath();g.fill();
      g.fillStyle='rgba(255,201,40,.85)';g.fillRect(a.x-q/2+sway*.8,a.y+h*.8,q,s*.09);g.fillStyle=`rgba(0,0,0,${.32})`;g.fillRect(a.x-q/2,a.y,q,s*.18);}
  }
  glowAt(x:number,y:number,r:number,a:number,c='255,226,110'){const g=this.g,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(.5,`rgba(${c},${a*.5})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);}
  /** Zemindeki seçim halkası */
  ring(x:number,y:number,z:number,r:number,color:string,w:number){const g=this.g,q=this.at(x,y,z);g.beginPath();g.ellipse(q.x,q.y,r*this.v.s,r*this.SE*this.v.s*1.05,0,0,7);g.lineWidth=w+3;g.strokeStyle='rgba(16,28,56,.55)';g.stroke();g.lineWidth=w;g.strokeStyle=color;g.stroke();}
  /** Bir resmi ayağı verilen noktada çizer. */
  put(name:string,o:Look){
    const m=this.meta.cells[name],i=m&&this.pic(this.meta.sheets[m[0]]);if(!m||!i||(o.a??1)<=.01)return;const g=this.g,q=this.low?i.naturalWidth/this.full(m[0]):1,u=o.k/m[5];
    g.save();if(o.a!==undefined)g.globalAlpha=Math.min(1,o.a);g.translate(o.x,o.y);if(o.rot)g.rotate(o.rot);if(o.sx||o.sy)g.scale(o.sx??1,o.sy??1);g.drawImage(i,m[1]*q,m[2]*q,m[3]*q,m[4]*q,m[6]*o.k,m[7]*o.k,m[3]*u,m[4]*u);g.restore();
  }
  private full(sheet:number){return this.meta.width[sheet];}
  /** Çanta: gövde ve üstündeki desen. pose: a, b ayakta; l yatık; o açık */
  bag(b:Bag,pose:string,o:Look){this.put(`${b.thing}.${pose}.${b.colour}`,o);if(b.mark&&b.thing!=='box')this.put(`${b.thing}.${pose}.${b.mark.shape}.${b.mark.colour}`,o);}
  /** Çantanın ekrandaki kutusu (ayak noktasına göre, birim) */
  box(b:Bag,pose:string){const m=this.meta.cells[`${b.thing}.${pose}.${b.colour}`]!,k=scaleOf(b);return{x:m[6]*k,y:m[7]*k,w:m[3]/m[5]*k,h:m[4]/m[5]*k};}
  within(x:number,y:number,w:number,h:number,f:()=>void){const g=this.g;g.save();g.beginPath();g.rect(x,y,w,h);g.clip();f();g.restore();}
  /** Kartın yüzü: konuşan yolcunun başı ya da (duyuruda) bir bavul */
  face(c:HTMLCanvasElement,who:string|null){
    const g=c.getContext('2d')!,W=c.width,keep=this.g;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,W);g.imageSmoothingQuality='high';this.g=g;
    try{if(who)this.put(who+'_talk',{x:W/2,y:W*.56+this.meta.heads[who]*W*.46,k:W*.46});else this.bag({thing:'suitcase',colour:'yellow',size:'big'},'a',{x:W*.48,y:W*.9,k:W*.31});}finally{this.g=keep;}
  }
  /* ---- son sahne: bulutların üstünde uçak, pencerelerde yolcular ---- */
  finale(o:{t:number;x:number;y:number;k:number;tilt:number;far:number;people:{who:string;pose:string;jump:number}[];w:number;h:number}){
    const g=this.g,{t,k,w,h}=o,f=g.createLinearGradient(0,0,0,h);f.addColorStop(0,'#2f8fe0');f.addColorStop(.55,'#8fd3f7');f.addColorStop(1,'#fff1d2');g.fillStyle=f;g.fillRect(0,0,w,h);
    const sx=w*.84,sy=h*.16,r=Math.min(w,h);this.glowAt(sx,sy,r*.5,.75,'255,244,190');g.fillStyle='#fff6cf';g.beginPath();g.arc(sx,sy,r*.075,0,7);g.fill();
    const cloud=(n:number,y:number,z:number,v:number,a:number)=>{for(let i=0;i<n;i++){const span=w+z*6,x=((i*span/n+i%2*z*.7-(t*v+o.far)*z)%span+span)%span-z*3;this.put('cloud'+(i%2+1),{x,y:y+Math.sin(i*2.4)*z*.55,k:z,a});}};
    cloud(5,h*.30,r*.045,.18,.75);cloud(5,h*.62,r*.075,.34,.85);
    g.save();g.translate(o.x,o.y);g.rotate(o.tilt);const W=this.meta.windows;
    o.people.forEach((p,i)=>{const [x,y]=W.at[i];g.save();g.beginPath();g.arc(x*k,y*k,(W.r+.05)*k,0,7);g.fillStyle='#ffe2a6';g.fill();g.clip();this.put(p.who+'_'+p.pose,{x:x*k,y:(y+.12+this.meta.heads[p.who]*.98-p.jump*.16)*k,k:k*.98});g.restore();});
    W.at.slice(o.people.length).forEach(([x,y])=>{g.beginPath();g.arc(x*k,y*k,(W.r+.05)*k,0,7);g.fillStyle='#bfe6f5';g.fill();});
    this.put('plane',{x:0,y:0,k});g.restore();
    cloud(6,h*.93,r*.12,.7,1);
  }
  step(dt:number){for(const b of this.bits){b.age+=dt;if(b.age<0)continue;b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;}this.bits=this.bits.filter(b=>b.age<b.life);}
  drawBits(){
    const g=this.g;for(const b of this.bits){if(b.age<0)continue;const q=b.age/b.life,a=Math.min(1,(1-q)*2.4);if(b.kind==='prop'){this.put(b.name!,{x:b.x,y:b.y,k:b.r*Math.min(1,b.age*7),rot:b.rot,a});continue;}g.save();g.globalAlpha=Math.max(0,a);g.translate(b.x,b.y);g.rotate(b.rot);g.fillStyle=b.color;const r=b.r+b.grow*b.age;
      if(b.kind==='star'){g.beginPath();for(let i=0;i<10;i++){const e=i*Math.PI/5,q=i%2?r*.45:r;g.lineTo(Math.sin(e)*q,-Math.cos(e)*q);}g.closePath();g.fill();}
      else if(b.kind==='paper')g.fillRect(-r,-r*.5*Math.abs(Math.cos(b.age*7+b.rot)),r*2,r*Math.abs(Math.cos(b.age*7+b.rot))+1);
      else{const s=g.createRadialGradient(0,0,0,0,0,r);s.addColorStop(0,b.color);s.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=s;g.fillRect(-r,-r,r*2,r*2);}g.restore();}
  }
}
