/* Animal Champions kuralları: hangi hayvanlar, hangi soru. Çizim ve ses yoktur (testi tests/champions.test.ts). */
import data from './contests.json';
export const WHO=['elephant','giraffe','lion','kangaroo','rabbit','penguin','turtle','frog'] as const;
export type Who=typeof WHO[number];export type Dim='fast'|'heavy'|'tall'|'strong';
interface DimData{more:string;less?:string;most?:string;least?:string;unit?:string;pairs:[Who,Who][];trios?:[Who,Who,Who][]}
export const DIMS=data.dims as unknown as Record<Dim,DimData>,FACTS=data.facts as unknown as Record<Who,Partial<Record<Dim,number>>>;
export type Level=1|2|3;
export const LEVELS=[{level:1,name:'Easy',note:'faster'},{level:2,name:'Medium',note:'the fastest'},{level:3,name:'Hard',note:'riddles'}] as const;
/** pair: iki hayvan, most: üçü arasında en, clue: ortancayı anlatan bilmece */
export type Kind='pair'|'most'|'clue';
export interface Round{kind:Kind;dim:Dim;/** Birinciden sonuncuya */rank:Who[];/** Ekrandaki sıra */order:Who[];/** Soru küçüğü mü soruyor: slower, lighter, shortest. Bilmecede ipucu birinciyle karşılaştırır: slower than the lion */less:boolean;answer:Who}
type Rnd=()=>number;
export const shuffle=<T>(l:readonly T[],r:Rnd=Math.random)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export const word=(r:Round)=>{const d=DIMS[r.dim];return r.kind==='most'?(r.less?d.least:d.most)!:(r.less?d.less:d.more)!;};
/** Sorudaki sıra kayıtla aynıdır: çiftin sırası çift numarasına göre değişir, cevap hep başta ya da sonda olmaz. */
export function asked(dim:Dim,pair:readonly Who[],less:boolean):[Who,Who]{const i=DIMS[dim].pairs.findIndex(p=>p[0]===pair[0]&&p[1]===pair[1]);return i%2===(less?1:0)?[pair[0],pair[1]]:[pair[1],pair[0]];}
const end=(r:Round)=>(r.less?DIMS[r.dim].least:DIMS[r.dim].most)!;
export const question=(r:Round)=>{
  if(r.kind==='most')return `Who is the ${word(r)}?`;
  // Bilmece yalnız bir hayvanın adını söyler; üçüncüsü "it isn't the fastest" ile elenir.
  if(r.kind==='clue')return `It's ${word(r)} than the ${r.rank[r.less?0:2]}, but it isn't the ${end(r)}. Who is it?`;
  const [a,b]=asked(r.dim,r.rank,r.less);return `Who is ${word(r)}, the ${a} or the ${b}?`;
};
export const answer=(r:Round)=>r.kind==='most'?`The ${r.answer} is the ${word(r)}.`:r.kind==='clue'?`The ${r.rank[1]} is ${DIMS[r.dim].more} than the ${r.rank[2]}, but ${DIMS[r.dim].less} than the ${r.rank[0]}.`:`The ${r.answer} is ${word(r)} than the ${r.rank[r.less?0:1]}.`;
export const qKey=(r:Round)=>r.kind==='most'?`q-${word(r)}`:r.kind==='clue'?`c-${word(r)}-${r.rank.join('-')}`:`q-${word(r)}-${r.rank.join('-')}`;
export const aKey=(r:Round)=>r.kind==='most'?`a-${word(r)}-${r.answer}`:r.kind==='clue'?`m-${r.dim}-${r.rank.join('-')}`:`a-${word(r)}-${r.rank.join('-')}`;
const make=(kind:Kind,dim:Dim,rank:Who[],less:boolean,r:Rnd):Round=>({kind,dim,rank,order:shuffle(rank,r),less,answer:kind==='clue'?rank[1]:less?rank[rank.length-1]:rank[0]});
/** Bütün olası sorular; kayıt listesi ve test bunu kullanır. */
export const everyRound=()=>(Object.keys(DIMS) as Dim[]).flatMap(d=>[...DIMS[d].pairs.map(p=>['pair',p] as const),...(DIMS[d].trios??[]).flatMap(p=>[['most',p],['clue',p]] as const)].flatMap(([k,p])=>(DIMS[d].less?[false,true]:[false]).map(l=>make(k,d,[...p],l,()=>.5))));
export const roundCount=(teams:boolean)=>teams?10:8;
/** Kolay: yalnız ikili ve "-er". Orta: önce ikililer, sonra üçlüler. Zor: üçlüler ve bilmeceler. Aynı hayvanlar aynı yarışmada yinelenmez. */
export function program(level:Level,count=8,r:Rnd=Math.random,hidden:(w:Who)=>boolean=()=>false):Round[]{
  const out:Round[]=[],seen=new Set<string>(),dims=(Object.keys(DIMS) as Dim[]),free=(d:Dim,k:Kind)=>((k==='pair'?DIMS[d].pairs:DIMS[d].trios??[]) as readonly Who[][]).filter(p=>!p.some(hidden)&&!seen.has(d+p.join()));
  const fill=(n:number,kind:(i:number)=>Kind,less:()=>boolean)=>{let bag:Dim[]=[];for(let i=0;i<n;i++){const k=kind(i),open=dims.filter(d=>free(d,k).length);if(!open.length)return;bag=bag.filter(d=>open.includes(d));if(!bag.length)bag=shuffle(open,r);const j=Math.max(0,bag.findIndex(d=>d!==out[out.length-1]?.dim)),d=bag.splice(j,1)[0],p=shuffle(free(d,k),r)[0];seen.add(d+p.join());out.push(make(k,d,[...p],!!DIMS[d].less&&less(),r));}};
  const three=Math.round(count*.375);
  if(level===1)fill(count,()=>'pair',()=>false);
  else if(level===2){fill(count-three,()=>'pair',()=>r()<.55);fill(three,()=>'most',()=>r()<.5);}
  else{const l=shuffle(Array.from({length:count},(_,i):Kind=>i<three?'most':'clue'),r);if(l[0]==='clue'){const i=l.indexOf('most');if(i>0)[l[0],l[i]]=[l[i],l[0]];}fill(count,i=>l[i],()=>r()<.5);}
  return out;
}
