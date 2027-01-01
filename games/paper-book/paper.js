// Kâğıt dünya: her şey ince, kenarı beyaz kesilmiş levhalardır. Sayfa açılınca dipten ayağa kalkar, kapanınca yatar.
import {AmbientLight,BoxGeometry,BufferAttribute,BufferGeometry,CanvasTexture,Color,DirectionalLight,DoubleSide,ExtrudeGeometry,Group,HemisphereLight,LineBasicMaterial,LineSegments,Mesh,MeshBasicMaterial,MeshLambertMaterial,Path,PCFSoftShadowMap,PerspectiveCamera,PlaneGeometry,PointLight,RepeatWrapping,Scene,Shape,SRGBColorSpace,Vector2,Vector3,WebGLRenderer} from 'three';
export {Vector3};
export const PI=Math.PI,{sin,cos,abs,max,min,random}=Math;
export const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---- Zaman ---- */
const jobs=new Set();let speed=1;
export const setSpeed=s=>{speed=s};
export const io=t=>t<.5?2*t*t:1-(2-2*t)**2/2,out=t=>1-(1-t)**3,fall=t=>t*t,line=t=>t,back=t=>1+2.2*(t-1)**3+1.2*(t-1)**2,elas=t=>t>=1?1:1-2**(-9*t)*cos(t*13);
export const tw=(ms,f,e=io)=>new Promise(done=>jobs.add({t:0,ms,f,e,done}));
export const wait=ms=>tw(ms,()=>{},line);
export const to=(o,p,ms,e=io)=>{const a={};for(const k in p)a[k]=o[k];return tw(ms,t=>{for(const k in p)o[k]=a[k]+(p[k]-a[k])*t},e)};
export const later=(ms,f)=>{wait(ms).then(f)};

/* ---- Sahne ---- */
export let gl,cam;export const scene=new Scene();
const lights={};let quality='high';
export function start(canvas){
  gl=new WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});gl.shadowMap.enabled=true;gl.shadowMap.type=PCFSoftShadowMap;
  cam=new PerspectiveCamera(30,1,1,200);scene.background=new Color('#6b4331');
  lights.hemi=new HemisphereLight('#f6faff','#e6d3b6',2.35);lights.sun=new DirectionalLight('#fff0d6',2.3);lights.lamp=new PointLight('#ffc766',0,16,1.2);lights.fill=new AmbientLight('#ffffff',0);
  const s=lights.sun;s.position.set(-10,17,14);s.target.position.set(0,2,3);s.castShadow=true;s.shadow.bias=-.0006;s.shadow.normalBias=.03;s.shadow.radius=5;s.shadow.mapSize.set(2048,2048);
  Object.assign(s.shadow.camera,{left:-12,right:12,top:12,bottom:-12,near:2,far:50});scene.add(lights.hemi,s,s.target,lights.lamp);
  makeBook();
}
export function setQuality(q){quality=q;gl.shadowMap.enabled=q==='high';lights.sun.castShadow=q==='high';gl.setPixelRatio(min(q==='high'?2:1,devicePixelRatio));mats.paper.needsUpdate=mats.lit.needsUpdate=true;size()}
const MOODS={day:['#f6faff','#e6d3b6',2.35,'#fff0d6',2.3],rain:['#dbe5f0','#c6c0b0',2.05,'#e6edf6',1.1],night:['#a9b8f2','#5a5a8c',1.75,'#aebcf7',.9],storm:['#b9c8e4','#7c8298',1.85,'#c6d2ee',1],deep:['#eefcff','#c3d8cf',2.5,'#eafaff',1.9],dusk:['#fff0de','#e0bda2',2.2,'#ffd9ab',2.1]};
export function mood(name,ms=900){const m=MOODS[name],{hemi,sun}=lights,a=[hemi.color.clone(),hemi.groundColor.clone(),hemi.intensity,sun.color.clone(),sun.intensity],b=[new Color(m[0]),new Color(m[1]),m[2],new Color(m[3]),m[4]];
  return tw(ms,t=>{hemi.color.lerpColors(a[0],b[0],t);hemi.groundColor.lerpColors(a[1],b[1],t);hemi.intensity=a[2]+(b[2]-a[2])*t;sun.color.lerpColors(a[3],b[3],t);sun.intensity=a[4]+(b[4]-a[4])*t})}
export function lampAt(x,y,z,v,ms=500){const l=lights.lamp;if(x!==null)l.position.set(x,y,z);return to(l,{intensity:v},ms)}

/* ---- Kâğıt ---- */
function tex(size,draw,rep){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new CanvasTexture(c);t.wrapS=t.wrapT=RepeatWrapping;t.repeat.set(rep,rep);t.colorSpace=SRGBColorSpace;return t}
const grain=tex(256,(g,s)=>{g.fillStyle='#f6f6f6';g.fillRect(0,0,s,s);for(let i=0;i<2600;i++){const v=random()<.5?0:255;g.strokeStyle=`rgba(${v},${v},${v},${.03+random()*.05})`;g.lineWidth=.6+random()*1.6;const x=random()*s,y=random()*s,a=random()*7,l=2+random()*9;g.beginPath();g.moveTo(x,y);g.lineTo(x+cos(a)*l,y+sin(a)*l);g.stroke()}},.3);
const mats={paper:new MeshLambertMaterial({vertexColors:true,map:grain,side:DoubleSide}),lit:new MeshBasicMaterial({vertexColors:true,map:grain,side:DoubleSide})};
const RIM='#fbf6ea',hue=new Color();
/** Nokta listesinden bir kâğıt parçası. e: beyaz kenar, t: kalınlık, lit: ışık almaz, kendi parlar, keep: tek başına oynatılacak. */
export function cut(g,pts,col,o={}){const {x=0,y=0,z=0,s=1,r=0,e=.05,t=.04,hole,lit,keep}=o,v=p=>new Vector2(p[0]*s,p[1]*s),sh=new Shape(pts.map(v));if(hole)sh.holes.push(new Path(hole.map(v)));
  const G=new ExtrudeGeometry(sh,{depth:t,bevelEnabled:e>0,bevelSize:e,bevelThickness:.012,bevelSegments:1,curveSegments:1}),n=G.attributes.position.count,C=new Float32Array(n*3);
  for(const q of G.groups){hue.set(q.materialIndex&&e?(o.rim??RIM):col);for(let i=q.start;i<q.start+q.count;i++)hue.toArray(C,i*3)}
  G.setAttribute('color',new BufferAttribute(C,3));G.clearGroups();
  const m=new Mesh(G,lit?mats.lit:mats.paper);m.position.set(x,y,z);m.rotation.z=r;m.castShadow=m.receiveShadow=!lit;m.userData.keep=keep;g.add(m);return m}
/** Aynı gruptaki sabit parçaları tek parçada toplar: telefon tek seferde çizer. */
export function bake(root){const all=[];root.traverse(g=>all.push(g));for(const g of all)for(const mat of[mats.paper,mats.lit]){const L=g.children.filter(m=>m.isMesh&&m.material===mat&&!m.userData.keep&&!m.children.length);if(L.length<2)continue;
  let n=0;for(const m of L)n+=m.geometry.attributes.position.count;const G=new BufferGeometry();for(const[k,w]of[['position',3],['normal',3],['uv',2],['color',3]])G.setAttribute(k,new BufferAttribute(new Float32Array(n*w),w));let at=0;
  for(const m of L){m.updateMatrix();const q=m.geometry;q.applyMatrix4(m.matrix);for(const k of['position','normal','uv','color'])G.attributes[k].array.set(q.attributes[k].array,at*G.attributes[k].itemSize);at+=q.attributes.position.count;g.remove(m);q.dispose()}
  const M=new Mesh(G,mat);M.castShadow=M.receiveShadow=mat===mats.paper;g.add(M)}}
export const grp=(p,x=0,y=0,z=0,s=1)=>{const g=new Group();g.position.set(x,y,z);g.scale.setScalar(s);p.add(g);return g};
export const drop=o=>{o.parent?.remove(o);o.traverse(m=>m.geometry?.dispose())};

/* ---- Şekiller ---- */
export const circ=(r=1,n=36,x=0,y=0,ry=r,a=0,b=2*PI)=>Array.from({length:n+(b-a<6.2?1:0)},(_,i)=>[x+r*cos(a+(b-a)*i/n),y+ry*sin(a+(b-a)*i/n)]);
export const scal=(r,k,d=.13,n=8)=>Array.from({length:k*n},(_,i)=>{const a=2*PI*i/(k*n),q=r*(1+d*abs(sin(k*a/2)));return[q*cos(a),q*sin(a)]});
export function smooth(P,n=7){const o=[],N=P.length;for(let i=0;i<N;i++){const a=P[(i+N-1)%N],b=P[i],c=P[(i+1)%N],d=P[(i+2)%N];for(let j=0;j<n;j++){const t=j/n;o.push([0,1].map(k=>.5*(2*b[k]+(c[k]-a[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(3*b[k]-a[k]-3*c[k]+d[k])*t**3)))}}return o}
export const strip=(w,f,n=90)=>[[-w,-.02],...Array.from({length:n+1},(_,i)=>{const x=-w+2*w*i/n;return[x,f(x)]}),[w,-.02]];
export const arch=(w,h)=>[[-w,0],[-w,h],...Array.from({length:17},(_,i)=>[-w*cos(PI*(i+1)/18),h+w*sin(PI*(i+1)/18)]),[w,h],[w,0]];
export const rect=(w,h)=>[[-w,0],[-w,h],[w,h],[w,0]];
export const star=(r,q=.45,n=5)=>Array.from({length:n*2},(_,i)=>{const a=PI/2+PI*i/n,k=i%2?r*q:r;return[k*cos(a),k*sin(a)]});
export const heart=r=>Array.from({length:40},(_,i)=>{const a=2*PI*i/40;return[r*.0625*16*sin(a)**3,r*.0625*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))]}).reverse();
export const moon=r=>[...circ(r,30,0,0,r,PI*.3,PI*1.7+PI*.0),...circ(r*.82,24,r*.5,0,r*.82,PI*1.62,PI*.38)];
export function label(g,t,w,h,o={}){const c=document.createElement('canvas');c.width=512;c.height=512*h/w|0;const q=c.getContext('2d');q.font=`800 ${c.height*.8}px Grandstander`;q.fillStyle=o.col??'#2b3350';q.textAlign='center';q.textBaseline='middle';q.fillText(t,256,c.height*.56,500);const x=new CanvasTexture(c);x.colorSpace=SRGBColorSpace;x.anisotropy=8;const m=new Mesh(new PlaneGeometry(w,h),new MeshBasicMaterial({map:x,transparent:true}));m.position.set(o.x??0,o.y??0,o.z??0);m.userData.keep=1;g.add(m);return m}

/* ---- Kitap ---- */
const TILT=.14,UP=-(PI/2+TILT),DEPTH=10.2;let floor,cover,skyP,sheet,sheetM,sky;
function slab(p,w,h,d,y,z,cols){const G=new BoxGeometry(w,h,d),N=G.attributes.normal,U=G.attributes.uv;for(let i=0;i<U.count;i++)U.setXY(i,U.getX(i)*(abs(N.getX(i))>.5?d:w),U.getY(i)*(abs(N.getY(i))>.5?d:h));const mk=c=>new MeshLambertMaterial({color:c,map:grain}),m=new Mesh(G,Array.isArray(cols)?cols.map(mk):mk(cols));m.position.set(0,y,z);m.castShadow=m.receiveShadow=true;p.add(m);return m}
const glow=(m,c,k=.24)=>{m.color.set(c);m.emissive.set(c);m.emissiveIntensity=k};
function makeBook(){
  const wood=tex(512,(g,s)=>{g.fillStyle='#8a583d';g.fillRect(0,0,s,s);for(let i=0;i<170;i++){g.strokeStyle=`rgba(${random()<.5?'60,30,18':'190,130,90'},${.05+random()*.1})`;g.lineWidth=1+random()*4;const y=random()*s;g.beginPath();g.moveTo(0,y);g.bezierCurveTo(s*.3,y+random()*14-7,s*.6,y+random()*14-7,s,y);g.stroke()}},7);
  const desk=new Mesh(new PlaneGeometry(160,160),new MeshLambertMaterial({map:wood}));desk.rotation.x=-PI/2;desk.position.y=-1;desk.receiveShadow=true;scene.add(desk);
  slab(scene,17.6,.2,10.7,-.9,5.15,'#b23a48');slab(scene,17,.72,10.3,-.44,5.1,'#efe6d2');floor=slab(scene,16.9,.08,DEPTH,-.04,DEPTH/2,'#cfe3a8');
  cover=grp(scene,0,.02,0);skyP=slab(cover,16.9,.05,DEPTH,.04,DEPTH/2,'#bfe3ee');slab(cover,17,.3,10.3,.22,5.1,'#efe6d2');slab(cover,17.6,.2,10.7,.47,5.15,'#b23a48');
  sheet=grp(scene,0,.03,0);sheetM=slab(sheet,16.9,.03,DEPTH,.02,DEPTH/2,['#efe6d2','#efe6d2','#ffffff','#ffffff','#efe6d2','#efe6d2']);sheet.visible=false;sky=grp(scene,0,0,.06);sky.rotation.x=-TILT;
}
/** Kapağın üstündeki resim: x sağa, y yukarı. */
export const coverArt=()=>{const g=grp(cover,0,.58,5.1);g.rotation.x=-PI/2;return g};
export const paint=(f,s,k)=>{floor.material.color.set(f);glow(skyP.material,s,k)};
export const openCover=()=>to(cover.rotation,{x:UP},1500),shutCover=()=>to(cover.rotation,{x:0},1100);
export const isOpen=()=>cover.rotation.x<-.1;
export let page=null;
/** Dik duran parça: dibinden katlanır. d: ne kadar geç kalkacağı. */
export const stand=(x,z,d=0)=>{const g=grp(page.root,x,0,z);g.delay=d;page.stands.push(g);return g};
export const onSky=(x,y,d=0)=>{const g=grp(page.sky,x,y,.02);g.delay=d;page.pops.push(g);return g};
/** Yerdeki ya da havada duran parça: büyüyerek gelir. */
export const loose=(x,y,z,d=.2)=>{const g=grp(page.root,x,y,z);g.delay=d;page.pops.push(g);return g};
export const flat=(x,z,y=.012,d=0)=>{const g=loose(x,y,z,d),f=grp(g);f.rotation.x=-PI/2;return f};
export const tick=f=>{page.ticks.push(f)};
const setFold=(g,k)=>{g.rotation.x=PI/2*(1-k);g.visible=abs(k)>.02};
export const fold=(g,k,ms)=>{const a=1-g.rotation.x/(PI/2);return tw(ms,t=>setFold(g,a+(k-a)*t),k?elas:io)};
export const grow=(g,k=1,ms=600,e=elas)=>{g.visible=true;const a=g.scale.y<.05?.01:g.scale.y;return tw(ms,t=>g.scale.setScalar(max(.01,a+(k-a)*t)),e)};
export const shrink=(g,ms=250)=>{const a=g.scale.y;return tw(ms,t=>g.scale.setScalar(max(.01,a*(1-t)))).then(()=>{g.visible=false})};
export const hide=g=>{g.visible=false;g.scale.setScalar(.01);return g};
/** Eski sayfayı toplar; turn doğruysa yaprağı çevirir; yenisini kurar. sounds: {paper,turn,pop}. */
export async function showPage(def,turn,sounds,leave){const old=page,k=def.glow??.24;
  if(old){sounds.paper();old.live=false;leave();await Promise.all([...old.stands.filter(g=>g.visible).map(g=>fold(g,0,360)),...old.pops.filter(g=>g.visible).map(g=>shrink(g,280)),lampAt(null,0,0,0,250)]);drop(old.root);drop(old.sky);page=null}
  mood(def.mood??'day',old?700:10);
  if(old&&turn){sheetM.material[2].color.copy(floor.material.color);glow(sheetM.material[3],def.sky,k);sheet.rotation.x=0;sheet.visible=true;floor.material.color.set(def.floor);sounds.turn();await to(sheet.rotation,{x:UP},950);sheet.visible=false}
  paint(def.floor,def.sky,k);
  page={root:grp(scene),sky:grp(sky),stands:[],pops:[],ticks:[],cast:[],live:true};const P=page;def.scene=def.build(P);bake(P.root);bake(P.sky);
  P.stands.forEach(g=>setFold(g,0));const size=P.pops.map(g=>g.scale.x);P.pops.forEach(g=>g.scale.setScalar(.01));
  P.stands.filter(g=>!g.hold).forEach((g,n)=>later(g.delay*1300+n*26,()=>{if(n%2===0)sounds.pop(n%7);fold(g,1,950)}));P.pops.forEach((g,i)=>{if(!g.hold)later(g.delay*1200+150,()=>grow(g,size[i],600,back))});
  await wait(800)}
export function closePage(){if(!page)return;drop(page.root);drop(page.sky);page=null;lights.lamp.intensity=0;mood('day',10)}

/* ---- Uçuşan parçalar ---- */
export function puff(x,y,z,o={}){const {n=14,cols=['#ffffff'],shape=()=>circ(.1,8),v=2.5,up=3,g=4.6,ms=1100,spin=6,lit,s=1}=o;for(let i=0;i<(calm?n/3:n);i++){const m=cut(scene,shape(i),cols[i%cols.length],{x,y,z,e:o.e??0,t:.01,lit,s}),a=random()*2*PI,V=v*(.35+random()*.8),U=up*(.5+random()*.8),w=(random()-.5)*spin;
  tw(ms*(.7+random()*.5),t=>{const q=t*ms/1000;m.position.set(x+cos(a)*V*q,max(.04,y+U*q-g*q*q),z+sin(a)*V*q*.6);m.rotation.z=w*q;if(t>.7)m.scale.setScalar(max(.01,(1-t)/.3))},line).then(()=>drop(m))}}
export const confetti=(x,y,z,n=26)=>puff(x,y,z,{n,cols:['#e4572e','#ffd45c','#4a97d2','#6dbb6b','#f08a9b','#8f6cc0'],shape:i=>i%2?rect(.09,.13):circ(.09,8),ms:1500,spin:14});
export const drops=(x,z,n=14,y=.1)=>puff(x,y,z,{n,cols:['#64b3d4','#a9dcee'],shape:()=>smooth([[0,.2],[.1,0],[0,-.1],[-.1,0]],4),v:1.6,up:3.4,g:5,ms:750,spin:0});
export const hearts=(x,y,z)=>puff(x,y,z,{n:10,cols:['#e4576e','#f08a9b'],shape:()=>heart(.2),v:1.2,up:2.6,g:1,ms:1500,spin:1,e:.02});
/** Yağmur: tek çizgi kümesi. Dönen nesnenin on alanı false olunca diner. */
export function rain(n=130,slant=.06){const P=new Float32Array(n*6),L=Array.from({length:n},()=>[random()*17-8.5,random()*9,random()*6.5+.4,7+random()*5]),G=new BufferGeometry();G.setAttribute('position',new BufferAttribute(P,3));const m=new LineSegments(G,new LineBasicMaterial({color:'#dff0fb',transparent:true,opacity:.75}));m.frustumCulled=false;page.root.add(m);const c={on:true};
  tick((t,dt)=>{L.forEach((d,i)=>{d[1]-=d[3]*dt;if(d[1]<0&&c.on)d[1]+=9;const y=max(-5,d[1]);P.set([d[0]-y*slant,y+.45,d[2],d[0]-(y+.45)*slant+slant*.6,y,d[2]],i*6)});G.attributes.position.needsUpdate=true});return c}

/* ---- Kamera: kitap her ekranda sığar ---- */
export const view={k:0};let A,B;const proj=new Vector3();let margins=()=>({top:8,bottom:110,coverBottom:200});
export const setMargins=f=>{margins=f};
function fit(pitch,pts,t,b){const w=innerWidth,h=innerHeight;let lo=12,hi=110,r;cam.aspect=w/h;cam.clearViewOffset();const at=d=>{cam.position.set(0,1.5+sin(pitch)*d,3.3+cos(pitch)*d);cam.lookAt(0,1.5,3.3);cam.updateMatrixWorld();cam.updateProjectionMatrix();let X=0,u=-9,l=9;for(const p of pts){proj.set(...p).project(cam);X=max(X,abs(proj.x));u=max(u,proj.y);l=min(l,proj.y)}return{X,u,l}};
  for(let i=0;i<22;i++){const d=(lo+hi)/2;r=at(d);(r.X<.985&&(r.u-r.l)/2*h<max(60,h-t-b))?hi=d:lo=d}r=at(hi);const mid=(1-(r.u+r.l)/2)/2*h;return{pitch,d:hi,off:mid-(t+(h-t-b)/2)}}
export function size(){const w=innerWidth,h=innerHeight,tall=w<h,m=margins(),q=8.9,x=tall?5.75:8.3;gl.setSize(w,h,false);A=fit(1.12,[[-q,.6,-.1],[q,.6,-.1],[-q,.6,10.5],[q,.6,10.5]],m.top,m.coverBottom);B=fit(tall?.6:.42,[[-x,0,7.3],[x,0,7.3],[-x*.97,3,1],[x*.97,3,1],[0,tall?8.8:7,0]],tall?m.top+54:8,m.bottom)}
function place(){const k=view.k,m=(a,b)=>a+(b-a)*k,p=m(A.pitch,B.pitch),d=m(A.d,B.d);cam.aspect=innerWidth/innerHeight;cam.position.set(0,1.5+sin(p)*d,3.3+cos(p)*d);cam.lookAt(0,1.5,3.3);cam.setViewOffset(innerWidth,innerHeight,0,m(A.off,B.off),innerWidth,innerHeight)}
/** Hedefin ekrandaki yeri ve yarıçapı: [nesne, x, y, yarıçap, z]. */
export function spot([g,x,y,r,z=0]){g.updateWorldMatrix(true,false);proj.set(x,y,z);g.localToWorld(proj);const d=proj.distanceTo(cam.position);proj.project(cam);return[(proj.x+1)/2*innerWidth,(1-proj.y)/2*innerHeight,r*innerHeight/(2*d*Math.tan(cam.fov*PI/360))]}

/* ---- Döngü ---- */
let last=0,slow=0;
export function run(each,lag){const frame=now=>{requestAnimationFrame(frame);const real=now-last;last=now;if(document.hidden)return;const dt=min(50,real)*speed;
  for(const j of[...jobs]){j.t+=dt;const t=min(1,j.t/j.ms);j.f(t>=1?j.e(1):j.e(t));if(t>=1){jobs.delete(j);j.done()}}
  if(page?.live)for(const f of page.ticks)f(now/1000,dt/1000);each(now);place();gl.render(scene,cam);
  slow=real>45&&real<400?slow+1:max(0,slow-1);if(slow>90){slow=0;lag()}};requestAnimationFrame(t=>{last=t;frame(t)})}
