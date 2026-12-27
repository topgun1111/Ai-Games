/* Sahne: oda çekimi, ışıklar, kol, bilim insanı, cam çan, kıvılcım, duman, tepsiler ve parçacıklar. Ölçü birimi P: oda resminin
   pikseli (img/room.json). Canavarın kendisi monster.ts'tedir. */
import {Painter,type Puppet} from './monster';
import {Paints,type PartsMeta} from './tint';
import {boundsOf} from './layout';
import type {Part} from './rules';
type G=CanvasRenderingContext2D;
type XY=number[];
export interface Room{w:number;h:number;/** Bir dünya birimi kaç P */u:number;feet:XY[];lights:XY[];bulbs?:XY[];coils?:XY[];lever?:XY[];flasks:XY[];board?:XY[];bench?:XY[];host?:XY[];step1?:XY[];step2?:XY[]}
export type RoomName='wide'|'tall'|'party'|'party_tall';
/** props: [sayfadaki x,y,g,y, bir birim kaç piksel, ayağın resimdeki yeri x,y] */
export interface RoomMeta{rooms:Record<RoomName,Room>;props:Record<string,number[]>}
export interface View{s:number;ox:number;oy:number}
export interface Bit{kind:'star'|'paper'|'puff'|'bubble'|'spark'|'ring'|'note';x:number;y:number;vx:number;vy:number;g:number;r:number;grow:number;rot:number;vr:number;life:number;age:number;color:string}
/** Ekrandaki tepsi (css piksel) */
export interface Tray{part:Part;x:number;y:number;w:number;h:number;/** Bir birim kaç css piksel */u:number;/** Dokununca zıplama 0..1 */hop:number;shake:number;glow:number}
export interface Loose{part:Part;/** css piksel */x:number;y:number;u:number;rot:number;a:number;tuft:string}
export interface Actor{p:Puppet;/** P */x:number;y:number;k:number}
export interface Scene{
  t:number;actors:Actor[];host:{pose:string;x:number;y:number;k:number;hop:number;flip?:boolean}|null;
  /** Kol 0 yukarıda, 1 aşağıda */lever:number|null;leverGlow:number;
  /** Cam çan: 0 yok, 1 yerinde */dome:number;domeK:number;/** 0..1 makine çalışıyor */power:number;
  trays:Tray[];loose:Loose[];look:{x:number;y:number}|null;tuft:string;
  /** Klavye seçimi, css piksel */ring:{x:number;y:number;r:number}|null;/** Parlayan yanlış parçalar, css piksel */marks:{x:number;y:number;r:number}[];calm:boolean;blink:boolean;
}
const L=1.92,TILT=.982,TAU=Math.PI*2;
const canvas=(w:number,h:number,f:(g:G)=>void)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d')!);return c;};
const radial=(n:number,stops:[number,string][],ox=0,oy=0)=>canvas(n,n,g=>{const r=n/2,q=g.createRadialGradient(r+ox*r,r+oy*r,0,r,r,r);for(const [k,c] of stops)q.addColorStop(k,c);g.fillStyle=q;g.fillRect(0,0,n,n);});
export class Stage{
  private g:G;private back=document.createElement('canvas');private bg:G;private key='';private img=new Map<string,HTMLImageElement>();private frames=new Map<string,HTMLCanvasElement>();
  dpr=1;low=false;room:RoomName='wide';bits:Bit[]=[];paints!:Paints;art!:Painter;version=0;
  private warm=radial(64,[[0,'rgba(255,240,190,1)'],[.25,'rgba(255,214,120,.75)'],[1,'rgba(255,180,70,0)']]);private cool=radial(64,[[0,'rgba(235,255,250,1)'],[.25,'rgba(130,240,215,.7)'],[1,'rgba(60,200,190,0)']]);private white=radial(96,[[0,'rgba(255,255,255,.95)'],[.45,'rgba(255,252,246,.62)'],[1,'rgba(240,236,250,0)']],-.12,-.18);private gold=radial(96,[[0,'rgba(255,232,120,.95)'],[.5,'rgba(255,206,60,.55)'],[1,'rgba(255,200,50,0)']]);private rose=radial(96,[[.35,'rgba(255,70,90,0)'],[.7,'rgba(255,60,85,.75)'],[1,'rgba(255,60,85,0)']]);
  constructor(readonly c:HTMLCanvasElement,private files:Record<string,string>,readonly meta:RoomMeta,private parts:PartsMeta){this.g=c.getContext('2d',{alpha:false})!;this.bg=this.back.getContext('2d',{alpha:false})!;}
  get r(){return this.meta.rooms[this.room];}
  size(w:number,h:number,dpr:number){this.dpr=dpr;this.c.width=Math.round(w*dpr);this.c.height=Math.round(h*dpr);this.key='';}
  private file(n:string,low=this.low){return low&&this.files[n+'-low']?n+'-low':n;}
  private pic(n:string){return this.img.get(this.file(n))??this.img.get(this.file(n,!this.low));}
  private async fetch(names:string[],step:(k:number)=>void=()=>{}){
    let done=0;await Promise.all(names.map(async n=>{if(!this.img.has(n)){const i=new Image();i.src=this.files[n];try{await i.decode();}catch{await new Promise<void>((ok,no)=>{if(i.complete&&i.naturalWidth)ok();else{i.onload=()=>ok();i.onerror=()=>no(Error('image '+n));}});}this.img.set(n,i);}step(++done/names.length);}));
  }
  /** Bu kalitenin resimlerini indirir; oda, ekranın yönüne göre seçilir. */
  async load(low:boolean,room:RoomName,step:(k:number)=>void=()=>{}){
    const names=['parts0','parts5','props',room].map(n=>this.file(n,low));await this.fetch(names,step);this.low=low;this.room=room;
    if(!this.paints||this.paints.k!==(low?.5:1)){this.paints=new Paints(this.img.get(names[0])!,this.img.get(names[1])!,this.parts,low?.5:1);this.art=new Painter(this.paints);}
    this.frames.clear();this.key='';for(const n of [...this.img.keys()])if(!names.includes(n))this.img.delete(n);
  }
  /** Odayı önceden indirir ya da ona geçer. */
  async fetchRoom(n:RoomName){await this.fetch([this.file(n)]);}
  has(n:RoomName){return this.img.has(this.file(n));}
  enter(n:RoomName){if(this.room===n)return;this.room=n;this.key='';}
  outline=(s:string)=>{const p=this.parts.parts['body_'+s];return{top:p[7]!,half:p[8]!};};
  private prop(g:G,name:string,x:number,y:number,u:number){const m=this.meta.props[name],i=this.pic('props');if(!m||!i)return;const q=this.low?.5:1,k=u/m[4];g.drawImage(i,m[0]*q,m[1]*q,m[2]*q,m[3]*q,x-m[5]*k,y-m[6]*k,m[2]*k,m[3]*k);}
  /** Tepsi çerçevesi istenen boya köşeleri bozulmadan uzar. */
  private frame(w:number,h:number){
    const id=w+'x'+h;let c=this.frames.get(id);if(c)return c;const m=this.meta.props[w/h>1.25?'tray_w':'tray_sq'],i=this.pic('props')!,q=this.low?.5:1,B=.36*m[4],b=Math.min(w,h)*.115,X=[0,B,m[2]-B,m[2]],Y=[0,B,m[3]-B,m[3]],P=[0,b,w-b,w],Q=[0,b,h-b,h];
    c=canvas(w,h,g=>{g.imageSmoothingQuality='high';for(let y=0;y<3;y++)for(let x=0;x<3;x++)g.drawImage(i,(m[0]+X[x])*q,(m[1]+Y[y])*q,(X[x+1]-X[x])*q,(Y[y+1]-Y[y])*q,P[x],Q[y],P[x+1]-P[x]+(x<2?.6:0),Q[y+1]-Q[y]+(y<2?.6:0));});
    if(this.frames.size>24)this.frames.clear();this.frames.set(id,c);return c;
  }
  private paintRoom(v:View){
    const D=this.dpr,c=this.c,b=this.back;if(b.width!==c.width||b.height!==c.height){b.width=c.width;b.height=c.height;}const g=this.bg,i=this.pic(this.room);g.setTransform(1,0,0,1,0,0);g.fillStyle='#5e4585';g.fillRect(0,0,b.width,b.height);if(!i)return;
    g.imageSmoothingQuality='high';g.setTransform(v.s*D,0,0,v.s*D,v.ox*D,v.oy*D);g.drawImage(i,0,0,this.r.w,this.r.h);
  }
  private glow(g:G,i:HTMLCanvasElement,x:number,y:number,r:number,a:number){if(a<=.01)return;g.globalAlpha=Math.min(1,a);g.drawImage(i,x-r,y-r,r*2,r*2);}
  private bolt(g:G,x0:number,y0:number,x1:number,y1:number,seed:number,u:number){
    const n=9,h=(i:number)=>{const s=Math.sin((seed*31+i*7.3)*12.9898)*43758.5453;return s-Math.floor(s)-.5;},dx=x1-x0,dy=y1-y0,d=Math.hypot(dx,dy)||1;g.beginPath();g.moveTo(x0,y0);for(let i=1;i<n;i++){const k=i/n,q=h(i)*d*.22*Math.sin(k*Math.PI);g.lineTo(x0+dx*k-dy/d*q,y0+dy*k+dx/d*q);}g.lineTo(x1,y1);
    g.lineJoin='round';g.lineCap='round';for(const [w,c] of [[.26,'rgba(120,200,255,.25)'],[.11,'rgba(170,225,255,.7)'],[.04,'#ffffff']] as const){g.lineWidth=w*u;g.strokeStyle=c;g.stroke();}
  }
  draw(v:View,s:Scene){
    const g=this.g,D=this.dpr,c=this.c,r=this.r,u=r.u,t=s.t,key=[v.s,v.ox,v.oy,this.version,this.room,c.width,c.height,this.low,this.img.has(this.file(this.room))].join();
    if(this.key!==key){this.paintRoom(v);this.key=key;}g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.drawImage(this.back,0,0);
    const P=()=>g.setTransform(v.s*D,0,0,v.s*D,v.ox*D,v.oy*D),S=()=>g.setTransform(D,0,0,D,0,0);P();g.imageSmoothingQuality=this.low?'low':'high';
    // Ampuller sırayla yanar; makine çalışırken hızlanır.
    if(s.blink){g.globalCompositeOperation='lighter';const sp=s.calm?0:1.6+s.power*9;r.lights.forEach(([x,y],i)=>this.glow(g,i%2&&!this.room.startsWith('party')?this.cool:this.warm,x,y,u*.34,.25+.35*Math.max(0,Math.sin(t*sp*2-i*1.4))+s.power*.25));r.bulbs?.forEach(([x,y],i)=>this.glow(g,this.warm,x,y,u*.5,.16+.42*Math.pow(Math.max(0,Math.sin(t*sp-i*.9)),2)+s.power*.3));
      if(s.power)r.coils?.forEach(([x,y])=>this.glow(g,this.cool,x,y,u*(.9+.2*Math.sin(t*31)),s.power*.75));g.globalAlpha=1;g.globalCompositeOperation='source-over';}
    // Arkadaki çanın içi (parıltı), canavarlar, kıvılcım, çan
    const [fx,fy]=r.feet[0];if(s.power&&s.lever!==null){g.globalCompositeOperation='lighter';this.glow(g,this.cool,fx,fy-u*2.2,u*3.4,s.power*(.4+.12*Math.sin(t*17)));g.globalAlpha=1;g.globalCompositeOperation='source-over';}
    const hostFirst=s.host&&this.room.startsWith('party');const host=()=>{if(!s.host)return;const h=s.host;g.save();g.globalAlpha=.3;g.drawImage(this.dark(),h.x-u*.85*h.k,h.y-u*.16*h.k,u*1.7*h.k,u*.34*h.k);g.globalAlpha=1;g.translate(h.x,h.y-h.hop*u*.5);if(h.flip)g.scale(-1,1);this.prop(g,'host_'+h.pose,0,0,u*h.k);g.restore();};
    const actors=[...s.actors].sort((a,b)=>a.y-b.y);let shown=!hostFirst;
    for(const a of actors){if(!shown&&s.host&&a.y>s.host.y){host();shown=true;}const U=u*a.k,small=U*v.s*D<128*this.paints.k;a.p.look=s.look?{x:(s.look.x-a.x)/U,z:(a.y-s.look.y)/U}:null;a.p.draw(g,this.art,a.x,a.y,U,t,{small,spots:true,slices:this.low||actors.length>3?.5:1});}
    if(!shown)host();
    if(s.dome>0){const y=fy+u*.06-(1-s.dome)*(fy+u*8.4*s.domeK),k=s.domeK;g.globalAlpha=1;this.prop(g,'dome',fx,y,u*k);}
    if(s.power>.05&&!s.calm&&r.coils){const f=Math.floor(t*11);g.globalAlpha=Math.min(1,s.power);r.coils.forEach(([x,y],i)=>this.bolt(g,x,y-u*.1,fx+(i?1:-1)*u*(.5+.4*Math.sin(f*3.1+i)),fy-u*(4.4+.5*Math.sin(f*1.7+i))*s.domeK,f*2+i,u));g.globalAlpha=1;}
    if(s.lever!==null&&r.lever)this.lever(g,r.lever[0][0],r.lever[0][1],u,s.lever,s.leverGlow);
    if(s.host&&!hostFirst)host();
    // Tepsiler ve parçalar (css piksel)
    S();
    for(const q of s.trays){
      const pop=q.hop*q.hop,w=Math.round(q.w*D),h=Math.round(q.h*D);g.save();g.translate(q.x+q.w/2+Math.sin(q.shake*34)*q.shake*7,q.y+q.h/2);g.scale(1+pop*.05,1+pop*.05);
      g.globalAlpha=.32;g.drawImage(this.dark(),-q.w*.56,-q.h*.44,q.w*1.12,q.h*1.12);g.globalAlpha=1;
      if(q.glow>.01){const a=q.glow*(.72+.28*Math.sin(t*5));g.globalAlpha=a;g.drawImage(this.gold,-q.w*.86,-q.h*.86,q.w*1.72,q.h*1.72);g.globalAlpha=1;}
      g.drawImage(this.frame(w,h),-q.w/2,-q.h/2,q.w,q.h);if(q.glow>.01){g.globalAlpha=q.glow*(.45+.25*Math.sin(t*5));g.drawImage(this.gold,-q.w*.42,-q.h*.42,q.w*.84,q.h*.84);g.globalAlpha=1;}
      const k=q.u*(1+Math.sin(Math.min(1,pop)*Math.PI)*.16);g.scale(k,k);const[bw,bh]=boundsOf(q.part);g.save();if(q.part.kind==='tooth'){g.globalAlpha=.8;g.drawImage(this.dark(),-.95,-.95,1.9,1.9);}else{g.globalAlpha=.34;g.drawImage(this.dark(),-bw*.55,bh*.2,bw*1.1,bh*.62);}g.restore();this.lone(g,q.part,t,q.u*D,q.x,s);g.restore();
    }
    for(const m of s.marks)this.glow(g,this.rose,m.x,m.y,m.r*(1.55+.12*Math.sin(t*6)),.85);g.globalAlpha=1;
    for(const l of s.loose){g.save();g.globalAlpha=l.a;g.translate(l.x,l.y);g.rotate(l.rot);g.scale(l.u,l.u);this.lone(g,l.part,t,l.u*D,0,{...s,tuft:l.tuft});g.restore();}
    if(s.ring){const q=s.ring,k=1+.05*Math.sin(t*6);g.lineWidth=7;g.strokeStyle='rgba(27,18,60,.75)';g.beginPath();g.arc(q.x,q.y,q.r*k,0,TAU);g.stroke();g.lineWidth=3.5;g.strokeStyle='#ffe05a';g.stroke();}
    P();for(const b of this.bits)this.bit(g,b);g.globalAlpha=1;
  }
  private lone(g:G,p:Part,t:number,ppu:number,seed:number,s:Pick<Scene,'look'|'tuft'>){this.art.lone(g,p,t,ppu<128*this.paints.k,{x:Math.sin(t*.7+seed)*.6,y:Math.sin(t*.9+seed*2)*.35},seed,s.tuft);}
  private dk?:HTMLCanvasElement;private dark(){return this.dk??=radial(64,[[0,'rgba(38,14,40,.95)'],[.5,'rgba(38,14,40,.5)'],[1,'rgba(38,14,40,0)']]);}
  /** Kol bize doğru iner: çubuk kısalır, topuz büyür. */
  private lever(g:G,x:number,y:number,u:number,a:number,glow:number){
    const q=-.16+a*2.05,h=Math.cos(q)*L*TILT*u,k=1+.17*Math.sin(Math.max(0,q)),m=this.meta.props.lever,rod=this.meta.props.rod,i=this.pic('props')!,z=this.low?.5:1,ky=y-h;
    if(glow>.01)this.glow(g,this.gold,x,ky,u*(.95+.1*glow),glow);g.globalAlpha=1;
    const w=.18*u*(1+(k-1)*.5),top=Math.min(y,ky),len=Math.abs(h);g.drawImage(i,(rod[0]+rod[2]*.14)*z,(rod[1]+4)*z,rod[2]*.72*z,(rod[3]-8)*z,x-w/2,top,w,len);
    const R=.4*m[4],cy=m[6]-L*TILT*m[4],f=u/m[4]*k;g.drawImage(i,(m[0]+m[5]-R)*z,(m[1]+Math.max(0,cy-R))*z,R*2*z,(R*1.98)*z,x-R*f,ky-R*f,R*2*f,R*1.98*f);
  }
  /** Kolun topuzu (P) */
  knob(a:number){const [x,y]=this.r.lever![0];return{x,y:y-Math.cos(-.16+a*2.05)*L*TILT*this.r.u};}
  private bit(g:G,b:Bit){
    const q=b.age/b.life,r=b.r+b.grow*b.age;if(q<0)return;
    if(b.kind==='puff'){g.globalAlpha=Math.max(0,Math.min(1,q*9)*(1-q)*(b.color==='dark'?.7:.95));g.drawImage(b.color==='dark'?this.dark():this.white,b.x-r,b.y-r,r*2,r*2);return;}
    g.globalAlpha=Math.max(0,Math.min(1,(1-q)*2.4));
    if(b.kind==='bubble'){g.lineWidth=r*.16;g.strokeStyle='rgba(255,255,255,.9)';g.fillStyle=b.color;g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.save();g.globalAlpha*=.55;g.fill();g.restore();g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(b.x-r*.35,b.y-r*.38,r*.2,0,TAU);g.fill();return;}
    if(b.kind==='spark'){g.strokeStyle=b.color;g.lineWidth=r*.5;g.lineCap='round';g.beginPath();g.moveTo(b.x,b.y);g.lineTo(b.x-b.vx*.05,b.y-b.vy*.05);g.stroke();return;}
    if(b.kind==='ring'){g.strokeStyle=b.color;g.lineWidth=Math.max(.5,r*.16*(1-q));g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.stroke();return;}
    g.save();g.translate(b.x,b.y);g.rotate(b.rot);g.fillStyle=b.color;
    if(b.kind==='star'){g.beginPath();for(let i=0;i<10;i++){const e=i*Math.PI/5,k=i%2?r*.48:r;g.lineTo(Math.sin(e)*k,-Math.cos(e)*k);}g.closePath();g.fill();}
    else if(b.kind==='note'){g.rotate(-b.rot+Math.sin(b.age*4)*.2);g.beginPath();g.ellipse(-r*.3,r*.5,r*.42,r*.32,-.35,0,TAU);g.fill();g.fillRect(r*.04,-r*.9,r*.15,r*1.4);g.beginPath();g.moveTo(r*.04,-r*.9);g.quadraticCurveTo(r*.85,-r*.65,r*.55,0);g.quadraticCurveTo(r*.6,-r*.4,r*.04,-r*.45);g.fill();}
    else{const k=Math.abs(Math.cos(b.age*7+b.rot));g.fillRect(-r,-r*.5*k,r*2,r*k+1);}
    g.restore();
  }
  step(dt:number){for(const b of this.bits){b.age+=dt;if(b.age<0)continue;b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;if(b.kind==='puff'){b.vx*=Math.pow(.12,dt);b.vy*=Math.pow(.3,dt);}}this.bits=this.bits.filter(b=>b.age<b.life);}
}
