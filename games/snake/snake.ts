import {Mesh} from '@babylonjs/core/Meshes/mesh';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer';
import {BoundingInfo} from '@babylonjs/core/Culling/boundingInfo';
import {PBRMaterial} from '@babylonjs/core/Materials/PBR/pbrMaterial';
import {Color3} from '@babylonjs/core/Maths/math.color';
import {Quaternion,Vector3 as V} from '@babylonjs/core/Maths/math.vector';
import type {Texture} from '@babylonjs/core/Materials/Textures/texture';
import type {Loader,Models} from './assets';
import type {Stage} from './scene';
import type {Trail} from './rules';

export const SKINS=['emerald','coral','ocean','sunset','royal','candy'] as const;
export type Skin=typeof SKINS[number];
const TAU=Math.PI*2,NECK=1.02,THIN=.86,EYE=[.86,.74,1.764] as const,EYE_R=.50;
const clamp=(x:number,a=0,b=1)=>Math.max(a,Math.min(b,x)),ease=(x:number)=>x*x*(3-2*x);

/** Oyuncunun yılanı: iz boyunca akan pullu gövde ve kımıldayan baş. */
export class SnakeView {
  readonly head:TransformNode;readonly body:Mesh;readonly mouth=new V();
  private rings:number;private sides:number;
  private pos:Float32Array;private nor:Float32Array;private uv:Float32Array;private lift:Float32Array;
  private skull:TransformNode;private jaw:TransformNode;private tongue:Mesh;private eyes:{node:TransformNode;lid:TransformNode;side:number}[]=[];
  private skin:PBRMaterial;private face:PBRMaterial;private textures=new Map<Skin,[Texture,Texture]>();
  private bulges:{s:number;size:number}[]=[];private travelled=0;private last=new V();private open=0;private blink=2;private flick=1.5;private look=new V(0,0,1);private roll=0;
  private seeds=0;
  constructor(private stage:Stage,models:Models,t:{body_n:Texture;head_n:Texture;eye:Texture},detail:'low'|'medium'|'high'){
    const s=stage.scene;this.rings=detail==='low'?90:detail==='medium'?115:150;this.sides=detail==='low'?14:24;
    const skin=(name:string,n:Texture,level:number)=>{const m=new PBRMaterial(name,s);m.metallic=0;m.roughness=.44;m.bumpTexture=n;n.level=level;m.clearCoat.isEnabled=true;m.clearCoat.intensity=.45;m.clearCoat.roughness=.22;m.albedoColor=new Color3(1.06,1.06,1.06);return m;};
    this.skin=skin('gövde',t.body_n,1.15);this.face=skin('yüz',t.head_n,1.0);this.face.albedoColor=new Color3(2.1,2.1,2.1);
    const n=(this.rings+1)*(this.sides+1);
    this.pos=new Float32Array(n*3);this.nor=new Float32Array(n*3);this.uv=new Float32Array(n*2);this.lift=new Float32Array(this.rings+1);
    const ix:number[]=[];for(let i=0;i<this.rings;i++)for(let k=0;k<this.sides;k++){const a=i*(this.sides+1)+k,b=a+this.sides+1;ix.push(a,a+1,b,a+1,b+1,b);}
    const b=this.body=new Mesh('gövde',s);b.setVerticesData(VertexBuffer.PositionKind,this.pos,true,3);b.setVerticesData(VertexBuffer.NormalKind,this.nor,true,3);b.setVerticesData(VertexBuffer.UVKind,this.uv,true,2);b.setIndices(ix);
    b.material=this.skin;b.receiveShadows=true;b.alwaysSelectAsActiveMesh=true;b.isPickable=false;b.doNotSyncBoundingInfo=true;b.setBoundingInfo(new BoundingInfo(new V(-40,-1,-40),new V(40,6,40)));
    // Baş
    const h=this.head=new TransformNode('baş',s);h.rotationQuaternion=Quaternion.Identity();
    this.skull=new TransformNode('üst',s);this.skull.parent=h;this.skull.position.set(0,-.05,.45);
    this.jaw=new TransformNode('çene',s);this.jaw.parent=h;this.jaw.position.set(0,-.05,.45);
    const plain=new PBRMaterial('ağız',s);plain.metallic=0;plain.roughness=.32;plain.albedoColor=new Color3(2,2,2);
    const part=(name:string,m:PBRMaterial,parent:TransformNode)=>{const x=models.mesh('head_'+name,s);x.material=m;x.parent=parent;x.position.set(0,.05,-.45);x.alwaysSelectAsActiveMesh=true;stage.cast(x);return x;};
    part('skull',this.face,this.skull);part('palate',plain,this.skull);part('jaw',this.face,this.jaw);part('floor',plain,this.jaw);
    this.tongue=part('tongue',plain,this.jaw);this.tongue.position.set(0,.02,.55);
    const eye=new PBRMaterial('göz',s);eye.metallic=0;eye.roughness=.06;eye.albedoTexture=t.eye;eye.albedoColor=new Color3(2,2,2);eye.emissiveTexture=t.eye;eye.emissiveColor=new Color3(.16,.16,.16);eye.clearCoat.isEnabled=true;eye.clearCoat.intensity=1;eye.clearCoat.roughness=.02;
    for(const side of [-1,1]){
      const node=new TransformNode('göz',s);node.parent=this.skull;node.position.set(EYE[0]*side,EYE[1]+.05,EYE[2]-.45);node.scaling.setAll(EYE_R);node.rotationQuaternion=Quaternion.Identity();
      const e=models.mesh('head_eye',s);e.material=eye;e.parent=node;e.alwaysSelectAsActiveMesh=true;
      const lid=new TransformNode('kapak',s);lid.parent=this.skull;lid.position.copyFrom(node.position);lid.scaling.setAll(EYE_R);
      const l=models.mesh('head_lid',s);l.material=this.face;l.parent=lid;l.alwaysSelectAsActiveMesh=true;
      this.eyes.push({node,lid,side});
    }
    stage.cast(b);
  }
  async setSkin(k:Skin,loader:Loader){
    let t=this.textures.get(k);
    if(!t){t=await Promise.all([loader.texture(k+'_body',{aniso:8}),loader.texture(k+'_head',{clamp:true})]) as [Texture,Texture];this.textures.set(k,t);}
    this.skin.albedoTexture=t[0];this.face.albedoTexture=t[1];
    const shine=k==='candy'||k==='ocean';
    for(const m of [this.skin,this.face]){m.iridescence.isEnabled=shine;m.iridescence.intensity=k==='candy'?.75:.35;m.iridescence.minimumThickness=220;m.iridescence.maximumThickness=480;m.roughness=k==='royal'?.36:.44;}
  }
  swallow(size:number){this.bulges.push({s:.2,size});}
  reset(){this.bulges=[];this.travelled=0;this.open=0;this.lift.fill(0);}

  /** mood: 0 sakin, 1 sersem. gape: ağız açıklığı isteği. rise: menüde boynu kaldırma. */
  update(o:{trail:readonly Trail[];step:number;x:number;z:number;heading:number;length:number;radius:number;speed:number;dt:number;time:number;gape:number;dizzy:boolean;dash:boolean;look:V|null;rise?:number}){
    const {trail,step,dt,time,radius:R}=o,hs=R*NECK,rise=o.rise??0;
    const moved=Math.hypot(o.x-this.last.x,o.z-this.last.z);if(moved<3)this.travelled+=moved;this.last.set(o.x,0,o.z);
    for(const b of this.bulges)b.s+=dt*(6.5+o.length*.18);
    this.bulges=this.bulges.filter(b=>b.s<o.length*.86);
    const joint=1.25*hs,n=this.rings,S=this.sides,L=Math.max(3,o.length-joint);
    // İz üzerinde uzaklıkla örnekleme; başın yarım adımı da hesaba katılır.
    const first=Math.hypot(o.x-trail[0].x,o.z-trail[0].z);
    const at=(d:number)=>{
      if(d<=first)return [o.x+(trail[0].x-o.x)*(first?d/first:0),o.z+(trail[0].z-o.z)*(first?d/first:0),trail[0].y];
      const f=(d-first)/step,i=Math.min(trail.length-2,Math.floor(f)),t=Math.min(1,f-i),a=trail[i],b=trail[i+1];
      return [a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,a.y+(b.y-a.y)*t];
    };
    const px=new Float32Array(n+1),pz=new Float32Array(n+1),py=new Float32Array(n+1),pr=new Float32Array(n+1),ps=new Float32Array(n+1);
    for(let i=0;i<=n;i++){
      const s=(i/n)**1.04*L,d=joint+s,[x,z,y]=at(d),[x2,z2]=at(d+.35);
      const tx=x-x2,tz=z-z2,l=Math.hypot(tx,tz)||1;
      const wave=rise?0:Math.sin((this.travelled-d)*1.05)*.30*R/.62*ease(clamp((s-.4)/4))*ease(clamp((L-s)/2+.25));
      px[i]=x-tz/l*wave;pz[i]=z+tx/l*wave;
      const tail=clamp((L-s)/(L*.40));
      let r=R*(s<1.3*R/.62?NECK+(THIN-NECK)*ease(s/(1.3*R/.62)):THIN+(1-THIN)*ease(clamp((s-1.3*R/.62)/2.6)))*Math.pow(tail,.72);
      r*=1+.018*Math.sin(time*2.2-s*.9);
      for(const b of this.bulges){const q=(s-b.s)/(.95+b.size*.25);r*=1+b.size*.46*Math.exp(-q*q)*Math.min(1,tail*2)*ease(clamp(b.s/2.6));}
      pr[i]=Math.max(.02,r);ps[i]=s;py[i]=y;
    }
    // Gövde kendi üstünden geçerken alttakinin üstüne tırmanır.
    const target=new Float32Array(n+1);
    if(!rise)for(let i=n;i>=0;i--){
      let h=0;
      for(let j=i+7;j<=n;j++){
        const dx=px[i]-px[j],dz=pz[i]-pz[j],q=dx*dx+dz*dz,m=pr[i]+pr[j]+.12;
        if(q<m*m&&ps[j]-ps[i]>6*R)h=Math.max(h,target[j]+1.75*pr[j]*Math.sqrt(1-q/(m*m)));
      }
      target[i]=Math.min(h,3.6*R);
    }
    for(let k=0;k<5;k++)for(let i=1;i<n;i++)target[i]=Math.max(target[i],(target[i-1]+target[i+1])*.5-.004);
    const soft=1-Math.exp(-dt*14);
    for(let i=0;i<=n;i++){this.lift[i]+=(target[i]-this.lift[i])*soft;py[i]+=this.lift[i]+pr[i]*.86+(rise?0:.20*R*(1-clamp(ps[i]/2.4))**2);}
    let v=0;
    for(let i=0;i<=n;i++){
      const a=Math.max(0,i-1),b=Math.min(n,i+1);
      let fx=px[a]-px[b],fy=py[a]-py[b],fz=pz[a]-pz[b];const fl=Math.hypot(fx,fy,fz)||1;fx/=fl;fy/=fl;fz/=fl;
      let rx=fz,rz=-fx;const rl=Math.hypot(rx,rz)||1;rx/=rl;rz/=rl;
      const ux=fy*rz,uy=fz*rx-fx*rz,uz=-fy*rx,slope=(pr[b]-pr[a])/fl,r=pr[i];
      if(i)v+=Math.hypot(px[i]-px[i-1],py[i]-py[i-1],pz[i]-pz[i-1])/(TAU*R*.97);
      for(let k=0;k<=S;k++){
        const t=k/S*TAU,c=Math.cos(t),e=Math.sin(t),f=e<0?.80:1,q=(i*(S+1)+k);
        this.pos[q*3]=px[i]+(rx*c+ux*e*f)*r;this.pos[q*3+1]=py[i]+uy*e*f*r;this.pos[q*3+2]=pz[i]+(rz*c+uz*e*f)*r;
        const nx=rx*c+ux*e+fx*slope,ny=uy*e+fy*slope,nz=rz*c+uz*e+fz*slope,nl=Math.hypot(nx,ny,nz)||1;
        this.nor[q*3]=nx/nl;this.nor[q*3+1]=ny/nl;this.nor[q*3+2]=nz/nl;
        this.uv[q*2]=k/S;this.uv[q*2+1]=v;
      }
    }
    this.body.updateVerticesData(VertexBuffer.PositionKind,this.pos);this.body.updateVerticesData(VertexBuffer.NormalKind,this.nor);this.body.updateVerticesData(VertexBuffer.UVKind,this.uv);
    // ---- Baş ----
    const h=this.head;h.scaling.setAll(hs*1.0);
    let f=new V(o.x-px[0],0,o.z-pz[0]);const hd=new V(Math.cos(o.heading),0,Math.sin(o.heading));
    f=f.lengthSquared()>.001?f.normalize().scale(.45).add(hd.scale(.55)):hd;
    if(rise){f=new V(px[0]-px[2],py[0]-py[2],pz[0]-pz[2]).normalize();if(o.look){f=f.scale(.12).add(o.look.subtract(new V(px[0],py[0],pz[0])).normalize());}}
    else f.y=-.03+.03*Math.sin(time*1.7);
    f.normalize();
    this.roll+=((o.dizzy?.34*Math.sin(time*9):0)-this.roll)*Math.min(1,dt*8);
    let r=V.Cross(V.Up(),f).normalize();const u=V.Cross(f,r);
    r=r.scale(Math.cos(this.roll)).add(u.scale(Math.sin(this.roll)));const u2=V.Cross(f,r);
    h.rotationQuaternion=Quaternion.RotationQuaternionFromAxis(r,u2,f);
    h.position.set(px[0]-f.x*.10*hs,py[0]-f.y*.10*hs+(o.dizzy?.06*Math.sin(time*18):0),pz[0]-f.z*.10*hs);
    this.open+=(o.gape-this.open)*(1-Math.exp(-dt*(o.gape>this.open?16:20)));
    this.skull.rotation.x=-this.open*.52;this.jaw.rotation.x=this.open*.62;
    this.mouth.copyFrom(h.position).addInPlace(f.scale(2.1*hs));
    // Dil
    this.flick-=dt;if(this.flick<-.9)this.flick=1.6+2.6*Math.abs(Math.sin(++this.seeds*7.7));
    const out=this.flick<0?Math.abs(Math.sin(this.flick*TAU*1.1)):0,long=Math.max(out,this.open*.35);
    this.tongue.scaling.set(1.25,1,.15+.98*long);this.tongue.rotation.x=.06+.22*Math.sin(time*26)*out-this.open*.2;this.tongue.rotation.y=.12*Math.sin(time*19)*out;this.tongue.setEnabled(long>.03);
    // Gözler
    this.blink-=dt;if(this.blink<-.16)this.blink=1.8+3.2*Math.abs(Math.sin(++this.seeds*3.1));
    const shut=o.dizzy?.62:this.blink<0?1-Math.abs(this.blink+.08)/.08:o.dash?.30:.10;
    if(o.look){const inv=Quaternion.Inverse(h.rotationQuaternion!),d=o.look.subtract(h.position);d.rotateByQuaternionToRef(inv,d);d.normalize();this.look=V.Lerp(this.look,d,Math.min(1,dt*7));}
    for(const e of this.eyes){
      const d=new V(e.side*.52,.38,.76);d.normalize();
      const w=o.dizzy?new V(Math.cos(time*9*e.side)*.45,Math.sin(time*9)*.45,0):new V(this.look.x*.55,this.look.y*.45,this.look.z*.30);
      const g=d.add(w).normalize(),x=V.Cross(V.Up(),g).normalize();
      e.node.rotationQuaternion=Quaternion.RotationQuaternionFromAxis(x,V.Cross(g,x),g);
      e.lid.rotation.set(-1.15+shut*1.55,e.side*.62,0);
    }
  }
}
