/* Durağın düzeni: tren sıraları, yan hatlar ve lokomotifin yeri. Birimler dünya birimidir (stage.ts). Çizim yok; tests/train.test.ts dener. */
export const CAR={/** Yazı boyu */font:.80,/** Tekerleğin uçtan uzaklığı */wheel:.50};
/** Vagonlar arası, lokomotifin ortasından ilk vagona, burnuna; bekçi vagonunun boyu; tren sıraları arası */
export const GAP=.30,HEAD=2.32,REAR=2.62,VAN=3.0,ROW=2.62,PASS=2.22;
const SIDE0=2.72,SIDE=2.48,EDGE=.42,FOOT=.62;
export interface Yard{unit:number;font:number;/** Rayın ekrandaki yeri (piksel) */by:number;/** Ekranın ortası, sol ve sağ kenar (dünya x) */mid:number;left:number;right:number;engine:number;rows:number;sidings:{y:number;a:number;b:number}[];homes:{x:number;y:number}[];
  /** Verilen boylardaki vagonların ve bekçi vagonunun yerleri */place(ws:readonly number[]):{cars:{x:number;y:number}[];van:{x:number;y:number}};/** Sürüklenen vagonun gireceği sıra */index(ws:readonly number[],w:number,x:number,y:number):number;/** Go düğmesinin ortası */goAt:{x:number;y:number}}
export const wagonWidth=(em:number)=>Math.max(1.72,em*CAR.font+.64);
/** Sıralara bölme: ilk sıranın yeri daha dardır (lokomotif). Dönen: her vagonun sırası ve sıradaki x uzaklığı. */
function wrap(ws:readonly number[],first:number,rest:number){let row=0,x=0;const at=ws.map(w=>{const cap=row?rest:first;if((x>0||!row&&rest>first)&&x+w>cap+.001){row++;x=0;}const p={row,x};x+=w+GAP;return p;});return{at,rows:row+1};}
/** Çocuk vagonları hangi sırayla dizerse dizsin en çok kaç sıra gerekir? Birkaç karışık diziliş (hızlı) ya da bütün dizilişler (kesin, alt kümeler üzerinden). */
function rowsFor(ws:readonly number[],first:number,rest:number,exact:boolean){
  if(!exact||ws.length>13){let most=wrap([...ws,VAN],first,rest).rows,n=7;for(let k=0;k<14;k++){const a=[...ws];for(let i=a.length-1;i>0;i--){n=(n*75+74)%65537;const j=n%(i+1);[a[i],a[j]]=[a[j],a[i]];}most=Math.max(most,wrap([...a,VAN],first,rest).rows);}return most;}
  // f[S]: S'deki vagonlar en kötü sırayla dizilince gelinen yer (sıra*1000+x); büyük yer her zaman daha kötüdür.
  const n=ws.length,f=new Float64Array(1<<n),step=(p:number,w:number)=>{const r=Math.floor(p/1000),x=p-r*1000;return (x>0||!r)&&x+w>(r?rest:first)+.001?(r+1)*1000+w+GAP:p+w+GAP;};
  for(let s=0;s<f.length;s++)for(let i=0;i<n;i++)if(!(s>>i&1)){const q=step(f[s],ws[i]),t=s|1<<i;if(q>f[t])f[t]=q;}
  return Math.floor(step(f[f.length-1],VAN)/1000)+1;
}
const need=(train:number,side:number)=>(train-1)*ROW+SIDE0+(side-1)*SIDE+FOOT;
/** En büyük yazı: tren ve yan hatlar kartın altında, ekranın içinde kalır. Tek sıra tren yeğlenir. */
export function best(all:readonly number[],_:readonly number[],W:number,H:number,top:number,exact=false){
  const tall=W/H<1.02,cap=tall?Math.min(W*.098,H*.062):H*.084,air=tall?4.15:3.8;let got={unit:0,rows:1,side:1,font:0},score=-1;
  for(let u=cap;u>=9;u-=Math.max(.4,cap*.012)){
    const cols=W/u-2*EDGE,first=cols-REAR-HEAD,wide=Math.max(...all,VAN);if(first<Math.max(VAN,1.8)||wide>cols-1)continue;const rows=rowsFor(all,first,cols,exact),side=wrap(all,cols-1.7,cols-1.7).rows;
    if((need(rows,side)+air)*u>H-top)continue;const s=u*(rows===1?1.24:rows===2?1:.94);if(s>score){score=s;got={unit:u,rows,side,font:u*CAR.font};}if(rows===1)break;
  }
  if(!got.unit)got={unit:9,rows:rowsFor(all,W/9-6,W/9-1,exact),side:wrap(all,W/9-3,W/9-3).rows,font:9*CAR.font};return got;
}
/** order: cümlenin vagonları (sırayla), all: yan hattaki bütün vagonlar (karışık); mid: durağın ortası. */
export function arrange(order:readonly number[],all:readonly number[],W:number,H:number,top:number,mid:number):Yard{
  const {unit,rows,side,font}=best(all,order,W,H,top,true),half=W/unit/2,left=mid-half,right=mid+half,cols=2*half-2*EDGE,first=cols-REAR-HEAD;
  const long=REAR+HEAD+all.reduce((n,w)=>n+w+GAP,0)+VAN,engine=(rows===1?Math.max(left+EDGE,mid-long/2):left+EDGE)+REAR,by=H-need(rows,side)*unit;
  const place=(ws:readonly number[])=>{const w=wrap([...ws,VAN],first,cols),p=w.at.map(q=>{const r=Math.min(q.row,rows-1);return{x:r?left+EDGE+q.x:engine+HEAD+q.x,y:r?-r*ROW:0};}),van=p.pop()!;return{cars:p,van};};
  const s=wrap(all,cols-1.7,cols-1.7),homes:{x:number;y:number}[]=[],sidings:Yard['sidings']=[];
  for(let r=0;r<s.rows;r++){const y=-((rows-1)*ROW+SIDE0+r*SIDE),own=all.map((w,i)=>({w,i,...s.at[i]})).filter(o=>o.row===r),end=own[own.length-1],len=end.x+end.w,x0=mid-len/2-.2;for(const o of own)homes[o.i]={x:x0+o.x,y};sidings.push({y,a:x0-.55,b:x0+len+1.0});}
  const index=(ws:readonly number[],w:number,x:number,y:number)=>{const p=place(ws).cars,r=Math.max(0,Math.min(rows-1,Math.round(-y/ROW))),inRow=p.map((q,i)=>({...q,i})).filter(q=>Math.abs(q.y+r*ROW)<.1);if(!inRow.length)return r?ws.length:0;return inRow[0].i+inRow.filter(q=>q.x+ws[q.i]/2<x+w/2).length;};
  return{unit,font,by,mid,left,right,engine,rows,sidings,homes,place,index,goAt:{x:mid,y:sidings[0].y+.75}};
}
