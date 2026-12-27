/* Oyunun kuralları: cümleden iş çıkarma, sahanın kurulması, araçlar, puan. Çizim ve ses yok; tests/crane.test.ts dener. */
export type Level=1|2|3;
export type Colour='red'|'blue'|'yellow'|'green'|'orange'|'purple';
export type Thing='ball'|'box'|'car'|'truck'|'robot'|'star';
export type Size='big'|'small'|'mid';
export type Look='plain'|'striped'|'spotted';
export type Kind='truck'|'train'|'ship';
export interface Toy{thing:Thing;colour:Colour;size:Size;look:Look}
export interface Vehicle{kind:Kind;colour:Colour}
/** Havuzdan gelen bir cümle (engine/world-bank.ts PoolLine'ın kullanılan kısmı) */
export interface Line{id:string;en:string;pattern?:string;fill:string[]}
/** "Pick up the big red ball." ya da "Put the big red ball on the ship.": want yalnız cümlede söylenenleri taşır. */
export interface Order{id:string;text:string;want:Partial<Toy>;to?:Kind}
/** "Put it on the red truck." */
export interface Place extends Vehicle{id:string;text:string}
export interface Job{order:Order;/** Yoksa yer ya cümlenin içindedir (order.to) ya da ustanın kendisi götürür. */put?:Place;/** round.fleet içindeki sırası */to:number;/** 0 ilk araçlar, 1 ikinci araçlar */half:0|1;yard:Toy[]}
/** fleet: 0 gemi (hep durur), 1-2 ilk yarının araçları, 3-4 ikinci yarının araçları */
export interface Round{fleet:Vehicle[];jobs:Job[]}
export interface Mark{/** 0 kırmızı ya da tek kişi, 1 mavi */team:number;gold:boolean}

export const THINGS:readonly Thing[]=['ball','box','car','truck','robot','star'];
export const COLOURS:readonly Colour[]=['red','blue','yellow','green','orange','purple'];
/** Desen yalnız geniş ve düz yüzlü eşyalarda okunur. */
export const PATTERNED:readonly Thing[]=['ball','box','star'];
const KINDS:readonly Kind[]=['truck','train','ship'];
/** Sahadaki boylar (birim). Büyük, küçüğün 1,75 katıdır; tests en az 1,7 ister. */
export const SIZE:Record<Size,number>={big:1.86,mid:1.45,small:1.06};
/** Bir araca sığan eşya */
export const ROOM:Record<Kind,number>={ship:4,truck:2,train:2};
/** Eski projektörde birbirine karışan renkler aynı sahada tek farkla yan yana gelmez. */
const ALIKE:readonly string[]=['red orange','orange yellow','blue purple'];
export const alike=(a:Colour,b:Colour)=>a!==b&&ALIKE.some(p=>p===a+' '+b||p===b+' '+a);

export const PATTERNS:Record<Level,readonly string[]>={1:['p-crane-pick'],2:['p-crane-size'],3:['p-crane-look','p-crane-load']};
export const PUT='p-crane-put';
export const ALL=[...Object.values(PATTERNS).flat(),PUT];
export const LEVELS:readonly {level:Level;name:string;note:string}[]=[{level:1,name:'Level 1',note:'red ball, blue car'},{level:2,name:'Level 2',note:'big and small'},{level:3,name:'Level 3',note:'striped and spotted'}];

export function orderOf(l:Line):Order|undefined{
  const f=[...l.fill],to=l.pattern==='p-crane-load'?f.pop() as Kind:undefined,thing=f.pop() as Thing,colour=f.pop() as Colour,how=f.pop();
  if(!THINGS.includes(thing)||!COLOURS.includes(colour)||f.length||to&&!KINDS.includes(to))return undefined;
  const want:Partial<Toy>={thing,colour};
  if(how==='big'||how==='small')want.size=how;else if(how==='striped'||how==='spotted'){if(!PATTERNED.includes(thing))return undefined;want.look=how;}else if(how!==undefined)return undefined;
  return {id:l.id,text:l.en,want,...to?{to}:{}};
}
export function placeOf(l:Line):Place|undefined{
  const [colour,kind]=l.fill as [Colour,Kind];return l.pattern===PUT&&COLOURS.includes(colour)&&KINDS.includes(kind)?{id:l.id,text:l.en,colour,kind}:undefined;
}
export interface Course{pick:Record<Level,Order[]>;load:Order[];put:Place[]}
export function courseOf(lines:readonly Line[]):Course{
  const c:Course={pick:{1:[],2:[],3:[]},load:[],put:[]};
  for(const l of lines){
    if(l.pattern===PUT){const p=placeOf(l);if(p)c.put.push(p);continue;}
    const v=([1,2,3] as const).find(v=>PATTERNS[v].includes(l.pattern??'')),o=v&&orderOf(l);if(!o)continue;if(o.to)c.load.push(o);else c.pick[v!].push(o);
  }
  return c;
}
/** Bu seviye oynanabilir mi? (Panelde çok şey gizlenmişse oynanmaz.) */
export const enough=(c:Course,level:Level)=>c.pick[level].length+(level===3?c.load.length:0)>=12;
export const fits=(want:Partial<Toy>,t:Toy)=>(Object.keys(want) as (keyof Toy)[]).every(k=>want[k]===t[k]);
export const sameToy=(a:Toy,b:Toy)=>a.thing===b.thing&&a.colour===b.colour&&a.size===b.size&&a.look===b.look;
export const roundLength=(teams:boolean)=>teams?10:8;
export const yardSize=(level:Level)=>level===1?5:6;

const mixed=<T>(l:readonly T[],random:()=>number)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
/**
 * Cümleye göre saha: yalnız bir eşya cümleye uyar. Cümledeki her söz için yalnız o sözde ayrılan bir eşya bulunur
 * (küçük kırmızı top, büyük mavi top, büyük kırmızı kutu); böylece hiçbir söz dinlenmeden atlanamaz.
 */
export function yardOf(o:Order,n:number,random:()=>number=Math.random):Toy[]{
  const target:Toy={size:'mid',look:'plain',...o.want} as Toy,keys=mixed(Object.keys(o.want) as (keyof Toy)[],random),out:Toy[]=[target];
  const things=o.want.look?PATTERNED:THINGS;
  const other=(k:keyof Toy,t:Toy):Toy[]=>{
    if(k==='size')return [{...t,size:t.size==='big'?'small':'big'}];
    if(k==='look')return [{...t,look:t.look==='striped'?'spotted':'striped'}];
    if(k==='thing')return mixed(things,random).filter(x=>x!==t.thing).map(thing=>({...t,thing}));
    return mixed(COLOURS,random).filter(c=>c!==t.colour&&!alike(c,target.colour)).map(colour=>({...t,colour}));
  };
  const add=(l:Toy[])=>{const t=l.find(x=>!fits(o.want,x)&&!out.some(y=>sameToy(x,y)));if(t)out.push(t);return !!t;};
  for(const k of keys)add(other(k,target));
  // Kalan yerler: iki sözde ayrılanlar (aynı renkler ve eşyalar yeniden kullanılır, saha karışık ama okunur olur); biri düz ya da ikinci bir tek fark.
  if(o.want.look&&out.length<n)add([{...target,look:'plain'}]);
  for(let i=0;out.length<n&&i<60;i++){
    const a=keys[i%keys.length],b=keys[(i+1)%keys.length],base=other(a,target)[0];if(!base)continue;
    const l=other(b,base).filter(x=>!alike(x.colour,target.colour));
    // Sahada zaten görünen renk ve eşyalar önce gelir.
    const seen=(t:Toy)=>(out.some(x=>x.colour===t.colour)?0:1)+(out.some(x=>x.thing===t.thing)?0:1);add(l.sort((p,q)=>seen(p)-seen(q)));
  }
  return mixed(out,random);
}
const pick=<T>(l:readonly T[],random:()=>number)=>l[Math.floor(random()*l.length)] as T|undefined;
/**
 * Bir tur: gemi hep durur; şeritte yarıda bir değişen iki araç bekler. 1. ve 2. seviyede iki kamyon ya da iki tren gelir ve biri gemiyle aynı renktedir:
 * "the red truck" için hem mavi kamyon hem kırmızı gemi yanlıştır. 3. seviyede yer cümlede yalnız araç adıyla da geçer; her çeşitten bir araç vardır.
 */
export function roundOf(c:Course,level:Level,teams=false,random:()=>number=Math.random,length=roundLength(teams)):Round{
  const say=(v:Vehicle)=>c.put.find(p=>p.kind===v.kind&&p.colour===v.colour),paint=(['red','blue','yellow'] as const),free=(k:Kind,not:Colour[]=[])=>{const l=mixed(paint,random).filter(x=>!not.includes(x));return l.find(colour=>say({kind:k,colour}))??l[0];};
  const s=free('ship'),fleet:Vehicle[]=[{kind:'ship',colour:s}];
  if(level===3){for(const kinds of [['truck','train'],['train','truck']] as const){const a=pick([s,free(kinds[0],[s])],random)!,b=a===s?free(kinds[1],[s]):s;fleet.push(...mixed([{kind:kinds[0] as Kind,colour:a as Colour},{kind:kinds[1] as Kind,colour:b as Colour}],random));}}
  else for(const kind of mixed(['truck','train'] as const,random))fleet.push(...mixed([{kind,colour:s},{kind,colour:free(kind,[s])}] as Vehicle[],random));
  const first=Math.ceil(length/2),left=fleet.map(v=>ROOM[v.kind]),goals:number[]=[];
  for(const half of [0,1] as const){
    const n=half?length-first:first,here=present(half),told=here.filter(i=>say(fleet[i])),list:number[]=[],times=(i:number)=>list.filter(x=>x===i).length;
    while(list.length<n){
      // Gemiye her yarıda en çok iki eşya; araçlar sırayla ve karışık kullanılır, aynı araç arka arkaya gelmez.
      const open=(l:number[])=>l.filter(i=>left[i]>0&&(i>0||times(0)<ROOM.ship/2)),l=open(told).length?open(told):open(here).length?open(here):here;
      const i=mixed(l,random).sort((a,b)=>times(a)+(a===list[list.length-1]?.5:0)-times(b)-(b===list[list.length-1]?.5:0))[0];left[i]--;list.push(i);
    }
    goals.push(...list);
  }
  const jobs:Job[]=[],used=new Set<string>();
  goals.forEach((to,i)=>{
    const v=fleet[to],half=(i<first?0:1) as 0|1,load=level===3&&(i%2===1||!c.pick[3].length||!say(v)),fresh=(l:readonly Order[])=>l.filter(o=>!used.has(o.id));
    let pool=load?fresh(c.load.filter(o=>o.to===v.kind)):fresh(c.pick[level]);if(!pool.length)pool=fresh(c.pick[level]);if(!pool.length)pool=[...c.pick[level],...c.load.filter(o=>o.to===v.kind)];
    const near=jobs.slice(-3).map(j=>j.order.want),cost=(o:Order)=>near.reduce((k,w,d)=>k+(w.thing===o.want.thing?1.2+d*.6:0)+(w.colour===o.want.colour?1.2+d*.6:0)+(o.want.size&&w.size===o.want.size?.4:0)+(o.want.look&&w.look===o.want.look?.4:0),0)+(o.want.thing==='truck'&&v.kind==='truck'?2:0)+random()*1.5;
    const order=pool.map(o=>({o,k:cost(o)})).sort((a,b)=>a.k-b.k)[0].o;used.add(order.id);
    jobs.push({order,to,half,yard:yardOf(order,yardSize(level),random),...order.to?{}:{put:say(v)}});
  });
  return {fleet,jobs};
}
/** Bu iş sırasında limandaki araçlar (fleet içindeki sıraları) */
export const present=(half:0|1)=>[0,1+half*2,2+half*2];
export const points=(score:readonly Mark[],team:number)=>score.reduce((n,m)=>n+(m.team===team?(m.gold?2:1):0),0);
