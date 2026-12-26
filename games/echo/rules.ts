/* Echo Cave kuralları: benzer sesli kelime çiftleri. Çizim ve ses yoktur (testi tests/echo.test.ts). */
export type Level=1|2|3;
type Pair=readonly [string,string];
const list=(s:string):Pair[]=>s.split(' ').map(p=>p.split('/') as [string,string]);
/** Yalnız bir sesi farklı çiftler. Kelimeler ve resimleri dünya havuzundandır; bir seviyede kelime yinelenmez. */
export const LEVELS:readonly {level:Level;name:string;note:string;pairs:readonly Pair[]}[]=[
  {level:1,name:'Easy',note:'hat, cat',pairs:list('hat/cat bear/pear goat/coat cake/lake ring/wing peach/beach box/fox key/tea ball/wall horn/corn head/bed mountain/fountain toast/ghost chair/hair')},
  {level:2,name:'Medium',note:'car, card',pairs:list('car/card cake/cave plate/plane pen/pet shell/shelf bed/bread tea/tree coat/coast bat/bag tent/ten glass/grass bean/beach rice/ice fork/four')},
  {level:3,name:'Hard',note:'ship, sheep',pairs:list('ship/sheep cat/cut pen/pan cap/cup ball/bowl bin/bean three/tree house/horse soup/soap bird/beard cheek/chick bag/back wolf/wool vet/pet')}];
/** Resim sayfasındaki sıra (scripts/art/echo/pack.py bu dosyayı okur) */
export const WORDS=[...new Set(LEVELS.flatMap(l=>l.pairs.flat()))];
export type Side=0|1;
export interface Fork{pair:Pair;/** Sol ve sağ levhadaki kelime */signs:[string,string];/** Yarasanın söylediği */target:Side}
export interface Mark{pair:Pair;gold:boolean;/** Puanı alan takım; -1: iki takım da bilemedi */team:0|1|-1}
type Rnd=()=>number;
export const shuffle=<T>(l:readonly T[],r:Rnd=Math.random)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export const flightLength=(teams:boolean)=>teams?10:8;
/** Öğretmenin havuzda gizlediği kelimeler oyundan da düşer. */
export const pairsOf=(level:Level,hidden:(w:string)=>boolean=()=>false)=>LEVELS[level-1].pairs.filter(p=>!p.some(hidden));
/** Bir uçuş: çiftler yinelenmez, doğru taraf üst üste en çok iki kez aynıdır. */
export function flight(pairs:readonly Pair[],count:number,r:Rnd=Math.random):Fork[]{
  const out:Fork[]=[];
  for(const pair of shuffle(pairs,r).slice(0,count)){
    const [a,b]=pair,n=out.length;let target:Side=r()<.5?0:1;if(n>1&&out[n-1].target===target&&out[n-2].target===target)target=target?0:1;
    out.push({pair,signs:r()<.5?[a,b]:[b,a],target});
  }
  return out;
}
/** Yanlıştan sonra yarasa iki kelimeden birini yeniden seçer; "öteki olmalı" diye bilinemez. */
export const again=(f:Fork,r:Rnd=Math.random):Fork=>({...f,target:r()<.5?0:1});
export const word=(f:Fork)=>f.signs[f.target];
/** Altın 2, gümüş 1 puan */
export const points=(m:readonly Mark[],team:number)=>m.reduce((n,x)=>n+(x.team===team?x.gold?2:1:0),0);
/** Bitişte yeniden dinlenecek çiftler: ilk denemede bilinemeyenler */
export const practice=(m:readonly Mark[])=>m.filter(x=>!x.gold).map(x=>x.pair);
