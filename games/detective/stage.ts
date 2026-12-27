/* Sahne: Blender çekimi köy şenliği, eşyalar, misafirler, büyüteç, parçacıklar (Canvas 2D). Ekran ölçüsü css pikselidir. */
import {KID,Puppet,type Atlas,type Look,type Mouth} from './puppet';
import type {Guest} from './rules';
export type Mood='idle'|'dance'|'wave'|'no'|'shuffle'|'walk'|'cheer'|'talk'|'think'|'shy';
export interface Actor{
  who:Guest|typeof KID;/** misafirin vakadaki sırası, dedektif -1 */id:number;x:number;y:number;/** css pikseli / birim */s:number;a:number;seed:number;mood:Mood;/** Ruh hâlinin başladığı an */since:number;
  hop:number;glow:number;cream?:boolean;mouth?:Mouth;hold?:boolean;gone?:boolean;gaze?:number;
}
export interface Bit{kind:'star'|'paper'|'dust'|'crumb'|'note';x:number;y:number;vx:number;vy:number;g:number;r:number;rot:number;vr:number;life:number;age:number;color:string}
export interface Prop{name:string;x:number;y:number;s:number;a?:number;sy?:number;rot?:number;/** Arkada (gökyüzü, zemin): kişilerden önce çizilir */back?:boolean}
export interface Lens{x:number;y:number;r:number;/** İçinde görünen kişi; yoksa cam */look?:Actor;face?:Look;/** Kremanın görünürlüğü */cream?:number;handle:boolean;a:number}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
export class Stage{
  readonly c:HTMLCanvasElement;private g:CanvasRenderingContext2D;private back=document.createElement('canvas');private key='';private img=new Map<string,HTMLImageElement>();private puppets=new Map<string,Puppet>();private big?:{key:string;p:Puppet};
  dpr=1;low=false;bits:Bit[]=[];/** Resmin ekrandaki yeri */view={name:'wide' as 'wide'|'tall',s:1,ox:0,oy:0};/** 0 öğle, 1 akşam */dusk=0;
  constructor(c:HTMLCanvasElement,private files:Record<string,string>,readonly atlas:Atlas){this.c=c;this.g=c.getContext('2d',{alpha:false})!;}
  private pics=(n:string)=>this.img.get(n);
  size(w:number,h:number,dpr:number){this.dpr=dpr;this.c.width=Math.round(w*dpr);this.c.height=Math.round(h*dpr);this.key='';}
  async load(low:boolean,step:(k:number)=>void=()=>{}){
    const names=Object.keys(this.files).filter(n=>n!=='logo'&&!/^(wide|tall)/.test(n)).concat(low?['wide-low','tall-low']:['wide','tall']);let done=0;
    await Promise.all(names.map(async n=>{if(!this.img.has(n)){const i=new Image();i.src=this.files[n];try{await i.decode();}catch{await new Promise<void>((ok,no)=>{if(i.complete&&i.naturalWidth)ok();else{i.onload=()=>ok();i.onerror=()=>no(Error('image '+n));}});}this.img.set(n,i);}step(++done/names.length);}));
    this.low=low;this.key='';for(const n of [...this.img.keys()])if(!names.includes(n))this.img.delete(n);
  }
  /** Bu kişinin bu boydaki kuklası; bir kez birleştirilir. */
  puppet(who:Actor['who'],s:number):Puppet{
    const px=Math.max(8,Math.round(s*this.dpr/4)*4),k=(who===KID?KID:JSON.stringify(who))+px;let p=this.puppets.get(k);if(!p){p=new Puppet(who,px,this.atlas,this.pics);this.puppets.set(k,p);if(this.puppets.size>34)this.puppets.delete(this.puppets.keys().next().value!);}return p;
  }
  clear(){this.puppets.clear();this.big=undefined;}
  private thing(g:CanvasRenderingContext2D,n:string,x:number,y:number,s:number,rot=0,sy=1,a=1){
    const t=this.atlas.things[n],i=t&&this.img.get(t[0]);if(!t||!i||a<=.01)return;const k=s/t[7];g.save();g.globalAlpha*=a;g.translate(x,y);if(rot)g.rotate(rot);if(sy!==1)g.scale(1/Math.sqrt(sy),sy);g.drawImage(i,t[1],t[2],t[3],t[4],-t[5]*k,-t[6]*k,t[3]*k,t[4]*k);g.restore();
  }
  private backdrop(props:Prop[]){
    const D=this.dpr,v=this.view,key=[v.name,v.s,v.ox,v.oy,this.dusk.toFixed(2),this.low,this.c.width,this.c.height,...props.map(p=>[p.name,p.x|0,p.y|0,p.s.toFixed(1)].join())].join('|');if(key===this.key)return;this.key=key;
    const b=this.back,i=this.img.get(v.name+(this.low?'-low':''));if(b.width!==this.c.width||b.height!==this.c.height){b.width=this.c.width;b.height=this.c.height;}const g=b.getContext('2d',{alpha:false})!;g.setTransform(D,0,0,D,0,0);g.imageSmoothingQuality='high';const [w,h]=this.atlas[v.name];if(i)g.drawImage(i,v.ox,v.oy,w*v.s,h*v.s);
    if(this.dusk>.01){const W=this.c.width/D,H=this.c.height/D,q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,`rgba(255,164,128,${.62*this.dusk})`);q.addColorStop(.45,`rgba(255,196,140,${.42*this.dusk})`);q.addColorStop(1,`rgba(214,176,190,${.45*this.dusk})`);g.globalCompositeOperation='multiply';g.fillStyle=q;g.fillRect(0,0,W,H);g.globalCompositeOperation='source-over';}
    for(const p of props)this.thing(g,p.name,p.x,p.y,p.s);
  }
  private actor(g:CanvasRenderingContext2D,m:Actor,t:number){
    const age=t-m.since,z=m.seed,kid=m.who===KID;let tilt=Math.sin(t*.9+z)*.03,left=.03+Math.sin(t*1.7+z)*.02,right=.03+Math.sin(t*1.5+z*2)*.02,rot=0,hop=m.hop,sx=1,sy=1+Math.sin(t*2.2+z)*.007,dx=0,mouth:Mouth=m.mouth??'smile',eyes:Look['eyes']=(m.gaze??0) as -1|0|1;
    const blink=(t*.27+z*.61)%1;if(!m.gaze){const q=Math.floor(t*.31+z*1.7)%7;eyes=q===2?1:q===5?-1:0;}if(blink<.028)eyes='shut';
    if(m.mood==='dance'){const q=t*4.6+z*1.3,up=Math.abs(Math.sin(q));hop+=up*.17;sy=1-(1-up)*.05;rot=Math.sin(q)*.075;tilt=-Math.sin(q)*.09;left=1.5+Math.sin(q*1)*.85;right=1.5-Math.sin(q)*.85;mouth=m.mouth??(z%2<1?'laugh':'open');}
    else if(m.mood==='wave'){right=2.45+Math.sin(age*15)*.38;tilt=-.07;mouth='open';hop+=Math.abs(Math.sin(age*7))*.05;}
    else if(m.mood==='no'){const q=Math.sin(age*13)*Math.max(0,1-age/1.25);tilt=q*.13;dx=q*.035;eyes=q>.12?1:q<-.12?-1:0;mouth='oh';left=.55;right=.55;}
    else if(m.mood==='shuffle'){const q=age*7;rot=Math.sin(q)*.07;dx=Math.sin(q)*.07;hop+=Math.abs(Math.sin(q))*.06;tilt=-Math.sin(q)*.06;left=.2;right=.2;mouth='oh';}
    else if(m.mood==='walk'){const q=age*8.5+z;hop+=Math.abs(Math.sin(q))*.3;rot=Math.sin(q)*.06;sy=1+(Math.abs(Math.sin(q))-.5)*.08;left=.35+Math.sin(q)*.3;right=.35-Math.sin(q)*.3;mouth='open';}
    else if(m.mood==='cheer'){const q=Math.abs(Math.sin(age*6.5));hop+=q*.24;left=2.3+q*.25;right=kid?left:2.3+q*.25;mouth='laugh';sy=1+(q-.5)*.08;}
    else if(m.mood==='shy'){left=.62+Math.sin(t*5)*.05;right=.62-Math.sin(t*5)*.05;tilt=Math.sin(t*2.6)*.07;mouth=m.mouth??'laugh';}
    else if(m.mood==='think'){tilt=.1+Math.sin(t*1.3)*.03;}
    if(m.mood==='talk')mouth=Math.floor(t*7.5)%2?'open':'smile';if(m.hold){left=m.mood==='cheer'?left:m.mood==='think'?1.95+Math.sin(t*1.8)*.04:1.62+Math.sin(t*1.8)*.05;}
    if(m.glow>.01){const r=m.s*1.0,q=g.createRadialGradient(m.x,m.y,0,m.x,m.y,r);q.addColorStop(0,`rgba(255,244,170,${.95*m.glow})`);q.addColorStop(.5,`rgba(255,222,90,${.6*m.glow})`);q.addColorStop(1,'rgba(255,214,70,0)');g.save();g.translate(0,m.y*.62);g.scale(1,.38);g.fillStyle=q;g.fillRect(m.x-r,m.y-r,r*2,r*2);g.restore();
      const y=m.y-m.s*1.15,R=m.s*1.42,h=g.createRadialGradient(m.x,y,0,m.x,y,R);h.addColorStop(0,`rgba(255,240,150,${.75*m.glow})`);h.addColorStop(.55,`rgba(255,226,110,${.45*m.glow})`);h.addColorStop(1,'rgba(255,214,70,0)');g.fillStyle=h;g.fillRect(m.x-R,y-R,R*2,R*2);}
    // yerdeki gölge: zıplayınca küçülür
    const e=m.s*(.56-hop*.18);g.save();g.globalAlpha=m.a*.34;g.translate(m.x+m.s*.07,m.y-m.s*.03);g.scale(1,.27);const q=g.createRadialGradient(0,0,0,0,0,e);q.addColorStop(0,'rgba(24,52,28,1)');q.addColorStop(.62,'rgba(24,52,28,.8)');q.addColorStop(1,'rgba(24,52,28,0)');g.fillStyle=q;g.fillRect(-e,-e,e*2,e*2);g.restore();
    const p=this.puppet(m.who,m.s),k=m.s/p.px;g.save();g.globalAlpha=m.a;g.translate(m.x+dx*m.s,m.y-hop*m.s);g.rotate(rot);g.scale(k*sx/Math.sqrt(sy),k*sy);
    p.draw(g,{mouth,eyes,cream:m.cream},tilt,left,right,m.hold?c=>{c.rotate(.95);this.thing(c,'lens',-.46*p.px,-.62*p.px,p.px*.29);}:undefined);g.restore();
  }
  /** Büyütecin içindeki büyük yüz */
  private zoom(g:CanvasRenderingContext2D,l:Lens,t:number){
    const m=l.look!,R=l.r*.94,s=R/.80,px=Math.round(s*this.dpr),key=JSON.stringify(m.who)+px;if(this.big?.key!==key)this.big={key,p:new Puppet(m.who,px,this.atlas,this.pics)};const p=this.big.p;
    g.save();g.beginPath();g.arc(l.x,l.y,R,0,7);g.clip();const q=g.createRadialGradient(l.x,l.y-R*.3,R*.1,l.x,l.y,R*1.1);q.addColorStop(0,'#eaf7ff');q.addColorStop(1,'#a9d8ec');g.fillStyle=q;g.fillRect(l.x-R,l.y-R,R*2,R*2);
    const f=l.face??{mouth:'smile' as Mouth,eyes:((t*.31)%1<.035?'shut':0) as Look['eyes']};g.translate(l.x,l.y+1.40*s);g.scale(s/p.px,s/p.px);const tilt=Math.sin(t*1.4)*.025;p.draw(g,{...f,cream:false},tilt,.05,.05);if(l.cream){g.globalAlpha=clamp(l.cream,0,1)*l.a;p.draw(g,{...f,cream:true},tilt,.05,.05);}g.restore();
  }
  lens(g:CanvasRenderingContext2D,l:Lens,t:number){
    if(l.a<=.01)return;g.save();g.globalAlpha=l.a;g.save();g.shadowColor='rgba(40,14,48,.45)';g.shadowBlur=l.r*.2*this.dpr;g.shadowOffsetY=l.r*.09*this.dpr;this.thing(g,l.handle?'lens':'ring',l.x,l.y,l.r);g.restore();
    if(l.look)this.zoom(g,l,t);else{g.beginPath();g.arc(l.x,l.y,l.r*.95,0,7);g.fillStyle='rgba(214,242,255,.28)';g.fill();}
    this.thing(g,l.handle?'lens':'ring',l.x,l.y,l.r);this.thing(g,'shine',l.x,l.y,l.r,0,1,.8);g.restore();
  }
  draw(o:{t:number;props:Prop[];actors:Actor[];lens?:Lens;focus?:Actor}){
    const g=this.g,D=this.dpr;this.backdrop(o.props.filter(p=>p.back));g.setTransform(1,0,0,1,0,0);g.drawImage(this.back,0,0);g.setTransform(D,0,0,D,0,0);g.imageSmoothingQuality=this.low?'low':'medium';
    if(o.focus){const m=o.focus,r=m.s*.74;g.save();g.translate(m.x,m.y-m.s*.03);g.scale(1,.34);g.lineWidth=m.s*.13;g.strokeStyle='#fff';g.beginPath();g.arc(0,0,r,0,7);g.stroke();g.lineWidth=m.s*.07;g.strokeStyle='#5b2a6e';g.stroke();g.restore();}
    const list=[...o.actors.map(a=>({y:a.y,f:()=>this.actor(g,a,o.t)})),...o.props.filter(p=>!p.back).map(p=>({y:p.y,f:()=>this.thing(g,p.name,p.x,p.y,p.s,p.rot??0,p.sy??1,p.a??1)}))].sort((a,b)=>a.y-b.y);for(const x of list)x.f();
    for(const b of this.bits)this.bit(g,b);if(o.lens)this.lens(g,o.lens,o.t);
  }
  private bit(g:CanvasRenderingContext2D,b:Bit){
    g.save();g.globalAlpha=Math.max(0,Math.min(1,(1-b.age/b.life)*2.2));g.translate(b.x,b.y);g.rotate(b.rot);g.fillStyle=b.color;const r=b.r;
    if(b.kind==='star'){g.beginPath();for(let i=0;i<10;i++){const e=i*Math.PI/5,q=i%2?r*.45:r;g.lineTo(Math.sin(e)*q,-Math.cos(e)*q);}g.closePath();g.fill();}
    else if(b.kind==='paper'){const q=Math.abs(Math.cos(b.age*7+b.rot));g.fillRect(-r,-r*.55*q,r*2,r*1.1*q+1);}
    else if(b.kind==='note'){g.beginPath();g.ellipse(-r*.3,r*.6,r*.42,r*.32,-.3,0,7);g.fill();g.fillRect(r*.02,-r,r*.16,r*1.6);g.beginPath();g.moveTo(r*.1,-r);g.quadraticCurveTo(r*.9,-r*.7,r*.6,r*.1);g.quadraticCurveTo(r*.6,-r*.4,r*.1,-r*.5);g.fill();}
    else if(b.kind==='crumb'){g.beginPath();g.ellipse(0,0,r,r*.75,0,0,7);g.fill();}
    else{const s=g.createRadialGradient(0,0,0,0,0,r);s.addColorStop(0,b.color);s.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=s;g.fillRect(-r,-r,r*2,r*2);}g.restore();
  }
  step(dt:number){for(const b of this.bits){b.age+=dt;b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;if(b.kind==='dust')b.r+=dt*26;}this.bits=this.bits.filter(b=>b.age<b.life);}
  /** Dedektifin yüzü kartta */
  face(c:HTMLCanvasElement){const w=c.width,p=new Puppet(KID,w/1.62,this.atlas,this.pics),g=c.getContext('2d')!;g.clearRect(0,0,w,w);g.save();g.translate(w/2,w*.60+1.40*p.px*.98);p.draw(g,{mouth:'smile',eyes:0});g.restore();}
}
