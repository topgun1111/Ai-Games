/*
 * Çizim (Canvas 2D). Dünya birimleri: x sağa, y yukarı, ray y=0'da (scripts/art/train/rail.py ile aynı eğik izdüşüm).
 * Duraklar soldan sola dizilidir: i. durağın ortası x = -i*STEP. Kamera: ortadaki x, birim başına piksel, rayın ekrandaki yeri.
 */
import type raw from './img/rail.json';
/** [sayfada x, y, g, y, soldaki X0, üstteki Y1, birim başına piksel] */
export type Rect=number[];
export type Meta={sprites:Record<string,Rect>;plate:{w:number;h:number;x0:number;y1:number;ppu:number};alone:Record<string,number[]>};
export type RawMeta=typeof raw;
export interface Cam{x:number;s:number;by:number}
export interface Bit{kind:'puff'|'dust'|'star'|'paper'|'spark'|'leaf';x:number;y:number;vx:number;vy:number;g:number;r:number;grow:number;rot:number;vr:number;life:number;age:number;color:string;drag?:number}
export interface Put{k?:number;a?:number;rot?:number;/** Ezilip uzama */sy?:number;flip?:boolean}
export const STEP=26.6;
export interface Light{sky:[string,string,string];/** Bütün kareye çarpılan renk */all:[number,number,number];/** Parçaların (tren, yolcu) karanlığı */dark:number}
type RGB=[number,number,number];
const hex=(h:string):RGB=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)) as RGB,mix=(a:RGB,b:RGB,k:number)=>a.map((v,i)=>v+(b[i]-v)*k) as RGB,css=(c:RGB,a=1)=>`rgba(${c.map(Math.round).join()},${a})`;
export class Stage{
  readonly c:HTMLCanvasElement;readonly g:CanvasRenderingContext2D;private back:HTMLCanvasElement;private bg:CanvasRenderingContext2D;private key='';
  dpr=1;low=false;W=0;H=0;cam:Cam={x:0,s:50,by:400};bits:Bit[]=[];route:string[]=[];
  private atlas?:CanvasImageSource;private night?:CanvasImageSource;private nightFor?:CanvasImageSource;private q=1;private img=new Map<string,HTMLImageElement>();private asked=new Map<string,Promise<void>>();private dark=0;
  constructor(c:HTMLCanvasElement,private files:Record<string,string>,readonly meta:Meta){this.c=c;this.g=c.getContext('2d',{alpha:false})!;this.back=document.createElement('canvas');this.bg=this.back.getContext('2d')!;}
  size(w:number,h:number,dpr:number){this.W=w;this.H=h;this.dpr=dpr;this.c.width=Math.round(w*dpr);this.c.height=Math.round(h*dpr);this.key='';}
  private file(n:string){return this.low&&this.files[n+'-low']?n+'-low':n;}
  private async fetchImage(n:string):Promise<HTMLImageElement>{
    const i=new Image();i.src=this.files[n];try{await i.decode();}catch{await new Promise<void>((ok,no)=>{if(i.complete&&i.naturalWidth)ok();else{i.onload=()=>ok();i.onerror=()=>no(Error('image '+n));}});}return i;
  }
  /** Tren parçaları ve ilk manzara; ötekiler yolda iner (need). */
  async load(low:boolean,first:readonly string[],step:(k:number)=>void=()=>{}){
    this.low=low;this.keep(first);this.asked.clear();this.key='';let n=0;const all=1+first.length;
    const parts=async()=>{const a=await this.fetchImage(this.file('parts'));this.atlas=a;this.q=low&&this.files['parts-low']?.5:1;this.night=undefined;this.nightFor=undefined;setTimeout(()=>this.nightParts(),1500);step(++n/all);};
    await Promise.all([parts(),...first.map(async f=>{await this.need(f);step(++n/all);})]);
  }
  /** Bir manzarayı ya da büyük parçayı (tünel, köprü) indirir. */
  need(n:string):Promise<void>{let p=this.asked.get(n);if(!p){p=this.fetchImage(this.file(n)).then(i=>{this.img.set(n,i);this.key='';});p.catch(()=>this.asked.delete(n));this.asked.set(n,p);}return p;}
  /** Yalnız gerekli büyük resimler bellekte kalır. */
  keep(names:readonly string[]){for(const n of [...this.img.keys()])if(!names.includes(n)){this.img.delete(n);this.asked.delete(n);}}
  has(n:string){return this.img.has(n);}
  sx(x:number){return (x-this.cam.x)*this.cam.s+this.W/2;}
  sy(y:number){return this.cam.by-y*this.cam.s;}
  world(px:number,py:number){return{x:(px-this.W/2)/this.cam.s+this.cam.x,y:(this.cam.by-py)/this.cam.s};}
  /**
   * Akşam: parçaların mavimsi kopyası hazır resimden gelir (parts-night). Oyunun içinde boyanan bir tuval kullanmayın:
   * bazı tarayıcılar büyük bir tuvali her çizimde yeniden küçültüyor, bellek saniyeler içinde birkaç GB'a çıkıyor.
   */
  private nightParts(){
    if(!this.night&&this.atlas&&this.nightFor!==this.atlas){const a=this.nightFor=this.atlas;this.fetchImage(this.file('parts-night')).then(i=>{if(a===this.atlas){this.night=i;this.key='';}},()=>{if(a===this.atlas)this.nightFor=undefined;});}
    return this.night;
  }
  /** Çizimin ortası: dünya noktası (x,y); parça kendi (0,0) noktasıyla oraya konur. */
  put(name:string,x:number,y:number,o:Put={},g=this.g){
    const r=this.meta.sprites[name],a=o.a??1;if(!r||!this.atlas||a<=.004)return;const s=this.cam.s*this.dpr,k=(o.k??1),px=((x-this.cam.x)*this.cam.s+this.W/2)*this.dpr,py=(this.cam.by-y*this.cam.s)*this.dpr,w=r[2]/r[6]*s*k,h=r[3]/r[6]*s*k;
    if(!o.rot&&(px+r[4]*s*k>this.c.width||px+r[4]*s*k+w<0||py-r[5]*s*k>this.c.height||py-r[5]*s*k+h<0))return;
    const sy=o.sy??1;g.setTransform((o.flip?-1:1)/Math.sqrt(sy),0,0,sy,px,py);if(o.rot)g.rotate(o.rot);
    const q=this.q,one=(i:CanvasImageSource,al:number)=>{g.globalAlpha=al;g.drawImage(i,r[0]*q,r[1]*q,r[2]*q,r[3]*q,r[4]*s*k,-r[5]*s*k,w,h);};
    if(this.dark<.99)one(this.atlas,a);if(this.dark>.01){const n=this.nightParts();if(n)one(n,a*this.dark);}g.globalAlpha=1;
  }
  /** Tek başına duran büyük resim (tünel, köprü, başlık) */
  big(name:string,x:number,y:number,g=this.g){const i=this.img.get(name),m=this.meta.alone[name];if(!i||!m)return;const s=this.cam.s*this.dpr;g.setTransform(1,0,0,1,0,0);g.drawImage(i,((x-this.cam.x)*this.cam.s+this.W/2)*this.dpr+m[0]*s,this.cam.by*this.dpr-(y+m[1])*s,m[2]*s,m[3]*s);}
  /** Yazılı vagon: iki ucu ve düz ortası atlastan, üstüne kelime. Hazır resim döner. */
  wagon(color:string,w:number,text:string,ppu:number,font:string,ink:string,lit=false):HTMLCanvasElement{
    const r=this.meta.sprites['wagon_'+color],q=this.q,u=r[6],X0=-r[4],cap=.85,tail=.7,c=document.createElement('canvas'),g=c.getContext('2d')!,W=X0+w+tail,H=r[3]/u;c.width=Math.ceil(W*ppu);c.height=Math.ceil(H*ppu);g.imageSmoothingQuality='high';
    const cut=(t:CanvasRenderingContext2D,a:number,b:number,to:number)=>t.drawImage(this.atlas!,(r[0]+a*u)*q,r[1]*q,(b-a)*u*q,r[3]*q,to*ppu,0,(b-a)*ppu+.6,c.height),L=7;// L: çekilen vagonun boyu
    cut(g,0,X0+w-cap+.02,0);
    // Sağ uç yumuşak geçişle eklenir; sandığın içindeki gölge basamak yapmaz.
    const mix=Math.min(.9,w-cap-.55),from=X0+L-cap-mix,e=document.createElement('canvas');e.width=c.width;e.height=c.height;const h=e.getContext('2d')!;h.imageSmoothingQuality='high';cut(h,from,X0+L+tail,X0+w-cap-mix);
    const x0=(X0+w-cap-mix)*ppu,m=h.createLinearGradient(x0,0,x0+mix*ppu,0);m.addColorStop(0,'rgba(0,0,0,0)');m.addColorStop(1,'#000');h.globalCompositeOperation='destination-in';h.fillStyle=m;h.fillRect(0,0,e.width,e.height);g.drawImage(e,0,0);
    const cx=(X0+w/2+.207)*ppu,cy=(r[5]-.848)*ppu;if(lit){g.fillStyle='#FFD84A';const bw=(w-.36)*ppu,bh=.97*ppu,rr=.1*ppu,x=cx-bw/2,y=cy-bh/2;g.beginPath();g.moveTo(x+rr,y);g.arcTo(x+bw,y,x+bw,y+bh,rr);g.arcTo(x+bw,y+bh,x,y+bh,rr);g.arcTo(x,y+bh,x,y,rr);g.arcTo(x,y,x+bw,y,rr);g.closePath();g.fill();}
    g.font=font;g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle=ink;g.fillText(text,cx,cy+.185*ppu);return c;
  }
  bitmap(i:HTMLCanvasElement,x:number,y:number,ppu:number,o:Put={},x0=.35,y1=2.3){
    const s=this.cam.s*this.dpr/ppu*(o.k??1),g=this.g,px=((x-this.cam.x)*this.cam.s+this.W/2)*this.dpr,py=(this.cam.by-y*this.cam.s)*this.dpr;if(px>this.c.width+90||px+i.width*s<-90)return;
    const sy=o.sy??1;g.setTransform(1,0,0,1,px,py);g.globalAlpha=o.a??1;if(o.rot||sy!==1){const mid=(i.width/ppu-x0-.7)/2*this.cam.s*this.dpr;g.translate(mid,0);if(o.rot)g.rotate(o.rot);g.scale(1/Math.sqrt(sy),sy);g.translate(-mid,0);}
    g.drawImage(i,-x0*ppu*s,-y1*ppu*s,i.width*s,i.height*s);g.globalAlpha=1;
  }
  /* ---- gökyüzü ve manzaralar ---- */
  sky(a:Light,b:Light,k:number,t:number){
    const g=this.g,h=this.c.height,l=g.createLinearGradient(0,0,0,Math.max(60,Math.min(h,(this.cam.by-this.cam.s*6)*this.dpr)));this.dark=a.dark+(b.dark-a.dark)*k;
    for(let i=0;i<3;i++)l.addColorStop(i/2,css(mix(hex(a.sky[i]),hex(b.sky[i]),k)));g.setTransform(1,0,0,1,0,0);g.fillStyle=l;g.fillRect(0,0,this.c.width,h);
    // Yıldızlar yalnız gece
    if(this.dark>.55){g.fillStyle='#FFF6D8';const n=70,top=this.sy(9)*this.dpr;for(let i=0;i<n;i++){const x=((i*7919)%1000/1000)*this.c.width,y=((i*4241)%1000/1000)*Math.max(120,top);g.globalAlpha=(this.dark-.55)*2*(.45+.45*Math.sin(t*1.7+i*2.1));const r=(1+(i%3)*.7)*this.dpr;g.beginPath();g.arc(x,y,r,0,7);g.fill();}g.globalAlpha=1;}
  }
  /** Kameranın gördüğü duraklar, zemin ve raylar. extra: yalnız duran kareye saklanan ek çizim. */
  land(still:boolean,version:string,extra:(g:CanvasRenderingContext2D)=>void){
    const c=this.cam,key=[c.x,c.s,c.by,this.c.width,this.c.height,this.low,this.dark,version].join();
    if(!still){this.key='';this.paint(this.g);extra(this.g);return;}
    if(this.key!==key){if(this.back.width!==this.c.width||this.back.height!==this.c.height){this.back.width=this.c.width;this.back.height=this.c.height;}this.bg.setTransform(1,0,0,1,0,0);this.bg.clearRect(0,0,this.back.width,this.back.height);this.paint(this.bg);extra(this.bg);this.key=key;}
    this.g.setTransform(1,0,0,1,0,0);this.g.drawImage(this.back,0,0);
  }
  /** Ekranda gözle görülür (genişliğin %5'inden çok) boşluk bırakan kare sayısı (testler bakar) */
  bare=0;
  private paint(g:CanvasRenderingContext2D){
    const p=this.meta.plate,s=this.cam.s*this.dpr,half=p.w/2,lo=this.cam.x-this.W/2/this.cam.s,hi=this.cam.x+this.W/2/this.cam.s;g.setTransform(1,0,0,1,0,0);g.imageSmoothingQuality='high';
    const from=Math.max(-1,Math.floor((-hi-half)/STEP)),to=Math.ceil((-lo+half)/STEP),deep=p.h-p.y1;
    for(let i=from;i<=to;i++){
      const n=this.route[Math.max(0,Math.min(this.route.length-1,i))],im=this.img.get(n);const x0=-i*STEP-half,X=Math.round(((x0-this.cam.x)*this.cam.s+this.W/2)*this.dpr),Y=Math.round((this.cam.by-p.y1*this.cam.s)*this.dpr),w=Math.ceil(p.w*s),h=Math.round(p.h*s);if(X>this.c.width||X+w<0)continue;if(!im){if(Math.min(X+w,this.c.width)-Math.max(X,0)>this.c.width*.05)this.bare++;continue;}
      g.drawImage(im,X,Y,w,h);
      // Alt zemin: resmin rayın önündeki parçası, sırayla aynalanarak sürer.
      const q=im.naturalHeight/p.h,sh=(deep-.15)*q,sy=(p.y1+.15)*q,dh=(deep-.15)*s;let y=Y+h-1;for(let k=0;y<this.c.height&&k<9;k++){g.save();if(k%2===0){g.translate(0,y+dh);g.scale(1,-1);g.drawImage(im,0,sy,im.naturalWidth,sh,X,0,w,dh);}else g.drawImage(im,0,sy,im.naturalWidth,sh,X,y,w,dh);g.restore();y+=dh-1;}
    }
  }
  /** Rayı a..b arasına döşer; parça 4 birimde bir yinelenir. */
  track(a:number,b:number,y:number,g:CanvasRenderingContext2D){
    const r=this.meta.sprites.track,s=this.cam.s*this.dpr,q=this.q;if(!this.atlas)return;a=Math.max(a,this.cam.x-this.W/2/this.cam.s-1);b=Math.min(b,this.cam.x+this.W/2/this.cam.s+1);const img=this.dark>.5?this.nightParts()??this.atlas:this.atlas;
    g.setTransform(1,0,0,1,0,0);const Y=Math.round((this.cam.by-(y+r[5])*this.cam.s)*this.dpr),h=Math.round(r[3]/r[6]*s);
    for(let k=Math.floor(a/4)*4;k<b;k+=4){const f=Math.max(a,k),t=Math.min(b,k+4),X=Math.round(((f-this.cam.x)*this.cam.s+this.W/2)*this.dpr),X2=Math.round(((t-this.cam.x)*this.cam.s+this.W/2)*this.dpr);g.drawImage(img,(r[0]+(f-k)*r[6])*q,r[1]*q,(t-f)*r[6]*q,r[3]*q,X,Y,X2-X,h);}
  }
  /** Günün ışığı: bütün kare hafifçe boyanır. */
  tint(a:Light,b:Light,k:number){const c=mix(a.all,b.all,k);if(Math.min(...c)>250)return;const g=this.g;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='multiply';g.fillStyle=css(c);g.fillRect(0,0,this.c.width,this.c.height);g.globalCompositeOperation='source-over';}
  /* ---- parçacıklar (dünya birimlerinde) ---- */
  step(dt:number){for(const b of this.bits){b.age+=dt;b.vy-=b.g*dt;if(b.drag){const d=Math.exp(-b.drag*dt);b.vx*=d;b.vy*=d;}b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;}this.bits=this.bits.filter(b=>b.age<b.life);}
  drawBits(front:boolean){
    const g=this.g;for(const b of this.bits){
      if((b.kind==='puff')===front)continue;const q=b.age/b.life,r=b.r+b.grow*b.age;
      if(b.kind==='puff'){this.put('puff',b.x,b.y,{k:r/.55,rot:b.rot,a:.94*Math.min(1,(1-q)*1.8)});continue;}
      const s=this.cam.s*this.dpr;g.setTransform(1,0,0,1,this.sx(b.x)*this.dpr,this.sy(b.y)*this.dpr);g.rotate(b.rot);g.globalAlpha=Math.max(0,Math.min(1,(1-q)*2.2));g.fillStyle=b.color;const R=r*s;
      if(b.kind==='star'){g.beginPath();for(let i=0;i<10;i++){const e=i*Math.PI/5,p=i%2?R*.45:R;g.lineTo(Math.sin(e)*p,-Math.cos(e)*p);}g.closePath();g.fill();}
      else if(b.kind==='paper'){const f=Math.abs(Math.cos(b.age*7+b.rot));g.fillRect(-R,-R*.5*f,R*2,R*f+1);}
      else if(b.kind==='spark'){g.globalCompositeOperation='lighter';const l=g.createRadialGradient(0,0,0,0,0,R*2.4);l.addColorStop(0,'#FFFFFF');l.addColorStop(.25,b.color);l.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=l;g.fillRect(-R*2.4,-R*2.4,R*4.8,R*4.8);g.globalCompositeOperation='source-over';}
      else{const l=g.createRadialGradient(0,0,0,0,0,R);l.addColorStop(0,b.color);l.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=l;g.fillRect(-R,-R,R*2,R*2);}
    }g.globalAlpha=1;
  }
  /** Bir parçanın küçük resmi (üstteki yolcu sırası için) */
  thumb(name:string,px:number,crop=1):string{const r=this.meta.sprites[name],q=this.q,c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d')!,k=px/(r[2]*crop);g.imageSmoothingQuality='high';g.drawImage(this.atlas!,r[0]*q,r[1]*q,r[2]*q,r[3]*q,-(r[2]*(1-crop)/2)*k,0,r[2]*k,r[3]*k);return c.toDataURL();}
}
