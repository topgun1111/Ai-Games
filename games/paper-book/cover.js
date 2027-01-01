// Kapaktaki kesme kâğıt resim ve başlık.
import {CanvasTexture,Mesh,MeshBasicMaterial,PlaneGeometry,SRGBColorSpace} from 'three';
import {PI,bake,circ,cut,scal,smooth} from './paper.js';
import {critter} from './cast.js';
export function mouse(g){cut(g,circ(3.1,60,0,0,3.05),'#f6e3b4',{y:-1.35,e:.1});cut(g,[...circ(3,40,0,-1.35,2.95,PI+.5,2*PI-.5),...smooth([[2.55,-2.6],[1.2,-2.2],[0,-2.5],[-1.3,-2.1],[-2.55,-2.6]]).slice(0,28)],'#86bc93',{z:.06});
  for(const[x,y,s]of[[-1.7,-2.6,1],[1.8,-2.7,1.1],[-2.25,-2.9,.8]])cut(g,[[-.5,0],[0,1.9],[.5,0]],'#4f9a5b',{x,y,s,z:.12});for(const[x,y]of[[-6.9,-3.6],[6.9,-3.6],[-5.3,-.6],[5.3,-.6],[-4.3,-4.2],[4.4,-4.1]])cut(g,scal(.34,5,.7),'#ffd45c',{x,y,z:.05,r:x,e:.04});
  const m=critter(g);m.position.set(0,-3.9,.2);m.scale.setScalar(1.45);m.arm.forEach((a,i)=>{a.rotation.z=(i?-1:1)*.7});bake(g);
  const c=document.createElement('canvas');c.width=1600;c.height=400;const q=c.getContext('2d');q.font='800 225px Grandstander';q.textAlign='center';q.textBaseline='middle';q.lineJoin='round';q.strokeStyle='#7c2030';q.lineWidth=34;q.fillStyle='#ffd45c';q.strokeText('The Paper Book',800,215,1540);q.fillText('The Paper Book',800,205,1540);const t=new CanvasTexture(c);t.colorSpace=SRGBColorSpace;t.anisotropy=8;const p=new Mesh(new PlaneGeometry(15.2,3.8),new MeshBasicMaterial({map:t,transparent:true}));p.position.set(0,3.25,.1);g.add(p)}
