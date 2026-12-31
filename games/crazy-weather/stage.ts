/* Sahne: tepe (sonbahar ve kar), horoz, iki çocuk ve katman katman kıyafetleri, yağan kar. Çocuğun birimi başının yarıçapıdır; ayak tabanı y=0, yukarısı eksi. */
import {wear,type Mood,type Outfit,type Room,type Who} from './rules';
type G=CanvasRenderingContext2D;
export interface View{w:number;h:number;feet:[number,number];u:number;cock:Partial<Record<Room,[number,number]>>}
export interface Art{sheets:Record<string,Record<string,number[]>>;items:Record<string,number>;cols:number;rows:number;rooms:Record<'wide'|'tall',View>}
export type Mouth='smile'|'laugh'|'talk'|'oh'|'sad'|'cold'|'tired'|'angry'|'hot';
export const FACE:Record<Mood,Mouth>={happy:'laugh',sad:'sad',tired:'tired',angry:'angry',excited:'laugh',hot:'hot',cold:'cold'};
export interface Kid{who:Who;x:number;on:Outfit;/** Denenen parça */trial:string;mouth:Mouth;/** Üşüme 0..1 */cold:number;/** Terleme 0..1 */hot:number;wet:number;ice:number;cheer:number;arm:number;lift:number;squash:number;lean:number;nod:number;shake:number;blink:number;look:[number,number];/** Yeni giyilen parça */fresh:string;pop:number}
export interface Bit{kind:'star'|'dot'|'puff'|'ring'|'paper'|'shard'|'leaf'|'drop'|'steam'|'glow'|'petal';x:number;y:number;vx:number;vy:number;g:number;r:number;grow:number;rot:number;vr:number;age:number;life:number;color:string}
export const newKid=(who:Who,x:number):Kid=>({who,x,on:{},trial:'',mouth:'smile',cold:0,hot:0,wet:0,ice:0,cheer:0,arm:16,lift:0,squash:0,lean:0,nod:0,shake:0,blink:2,look:[0,0],fresh:'',pop:1});
const TAU=Math.PI*2,R=Math.PI/180,HEAD=-3.2,NECK=-2.25,SH=[.6,-2.06] as const,PAD=[2.75,5.5,.25] as const,/** Şemsiye tutan kolun açısı (scripts/art/crazy-weather/grade2.py, held) */HOLD=149;
interface Flake{x:number;y:number;z:number;p:number}
export class Stage{
  private g:G;private img=new Map<string,HTMLImageElement>();private soft=new Map<string,[HTMLCanvasElement,number,number,number]>();private body=document.createElement('canvas');private flakes:Flake[]=[];
  dpr=1;low=false;room:'wide'|'tall'='wide';bits:Bit[]=[];view={s:1,ox:0,oy:0};foot={x:0,y:0,u:100};
  /** Eski yerden yenisine geçiş 0..1 */front=1;from:Room='autumn';now:Room='autumn';wind=.3;/** Rüzgâr çizgileri, yağmur, kar, sis 0..1 */gust=0;raining=0;fog=0;snowing=0;sun=0;bow=0;flash=0;bolt=0;cock={spin:0,hop:0,lean:0};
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
  image(n:string){return this.img.get(n);}
  /** Katman çocuğun kendi sayfasında, ortak sayfada ya da 2. sınıfın sayfasında */
  private lay(g:G,w:Who,n:string,a=.35,dx=.03,dy=.075){const s=this.art.sheets,two=s.grade2,own=`${n}_${w}`;if(s[w]?.[n])this.put(g,w,n,a,dx,dy);else if(two?.[own])this.put(g,'grade2',own,a,dx,dy);else this.put(g,two?.[n]?'grade2':'all',n,a,dx,dy);}
  /** Çocuk: ayak ortası (0,0). Katman sırası: çanta, bacak, gövde, üst ve alt, ayakkabı, kravat, dış giysi, kollar, baş, atkı. */
  private kid(g:G,k:Kid,t:number){
    const w=k.who,o=k.trial?wear(k.on,k.trial):k.on,put=(slot:keyof Outfit,cy:number,f:()=>void)=>this.grow(g,k,o[slot]??'',cy,f),top=o.top??'vest',over=o.over??'',bot=o.bottom??'',feet=o.feet??'',tuck=(top==='shirt'&&!!bot)||bot==='skirt',id=(n:string)=>n==='T-shirt'?'tee':n;
    if(o.bag)this.lay(g,w,'bagback',0);this.spr(g,w,'legs');if((!feet&&!o.socks)||feet==='sandals')this.spr(g,w,'feet');if(o.socks)put('socks',-.4,()=>this.lay(g,w,'socks',.2));this.spr(g,w,'body');
    const upper=()=>put('top',-1.6,()=>this.lay(g,w,id(top),.38)),lower=()=>{if(top==='pyjamas')put('top',-1.6,()=>this.lay(g,w,'pyjlegs',.3));else if(bot)put('bottom',-1,()=>this.lay(g,w,bot,.3));};
    if(tuck){upper();lower();}else{lower();upper();}
    if(o.belt)put('belt',-1.27,()=>this.lay(g,w,'belt',.35));if(feet)put('feet',-.3,()=>this.lay(g,w,feet,.3));if(o.tie)put('tie',-1.65,()=>this.lay(g,w,'tie',.4));
    if(over)put('over',-1.4,()=>this.lay(g,w,over,.45,.02,.1));if(over==='raincoat'&&(o.button||w==='elif'))this.grow(g,k,'button',-1.45,()=>this.lay(g,w,'button',.4,.02,.04));
    if(o.beads)put('beads',-1.85,()=>this.lay(g,w,'necklace',.4,.02,.05));if(o.bag)put('bag',-1.7,()=>this.lay(g,w,'bag',.4));
    const sleeve:Record<string,string>={'T-shirt':'teea',shirt:'shirta',sweatshirt:'sweatshirta',jumper:'jumpera',uniform:'uniforma',dress:'dressa',pyjamas:'pyjamasa',swimsuit:'swimsuita',coat:'coata',jacket:'jacketa',raincoat:'raincoata'},s1=sleeve[top],s2=sleeve[over];
    const hand=o.hold?(w==='can'?-1:1):0,sway=Math.sin(t*1.7)*1.5+(k.cheer>.2?Math.sin(t*9)*5*k.cheer:0)+(k.cold>.3?Math.sin(t*46)*.8*k.cold:0);
    for(const d of [-1,1]){
      const held=d===hand;if(held){g.save();g.translate(SH[0]*d,SH[1]);g.scale(d,1);g.rotate(-sway*R);g.translate(-SH[0],-SH[1]);put('hold',-3.4,()=>this.lay(g,w,'umbrella',0));g.restore();}
      g.save();g.translate(SH[0]*d,SH[1]);g.scale(d,1);g.rotate(held?-(HOLD+sway)*R:-(k.arm+(k.cold>.3&&!k.ice?Math.sin(t*46+d)*1.6*k.cold:0)+(k.cheer>.2?Math.sin(t*13+d*.8)*13*k.cheer:0))*R);
      const outer=s2||s1;if(outer)this.shadow(g,this.art.sheets[w]?.[outer]?w:'all',outer,-.05,.08,.4);this.spr(g,w,'arm');if(s1)put('top',.4,()=>this.lay(g,w,s1,.3,0,.05));if(o.hands)put('hands',1,()=>this.lay(g,w,'gloves',.3));if(s2)put('over',.4,()=>this.lay(g,w,s2,.35,0,.05));g.restore();
    }
    g.save();g.translate(0,NECK);g.rotate((k.nod+Math.sin(t*1.4+k.x)*1.1)*R);g.translate(0,-NECK);
    this.shadow(g,w,'head',0,.16,.42);this.spr(g,w,'head');this.face(g,k,t);this.put(g,w,o.head?'hairhat':'hair',.3,0,.05);if(o.head)put('head',HEAD-.6,()=>this.lay(g,w,o.head!,.4,0,.09));if(o.eyes)put('eyes',HEAD,()=>this.lay(g,w,o.eyes!,.35,.02,.06));g.restore();
    if(o.scarf)put('scarf',-2.1,()=>this.lay(g,w,'scarf',.45,.02,.09));
    if(w==='elif'){g.save();g.translate(0,HEAD+.4);g.rotate((k.nod*1.4+Math.sin(t*1.4+k.x-.5)*2.2+Math.sin(t*9)*this.wind*Math.max(k.cold,this.gust)*1.4)*R);g.translate(0,-HEAD-.4);this.put(g,w,'braids',.35,.03,.07);if(o.ears)put('ears',-2.9,()=>this.lay(g,w,'earring',.35,.02,.05));g.restore();}
  }
  private face(g:G,k:Kid,t:number){
    const w=k.who,red=.16+Math.max(k.cold,k.hot*1.6)*.3;for(const d of [-1,1])for(const [r,a] of [[.24,.35],[.18,.35],[.11,.4]]){g.globalAlpha=red*a;g.fillStyle='#ff3f52';g.beginPath();g.ellipse(.63*d,HEAD+.33,r,r*.7,0,0,TAU);g.fill();}
    if(k.cold>.3){g.globalAlpha=k.cold*.3;g.beginPath();g.ellipse(0,HEAD+.2,.12,.09,0,0,TAU);g.fill();}g.globalAlpha=1;
    const tired=k.mouth==='tired',shut=k.blink<0||(tired&&Math.sin(t*1.1)>.55),joy=k.mouth==='laugh'&&(k.cheer>.55);
    for(const d of [-1,1]){
      g.save();g.translate(.38*d,HEAD-.03);g.scale(d,1);if(joy)this.spr(g,'all','joy');else if(shut)this.spr(g,'all','closed');else{this.spr(g,'all','white');g.save();g.translate((k.look[0]*.05)*d,k.look[1]*.06+.01);g.scale(d,1);this.spr(g,w,'iris');g.restore();if(tired){g.save();g.beginPath();g.rect(-.4,-.4,.8,.36);g.clip();g.fillStyle=w==='can'?'#e9b088':'#f0c3a2';g.beginPath();g.ellipse(0,0,.262,.305,0,0,TAU);g.fill();g.restore();g.lineWidth=.035;g.strokeStyle='#3a221a';g.beginPath();g.moveTo(-.26,-.03);g.quadraticCurveTo(0,.02,.26,-.03);g.stroke();}}g.restore();
      const angry=k.mouth==='angry',sad=k.mouth==='sad'||k.mouth==='cold'||tired||k.mouth==='hot',up=k.mouth==='oh'||k.mouth==='laugh';g.save();g.translate(.4*d,HEAD-(angry?.36:sad?.43:up?.51:.46));g.scale(d,1);g.rotate((angry?-24:sad?24:up?-4:3)*R);this.spr(g,w,'brow');g.restore();
    }
    const cold=k.mouth==='cold';g.save();g.translate(cold&&!k.ice?Math.sin(t*50)*.018:0,HEAD+.48);this.spr(g,'all','mouth_'+(tired?(Math.sin(t*1.1)>.55?'oh':'sad'):k.mouth==='angry'?'sad':k.mouth==='hot'?'talk':k.mouth));g.restore();
  }
  /** Düğmedeki yüz: çocuğun başı, istenen ağızla. */
  portrait(c:HTMLCanvasElement,k:Kid,mouth:Mouth){const g=c.getContext('2d')!,s=c.width/2.9;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.imageSmoothingQuality='high';g.setTransform(s,0,0,s,c.width/2,c.height*.53-HEAD*s);this.kid(g,{...k,on:{...k.on},trial:'',mouth,cold:mouth==='cold'?.8:0,hot:mouth==='hot'?1:0,wet:0,ice:0,cheer:mouth==='laugh'?.6:0,arm:16,nod:0,blink:2,look:[0,0],pop:1,shake:0},.1);}
  toScreen(k:Kid,x:number,y:number){const u=this.foot.u;return{x:this.foot.x+(k.x+x)*u,y:this.foot.y+(y-k.lift)*u};}
  private scene(g:G,n:Room){const i=this.img.get(`${n}-${this.room}`),r=this.art.rooms[this.room],v=this.view;if(i)g.drawImage(i,v.ox,v.oy,r.w*v.s,r.h*v.s);}
  /** Horozun ekrandaki yeri */
  cockAt(){const r=this.art.rooms[this.room],v=this.view,c=r.cock[this.front>=.5?this.now:this.from];return c?{x:c[0]*v.s+v.ox,y:c[1]*v.s+v.oy}:null;}
  /** Gökteki hava: güneş ışınları, gökkuşağı, ay ve yıldızlar */
  private sky(g:G,W:number,H:number,t:number){
    const m=Math.min(W,H);
    if(this.now==='night'){for(let i=0;i<46;i++){const x=((i*97.3)%100)/100*W,y=((i*41.7)%100)/100*H*.26,r=m*(.0035+.002*(i%3)),a=.45+.5*Math.sin(t*(1+i%4*.4)+i);g.globalAlpha=Math.max(.12,a);g.drawImage(this.dot,x-r*2,y-r*2,r*4,r*4);}g.globalAlpha=.35;const x=W*(W<H?.2:.12),y=H*.13,r=m*.055;g.drawImage(this.dot,x-r*2.6,y-r*2.6,r*5.2,r*5.2);g.globalAlpha=1;g.fillStyle='#fff4cf';g.beginPath();g.arc(x,y,r,.6,TAU-1.1);g.arc(x+r*.42,y-r*.16,r*.82,TAU-1.35,.86,true);g.fill();return;}
    if(this.sun>.02){const x=W*.07,y=H*.05,R0=Math.hypot(W,H);g.save();g.globalCompositeOperation='lighter';g.translate(x,y);g.rotate(Math.sin(t*.12)*.08);for(let i=0;i<9;i++){const a=.12+i*.17,q=g.createLinearGradient(0,0,Math.cos(a)*R0*.75,Math.sin(a)*R0*.75);q.addColorStop(0,`rgba(255,236,170,${this.sun*(.14+.05*Math.sin(t*.7+i*2))})`);q.addColorStop(1,'rgba(255,236,170,0)');g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.lineTo(Math.cos(a-.045)*R0,Math.sin(a-.045)*R0);g.lineTo(Math.cos(a+.045)*R0,Math.sin(a+.045)*R0);g.fill();}g.globalAlpha=Math.min(1,this.sun*.7);const r=m*.14;g.drawImage(this.dot,-r,-r,r*2,r*2);g.restore();}
    if(this.bow>.01){const x=W*(W<H?.5:.6),y=H*(W<H?.42:.62),r=W<H?W*.62:Math.min(W*.42,H*.56),C=['#ff4d5e','#ff9a3d','#ffe04a','#5fd36b','#45b4f5','#8f6af0'];g.save();g.lineWidth=r*.036;C.forEach((c,i)=>{g.globalAlpha=.62*Math.min(1,this.bow*2);g.strokeStyle=c;g.beginPath();g.arc(x,y,r*(1-i*.035),Math.PI,Math.PI*(1+Math.min(1,this.bow)));g.stroke();});g.restore();g.globalAlpha=1;}
  }
  /** Yağmur, şimşek, sis ve rüzgâr: çocukların önünden geçer */
  private weather(g:G,W:number,H:number,t:number){
    const u=this.foot.u,n=this.low?.45:1;
    if(this.raining>.02){g.strokeStyle='rgba(214,232,255,.62)';g.lineCap='round';const s=.22;for(let i=0;i<150*n;i++){const z=.5+((i*37)%50)/50,v=(1.5+z)*H,x=(((i*73.7)%100)/100*W*1.4+t*v*s)%(W*1.4)-W*.2,y=(((i*31.3)%100)/100*H*1.2+t*v)%(H*1.2)-H*.1,l=u*.34*z;if(((i*17)%100)/100>this.raining)continue;g.lineWidth=Math.max(1,u*.013*z);g.globalAlpha=.3+.4*(z-.5);g.beginPath();g.moveTo(x,y);g.lineTo(x-l*s,y-l);g.stroke();}
      for(let i=0;i<16*n;i++){const k=(t*1.7+i*.37)%1,b=Math.floor(t*1.7+i*.37),x=((b*53+i*71)%100)/100*W,y=this.foot.y+(((b*29+i*13)%100)/100-.35)*(H-this.foot.y+u*.6);g.globalAlpha=(1-k)*.6*this.raining;g.lineWidth=Math.max(1,u*.016);g.beginPath();g.ellipse(x,y,u*.3*k,u*.09*k,0,0,TAU);g.stroke();}g.globalAlpha=1;}
    if(this.fog>.02)for(let i=0;i<9;i++){const r=W*(.24+.05*(i%3)),x=((i*.31+t*.02*(1+i%3))%1.5-.25)*W,y=H*(.3+.09*(i%6));g.globalAlpha=.34*this.fog;g.drawImage(this.dot,x-r,y-r*.42,r*2,r*.84);}
    if(this.gust>.02){g.strokeStyle='#fff';g.lineCap='round';for(let i=0;i<7;i++){const k=(t*.55+i*.29)%1,b=Math.floor(t*.55+i*.29),y=H*(.12+((b*37+i*23)%60)/100),x=(k*1.5-.3)*W;g.globalAlpha=Math.sin(k*Math.PI)*.55*this.gust;g.lineWidth=u*.035;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+u*1.1,y-u*.18,x+u*1.7,y+u*.14,x+u*2.5,y);g.arc(x+u*2.5,y-u*.24,u*.24,Math.PI/2,-Math.PI*.7,true);g.stroke();}}
    if(this.bolt>.01){g.globalAlpha=Math.min(.75,this.bolt);g.fillStyle='#e9f0ff';g.fillRect(0,0,W,H);}g.globalAlpha=1;
  }
  private snowfall(g:G,W:number,H:number,t:number,near:boolean){
    if(this.snowing<.02)return;const n=this.low?.4:1,u=this.foot.u;g.globalAlpha=1;
    for(let i=0;i<this.flakes.length*n;i++){const f=this.flakes[i];if((f.z===1)!==near)continue;const r=u*(near?.085:f.z*.075),x=((f.x*W*1.3+Math.sin(t*1.3+f.p)*u*.25)%(W*1.3)+W*1.3)%(W*1.3)-W*.15,y=f.y*(H+40)-20;if(this.now==='snow'&&x>W*(this.front*1.3))continue;g.globalAlpha=Math.min(1,this.snowing)*(near?.92:.5+f.z*.6);const q=1+this.wind*1.3;g.save();g.translate(x,y);g.rotate(-this.wind*.5);g.drawImage(this.dot,-r*q,-r,r*2*q,r*2);g.restore();}
    g.globalAlpha=1;
  }
  step(dt:number){
    for(const f of this.flakes){f.y+=dt*(.09+f.z*.2)*(1+this.wind*.5);f.x+=dt*this.wind*(.1+f.z*.42);if(f.y>1){f.y-=1;f.x=Math.random();}if(f.x>1)f.x-=1;}
    for(const b of this.bits){b.age+=dt;if(b.age<0)continue;b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;if(b.kind==='puff'){b.vx*=Math.pow(.2,dt);b.vy*=Math.pow(.2,dt);}}this.bits=this.bits.filter(b=>b.age<b.life);
  }
  draw(kids:readonly Kid[],t:number){
    const g=this.g,D=this.dpr,W=this.c.width/D,H=this.c.height/D;g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;g.imageSmoothingQuality=this.low?'low':'high';
    if(this.front<1)this.scene(g,this.from);
    if(this.front>0){const x=W*(this.front*1.5-.25);if(this.front<1){g.save();g.beginPath();g.moveTo(-9,-9);g.lineTo(x+W*.16,-9);for(let i=0;i<=14;i++){const y=i/14*(H+18)-9;g.lineTo(x+W*.16*(1-i/7)+Math.sin(i*1.7+t*3)*W*.02,y);}g.lineTo(-9,H+9);g.closePath();g.clip();}this.scene(g,this.now);this.sky(g,W,H,t);if(this.front<1){g.restore();for(let i=0;i<26;i++){const q=i/25,r=W*(.045+.03*Math.sin(i*5+t*2));g.globalAlpha=.75;g.drawImage(this.dot,x+W*.16*(1-q*2)-r+Math.sin(i*2.3+t*4)*W*.02,q*H-r,r*2,r*2);}g.globalAlpha=1;}}
    // horoz: her yerde bir direğin ya da kulenin tepesindedir
    const p=this.cockAt(),r=this.art.rooms[this.room],v=this.view,cu=r.u*v.s*(this.room==='wide'?.6:.5);if(p){g.save();g.translate(p.x,p.y);g.scale(cu,cu);g.save();g.translate(0,-.45);this.spr(g,'all','pole');g.restore();g.translate(0,-.72-this.cock.hop*.35);g.rotate(this.cock.lean);const c=Math.cos(this.cock.spin);g.scale((Math.abs(c)<.09?.09:Math.abs(c))*(c<0?-1:1),1);this.spr(g,'all','cock');g.restore();}
    this.snowfall(g,W,H,t,false);
    const u=this.foot.u,d=this.low?Math.min(D,1):D,bw=Math.round(PAD[0]*2*u*d),bh=Math.round((PAD[1]+PAD[2])*u*d);
    for(const k of kids){
      const x=this.foot.x+k.x*u+(k.shake?Math.sin(t*34)*.07*k.shake*u:0)+(k.cold>.3&&!k.ice?Math.sin(t*52+k.x)*.012*k.cold*u:0);this.dark(g,x+u*.12,this.foot.y-.02*u,u*1.25*(1-k.lift*.4),u*.2,.7);
      const b=this.body;if(b.width!==bw||b.height!==bh){b.width=bw;b.height=bh;}const q=b.getContext('2d')!;q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.globalAlpha=1;q.clearRect(0,0,bw,bh);q.imageSmoothingQuality=this.low?'low':'high';q.setTransform(u*d,0,0,u*d,PAD[0]*u*d,PAD[1]*u*d);
      q.save();q.rotate(k.lean);q.scale(1+k.squash,1-k.squash);this.kid(q,k,t);q.restore();
      const blue=Math.max(k.cold*.16,k.ice*.42,k.wet*.22);if(this.now==='night'&&this.front>.5){q.globalCompositeOperation='source-atop';q.globalAlpha=.24;q.fillStyle='#1c2466';q.fillRect(-9,-9,18,18);q.globalCompositeOperation='source-over';q.globalAlpha=1;}
      if(k.hot>.05){q.globalCompositeOperation='source-atop';q.globalAlpha=k.hot*.1;q.fillStyle='#ff5a2e';q.fillRect(-9,-9,18,18);q.globalCompositeOperation='source-over';q.globalAlpha=1;}
      if(blue>.02){q.globalCompositeOperation='source-atop';q.globalAlpha=blue;q.fillStyle='#4f9bff';q.fillRect(-9,-9,18,18);q.globalCompositeOperation='source-over';q.globalAlpha=1;}
      g.drawImage(b,x-PAD[0]*u,this.foot.y-(PAD[1]+k.lift)*u,PAD[0]*2*u,(PAD[1]+PAD[2])*u);
      if(k.ice>.02){g.save();g.translate(x,this.foot.y);const z=.9+.1*k.ice;g.scale(u*.93*z,u*z*(.3+.7*Math.min(1,k.ice*1.3)));g.globalAlpha=Math.min(1,k.ice*2);this.spr(g,'all','ice');g.restore();}
    }
    this.snowfall(g,W,H,t,true);this.weather(g,W,H,t);for(const b of this.bits)this.bit(g,b);g.globalAlpha=1;if(this.flash>.01){g.globalAlpha=Math.min(1,this.flash);g.fillStyle='#fff';g.fillRect(0,0,W,H);g.globalAlpha=1;}
  }
  private bit(g:G,b:Bit){
    const q=b.age/b.life,r=b.r+b.grow*b.age;if(q<0||q>1)return;g.globalAlpha=Math.max(0,Math.min(1,(1-q)*2.2));g.fillStyle=b.color;
    if(b.kind==='puff'){g.globalAlpha=(1-q)*.6*Math.min(1,q*8);g.drawImage(this.dot,b.x-r,b.y-r,r*2,r*2);return;}
    if(b.kind==='steam'){g.globalAlpha=(1-q)*.7*Math.min(1,q*6);g.drawImage(this.dot,b.x-r+Math.sin(b.age*5+b.rot)*r*.4,b.y-r,r*2,r*2);return;}
    if(b.kind==='glow'){g.globalAlpha=Math.sin(q*Math.PI)*.9;g.drawImage(this.dot,b.x-r,b.y-r,r*2,r*2);return;}
    if(b.kind==='drop'){g.beginPath();g.moveTo(b.x,b.y-r*1.8);g.quadraticCurveTo(b.x+r*1.1,b.y,b.x,b.y+r*.7);g.quadraticCurveTo(b.x-r*1.1,b.y,b.x,b.y-r*1.8);g.fill();return;}
    if(b.kind==='dot'){g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.fill();return;}
    if(b.kind==='ring'){g.strokeStyle=b.color;g.lineWidth=Math.max(1,r*.14*(1-q));g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.stroke();return;}
    g.save();g.translate(b.x,b.y);g.rotate(b.rot);
    if(b.kind==='star'){g.beginPath();for(let i=0;i<10;i++){const e=i*Math.PI/5,k=i%2?r*.48:r;g.lineTo(Math.sin(e)*k,-Math.cos(e)*k);}g.closePath();g.fill();}
    else if(b.kind==='shard'){g.beginPath();g.moveTo(-r,-r*.4);g.lineTo(r*.3,-r);g.lineTo(r,r*.5);g.lineTo(-r*.3,r*.8);g.closePath();g.fill();g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=r*.14;g.stroke();}
    else if(b.kind==='petal'){g.scale(1,Math.abs(Math.cos(b.age*3+b.rot))*.7+.3);g.beginPath();g.ellipse(0,0,r,r*.6,0,0,TAU);g.fill();}
    else if(b.kind==='leaf'){const k=Math.cos(b.age*5+b.rot);g.scale(1,Math.abs(k)*.8+.2);g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(0,-r*.9,r,0);g.quadraticCurveTo(0,r*.9,-r,0);g.fill();}
    else{const k=Math.abs(Math.cos(b.age*7+b.rot));g.fillRect(-r,-r*.5*k,r*2,r*k+1);}g.restore();
  }
}
