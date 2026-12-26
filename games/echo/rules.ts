/* Echo Cave kuralları: benzer sesli kelime çiftleri. Çizim ve ses yoktur (testi tests/echo.test.ts). */
/** İki kelimesinin de havuzda resmi olan, yalnız bir sesi farklı çiftler */
export const PAIRS:readonly (readonly [string,string])[]=[['ship','sheep'],['cat','cut'],['pen','pan'],['cap','cup'],['bear','pear'],['goat','coat'],['glass','grass'],['peach','beach'],['ball','bowl'],['bin','bean'],['three','tree'],['wing','ring'],['house','horse'],['duck','dog']];
export const WORDS=PAIRS.flat();
export type Side=0|1;
export interface Fork{pair:number;/** Sol ve sağ levhadaki kelime */signs:[string,string];/** Yarasanın söylediği */target:Side}
export interface Mark{pair:number;gold:boolean}
type Rnd=()=>number;
export const shuffle=<T>(l:readonly T[],r:Rnd=Math.random)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
/** Bir uçuş: çiftler yinelenmez, doğru taraf üst üste en çok iki kez aynıdır. */
export function flight(count:number,r:Rnd=Math.random):Fork[]{
  const out:Fork[]=[];
  for(const pair of shuffle(PAIRS.map((_,i)=>i),r).slice(0,count)){
    const [a,b]=PAIRS[pair],n=out.length;let target:Side=r()<.5?0:1;if(n>1&&out[n-1].target===target&&out[n-2].target===target)target=target?0:1;
    out.push({pair,signs:r()<.5?[a,b]:[b,a],target});
  }
  return out;
}
/** Yanlıştan sonra yarasa iki kelimeden birini yeniden seçer; "öteki olmalı" diye bilinemez. */
export const again=(f:Fork,r:Rnd=Math.random):Fork=>({...f,target:r()<.5?0:1});
export const word=(f:Fork)=>f.signs[f.target];
/** Bitişte yeniden dinlenecek çiftler: ilk denemede bilinemeyenler */
export const practice=(m:readonly Mark[])=>m.filter(x=>!x.gold).map(x=>PAIRS[x.pair]);
