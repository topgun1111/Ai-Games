/* Sahne: atölye resmi, oyuncak, minderler, uçan parçalar. Oyuncağın birimi başın yarıçapıdır; x sağa, y aşağı. */
import {SLOTS,angleOf,growOf,turnOf,type Figure,type Kind,type Slot} from './rules';
type G=CanvasRenderingContext2D;
export type Kid='max'|'lily'|'sam'|'zoe';
export const KIDS:Record<Kid,{iris:string;voice:'main'|'second';pitch:number}>={max:{iris:'brown',voice:'main',pitch:1.2},lily:{iris:'blue',voice:'second',pitch:1.14},sam:{iris:'dark',voice:'main',pitch:1.1},zoe:{iris:'green',voice:'second',pitch:1.04}};
export interface Room{w:number;h:number;feet:[number,number];u:number}
export interface Art{sheets:Record<string,Record<string,number[]>>;rooms:Record<'wide'|'tall',Room>}
export interface Pose{/** Kolların açısı */arm:number;/** Yukarı zıplama */lift:number;/** Basıklık: artı yayvan, eksi uzun */squash:number;/** Yana eğilme, radyan */lean:number;mouth:'smile'|'laugh'|'talk'|'oh'|'grump';/** Göz kapalı */blink:boolean;cross:number;look:[number,number]}
export interface Toy{kid:Kid;figure:Figure;on:Map<string,Kind>;pose:Pose;/** Takılırken büyüyüp oturma: yer -> 0..1 */pop:Map<string,number>;shakeSlot:string;shake:number}
export interface Tile{kind:Kind;x:number;y:number;s:number;hop:number;glow:number;dim:number;/** Okuma kipinde kelime kartı */word?:string;label?:string}
export interface Loose{kind:Kind;x:number;y:number;/** Bir birim kaç css piksel */u:number;rot:number;flip:boolean;a:number;word?:string}
export interface Bit{kind:'star'|'dot'|'puff'|'ring'|'paper';x:number;y:number;vx:number;vy:number;g:number;r:number;grow:number;rot:number;vr:number;age:number;life:number;color:string}
export interface Scene{t:number;toy:Toy|null;tiles:Tile[];loose:Loose[];/** Boş yerlerin halkası 0..1 */rings:number;hint:string;ring:{x:number;y:number;r:number}|null;zone:{x:number;y:number;r:number}|null}
const TAU=Math.PI*2,R=Math.PI/180;
/** Tek başına duran parçanın çerçevesi (x0,y0,x1,y1) */
export const BOX:Record<Kind,[number,number,number,number]>={head:[-1.5,-1.45,1.5,1.05],hair:[-1.6,-1.3,1.6,.5],eye:[-.33,-.35,.33,.35],ear:[-.1,-.42,.52,.42],nose:[-.27,-.3,.27,.24],mouth:[-.48,-.14,.48,.28],arm:[-.42,-.28,.42,1.6],hand:[-.42,-.08,.32,.78],leg:[-.36,-.28,.6,1.62],foot:[-.24,-.14,.72,.62]};
/** Oyuncağın ölçüleri: başın merkezi ve boyu, tepesi, tabanı, yarı genişliği */
export const BODY=.9,FIG={face:{head:[0,0,1] as const,top:-1.75,bottom:2.12,half:1.75},body:{head:[0,-2.42,BODY] as const,top:-4.0,bottom:1.86,half:1.9},all:{head:[0,-2.42,BODY] as const,top:-4.0,bottom:1.86,half:1.9}};
const FACE:Partial<Record<Kind,[number,number]>>={eye:[.37,-.08],ear:[.94,.04],nose:[0,.24],mouth:[0,.55],hair:[0,0]};
export interface Spot{x:number;y:number;/** Dokunma noktası */tx:number;ty:number;a:number;k:number;side:number}
/** Yerin oyuncaktaki konumu. part: oraya takılan (yönü ona göre). */
export function spotOf(f:Figure,s:Slot,part:Kind,arm=38):Spot{
  const d=s.side||1,[hx,hy,hk]=FIG[f].head,a=angleOf(s.kind,part,arm);
  const p=FACE[s.kind];if(p){const x=hx+p[0]*d*hk,y=hy+p[1]*hk;return s.kind==='hair'?{x,y:part==='hair'?y:hy-.9*hk,tx:x,ty:hy-.88*hk,a,k:hk,side:d}:{x,y,tx:x+(s.kind==='ear'?.14*d*hk:0),ty:y,a,k:hk,side:d};}
  if(s.kind==='head')return{x:0,y:-1.42,tx:0,ty:part==='head'?-2.3:-1.75,a,k:BODY,side:1};
  const q=arm*R,sx=.56,sy=-1.12;if(s.kind==='arm')return{x:sx*d,y:sy,tx:(sx+Math.sin(q)*.42)*d,ty:sy+Math.cos(q)*.42,a,k:1,side:d};
  if(s.kind==='hand'){const x=(sx+Math.sin(q)*.98)*d,y=sy+Math.cos(q)*.98;return{x,y,tx:x+Math.sin(q)*.28*d,ty:y+Math.cos(q)*.28,a,k:1,side:d};}
  if(s.kind==='leg')return{x:.31*d,y:.34,tx:.31*d,ty:.85,a,k:1,side:d};
  return{x:.31*d,y:1.3,tx:.46*d,ty:1.52,a,k:1,side:d};
}
const ORDER:readonly Kind[]=['leg','foot','ear','head','hair','eye','nose','mouth','arm','hand'];
export class Stage{
  private g:G;private img=new Map<string,HTMLImageElement>();private back=document.createElement('canvas');private key='';dpr=1;low=false;room:'wide'|'tall'='wide';bits:Bit[]=[];/** Parçaları dökülmeyen oyuncakta (games/free-time) sehpa çizilmez */pole=true;
  view={s:1,ox:0,oy:0};/** Oyuncağın ayağı (css piksel) ve birimi */foot={x:0,y:0,u:100};
  private soft=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d')!,q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,'rgba(60,24,30,.9)');q.addColorStop(.5,'rgba(60,24,30,.42)');q.addColorStop(1,'rgba(60,24,30,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return c;})();
  private gold=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d')!,q=g.createRadialGradient(32,32,8,32,32,32);q.addColorStop(0,'rgba(255,236,120,1)');q.addColorStop(.55,'rgba(255,214,60,.7)');q.addColorStop(1,'rgba(255,205,40,0)');g.fillStyle=q;g.fillRect(0,0,64,64);return c;})();
  constructor(readonly c:HTMLCanvasElement,private files:Record<string,string>,readonly art:Art){this.g=c.getContext('2d',{alpha:false})!;}
  async load(names:readonly string[],step:(k:number)=>void=()=>{}){
    let n=0;await Promise.all(names.map(async name=>{if(!this.img.has(name)){const i=new Image();i.src=this.files[name];try{await i.decode();}catch{if(!(i.complete&&i.naturalWidth))await new Promise<void>((ok,no)=>{i.onload=()=>ok();i.onerror=()=>no(Error('image '+name));if(i.complete&&i.naturalWidth)ok();});}this.img.set(name,i);}step(++n/names.length);}));
  }
  has(n:string){return this.img.has(n);}
  size(w:number,h:number,dpr:number){this.dpr=dpr;this.c.width=Math.round(w*dpr);this.c.height=Math.round(h*dpr);this.key='';}
  /** Bir çizim: takılma noktası (0,0), birim 1 */
  private spr(g:G,sheet:string,n:string){const m=this.art.sheets[sheet]?.[n],i=this.img.get(sheet);if(!m||!i)return;const k=1/m[4];g.drawImage(i,m[0],m[1],m[2],m[3],-m[5]*k,-m[6]*k,m[2]*k,m[3]*k);}
  private dark(g:G,x:number,y:number,rx:number,ry:number,a:number){const o=g.globalAlpha;g.globalAlpha=o*a;g.drawImage(this.soft,x-rx,y-ry,rx*2,ry*2);g.globalAlpha=o;}
  private eye(g:G,kid:Kid,p:Pose,inner:number){
    if(p.blink){this.spr(g,kid,'closed');return;}this.spr(g,'all','white');const x=Math.max(-.1,Math.min(.1,p.look[0]*.1+p.cross*inner*.12)),y=Math.max(-.1,Math.min(.1,p.look[1]*.1));g.save();g.translate(x,y);this.spr(g,'all','iris_'+KIDS[kid].iris);g.restore();
  }
  /** Parçanın kendisi. whole: baş bütün yüzüyle çizilir. inner: gözün burun tarafı */
  private part(g:G,kid:Kid,k:Kind,p:Pose,inner=0){
    if(k==='eye')return this.eye(g,kid,p,inner);if(k==='mouth')return this.spr(g,'all','mouth_'+p.mouth);
    if(k!=='head')return this.spr(g,kid,k);
    for(const d of [-1,1]){g.save();g.translate(.94*d,.04);g.scale(d,1);this.spr(g,kid,'ear');g.restore();}
    this.blank(g,kid);this.spr(g,kid,'hair');for(const d of [-1,1]){g.save();g.translate(.37*d,-.08);this.eye(g,kid,p,-d);g.restore();}
    g.save();g.translate(0,.24);this.dark(g,.03,.1,.24,.17,.4);this.spr(g,kid,'nose');g.restore();g.save();g.translate(0,.55);this.spr(g,'all','mouth_'+p.mouth);g.restore();
  }
  private blank(g:G,kid:Kid){this.spr(g,kid,'head');const o=g.globalAlpha;g.fillStyle=kid==='zoe'?'#ff6a5a':'#ff5f66';for(const d of [-1,1])for(const [r,a] of [[.2,.1],[.15,.1],[.1,.1]]){g.globalAlpha=o*a;g.beginPath();g.ellipse(.62*d,.34,r,r*.72,0,0,TAU);g.fill();}g.globalAlpha=o;}
  /** Minderde ya da havada tek parça: çerçevesinin ortası (0,0) */
  lone(g:G,kid:Kid,k:Kind,p:Pose){const b=BOX[k];g.translate(-(b[0]+b[2])/2,-(b[1]+b[3])/2);
    // Kol ve bacak tek başına zor tanınır: ucunda elin, ayağın soluk izi durur.
    if(k==='arm'||k==='leg'){const a=g.globalAlpha;g.save();g.globalAlpha=a*.3;g.translate(0,.96);g.scale(.8,.8);this.spr(g,kid,k==='arm'?'hand':'foot');g.restore();}
    this.part(g,kid,k,p);}
  /** Oyuncak noktasını ekrana çevirir (css piksel) */
  toScreen(t:Toy,x:number,y:number){const f=FIG[t.figure],q=t.pose,u=this.foot.u,yy=(y-f.bottom)*(1-q.squash)*u-q.lift*u,xx=x*(1+q.squash)*u,c=Math.cos(q.lean),s=Math.sin(q.lean);return{x:this.foot.x+xx*c-yy*s,y:this.foot.y+xx*s+yy*c};}
  slotAt(t:Toy,s:Slot,part:Kind){const p=spotOf(t.figure,s,part,t.pose.arm);return{...this.toScreen(t,p.tx,p.ty),k:p.k};}
  private piece(g:G,t:Toy,s:Slot,k:Kind){
    const p=spotOf(t.figure,s,k,t.pose.arm),own=s.kind===k,z=t.pop.get(s.id)??1,pop=1+Math.sin(Math.min(1,z)*Math.PI)*.28*(1-z*.4),wob=t.shakeSlot===s.id?Math.sin(t.shake*30)*.16*Math.min(1,t.shake):0;
    g.save();g.translate(p.x,p.y);const m=k==='eye'||k==='nose'||k==='mouth'||k==='head'||k==='hair'?1:p.side;g.scale(m*p.k*growOf(s.kind,k)*pop,p.k*growOf(s.kind,k)*pop);
    g.rotate(turnOf(k,p.a)*R*(k==='hair'||k==='head'?p.side:1)+wob);
    if(k==='nose'||k==='eye'||k==='mouth')this.dark(g,.03,.08,k==='mouth'?.52:.36,k==='mouth'?.3:.36,.3);else if(!own&&k!=='hair')this.dark(g,.04,.14,.3,.3,.35);
    if(k==='head')g.translate(0,own?-1.0/BODY*1+0:-1.02);if(k==='hair'&&!own)g.translate(0,s.kind==='mouth'?.62:.78);
    this.part(g,t.kid,k,t.pose,-s.side);g.restore();
  }
  private toy(g:G,t:Toy,s:Scene){
    const f=FIG[t.figure],q=t.pose,u=this.foot.u,slots=SLOTS[t.figure],D=this.dpr;
    g.setTransform(D,0,0,D,0,0);const w=(t.figure==='face'?1.7:1.35)*u*(1-Math.min(.4,q.lift*.5));this.dark(g,this.foot.x,this.foot.y-u*(t.figure==='face'?.09:.03),w,w*.13,.75);
    g.translate(this.foot.x,this.foot.y-q.lift*u);g.rotate(q.lean);g.scale(u*(1+q.squash),u*(1-q.squash));g.translate(0,-f.bottom);
    const on=(sl:Slot)=>t.on.get(sl.id),own=(k:Kind)=>slots.filter(x=>x.kind===k&&on(x)===k);
    const face=t.figure!=='body',[hx,hy,hk]=f.head;
    // Oyuncağın sehpası: bacaklar yokken gövde havada durmasın
    if(this.pole&&t.figure!=='face'){const q=g.createLinearGradient(-.09,0,.09,0);q.addColorStop(0,'#b9822c');q.addColorStop(.35,'#ffe7a3');q.addColorStop(1,'#a8701f');g.fillStyle=q;g.fillRect(-.09,.2,.18,f.bottom-.24);g.fillStyle='#c78f35';g.beginPath();g.ellipse(0,f.bottom-.05,.34,.07,0,0,TAU);g.fill();g.fillStyle='#f3cf7a';g.beginPath();g.ellipse(0,f.bottom-.08,.34,.07,0,0,TAU);g.fill();}
    if(t.figure==='face'){g.save();g.translate(0,1.02);g.scale(.92,.92);this.spr(g,t.kid,'bust');g.restore();}
    for(const k of ORDER){
      if(k==='head'&&face){g.save();g.translate(hx,hy);g.scale(hk,hk);this.blank(g,t.kid);g.restore();if(t.figure==='all')this.spr(g,t.kid,'torso');}
      if(k==='head'&&!face){for(const x of own('head'))this.piece(g,t,x,'head');this.spr(g,t.kid,'torso');continue;}
      for(const x of own(k))this.piece(g,t,x,k);
    }
    // Boş yuvalar: çıtçıt; parça eldeyken parlayan halka
    for(const x of slots){const k=on(x);if(k)continue;const p=spotOf(t.figure,x,x.kind,q.arm),hold=x.kind==='hand'||x.kind==='foot';
      g.save();g.translate(x.kind==='hair'?p.tx:p.x,x.kind==='hair'?p.ty:p.y);if(!hold||slots.some(y=>y.side===x.side&&y.kind===(x.kind==='hand'?'arm':'leg')&&on(y))){g.scale(p.k,p.k);this.spr(g,'all','stud');}g.restore();
      const a=s.hint===x.id||s.hint===x.kind?1:s.rings;if(a>.02){const r=(x.kind==='head'?.5:x.kind==='hair'?.34:.27)*p.k*(1+.08*Math.sin(s.t*5+p.x*3));g.lineWidth=.09;g.strokeStyle=`rgba(40,30,70,${.45*a})`;g.beginPath();g.arc(p.tx,p.ty,r,0,TAU);g.stroke();g.lineWidth=.05;g.strokeStyle=`rgba(255,${s.hint===x.id||s.hint===x.kind?'214,40':'255,255'},${a})`;g.stroke();}}
    for(const x of slots){const k=on(x);if(k&&k!==x.kind)this.piece(g,t,x,k);}
  }
  draw(s:Scene){
    const g=this.g,D=this.dpr,c=this.c,key=[this.view.s,this.view.ox,this.view.oy,this.room,c.width,c.height,this.img.has(this.room)].join();
    if(key!==this.key){this.key=key;this.back.width=c.width;this.back.height=c.height;const b=this.back.getContext('2d',{alpha:false})!;b.fillStyle='#8fd6cb';b.fillRect(0,0,c.width,c.height);const i=this.img.get(this.room);if(i){b.imageSmoothingQuality='high';b.setTransform(this.view.s*D,0,0,this.view.s*D,this.view.ox*D,this.view.oy*D);b.drawImage(i,0,0);}}
    g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(this.back,0,0);g.imageSmoothingQuality=this.low?'low':'high';const S=()=>g.setTransform(D,0,0,D,0,0);const kid=s.toy?.kid??'max',calm:Pose={arm:38,lift:0,squash:0,lean:0,mouth:'smile',blink:false,cross:0,look:[0,0]};
    if(s.toy)this.toy(g,s.toy,s);S();
    for(const q of s.tiles){
      const z=q.s*(1+Math.sin(Math.min(1,q.hop)*Math.PI)*.12);g.save();g.globalAlpha=1;g.translate(q.x+q.s/2,q.y+q.s/2);this.dark(g,0,q.s*.09,q.s*.62,q.s*.6,.5);
      if(q.glow>.02){g.globalAlpha=q.glow*(.75+.25*Math.sin(s.t*6));g.drawImage(this.gold,-q.s*.86,-q.s*.86,q.s*1.72,q.s*1.72);g.globalAlpha=1;}
      g.save();g.scale(z/2.06,z/2.06);this.spr(g,'all','tile');g.restore();
      g.globalAlpha=1-q.dim*.78;
      if(q.word)this.word(g,q.word,q.s*.78,q.s*.3);
      else{const b=BOX[q.kind],lab=q.label?.12:0,k=Math.min(q.s*.7/(b[2]-b[0]),q.s*(.7-lab*1.7)/(b[3]-b[1]),q.s*.95);g.save();g.translate(0,-q.s*lab*.75);g.scale(k,k);this.lone(g,kid,q.kind,calm);g.restore();if(q.label){g.translate(0,q.s*.29);this.word(g,q.label,q.s*.7,q.s*.17);}}
      g.restore();
    }
    for(const l of s.loose){g.save();g.globalAlpha=l.a;g.translate(l.x,l.y);g.rotate(l.rot);if(l.word){const w=l.u*1.0;this.card(g,l.word,w);}else{g.scale(l.u*(l.flip?-1:1),l.u);this.dark(g,.06,.2,.5,.5,.25);this.lone(g,kid,l.kind,s.toy?{...calm,look:s.toy.pose.look}:calm);}g.restore();}
    g.globalAlpha=1;for(const r of [s.ring,s.zone])if(r){const k=1+.06*Math.sin(s.t*6);g.lineWidth=9;g.strokeStyle='rgba(35,40,80,.7)';g.beginPath();g.arc(r.x,r.y,r.r*k,0,TAU);g.stroke();g.lineWidth=5;g.strokeStyle='#ffd62e';g.stroke();}
    for(const b of this.bits)this.bit(g,b);g.globalAlpha=1;
  }
  private word(g:G,w:string,wide:number,high:number){g.font=`400 ${high}px Titan,Verdana,sans-serif`;const m=g.measureText(w).width;if(m>wide)g.font=`400 ${high*wide/m}px Titan,Verdana,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#23415c';g.fillText(w,0,high*.04);}
  private card(g:G,w:string,s:number){g.fillStyle='rgba(40,24,40,.25)';g.beginPath();g.roundRect?.(-s*.62,-s*.26+s*.06,s*1.24,s*.56,s*.14);g.fill();g.fillStyle='#fff6e2';g.strokeStyle='#f2a93b';g.lineWidth=s*.05;g.beginPath();if(g.roundRect)g.roundRect(-s*.62,-s*.28,s*1.24,s*.56,s*.14);else g.rect(-s*.62,-s*.28,s*1.24,s*.56);g.fill();g.stroke();this.word(g,w,s*1.05,s*.34);}
  private bit(g:G,b:Bit){
    const q=b.age/b.life,r=b.r+b.grow*b.age;if(q<0||q>1)return;g.globalAlpha=Math.max(0,Math.min(1,(1-q)*2.2));g.fillStyle=b.color;
    if(b.kind==='puff'){g.globalAlpha=(1-q)*.75;g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.fill();return;}
    if(b.kind==='dot'){g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.fill();return;}
    if(b.kind==='ring'){g.strokeStyle=b.color;g.lineWidth=Math.max(1,r*.14*(1-q));g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.stroke();return;}
    g.save();g.translate(b.x,b.y);g.rotate(b.rot);if(b.kind==='star'){g.beginPath();for(let i=0;i<10;i++){const e=i*Math.PI/5,k=i%2?r*.48:r;g.lineTo(Math.sin(e)*k,-Math.cos(e)*k);}g.closePath();g.fill();}else{const k=Math.abs(Math.cos(b.age*7+b.rot));g.fillRect(-r,-r*.5*k,r*2,r*k+1);}g.restore();
  }
  step(dt:number){for(const b of this.bits){b.age+=dt;if(b.age<0)continue;b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;if(b.kind==='puff'){b.vx*=Math.pow(.1,dt);b.vy*=Math.pow(.1,dt);}}this.bits=this.bits.filter(b=>b.age<b.life);}
}
