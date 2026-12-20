import { Engine } from '@babylonjs/core/Engines/engine';
import { Scene } from '@babylonjs/core/scene';
import { FreeCamera } from '@babylonjs/core/Cameras/freeCamera';
import { Vector3 } from '@babylonjs/core/Maths/math.vector';
import { Color3,Color4 } from '@babylonjs/core/Maths/math.color';
import { HemisphericLight } from '@babylonjs/core/Lights/hemisphericLight';
import { DirectionalLight } from '@babylonjs/core/Lights/directionalLight';
import { ShadowGenerator } from '@babylonjs/core/Lights/Shadows/shadowGenerator';
import '@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent';
import { MeshBuilder } from '@babylonjs/core/Meshes/meshBuilder';
import { TransformNode } from '@babylonjs/core/Meshes/transformNode';
import { StandardMaterial } from '@babylonjs/core/Materials/standardMaterial';
import type { Mesh } from '@babylonjs/core/Meshes/mesh';
import type { Renderer,World } from './renderer';
import type { Profile } from './quality';

export class BabylonRenderer implements Renderer {
  readonly kind='3d' as const;
  private engine:Engine;private scene:Scene;private hero:TransformNode;private orbs:Mesh[]=[];
  private trees:Mesh[]=[];private shadow:ShadowGenerator;private orbMat:StandardMaterial;private selectedMat:StandardMaterial;
  constructor(canvas:HTMLCanvasElement){
    this.engine=new Engine(canvas,false,{failIfMajorPerformanceCaveat:true,stencil:true,preserveDrawingBuffer:false},false);
    try {
      this.scene=new Scene(this.engine);const s=this.scene;s.clearColor=new Color4(.32,.55,.61,1);
      s.fogMode=Scene.FOGMODE_EXP2;s.fogDensity=.019;s.fogColor=new Color3(.32,.55,.61);
      const camera=new FreeCamera('camera',new Vector3(0,11,-21),s);camera.setTarget(new Vector3(0,1,2));camera.minZ=.1;camera.maxZ=80;
      const ambient=new HemisphericLight('ambient',new Vector3(0,1,0),s);ambient.intensity=.86;
      const sun=new DirectionalLight('sun',new Vector3(-.5,-1,.45),s);sun.position=new Vector3(8,14,-8);sun.intensity=1.1;
      this.shadow=new ShadowGenerator(512,sun);this.shadow.usePoissonSampling=true;sun.shadowEnabled=false;
      const mat=(name:string,hex:string)=>{const m=new StandardMaterial(name,s);m.diffuseColor=Color3.FromHexString(hex);m.specularColor=new Color3(.05,.05,.05);return m;};
      const turf=mat('turf','#638C50'),path=mat('trail','#C6A06D'),wood=mat('wood','#61462E'),leaf=mat('foliage','#39724B'),robe=mat('robe','#7756A3'),skin=mat('skin','#F3C594'),hat=mat('hat','#553974');
      const ground=MeshBuilder.CreateGround('ground',{width:44,height:48},s);ground.material=turf;ground.receiveShadows=true;
      const trail=MeshBuilder.CreateGround('trail',{width:16,height:13},s);trail.position.y=.018;trail.material=path;trail.receiveShadows=true;
      for(let i=0;i<48;i++){const sign=i%2?1:-1;const x=sign*(10+(i*7%9)),z=-4+(i*13%36),h=2.4+(i%5)*.44;const trunk=MeshBuilder.CreateCylinder('trunk',{height:h,diameter:.45,tessellation:7},s);trunk.position.set(x,h/2,z);trunk.material=wood;
        const crown=MeshBuilder.CreateIcoSphere('crown',{radius:1.7,subdivisions:1},s);crown.position.set(x,h+.7,z);crown.scaling.y=1.25;crown.material=leaf;this.trees.push(trunk,crown);}
      this.hero=new TransformNode('wizard',s);
      const body=MeshBuilder.CreateCylinder('robe',{diameterTop:.45,diameterBottom:1,height:1.3,tessellation:12},s);body.position.y=.7;body.parent=this.hero;body.material=robe;this.shadow.addShadowCaster(body);
      const head=MeshBuilder.CreateSphere('head',{diameter:.68,segments:12},s);head.position.y=1.65;head.parent=this.hero;head.material=skin;
      const brim=MeshBuilder.CreateCylinder('brim',{height:.08,diameter:1.08,tessellation:16},s);brim.position.y=2.03;brim.parent=this.hero;brim.material=hat;
      const cone=MeshBuilder.CreateCylinder('hat',{height:.82,diameterTop:0,diameterBottom:.73,tessellation:12},s);cone.position.y=2.46;cone.parent=this.hero;cone.material=hat;
      this.orbMat=mat('orb','#DDEAC9');this.selectedMat=mat('selected','#FFCA6D');this.selectedMat.emissiveColor=new Color3(.35,.15,.03);
      for(let i=0;i<6;i++){const o=MeshBuilder.CreateSphere('word beacon '+(i+1),{diameter:1.1,segments:10},s);o.material=this.orbMat;this.orbs.push(o);}
    }catch(e){this.engine.dispose();throw e;}
  }
  resize(w:number,h:number,p:Profile){this.engine.setHardwareScalingLevel(1);this.engine.setSize(w,h,true);this.shadow.getLight().shadowEnabled=p.shadows;this.trees.forEach((m,i)=>m.setEnabled(i/2< [12,20,32,40,48][p.detail]));}
  draw(w:Readonly<World>){this.hero.position.set(w.x*7,Math.sin(w.time*6)*.035,w.y*3);this.orbs.forEach((o,i)=>{o.setEnabled(i<w.choices);o.position.set((i-(w.choices-1)/2)*Math.min(2.6,13/w.choices),1.1+Math.sin(w.time*2+i)*.12,4);o.material=i===w.selected?this.selectedMat:this.orbMat;});this.scene.render();}
  dispose(){this.scene.dispose();this.engine.dispose();}
}
