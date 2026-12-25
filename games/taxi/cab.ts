import type {Scene} from '@babylonjs/core/scene';
import type {AbstractMesh} from '@babylonjs/core/Meshes/abstractMesh';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {model} from './model';
import type {Pose} from './drive';

export const RIDERS=['elif','efe','grandma','friend','mum','teacher'];
/** Taksi, şoför ve arkada oturan yolcu. */
export class Cab {
  readonly node:TransformNode;private body:TransformNode;private wheels:{hub:TransformNode;mesh:AbstractMesh;front:boolean}[]=[];private who?:AbstractMesh;private spin=0;private lean=0;private last=0;private steer=0;private jolt=0;private v=0;ready=false;
  constructor(private scene:Scene){this.node=new TransformNode('taksi',scene);this.body=new TransformNode('govde',scene);this.body.parent=this.node;}
  async load(){
    const s=this.scene,[body,driver,wheel]=await Promise.all(['taxi','driver','wheel'].map(n=>model(n,s)));
    for(const m of [body,driver]){const i=m.createInstance('i');i.parent=this.body;}
    for(const front of [false,true])for(const side of [-1,1]){const hub=new TransformNode('t',s);hub.parent=this.node;hub.position.set(side*.98,.43,front?1.28:-1.25);if(side<0)hub.rotation.y=Math.PI;const mesh=wheel.createInstance('i');mesh.parent=hub;this.wheels.push({hub,mesh,front});}
    this.ready=true;
  }
  /** Kaçıncı yolcu: sıradaki kişi oturur. */
  async seat(n:number){const m=await model(RIDERS[n%RIDERS.length],this.scene);this.who?.dispose();const w=this.who=m.createInstance('i');w.parent=this.body;return w;}
  /** Yeni yolcu kaldırımdan zıplayarak biner. */
  async enter(n:number){const w=await this.seat(n);w.position.set(3.4,0,0);w.scaling.setAll(.01);void this.hop(w,1,650,450);}
  async leave(){const w=this.who;if(w)await this.hop(w,0,650);w?.dispose();if(this.who===w)this.who=undefined;}
  private hop(w:AbstractMesh,to:0|1,ms:number,late=0){return new Promise<void>(ok=>{const t0=performance.now()+late,o=this.scene.onBeforeRenderObservable.add(()=>{
    const u=Math.min(1,Math.max(0,(performance.now()-t0)/ms)),k=to?1-u:u;if(!w.isDisposed()){w.position.set(3.4*k,Math.sin(Math.PI*u)*1.5,0);w.scaling.setAll(Math.max(.01,1-k*.75));}if(u>=1||w.isDisposed()){if(to===0&&!w.isDisposed())w.setEnabled(false);this.scene.onBeforeRenderObservable.remove(o);ok();}});});}
  /** Yolcu sevinir ya da başını sallar. */
  cheer(){this.mood=1;this.kind='hop';}shake(){this.mood=1;this.kind='no';}
  private mood=0;private kind:'hop'|'no'='hop';
  move(p:Pose,speed:number,dt:number){
    this.node.position.set(p.x,0,p.y);this.node.rotation.y=p.yaw;if(dt<=0)return;
    let d=p.yaw-this.last;d=Math.atan2(Math.sin(d),Math.cos(d));this.last=p.yaw;if(Math.abs(d)>1)d=0;const rate=d/dt,a=(speed-this.v)/dt;this.v=speed;const k=1-Math.exp(-dt*8);
    // Dönüşte dışa yatar, frende öne eğilir; ön tekerlekler döner.
    this.lean+=(rate*.045-this.lean)*k;this.jolt+=(Math.max(-1,Math.min(1,a/12))*-.035-this.jolt)*k;this.steer+=(Math.max(-.5,Math.min(.5,rate*3.2/Math.max(2,Math.abs(speed))))-this.steer)*k;this.spin+=speed*dt/.43;
    this.body.rotation.z=this.lean;this.body.rotation.x=this.jolt;this.body.position.y=Math.sin(this.spin*.9)*.012*Math.min(1,Math.abs(speed)/6);
    if(this.who&&this.mood>0){this.mood=Math.max(0,this.mood-dt*1.1);const u=1-this.mood;if(this.kind==='hop')this.who.position.y=Math.abs(Math.sin(u*Math.PI*3))*.22*this.mood;else this.who.rotation.y=Math.sin(u*Math.PI*6)*.3*this.mood;}
    for(const w of this.wheels){const flip=w.hub.position.x<0;w.hub.rotation.y=(flip?Math.PI:0)+(w.front?this.steer:0);w.mesh.rotation.x=flip?-this.spin:this.spin;}
  }
}
