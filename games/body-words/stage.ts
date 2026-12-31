/* Sahne: bulanık arka plan, ortada çocuk, kameranın yaklaşması ve dönmesi, kelime çerçevelerinden vücuda giden çizgiler.
   Çocukların katmanları Crazy Weather'dandır (art.json); arkadan görünüş, bükük kol, büyük ağız ve kirpik kendi sayfasında (img/parts). */
import type {Pt,Ring,Spot,View,Who} from './rules';
type G=CanvasRenderingContext2D;
export interface RoomView{w:number;h:number;feet:[number,number];u:number}
export interface Art{sheets:Record<string,Record<string,number[]>>;rooms:Record<'wide'|'tall',RoomView>}
/** Kameranın ortasındaki nokta (çocuğun ölçüsüyle), birimin piksel boyu, ortanın ekrandaki yeri */
export interface Camera{cx:number;cy:number;u:number;sx:number;sy:number}
export type Mouth='big'|'smile'|'laugh'|'oh'|'talk';
export interface Kid{who:Who;back:boolean;/** Dönüş: 1 düz, 0 ince */turn:number;mouth:Mouth;joy:boolean;blink:number;look:[number,number];lift:number;squash:number;lean:number;wave:number}
export interface Wire{spot:Spot;/** Çerçevenin çizgi çıkan kenarı, css piksel */x:number;y:number;color:string;on:boolean;/** Parlama 0..1 */hot:number;show:number}
export interface Bit{kind:'star'|'dot'|'ring'|'paper';x:number;y:number;vx:number;vy:number;g:number;r:number;grow:number;rot:number;vr:number;age:number;life:number;color:string}
/** Kameranın çerçevesi: soldan sağa, yukarıdan aşağı */
export const FRAME:Record<View,readonly [number,number,number,number]>={face:[-1.28,1.28,-4.72,-2.12],mouth:[-.62,.62,-3.24,-2.18],body:[-1.55,1.75,-4.72,.12],back:[-1.45,1.45,-4.72,.12]};
const TAU=Math.PI*2,R=Math.PI/180,HEAD=-3.2,SH=[.6,-2.06] as const,LIP=[HEAD+.42,.8] as const;
export class Stage{
  private g:G;private img=new Map<string,HTMLImageElement>();private haze=new Map<string,HTMLCanvasElement>();dpr=1;low=false;bits:Bit[]=[];wires:Wire[]=[];
  cam:Camera={cx:0,cy:-2.3,u:100,sx:0,sy:0};/** Bütün vücudun sığdığı birim: arka plan ona göre büyür */base=100;side:'wide'|'tall'='wide';room='beach';from='beach';/** Yeni yerin görünmesi 0..1 */fade=1;veil=0;
  private dot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d')!,q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(38,40,78,.8)');q.addColorStop(.5,'rgba(38,40,78,.35)');q.addColorStop(1,'rgba(38,40,78,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return c;})();
  constructor(readonly c:HTMLCanvasElement,private files:Record<string,string>,readonly art:Art){this.g=c.getContext('2d',{alpha:false})!;}
  async load(names:readonly string[],step:(k:number)=>void=()=>{}){
    let n=0;await Promise.all(names.map(async name=>{if(!this.img.has(name)){const i=new Image();i.src=this.files[name];try{await i.decode();}catch{if(!(i.complete&&i.naturalWidth))await new Promise<void>((ok,no)=>{i.onload=()=>ok();i.onerror=()=>no(Error('image '+name));if(i.complete&&i.naturalWidth)ok();});}this.img.set(name,i);}step(++n/names.length);}));
  }
  size(w:number,h:number,dpr:number){this.dpr=dpr;this.c.width=Math.round(w*dpr);this.c.height=Math.round(h*dpr);}
  /** Çocuğun üstündeki nokta ekranda nerede (css piksel) */
  at(k:Kid,[x,y]:Pt){const q=this.cam;return{x:q.sx+(x*k.turn-q.cx)*q.u,y:q.sy+(y-k.lift-q.cy)*q.u};}
  private spr(g:G,sheet:string,n:string){const m=this.art.sheets[sheet]?.[n],i=this.img.get(sheet);if(!m||!i)return;const k=1/m[4];g.drawImage(i,m[0],m[1],m[2],m[3],-m[5]*k,-m[6]*k,m[2]*k,m[3]*k);}
  private dark(g:G,x:number,y:number,rx:number,ry:number,a:number){const o=g.globalAlpha;g.globalAlpha=o*a;g.drawImage(this.dot,x-rx,y-ry,rx*2,ry*2);g.globalAlpha=o;}
  private lay(g:G,w:Who,n:string){this.spr(g,this.art.sheets[w][n]?w:'all',n);}
  /** Arka plan bir kez küçültülüp bulanıklaştırılır; çocuk ve yazılar önde net kalır. */
  private soft(name:string){
    let c=this.haze.get(name);const i=this.img.get(name);if(c||!i)return c;c=document.createElement('canvas');const k=.36,a=document.createElement('canvas');a.width=c.width=Math.round(i.naturalWidth*k);a.height=c.height=Math.round(i.naturalHeight*k);const p=a.getContext('2d')!,g=c.getContext('2d')!;p.imageSmoothingQuality=g.imageSmoothingQuality='high';p.drawImage(i,0,0,a.width,a.height);
    if('filter' in g){g.filter='blur(2.5px)';g.drawImage(a,-3,-3,a.width+6,a.height+6);}else{const s=document.createElement('canvas');s.width=Math.round(a.width/3);s.height=Math.round(a.height/3);s.getContext('2d')!.drawImage(a,0,0,s.width,s.height);(g as G).drawImage(s,0,0,a.width,a.height);}
    this.haze.set(name,c);return c;
  }
  private back(g:G,room:string,W:number,H:number){
    const i=this.soft(`${room}-${this.side}`),r=this.art.rooms[this.side];if(!i){g.fillStyle='#8fc3ea';g.fillRect(0,0,W,H);return;}
    const q=this.cam,z=1+.32*Math.min(3.2,Math.max(0,q.u/this.base-1)),s=Math.max(W/r.w,H/r.h)*1.06*z,w=r.w*s,h=r.h*s,foot=q.sy-q.cy*(q.u+(this.base-q.u)*.6),x=Math.max(W-w,Math.min(0,W/2-w/2)),y=Math.max(H-h,Math.min(0,foot-r.feet[1]*s));g.drawImage(i,x,y,w,h);
  }
  private face(g:G,k:Kid){
    const w=k.who;for(const d of [-1,1])for(const [r,a] of [[.24,.06],[.18,.06],[.11,.07]]){g.globalAlpha=a;g.fillStyle='#ff3f52';g.beginPath();g.ellipse(.64*d,HEAD+.33,r,r*.7,0,0,TAU);g.fill();}g.globalAlpha=1;
    for(const d of [-1,1]){
      g.save();g.translate(.38*d,HEAD+.03);g.scale(.88*d,.88);if(k.joy)this.spr(g,'all','joy');else if(k.blink<0)this.spr(g,'all','closed');
      else{this.spr(g,'all','white');g.save();g.translate(k.look[0]*.05*d,k.look[1]*.05+.01);g.scale(d,1);this.spr(g,w,'iris');g.restore();g.save();g.translate(0,-.08);g.scale(-1,.74);this.spr(g,'parts','lash');g.restore();}g.restore();
      g.save();g.translate(.4*d,HEAD-.41);g.scale(d*.95,.95);g.rotate(3*R);this.spr(g,w,'brow');g.restore();
    }
    g.save();if(k.mouth==='big'){g.translate(0,LIP[0]);g.scale(LIP[1],LIP[1]);this.spr(g,'parts','mouthbig');}else{g.translate(0,HEAD+.46);this.spr(g,'all','mouth_'+k.mouth);}g.restore();
  }
  /** Ayak ortası (0,0). Önden: solda düz kol, sağda bükük kol el sallar. Arkadan iki kol da iner. */
  private kid(g:G,k:Kid){
    const w=k.who,arm=(d:number,a:number,n:string,sheet:string)=>{g.save();g.translate(SH[0]*d,SH[1]);g.scale(d,1);g.rotate(-a*R);this.spr(g,sheet,n);this.lay(g,w,'teea');g.restore();};
    this.spr(g,w,'legs');this.spr(g,k.back?'parts':w,k.back?'feetback_can':'feet');this.spr(g,w,'body');if(w==='can'&&!k.back){g.save();g.translate(.32,-.5);this.spr(g,'parts','plaster');g.restore();}
    this.spr(g,'all','shorts');this.lay(g,w,'tee');
    if(k.back){for(const d of [-1,1])arm(d,24,'arm',w);this.dark(g,0,-2.08,.7,.16,.3);this.spr(g,'parts','headback_can');return;}
    arm(-1,30,'arm',w);arm(1,34+k.wave,'armwave_'+w,'parts');this.dark(g,0,-2.08,.7,.16,.3);this.spr(g,w,'head');this.face(g,k);g.save();if(w==='can')g.translate(0,-.07);this.spr(g,w,'hair');g.restore();if(w==='elif')this.spr(g,w,'braids');
  }
  private ring(g:G,k:Kid,r:Ring,color:string,t:number){const p=this.at(k,[r[0],r[1]]),u=this.cam.u;g.save();g.translate(p.x,p.y);g.rotate((r[4]??0)*R);g.setLineDash([.13*u,.1*u]);g.lineDashOffset=-t*.12*u;g.lineCap='round';for(const [w,c] of [[.075,'#fff'],[.04,color]] as const){g.lineWidth=w*u;g.strokeStyle=c;g.beginPath();g.ellipse(0,0,r[2]*u,r[3]*u,0,0,TAU);g.stroke();}g.restore();}
  private wire(g:G,k:Kid,w:Wire,t:number,em:number){
    if(w.show<.01)return;const pts=w.spot.to.map(q=>this.at(k,q)),mid={x:pts.reduce((s,p)=>s+p.x,0)/pts.length,y:pts.reduce((s,p)=>s+p.y,0)/pts.length},c=w.on?w.color:'#23415c',fork=pts.length>1,r=em*(.42+.12*w.hot);g.globalAlpha=Math.min(1,w.show*1.4);
    if(w.spot.ring)this.ring(g,k,w.spot.ring,c,t);
    // Çoğul kelimede çizgi çatallanır: teeth, feet
    const u=this.cam.u,joint=fork?{x:mid.x+Math.sign(w.x-mid.x)*Math.max(.24*u,Math.abs(pts[0].x-pts[pts.length-1].x)*.5+.12*u),y:mid.y+(w.y-mid.y)*.22-(w.y<mid.y?0:0)}:mid,s=smooth(Math.min(1,w.show)),ex=w.x+(joint.x-w.x)*s,ey=w.y+(joint.y-w.y)*s;g.lineCap=g.lineJoin='round';
    if(w.hot>.02){g.globalAlpha*=.75*w.hot;g.lineWidth=em*1.1;g.strokeStyle='#ffe14a';g.beginPath();g.moveTo(w.x,w.y);g.lineTo(ex,ey);g.stroke();g.globalAlpha=Math.min(1,w.show*1.4);}
    for(const [q,z] of [[.5,'#fff'],[.24,c]] as const){g.lineWidth=em*q;g.strokeStyle=z;g.beginPath();g.moveTo(w.x,w.y);g.lineTo(ex,ey);if(fork&&s>.98)for(const p of pts){g.moveTo(ex,ey);g.lineTo(p.x,p.y);}g.stroke();}
    if(s>.98)for(const p of pts)for(const [q,z] of [[r,'#fff'],[r*.58,c]] as const){g.fillStyle=z;g.beginPath();g.arc(p.x,p.y,q,0,TAU);g.fill();}
    g.globalAlpha=1;
  }
  draw(k:Kid,t:number,em:number){
    const g=this.g,D=this.dpr,W=this.c.width/D,H=this.c.height/D,q=this.cam;g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;g.imageSmoothingQuality=this.low?'low':'high';
    if(this.fade<1)this.back(g,this.from,W,H);if(this.fade>0){g.globalAlpha=this.fade;this.back(g,this.room,W,H);g.globalAlpha=1;}
    if(this.veil>.01){g.globalAlpha=this.veil;g.fillStyle='#fff8e8';g.fillRect(0,0,W,H);g.globalAlpha=1;}
    const f=this.at({...k,lift:0},[0,0]);this.dark(g,f.x+q.u*.06,f.y-.03*q.u,q.u*1.2*(1-k.lift*.5),q.u*.2,.75);
    const o=this.at(k,[0,0]);g.save();g.translate(o.x,o.y);g.rotate(k.lean);g.scale(q.u*(1+k.squash)*Math.max(.03,Math.abs(k.turn)),q.u*(1-k.squash));this.kid(g,k);g.restore();
    for(const w of this.wires)if(!w.hot)this.wire(g,k,w,t,em);for(const w of this.wires)if(w.hot)this.wire(g,k,w,t,em);
    for(const b of this.bits)this.bit(g,b);g.globalAlpha=1;
  }
  private bit(g:G,b:Bit){
    const q=b.age/b.life,r=b.r+b.grow*b.age;if(q<0||q>1)return;g.globalAlpha=Math.max(0,Math.min(1,(1-q)*2.2));g.fillStyle=b.color;
    if(b.kind==='dot'){g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.fill();return;}
    if(b.kind==='ring'){g.strokeStyle=b.color;g.lineWidth=Math.max(1,r*.14*(1-q));g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.stroke();return;}
    g.save();g.translate(b.x,b.y);g.rotate(b.rot);if(b.kind==='star'){g.beginPath();for(let i=0;i<10;i++){const e=i*Math.PI/5,k=i%2?r*.48:r;g.lineTo(Math.sin(e)*k,-Math.cos(e)*k);}g.closePath();g.fill();}else{const k=Math.abs(Math.cos(b.age*7+b.rot));g.fillRect(-r,-r*.5*k,r*2,r*k+1);}g.restore();
  }
  step(dt:number){for(const b of this.bits){b.age+=dt;if(b.age<0)continue;b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;}this.bits=this.bits.filter(b=>b.age<b.life);}
}
export const smooth=(k:number)=>k*k*(3-2*k);
