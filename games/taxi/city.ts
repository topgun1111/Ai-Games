import type {Scene} from '@babylonjs/core/scene';
import type {Mesh} from '@babylonjs/core/Meshes/mesh';
import {TransformNode} from '@babylonjs/core/Meshes/transformNode';
import {CreateGround} from '@babylonjs/core/Meshes/Builders/groundBuilder';
import {CreatePlane} from '@babylonjs/core/Meshes/Builders/planeBuilder';
import {CreateSphere} from '@babylonjs/core/Meshes/Builders/sphereBuilder';
import {VertexBuffer} from '@babylonjs/core/Buffers/buffer';
import {Texture} from '@babylonjs/core/Materials/Textures/texture';
import {DynamicTexture} from '@babylonjs/core/Materials/Textures/dynamicTexture';
import '@babylonjs/core/Engines/Extensions/engine.dynamicTexture';
import {StandardMaterial} from '@babylonjs/core/Materials/standardMaterial';
import {Color3} from '@babylonjs/core/Maths/math.color';
import {baked,file,model} from './model';
import {S} from './drive';
import {DIRS,N,PLACES,facing,sides,step,inside,type Ride,type Town} from './town';

/** Kavşağın ortasından tanınan yerin arsasının ortasına uzaklık (her iki yönde) */ const LOT=10.6;
/** Modellerde arsanın ortası, binanın ön yüzünden bu kadar geridedir */ const BACK=2.3;
export const HOUSES=['house-1','house-2','house-3','house-4'],TREES=['tree-1','tree-2','tree-3'];
export const SKY=new Color3(.62,.83,.97);
export const title=(place:string)=>place.replace('-',' ').toUpperCase();

const put=(m:Mesh,x:number,z:number,h:number,p:TransformNode,s=1)=>{const i=m.createInstance('i');i.position.set(x,0,z);i.rotation.y=Math.atan2(-DIRS[h].x,-DIRS[h].y);i.scaling.setAll(s);i.parent=p;i.freezeWorldMatrix();i.isPickable=false;return i;};
/** Arsasının ortası (x,z) olan ve h yönüne bakan bina. */
const lot=(m:Mesh,x:number,z:number,h:number,p:TransformNode)=>put(m,x+DIRS[h].x*BACK,z+DIRS[h].y*BACK,h,p);

export class City {
  private root?:TransformNode;private boards=new Map<string,StandardMaterial>();
  constructor(private scene:Scene){}
  /** Bir kez: gökyüzü, uzak tepeler ve sokak zemini. */
  async sky(){
    const s=this.scene,dome=CreateSphere('gok',{diameter:216,segments:12,sideOrientation:1},s),p=dome.getVerticesData(VertexBuffer.PositionKind)!,c:number[]=[];
    for(let i=0;i<p.length;i+=3){const t=Math.min(1,Math.max(0,p[i+1]/75))**.7;c.push(SKY.r+(.20-SKY.r)*t,SKY.g+(.53-SKY.g)*t,SKY.b+(.93-SKY.b)*t,1);}
    dome.setVerticesData(VertexBuffer.ColorKind,c);const m=new StandardMaterial('gok',s);m.disableLighting=true;m.emissiveColor=Color3.White();m.fogEnabled=false;m.backFaceCulling=false;dome.material=m;dome.infiniteDistance=true;dome.isPickable=false;dome.applyFog=false;
    const G=(N+3)*S,mid=(N-1)*S/2,g=CreateGround('yer',{width:G,height:G},s),t=new Texture(file('ground.webp'),s,false,true,Texture.TRILINEAR_SAMPLINGMODE);
    // Resim 23×23'lük çeyrek; aynalanarak 46'lık karelere yayılır. Zeminin köşesi bir kavşak ortasına gelir.
    t.wrapU=t.wrapV=Texture.MIRROR_ADDRESSMODE;t.uScale=t.vScale=G/(S/2);t.uOffset=t.vOffset=0;t.anisotropicFilteringLevel=8;g.position.set(mid,0,mid);g.material=baked(t,s);g.isPickable=false;g.freezeWorldMatrix();
  }
  private board(place:string){
    let m=this.boards.get(place);if(m)return m;
    const t=new DynamicTexture('t',{width:512,height:160},this.scene,true),c=t.getContext() as CanvasRenderingContext2D;c.clearRect(0,0,512,160);
    c.fillStyle='#ffd35a';c.beginPath();c.roundRect(4,4,504,152,36);c.fill();c.fillStyle='#1f3557';c.beginPath();c.roundRect(14,14,484,132,28);c.fill();
    c.fillStyle='#fff6dc';c.textAlign='center';c.textBaseline='middle';const w=title(place);let f=92;do c.font=`700 ${f}px Town,serif`;while(c.measureText(w).width>440&&(f-=4)>20);c.fillText(w,256,86);t.update();t.hasAlpha=true;t.anisotropicFilteringLevel=8;
    m=baked(t,this.scene);m.opacityTexture=t;m.backFaceCulling=true;this.boards.set(place,m);return m;
  }
  /** Şehri kurar. Gerekli modeller o an yüklenir. */
  async show(t:Town,rides:readonly Ride[]){
    const s=this.scene,[places,houses,trees,barrier,post]=await Promise.all([Promise.all(t.lots.map(l=>model(l.place,s))),Promise.all(HOUSES.map(h=>model(h,s))),Promise.all(TREES.map(h=>model(h,s))),model('barrier',s),model('corner',s)]);
    this.root?.dispose();const root=this.root=new TransformNode('sehir',s),look=facing(t,rides);
    t.lots.forEach((l,i)=>{
      const [a,b]=sides(l.corner),sx=DIRS[b].x,sz=DIRS[a].y,cx=l.node.x*S,cz=l.node.y*S;lot(places[i],cx+sx*LOT,cz+sz*LOT,look[i],root);put(post,cx+sx*4.75,cz+sz*4.75,0,root);
      // Köşe tabelası: telefonda bina kadraja sığmasa da adı okunur. Dört yöne de bakar.
      for(let k=0;k<4;k++){const p=CreatePlane('t',{width:3.4,height:3.4*160/512},s);p.material=this.board(l.place);p.parent=root;p.isPickable=false;const o=k%2?1.9:3.05;p.position.set(cx+sx*4.75+DIRS[k].x*.1,o,cz+sz*4.75+DIRS[k].y*.1);p.rotation.y=Math.atan2(-DIRS[k].x,-DIRS[k].y);p.freezeWorldMatrix();}
    });
    const pick=(a:number,b:number,c:number,n:number)=>{const v=Math.sin(a*127.1+b*311.7+c*74.7)*43758.5453;return Math.floor((v-Math.floor(v))*n);};
    for(let x=-1;x<=N;x++)for(let y=-1;y<=N;y++){
      for(let c=0;c<4;c++){ // boş köşeler: ev
        if(t.lots.some(l=>l.node.x===x&&l.node.y===y&&l.corner===c))continue;const [a,b]=sides(c),sx=DIRS[b].x,sz=DIRS[a].y;if(!inside({x,y})&&!inside(step({x,y},a))&&!inside(step({x,y},b))&&!inside({x:x+sx,y:y+sz}))continue;
        lot(houses[pick(x,y,c,4)],x*S+sx*9.7,y*S+sz*9.7,(pick(x,y,c+9,2)?a:b)+2&3,root);
      }
      for(const h of [0,1]){ // iki kavşak arası: iki yanda evler ve ağaçlar
        const n=step({x,y},h);if(n.x>N||n.y>N)continue;if(!inside({x,y})&&!inside(n)&&!inside(step({x,y},1-h))&&!inside(step({x,y},3-h)))continue;
        for(const side of [1,-1]){const e=(h+(side>0?1:3))%4,at=(u:number,w:number):[number,number]=>[x*S+DIRS[h].x*u+DIRS[e].x*w,y*S+DIRS[h].y*u+DIRS[e].y*w];
          for(const [k,u] of [19.2,26.8].entries())if(pick(x*3+h,y,side*5+k,5))lot(houses[pick(x+k*3,y+h*7,side+2,4)],...at(u,9.7),(e+2)%4,root);else for(const [du,dw,m] of [[-1.8,9,0],[1.7,11,2],[.4,13.2,1]] as const)put(trees[(m+k)%3],...at(u+du,dw),0,root,1.15);
          for(const [k,u] of [15.9,23,30.1].entries())put(trees[pick(x+k,y+h,side+4,2)],...at(u,6.7),0,root,.62);
        }
      }
    }
    // Şehrin dışına çıkan yolların önü kapalı.
    for(let x=0;x<N;x++)for(let y=0;y<N;y++)for(let h=0;h<4;h++)if(!inside(step({x,y},h)))put(barrier,x*S+DIRS[h].x*8.4,y*S+DIRS[h].y*8.4,(h+2)%4,root);
  }
}
/** Hepsini önceden indir (ilk yolculuk beklemesin). */
export const preload=(s:Scene)=>Promise.allSettled([...PLACES,...HOUSES,...TREES,'barrier','corner'].map(n=>model(n,s)));
