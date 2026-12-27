/* Zoo Olympics kuralları: hangi hayvanlar, hangi soru. Çizim ve ses yoktur (testi tests/zoo.test.ts). */
import data from './contests.json';
export const WHO=['elephant','giraffe','lion','kangaroo','rabbit','penguin','turtle','frog'] as const;
export type Who=typeof WHO[number];export type Dim='fast'|'heavy'|'tall'|'strong';
interface DimData{more:string;less?:string;most?:string;least?:string;unit?:string;pairs:[Who,Who][];trios?:[Who,Who,Who][]}
export const DIMS=data.dims as unknown as Record<Dim,DimData>,FACTS=data.facts as unknown as Record<Who,Partial<Record<Dim,number>>>;
export interface Round{dim:Dim;/** Birinciden sonuncuya */rank:Who[];/** Ekrandaki sıra */order:Who[];/** Soru küçüğü mü soruyor: slower, lighter, shortest */less:boolean;answer:Who}
type Rnd=()=>number;
export const shuffle=<T>(l:readonly T[],r:Rnd=Math.random)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export const word=(r:Round)=>{const d=DIMS[r.dim];return r.rank.length>2?(r.less?d.least:d.most)!:(r.less?d.less:d.more)!;};
/** Sorudaki sıra kayıtla aynıdır: çiftin sırası çift numarasına göre değişir, cevap hep başta ya da sonda olmaz. */
export function asked(dim:Dim,pair:readonly Who[],less:boolean):[Who,Who]{const i=DIMS[dim].pairs.findIndex(p=>p[0]===pair[0]&&p[1]===pair[1]);return i%2===(less?1:0)?[pair[0],pair[1]]:[pair[1],pair[0]];}
export const question=(r:Round)=>{if(r.rank.length>2)return `Who is the ${word(r)}?`;const [a,b]=asked(r.dim,r.rank,r.less);return `Who is ${word(r)}, the ${a} or the ${b}?`;};
export const answer=(r:Round)=>r.rank.length>2?`The ${r.answer} is the ${word(r)}.`:`The ${r.answer} is ${word(r)} than the ${r.rank[r.less?0:1]}.`;
export const qKey=(r:Round)=>r.rank.length>2?`q-${word(r)}`:`q-${word(r)}-${r.rank.join('-')}`;
export const aKey=(r:Round)=>r.rank.length>2?`a-${word(r)}-${r.answer}`:`a-${word(r)}-${r.rank.join('-')}`;
const make=(dim:Dim,rank:Who[],less:boolean,r:Rnd):Round=>({dim,rank,order:shuffle(rank,r),less,answer:less?rank[rank.length-1]:rank[0]});
/** Bütün olası sorular; kayıt listesi ve test bunu kullanır. */
export const everyRound=()=>(Object.keys(DIMS) as Dim[]).flatMap(d=>[...DIMS[d].pairs,...(DIMS[d].trios??[])].flatMap(p=>(DIMS[d].less?[false,true]:[false]).map(l=>make(d,[...p],l,()=>.5))));
/** Önce ikili sorular (her yarışma en az bir kez), sonra üçlüler: fastest, tallest. */
export function program(count=8,r:Rnd=Math.random):Round[]{
  const three=Math.min(3,Math.round(count*.375)),two=count-three,out:Round[]=[],seen=new Set<string>(),all=Object.keys(DIMS) as Dim[];
  const add=(d:Dim,l:readonly Who[][])=>{const p=shuffle(l.filter(p=>!seen.has(d+p.join())),r)[0];seen.add(d+p.join());out.push(make(d,[...p],!!DIMS[d].less&&r()<.45,r));};
  let bag:Dim[]=[];while(out.length<two){if(!bag.length)bag=shuffle(all,r);const i=Math.max(0,bag.findIndex(d=>d!==out[out.length-1]?.dim)),d=bag.splice(i,1)[0];add(d,DIMS[d].pairs);}
  const t=shuffle(['fast','tall'] as Dim[],r);for(let i=0;i<three;i++)add(t[i%2],DIMS[t[i%2]].trios!);
  return out;
}
