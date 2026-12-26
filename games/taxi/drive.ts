import {DIRS,step,turn,type Go,type Node} from './town';

/** Taksinin yolu: ekran bilmez. Uzunluklar model birimidir (taksi yaklaşık 4). x doğu, y kuzey. */
export const S=46,R=6.4,LANE=1.85,ROAD=S-2*R;
export interface Pose {x:number;y:number;/** 0 kuzey, artınca sağa döner (radyan) */yaw:number}
interface Piece {len:number;at(u:number):Pose;kind:'road'|'cross';from:Node;heading:number}
const D=(h:number)=>DIRS[h],Q=Math.PI/2;
const road=(from:Node,h:number):Piece=>{
  const d=D(h),r=D((h+1)%4),x=from.x*S+d.x*R+r.x*LANE,y=from.y*S+d.y*R+r.y*LANE;
  return {len:ROAD,kind:'road',from,heading:h,at:u=>({x:x+d.x*u,y:y+d.y*u,yaw:h*Q})};
};
/** Kavşağı geçen eğri: şeridinden girer, yeni şeridine çıkar. */
const cross=(node:Node,h:number,go:Go):Piece=>{
  const d=D(h),r=D((h+1)%4),h2=turn(h,go),e=D(h2),q=D((h2+1)%4),cx=node.x*S,cy=node.y*S;
  const a=[cx-d.x*R+r.x*LANE,cy-d.y*R+r.y*LANE],b=[cx+e.x*R+q.x*LANE,cy+e.y*R+q.y*LANE];
  if(go==='straight')return {len:2*R,kind:'cross',from:node,heading:h2,at:u=>({x:a[0]+d.x*u,y:a[1]+d.y*u,yaw:h*Q})};
  const k=go==='right'?R-LANE:R+LANE,p=[a,[a[0]+d.x*k*.72,a[1]+d.y*k*.72],[b[0]-e.x*k*.72,b[1]-e.y*k*.72],b],pts:number[][]=[],T=40;let len=0;
  for(let i=0;i<=T;i++){const t=i/T,m=1-t,w=[m*m*m,3*m*m*t,3*m*t*t,t*t*t],x=w.reduce((s,v,j)=>s+v*p[j][0],0),y=w.reduce((s,v,j)=>s+v*p[j][1],0);if(i)len+=Math.hypot(x-pts[i-1][0],y-pts[i-1][1]);pts.push([x,y,len]);}
  return {len,kind:'cross',from:node,heading:h2,at:u=>{let i=1;while(i<T&&pts[i][2]<u)i++;const f=(u-pts[i-1][2])/(pts[i][2]-pts[i-1][2]||1),x=pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f,y=pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f;
    // Yön, eğrinin iki yanındaki noktalardan: basamaksız döner.
    const o=pts[Math.max(0,i-2)],n=pts[Math.min(T,i+1)];return {x,y,yaw:Math.atan2(n[0]-o[0],n[1]-o[1])};}};
};
const FAST=11,TURN=6.5,BRAKE=9,GAS=7;

export class Drive {
  private pieces:Piece[]=[];private s=0;private v=0;private mark=-1;private hold=true;
  /** Taksinin üstünde olduğu yolun başındaki kavşak ve yön */ from:Node={x:0,y:0};heading=0;
  constructor(readonly on:{/** Kavşak yaklaştı, seçim bekleniyor */ask?():void;/** Yanlış yoldan kavşağa geri dönüldü */back?():void}={}){}
  private asked=false;
  /** Yolun ortasından başlar. */
  start(from:Node,heading:number){this.from=from;this.heading=heading;this.pieces=[road(from,heading)];this.s=ROAD*.3;this.v=0;this.mark=-1;this.asked=false;this.hold=true;}
  go(){this.hold=false;}
  stop(){this.hold=true;}
  get speed(){return this.v;}
  get reversing(){return this.mark>=0&&this.v<0;}
  /** Bulunulan yoldaki yer, 0..1; kavşaktayken 0 */
  get along(){const [p,u]=this.where();return p.kind==='road'?u/p.len:0;}
  get next():Node{return step(this.from,this.heading);}
  get waiting(){return this.asked;}
  /** Doğru yön seçildi, taksi daha yeni yola çıkmadı */ get turning(){return this.mark<0&&this.pieces.length>1;}
  /** Yanlış yola girdi ya da geri geliyor */ get astray(){return this.mark>=0;}
  private where():[Piece,number,number]{let u=this.s,i=0;while(i<this.pieces.length-1&&u>this.pieces[i].len){u-=this.pieces[i].len;i++;}return [this.pieces[i],Math.min(u,this.pieces[i].len),i];}
  private get end(){return this.pieces.reduce((a,p)=>a+p.len,0);}
  /** Kavşaktaki seçim. wrong: biraz gidip geri döner. */
  choose(go:Go,wrong=false){
    if(!this.asked)return;this.asked=false;const at=this.next,h=this.heading,entry=this.end;
    this.pieces.push(cross(at,h,go),road(at,turn(h,go)));if(wrong){this.mark=entry-.6;this.oops=entry+this.pieces.at(-2)!.len+3;}else this.mark=-1;
  }
  private oops=0;private turned=false;private undo=false;
  /** Durulacak yer geçildi: aynı yolda geri geri başa döner. */
  rewind(){if(this.mark>=0)return;this.mark=.5;this.turned=true;this.undo=true;this.asked=false;}
  update(dt:number):Pose{
    dt=Math.min(dt,.05);
    if(this.mark>=0&&this.turned){ // geri geri dönüş
      const left=this.s-this.mark;this.v=Math.max(-Math.min(6,Math.sqrt(2*BRAKE*Math.max(.02,left))),this.v-GAS*dt);this.s=Math.max(this.mark,this.s+this.v*dt);
      if(left<.05){this.v=0;this.turned=false;this.mark=-1;if(!this.undo){this.pieces.length-=2;this.asked=true;}this.undo=false;this.on.back?.();}
    }else{
      const [p]=this.where(),limit=this.mark>=0?this.oops:this.end-.6,left=limit-this.s,want=this.hold?0:Math.min(p.kind==='cross'?TURN:FAST,Math.sqrt(2*BRAKE*Math.max(0,left)));
      this.v=want>this.v?Math.min(want,this.v+GAS*dt):Math.max(want,this.v-BRAKE*1.6*dt);this.s+=this.v*dt;
      if(this.mark>=0&&left<.15){this.turned=true;this.v=0;}
      const [q,,i]=this.where();
      if(this.mark<0&&q.kind==='road'&&i===this.pieces.length-1){
        this.from=q.from;this.heading=q.heading;
        if(i>0){this.s-=this.pieces.slice(0,i).reduce((a,x)=>a+x.len,0);this.pieces=[q];}
        if(!this.asked&&!this.hold&&this.s>ROAD-15){this.asked=true;this.on.ask?.();}
      }
    }
    const [p,u]=this.where();return p.at(u);
  }
}
