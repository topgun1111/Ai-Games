/* Kukla: canavarı parçalarından çizer ve canlandırır. Göz kırpma, bakış, kuyruk ve kol sallama, nefes, zıplama ve ağız burada. */
import {lift,mouthFit,mouthLine,eyeLine,places,widthAt,EARSIZE,EYESIZE,HORNSIZE,MOUTHSIZE,NOSESIZE,type Outline,type Place} from './layout';
import type {Mood,Monster,Paint,Part} from './rules';
import type {Paints,Pic} from './tint';
type G=CanvasRenderingContext2D;
const TAU=Math.PI*2,RAD=Math.PI/180,clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v)),hash=(n:number)=>{const s=Math.sin(n*127.1+11.7)*43758.5453;return s-Math.floor(s);};
/** Yumuşak temas gölgesi: göz, burun ve ağız gövdeye oturur. */
let shade:HTMLCanvasElement|undefined;
function soft(){if(shade)return shade;const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d')!,r=g.createRadialGradient(32,32,10,32,32,32);r.addColorStop(0,'rgba(40,14,30,.55)');r.addColorStop(.55,'rgba(40,14,30,.26)');r.addColorStop(1,'rgba(40,14,30,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return shade=c;}
const under=(g:G,x:number,y:number,w:number,h:number)=>g.drawImage(soft(),x-w/2,y-h/2,w,h);
/** Kapaklar: üst 0 açık 1 kapalı, alt, eğim (artı: kızgın) */
export interface Lids{top:number;low:number;tilt:number}
const LIDS:Record<Mood|'plain',Lids>={plain:{top:.06,low:0,tilt:0},happy:{top:.04,low:.24,tilt:0},sad:{top:.3,low:0,tilt:-.42},angry:{top:.34,low:.08,tilt:.42},funny:{top:0,low:0,tilt:0},sleepy:{top:.56,low:.06,tilt:0}};
/** Ağızlar: [iç, dudak, üst dudağın eğrisi d (z=d·(x/w)²), w] */
const MOUTH:Record<string,[string|null,string,number,number]>={open:['c_open','m_open',.1,.5],smile:[null,'m_smile',.28,.5],sad:[null,'m_sad',-.24,.42],grump:['c_grump','m_grump',-.13,.42],oh:['c_oh','m_oh',-.1,.17],tongue:[null,'m_tongue',.28,.5]};
export class Painter{
  constructor(readonly paints:Paints){}
  /** lod: çok küçük çizimde yarı boy resim */
  private pic(name:string,paint:Paint|undefined,small:boolean):Pic{return this.paints.get(name,paint,small);}
  img(g:G,name:string,paint:Paint|undefined,small:boolean){const p=this.pic(name,paint,small);g.drawImage(p.c,-p.ox/p.ppu,-p.oy/p.ppu,p.c.width/p.ppu,p.c.height/p.ppu);}
  /** Boyuna parçayı (kök solda, uç sağda) dilim dilim büker: turn(i,n) her dilimin dönüşü (radyan). Uç noktasını verir. */
  bend(g:G,name:string,paint:Paint,small:boolean,n:number,turn:(i:number,n:number)=>number){
    const p=this.pic(name,paint,small),W=p.c.width,h=p.c.height,d=W/n;let x=-p.ox/p.ppu,y=0,a=0;const path:[number,number][]=[];
    for(let i=0;i<n;i++){
      const s=i*d,t=(s-p.ox)/p.ppu>-.05?turn(i,n):0;a+=t;const next=turn(i+1,n),more=i<n-1?.27*Math.abs(next)*p.ppu+1.5:0,w=Math.min(W-s,d+more),c=Math.cos(a),q=Math.sin(a);
      g.save();g.transform(c,q,-q,c,x,y);g.drawImage(p.c,s,0,w,h,0,-p.oy/p.ppu,w/p.ppu,h/p.ppu);g.restore();x+=c*d/p.ppu;y+=q*d/p.ppu;path.push([x,y]);
    }
    return path;
  }
  /** Bir göz: ak ve halka, bebek (bakış x,y -1..1), kapaklar. side: yüzün hangi yanında (eğim için) */
  eye(g:G,paint:Paint,small:boolean,look:{x:number;y:number},l:Lids,side=0,pupil=1){
    this.img(g,'eye',paint,small);const q=Math.min(1,Math.hypot(look.x,look.y)),k=1-q*q*.09;
    g.save();g.beginPath();g.arc(0,0,.262,0,TAU);g.clip();g.translate(look.x*.075,look.y*.075);g.scale(pupil*(1-look.x*look.x*.06)*k*1.06,pupil*(1-look.y*look.y*.06)*k*1.06);this.img(g,'iris',paint,small);g.restore();
    const cut=(y:number,tilt:number,bow:number,up:boolean)=>{const L=y-tilt*.3*side,R=y+tilt*.3*side;g.save();g.beginPath();g.moveTo(-.42,L);g.quadraticCurveTo(0,(L+R)/2+bow,.42,R);g.lineTo(.42,up?-.45:.45);g.lineTo(-.42,up?-.45:.45);g.closePath();g.clip();this.img(g,'lid',paint,small);g.restore();
      g.save();g.beginPath();g.arc(0,0,.285,0,TAU);g.clip();g.beginPath();g.moveTo(-.42,L);g.quadraticCurveTo(0,(L+R)/2+bow,.42,R);g.lineWidth=.045;g.strokeStyle='rgba(38,14,34,.55)';g.stroke();g.restore();};
    if(l.low>.02)cut(.33-l.low*.62,0,-.16,false);
    if(l.top>.02)cut(-.33+l.top*.6,l.tilt*(1-l.top*.4),l.top>.8?.16:(l.top-.35)*.36,true);
  }
  /** Ağız; ortası üst dudak. open: konuşurken 0..1. teeth: dişler */
  mouth(g:G,face:string,small:boolean,teeth:readonly{colour:Paint;pop:number;turn:number}[],open=1){
    const [hole,lip,d,w]=MOUTH[face];if(hole){g.save();if(face==='open')g.scale(1,open);this.img(g,hole,undefined,small);g.restore();}
    const row=(f:()=>void)=>{g.save();if(face==='open')g.beginPath();f();g.restore();};
    row(()=>teeth.forEach((t,i)=>{const gap=Math.min(.205,w*1.72/teeth.length),x=(i-(teeth.length-1)/2)*gap,z=d*(x/w)*(x/w),k=Math.min(1,gap/.2+.12)*t.pop;g.save();g.translate(x,-z+.01);g.rotate(-Math.atan(2*d*x/(w*w))*.8+t.turn);g.scale(k,k*1.08);this.img(g,'tooth',undefined,small);g.restore();}));
    g.save();if(face==='open')g.scale(1,.35+.65*open);this.img(g,lip,undefined,small);g.restore();
  }
  /** Tek başına parça (tepside, uçarken, parmakta). Ortası (0,0); birim gövde birimidir. Yaklaşık genişlik ve yüksekliğini verir. */
  lone(g:G,p:Part,t:number,small=false,look={x:0,y:0},seed=0,tuft='spike'):void{
    const w=Math.sin(t*2.2+seed);
    switch(p.kind){
      case 'eye':g.scale(EYESIZE(p.size),EYESIZE(p.size));this.eye(g,p.colour,small,look,{...LIDS.plain,top:blink(t,seed)},0);break;
      case 'arm':g.translate(-.62,.12);g.rotate(-.12-w*.05);this.bend(g,'arm',p.colour,small,10,i=>-.045-.03*Math.sin(t*4+seed-i*.3)*(i>3?1:0));break;
      case 'leg':g.translate(0,-.28);g.rotate(w*.06);this.img(g,'leg',p.colour,small);break;
      case 'ear':{const k=EARSIZE(p.size);g.translate(0,.52*k);g.rotate(w*.05);g.scale(k,k);this.img(g,'ear',p.colour,small);break;}
      case 'horn':{const k=HORNSIZE(p.size);g.translate(-.05,.36*k);g.rotate(w*.03);g.scale(k,k);this.img(g,'horn',p.colour,small);break;}
      case 'tooth':g.translate(0,-.28);g.rotate(w*.06);g.scale(2.3,2.3);this.img(g,'tooth',undefined,small);break;
      case 'nose':{const k=NOSESIZE(p.size)*(1+w*.02);g.scale(k,2*NOSESIZE(p.size)-k);this.img(g,'nose',p.colour,small);break;}
      case 'mouth':{const k=MOUTHSIZE(p.size);g.scale(k,k);g.translate(0,-.2);this.mouth(g,'open',small,[],.86+.14*w);break;}
      case 'tail':if(p.size==='short'){g.translate(-.3,.04);g.rotate(-.1);this.bend(g,'tail_short',p.colour,small,8,i=>-.05-.05*Math.sin(t*5+seed-i*.4));}else{g.translate(-1.05,.42);g.rotate(.28);this.bend(g,'tail_long',p.colour,small,22,i=>-.055-.05*Math.sin(t*3.4+seed-i*.34));}break;
      case 'hair':g.translate(-.02,.14);g.transform(1,0,w*.05,1,0,0);this.img(g,'hair_'+tuft,p.colour,small);break;
      case 'body':g.translate(0,1.1);g.scale(1+w*.01,1-w*.01);this.img(g,'body_ball',p.colour,small);break;
    }
  }
}
/** Kapakların doğal kırpışı: 0,06 açık, 1 kapalı */
export function blink(t:number,seed:number,rest=.06){const T=3.1+hash(seed)*2.4,q=(t+hash(seed+3)*T)%T,two=hash(Math.floor((t+hash(seed+3)*T)/T)+seed)>.75,f=(x:number)=>x>0&&x<.2?Math.sin(x/.2*Math.PI):0;return Math.max(rest,f(q),two?f(q-.26):0);}
interface Live extends Place{pop:number;shake:number;seed:number}
export interface Spot{at:number;/** Tuvalin kendi pikselinde */x:number;y:number;r:number}
let seeds=1;
export class Puppet{
  private live=new Map<Part,Live>();private sq=0;private sqv=0;private tilt=0;private tiltv=0;private up=0;readonly seed=seeds++;
  /** Bakılan yer, birim olarak ayağın ortasından (x sağa, z yukarı); null ise kendi kendine bakınır */look:{x:number;z:number}|null=null;
  mood:Mood|'plain'='plain';/** Uyanık: 1. Tezgâhtaki bebek yarı uykudadır */awake=.4;/** 0..1 konuşma */talk=0;private mouthOpen=0;/** Dans gücü 0..1 ve biçimi */dance=0;move=0;/** Dansın vuruşu (saniye başına) */tempo=2;/** El sallama 0..1 */wave=0;/** Zıplama yüksekliği (birim) */hop=0;/** Bütün boyu çarpar */k=1;sleepy=0;
  /** Çıkarılacak parçaların sırası: işaret konur */marks:readonly number[]=[];spots:Spot[]=[];faceSpots:Spot[]=[];
  constructor(public m:Monster,private outline:(s:Monster['shape'])=>Outline){this.sync();}
  get o(){return this.outline(this.m.shape);}
  set(m:Monster){this.m=m;this.sync();}
  private sync(){const at=places(this.m,this.o);this.m.parts.forEach((p,i)=>{const l=this.live.get(p);if(l)Object.assign(l,{goal:at[i]});else this.live.set(p,{...at[i],pop:0,shake:0,seed:hash(this.seed*7+this.live.size)*50,...{goal:at[i]}} as Live);});for(const p of [...this.live.keys()])if(!this.m.parts.includes(p))this.live.delete(p);}
  /** Parça uçup gelene kadar (saniye) görünmez, sonra şişerek takılır. */
  delay(p:Part,s:number){const l=this.live.get(p);if(l)l.pop=-s*3.4;}
  /** Yeni parçalar büyüyerek değil, hazır durur. */
  settle(){for(const l of this.live.values())l.pop=1;}
  kick(v:number,side=0){this.sqv+=v;this.tiltv+=side;}
  shake(at:readonly number[],v=1){for(const i of at){const l=this.live.get(this.m.parts[i]);if(l)l.shake=v;}}
  step(dt:number,calm=false){
    const s=Math.min(dt,.04);this.sqv+=(-this.sq*190-this.sqv*9)*s;this.sq=clamp(this.sq+this.sqv*s,-.34,.34);this.tiltv+=(-this.tilt*120-this.tiltv*7)*s;this.tilt+=this.tiltv*s;if(calm){this.sq*=.2;this.tilt*=.2;}
    this.up+=(lift(this.m)-this.up)*(1-Math.pow(1e-5,dt));this.mouthOpen+=((this.talk?.5+.5*Math.sin(performance.now()*.021)*Math.sin(performance.now()*.0083+1):0)-this.mouthOpen)*(1-Math.pow(1e-9,dt));
    for(const l of this.live.values()){const g=(l as Live&{goal:Place}).goal,k=1-Math.pow(1e-6,dt);l.x+=(g.x-l.x)*k;l.z+=(g.z-l.z)*k;l.a+=(g.a-l.a)*k;l.s+=(g.s-l.s)*k;l.flip=g.flip;l.layer=g.layer;l.pop=Math.min(1,l.pop+dt*3.4);l.shake=Math.max(0,l.shake-dt*.75);}
  }
  /** Toplam yükseklik ve genişlik (birim): sahneye sığdırmak için */
  extent(){let top=this.o.top,w=1.25;for(const l of this.live.values()){const g=(l as Live&{goal:Place}).goal,p=[...this.live].find(e=>e[1]===l)![0];if(p.kind==='ear')top=Math.max(top,g.z+Math.cos(g.a*RAD)*1.2*g.s),w=Math.max(w,Math.abs(g.x)+Math.abs(Math.sin(g.a*RAD))*1.2*g.s);if(p.kind==='horn')top=Math.max(top,g.z+Math.cos(g.a*RAD)*1.12*g.s);if(p.kind==='hair')top=Math.max(top,g.z+.98*g.s);if(p.kind==='arm')w=Math.max(w,Math.abs(g.x)+1.5*g.s);if(p.kind==='tail')w=Math.max(w,Math.abs(g.x)+(p.size==='short'?.95:1.75));}return{top:top+lift(this.m),half:w};}
  /** (x,y): ayakların ortası, u: birimin boyu (g'nin o anki ölçüsünde). */
  draw(g:G,art:Painter,x:number,y:number,u:number,t:number,o:{small?:boolean;shadow?:boolean;spots?:boolean;slices?:number;squash?:number}={}){
    const m=this.m,small=!!o.small,out=this.o,sl=o.slices??1,b=this.dance,beat=t*this.tempo*Math.PI,s=this.seed,aw=this.awake,face=m.accent;u*=this.k;
    // Dans: dört ayrı hareket; hepsi vuruşa uyar.
    let hop=this.hop,lean=0,sway=0,sq=this.sq+Math.sin(t*2.1+s)*.014;
    if(b){const c=Math.abs(Math.sin(beat));if(this.move===0){hop+=c*.42*b;sq-=(.5-c)*.13*b;}else if(this.move===1){lean+=Math.sin(beat)*.17*b;sq+=Math.cos(beat*2)*.05*b;hop+=c*.1*b;}else if(this.move===2){sway+=Math.sin(beat)*.26*b;lean-=Math.sin(beat)*.09*b;sq+=Math.cos(beat*2)*.07*b;}else{hop+=Math.pow(c,1.4)*.3*b;lean+=(Math.floor(beat/Math.PI)%2?1:-1)*c*.13*b;sq-=(.5-c)*.08*b;}}
    lean+=this.tilt;const sx=1-sq*.8+(o.squash??0)*-.12,sy=1+sq-(o.squash??0)*.1;
    const parts=m.parts.map((p,i)=>({p,i,l:this.live.get(p)!})),of=(k:Part['kind'])=>parts.filter(q=>q.p.kind===k),pop=(l:Live)=>{const k=l.pop;return k>=1?1:Math.max(.01,1+2.7*Math.pow(k-1,3)+1.7*Math.pow(k-1,2));},jig=(l:Live)=>l.shake?Math.sin(l.shake*34)*l.shake*.34:0;
    const spot:Spot[]=[],mark=(i:number,px:number,py:number,r:number)=>{if(!o.spots)return;const q=g.getTransform();spot.push({at:i,x:q.a*px+q.c*py+q.e,y:q.b*px+q.d*py+q.f,r:r*Math.hypot(q.a,q.b)});};
    g.save();g.translate(x,y);
    if(o.shadow!==false){const k=1-Math.min(.55,hop*.55),w=u*(widthAt(out,.3)*2+.7)*k;g.globalAlpha*=.75;g.drawImage(soft(),-w/2,-w*.13,w,w*.26);g.globalAlpha/=.75;}
    g.scale(u,u);g.translate(sway,-hop);
    const base=this.up*(1+sq*.35),body=(f:()=>void)=>{g.save();g.translate(0,-base);g.rotate(lean);g.scale(sx,sy);f();g.restore();},at=(l:Live,f:()=>void)=>{g.save();g.translate(l.x,-l.z);const k=pop(l);g.scale(k*l.s,k*l.s);g.rotate(jig(l));f();g.restore();};
    body(()=>{
      for(const{p,i,l}of of('tail'))at(l,()=>{if(l.flip)g.scale(-1,1);g.rotate(-l.a*RAD);const wag=(.03+.05*aw+.06*b)*(p.size==='short'?1.1:1),v=2.6+3.2*aw+b*3,path=p.size==='short'?art.bend(g,'tail_short',p.colour,small,sl<1?5:8,q=>-.06-wag*1.6*Math.sin(t*v+l.seed-q*.5)):art.bend(g,'tail_long',p.colour,small,sl<1?12:24,(q,n)=>(-.092+.10*Math.max(0,q/n-.55)-wag*Math.sin(t*v+l.seed-q*7.4/n))*24/n);mark(i,path[path.length-1][0],path[path.length-1][1],.34);mark(i,path[path.length>>1][0],path[path.length>>1][1],.3);});
      for(const{p,i,l}of of('arm'))at(l,()=>{const hi=this.wave&&i===of('arm')[0].i?this.wave:0,up=l.a+Math.sin(t*(1.7+hash(l.seed)*.5)+l.seed)*(3+4*aw)+b*Math.sin(beat+(l.flip?Math.PI*(this.move%2):0)+i)*34+b*18+hi*(62-l.a);if(l.flip)g.scale(-1,1);g.rotate(-up*RAD);const n=sl<1?6:11,path=art.bend(g,'arm',p.colour,small,n,q=>(-.05-(q>n*.4?1:.3)*(.035+.05*aw*0)*Math.sin(t*(2.6+b*4)+l.seed-q*.4)-hi*.17*Math.sin(t*11-q*.2)*(q>n*.3?1:0))*11/n);const e=path[Math.min(n-1,Math.round(n*.68))];mark(i,e[0],e[1],.36);const c=path[Math.round(n*.38)];mark(i,c[0],c[1],.24);});
      for(const{p,i,l}of of('ear'))at(l,()=>{const tw=Math.max(0,Math.sin(t*.9+l.seed*3)-.93)*4*Math.sin(t*26);g.rotate(l.a*RAD+(l.flip?-1:1)*(Math.sin(t*1.6+l.seed)*.03+tw*.2+Math.sin(beat+l.seed)*b*.12)-lean*.6);if(l.flip)g.scale(-1,1);art.img(g,'ear',p.colour,small);mark(i,0,-.62,.42);});
    });
    body(()=>{for(const{p,i,l}of of('horn'))at(l,()=>{g.rotate(l.a*RAD);if(l.flip)g.scale(-1,1);art.img(g,'horn',p.colour,small);mark(i,.04,-.45,.4);});});
    // Bacaklar yere basar, kalçalar gövdeyle gider.
    for(const{p,i,l}of of('leg')){const step=b?Math.max(0,Math.sin(beat+i*Math.PI))*.16*b:0,c=Math.cos(lean),q=Math.sin(lean),hx=l.x*c*sx+l.z*q,hz=base+l.z-l.x*q*sx,k=pop(l)*l.s;g.save();g.translate(hx,-hz);g.rotate(jig(l)+(b?Math.sin(beat+i*2.4)*.13*b:Math.sin(t*1.3+l.seed)*.012));g.scale((l.flip?-1:1)*k,Math.max(.5,(hz-step)/(.86*l.s))*k);art.img(g,'leg',p.colour,small);mark(i,0,.42,.4);g.restore();}
    body(()=>{
      art.img(g,'body_'+m.shape,m.body,small);
      const eyes=of('eye'),teeth=of('tooth'),mouths=of('mouth'),lids=LIDS[this.mood],funny=this.mood==='funny',nap=clamp(this.sleepy,0,1);
      // Ağız: duruma göre biçim; konuşurken açılır.
      if(m.face.mouth||mouths.length||teeth.length){
        const p=mouths[0],k=mouthFit(m,out,p?.p),z=p?p.l.z:mouthLine(m,out),pp=p?pop(p.l):1,big=p?.p.size==='big';let f=this.talk||this.mouthOpen>.12?'open':nap>.5?'smile':this.mood==='happy'?'open':this.mood==='sad'?'sad':this.mood==='angry'?'grump':this.mood==='sleepy'?teeth.length?'smile':'oh':funny?'tongue':big||teeth.length>2||p?'open':'smile';
        const op=this.talk||this.mouthOpen>.12?.25+.75*this.mouthOpen:f==='open'?(this.mood==='happy'?1:.62)+Math.sin(t*1.7)*.03:1;
        g.save();g.translate(p?p.l.x:0,-z);if(p)g.rotate(jig(p.l));under(g,0,.1*k,1.25*k,(f==='open'?.95:.6)*k);const s2=k*pp*(1+(f==='oh'?Math.sin(t*1.2)*.12:0));g.scale(s2,s2);if(f==='sad'||f==='grump')g.translate(0,-.1);art.mouth(g,f,small,teeth.map(q=>({colour:'plain' as Paint,pop:pop(q.l),turn:jig(q.l)*1.6})),op);
        if(p)mark(p.i,0,.16,.5);const[,,d,w]=MOUTH[f],gap=Math.min(.205,w*1.72/Math.max(1,teeth.length));teeth.forEach((q,i)=>{const X=(i-(teeth.length-1)/2)*gap;mark(q.i,X,-d*(X/w)**2+.16,.13);});g.restore();
      }
      const gaze=(ex:number,ez:number)=>{if(funny)return{x:clamp(-ex*2.2,-.8,.8)+Math.sin(t*3+ex)*.25,y:Math.cos(t*2.3+ex*3)*.35};let lx=Math.sin(t*.53+s)*.55+Math.sin(t*1.31+s*2)*.25,ly=Math.sin(t*.71+s*3)*.3;if(this.look){const dx=this.look.x-ex,dz=this.look.z-base-ez,d=Math.hypot(dx,dz)||1,q=Math.min(1,d*1.1)/d;lx=dx*q;ly=-dz*q;}const q=.35+.65*Math.min(1,aw*1.6);return{x:lx*q,y:ly*q+nap*.4};};
      const one=(paint:Paint,ex:number,ez:number,k:number,seed:number,j=0)=>{g.save();g.translate(ex,-ez);under(g,0,.05*k,1.02*k,1.0*k);g.rotate(j);g.scale(k,k);const top=Math.max(blink(t,seed,lids.top),nap,.34*(1-Math.min(1,aw*1.9)));art.eye(g,paint,small,gaze(ex,ez),{top,low:lids.low,tilt:lids.tilt},Math.abs(ex)<.08?0:Math.sign(ex),funny?(ex<0?.8:1.16):1);g.restore();};
      if(m.face.eye){const z=eyeLine(m,out),d=.36;one(face,-d,z,.8,s);one(face,d,z,.8,s);}
      for(const{p,i,l}of eyes){one(p.colour,l.x,l.z,l.s*pop(l),s+(eyes.length>2?i*.02:0),jig(l));g.save();g.translate(l.x,-l.z);mark(i,0,0,.4*l.s);g.restore();}
      for(const{p,i,l}of of('nose')){g.save();g.translate(l.x,-l.z);const k=l.s*pop(l);under(g,0,.09*k,.92*k,.8*k);g.rotate(jig(l));g.scale(k*(1+this.sq*.5),k*(1-this.sq*.5));art.img(g,'nose',p.colour,small);mark(i,0,0,.38);g.restore();}
      for(const{p,i,l}of of('hair'))at(l,()=>{g.transform(1,0,clamp(lean*1.6+Math.sin(t*1.9+s)*.03+this.tiltv*.02,-.4,.4),1,0,0);art.img(g,'hair_'+m.tuft,p.colour,small);mark(i,0,-.34,.5);});
    });
    g.restore();if(o.spots)this.spots=spot;
  }
}
