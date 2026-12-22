// Düşük maliyetli model takımı: parçalar köşe renkleriyle tek örgüde birleştirilir.
import {Color3} from '@babylonjs/core/Maths/math.color'
import {Mesh} from '@babylonjs/core/Meshes/mesh'
import {CreateBox} from '@babylonjs/core/Meshes/Builders/boxBuilder'
import {CreateSphere} from '@babylonjs/core/Meshes/Builders/sphereBuilder'
import {CreateCylinder} from '@babylonjs/core/Meshes/Builders/cylinderBuilder'
import {CreateIcoSphere} from '@babylonjs/core/Meshes/Builders/icoSphereBuilder'
export const ink='202542',white='fff6dc',red='eb3a38',gold='ffb013',turq='009eaf',wood='91412a',orange='ff6517',half=Math.PI/2
export function makeKit(scene,mat,glowMat){
 let parts=[],lit=[],glowing=false
 function add(m,c,x,y,z,w,h,d,rz=0,ry=0,rx=0){
  m.position.set(x,y,z);m.scaling.set(w,h,d);m.rotation.set(rx,ry,rz)
  const col=Color3.FromHexString('#'+c),a=new Float32Array(m.getTotalVertices()*4)
  for(let j=0;j<a.length;j+=4){a[j]=col.r;a[j+1]=col.g;a[j+2]=col.b;a[j+3]=1}
  m.setVerticesData('color',a);m.material=glowing?glowMat:mat;(glowing?lit:parts).push(m);return m
 }
 const kit={
  // Küçük parçalar az üçgenle çizilir; yakından görünen tilki ve kart tam ayrıntılı kalır.
  fine:false,
  box:(...p)=>add(CreateBox('',{},scene),...p),
  ball(...p){const d=Math.max(p[4],p[5],p[6]);return add(CreateSphere('',{segments:kit.fine||d>1.6?10:d>.5?5:2},scene),...p)},
  bush:(...p)=>add(CreateIcoSphere('',{subdivisions:2,flat:true,radius:.5},scene),...p),
  tube:(...p)=>add(CreateCylinder('',{tessellation:20},scene),...p),
  cone:(...p)=>add(CreateCylinder('',{tessellation:4,diameterTop:0},scene),...p),
  pine:(...p)=>add(CreateCylinder('',{tessellation:8,diameterTop:0},scene),...p),
  /** Işıklı parçalar (pencere, fener) gece de parlak kalır. */
  glow(f){glowing=true;f();glowing=false},
  bake(name){
   const m=Mesh.MergeMeshes(parts,true,true);parts=[]
   if(lit.length){const g=Mesh.MergeMeshes(lit,true,true);lit=[];g.isPickable=false;g.parent=m}
   m.name=name;m.isPickable=false;return m
  },
 }
 return kit
}
