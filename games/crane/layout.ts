/** Kamera hesabı ve yerleşim: çizim yoktur, tests/crane.test.ts bütün ekranlarda dener. Koordinatlar Blender gibidir: x sağa, y uzağa, z yukarı. */
import S from './scene.json';
import type {Size,Thing,Toy} from './rules';
import {SIZE} from './rules';
export type Name='wide'|'tall';
export interface Layout{cam:number[];pitch:number;/** Levhanın yarı eni, altı, üstü */tan:number[];px:number[];toy:number;yard:number[][];five:number[][];bay:number[];crane:number[];height:number;reach:number;car:number;man?:number[]}
export const LAYOUTS=S as unknown as Record<Name,Layout>;
export interface Win{u0:number;u1:number;v0:number;v1:number}
const rad=Math.PI/180,clamp=(x:number,a:number,b:number)=>Math.max(a,Math.min(b,x));
export const layoutFor=(W:number,H:number):Name=>W/H<1.12?'tall':'wide';
/** Ekrana göre levhanın görünen penceresi. Oyunda saha altta, girişte ve sonda gök görünür. */
export function windowOf(name:Name,W:number,H:number,screen:'title'|'play'|'end'):Win{
  const L=LAYOUTS[name],a=W/H,[side,low,high]=L.tan;let u=name==='wide'?clamp(.35*a,.6,.76):clamp(.405*a,.213,side);u=Math.min(u,side,(high-low)*a/2);const h=2*u/a;
  let v0=name==='wide'?-.405:-.36-(h-.69)*.42;if(screen==='title')v0=name==='wide'?.60-h:.93-h;if(screen==='end')v0=name==='wide'?Math.max(-.405,.47-h):.62-h;
  v0=clamp(v0,low,high-h);return{u0:-u,u1:u,v0,v1:v0+h};
}
/** Kamera tanjantı (u,v) ve derinlik */
export function project(L:Layout,x:number,y:number,z:number){const p=L.pitch*rad,Y=y-L.cam[1],Z=z-L.cam[2],d=Y*Math.cos(p)-Z*Math.sin(p);return{u:(x-L.cam[0])/d,v:(Y*Math.sin(p)+Z*Math.cos(p))/d,d};}
/** Bir birimlik oyuncağın eni, derinliği, yüksekliği */
export const BODY:Record<Thing,[number,number,number]>={ball:[1,1,1],box:[.98,.98,.96],car:[1.26,.74,.8],truck:[1.24,.74,.84],robot:[1.12,.44,1.22],star:[1.1,.44,1.06]};
/** Yerdeki eşyanın ekrandaki kutusu (tanjant) */
export function boxOf(L:Layout,t:{thing:Thing;size:Size},x:number,y:number){
  const k=SIZE[t.size]*L.toy,[w,d,h]=BODY[t.thing].map(v=>v*k),r=t.thing==='ball';let u0=9,u1=-9,v0=9,v1=-9;
  for(const a of [-1,1])for(const b of [-1,1])for(const c of [0,1]){const q=r?project(L,x+a*w*.5,y,h*(c?.93:.07)):project(L,x+a*w/2,y+b*d/2,c*h);u0=Math.min(u0,q.u);u1=Math.max(u1,q.u);v0=Math.min(v0,q.v);v1=Math.max(v1,q.v);}
  return{u0,u1,v0,v1};
}
type Box=ReturnType<typeof boxOf>;
/** İki kutunun, küçüğüne göre örtüşme payı */
export const cover=(a:Box,b:Box)=>{const w=Math.min(a.u1,b.u1)-Math.max(a.u0,b.u0),h=Math.min(a.v1,b.v1)-Math.max(a.v0,b.v0);return w<=0||h<=0?0:w*h/Math.min((a.u1-a.u0)*(a.v1-a.v0),(b.u1-b.u0)*(b.v1-b.v0));};
export const spots=(L:Layout,n:number)=>n===5?L.five:L.yard;
/** Eşyaları yerlere dağıtır: hiçbiri ötekini örtmez (küçükler büyüklerin arkasında kalmaz). */
export function arrange(L:Layout,toys:readonly Toy[],random:()=>number=Math.random):number[][]{
  const at=spots(L,toys.length),order=at.map((_,i)=>i);let best=order.slice(),worst=9;
  for(let k=0;k<200&&worst>.001;k++){
    const o=order.slice();for(let i=o.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[o[i],o[j]]=[o[j],o[i]];}
    const b=toys.map((t,i)=>boxOf(L,t,at[o[i]][0],at[o[i]][1]));let m=0;for(let i=0;i<b.length;i++)for(let j=0;j<i;j++)m=Math.max(m,cover(b[i],b[j]));if(m<worst){worst=m;best=o;}
  }
  return best.map(i=>at[i]);
}
/** Yüklü eşyanın araçtaki yeri (aracın kendi ölçüsünde) ve boyu */
export const LOAD:Record<Size,number>={big:1.2,mid:1.02,small:.68};
export const SLOTS={truck:[[-.04,0,.87],[1.5,0,.87]],train:[[.53,0,.87],[1.96,0,.87]],ship:[[-1.1,0,1.62],[.35,0,1.62],[1.78,0,1.62],[3.02,0,1.66]]} as const;
