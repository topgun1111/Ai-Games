import sums from './sums.json';
import {shuffled} from '../../engine/bank';

/** Kovboy oyununun bütün kuralları: sorular, yanlış şıklar, puan. Ekran ve ses bilmez; testi tests/cowboy.test.ts. */

export type Level=1|2|3;
export type Kind='hear'|'read'|'write'|'after'|'before'|'between'|'plus'|'minus'|'big'|'small'|'count'|'missing'|'even'|'odd';
export type Rng=()=>number;
export const LEVELS:Record<Level,{from:number;to:number;name:string}>={1:{from:1,to:20,name:'1–20'},2:{from:1,to:50,name:'1–50'},3:{from:1,to:100,name:'1–100'}};
export const TARGETS=3;
/** Duraklar: her durak ayrı bir mekândır. */
export const STOPS=['town','canyon','ranch'] as const;
export type Stop=typeof STOPS[number];
export const perStop=(teams:boolean)=>teams?4:5;

const ONES='zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS='  twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
/** 0-100 arası sayının yazılışı. */
export const word=(n:number):string=>n===100?'one hundred':n<20?ONES[n]:TENS[Math.floor(n/10)]+(n%10?'-'+ONES[n%10]:'');

/** "Kaç tane var?" sorularında sayılan şeyler: dünya havuzundaki resmin adı ve çoğulu (scripts/voices/cowboy.py ile aynı liste). */
export const THINGS:readonly {pic:string;many:string}[]=[
  {pic:'horseshoe',many:'horseshoes'},{pic:'cowboy-hat',many:'cowboy hats'},{pic:'barrel',many:'barrels'},{pic:'cactus',many:'cactuses'},{pic:'sheriff-badge',many:'sheriff badges'},{pic:'lantern',many:'lanterns'},
  {pic:'gold-coin',many:'gold coins'},{pic:'guitar',many:'guitars'},{pic:'cowboy-boots',many:'cowboy boots'},{pic:'wagon-wheel',many:'wagon wheels'},{pic:'bandana',many:'bandanas'},{pic:'hay-bale',many:'hay bales'}];

export interface Ask {
  kind:Kind;
  /** Tabeladaki soru */ text:string;
  /** Tabelada büyük yazılan şey: sayı, yazılışı ya da işlem */ big?:string;
  /** Eksik sayılı dizi; null: soru işareti */ row?:(number|null)[];
  /** Sayılacak resim */ count?:{pic:string;n:number};
  /** Okunan cümle */ say:string;
  /** Hedeflerin sayıları ve üstlerindeki yazı */ values:number[];labels:string[];words:boolean;
  answer:number;
  /** Doğru vurulunca tabelada çıkan cevap: "19 → 20" gibi */ done:string;
}
const int=(r:Rng,a:number,b:number)=>a+Math.floor(r()*(b-a+1));
const pick=<T>(r:Rng,l:readonly T[])=>l[Math.floor(r()*l.length)];

/** Kulağa ya da göze benzeyen yanlışlar: 13/30, 42/24, bir eksik, bir fazla, on eksik, on fazla. */
export function lookalikes(n:number,lo:number,hi:number):number[]{
  const out:number[]=[];
  if(n>=13&&n<=19)out.push((n-10)*10);
  if(n>=30&&n<=90&&n%10===0)out.push(n/10+10);
  if(n>=12&&n<100&&n%10!==Math.floor(n/10)&&n%10)out.push(n%10*10+Math.floor(n/10));
  out.push(n+1,n-1,n+10,n-10,n+2,n-2,n+5,n-5);
  return [...new Set(out)].filter(x=>x!==n&&x>=lo&&x<=hi);
}
function options(n:number,first:readonly number[],lo:number,hi:number,r:Rng,ban:readonly number[]=[]):number[]{
  const near=lookalikes(n,lo,hi),strong=near.slice(0,4),rest=near.slice(4),out:number[]=[];
  for(const x of [...first,...shuffled(strong,r),...shuffled(rest,r)])if(out.length<TARGETS-1&&x!==n&&x>=lo&&x<=hi&&!out.includes(x)&&!ban.includes(x))out.push(x);
  for(let k=1;out.length<TARGETS-1;k++)for(const x of [n+k,n-k])if(out.length<TARGETS-1&&x>=0&&x<=100&&x!==n&&!out.includes(x)&&!ban.includes(x))out.push(x);
  return out;
}
/** Seviyenin sayılarından biri. Üst seviyelerde çoğu soru yeni öğrenilen sayılardan gelir. */
function some(level:Level,r:Rng,lo=1,hi=LEVELS[level].to){const from=level===1?lo:r()<.75?Math.max(lo,[0,0,13,30][level]):lo;return int(r,Math.min(from,hi),hi);}

export function ask(kind:Kind,level:Level,r:Rng=Math.random):Ask{
  const max=LEVELS[level].to,text=(k:string)=>k;
  let n=0,wrong:number[]=[],words=r()<.4,q:Pick<Ask,'text'|'say'|'done'>&Partial<Ask>;
  switch(kind){
    case 'hear':n=some(level,r);words=r()<.25;q={text:'Listen and hit the number!',say:`Hit ${word(n)}!`,done:`${n} = ${word(n)}`};break;
    case 'read':n=some(level,r,level===1?3:1);words=false;q={text:'Read the number.',big:word(n),say:'Read the number.',done:`${word(n)} = ${n}`};break;
    case 'write':n=some(level,r,level===1?3:1);words=true;q={text:'What number is this?',big:String(n),say:'What number is this?',done:`${n} = ${word(n)}`};break;
    case 'after':{const a=Math.min(max-1,some(level,r,1,max-1));n=a+1;wrong=[a-1,a+2];q={text:`What comes after ${words?a:word(a)}?`,say:`What comes after ${word(a)}?`,done:`${a}, ${n}`};break;}
    case 'before':{const a=Math.max(2,some(level,r,2));n=a-1;wrong=[a+1,a-2];q={text:`What comes before ${words?a:word(a)}?`,say:`What comes before ${word(a)}?`,done:`${n}, ${a}`};break;}
    case 'between':{n=Math.min(max-1,some(level,r,2,max-1));wrong=[n+2,n-2];q={text:'What comes between…?',big:`${n-1}   ?   ${n+1}`,say:`What comes between ${word(n-1)} and ${word(n+1)}?`,done:`${n-1}, ${n}, ${n+1}`};break;}
    case 'plus':case 'minus':{
      const [a,b]=pick(r,(sums as unknown as Record<string,Record<string,[number,number][]>>)[kind][level]),s=kind==='plus'?'+':'−';n=kind==='plus'?a+b:a-b;wrong=[n+1,n-1,n+10,n-10].filter(x=>x>0);wrong=shuffled(wrong,r);
      q={text:'What is the answer?',big:`${a} ${s} ${b}`,say:`What is ${word(a)} ${kind} ${word(b)}?`,done:`${a} ${s} ${b} = ${n}`};break;}
    case 'big':case 'small':{
      const set=new Set<number>();n=some(level,r,level===1?4:8);set.add(n);for(const x of shuffled(lookalikes(n,1,max),r)){if(set.size<TARGETS)set.add(x);}
      const l=[...set].sort((a,b)=>a-b);n=kind==='big'?l[l.length-1]:l[0];wrong=l.filter(x=>x!==n);words=level>1&&r()<.5;
      q={text:`Which number is the ${kind==='big'?'biggest':'smallest'}?`,say:`Which number is the ${kind==='big'?'biggest':'smallest'}?`,done:(kind==='big'?[...l].reverse():l).join(kind==='big'?' > ':' < ')};break;}
    case 'count':{const t=pick(r,THINGS);n=level===1?int(r,3,10):level===2?int(r,8,20):int(r,14,30);wrong=shuffled([n+1,n-1,n+2,n-2],r);q={text:`How many ${t.many} can you see?`,say:`How many ${t.many} can you see?`,count:{pic:t.pic,n},done:`${n} ${t.many}`};break;}
    case 'missing':{
      const step=pick(r,level===1?[1,2]:level===2?[2,5,10]:[3,5,10]),from=step>=5?step*int(r,0,Math.max(0,Math.floor((max-3*step)/step))):int(r,1,max-3*step),l=[0,1,2,3].map(i=>from+i*step),at=int(r,1,3);n=l[at];
      wrong=[n+1,n-1,n+step,n-step].filter(x=>!l.includes(x));q={text:'What number is missing?',row:l.map((x,i)=>i===at?null:x),say:'What number is missing?',done:l.join(', ')};break;}
    default:{
      const want=kind==='even'?0:1,all=Array.from({length:max-3},(_,i)=>i+3);n=pick(r,all.filter(x=>x%2===want));wrong=shuffled(all.filter(x=>x%2!==want&&Math.abs(x-n)<=12),r);
      q={text:`Which number is ${kind}?`,say:`Which number is ${kind}?`,done:kind==='even'?`${n} is even.`:`${n} is odd.`};}
  }
  const lo=kind==='count'||kind==='big'||kind==='small'?1:0,strict=kind==='big'||kind==='small'||kind==='even'||kind==='odd';
  const others=strict?wrong.slice(0,TARGETS-1):options(n,wrong.slice(0,kind==='plus'||kind==='minus'||kind==='count'?1:2),lo,kind==='count'?40:100,r,(q.row??[]).filter((x):x is number=>x!==null)),values=shuffled([n,...others],r);
  return {kind,values,words,labels:values.map(x=>words?word(x):String(x)),answer:values.indexOf(n),...q,text:text(q.text)};
}
const MIX:Record<Level,readonly Kind[]>={
  1:['hear','read','count','write','after','plus','before','big','missing','minus','between','small'],
  2:['hear','write','read','plus','after','count','before','big','between','minus','missing','small','even'],
  3:['hear','read','write','between','plus','missing','after','minus','before','big','small','count','odd','even']};
/** Bir oyunun soruları: ilk soru dinleme, sonra karışık; aynı tür arka arkaya gelmez, aynı sayı iki kez sorulmaz. */
export function round(level:Level,teams:boolean,r:Rng=Math.random):Ask[]{
  const total=STOPS.length*perStop(teams),kinds:Kind[]=['hear'];
  while(kinds.length<total){
    const next=shuffled(MIX[level],r);
    for(const k of next){if(kinds.length>=total)break;if(kinds[kinds.length-1]!==k&&!(kinds.length<3&&(k==='odd'||k==='even'||k==='missing')))kinds.push(k);}
  }
  const used=new Set<string>();
  return kinds.map(k=>{let a=ask(k,level,r);for(let i=0;i<30&&used.has(key(a));i++)a=ask(k,level,r);used.add(key(a));return a;});
}
const key=(a:Ask)=>String(a.values[a.answer]);

/** Kaçıncı atışta vurulduğuna göre yıldız: altın, gümüş, yok. */
export type Star='gold'|'silver'|'none';
export const QUICK=9;
export class Score {
  points=[0,0];streak=0;best=0;stars:Star[]=[];readonly missed:number[]=[];
  /** tries: bu soruda daha önce kaçırılan atış; seconds: hedefler çıktıktan sonra geçen süre. Kazanılan puanı döndürür. */
  hit(team:number,tries:number,seconds:number):number{
    const star:Star=tries===0?'gold':tries===1?'silver':'none';this.stars.push(star);
    if(tries)this.streak=0;else{this.streak++;this.best=Math.max(this.best,this.streak);}
    const p=star==='gold'?100+Math.round(Math.max(0,1-seconds/QUICK)*5)*10+Math.min(5,this.streak-1)*10:star==='silver'?50:10;
    this.points[team]+=p;return p;
  }
  miss(n:number){this.streak=0;if(!this.missed.includes(n))this.missed.push(n);}
  get gold(){return this.stars.filter(s=>s==='gold').length;}
  /** Rozet: 0 deputy, 1 sheriff, 2 sharpshooter */
  get rank():0|1|2{const g=this.gold/Math.max(1,this.stars.length);return g>=.8?2:g>=.5?1:0;}
}

/** Hedeflerin yeri: pop siperin arkasından çıkar, hang kirişe asılıdır. x metre. */
export interface Spot {how:'pop'|'hang';x:number}
const WIDE:readonly (readonly [string,number,number,number])[]=[['ppp',-3,0,3],['php',-2.9,0,2.9],['hph',-2.5,0,2.5],['hhh',-2.5,0,2.5],['pph',-3,-.4,2.3],['hpp',-2.3,.4,3]],TALL:readonly (readonly [string,number,number,number])[]=[['php',-1.36,0,1.36],['hph',-1.36,0,1.36]];
/** low: tabela büyükse (sayılacak resimler) geniş ekranda asılı hedef kullanılmaz, altında kalırdı. */
export function spots(tall:boolean,last:string,r:Rng=Math.random,low=false):{id:string;list:Spot[]}{
  const all=tall?TALL:low?WIDE.slice(0,1):WIDE,l=pick(r,all.length>1?all.filter(x=>x[0]!==last):all),[id,...x]=l;
  return {id,list:x.map((v,i)=>({how:id[i]==='p'?'pop':'hang',x:v}))};
}
