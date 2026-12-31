/* Sahne: köyün on havası ve ortadaki büyük çocuk. Çocuğu ve kıyafetlerini Crazy Weather'ın kendi çizimi yapar (../crazy-weather/stage.ts, kid); burada kopyası yoktur.
   Havalar durum tutmaz: her biri yalnız zamana bağlı çizilir, bu yüzden geçişte iki hava aynı anda görünebilir. */
import {Stage as Shared,newKid,type Art,type Kid} from '../crazy-weather/stage';
import type {Sky} from './rules';
export {newKid};export type {Art,Kid};
type G=CanvasRenderingContext2D;
/** Ortak çizimin kullandığımız iki parçası. Adları tests/weather-switch.test.ts denetler. */
interface Painter{kid(g:G,k:Kid,t:number):void;spr(g:G,sheet:string,name:string):void}
export type Scene='summer'|'rain'|'autumn'|'snow';
export const SCENE:Record<Sky,Scene>={sunny:'summer',hot:'summer',warm:'summer',raining:'rain',stormy:'rain',cold:'snow',snowing:'snow',windy:'autumn',cloudy:'autumn',foggy:'autumn'};
export interface Bit{kind:'star'|'dot'|'puff'|'ring'|'paper'|'shard'|'leaf'|'drop';x:number;y:number;vx:number;vy:number;g:number;r:number;grow:number;rot:number;vr:number;age:number;life:number;color:string}
/** Yanlış havanın çocuğa etkisi, 0..1 */
export interface Effects{sweat:number;wet:number;blow:number;fog:number}
/** sky.webp: 4 sütun; sıra scripts/art/weather-switch/pack.py ile aynıdır */
export const CELLS=['sunny','hot','warm','cold','raining','snowing','windy','cloudy','foggy','stormy','white','dark'] as const;
const TAU=Math.PI*2,PAD=[2.75,5.5,.25] as const,ROOM={wide:{w:2400,h:1350,x:1200,y:1117},tall:{w:1200,h:2600,x:600,y:1426}};
const h=(i:number,k=0)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v);},mod=(a:number,b:number)=>((a%b)+b)%b;
const LEAF=['#F0A02E','#E8743A','#D9502F','#F2C341'];
export class Stage{
  private g:G;private shared:Shared;private paint:Painter;private img=new Map<string,HTMLImageElement>();private body=document.createElement('canvas');
  dpr=1;low=false;calm=false;room:'wide'|'tall'='wide';bits:Bit[]=[];view={s:1,ox:0,oy:0};foot={x:0,y:0,u:100};fx:Effects={sweat:0,wet:0,blow:0,fog:0};
  sky:Sky='sunny';/** Gelen hava, basılan yerden yayılır */next:Sky|null=null;turn=0;from={x:0,y:0};/** Şimşek 0..1 */bolt=0;boltAt=.3;flash=0;
  private soft=(()=>{const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d')!,q=g.createRadialGradient(48,48,0,48,48,48);q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.4,'rgba(255,255,255,.72)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,96,96);return c;})();
  constructor(readonly c:HTMLCanvasElement,private files:Record<string,string>,art:Art){this.g=c.getContext('2d',{alpha:false})!;const d=document.createElement('canvas');d.width=d.height=1;this.shared=new Shared(d,files,art);this.paint=this.shared as unknown as Painter;}
  async load(names:readonly string[],step:(k:number)=>void=()=>{}){
    let n=0;const own=names.filter(x=>!['can','elif','all'].includes(x)),theirs=names.filter(x=>!own.includes(x)),done=()=>step(++n/names.length);
    await Promise.all([...theirs.map(x=>this.shared.load([x]).then(done)),...own.map(async x=>{if(!this.img.has(x)){const i=new Image();i.src=this.files[x];await new Promise<void>((ok,no)=>{i.onload=()=>ok();i.onerror=()=>no(Error('image '+x));if(i.complete&&i.naturalWidth)ok();});await i.decode().catch(()=>{});this.img.set(x,i);}done();})]);
  }
  has(n:string){return this.img.has(n);}
  size(w:number,h:number,dpr:number){this.dpr=dpr;this.c.width=Math.round(w*dpr);this.c.height=Math.round(h*dpr);}
  place(W:number,H:number,foot:{x:number;y:number;u:number}){const r=ROOM[this.room],s=Math.max(W/r.w,H/r.h);this.foot=foot;this.view={s,ox:Math.min(0,Math.max(W-r.w*s,W/2-r.x*s)),oy:Math.min(0,Math.max(H-r.h*s,foot.y-r.y*s))};}
  toScreen(k:Kid,x:number,y:number){const u=this.foot.u;return{x:this.foot.x+(k.x+x)*u,y:this.foot.y+(y-k.lift)*u};}
  private cell(g:G,n:typeof CELLS[number],x:number,y:number,w:number){const i=this.img.get('sky');if(!i)return;const c=i.naturalWidth/4,at=CELLS.indexOf(n);g.drawImage(i,at%4*c,Math.floor(at/4)*c,c,c,x-w/2,y-w/2,w,w);}
  private puff(g:G,x:number,y:number,rx:number,ry:number,a:number){g.globalAlpha=a;g.drawImage(this.soft,x-rx,y-ry,rx*2,ry*2);g.globalAlpha=1;}
  private wash(g:G,W:number,H:number,color:string,mode:GlobalCompositeOperation='multiply'){g.save();g.globalCompositeOperation=mode;g.fillStyle=color;g.fillRect(0,0,W,H);g.restore();}
  private clouds(g:G,W:number,H:number,t:number,n:number,kind:'white'|'dark',speed:number,big=1,seed=0){
    const q=Math.min(W,H*1.5);for(let i=0;i<n;i++){const w=q*(.2+h(i,seed)*.13)*big,span=W+w*1.2,x=mod((i+h(i,seed+1)*.6)/n*span+t*speed*q*(.6+h(i,seed+2)*.6),span)-w*.6,y=H*(this.room==='wide'?.07:.05)+h(i,seed+3)*H*(this.room==='wide'?.13:.1);this.cell(g,kind,x,y,w);}
  }
  /** Havanın çocuğun arkasında kalan kısmı */
  private back(g:G,s:Sky,W:number,H:number,t:number){
    const i=this.img.get(`${SCENE[s]}-${this.room}`),r=ROOM[this.room],v=this.view,q=Math.min(W,H*1.5);if(i)g.drawImage(i,v.ox,v.oy,r.w*v.s,r.h*v.s);else{g.fillStyle='#8fc3ea';g.fillRect(0,0,W,H);}
    if(SCENE[s]==='summer'){
      const hot=s==='hot',x=W*(this.room==='wide'?.2:.22),y=H*(this.room==='wide'?.17:.15),w=q*(hot?.36+.012*Math.sin(t*3):s==='sunny'?.25:.21);
      if(hot)this.wash(g,W,H,'rgba(255,186,92,.4)');const l=g.createRadialGradient(x,y,w*.2,x,y,Math.max(W,H)*(hot?1:.6));l.addColorStop(0,`rgba(255,240,170,${hot?.9:.7})`);l.addColorStop(.3,`rgba(255,214,110,${hot?.22:.16})`);l.addColorStop(1,'rgba(255,210,110,0)');g.save();g.globalCompositeOperation=this.low?'source-over':'screen';g.fillStyle=l;g.fillRect(0,0,W,H);g.restore();
      g.save();g.translate(x,y);g.rotate(Math.sin(t*.5)*.12+(this.calm?0:t*.05));this.cell(g,'sunny',0,0,w);g.restore();if(s!=='hot')this.clouds(g,W,H,t,s==='warm'?4:2,'white',.012,s==='warm'?1:.8,3);
      if(hot&&!this.low&&!this.calm){g.strokeStyle='rgba(255,250,225,.4)';g.lineWidth=q*.006;g.lineCap='round';for(let j=0;j<9;j++){const a=mod(t*.22+h(j),1),X=W*h(j,5),Y=H*(.98-a*.34);g.globalAlpha=Math.sin(a*Math.PI)*.8;g.beginPath();for(let m=0;m<=10;m++)g.lineTo(X+Math.sin(m*.9+t*3+j)*q*.008,Y-m*q*.011);g.stroke();}g.globalAlpha=1;}
    }else if(s==='raining'){this.clouds(g,W,H,t,6,'dark',.014,1.25,1);this.rain(g,W,H,t,false,.12);}
    else if(s==='stormy'){this.wash(g,W,H,'rgba(74,84,128,.62)');this.clouds(g,W,H,t,7,'dark',.05,1.35,2);if(this.bolt>0)this.lightning(g,W,H);this.rain(g,W,H,t,false,.5);}
    else if(s==='snowing'){this.clouds(g,W,H,t,5,'white',.01,1.1,4);this.snow(g,W,H,t,false);}
    else if(s==='cold'){this.wash(g,W,H,'rgba(168,205,255,.5)');for(let j=0;j<16;j++){const a=mod(t*.12+h(j),1);this.puff(g,W*(a*1.3-.15),H*(.72+h(j,2)*.2)+Math.sin(t+j)*q*.01,q*.09,q*.014,Math.sin(a*Math.PI)*.75);}}
    else if(s==='windy'){this.clouds(g,W,H,t,5,'white',.16,.95,5);this.gusts(g,W,H,t);this.leaves(g,W,H,t,false);}
    else if(s==='cloudy'){this.wash(g,W,H,'rgba(158,170,192,.6)');const l=g.createLinearGradient(0,0,0,H*.42);l.addColorStop(0,'rgba(164,178,198,.95)');l.addColorStop(.5,'rgba(176,188,205,.7)');l.addColorStop(1,'rgba(190,200,212,0)');g.fillStyle=l;g.fillRect(0,0,W,H*.42);this.clouds(g,W,H,t,6,'dark',.014,1.35,6);this.clouds(g,W,H,t,5,'white',.022,1.15,7);}
    else{this.wash(g,W,H,'rgba(176,190,205,.55)');const l=g.createLinearGradient(0,0,0,H);l.addColorStop(0,'rgba(226,234,241,.93)');l.addColorStop(.55,'rgba(226,234,241,.8)');l.addColorStop(1,'rgba(226,234,241,.25)');g.fillStyle=l;g.fillRect(0,0,W,H);this.mist(g,W,H,t,10,.5,.12,.8,1);}
  }
  /** Çocuğun önünden geçen kısmı */
  private front(g:G,s:Sky,W:number,H:number,t:number){
    if(s==='raining')this.rain(g,W,H,t,true,.12);else if(s==='stormy')this.rain(g,W,H,t,true,.5);else if(s==='snowing')this.snow(g,W,H,t,true);else if(s==='windy')this.leaves(g,W,H,t,true);else if(s==='foggy')this.mist(g,W,H,t,this.low?5:8,.42+this.fx.fog*.4,.62-this.fx.fog*.3,.38+this.fx.fog*.3,9);
  }
  private rain(g:G,W:number,H:number,t:number,near:boolean,wind:number){
    const q=Math.min(W,H*1.5),n=(near?46:110)*(this.low?.5:1),L=q*(near?.06:.034);g.lineCap='round';g.lineWidth=q*(near?.0034:.002);g.strokeStyle=near?'rgba(232,243,255,.75)':'rgba(214,230,250,.6)';g.beginPath();
    for(let i=0;i<n;i++){const v=(near?1.5:1.05)*(1+h(i,1)*.35),y=mod(h(i,2)+t*v,1)*(H+L*2)-L,x=mod(h(i,3)*W*1.6+y*wind,W*1.6)-W*.3;g.moveTo(x,y);g.lineTo(x+L*wind,y+L);}g.stroke();
    if(near)return;const lines=this.low?10:24;for(let i=0;i<lines;i++){const p=t*1.7+h(i,6),a=mod(p,1),k=Math.floor(p),r=q*.018*a;g.strokeStyle=`rgba(235,245,255,${(1-a)*.75})`;g.lineWidth=q*.0022;g.beginPath();g.ellipse(W*h(i*7+k,7),H*(.8+h(i*3+k,8)*.19),r,r*.32,0,0,TAU);g.stroke();}
  }
  private snow(g:G,W:number,H:number,t:number,near:boolean){
    const q=Math.min(W,H*1.5),n=(near?20:120)*(this.low?.45:1);for(let i=0;i<n;i++){const z=near?1:.35+h(i,1)*.45,r=q*(near?.014:.0095)*z,y=mod(h(i,2)+t*(near?.17:.1)*(.7+z*.5),1)*(H+r*4)-r*2,x=mod(h(i,3)*W*1.2+Math.sin(t*.9+i)*q*.02+t*q*.02*z,W*1.2)-W*.1;this.puff(g,x,y,r*1.25,r*1.25,near?.95:.92);}
  }
  private leaves(g:G,W:number,H:number,t:number,near:boolean){
    const q=Math.min(W,H*1.5),n=(near?9:20)*(this.low?.5:1);for(let i=0;i<n;i++){const a=mod(h(i,near?11:1)+t*(near?.3:.2)*(1+h(i,2)*.5),1),r=q*(near?.021:.013)*(1+h(i,3)*.5);g.save();g.translate(W*(a*1.3-.15),H*(.12+h(i,4)*.8)+Math.sin(t*2.2+i)*H*.035);g.rotate(t*(2+h(i,5)*3)+i);g.scale(1,.25+.75*Math.abs(Math.cos(t*4+i)));this.leaf(g,r,LEAF[i%4]);g.restore();}
  }
  private leaf(g:G,r:number,c:string){g.fillStyle=c;g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(0,-r*.95,r,0);g.quadraticCurveTo(0,r*.95,-r,0);g.fill();g.strokeStyle='rgba(110,50,20,.45)';g.lineWidth=r*.12;g.beginPath();g.moveTo(-r*.9,0);g.lineTo(r*.9,0);g.stroke();}
  private gusts(g:G,W:number,H:number,t:number){
    const q=Math.min(W,H*1.5);g.lineCap='round';g.lineWidth=q*.0075;g.strokeStyle='#fff';for(let i=0;i<5;i++){const a=mod(t*.42+h(i,1),1),x=W*(a*1.5-.35),y=H*(.24+i*.13+h(i+Math.floor(t*.42+h(i,1)),2)*.05),L=q*.22;g.globalAlpha=Math.sin(a*Math.PI)*.7;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+L*.4,y-q*.025,x+L*.7,y+q*.02,x+L,y);g.bezierCurveTo(x+L*1.22,y-q*.02,x+L*1.18,y-q*.075,x+L*1.03,y-q*.06);g.stroke();}g.globalAlpha=1;
  }
  private mist(g:G,W:number,H:number,t:number,n:number,a:number,y0:number,dy:number,seed:number){const q=Math.min(W,H*1.5);for(let i=0;i<n;i++){const w=q*(.3+h(i,seed)*.22),span=W+w*2;this.puff(g,mod(h(i,seed+1)*span+t*q*.03*(i%2?1:-.7),span)-w,H*(y0+(i+.5)/n*dy),w,w*.3,a);}}
  private lightning(g:G,W:number,H:number){
    const x0=W*this.boltAt,y1=H*.5;g.save();g.globalAlpha=Math.min(1,this.bolt*1.6);g.lineJoin='round';for(const [c,w] of [['rgba(255,240,170,.5)',.022],['#fffbe0',.008]] as const){g.strokeStyle=c;g.lineWidth=H*w;g.beginPath();g.moveTo(x0,H*.1);for(let i=1;i<=7;i++)g.lineTo(x0+(h(i,Math.round(this.boltAt*99))-.5)*H*.13+(i%2?1:-1)*H*.02,H*.1+(y1-H*.1)*i/7);g.stroke();}g.restore();
  }
  step(dt:number){for(const b of this.bits){b.age+=dt;if(b.age<0)continue;b.vy+=b.g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.rot+=b.vr*dt;if(b.kind==='puff'){b.vx*=Math.pow(.2,dt);b.vy*=Math.pow(.2,dt);}}this.bits=this.bits.filter(b=>b.age<b.life);this.bolt=Math.max(0,this.bolt-dt*2.2);this.flash=Math.max(0,this.flash-dt*2.4);}
  private both(W:number,H:number,f:(s:Sky)=>void){
    const g=this.g;f(this.sky);if(!this.next)return;const R=Math.hypot(Math.max(this.from.x,W-this.from.x),Math.max(this.from.y,H-this.from.y))*1.06*this.turn;if(R<1)return;g.save();g.beginPath();g.arc(this.from.x,this.from.y,R,0,TAU);g.clip();f(this.next);g.restore();
  }
  draw(k:Kid,t:number){
    const g=this.g,D=this.dpr,W=this.c.width/D,H=this.c.height/D;g.setTransform(D,0,0,D,0,0);g.globalAlpha=1;g.imageSmoothingQuality=this.low?'low':'high';this.both(W,H,s=>this.back(g,s,W,H,t));
    if(this.next&&this.turn<1){const R=Math.hypot(Math.max(this.from.x,W-this.from.x),Math.max(this.from.y,H-this.from.y))*1.06*this.turn,n=this.low?26:54;for(let i=0;i<n;i++){const a=i/n*TAU+t,x=this.from.x+Math.cos(a)*R,y=this.from.y+Math.sin(a)*R,r=Math.min(W,H)*(.06+.03*h(i));if(x>-r&&x<W+r&&y>-r&&y<H+r)this.puff(g,x,y,r,r,.8*(1-this.turn*.5));}}
    this.kid(g,k,t);this.both(W,H,s=>this.front(g,s,W,H,t));for(const b of this.bits)this.bit(g,b);g.globalAlpha=1;
    if(this.flash>.01){g.globalAlpha=this.flash*.55;g.fillStyle='#fffbe8';g.fillRect(0,0,W,H);g.globalAlpha=1;}
  }
  private kid(g:G,k:Kid,t:number){
    const {x:fx,y:fy,u}=this.foot,d=this.low?Math.min(this.dpr,1):this.dpr,f=this.fx,bw=Math.round(PAD[0]*2*u*d),bh=Math.round((PAD[1]+PAD[2])*u*d),x=fx+k.x*u+(k.shake?Math.sin(t*34)*.07*k.shake*u:0)+(k.cold>.3&&!k.ice?Math.sin(t*52)*.012*k.cold*u:0)+f.blow*Math.sin(t*9)*.05*u;
    g.save();g.globalAlpha=.42*(1-k.lift*.4);g.fillStyle='#22305c';g.filter='none';const l=g.createRadialGradient(0,0,0,0,0,1);l.addColorStop(0,'rgba(24,36,80,1)');l.addColorStop(.6,'rgba(24,36,80,.5)');l.addColorStop(1,'rgba(24,36,80,0)');g.fillStyle=l;g.translate(x+u*.1,fy);g.scale(u*1.35,u*.24);g.beginPath();g.arc(0,0,1,0,TAU);g.fill();g.restore();
    const b=this.body;if(b.width!==bw||b.height!==bh){b.width=bw;b.height=bh;}this.shared.low=this.low;this.shared.wind=.3+f.blow*4;const q=b.getContext('2d')!;q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-over';q.globalAlpha=1;q.clearRect(0,0,bw,bh);q.imageSmoothingQuality=this.low?'low':'high';q.setTransform(u*d,0,0,u*d,PAD[0]*u*d,PAD[1]*u*d);
    q.save();q.rotate(k.lean+f.blow*(.16+Math.sin(t*7)*.03));q.scale(1+k.squash,1-k.squash);this.paint.kid(q,k,t);q.restore();
    const tint=(c:string,a:number)=>{if(a<.02)return;q.globalCompositeOperation='source-atop';q.globalAlpha=a;q.fillStyle=c;q.fillRect(-9,-9,18,18);q.globalCompositeOperation='source-over';q.globalAlpha=1;};
    tint('#4f9bff',Math.max(k.cold*.14,k.ice*.42,f.wet*.2));tint('#ff5a2e',f.sweat*(.2+.05*Math.sin(t*5)));const now=this.next&&this.turn>.5?this.next:this.sky;tint('#2c3566',now==='stormy'?.26*(1-this.flash):0);
    g.drawImage(b,x-PAD[0]*u,fy-(PAD[1]+k.lift)*u,PAD[0]*2*u,(PAD[1]+PAD[2])*u);
    // ter ve yağmur damlaları
    const drops=(n:number,a:number,color:string,wide:number,top:number,len:number,speed:number)=>{for(let i=0;i<n;i++){const p=t*speed+h(i,21),m=mod(p,1),X=(h(i+Math.floor(p)*5,22)-.5)*wide,Y=top+m*len;g.globalAlpha=a*Math.min(1,m*6)*Math.min(1,(1-m)*4);this.drop(g,x+X*u,fy+(Y-k.lift)*u,u*.085,color);}g.globalAlpha=1;};
    if(f.sweat>.05)drops(9,f.sweat,'#7fd0ff',2.3,-3.9,1.7,.9);if(f.wet>.05)drops(16,f.wet,'#bfe2ff',3.1,-3.7,3.4,1.3);
    if(k.ice>.02){g.save();g.translate(x,fy);const z=.9+.1*k.ice;g.scale(u*.93*z,u*z*(.3+.7*Math.min(1,k.ice*1.3)));g.globalAlpha=Math.min(1,k.ice*2);this.paint.spr(g,'all','ice');g.restore();}
  }
  private drop(g:G,x:number,y:number,r:number,c:string){g.fillStyle=c;g.beginPath();g.moveTo(x,y-r*1.7);g.quadraticCurveTo(x+r*1.15,y,x,y+r*.75);g.quadraticCurveTo(x-r*1.15,y,x,y-r*1.7);g.fill();g.fillStyle='rgba(255,255,255,.85)';g.beginPath();g.arc(x-r*.22,y,r*.17,0,TAU);g.fill();}
  private bit(g:G,b:Bit){
    const q=b.age/b.life,r=b.r+b.grow*b.age;if(q<0||q>1)return;if(b.kind==='puff'){this.puff(g,b.x,b.y,r,r,(1-q)*.75*Math.min(1,q*8));return;}g.globalAlpha=Math.max(0,Math.min(1,(1-q)*2.2));g.fillStyle=b.color;
    if(b.kind==='dot'){g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.fill();return;}if(b.kind==='drop'){this.drop(g,b.x,b.y,r,b.color);return;}
    if(b.kind==='ring'){g.strokeStyle=b.color;g.lineWidth=Math.max(1,r*.14*(1-q));g.beginPath();g.arc(b.x,b.y,r,0,TAU);g.stroke();return;}
    g.save();g.translate(b.x,b.y);g.rotate(b.rot);
    if(b.kind==='star'){g.beginPath();for(let i=0;i<10;i++){const e=i*Math.PI/5,k=i%2?r*.48:r;g.lineTo(Math.sin(e)*k,-Math.cos(e)*k);}g.closePath();g.fill();}
    else if(b.kind==='shard'){g.beginPath();g.moveTo(-r,-r*.4);g.lineTo(r*.3,-r);g.lineTo(r,r*.5);g.lineTo(-r*.3,r*.8);g.closePath();g.fill();g.strokeStyle='rgba(255,255,255,.9)';g.lineWidth=r*.14;g.stroke();}
    else if(b.kind==='leaf'){g.scale(1,Math.abs(Math.cos(b.age*5+b.rot))*.8+.2);this.leaf(g,r,b.color);}
    else{const k=Math.abs(Math.cos(b.age*7+b.rot));g.fillRect(-r,-r*.5*k,r*2,r*k+1);}g.restore();
  }
}
