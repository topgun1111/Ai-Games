/* Parçaların gövdedeki yerleri: her parçanın her sayısı için ayrı çizilmiş düzen. Yalnız hesap; tests/monster.test.ts dener.
   Birim: gövde yaklaşık 2,3 geniş. x sağa, z yukarı, z=0 gövdenin tabanı. Açılar derece, saat yönü artı. */
import {type Kind,type Monster,type Part,type Shape,type Size} from './rules';
export interface Outline{/** Tepe */top:number;/** z=0,.1,.2... için yarı genişlik */half:readonly number[]}
/** a: açı (kol ve kuyrukta 0 dışarı doğru yatay, artı yukarı; kulak ve boynuzda 0 dik, artı sağa). s: boy. flip: aynalı. back: gövdenin arkasında */
export interface Place{x:number;z:number;a:number;s:number;flip:boolean;layer:number}
export const widthAt=(o:Outline,z:number)=>{const i=Math.max(0,Math.min(o.half.length-1.001,z*10)),k=Math.floor(i);return o.half[k]+(o.half[Math.min(k+1,o.half.length-1)]-o.half[k])*(i-k);};
/** Yüzün ortasından bu açıda gövdenin kenarı */
export function edge(o:Outline,deg:number){const a=deg*Math.PI/180,c=o.top*.56;let r=.2;while(r<3){const x=Math.sin(a)*r,z=c+Math.cos(a)*r;if(z>=o.top||z<=0||Math.abs(x)>widthAt(o,z))break;r+=.02;}return{x:Math.sin(a)*r,z:c+Math.cos(a)*r};}
const EYES:Record<number,{at:[number,number][];s:number}>={1:{at:[[0,0]],s:1.3},2:{at:[[-.4,0],[.4,0]],s:.96},3:{at:[[-.44,-.13],[.44,-.13],[0,.33]],s:.9},4:{at:[[-.27,.3],[.27,.3],[-.6,-.12],[.6,-.12]],s:.76},5:{at:[[-.62,-.02],[0,-.18],[.62,-.02],[-.31,.38],[.31,.38]],s:.74}};
const EARS:Record<number,number[]>={1:[0],2:[-50,50],3:[-60,0,60],4:[-78,-34,34,78],5:[-86,-45,0,45,86]},WIDE:Record<number,number[]>={1:[72],2:[-72,72],3:[-94,-60,72],4:[-98,-62,62,98],5:[-100,-66,60,86,112]};
const HORNS:Record<number,number[]>={1:[0],2:[-28,28],3:[-36,0,36],4:[-48,-17,17,48],5:[-58,-29,0,29,58]};
const LEGS:Record<number,{at:number[];s:number}>={1:{at:[0],s:1.2},2:{at:[-.5,.5],s:1},3:{at:[-.72,0,.72],s:.94},4:{at:[-.86,-.3,.3,.86],s:.82},5:{at:[-.94,-.48,0,.48,.94],s:.74}};
const SIDE:Record<number,{z:number;a:number}[]>={0:[],1:[{z:.44,a:16}],2:[{z:.54,a:34},{z:.33,a:-14}],3:[{z:.6,a:52},{z:.44,a:12},{z:.29,a:-26}]};
/** Kaçıncı kol hangi yanda: 1 sağ, 2 sol, 3 sağ... */
const ARMSIDE=(i:number)=>i%2?-1:1;
export const EARSIZE=(s?:Size)=>s==='big'?1.32:s==='small'?.56:.92;
export const HORNSIZE=(s?:Size)=>s==='big'?1.2:s==='small'?.52:.82;
export const EYESIZE=(s?:Size)=>s==='big'?1.28:s==='small'?.56:1;
export const NOSESIZE=(s?:Size)=>s==='big'?1.42:s==='small'?.52:.9;
export const MOUTHSIZE=(s?:Size)=>s==='big'?1.45:s==='small'?.46:.82;
/** Bacakların gövdeyi kaldırdığı yükseklik */
export const lift=(m:Pick<Monster,'parts'>)=>{const n=m.parts.filter(p=>p.kind==='leg').length;return n?.66*LEGS[n].s:0;};
export interface Face{eye:{x:number;z:number;s:number};nose:{z:number};mouth:{z:number;s:number}}
/** Parçaların yerleri; parts sırasıyla. Göz, burun ve ağız üst üste gelmez; büyük parça yüzün içine sığar. */
export function places(m:Monster,o:Outline):Place[]{
  const by=(k:Kind)=>m.parts.filter(p=>p.kind===k),out=new Map<Part,Place>(),n=(k:Kind)=>by(k).length,H=o.top;
  const put=(p:Part,x:number,z:number,a:number,s:number,layer:number,flip=false)=>out.set(p,{x,z,a,s,flip,layer});
  // gözler
  const E=EYES[n('eye')];if(E){const ez=eyeLine(m,o);by('eye').forEach((p,i)=>{const s=E.s*EYESIZE(p.size),grow=Math.max(.72,Math.min(1.3,EYESIZE(p.size)));const[x,z]=E.at[i];put(p,x*grow,ez+z*grow,0,s,60+i);});
    // Gözler gövdeden taşmasın
    const l=by('eye').map(p=>out.get(p)!),k=Math.min(1,...l.map(q=>(widthAt(o,Math.min(H-.25,q.z))+.1)/(Math.abs(q.x)+.36*q.s)));if(k<1)for(const q of l){q.x*=k;q.s*=k;q.z=ez+(q.z-ez)*k;}}
  by('nose').forEach(p=>put(p,0,noseLine(m,o),0,NOSESIZE(p.size),70));
  by('mouth').forEach(p=>put(p,0,mouthLine(m,o),0,mouthFit(m,o,p),50));
  by('tooth').forEach((p,i)=>put(p,i-(n('tooth')-1)/2,0,0,1,51));// Dişin yeri ağızla birlikte çizilirken bulunur.
  const horns=n('horn'),A=horns?WIDE:EARS;
  by('ear').forEach((p,i)=>{const a=A[n('ear')][i],e=edge(o,a),s=EARSIZE(p.size)*(n('ear')>3?.86:1),r=a*Math.PI/180;put(p,e.x-Math.sin(r)*.16*s,e.z-Math.cos(r)*.16*s,a,s,10+(Math.abs(a)<20?0:1),a<0);});
  const wide=n('hair')?1.3:1;
  // Saç varken boynuzlar saçın içinden dışarı uzanır.
  by('horn').forEach((p,i)=>{const a=HORNS[horns][i]*wide,e=edge(o,a),s=HORNSIZE(p.size)*(horns>3?.88:1),r=a*Math.PI/180,out_=n('hair')?.42*Math.max(0,1-Math.abs(a)/75)*(p.size==='small'?1.35:1)-.1*s:-.1*s;put(p,e.x+Math.sin(r)*out_,e.z+Math.cos(r)*out_,a*.86,s,12,a<0);});
  by('hair').forEach(p=>put(p,0,H-.16,0,Math.min(1,(widthAt(o,H-.45)+.24)/1.02),80));
  const arms=by('arm'),right=arms.filter((_,i)=>ARMSIDE(i)>0),left=arms.filter((_,i)=>ARMSIDE(i)<0);
  for(const [l,d] of [[right,1],[left,-1]] as const)l.forEach((p,i)=>{const q=SIDE[l.length][i],z=q.z*H;put(p,d*(widthAt(o,z)-.17),z,q.a,l.length>2?.82:l.length>1?.9:1,20-i,d<0);});
  // Kuyruk, kolu az olan yandan çıkar.
  by('tail').forEach(p=>{const d=right.length>left.length?-1:1,z=.3;put(p,d*(widthAt(o,z)-.32),z,p.size==='short'?14:-4,1,5,d<0);});
  const L=LEGS[n('leg')];if(L){const w=widthAt(o,.12);by('leg').forEach((p,i)=>put(p,L.at[i]*w,.1,0,L.s,30+(i%2),L.at[i]<0));}
  return m.parts.map(p=>out.get(p)??{x:0,z:0,a:0,s:1,flip:false,layer:0});
}
const sizeOf=(m:Monster,k:Kind)=>m.parts.find(p=>p.kind===k)?.size;
export const eyeLine=(m:Monster,o:Outline)=>o.top*(sizeOf(m,'nose')==='big'?.78:sizeOf(m,'mouth')==='big'?.73:.69);
export const noseLine=(m:Monster,o:Outline)=>{const e=m.parts.filter(p=>p.kind==='eye').length;return eyeLine(m,o)-(sizeOf(m,'nose')==='big'?.4:.36)-(e===1?.12:e===5||e===3?.1:0);};
export const mouthLine=(m:Monster,o:Outline)=>{const nose=m.parts.some(p=>p.kind==='nose'),e=m.parts.filter(p=>p.kind==='eye').length;return Math.max(o.top*.2,(nose?noseLine(m,o)-(sizeOf(m,'nose')==='big'?.5:.4):eyeLine(m,o)-(e===1?.78:e===3||e===5?.68:.56))-(sizeOf(m,'mouth')==='big'?.04:0));};
export const mouthFit=(m:Monster,o:Outline,p?:Part)=>Math.min(MOUTHSIZE(p?.size)*(!p?.size&&sizeOf(m,'nose')==='big'?1.2:1)*(m.parts.some(x=>x.kind==='tooth')&&!p?.size?1.22:1),(widthAt(o,mouthLine(m,o))-.12)/.56);
export type {Shape};
/* ---- tepsiler ---- */
/** Tek başına çizilen parçanın yaklaşık genişliği ve yüksekliği (birim) */
export function boundsOf(p:Pick<Part,'kind'|'size'>):[number,number]{
  const k=p.kind,s=k==='eye'?EYESIZE(p.size):k==='ear'?EARSIZE(p.size):k==='horn'?HORNSIZE(p.size):k==='nose'?NOSESIZE(p.size):k==='mouth'?MOUTHSIZE(p.size):1;
  const b:Record<Kind,[number,number]>={eye:[.82,.82],arm:[2.1,1.1],leg:[.86,1.36],ear:[1,1.24],horn:[.66,1.5],tooth:[.56,.86],nose:[.78,.7],mouth:[1.16,.86],tail:p.size==='short'?[1.35,.8]:[2.75,1.6],hair:[2.25,1.5],body:[2.5,2.35]};
  return[b[k][0]*s,b[k][1]*s];
}
export interface Cell{x:number;y:number;w:number;h:number;/** Parçanın bir birimi kaç piksel */u:number}
/** Tepsilerin dizilişi: parçaların en rahat göründüğü sütun sayısı seçilir. Aynı türden parçalar aynı ölçekle durur ki büyük ile küçük seçilsin.
    most: bir birimin en çok kaç piksel olacağı (parça canavardakinden pek büyük durmaz) */
export function cellsOf(parts:readonly Pick<Part,'kind'|'size'>[],r:{x:number;y:number;w:number;h:number},gap:number,most:number):Cell[]{
  const n=parts.length;let best:Cell[]=[],top=-1;if(!n)return best;
  for(let c=1;c<=n;c++){
    const rows=Math.ceil(n/c);if(rows*c-n>1)continue;const w=(r.w-gap*(c-1))/c,h=Math.min((r.h-gap*(rows-1))/rows,w*1.6),W=Math.min(w,h*2.1),oy=(r.h-rows*h-gap*(rows-1))/2;
    const fit=parts.map(p=>{const[a,b]=boundsOf(p);return Math.min((W*.8)/a,(h*.76)/b,most);}),u=parts.map(p=>Math.min(...parts.map((q,i)=>q.kind===p.kind?fit[i]:Infinity)));
    const worth=Math.min(...u.map((k,i)=>{const[a,b]=boundsOf(parts[i]);return k*Math.sqrt(a*b);}))*1000+Math.min(...u)*200+W*h*.35;
    if(worth>top){top=worth;best=parts.map((_,i)=>{const row=Math.floor(i/c),last=row===rows-1?n-row*c:c,wide=last*W+gap*(last-1);return{x:r.x+(r.w-wide)/2+(i%c)*(W+gap),y:r.y+oy+row*(h+gap),w:W,h,u:u[i]};});}
  }
  return best;
}
/** Şenlikte herkesin yeri (oda resminin pikselinde), arkadan öne: basamaklar, sonra zemin. Mucidin yeri boş kalır. */
export interface Stand{x:number;y:number;k:number}
export function standsOf(n:number,portrait:boolean):{all:Stand[];host:Stand}{
  const many=n>8,rows:[number,number,number[]][]=portrait?many?[[519,.66,[90,230,370]],[577,.68,[160,300]],[660,.72,[90,230,370]],[750,.76,[222,370]]]:[[519,.74,[88,230,372]],[640,.8,[88,230,372]],[748,.86,[218,370]]]
    :many?[[436,.84,[130,340,560,770]],[560,.94,[262,462,668]],[655,1.02,[360,570,785]]]:[[436,.94,[190,450,710]],[560,1.04,[318,580,800]],[655,1.12,[452,705]]];
  const l=rows.flatMap(([y,k,xs])=>xs.map(x=>({x,y,k})));
  // Az canavar varsa önce orta sıra dolar.
  const keep=[...rows].map((_,i)=>i).sort((a,b)=>Math.abs(a-1)-Math.abs(b-1)).flatMap(i=>l.filter(q=>q.y===rows[i][0])).slice(0,n);
  return{all:l.filter(q=>keep.includes(q)),host:portrait?{x:66,y:752,k:many?.8:.92}:{x:128,y:640,k:1.2}};
}
