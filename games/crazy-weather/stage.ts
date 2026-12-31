/* Sahne: tepe (sonbahar ve kar), horoz, iki çocuk ve katman katman kıyafetleri, yağan kar. Çocuğun birimi başının yarıçapıdır; ayak tabanı y=0, yukarısı eksi. */
import type {Who} from './rules';
type G=CanvasRenderingContext2D;
export interface Room{w:number;h:number;feet:[number,number];u:number;cock:[number,number]}
export interface Art{sheets:Record<string,Record<string,number[]>>;items:Record<string,number>;rows:number;rooms:Record<'wide'|'tall',Room>}
export type Mouth='smile'|'laugh'|'talk'|'oh'|'sad'|'cold';
export interface Kid{who:Who;x:number;on:Set<string>;/** Denenen yazlık */trial:string;mouth:Mouth;/** Üşüme 0..1 */cold:number;ice:number;cheer:number;arm:number;lift:number;squash:number;lean:number;nod:number;shake:number;blink:number;look:[number,number];/** Yeni giyilen parça */fresh:string;pop:number}
export interface Bit{kind:'star'|'dot'|'puff'|'ring'|'paper'|'shard'|'leaf';x:number;y:number;vx:number;vy:number;g:number;r:number;grow:number;rot:number;vr:number;age:number;life:number;color:string}
export const newKid=(who:Who,x:number):Kid=>({who,x,on:new Set(),trial:'',mouth:'smile',cold:0,ice:0,cheer:0,arm:16,lift:0,squash:0,lean:0,nod:0,shake:0,blink:2,look:[0,0],fresh:'',pop:1});
const TAU=Math.PI*2,R=Math.PI/180,HEAD=-3.2,NECK=-2.25,SH=[.6,-2.06] as const,PAD=[2.75,5.5,.25] as const;
interface Flake{x:number;y:number;z:number;p:number}
export class Stage{
  private g:G;private img=new Map<string,HTMLImageElement>();private soft=new Map<string,[HTMLCanvasElement,number,number,number]>();private body=document.createElement('canvas');private flakes:Flake[]=[];
  dpr=1;low=false;room:'wide'|'tall'='wide';bits:Bit[]=[];view={s:1,ox:0,oy:0};foot={x:0,y:0,u:100};
  /** Kar cephesi 0..1 */front=0;wind=.3;snowing=0;flash=0;cock={spin:0,hop:0,lean:0};
  private dot=(()=>{const c=document.createElement('canvas');c.width=c.height=48;const g=c.getContext('2d')!,q=g.createRadialGradient(24,24,2,24,24,24);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.45,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,48,48);return c;})();
  private shade=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d')!,q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(34,48,92,.8)');q.addColorStop(.55,'rgba(34,48,92,.35)');q.addColorStop(1,'rgba(34,48,92,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return c;})();
  constructor(readonly c:HTMLCanvasElement,private files:Record<string,string>,readonly art:Art){this.g=c.getContext('2d',{alpha:false})!;for(let i=0;i<190;i++)this.flakes.push({x:Math.random(),y:Math.random(),z:i%5===0?1:i%2?.55:.28,p:Math.random()*6});}
  async load(names:readonly string[],step:(k:number)=>void=()=>{}){
    let n=0;await Promise.all(names.map(async name=>{if(!this.img.has(name)){const i=new Image();i.src=this.files[name];try{await i.decode();}catch{if(!(i.complete&&i.naturalWidth))await new Promise<void>((ok,no)=>{i.onload=()=>ok();i.onerror=()=>no(Error('image '+name));if(i.complete&&i.naturalWidth)ok();});}this.img.set(name,i);}step(++n/names.length);}));
  }
  has(n:string){return this.img.has(n);}
  size(w:number,h:number,dpr:number){this.dpr=dpr;this.c.width=Math.round(w*dpr);this.c.height=Math.round(h*dpr);}
  private spr(g:G,sheet:string,n:string){const m=this.art.sheets[sheet]?.[n],i=this.img.get(sheet);if(!m||!i)return;const k=1/m[4];g.drawImage(i,m[0],m[1],m[2],m[3],-m[5]*k,-m[6]*k,m[2]*k,m[3]*k);}
  /** Parçanın yumuşak gölgesi: küçük çizilip büyütülür. */
  private shadow(g:G,sheet:string,n:string,dx:number,dy:number,a:number){
    if(this.low)return;const m=this.art.sheets[sheet]?.[n],i=this.img.get(sheet);if(!m||!i)return;let q=this.soft.get(sheet+n);
    if(!q){const k=13/m[4],c=document.createElement('canvas'),w=m[2]*k,h=m[3]*k;c.width=Math.ceil(w)+4;c.height=Math.ceil(h)+4;const d=c.getContext('2d')!;d.imageSmoothingQuality='high';d.drawImage(i,m[0],m[1],m[2],m[3],2,2,w,h);d.globalCompositeOperation='source-in';d.fillStyle='#2a1c3c';d.fillRect(0,0,c.width,c.height);q=[c,13,m[5]*k+2,m[6]*k+2];this.soft.set(sheet+n,q);}
    g.save();g.globalCompositeOperation='source-atop';g.globalAlpha=a;const k=1/q[1];g.drawImage(q[0],dx-q[2]*k,dy-q[3]*k,q[0].width*k,q[0].height*k);g.restore();
  }
  private put(g:G,sheet:string,n:string,a=.38,dx=.03,dy=.075){this.shadow(g,sheet,n,dx,dy,a);this.spr(g,sheet,n);}
  private dark(g:G,x:number,y:number,rx:number,ry:number,a:number){const o=g.globalAlpha;g.globalAlpha=o*a;g.drawImage(this.shade,x-rx,y-ry,rx*2,ry*2);g.globalAlpha=o;}
  /** Yeni giyilen parça bir an büyür. */
  private grow(g:G,k:Kid,item:string,cy:number,f:()=>void){if(k.fresh!==item||k.pop>=1){f();return;}const z=1+Math.sin(k.pop*Math.PI)*.16*(1-k.pop*.4);g.save();g.translate(0,cy);g.scale(z,z);g.translate(0,-cy);f();g.restore();}
  /** Çocuk: ayak ortası (0,0) */
  private kid(g:G,k:Kid,t:number){
    const w=k.who,T=k.trial,swim=T==='swimsuit',has=(n:string)=>k.on.has(n)&&!swim,coat=has('coat'),jump=has('jumper'),bare=swim||T==='sandals';
    this.spr(g,w,'legs');if(bare)this.spr(g,w,'feet');this.spr(g,w,'body');
    if(swim)this.put(g,'all','swimsuit',.3);else if(T==='shorts')this.put(g,'all','shorts',.35);else this.spr(g,'all','jeans');
    if(T==='sandals')this.put(g,'all','sandals',.3);else if(!swim)this.put(g,w,'shoes',.3);
    if(!swim){if(!jump)this.put(g,w,'tee',.35);else this.grow(g,k,'jumper',-1.6,()=>this.put(g,w,'jumper',.4));if(coat)this.grow(g,k,'coat',-1.4,()=>this.put(g,w,'coat',.45,.02,.1));}
    for(const d of [-1,1]){
      g.save();g.translate(SH[0]*d,SH[1]);g.scale(d,1);g.rotate(-(k.arm+(k.cold>.3&&!k.ice?Math.sin(t*46+d)*1.6*k.cold:0)+(k.cheer>.2?Math.sin(t*13+d*.8)*13*k.cheer:0))*R);
      const top=coat?'coata':jump?'jumpera':swim?'':'teea';if(top)this.shadow(g,w,top,-.05,.08,.4);this.spr(g,w,'arm');
      if(swim)this.spr(g,'all','swimsuita');else if(!jump&&!coat)this.put(g,w,'teea',.3);if(jump)this.grow(g,k,'jumper',.4,()=>this.put(g,w,'jumpera',.35,0,.05));if(has('gloves'))this.grow(g,k,'gloves',1,()=>this.put(g,w,'gloves',.3));if(coat)this.grow(g,k,'coat',.4,()=>this.put(g,w,'coata',.35,0,.05));g.restore();
    }
    g.save();g.translate(0,NECK);g.rotate((k.nod+Math.sin(t*1.4+k.x)*1.1)*R);g.translate(0,-NECK);
    this.shadow(g,w,'head',0,.16,.42);this.spr(g,w,'head');this.face(g,k,t);const hat=has('hat');this.put(g,w,hat?'hairhat':'hair',.3,0,.05);if(hat)this.grow(g,k,'hat',HEAD-.6,()=>this.put(g,w,'hat',.4,0,.09));if(T==='sunglasses')this.put(g,'all','sunglasses',.35,.02,.06);g.restore();
    if(has('scarf'))this.grow(g,k,'scarf',-2.1,()=>this.put(g,w,'scarf',.45,.02,.09));
    if(w==='elif'){g.save();g.translate(0,HEAD+.4);g.rotate((k.nod*1.4+Math.sin(t*1.4+k.x-.5)*2.2+Math.sin(t*9)*this.wind*k.cold*1.2)*R);g.translate(0,-HEAD-.4);this.put(g,w,'braids',.35,.03,.07);g.restore();}
  }
  private face(g:G,k:Kid,t:number){
    const w=k.who,red=.16+k.cold*.3;for(const d of [-1,1])for(const [r,a] of [[.24,.35],[.18,.35],[.11,.4]]){g.globalAlpha=red*a;g.fillStyle='#ff3f52';g.beginPath();g.ellipse(.63*d,HEAD+.33,r,r*.7,0,0,TAU);g.fill();}
    if(k.cold>.3){g.globalAlpha=k.cold*.3;g.beginPath();g.ellipse(0,HEAD+.2,.12,.09,0,0,TAU);g.fill();}g.globalAlpha=1;
    const shut=k.blink<0,joy=k.mouth==='laugh'&&(k.cheer>.55);
    for(const d of [-1,1]){
      g.save();g.translate(.38*d,HEAD-.03);g.scale(d,1);if(joy)this.spr(g,'all','joy');else if(shut)this.spr(g,'all','closed');else{this.spr(g,'all','white');g.save();g.translate((k.look[0]*.05)*d,k.look[1]*.06+.01);g.scale(d,1);this.spr(g,w,'iris');g.restore();}g.restore();
      const sad=k.mouth==='sad'||k.mouth==='cold',up=k.mouth==='oh'||k.mouth==='laugh';g.save();g.translate(.4*d,HEAD-(sad?.43:up?.51:.46));g.scale(d,1);g.rotate((sad?24:up?-4:3)*R);this.spr(g,w,'brow');g.restore();
    }
    const cold=k.mouth==='cold';g.save();g.translate(cold&&!k.ice?Math.sin(t*50)*.018:0,HEAD+.48);this.spr(g,'all','mouth_'+k.mouth);g.restore();
  }
  /** Düğmedeki yüz: çocuğun başı, istenen ağızla. */
  portrait(c:HTMLCanvasElement,k:Kid,mouth:Mouth){const g=c.getContext('2d')!,s=c.width/2.9;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.setTransform(s,0,0,s,c.width/2,c.height*.53-HEAD*s);this.kid(g,{...k,on:new Set(k.on),trial:'',mouth,cold:0,ice:0,cheer:mouth==='laugh'?.6:0,arm:16,nod:0,blink:2,look:[0,0],pop:1,shake:0},0);}
  toScreen(k:Kid,x:number,y:number){const u=this.foot.u;return{x:this.foot.x+(k.x+x)*u,y:this.foot.y+(y-k.lift)*u};}
  private scene(g:G,n:'autumn'|'snow'){const i=this.img.get(`${n}-${this.room}`),r=this.art.rooms[this.room],v=this.view;if(i)g.drawImage(i,v.ox,v.oy,r.w*v.s,r.h*v.s);}
  private snowfall(g:G,W:number,H:number,t:number,near:boolean){
    if(this.snowing<.02)return;const n=this.low?.4:1,u=this.foot.u;g.globalAlpha=1;
    for(let i=0;i<this.flakes.length*n;i++){const f=this.flakes[i];if((f.z===1)!==near)continue;const r=u*(near?.085:f.z*.075),x=((f.x*W*1.3+Math.sin(t*1.3+f.p)*u*.25)%(W*1.3)+W*1.3)%(W*1.3)-W*.15,y=f.y*(H+40)-20;if(x>W*(this.front*1.3))continue;g.globalAlpha=Math.min(1,this.snowing)*(near?.92:.5+f.z*.6);const q=1+this.wind*1.3;g.save();g.translate(x,y);g.rotate(-this.wind*.5);g.drawImage(this.dot,-r*q,-r,r*2*q,r*2);g.restore();}
    g.globalAlpha=1;
  }
  step(dt:number){
    for(const f of this.flakes){f.y+=dt*(.09+f.z*.2)*(1+this.wind*.5);f.x+=dt*this.wind*(.1+f.z*.42);if(f.y>1){f.y-=1;f.x=Math.random();}if(f.x>1)f.x-=1;}
    for(const b of this.bits){b.age+=dt;if(b.age<0)continue;b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;if(b.kind==='puff'){b.vx*=Math.pow(.2,dt);b.vy*=Math.pow(.2,dt);}}this.bits=this.bits.filter(b=>b.age<b.life);
  }
  draw(kids:readonly Kid[],t:number){
    const g=this.g,D=this.dpr,W=this.c.width/D,H=this.c.height/D;g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;g.imageSmoothingQuality=this.low?'low':'high';
    if(this.front<1)this.scene(g,'autumn');
    if(this.front>0){const x=W*(this.front*1.5-.25);if(this.front<1){g.save();g.beginPath();g.moveTo(-9,-9);g.lineTo(x+W*.16,-9);for(let i=0;i<=14;i++){const y=i/14*(H+18)-9;g.lineTo(x+W*.16*(1-i/7)+Math.sin(i*1.7+t*3)*W*.02,y);}g.lineTo(-9,H+9);g.closePath();g.clip();}this.scene(g,'snow');if(this.front<1){g.restore();for(let i=0;i<26;i++){const q=i/25,r=W*(.045+.03*Math.sin(i*5+t*2));g.globalAlpha=.75;g.drawImage(this.dot,x+W*.16*(1-q*2)-r+Math.sin(i*2.3+t*4)*W*.02,q*H-r,r*2,r*2);}g.globalAlpha=1;}}
    // horoz
    const r=this.art.rooms[this.room],v=this.view,cx=r.cock[0]*v.s+v.ox,cy=r.cock[1]*v.s+v.oy,cu=r.u*v.s*(this.room==='wide'?.6:.5);g.save();g.translate(cx,cy);g.scale(cu,cu);g.save();g.translate(0,-.45);this.spr(g,'all','pole');g.restore();g.translate(0,-.72-this.cock.hop*.35);g.rotate(this.cock.lean);const c=Math.cos(this.cock.spin);g.scale((Math.abs(c)<.09?.09:Math.abs(c))*(c<0?-1:1),1);this.spr(g,'all','cock');g.restore();
    this.snowfall(g,W,H,t,false);
    const u=this.foot.u,d=this.low?Math.min(D,1):D,bw=Math.round(PAD[0]*2*u*d),bh=Math.round((PAD[1]+PAD[2])*u*d);
    for(const k of kids){
      const x=this.foot.x+k.x*u+(k.shake?Math.sin(t*34)*.07*k.shake*u:0)+(k.cold>.3&&!k.ice?Math.sin(t*52+k.x)*.012*k.cold*u:0);this.dark(g,x+u*.12,this.foot.y-.02*u,u*1.25*(1-k.lift*.4),u*.2,.7);
      const b=this.body;if(b.width!==bw||b.height!==bh){b.width=bw;b.height=bh;}const q=b.getContext('2d')!;q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.globalAlpha=1;q.clearRect(0,0,bw,bh);q.imageSmoothingQuality=this.low?'low':'high';q.setTransform(u*d,0,0,u*d,PAD[0]*u*d,PAD[1]*u*d);
      q.save();q.rotate(k.lean);q.scale(1+k.squash,1-k.squash);this.kid(q,k,t);q.restore();
      const blue=Math.max(k.cold*.16,k.ice*.42);if(blue>.02){q.globalCompositeOperation='source-atop';q.globalAlpha=blue;q.fillStyle='#4f9bff';q.fillRect(-9,-9,18,18);q.globalCompositeOperation='source-over';q.globalAlpha=1;}
      g.drawImage(b,x-PAD[0]*u,this.foot.y-(PAD[1]+k.lift)*u,PAD[0]*2*u,(PAD[1]+PAD[2])*u);
      if(k.ice>.02){g.save();g.translate(x,this.foot.y);const z=.9+.1*k.ice;g.scale(u*.93*z,u*z*(.3+.7*Math.min(1,k.ice*1.3)));g.globalAlpha=Math.min(1,k.ice*2);this.spr(g,'all','ice');g.restore();}
    }
    this.snowfall(g,W,H,t,true);for(const b of this.bits)this.bit(g,b);g.globalAlpha=1;if(this.flash>.01){g.globalAlpha=Math.min(1,this.flash);g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalAlpha=1;}
  }
  private bit(g:G,b:Bit){
    const q=b.age/b.life,r=b.r+b.grow*b.age;if(q<0||q>1)return;g.globalAlpha=Math.max(0,Math.min(1,(1-q)*2.2));g.fillStyle=b.color;
    if(b.kind==='puff'){g.globalAlpha=(1-q)*.6*Math.min(1,q*8);g.drawImage(this.dot,b.x-r,b.y-r,r*2,r*2);return;}
    if(b.kind==='dot'){g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.fill();return;}
    if(b.kind==='ring'){g.strokeStyle=b.color;g.lineWidth=Math.max(1,r*.14*(1-q));g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.stroke();return;}
    g.save();g.translate(b.x,b.y);g.rotate(b.rot);
    if(b.kind==='star'){g.beginPath();for(let i=0;i<10;i++){const e=i*Math.PI/5,k=i%2?r*.48:r;g.lineTo(Math.sin(e)*k,-Math.cos(e)*k);}g.closePath();g.fill();}
    else if(b.kind==='shard'){g.beginPath();g.moveTo(-r,-r*.4);g.lineTo(r*.3,-r);g.lineTo(r,r*.5);g.lineTo(-r*.3,r*.8);g.closePath();g.fill();g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=r*.14;g.stroke();}
    else if(b.kind==='leaf'){const k=Math.cos(b.age*5+b.rot);g.scale(1,Math.abs(k)*.8+.2);g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(0,-r*.9,r,0);g.quadraticCurveTo(0,r*.9,-r,0);g.fill();}
    else{const k=Math.abs(Math.cos(b.age*7+b.rot));g.fillRect(-r,-r*.5*k,r*2,r*k+1);}g.restore();
  }
}
