/* Oyunun kuralları: siparişin anlamı, tezgâhtaki yemeğin denetimi, günün müşterileri, puan. Çizim ve ses yok; tests/food-truck.test.ts dener. */
export type Level=1|2|3;
export type Base='hamburger'|'sandwich'|'pancake';
export const BASES:readonly Base[]=['hamburger','sandwich','pancake'];
export const SAVOURY=['tomato','cheese','lettuce','onion','egg','cucumber','mushroom'] as const;
export const SWEET=['strawberry','banana','cherry','honey','chocolate'] as const;
export const DRINKS=['lemonade','milk','water','fruit-juice','tea','milkshake'] as const;
export type Topping=typeof SAVOURY[number]|typeof SWEET[number];
export type Drink=typeof DRINKS[number];
export const toppingsOf=(b:Base):readonly Topping[]=>b==='pancake'?SWEET:SAVOURY;
/** Havuzdan gelen bir cümle (engine/world-bank.ts PoolLine'ın kullanılan kısmı) */
export interface Line{id:string;en:string;pattern?:string;pack?:string;fill:readonly string[]}
export interface Need{item:Topping;/** Yoksa "with tomatoes": birden çok olabilir */count?:number}
export interface Order{id:string;text:string;pattern:string;base:Base;need:Need[];/** "but no onions" */no?:Topping}
export interface DrinkOrder{id:string;text:string;drink:Drink}
export interface Food{base?:Base;items:Topping[]}
export interface Mark{/** 0 kırmızı ya da tek kişi, 1 mavi */team:number;gold:boolean;/** İçecek ilk denemede doğru: fazladan 1 puan */tip?:boolean}
/** Bir yemeğin üstüne en çok bu kadar malzeme konur; en uzun sipariş 6'dır. */
export const FULL=9;
export const PATTERNS:Record<Level,readonly string[]>={1:['p-truck-one'],2:['p-truck-count','p-truck-and'],3:['p-truck-two','p-truck-no']};
export const DRINK_PATTERN='p-truck-drink';
export const LEVELS:readonly {level:Level;name:string;note:string}[]=[{level:1,name:'Level 1',note:'with cheese'},{level:2,name:'Level 2',note:'two tomatoes, and'},{level:3,name:'Level 3',note:'but no onions'}];
const NUMBER:Record<string,number>={one:1,two:2,three:3};
const isBase=(s:string):s is Base=>(BASES as readonly string[]).includes(s);
/** Cümleyi boşluklarına giren kelimelerden okur; oyunda karşılığı olmayan cümle undefined. */
export function orderOf(l:Line):Order|undefined{
  const [base,...r]=l.fill;if(!isBase(base))return;const can=toppingsOf(base) as readonly string[],need:Need[]=[];let no:Topping|undefined;
  if(l.pattern==='p-truck-one'||l.pattern==='p-truck-and')need.push(...r.map(i=>({item:i as Topping})));
  else if(l.pattern==='p-truck-count'||l.pattern==='p-truck-two')for(let i=0;i<r.length;i+=2)need.push({item:r[i+1] as Topping,count:NUMBER[r[i]]});
  else if(l.pattern==='p-truck-no'){need.push(...r.slice(0,2).map(i=>({item:i as Topping})));no=r[2] as Topping;}
  else return;
  const all=[...need.map(n=>n.item),...no?[no]:[]];
  if(!need.length||all.some(i=>!can.includes(i))||new Set(all).size!==all.length||need.some(n=>'count' in n&&!n.count))return;
  return {id:l.id,text:l.en,pattern:l.pattern,base,need,...no?{no}:{}};
}
export const drinkOf=(l:Line):DrinkOrder|undefined=>l.pattern===DRINK_PATTERN&&(DRINKS as readonly string[]).includes(l.fill[0])?{id:l.id,text:l.en,drink:l.fill[0] as Drink}:undefined;
export interface Check{ok:boolean;/** Ekmek ya da pankek doğru mu */base:boolean;/** Fazla ya da istenmeyen malzemelerin yığındaki sırası */extra:number[];/** Eksikler; count: kaç tane daha */missing:{item:Topping;count:number}[]}
/** Söylenmeyen her şey yanlıştır; sayı söylenmediyse birden çoğu olur, söylendiyse tam o kadar olmalıdır. */
export function check(o:Order,f:Food):Check{
  const extra:number[]=[],seen=new Map<Topping,number>(),missing:Check['missing']=[];
  f.items.forEach((it,i)=>{const n=o.need.find(x=>x.item===it),k=(seen.get(it)??0)+1;seen.set(it,k);if(!n||(n.count!==undefined&&k>n.count))extra.push(i);});
  for(const n of o.need){const k=(n.count??1)-(seen.get(n.item)??0);if(k>0)missing.push({item:n.item,count:k});}
  const base=f.base===o.base;return {ok:base&&!extra.length&&!missing.length,base,extra,missing};
}
/** Siparişe tam uyan yemek (ipucu ve denemeler için). */
export const answer=(o:Order):Food=>({base:o.base,items:o.need.flatMap(n=>Array<Topping>(n.count??1).fill(n.item))});
/**
 * Tezgâha gelen yemek. "but no onions" siparişinde yemek dolu gelir: istenmeyen malzeme hep üstündedir ve en üstte değildir;
 * istenenlerden biri bazen eksiktir, böylece cümlenin iki yarısını da dinlemek gerekir.
 */
export function startOf(o:Order,random:()=>number=Math.random):Food{
  if(!o.no)return {items:[]};const [a,b]=random()<.5?o.need:[o.need[1],o.need[0]],k=random();
  return {base:o.base,items:k<.5?[a.item,o.no]:k<.8?[o.no,a.item,b.item]:[a.item,o.no,b.item]};
}
export interface Course{orders:Record<Level,Order[]>;drinks:DrinkOrder[]}
export function courseOf(lines:readonly Line[]):Course{
  const c:Course={orders:{1:[],2:[],3:[]},drinks:[]};
  for(const l of lines){const d=drinkOf(l);if(d){c.drinks.push(d);continue;}const o=orderOf(l),v=o&&([1,2,3] as const).find(x=>PATTERNS[x].includes(o.pattern));if(o&&v)c.orders[v].push(o);}
  return c;
}
/** Bir seviyede en az bu kadar cümle yoksa (panelden gizlenmiş olabilir) oyun açılmaz. */
export const playable=(c:Course)=>([1,2,3] as const).every(l=>c.orders[l].length>=4);
/** Bir günün müşteri sayısı: tek kişi 8, takımlar 10 (eşit sıra). */
export const dayLength=(teams:boolean)=>teams?10:8;
/** İçecek de isteyen müşterilerin sırası. Takımlarda çift gelir: ikisine de eşit düşer. */
export const thirsty=(level:Level,teams:boolean):readonly number[]=>teams?[2,3,6,7]:level===1?[1,3,6]:[2,5];
export interface Customer{order:Order;drink?:DrinkOrder}
/** Sıradaki müşteri: az gelen yemek, kalıp ve malzeme öne alınır; aynı cümle ancak bütün cümleler bitince yinelenir. */
export function nextCustomer(c:Course,level:Level,teams:boolean,done:readonly Customer[],random:()=>number=Math.random):Customer{
  const all=c.orders[level],fresh=all.filter(o=>!done.some(d=>d.order.id===o.id)),pool=fresh.length?fresh:all,last=done[done.length-1]?.order,kinds=PATTERNS[level].filter(p=>pool.some(o=>o.pattern===p));
  const count=(f:(o:Order)=>boolean)=>done.filter(d=>f(d.order)).length,has=(o:Order,i:Topping)=>o.no===i||o.need.some(n=>n.item===i);
  const cost=(o:Order)=>count(d=>d.pattern===o.pattern)*(kinds.length>1?2.5:0)+count(d=>d.base===o.base)*1.6+(last?.base===o.base?2.5:0)+o.need.reduce((s,n)=>s+count(d=>has(d,n.item))*1.1+(last&&has(last,n.item)?1.2:0),0)+(o.no?count(d=>d.no===o.no)*.8:0)+random()*2;
  const order=pool.map(o=>({o,k:cost(o)})).sort((a,b)=>a.k-b.k)[0].o,at=done.length;
  if(!thirsty(level,teams).includes(at)||!c.drinks.length)return {order};
  const had=done.map(d=>d.drink?.id),d=c.drinks.filter(x=>!had.includes(x.id)),from=d.length?d:c.drinks;return {order,drink:from[Math.floor(random()*from.length)]};
}
export const points=(score:readonly Mark[],team:number)=>score.reduce((n,m)=>n+(m.team===team?(m.gold?2:1)+(m.tip?1:0):0),0);
export const nameOf=(id:string)=>id.replaceAll('-',' ');
