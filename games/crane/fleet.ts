/** Sahnedeki eşyalar ve araçlar: modellerin kurulması, yeri, tekerlekleri, yükü. Oyunun akışı main.ts içindedir. */
import type {Mesh} from '@babylonjs/core/Meshes/mesh';
import type {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {SIZE,type Toy,type Vehicle} from './rules';
import {BODY,LOAD,SLOTS} from './layout';
import type {Stage,Thing3D} from './stage';
import S from './scene.json';
export class Item{
  mesh:Thing3D;iz:Mesh;/** Sahadaki yeri */home:number[]=[0,0];x=0;y=0;/** Yerden yükseklik */z=0;k=1;/** Doğarken ve inerken ezilme */squash=0;turn:number;show=0;gone=false;
  constructor(private stage:Stage,readonly toy:Toy){
    this.mesh=stage.add(toy.thing,{colour:toy.colour,look:toy.look,box:toy.thing!=='ball'});this.iz=stage.blob(1,1,.42);this.turn=toy.thing==='ball'?.35:(Math.random()-.5)*(toy.thing==='star'?.25:.55)+(toy.thing==='car'||toy.thing==='truck'?-.12:0);this.k=this.full;
  }
  get full(){return SIZE[this.toy.size]*this.stage.L.toy;}
  /** Üst yüzünün yerden yüksekliği (z=0 iken) */
  get tall(){return BODY[this.toy.thing][2]*this.k;}
  place(x:number,y:number){this.x=x;this.y=y;this.pose();}
  pose(){
    const s=this.stage,q=this.squash,k=this.k*this.show;s.place(this.mesh,this.x,this.y,this.z);this.mesh.rotation.set(0,this.turn,0);this.mesh.scaling.set(k*(1+q*.5),Math.max(.001,k*(1-q)),k*(1+q*.5));
    const [w,d]=BODY[this.toy.thing],near=Math.max(0,1-this.z/1.6);s.place(this.iz,this.x,this.y,.004);this.iz.scaling.set(w*k*1.5,1,d*k*1.55);this.iz.rotation.y=this.turn;this.iz.setEnabled(this.show>.05&&near>0&&!this.gone);this.iz.material&&(this.iz.material as never as {setFloat(n:string,v:number):void}).setFloat('dark',.44*near);this.mesh.setEnabled(this.show>.01);
  }
  /** Mıknatısa asılır. */
  hang(hook:TransformNode){this.gone=true;this.iz.setEnabled(false);const m=this.mesh;m.parent=hook;m.rotation.set(0,this.turn,0);this.swing();this.stage.shade(m,'air');}
  swing(){this.mesh.position.set(0,-this.tall*(this.toy.thing==='star'?.985:.995),0);this.mesh.scaling.setAll(this.k);}
  unhang(){this.gone=false;this.mesh.parent=null;this.stage.shade(this.mesh,'floor');}
  dispose(){this.stage.remove(this.mesh);const m=this.iz.material;this.iz.dispose();m?.dispose();}
}
export class Car{
  readonly node:TransformNode;readonly body:Thing3D;private wheels:Thing3D[]=[];items:Item[]=[];x=0;y=0;z=0;/** Yük konunca yaylanma */dip=0;roll=0;private iz:Mesh[]=[];flags?:Thing3D;k:number;speed=0;/** Yükünü alıp gitti */away=false;
  constructor(private stage:Stage,readonly at:number,readonly v:Vehicle){
    const s=stage,p={colour:v.colour},n=this.node=s.node('arac');this.k=v.kind==='ship'?1:s.L.car;n.scaling.setAll(this.k);this.body=s.add(v.kind==='truck'?'lorry':v.kind,p,n,v.kind==='ship'?'none':'floor');
    if(v.kind==='truck')for(const x of [-1.62,1.42])this.wheel('tyre',x,-.7,.42);
    if(v.kind==='train')for(const x of [-2.1,-1.45,-.8,.4,2.1])this.wheel('twheel',x,-.52,.38);
    if(v.kind==='ship'){this.z=S.water;this.body.toy.setFloat('floorY',S.water);}else{const b=s.blob(v.kind==='truck'?5.1:5.9,2.7,.5,n);b.position.y=.006;this.iz.push(b);}
  }
  private wheel(name:string,x:number,y:number,z:number){const w=this.stage.add(name,{},this.node,'floor');w.position.set(x,z,y);this.wheels.push(w);}
  place(x:number,y:number){if(this.wheels.length){const d=x-this.x,r=(this.v.kind==='truck'?.42:.38)*this.k;for(const w of this.wheels)w.rotation.z-=d/r;}this.x=x;this.y=y;this.pose();}
  pose(t=0){const b=this.v.kind==='ship',s=this.stage;s.place(this.node,this.x,this.y,this.z+(b?Math.sin(t*1.1)*.05-this.dip*.12:0));if(b){this.node.rotation.set(Math.sin(t*.8)*.012+this.dip*.02,0,Math.sin(t*.63)*.01+this.roll);}else{this.body.position.y=-this.dip*.09;this.body.rotation.z=this.roll;for(const [i,m] of this.items.entries())m.mesh.position.y=this.slot(i)[2]-this.dip*.09;}}
  slot(i:number){return SLOTS[this.v.kind][Math.min(i,SLOTS[this.v.kind].length-1)];}
  /** Sıradaki boş yerin dünyadaki yeri */
  get next():[number,number,number]{const [x,y,z]=this.slot(this.items.length);return[this.x+x*this.k,this.y+y*this.k,this.z+z*this.k];}
  loadScale(i:Item){return LOAD[i.toy.size]*this.k;}
  /** Eşya artık aracın parçasıdır. */
  take(i:Item){
    const [x,y,z]=this.slot(this.items.length),k=LOAD[i.toy.size],m=i.mesh,[w,d]=BODY[i.toy.thing];this.items.push(i);i.gone=true;i.iz.setEnabled(false);m.parent=this.node;m.position.set(x,z,y);m.scaling.setAll(k);m.rotation.set(0,i.turn,0);this.stage.shade(m,this.v.kind==='ship'?'none':'floor');
    const b=this.stage.blob(w*k*1.4,Math.min(1.55,d*k*1.6),.5,this.node);b.position.set(x,z+.012,y);b.rotation.y=i.turn;this.iz.push(b);
  }
  bunting(){if(!this.flags)this.flags=this.stage.add('bunting',{},this.node,'none');return this.flags;}
  /** Ekranda dokunulan yer: aracın kutusu */
  box(){const w=this.v.kind==='ship'?4.3:2.6*this.k,h=this.v.kind==='ship'?3.4:2.1*this.k,s=this.stage,a=s.at(this.x-w,this.y,this.z),b=s.at(this.x+w,this.y,this.z+h);return{x0:a.x,x1:b.x,y0:b.y,y1:a.y,x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
  /** Bacanın ucu */
  get chimney():[number,number,number]{const [x,z]=this.v.kind==='ship'?[-3.56,4.75]:this.v.kind==='train'?[-2.12,2.16]:[-.84,2.2];return[this.x+x*this.k,this.y+(this.v.kind==='truck'?.6:0),this.z+z*this.k];}
  dispose(){for(const i of this.items)i.dispose();for(const w of this.wheels)this.stage.remove(w);if(this.flags)this.stage.remove(this.flags);for(const b of this.iz){const m=b.material;b.dispose();m?.dispose();}this.stage.remove(this.body);this.node.dispose();}
}
