/** Vinç: kolun dönmesi, arabanın kayması, halatın ucundaki mıknatısın salınması. Salınım yalnız göze hitap eder; tutma noktası hep hedefin tam üstüdür. */
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import type {Stage,Thing3D} from './stage';
/** Mıknatısın boyu ve kancanın halata bağlandığı yer */
const MAG=.82,TOP=1.62*MAG;
export class Crane{
  /** Hedef ve şu anki yer (yerde) */tx=0;ty=0;x=0;y=0;/** Mıknatısın alt yüzünün yüksekliği */z=3.6;/** Yere inerken salınım söner. */steady=false;/** Taşınan yükün ağırlığı 0..1: ağır yük geç kalkar, az sallanır. */load=0;
  readonly hook:TransformNode;private head:TransformNode;private cart:TransformNode;private ropes:Thing3D[]=[];private a=0;private r=6;private va=0;private vr=0;private sx=0;private sy=0;private vx=0;private vy=0;private px=0;private py=0;private pvx=0;private pvy=0;private parts:Thing3D[]=[];private h=0;private nod=0;
  constructor(private stage:Stage,private calm:boolean){this.hook=stage.node('kanca');this.head=stage.node('bas');this.cart=stage.node('araba',this.head);}
  /** Yerleşime göre yeniden kurulur (yatay ve dikey ekranda boyu başka). */
  build(){
    const s=this.stage,L=s.L;for(const p of [...this.parts,...this.ropes])s.remove(p);this.parts=[];this.ropes=[];
    const n=Math.round((L.height-.75)/1.5),h=this.h=.6+n*1.5,arms=Math.ceil((L.reach-1.6)/2);
    const foot=s.join('govde',[['base',[0,0,0]],...Array.from({length:n},(_,i)=>['mast',[0,0,.6+i*1.5]] as [string,[number,number,number]])]);s.place(foot,L.crane[0],L.crane[1],0);s.place(this.head,L.crane[0],L.crane[1],h);
    const arm=s.join('kol',[['cab',[0,0,0]],...Array.from({length:arms},(_,i)=>['jib',[.8+i*2,0,.4]] as [string,[number,number,number]]),['tip',[.8+arms*2,0,.4]]],{},this.head,'air'),cart=s.add('trolley',{},this.cart,'air');s.place(cart,0,0,.34);
    const mag=s.add('magnet',{},this.hook,'air');mag.scaling.setAll(MAG);this.parts=[foot,arm,cart,mag];
    for(let i=0;i<2;i++){const r=s.add('trolley',{},undefined,'none');r.setEnabled(false);s.remove(r);}
    for(let i=0;i<2;i++){const r=s.join('halat',[['mast',[0,0,0]]],{},undefined,'none');this.ropes.push(r);}
    this.snap(this.x,this.y);
  }
  private polar(x:number,y:number){const c=this.stage.L.crane,dx=x-c[0],dy=y-c[1];let a=Math.atan2(dy,dx);if(a<0)a+=Math.PI*2;return{a,r:Math.max(1.5,Math.min(this.stage.L.reach-.4,Math.hypot(dx,dy)))};}
  goto(x:number,y:number){this.tx=x;this.ty=y;}
  snap(x:number,y:number){this.goto(x,y);const p=this.polar(x,y);this.a=p.a;this.r=p.r;this.va=this.vr=this.sx=this.sy=this.vx=this.vy=0;this.x=this.px=x;this.y=this.py=y;this.pvx=this.pvy=0;this.pose();}
  /** Hedefe ne kadar uzak */
  get off(){return Math.hypot(this.tx-this.x,this.ty-this.y);}
  get speed(){return Math.hypot(this.pvx,this.pvy);}
  step(dt:number){
    const p=this.polar(this.tx,this.ty),k=26-this.load*7,c=2*Math.sqrt(k)*.96,n=Math.max(1,Math.ceil(dt/.017)),h=dt/n;
    for(let i=0;i<n;i++){
      this.va+=(k*(p.a-this.a)-c*this.va)*h;this.vr+=(k*(p.r-this.r)-c*this.vr)*h;const top=1.5;this.va=Math.max(-top,Math.min(top,this.va));this.vr=Math.max(-15,Math.min(15,this.vr));this.a+=this.va*h;this.r+=this.vr*h;
      const q=this.stage.L.crane,x=q[0]+Math.cos(this.a)*this.r,y=q[1]+Math.sin(this.a)*this.r,vx=(x-this.px)/h,vy=(y-this.py)/h,ax=(vx-this.pvx)/h,ay=(vy-this.pvy)/h;this.px=x;this.py=y;this.pvx=vx;this.pvy=vy;
      if(!this.calm){const w=9.5,d=this.steady?7:1.25+this.load*.5,g=.55;this.vx+=(-w*this.sx-d*this.vx-ax*g)*h;this.vy+=(-w*this.sy-d*this.vy-ay*g)*h;this.sx+=this.vx*h;this.sy+=this.vy*h;const m=Math.hypot(this.sx,this.sy),max=this.steady?.5:1.05;if(m>max){this.sx*=max/m;this.sy*=max/m;this.vx*=.8;this.vy*=.8;}}
    }
    this.x=this.px;this.y=this.py;this.nod+=((this.load*.012)-this.nod)*Math.min(1,dt*4);this.pose();
  }
  /** Yükün gerçekte asıldığı yer (salınımla) */
  get tip(){const low=Math.max(0,Math.min(1,(this.z-1)/2.4));return{x:this.x+this.sx*(.25+.75*low),y:this.y+this.sy*(.25+.75*low)};}
  private pose(){
    const s=this.stage,L=s.L,t=this.tip,h=this.h;this.head.rotation.y=-this.a;this.head.rotation.z=-this.nod;s.place(this.cart,this.r,0,0);s.place(this.hook,t.x,t.y,this.z);
    const lean=Math.min(1,1/Math.max(2,h-this.z));this.hook.rotation.set((this.y-t.y)*-lean*1.4,0,(this.x-t.x)*-lean*-1.4*-1);
    const z0=this.z+TOP,z1=h+.1,dx=this.x-t.x,dy=this.y-t.y,len=Math.hypot(dx,dy,z1-z0);
    this.ropes.forEach((r,i)=>{const o=(i?1:-1)*.1;r.scaling.set(.028,len/1.5,.028);r.position.set(t.x+o,z0,t.y);r.rotation.set(Math.atan2(dy,z1-z0),0,-Math.atan2(dx,z1-z0));});void L;
  }
  /** Taşınan şeyin asılacağı düğüm: mıknatısın alt yüzü */
  get bed(){return this.hook;}
}
