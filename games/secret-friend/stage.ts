/* Sahne: apartman, pencerelerdeki çocuklar, perdeler, kapı ve arkasındaki gölge. Ölçü: pencere boşluğu 1,75 x 2,15 birim, ortası (x,y); kapının tabanı (x,y).
   Kuklalar Little Detective'indir (games/detective/puppet.ts, img); Elif ile Can hazır resimdir (img/duo). */
import {Puppet,type Atlas} from '../detective/puppet';
import type {Look} from './rules';
type G=CanvasRenderingContext2D;
export type Mouth='smile'|'open'|'laugh';
export interface Cell{x:number;y:number;look:Look;/** Perde: 1 açık, 0 kapalı */open:number;mouth:Mouth;blink:number;shake:number;hop:number;tone:number}
export interface Door{x:number;y:number;u:number;/** 0 kapalı, 1 açık */open:number;look:Look|null;knock:number;/** Dik ekranda kapının yalnız üstü görünür: şerit */clip:[number,number]|null;sign:boolean}
export interface Plan{W:number;H:number;u:number;roof:number;wall:number;street:number;/** Dik ekranda pencerelerin üst sınırı */ledge:number;pillar:number}
export interface Bit{kind:'star'|'dot'|'ring'|'paper';x:number;y:number;vx:number;vy:number;g:number;r:number;grow:number;rot:number;vr:number;age:number;life:number;color:string}
export const WIN={w:1.75,h:2.15,cell:2.17,row:3.55,top:1.4,bottom:2.2,panel:1.675} as const;
const TAU=Math.PI*2,TONES=[['#ffe3b0','#fff6e0'],['#cdebdd','#f4fff8'],['#ffd8d2','#fff3ee'],['#d3e5fc','#f2f8ff'],['#e7d9f7','#f9f3ff'],['#fbeeaa','#fffbe2']];
export class Stage{
  private g:G;private img=new Map<string,HTMLImageElement>();private bg=document.createElement('canvas');private key='';private dolls=new Map<Look,{px:number;p:Puppet}>();private big=new Map<Look,{px:number;p:Puppet}>();
  dpr=1;low=false;bits:Bit[]=[];cells:Cell[]=[];door:Door={x:0,y:0,u:80,open:0,look:null,knock:0,clip:null,sign:true};plan:Plan={W:1,H:1,u:80,roof:0,wall:0,street:0,ledge:0,pillar:0};
  private dot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d')!,q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(62,36,40,.8)');q.addColorStop(.5,'rgba(62,36,40,.35)');q.addColorStop(1,'rgba(62,36,40,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return c;})();
  constructor(readonly c:HTMLCanvasElement,private files:Record<string,string>,private house:Record<string,number[]>,private atlas:Atlas){this.g=c.getContext('2d',{alpha:false})!;}
  async load(names:readonly string[],step:(k:number)=>void=()=>{}){
    let n=0;await Promise.all(names.map(async name=>{if(!this.img.has(name)){const i=new Image();i.src=this.files[name];try{await i.decode();}catch{if(!(i.complete&&i.naturalWidth))await new Promise<void>((ok,no)=>{i.onload=()=>ok();i.onerror=()=>no(Error('image '+name));if(i.complete&&i.naturalWidth)ok();});}this.img.set(name,i);}step(++n/names.length);}));
  }
  size(w:number,h:number,d:number){this.dpr=d;this.c.width=Math.round(w*d);this.c.height=Math.round(h*d);this.key='';}
  /** Bir parça: dayanağı (x,y), birimi u piksel */
  private spr(g:G,n:string,x:number,y:number,u:number,sx=1){const m=this.house[n],i=this.img.get('house');if(!m||!i)return;const k=u/m[4];g.drawImage(i,m[0],m[1],m[2],m[3],x-m[5]*k*sx,y-m[6]*k,m[2]*k*sx,m[3]*k);}
  private dark(g:G,x:number,y:number,rx:number,ry:number,a:number){const o=g.globalAlpha;g.globalAlpha=o*a;g.drawImage(this.dot,x-rx,y-ry,rx*2,ry*2);g.globalAlpha=o;}
  /** Çocuk: ayakları (x,y), px: kuklanın birimi (boyu yaklaşık 2 birim). g'nin ölçeği d. */
  child(g:G,d:number,look:Look,x:number,y:number,px:number,mouth:Mouth,blink=false,eyes:-1|0|1=0,tilt=0,left=.12,right=.12,dolls=this.dolls){
    if(typeof look==='string'){const i=this.img.get('duo');if(!i)return;const u=px*.44,k=u/125,col=blink?2:mouth==='smile'?0:1;g.save();g.translate(x,y);g.rotate(tilt*.5);g.drawImage(i,col*440,look==='elif'?0:640,440,640,-202*k,-628*k,440*k,640*k);g.restore();return;}
    const w=Math.round(px*d);let q=dolls.get(look);if(!q||Math.abs(q.px-w)>1){q={px:w,p:new Puppet(look,w,this.atlas,n=>this.img.get('d-'+n))};dolls.set(look,q);}
    g.save();g.translate(x,y);g.scale(1/d,1/d);q.p.draw(g,{mouth,eyes:blink?'shut':eyes},tilt,left,right);g.restore();
  }
  forget(){this.dolls.clear();this.big.clear();}
  private back(){
    const p=this.plan,D=this.dpr,key=[p.W,p.H,p.u,p.roof,p.street,p.ledge,p.pillar,D,this.img.size].join();if(key===this.key)return;this.key=key;const c=this.bg;c.width=this.c.width;c.height=this.c.height;const g=c.getContext('2d',{alpha:false})!;g.imageSmoothingQuality='high';g.setTransform(D,0,0,D,0,0);
    const q=g.createLinearGradient(0,p.roof,0,p.street);q.addColorStop(0,'#e9b763');q.addColorStop(.12,'#f8d48f');q.addColorStop(1,'#f3c878');g.fillStyle=q;g.fillRect(0,0,p.W,p.H);
    // Tuğlalar: hep aynı yerlerde
    let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647,m=this.house.bricks,i=this.img.get('house');if(i)for(let n=0;n<70;n++){const k=p.u/m[4],b=Math.floor(r()*3),x=r()*p.W,y=p.roof+Math.round(r()*(p.street-p.roof)/(p.u*.3))*p.u*.3;g.globalAlpha=.9;g.drawImage(i,m[0]+b*105,m[1],105,m[3],x,y,105*k,m[3]*k);}g.globalAlpha=1;
    if(p.pillar){const w=p.u*.42;g.fillStyle='rgba(120,70,20,.25)';g.fillRect(p.pillar+w*.5,p.roof,w*.4,p.street-p.roof);const e=g.createLinearGradient(p.pillar-w/2,0,p.pillar+w/2,0);e.addColorStop(0,'#fff0cf');e.addColorStop(.6,'#fbe3b4');e.addColorStop(1,'#dcb87a');g.fillStyle=e;g.fillRect(p.pillar-w/2,p.roof,w,p.street-p.roof);}
    if(p.ledge){g.fillStyle='rgba(120,70,20,.3)';g.fillRect(0,p.ledge,p.W,p.u*.1);g.fillStyle='#fff1d2';g.fillRect(0,p.ledge-p.u*.12,p.W,p.u*.14);}
    const roof=this.img.get('roof'),street=this.img.get('street');
    if(roof){const k=Math.max(.35,p.roof/roof.naturalHeight),w=roof.naturalWidth*k,h=roof.naturalHeight*k;for(let x=-w*.3;x<p.W;x+=w-.5)g.drawImage(roof,x,p.roof-h*.985,w,h);const e=g.createLinearGradient(0,p.roof,0,p.roof+p.u*.3);e.addColorStop(0,'rgba(90,50,20,.4)');e.addColorStop(1,'rgba(90,50,20,0)');g.fillStyle=e;g.fillRect(0,p.roof,p.W,p.u*.3);}
    if(street){const h=p.H-p.street,k=Math.max(h/street.naturalHeight,.2),w=street.naturalWidth*k;for(let x=0;x<p.W;x+=w-.5)g.drawImage(street,x,p.street,w,street.naturalHeight*k);}
  }
  private window(g:G,c:Cell,t:number){
    const u=this.plan.u,w=WIN.w*u+4,h=WIN.h*u+4,l=c.x-w/2,y0=c.y-h/2,D=this.dpr;g.save();g.beginPath();g.rect(l,y0,w,h);g.clip();const T=TONES[c.tone%TONES.length],q=g.createLinearGradient(0,y0,0,y0+h);q.addColorStop(0,T[0]);q.addColorStop(1,T[1]);g.fillStyle=q;g.fillRect(l,y0,w,h);
    if(c.open>.02){const sh=c.shake?Math.sin(t*26)*.05*u*c.shake:0,duo=typeof c.look==='string';this.child(g,D,c.look,c.x+sh,c.y+h/2+(duo?1.32:.34)*u-c.hop*u*.2,u*(duo?1.5:1.12),c.mouth,c.blink<0,0,sh/u*1.2);}
    const top=g.createLinearGradient(0,y0,0,y0+h*.2);top.addColorStop(0,'rgba(60,34,50,.42)');top.addColorStop(1,'rgba(60,34,50,0)');g.fillStyle=top;g.fillRect(l,y0,w,h*.2);
    // Perde iki yandan kapanır; açıkken kenarda ince durur
    const f=1-c.open*.8,m=this.house.curtain,i=this.img.get('house');if(i){const k=u/m[4],cw=WIN.w/2*u*f*1.04+2,ch=m[3]*k*1.0;for(const d of [-1,1]){g.save();g.translate(c.x+d*(w/2),c.y-ch/2);g.scale(-d,1);g.drawImage(i,m[0],m[1],m[2],m[3],0,0,cw,ch);g.restore();}}
    this.spr(g,'rail',c.x,c.y-WIN.h/2*u+.07*u,u);g.restore();this.spr(g,'window',c.x,c.y,u);
  }
  private entrance(g:G,t:number){
    const d=this.door,u=d.u,x=d.x,y=d.y;g.save();if(d.clip){g.beginPath();g.rect(0,d.clip[0],this.plan.W,d.clip[1]-d.clip[0]);g.clip();}
    const arch=()=>{g.beginPath();g.moveTo(x-1.52*u,y);g.lineTo(x-1.52*u,y-3.55*u);g.arc(x,y-3.55*u,1.52*u,Math.PI,0);g.lineTo(x+1.52*u,y);g.closePath();};
    g.save();arch();g.clip();const q=g.createRadialGradient(x,y-3*u,.2*u,x,y-3*u,3.4*u);q.addColorStop(0,'#fff6cd');q.addColorStop(.55,'#ffcf6e');q.addColorStop(1,'#d98a3d');g.fillStyle=q;g.fillRect(x-2*u,y-5.2*u,4*u,5.3*u);
    if(d.open>.05&&d.look){this.dark(g,x,y-.05*u,1.2*u,.25*u,.6);this.child(g,this.dpr,d.look,x,y-.06*u-Math.abs(Math.sin(t*6))*.16*u*d.open,u*2.05,Math.sin(t*5)>0?'laugh':'open',false,0,Math.sin(t*3)*.05,1.9+Math.sin(t*9)*.35,.3,this.big);}
    else{// Gölge hiçbir çocuğa benzemez: ipucu vermesin
      const b=Math.sin(t*1.7)*.05*u;g.fillStyle='rgba(86,58,120,.82)';for(const [r,a] of [[.62,.3],[.57,.5],[.52,1]] as const){g.globalAlpha=a;g.beginPath();g.arc(x+b,y-3.34*u,r*u,0,TAU);g.fill();g.beginPath();g.ellipse(x+b,y-2.3*u,(r+.3)*u,.62*u,0,0,TAU);g.fill();}g.globalAlpha=1;
      g.font=`400 ${1.05*u}px Titan,Verdana,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffe14a';g.strokeStyle='#4a3569';g.lineWidth=.12*u;g.lineJoin='round';g.strokeText('?',x+b,y-3.36*u);g.fillText('?',x+b,y-3.36*u);}
    g.restore();
    // Kanat soldaki menteşesinde döner
    const a=d.open*1.32,c=Math.cos(a),k=d.knock?Math.sin(t*40)*.015*d.knock:0;g.save();g.translate(x-1.5*u,y);g.transform(c+k,-Math.sin(a)*.1,0,1,0,0);if(d.open)g.globalAlpha=1;this.spr(g,'leaf',1.5*u,0,u);if(d.open>.05){g.globalAlpha=.3*d.open;g.fillStyle='#5a1426';g.fillRect(.03*u,-3.5*u,2.94*u,3.5*u);}g.restore();
    this.spr(g,'frame',x,y,u);g.restore();
    if(d.sign){this.spr(g,'sign',x,y-6.0*u,u);g.font=`400 ${.4*u}px Titan,Verdana,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff6e2';g.fillText('Who is it?',x,y-5.98*u);}
  }
  draw(t:number){
    const g=this.g,D=this.dpr;this.back();g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(this.bg,0,0);g.setTransform(D,0,0,D,0,0);g.imageSmoothingQuality=this.low?'low':'high';this.entrance(g,t);for(const c of this.cells)this.window(g,c,t);for(const b of this.bits)this.bit(g,b);g.globalAlpha=1;
  }
  /** Tek başına çocuk: kapı açılınca ve albümde */
  portrait(c:HTMLCanvasElement,look:Look,mouth:Mouth,t=0){const g=c.getContext('2d')!,w=c.width,h=c.height;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);g.imageSmoothingQuality='high';const px=h/2.32,hop=t?Math.abs(Math.sin(t*5))*.05*h:0;this.dark(g,w/2,h*.965,px*.5,h*.03,.7);this.child(g,1,look,w/2,h*.965-hop,px,mouth,false,0,Math.sin(t*3)*.05*(t?1:0),t?1.9+Math.sin(t*9)*.35:.12,.12,this.big);}
  private bit(g:G,b:Bit){
    const q=b.age/b.life,r=b.r+b.grow*b.age;if(q<0||q>1)return;g.globalAlpha=Math.max(0,Math.min(1,(1-q)*2.2));g.fillStyle=b.color;
    if(b.kind==='dot'){g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.fill();return;}
    if(b.kind==='ring'){g.strokeStyle=b.color;g.lineWidth=Math.max(1,r*.14*(1-q));g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.stroke();return;}
    g.save();g.translate(b.x,b.y);g.rotate(b.rot);if(b.kind==='star'){g.beginPath();for(let i=0;i<10;i++){const e=i*Math.PI/5,k=i%2?r*.48:r;g.lineTo(Math.sin(e)*k,-Math.cos(e)*k);}g.closePath();g.fill();}else{const k=Math.abs(Math.cos(b.age*7+b.rot));g.fillRect(-r,-r*.5*k,r*2,r*k+1);}g.restore();
  }
  step(dt:number){for(const b of this.bits){b.age+=dt;if(b.age<0)continue;b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;}this.bits=this.bits.filter(b=>b.age<b.life);}
}
export const smooth=(k:number)=>k*k*(3-2*k);
