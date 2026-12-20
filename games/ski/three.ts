import {Engine} from '@babylonjs/core/Engines/engine';
import {Scene} from '@babylonjs/core/scene';
import {FreeCamera} from '@babylonjs/core/Cameras/freeCamera';
import {Vector3, Matrix} from '@babylonjs/core/Maths/math.vector';
import {Color3,Color4} from '@babylonjs/core/Maths/math.color';
import {HemisphericLight} from '@babylonjs/core/Lights/hemisphericLight';
import {DirectionalLight} from '@babylonjs/core/Lights/directionalLight';
import {MeshBuilder} from '@babylonjs/core/Meshes/meshBuilder';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import type {Profile} from '../../engine/quality';
import type {SkiRun} from './model';
import type {SkiVisual} from './visual';
export class Snow3D implements SkiVisual {
 kind='3d' as const;private e:Engine;private s:Scene;private cam:FreeCamera;private hero:TransformNode;private gates:TransformNode[]=[];private trees:TransformNode[]=[];private tracks:TransformNode[]=[];private scarf:TransformNode;private w=1;private h=1;
 constructor(canvas:HTMLCanvasElement){
 this.e=new Engine(canvas,false,{failIfMajorPerformanceCaveat:true,stencil:false},false);
 try{
 const s=this.s=new Scene(this.e);s.clearColor=new Color4(.55,.79,.91,1);s.fogMode=Scene.FOGMODE_EXP2;s.fogDensity=.0065;s.fogColor=new Color3(.65,.83,.93);
 this.cam=new FreeCamera('chase',new Vector3(0,6.2,-11),s);this.cam.setTarget(new Vector3(0,1,13));this.cam.minZ=.15;this.cam.maxZ=250;this.cam.fov=.85;
 const amb=new HemisphericLight('sky',new Vector3(0,1,0),s);amb.intensity=.88;amb.groundColor=new Color3(.55,.66,.81);
 const sun=new DirectionalLight('alpine sun',new Vector3(-.55,-.8,-.4),s);sun.intensity=1.17;
 const mat=(n:string,c:string)=>{const m=new StandardMaterial(n,s);m.diffuseColor=Color3.FromHexString(c);m.specularColor=new Color3(.07,.07,.07);return m;};
 const snow=mat('snow','#F3FAFF'),ice=mat('ice shadow','#B3D8EF'),rock=mat('blue granite','#547B9B'),pine=mat('alpine spruce','#205B64'),pine2=mat('needles','#397E85'),wood=mat('wood','#567077'),blue=mat('gate blue','#145F9A'),white=mat('white','#FDFEFF'),orange=mat('jacket','#EF6449'),gold=mat('scarf','#FFD06B'),navy=mat('pants','#143C55'),glass=mat('goggles','#378AB4');
 const box=(n:string,w:number,h:number,d:number,x:number,y:number,z:number,m:StandardMaterial,parent?:TransformNode)=>{const o=MeshBuilder.CreateBox(n,{width:w,height:h,depth:d},s);o.position.set(x,y,z);o.material=m;if(parent)o.parent=parent;return o;};
 const ball=(n:string,x:number,y:number,z:number,sx:number,sy:number,sz:number,m:StandardMaterial,parent?:TransformNode)=>{const o=MeshBuilder.CreateSphere(n,{diameter:1,segments:10},s);o.position.set(x,y,z);o.scaling.set(sx,sy,sz);o.material=m;if(parent)o.parent=parent;return o;};
 const cone=(n:string,x:number,y:number,z:number,d:number,h:number,m:StandardMaterial,parent?:TransformNode,top=0)=>{const o=MeshBuilder.CreateCylinder(n,{height:h,diameterBottom:d,diameterTop:top,tessellation:7},s);o.position.set(x,y,z);o.material=m;if(parent)o.parent=parent;return o;};
 box('snowfield',180,.25,220,0,-.13,73,snow); const slope=mat('groomed piste','#D5EBF6');box('groomed piste',13.5,.025,180,0,.005,57,slope);for(const side of [-1,1])box('snow bank',.78,.12,180,side*7.3,.035,57,snow);
 for(let i=0;i<17;i++){const x=(i-8)*16,z=104+(i%3)*17,h=22+(i*7%19),d=28+(i%4)*5;cone('granite peak',x,h/2-.1,z,d,h,rock);cone('summit cap',x,h*.82,z,d*.38,h*.38,snow);}
 for(let i=0;i<44;i++){const p=new TransformNode('moving spruce',s);p.position.x=(i%2?1:-1)*(10+(i*7%13));p.position.z=0;const h=2.8+(i%5)*.65;cone('trunk',0,h*.22,0,.33,h*.44,wood,p,.26);for(let j=0;j<3;j++){const hh=h*.54;cone('spruce needles',0,h*.49+j*h*.23,0,(h*.63)*(1-j*.2),hh,j%2?pine2:pine,p);cone('snowy needles',0,h*.49+j*h*.23+hh*.15,0,(h*.50)*(1-j*.2),hh*.72,snow,p);}this.trees.push(p);}
 for(let i=0;i<18;i++){const p=new TransformNode('ski track',s);for(let lane=0;lane<3;lane++)for(const side of [-1,1])box('track',.08,.04,3.2,(lane-1)*4+side*.35,.007,0,ice,p);this.tracks.push(p);}
 for(let i=0;i<3;i++){const p=new TransformNode('gate',s);p.position.x=(i-1)*4;for(const side of [-1,1]){box('slalom pole',.13,2.4,.13,side*1.64,1.2,0,blue,p);box('pole tip',.17,.22,.17,side*1.64,2.34,0,white,p);}box('banner',3.18,.48,.08,0,2.05,0,blue,p);box('banner stripe',3.18,.06,.09,0,2.28,0,white,p);this.gates.push(p);}
 const hero=this.hero=new TransformNode('skier',s);
 for(const side of [-1,1]){box('ski',.19,.08,2.4,side*.28,.05,.08,gold,hero);box('ski boot',.29,.28,.56,side*.28,.22,.04,navy,hero);const leg=ball('bent leg',side*.24,.63,.02,.33,.87,.35,navy,hero);leg.rotation.x=-.3;const arm=ball('arm',side*.53,1.21,.06,.24,.72,.25,orange,hero);arm.rotation.z=-side*.37;ball('mitten',side*.66,.88,.13,.26,.3,.29,navy,hero);const pole=box('ski pole',.055,1.35,.055,side*.72,.67,-.21,glass,hero);pole.rotation.x=.45;}
 const body=ball('puffer jacket',0,1.13,.03,.93,.92,.63,orange,hero);body.rotation.x=.27;box('jacket belt',.76,.14,.55,0,1.02,0,gold,hero);ball('helmet',0,1.83,.12,.67,.67,.68,white,hero);ball('visor',0,1.79,.39,.61,.25,.29,glass,hero);ball('neck warmer',0,1.52,.1,.53,.18,.52,gold,hero);
 this.scarf=new TransformNode('scarf',s);this.scarf.parent=hero;this.scarf.position.set(0,1.53,-.24);box('scarf tail',.24,.06,.84,0,0,-.39,gold,this.scarf);
 const shadow=MeshBuilder.CreateDisc('soft ski shadow',{radius:.72,tessellation:16},s);shadow.rotation.x=Math.PI/2;shadow.position.y=.009;shadow.scaling.y=1.9;shadow.material=ice;shadow.parent=hero;
 }catch(e){this.e.dispose();throw e;}
 }
 resize(w:number,h:number,p:Profile){this.w=w;this.h=h;this.e.setHardwareScalingLevel(1);this.e.setSize(w,h,true);this.cam.fov=h>w?.98:.85;this.trees.forEach((t,i)=>t.setEnabled(i<[12,20,28,36,44][p.detail]));}
 draw(r:SkiRun){this.hero.position.x=(r.x-1)*4;this.hero.rotation.z=-(r.lane-r.x)*.33;this.hero.rotation.x=.06+Math.sin(r.time*8)*.035;this.scarf.rotation.y=Math.sin(r.time*10)*.27;this.scarf.rotation.x=Math.sin(r.time*13)*.14;
 const z=24*(1-r.progress);this.gates.forEach(g=>g.position.z=z);this.trees.forEach((t,i)=>t.position.z=((i*3.29-r.distance)%105+105)%105-10);this.tracks.forEach((t,i)=>t.position.z=((i*4.2-r.distance)%75.6+75.6)%75.6-10);this.s.render();
 return this.gates.map(g=>{const q=Vector3.Project(new Vector3(g.position.x,2.9,g.position.z),Matrix.Identity(),this.s.getTransformMatrix(),this.cam.viewport.toGlobal(this.w,this.h));return {x:q.x,y:q.y};});}
 dispose(){this.s.dispose();this.e.dispose();}
}
