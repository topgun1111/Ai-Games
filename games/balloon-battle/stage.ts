/* Sahne: iki yarı ekran (yatayda yan yana, dikeyde karşılıklı), gökyüzü, balonlar ve patlamalar.
   Her balon türü ayrı bir canlandırma tarzıdır:
   rubber: pürüzsüz 3B, her karede hareket eder        paper: kâğıt stop motion, saniyede 8 kare, kendi çevresinde döner
   clay:   oyun hamuru, 7 kare, sıçrar ve yüzeyi titrer  ink:  elle çizilmiş çizgi film, 10 kare, zikzak yürür
   pixel:  eski oyun, ızgaraya oturur ve basamak basamak kayar   gold: folyo yıldız */
import {KINDS,lines,type Kind} from './rules';
type G=CanvasRenderingContext2D;
export type Pose='idle'|'shoot'|'win'|'sad';
export interface Ball{id:number;kind:Kind;en:string;/** Yarı ekrandaki yeri, css piksel */x:number;y:number;r:number;age:number;seed:number;push:number;/** Görünen yer: tarzın karesine göre basamaklı */px:number;py:number;tick:number;
  state:'up'|'held'|'off';/** Seçilince öne gelişi 0..1 */k:number;from:[number,number,number];/** Yanlışta kaçışı, saniye */off:number;gold?:boolean;/** Kelime levhasının yarı eni: kenarda kesilmesin */half?:number}
export interface Bit{kind:'shred'|'scrap'|'blob'|'pow'|'dash'|'px'|'star'|'ring'|'text'|'puff'|'paper'|'streak';x:number;y:number;vx:number;vy:number;g:number;r:number;rot:number;vr:number;age:number;life:number;color:string;fps:number;text?:string}
export interface Half{balls:Ball[];bits:Bit[];shots:{x:number;y:number;tx:number;ty:number;age:number}[];pose:Pose;/** Kahramanın zıplaması */hop:number;crown:boolean;wind:number;cursor:Ball|null;held:Ball|null;double:boolean}
const TAU=Math.PI*2,HERO=['hedgehog','cactus'] as const,FPS:Record<Kind,number>={rubber:0,paper:8,clay:7,ink:10,pixel:10,gold:8};
export const TINT:Record<Kind,string>={rubber:'#D3202A',paper:'#1F76C9',clay:'#2F8F36',ink:'#A86A00',pixel:'#7A35C9',gold:'#C27A00'};
const SKY={day:['#4FB0F2','#BFE6FF'],sunset:['#6A5BB5','#FFB27A'],night:['#141B4D','#4A4A96']} as const;
const tri=(v:number)=>Math.abs(((v%1)+1)%1*4-2)-1,back=(k:number)=>1+2.2*Math.pow(k-1,3)+1.2*Math.pow(k-1,2),canvas=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c;};
/** Mürekkep balon: iki çizgi gözü, sallanan bacakları olan eski çizgi film. Dört kare; her karede çizgi yeniden titrer. */
function inkFrames(){return [0,1,2,3].map(f=>{
  const c=canvas(330,430),g=c.getContext('2d')!,s=100;let n=f*37+5;const r=()=>{n=(n*16807)%2147483647;return n/2147483647-.5;};g.translate(165,160);g.scale(s,s);g.lineJoin=g.lineCap='round';
  const P=(m:number,dx=0,dy=0)=>{g.beginPath();const N=26,q:[number,number][]=[];for(let i=0;i<N;i++){const a=i/N*TAU,z=-Math.cos(a),d=Math.max(0,z);q.push([Math.sin(a)*(1-.17*d*d)*(1+r()*m)+dx,z*(1+.2*d)*(1+r()*m)+dy]);}for(let i=0;i<=N;i++){const a=q[i%N],b=q[(i+1)%N],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;if(i)g.quadraticCurveTo(a[0],a[1],x,y);else g.moveTo(x,y);}g.closePath();};
  const w=[.16,-.1,-.2,.08][f];g.strokeStyle='#1d1a22';g.lineWidth=.075;for(const q of [-1,1]){const a=q*w;g.beginPath();g.moveTo(q*.24,1.08);g.quadraticCurveTo(q*.34+a*.5,1.45,q*.22+a*1.7,1.78);g.stroke();g.fillStyle='#1d1a22';g.beginPath();g.ellipse(q*.22+a*1.7+q*.1,1.84,.2,.1,0,0,TAU);g.fill();}
  P(.02,.045,.04);g.fillStyle='#FFC52E';g.fill();P(.02,-.06,-.07);g.save();g.clip();g.fillStyle='#FFE27A';g.fillRect(-2,-2,3.6,2.7);g.strokeStyle='#E08A12';g.lineWidth=.04;for(let i=0;i<9;i++){const x=.3+i*.1+r()*.04;g.beginPath();g.moveTo(x,1.1);g.lineTo(x+.42,.45-i*.1);g.stroke();}g.restore();
  P(.028);g.strokeStyle='#1d1a22';g.lineWidth=.08;g.stroke();g.beginPath();g.moveTo(-.14,1.33);g.lineTo(0,1.17);g.lineTo(.15,1.32);g.closePath();g.fillStyle='#FFC52E';g.fill();g.stroke();
  for(const q of [-1,1]){g.beginPath();g.ellipse(q*.2,-.56,.15,.22,0,0,TAU);g.fillStyle='#fff';g.fill();g.lineWidth=.05;g.stroke();g.beginPath();g.moveTo(q*.2+.02,-.5);g.arc(q*.2+.02,-.5,.12,-.9,4.6);g.closePath();g.fillStyle='#1d1a22';g.fill();}
  g.strokeStyle='#fff';g.lineWidth=.1;g.beginPath();g.arc(0,0,.8,3.5,4.0);g.stroke();return c;});}
/** Piksel balon: 19x25 kare; iki karede parıltısı kayar. */
function pixelFrames(){return [0,1].map(f=>{
  const c=canvas(19,25),g=c.getContext('2d')!,put=(x:number,y:number,k:string)=>{g.fillStyle=k;g.fillRect(x,y,1,1);},inside=(x:number,y:number)=>{const u=(x-9)/8.7,v=(y-9)/(y>9?11:8.8);return u*u*(1+.35*Math.max(0,v)**2)+v*v<=1;};
  for(let y=0;y<22;y++)for(let x=0;x<19;x++)if(inside(x,y)){const edge=!inside(x-1,y)||!inside(x+1,y)||!inside(x,y-1)||!inside(x,y+1),l=(x-6)*.8+(y-6);put(x,y,edge?'#3A1470':l>13||(l>10&&(x+y)%2)?'#7A35C9':l>4||(l>1&&(x+y)%2)?'#9B55EA':'#B77BFA');}
  for(const [x,y] of f?[[5,4],[6,4],[4,5],[5,5],[4,6]]:[[4,5],[4,6],[5,5],[5,6],[4,7],[6,3]])put(x,y,'#fff');for(const [x,y] of [[9,20],[8,21],[9,21],[10,21],[7,22],[8,22],[9,22],[10,22],[11,22]])put(x,y,y===22?'#3A1470':'#7A35C9');return c;});}
export class Stage{
  private g:G;private img=new Map<string,HTMLImageElement>();private bg:{sky:HTMLCanvasElement;land:HTMLCanvasElement;y:number}[]=[];dpr=1;low=false;W=0;H=0;/** Dikey ekran: oyuncular karşılıklı oturur, üst yarı ters durur */facing=false;w=0;h=0;place:keyof typeof SKY='day';halves:Half[];
  /** Yatay ekranda ortada duran altın yıldız */gold:Ball|null=null;private ink=inkFrames();private pixel=pixelFrames();private widths=new Map<string,number>();font='Andika,Verdana,sans-serif';
  constructor(readonly c:HTMLCanvasElement,private files:Record<string,string>,private art:Record<string,number[]>){this.g=c.getContext('2d',{alpha:false})!;const half=():Half=>({balls:[],bits:[],shots:[],pose:'idle',hop:0,crown:false,wind:0,cursor:null,held:null,double:false});this.halves=[half(),half()];}
  async load(names:readonly string[],step:(k:number)=>void=()=>{}){let n=0;await Promise.all(names.map(async name=>{if(!this.img.has(name)){const i=new Image();i.src=this.files[name];await new Promise<void>((ok,no)=>{i.onload=()=>ok();i.onerror=()=>no(Error('image '+name));if(i.complete&&i.naturalWidth)ok();});await i.decode?.().catch(()=>{});this.img.set(name,i);}step(++n/names.length);}));}
  size(W:number,H:number,dpr:number,facing:boolean){this.W=W;this.H=H;this.facing=facing;this.w=this.facing?W:W/2;this.h=this.facing?H/2:H;this.dpr=dpr;const a=Math.round(W*dpr),b=Math.round(H*dpr);if(this.c.width!==a||this.c.height!==b){this.c.width=a;this.c.height=b;}this.paint();}
  /** Ekrandaki noktanın hangi yarıda ve orada nerede olduğu */
  local(x:number,y:number):{side:0|1;x:number;y:number}{if(this.facing)return y>this.H/2?{side:0,x,y:y-this.H/2}:{side:1,x:this.W-x,y:this.H/2-y};return x<this.W/2?{side:0,x,y}:{side:1,x:x-this.W/2,y};}
  screen(side:number,x:number,y:number){return this.facing?side?{x:this.W-x,y:this.H/2-y}:{x,y:y+this.H/2}:{x:x+side*this.W/2,y};}
  get U(){return Math.min(this.w,this.h*1.05);}
  /** Kahramanın birimi ve ayağının yeri; dış köşededir */
  hero(side:number){const s=Math.min(this.w,this.h),u=s*(s<520?.083:.098),x=u*1.5;return{u,x:!this.facing&&side?this.w-x:x,y:this.h-u*.12};}
  heldAt():[number,number,number]{return[this.w/2,this.h*.42,this.U*.2];}
  goldAt():[number,number,number]{return this.facing?[this.w/2,this.h*.3,this.U*.17]:[this.W/2,this.H*.4,this.U*.17];}
  /** Gökyüzü ve yer, yarı ekranın ölçüsünde bir kez boyanır */
  paint(){
    const d=this.dpr,w=this.w,h=this.h;this.bg=(['meadow','desert'] as const).map((n,i)=>{
      const sky=canvas(w*d*.5,h*d*.5),g=sky.getContext('2d')!,q=g.createLinearGradient(0,0,0,sky.height*.8),[a,b]=SKY[this.place];q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,sky.width,sky.height);
      const S=sky.width,sx=S*(i?.76:.24),sy=sky.height*(this.place==='sunset'?.42:.2),r=S*.075;
      if(this.place==='night'){let n=i*77+9;const R=()=>{n=(n*16807)%2147483647;return n/2147483647;};g.fillStyle='#fff';for(let k=0;k<70;k++){g.globalAlpha=.3+R()*.7;g.beginPath();g.arc(R()*S,R()*sky.height*.6,S*.0013*(1+R()*2.2),0,TAU);g.fill();}g.globalAlpha=1;}
      const o=g.createRadialGradient(sx,sy,r*.5,sx,sy,r*4.5);o.addColorStop(0,this.place==='night'?'rgba(220,228,255,.5)':'rgba(255,240,190,.75)');o.addColorStop(1,'rgba(255,240,190,0)');g.fillStyle=o;g.fillRect(0,0,S,sky.height);g.fillStyle=this.place==='night'?'#F3F0DC':this.place==='sunset'?'#FFE09A':'#FFF3B8';g.beginPath();g.arc(sx,sy,r,0,TAU);g.fill();
      const im=this.img.get(`${n}-${this.place}`),L=im?im.naturalHeight/im.naturalWidth*w:h*.6,y=Math.max(h-L,h*.36),land=canvas(w*d,(h-y)*d);if(im){const p=land.getContext('2d')!;p.imageSmoothingQuality='high';p.drawImage(im,0,0,land.width,L*d);}
      return{sky,land,y};});
  }
  private spr(g:G,n:string){const m=this.art[n],i=this.img.get('sprites');if(!m||!i)return;const k=1/m[4];g.drawImage(i,m[0],m[1],m[2],m[3],-m[5]*k,-m[6]*k,m[2]*k,m[3]*k);}
  /** Balonun tarzına göre salınımı ve kare hızı; dokunma da görünen yere bakar */
  move(b:Ball){
    const a=b.age,s=b.seed,f=FPS[b.kind],t=f?Math.floor(a*f):-1;if(f&&t===b.tick)return;b.tick=t;let x=b.x,y=b.y;
    if(b.state==='up'){if(b.kind==='rubber')x+=Math.sin(a*.9+s)*b.r*.32;else if(b.kind==='paper')x+=Math.sin(a*1.5+s)*b.r*.36;else if(b.kind==='clay')y-=Math.abs(Math.sin(a*2.5+s))*b.r*.26;else if(b.kind==='ink')x+=tri(a*.42+s)*b.r*.75;else if(b.kind==='pixel'){x+=Math.max(-1,Math.min(1,Math.sin(a*1.4+s)*3))*b.r*1.1;const q=b.r/9;x=Math.round(x/q)*q;y=Math.round(y/q)*q;}
      const m=Math.min(this.w/2,Math.max(b.r*1.02,(b.half??0)+4));x=Math.max(m,Math.min(this.w-m,x));}
    b.px=x;b.py=y;
  }
  private skin(g:G,b:Ball,r:number){
    const a=b.age,k=b.kind,q=FPS[k]?Math.floor(a*FPS[k])/FPS[k]:a,s=b.seed,n=Math.floor(a*8);g.save();
    if(k==='rubber'){g.rotate(Math.sin(a*1.3+s)*.07);const z=Math.sin(a*2.7+s)*.022;g.scale(r*(1+z),r*(1-z));this.spr(g,'rubber');}
    else if(k==='paper'){g.rotate(Math.sin(q*1.7+s)*.12+(n%2?.012:-.012));g.scale(r,r);this.spr(g,'paper'+n%6);}
    else if(k==='clay'){const z=Math.cos(q*5+s*2)*.06;g.rotate(Math.sin(q*2.5+s)*.09);g.scale(r*(1+z),r*(1-z));this.spr(g,'clay'+(n*3+Math.floor(s))%4);}
    else if(k==='ink'){const u=r/100;g.rotate(Math.sin(q*4+s)*.1);g.drawImage(this.ink[n%4],-165*u,-160*u,330*u,430*u);}
    else if(k==='pixel'){const u=r/9;g.imageSmoothingEnabled=false;g.drawImage(this.pixel[Math.floor(a*3)%2],-9.5*u,-9.5*u,19*u,25*u);}
    else{const t=[0,1,2,3,4,3,2,1][n%8],z=1+.03*Math.sin(a*5);g.scale(r*z,r*z);this.spr(g,'star'+t);}
    g.restore();
  }
  private measure(g:G,t:string){let w=this.widths.get(t);if(w===undefined){g.font=`700 100px ${this.font}`;w=g.measureText(t).width/100;if(document.fonts.status==='loaded')this.widths.set(t,w);}return w;}
  /** Kelimenin levhası: tarzı balonunki gibi, yazısı hep aynı ve okunaklı */
  private plate(g:G,b:Ball,r:number,big:boolean){
    if(!b.en)return;const L=lines(b.en),wide=Math.max(...L.map(t=>this.measure(g,t)));let f=Math.max(r*(big?.5:.46),this.U*.04,15);f=Math.min(f,Math.max(14,r*2.35/wide));const w=wide*f+f*.8;if(!big)b.half=w/2+(b.kind==='paper'?f*.55:f*.1);const h=f*(1.16*L.length+.22),x=-w/2,y=-h/2+r*.08,k=b.kind;
    g.save();g.lineJoin='round';g.lineWidth=Math.max(2,f*.1);g.strokeStyle=TINT[k];g.fillStyle='#fffdf4';g.beginPath();
    if(k==='pixel'){const c=g.lineWidth;g.rect(x+c,y,w-2*c,h);g.rect(x,y+c,w,h-2*c);g.fill();g.fillStyle=TINT[k];g.fillRect(x+c,y-c,w-2*c,c);g.fillRect(x+c,y+h,w-2*c,c);g.fillRect(x-c,y+c,c,h-2*c);g.fillRect(x+w,y+c,c,h-2*c);}
    else if(k==='paper'){const c=h*.22;g.moveTo(x-c,y);g.lineTo(x+w+c,y);g.lineTo(x+w,y+h/2);g.lineTo(x+w+c,y+h);g.lineTo(x-c,y+h);g.lineTo(x,y+h/2);g.closePath();g.fill();g.stroke();}
    else if(k==='ink'){const j=Math.floor(b.age*8)%4,o=[.03,-.03,.02,-.02][j]*f;g.strokeStyle='#1d1a22';g.moveTo(x+o,y-o);g.lineTo(x+w-o,y+o);g.lineTo(x+w+o,y+h-o);g.lineTo(x-o,y+h+o);g.closePath();g.fill();g.stroke();}
    else{const c=k==='clay'?h*.42:h*.5;g.moveTo(x+c,y);g.arcTo(x+w,y,x+w,y+h,c);g.arcTo(x+w,y+h,x,y+h,c);g.arcTo(x,y+h,x,y,c);g.arcTo(x,y,x+w,y,c);g.closePath();g.fill();g.stroke();}
    g.fillStyle='#1c2440';g.font=`700 ${f}px ${this.font}`;g.textAlign='center';g.textBaseline='middle';L.forEach((t,i)=>g.fillText(t,0,y+h/2+(i-(L.length-1)/2)*f*1.16+f*.04));g.restore();
  }
  private tag(g:G,b:Ball,r:number,double:boolean){
    if(!b.en)return;const f=Math.max(12,r*.32),t=String(KINDS[b.kind].points*(double?2:1)),y=r*(b.kind==='gold'?1.22:b.kind==='ink'?2.02:1.62),a=Math.sin(b.age*1.6+b.seed)*r*.05;g.save();if(b.kind!=='gold'&&b.kind!=='ink'){g.strokeStyle='#fffbe8';g.lineWidth=Math.max(1.5,r*.03);g.beginPath();g.moveTo(0,r*1.2);g.quadraticCurveTo(-a*2,r*1.35,a,y-f*.5);g.stroke();}
    g.font=`400 ${f}px Titan,${this.font}`;const w=f*(t.length*.62+.75),h=f*1.36;g.fillStyle=double?'#FFD23F':'#fff';g.strokeStyle=TINT[b.kind];g.lineWidth=Math.max(2,f*.14);g.beginPath();const c=b.kind==='pixel'?0:h/2;g.moveTo(a-w/2+c,y-h/2);g.arcTo(a+w/2,y-h/2,a+w/2,y+h/2,c);g.arcTo(a+w/2,y+h/2,a-w/2,y+h/2,c);g.arcTo(a-w/2,y+h/2,a-w/2,y-h/2,c);g.arcTo(a-w/2,y-h/2,a+w/2,y-h/2,c);g.closePath();g.fill();g.stroke();
    g.fillStyle=TINT[b.kind];g.textAlign='center';g.textBaseline='middle';g.fillText(t,a,y+f*.06);g.restore();
  }
  private ball(g:G,b:Ball,H:Half){
    if(b.state==='off'){const f=FPS[b.kind],t=f?Math.floor(b.off*f)/f:b.off,k=Math.max(.12,1-t*.75),R=this.U*.24*t**.7,a=b.seed*9+t*9;g.save();g.translate(b.px+Math.cos(a)*R,b.py+Math.sin(a*1.3)*R*.8-this.h*.42*t*t);g.rotate(a+2);const r=b.r*k;g.scale(1+.12*Math.sin(t*40),1);this.skin(g,b,r);g.restore();return;}
    if(b.state==='held'){const [x,y,r]=this.heldAt(),k=back(b.k),X=b.from[0]+(x-b.from[0])*k,Y=b.from[1]+(y-b.from[1])*k,R=b.from[2]+(r-b.from[2])*k;g.save();g.translate(X,Y);g.globalAlpha=.55;const o=g.createRadialGradient(0,0,R*.6,0,0,R*1.9);o.addColorStop(0,'rgba(255,255,230,.95)');o.addColorStop(1,'rgba(255,255,230,0)');g.fillStyle=o;g.fillRect(-R*2,-R*2,R*4,R*4);g.globalAlpha=1;this.skin(g,b,R);this.plate(g,b,R,true);this.tag(g,b,R,H.double);g.restore();return;}
    g.save();g.translate(b.px,b.py);if(H.cursor===b){g.strokeStyle='#fff';g.lineWidth=Math.max(4,b.r*.1);g.setLineDash([b.r*.3,b.r*.2]);g.lineDashOffset=-b.age*b.r;g.beginPath();g.arc(0,0,b.r*1.28,0,TAU);g.stroke();g.setLineDash([]);}
    if(H.held)g.globalAlpha=.45;this.skin(g,b,b.r);this.plate(g,b,b.r,false);this.tag(g,b,b.r,H.double);g.restore();
  }
  private bit(g:G,b:Bit){
    const a=b.fps?Math.floor(b.age*b.fps)/b.fps:b.age,k=b.age/b.life;let x=b.x+b.vx*a,y=b.y+b.vy*a+.5*b.g*a*a;const r=b.r;g.save();g.globalAlpha=k>.75?Math.max(0,(1-k)*4):1;
    if(b.kind==='px'){x=Math.round(x/r)*r;y=Math.round(y/r)*r;g.fillStyle=b.color;g.fillRect(x-r/2,y-r/2,r+.5,r+.5);g.restore();return;}
    g.translate(x,y);g.rotate(b.rot+b.vr*a);g.fillStyle=b.color;g.strokeStyle=b.color;g.lineCap='round';g.lineJoin='round';
    switch(b.kind){
      case'shred':{const c=Math.cos(a*9)*.6;g.beginPath();g.moveTo(-r*1.2,0);g.quadraticCurveTo(-r*.2,-r*(.9+c),r*1.3,-r*.35);g.quadraticCurveTo(r*.5,r*.1,r*.7,r*.75);g.quadraticCurveTo(-r*.2,r*(.2-c),-r*1.2,0);g.fill();break;}
      case'scrap':case'paper':g.scale(1,Math.cos(a*7+b.rot*3)||.05);g.beginPath();g.moveTo(-r,-r*.6);g.lineTo(r*.8,-r*.75);g.lineTo(r,r*.6);g.lineTo(-r*.8,r*.7);g.closePath();g.fill();break;
      case'blob':{const z=1+Math.min(.28,Math.hypot(b.vx,b.vy+b.g*a)/this.U*.2);g.rotate(-b.rot-b.vr*a+Math.atan2(b.vy+b.g*a,b.vx));g.beginPath();g.ellipse(0,0,r*z,r/z,0,0,TAU);g.fill();break;}
      case'pow':{const j=Math.floor(b.age*10),z=r*Math.min(1,.55+j*.22);g.rotate([0,.09,-.07,.05][j%4]);g.beginPath();for(let i=0;i<22;i++){const e=i/22*TAU,q=z*(i%2?.66:1.02+.16*Math.sin(i*5+j));g.lineTo(Math.cos(e)*q*1.18,Math.sin(e)*q);}g.closePath();g.fillStyle='#FFE27A';g.fill();g.strokeStyle='#1d1a22';g.lineWidth=r*.055;g.stroke();g.fillStyle='#E5352D';g.font=`400 ${z*.62}px Titan,${this.font}`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=z*.12;g.strokeText('POP!',0,0);g.fillText('POP!',0,0);break;}
      case'dash':g.lineWidth=r*.16;g.beginPath();g.moveTo(-r,0);g.lineTo(r,0);g.stroke();break;
      case'star':g.beginPath();for(let i=0;i<10;i++){const e=i/10*TAU,q=i%2?r*.45:r;g.lineTo(Math.cos(e)*q,Math.sin(e)*q);}g.closePath();g.fill();break;
      case'ring':g.globalAlpha=(1-k)*.9;g.lineWidth=r*.16*(1-k)+1;g.beginPath();g.arc(0,0,r*(.3+k),0,TAU);g.stroke();break;
      case'puff':g.globalAlpha=(1-k)*.8;g.beginPath();g.arc(0,0,r*(.5+k*.7),0,TAU);g.fill();break;
      case'streak':g.globalAlpha=.75*Math.sin(Math.min(1,k)*Math.PI);g.lineWidth=Math.max(2,r*.045);g.beginPath();g.moveTo(-r,0);g.quadraticCurveTo(0,-r*.16,r,0);g.stroke();break;
      case'text':{const z=r*(k<.12?.5+k*4.6:1);g.font=`400 ${z}px Titan,${this.font}`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=z*.22;g.strokeStyle='#fff';g.strokeText(b.text!,0,0);g.fillText(b.text!,0,0);}
    }
    g.restore();
  }
  private person(g:G,side:number,H:Half,t:number){
    const q=this.hero(side),jump=H.pose==='win'?Math.abs(Math.sin(t*7))*.35:0;g.save();g.translate(q.x,q.y);g.fillStyle='rgba(20,30,60,.28)';g.beginPath();g.ellipse(0,0,q.u*1.05,q.u*.17,0,0,TAU);g.fill();
    const z=H.pose==='shoot'?1+.12*Math.sin(Math.min(1,H.hop)*Math.PI):1+Math.sin(t*2.6+side)*.012;g.translate(0,-(jump+(H.pose==='shoot'?.25*Math.sin(Math.min(1,H.hop)*Math.PI):0))*q.u);g.scale(q.u/Math.sqrt(z),q.u*z);if(this.facing&&side)g.scale(-1,1);this.spr(g,HERO[side]+'_'+H.pose);
    if(H.crown){g.translate(0,(side?-3.06:-2.62)+Math.sin(t*3)*.05);g.rotate(Math.sin(t*2)*.05);g.fillStyle='#FFD23F';g.strokeStyle='#9A5B00';g.lineWidth=.06;g.lineJoin='round';g.beginPath();g.moveTo(-.48,.22);g.lineTo(-.58,-.38);g.lineTo(-.27,-.08);g.lineTo(0,-.52);g.lineTo(.27,-.08);g.lineTo(.58,-.38);g.lineTo(.48,.22);g.closePath();g.fill();g.stroke();for(const [x,c] of [[-.24,'#E5352D'],[0,'#2B7FE0'],[.24,'#2F9E44']] as const){g.fillStyle=c;g.beginPath();g.arc(x,.08,.075,0,TAU);g.fill();}}
    g.restore();
  }
  draw(t:number){
    const g=this.g,d=this.dpr;
    for(const i of [0,1] as const){
      const H=this.halves[i],B=this.bg[i],w=this.w,h=this.h;g.setTransform(d,0,0,d,0,0);g.save();if(this.facing){if(i){g.translate(this.W,this.H/2);g.rotate(Math.PI);}else g.translate(0,this.H/2);}else g.translate(i*w,0);g.beginPath();g.rect(0,0,w,h);g.clip();
      g.drawImage(B.sky,0,0,w,h);
      if(!this.low&&this.place!=='night')for(let k=0;k<3;k++){const u=w*(.075+.02*k),x=((t*w*(.006+.003*k)+w*(.2+k*.45)+i*w*.3)%(w*1.5))-w*.25;g.save();g.globalAlpha=this.place==='sunset'?.7:.95;g.translate(x,h*(.13+.12*((k*2+i)%3)));g.scale(u,u);this.spr(g,'cloud');g.restore();}
      g.drawImage(B.land,0,B.y,w,h-B.y);
      for(const b of H.balls)if(b!==H.held&&!(b.gold&&!this.facing))this.ball(g,b,H);
      if(H.wind>0){const u=this.U*.1,k=Math.min(1,H.wind*2,(3.6-H.wind)*3),m=i&&!this.facing?1:-1;g.save();g.translate(m>0?-u*1.9+k*u*3.2:w+u*1.9-k*u*3.2,h*.3+Math.sin(t*6)*u*.2);g.scale(u*m*(1+.05*Math.sin(t*20)),u);this.spr(g,'wind');g.restore();}
      this.person(g,i,H,t);if(H.held)this.ball(g,H.held,H);
      for(const s of H.shots){const k=Math.min(1,s.age/.16),x=s.x+(s.tx-s.x)*k,y=s.y+(s.ty-s.y)*k,L=this.U*.05;g.save();g.translate(x,y);g.rotate(Math.atan2(s.ty-s.y,s.tx-s.x));g.fillStyle='#fff7dc';g.strokeStyle='#4a2c18';g.lineWidth=Math.max(1.5,L*.08);g.beginPath();g.moveTo(L,0);g.lineTo(-L,-L*.2);g.lineTo(-L,L*.2);g.closePath();g.fill();g.stroke();g.restore();}
      for(const b of H.bits)this.bit(g,b);g.restore();
    }
    g.setTransform(d,0,0,d,0,0);const s=Math.max(5,this.U*.012);g.fillStyle='#fff';if(this.facing)g.fillRect(0,this.H/2-s/2,this.W,s);else g.fillRect(this.W/2-s/2,0,s,this.H);
    if(this.gold&&!this.facing){const b=this.gold,[x,y,r]=this.goldAt();g.save();g.translate(x,y);g.globalAlpha=.8;const o=g.createRadialGradient(0,0,r*.5,0,0,r*2);o.addColorStop(0,'rgba(255,240,160,.95)');o.addColorStop(1,'rgba(255,240,160,0)');g.fillStyle=o;g.rotate(t*.5);for(let i=0;i<12;i++){g.rotate(TAU/12);g.beginPath();g.moveTo(0,0);g.lineTo(r*2,-r*.27);g.lineTo(r*2,r*.27);g.fill();}g.restore();g.save();g.translate(x,y);this.skin(g,b,r*Math.min(1,b.age*3));this.plate(g,b,r*1.05,false);this.tag(g,b,r,this.halves[0].double);g.restore();}
  }
  /** Girişteki puan tablosu için tek balon */
  sample(c:HTMLCanvasElement,kind:Kind,t:number){const g=c.getContext('2d')!,b={kind,age:t,seed:1,en:'',state:'up'} as Ball,r=c.width*.36*(kind==='gold'?1:.62+.38*KINDS[kind].size);g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,c.width,c.height);g.translate(c.width/2,c.height*.46-(kind==='ink'?c.height*.06:0));this.skin(g,b,r);}
  /** Zamanı gelen parçaları siler */
  step(dt:number){for(const H of this.halves){for(const b of H.bits)b.age+=dt;H.bits=H.bits.filter(b=>b.age<b.life);for(const s of H.shots)s.age+=dt;H.shots=H.shots.filter(s=>s.age<.17);H.hop=Math.min(1,H.hop+dt*2.6);H.wind=Math.max(0,H.wind-dt);}}
  add(side:number,b:Partial<Bit>&Pick<Bit,'kind'|'x'|'y'>){const l=this.halves[side].bits;if(l.length<(this.low?70:190))l.push({vx:0,vy:0,g:0,r:8,rot:0,vr:0,age:0,life:1,color:'#fff',fps:0,...b});}
  /** Her tür kendi tarzında patlar */
  pop(side:number,kind:Kind,x:number,y:number,r:number,calm:boolean){
    const R=(a:number,b:number)=>a+Math.random()*(b-a),each=(n:number,f:(a:number,v:number)=>Partial<Bit>&Pick<Bit,'kind'>)=>{const N=calm?Math.ceil(n/4):this.low?Math.ceil(n/2):n;for(let i=0;i<N;i++){const a=R(0,TAU),v=R(1.2,5)*r;this.add(side,{x:x+Math.cos(a)*r*.5,y:y+Math.sin(a)*r*.5,vx:Math.cos(a)*v,vy:Math.sin(a)*v,rot:a,...f(a,v)});}};
    if(kind==='rubber'){this.add(side,{kind:'puff',x,y,r:r*1.2,life:.28});each(18,()=>({kind:'shred',g:r*13,r:R(.1,.24)*r,vr:R(-9,9),life:R(.7,1.1),color:Math.random()<.7?'#E3262E':'#FF6B6B'}));}
    else if(kind==='paper')each(34,(a,v)=>({kind:'scrap',vx:Math.cos(a)*v*.55,vy:Math.sin(a)*v*.4-r,g:r*2.6,r:R(.08,.17)*r,vr:R(-3,3),life:R(1.2,2.1),fps:8,color:['#2B8BE0','#EAF6FF','#1F6FBE','#FFC93C'][Math.floor(R(0,4))]}));
    else if(kind==='clay')each(20,()=>({kind:'blob',g:r*9,r:R(.09,.27)*r,life:R(.8,1.3),fps:8,color:Math.random()<.6?'#46B84A':'#2F8F36'}));
    else if(kind==='ink'){this.add(side,{kind:'pow',x,y,r:r*1.25,life:.75});each(10,(a,v)=>({kind:'dash',x:x+Math.cos(a)*r*1.5,y:y+Math.sin(a)*r*1.4,vx:Math.cos(a)*v*.4,vy:Math.sin(a)*v*.4,r:r*.22,life:.5,fps:10,color:'#1d1a22'}));}
    else if(kind==='pixel')each(46,(a,v)=>({kind:'px',vx:Math.cos(a)*v*.8,vy:Math.sin(a)*v*.8-r,g:r*7,r:r/7,life:R(.7,1.2),fps:12,color:['#9B55EA','#7A35C9','#B77BFA','#fff','#3A1470'][Math.floor(R(0,5))]}));
    else{this.add(side,{kind:'ring',x,y,r:r*2.6,life:.6,color:'#FFE27A'});each(34,()=>({kind:'star',g:r*6,r:R(.1,.26)*r,vr:R(-7,7),life:R(1,1.7),color:['#FFD23F','#FFF0A8','#FFA62B'][Math.floor(R(0,3))]}));}
    if(kind!=='ink'&&kind!=='pixel')this.add(side,{kind:'ring',x,y,r:r*1.5,life:.35});
  }
}
