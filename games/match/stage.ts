/** Arka (balıklar) ve ön (kabarcık, parıltı) çizim katmanları. Yavaş cihazda kendini hafifletir. */
import {calm} from './view';
import clown from './img/fish-clown.webp';import tang from './img/fish-tang.webp';import angel from './img/fish-angel.webp';
/** low: küçük resimler, efekt yok. medium: büyük resimler, az efekt. high: hepsi. */
export type Quality='low'|'medium'|'high';
const LEVELS:Quality[]=['low','medium','high'];
interface Bubble{x:number;y:number;r:number;v:number;p:number}
interface Spark{x:number;y:number;vx:number;vy:number;t:number;life:number;r:number;hue:string}
interface Fish{img:HTMLImageElement;x:number;y:number;v:number;s:number;p:number}
const KINDS=[clown,tang,angel];

export class Stage{
  private bubbles:Bubble[]=[];private sparks:Spark[]=[];private fish:Fish[]=[];
  private w=0;private h=0;private dpr=1;private last=0;private times:number[]=[];private spent=0;private dot:HTMLCanvasElement;private images:HTMLImageElement[];
  quality:Quality='high';
  /** Otomatik: cihaz sürekli yavaşsa bir basamak iner. */
  auto=true;private next=2;
  private get lite(){return this.quality==='low';}
  constructor(private back:HTMLCanvasElement,private front:HTMLCanvasElement,private onchange:(q:Quality)=>void){
    this.dot=this.bubbleSprite();
    this.images=KINDS.map(src=>{const i=new Image();i.src=src;return i;});
    this.resize();addEventListener('resize',()=>this.resize());
    document.addEventListener('visibilitychange',()=>{this.last=0;this.times=[];this.spent=0;}); // arka plandan dönünce yavaş sanılmasın
    requestAnimationFrame(t=>this.tick(t));
  }
  private bubbleSprite(){
    const c=document.createElement('canvas'),S=c.width=c.height=64,g=c.getContext('2d')!,r=g.createRadialGradient(32,32,18,32,32,30);
    r.addColorStop(0,'rgba(220,250,255,.04)');r.addColorStop(.82,'rgba(210,248,255,.28)');r.addColorStop(1,'rgba(235,255,255,.75)');
    g.fillStyle=r;g.beginPath();g.arc(S/2,S/2,30,0,7);g.fill();
    g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.ellipse(22,20,7,4.5,-.7,0,7);g.fill();
    g.fillStyle='rgba(255,255,255,.4)';g.beginPath();g.arc(43,45,3,0,7);g.fill();return c;
  }
  set(q:Quality,auto:boolean){this.quality=q;this.auto=auto;this.times=[];this.spent=0;this.resize();}
  resize(){
    this.dpr=Math.min(devicePixelRatio||1,{low:1,medium:1.25,high:2}[this.quality]);this.w=innerWidth;this.h=innerHeight;
    for(const c of [this.back,this.front]){c.width=Math.round(this.w*this.dpr);c.height=Math.round(this.h*this.dpr);}
  }
  burst(x:number,y:number,n=9,size=1){
    if(calm())return;
    for(let i=0;i<(this.lite?n>>1:n);i++)this.bubbles.push({x:x+(Math.random()-.5)*46*size,y:y+(Math.random()-.5)*16*size,r:(2+Math.random()**2*9)*size,v:70+Math.random()*110,p:Math.random()*7});
  }
  sparkle(x:number,y:number,n=22,hues=['#fff7d6','#ffd873','#ffffff']){
    if(calm())return;
    for(let i=0;i<(this.lite?n>>1:n);i++){const a=Math.random()*6.28,v=40+Math.random()*190;this.sparks.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-40,t:0,life:.5+Math.random()*.6,r:3+Math.random()*7,hue:hues[i%hues.length]});}
  }
  private tick(now:number){
    requestAnimationFrame(t=>this.tick(t));
    const raw=(now-this.last)/1000,dt=Math.min(.05,raw),first=!this.last;this.last=now;
    if(document.hidden||first)return;
    if(this.auto&&!this.lite){ // Sürekli yavaşsa bir basamak in: 90 karede ya da çok yavaş tahtada 3 saniyede karar verir.
      this.times.push(raw);this.spent+=raw;
      if(this.times.length>=90||this.spent>3&&this.times.length>4){
        const m=[...this.times].sort((a,b)=>a-b)[this.times.length>>1];this.times=[];this.spent=0;
        if(m>.029){this.set(LEVELS[LEVELS.indexOf(this.quality)-1],true);this.onchange(this.quality);}
      }
    }
    if(raw>.5)return;
    if(calm())return;
    this.drawBack(now/1000,dt);this.drawFront(now/1000,dt);
  }
  private drawBack(t:number,dt:number){
    const g=this.back.getContext('2d')!;g.setTransform(this.dpr,0,0,this.dpr,0,0);g.clearRect(0,0,this.w,this.h);
    if((this.next-=dt)<0&&this.fish.length<{low:1,medium:3,high:6}[this.quality]){
      this.next=3+Math.random()*5;const dir=Math.random()<.5?1:-1,k=Math.floor(Math.random()*3),y=this.h*(.06+Math.random()*.8),near=.5+y/this.h;
      const s=Math.min(this.w,this.h)*.085*near*(.8+Math.random()*.5),n=Math.random()<.35&&!this.lite?3:1;
      for(let i=0;i<n;i++)this.fish.push({img:this.images[k],x:dir>0?-s*(1+i*1.1):this.w+s*(1+i*1.1),y:y+(i%2?s*.7:0)-i*4,v:dir*(26+Math.random()*30)*near,s,p:Math.random()*8});
    }
    for(const f of this.fish){
      f.x+=f.v*dt;f.p+=dt*(5+Math.abs(f.v)*.09);
      if(!f.img.complete||!f.img.naturalWidth)continue;
      const w=f.img.naturalWidth/8,h=f.img.naturalHeight,y=f.y+Math.sin(t*.9+f.p*.05)*7;
      g.save();g.translate(f.x,y);if(f.v<0)g.scale(-1,1);g.globalAlpha=.93;
      g.drawImage(f.img,Math.floor(f.p)%8*w,0,w,h,-f.s,-f.s*h/w,f.s*2,f.s*2*h/w);g.restore();
    }
    this.fish=this.fish.filter(f=>f.v>0?f.x<this.w+f.s*2:f.x>-f.s*2);
  }
  private drawFront(t:number,dt:number){
    const g=this.front.getContext('2d')!;g.setTransform(this.dpr,0,0,this.dpr,0,0);g.clearRect(0,0,this.w,this.h);
    if(!this.lite&&Math.random()<dt*(this.quality==='high'?1.6:.8))this.bubbles.push({x:Math.random()<.5?Math.random()*this.w*.1:this.w*(1-Math.random()*.1),y:this.h+10,r:2+Math.random()*6,v:45+Math.random()*50,p:Math.random()*7});
    for(const b of this.bubbles){b.y-=b.v*dt;b.v+=24*dt;b.r*=1+.07*dt;const x=b.x+Math.sin(t*3+b.p)*b.r*.8;g.drawImage(this.dot,x-b.r,b.y-b.r,b.r*2,b.r*2);}
    this.bubbles=this.bubbles.filter(b=>b.y>-20);const most=this.lite?50:200;if(this.bubbles.length>most)this.bubbles.splice(0,this.bubbles.length-most);
    for(const s of this.sparks){
      s.t+=dt;s.vx*=1-2.2*dt;s.vy=s.vy*(1-2.2*dt)+36*dt;s.x+=s.vx*dt;s.y+=s.vy*dt;
      const k=1-s.t/s.life;if(k<=0)continue;const r=s.r*k;
      g.globalAlpha=Math.min(1,k*2);g.fillStyle=s.hue;g.beginPath();
      for(let i=0;i<8;i++){const a=i*Math.PI/4+s.t*2,q=i%2?r*.28:r;g.lineTo(s.x+Math.cos(a)*q,s.y+Math.sin(a)*q);}
      g.fill();
    }
    g.globalAlpha=1;this.sparks=this.sparks.filter(s=>s.t<s.life);
  }
}
