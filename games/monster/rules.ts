/* Oyunun kuralları: cümle hangi canavarı anlatır, hangi tepsiler açılır, yapılan canavar doğru mu, günün işleri, puan.
   Çizim ve ses yok; tests/monster.test.ts dener. */
export type Level=1|2|3;
export const COLOURS=['red','blue','yellow','green','orange','purple','pink'] as const;
export type Colour=typeof COLOURS[number];
/** plain: henüz boyanmamış krem gövde */
export type Paint=Colour|'plain';
export type Size='big'|'small'|'long'|'short';
/** Sayılan parçalar canavarda beşe kadar olabilir; ötekiler en çok bir tanedir. */
export const MANY=['eye','arm','leg','ear','horn','tooth'] as const,ONE=['nose','mouth','tail','hair','body'] as const;
export type Kind=typeof MANY[number]|typeof ONE[number];
export const KINDS:readonly Kind[]=[...MANY,...ONE];
export const isMany=(k:Kind)=>(MANY as readonly string[]).includes(k);
export const MOODS=['happy','sad','angry','funny','sleepy'] as const;
export type Mood=typeof MOODS[number];
export const SHAPES=['pear','ball','bean','gum'] as const;
export type Shape=typeof SHAPES[number];
export const LIMIT=5;
export interface Part{kind:Kind;size?:Size;colour:Paint}
/** Cümlenin istediği: şu kadar şu parça. Rengi ya da boyu söylenmemişse her renk ve boy olur. */
export interface Want{kind:Kind;count:number;size?:Size;colour?:Colour}
export interface Order{id:string;text:string;pattern:string;want:Want[];/** "hasn't got": bu parça olmamalı */none?:Kind}
export interface Line{id:string;en:string;pattern?:string;fill:string[]}
export interface Mark{/** 0 kırmızı ya da tek kişi, 1 mavi, -1 kimse */team:number;gold:boolean}
/** Canavarın kendisi. parts: takılı parçalar (sırası takılış sırası). face: cümlede geçmediği için hazır gelen sade göz ve ağız. */
export const TUFTS=['spike','curl','mop'] as const;
export interface Monster{shape:Shape;/** Saç takılırsa biçimi */tuft:typeof TUFTS[number];body:Paint;/** Renksiz parçaların ve hazır yüzün rengi */accent:Colour;parts:Part[];face:{eye:boolean;mouth:boolean}}
/** Bir iş: sipariş, açık tepsiler ve tezgâha gelen canavar */
export interface Task{order:Order;trays:Part[];start:Monster;/** Doğru canavarın bir örneği */done:Monster}

export const PATTERNS:Record<Level,readonly string[]>={1:['p-monster-count','p-monster-colour'],2:['p-monster-and'],3:['p-monster-many','p-monster-not','p-monster-none']};
export const MOOD_PATTERN='p-monster-mood';
export const LEVELS:readonly {level:Level;name:string;note:string}[]=[{level:1,name:'Level 1',note:'three eyes, a red nose'},{level:2,name:'Level 2',note:'four legs and a long tail'},{level:3,name:'Level 3',note:"big blue ears, hasn't got"}];
const NUMBER:Record<string,number>={one:1,two:2,three:3,four:4,five:5};
const isColour=(s:string):s is Colour=>(COLOURS as readonly string[]).includes(s),isKind=(s:string):s is Kind=>(KINDS as readonly string[]).includes(s),isSize=(s:string):s is Size=>['big','small','long','short'].includes(s);
/** Boyu olan parçalar ve iki boyu */
export const SIZES:Partial<Record<Kind,readonly [Size,Size]>>={eye:['big','small'],ear:['big','small'],horn:['big','small'],nose:['big','small'],mouth:['big','small'],tail:['long','short']};

/** Havuz cümlesinden sipariş; doğru cevap yalnız `fill` alanından bilinir. Anlaşılmayan cümle undefined. */
export function orderOf(l:Line):Order|undefined{
  const p=l.pattern??'',f=l.fill,o=(want:Want[],none?:Kind):Order=>({id:l.id,text:l.en,pattern:p,want,...none?{none}:{}});
  const many=(n:string,k:string):Want|undefined=>NUMBER[n]&&isKind(k)&&k!=='body'&&(isMany(k)||NUMBER[n]===1)?{kind:k,count:NUMBER[n]}:undefined;
  const one=(a:string,k:string):Want|undefined=>!isKind(k)||isMany(k)?undefined:isColour(a)?{kind:k,count:1,colour:a}:isSize(a)&&SIZES[k]?.includes(a)?{kind:k,count:1,size:a}:undefined;
  if(p==='p-monster-count'){const a=many(f[0],f[1]);return a&&o([a]);}
  if(p==='p-monster-colour'){const a=one(f[0],f[1]);return a?.colour?o([a]):undefined;}
  if(p==='p-monster-and'){const a=many(f[0],f[1]),b=one(f[2],f[3]);return a&&b&&a.kind!==b.kind?o([a,b]):undefined;}
  if(p==='p-monster-many'){const a=many(f[0],f[3]);return a&&isSize(f[1])&&SIZES[a.kind]?.includes(f[1])&&isColour(f[2])?o([{...a,size:f[1],colour:f[2]}]):undefined;}
  if(p==='p-monster-not'||p==='p-monster-none'){const a=many(f[0],f[1]),n=f[2];return a&&isKind(n)&&n!=='body'&&n!==a.kind?o([a],n):undefined;}
  return undefined;
}
export const levelOf=(l:Line):Level|undefined=>([1,2,3] as const).find(v=>PATTERNS[v].includes(l.pattern??''));
export type Course=Record<Level,Order[]>&{moods:{mood:Mood;text:string}[]};
export function courseOf(lines:readonly Line[]):Course{
  const c:Course={1:[],2:[],3:[],moods:[]};
  for(const l of lines){
    if(l.pattern===MOOD_PATTERN){const m=MOODS.find(m=>m===l.fill[0]);if(m)c.moods.push({mood:m,text:l.en});continue;}
    const v=levelOf(l),o=v&&orderOf(l);if(o)c[v].push(o);
  }
  return c;
}
export const roundLength=(teams:boolean)=>teams?10:8;

/* ---- karar ---- */
export const same=(a:Part,b:Part)=>a.kind===b.kind&&a.size===b.size&&a.colour===b.colour;
export const suits=(p:Part,w:Want)=>p.kind===w.kind&&(!w.size||p.size===w.size)&&(!w.colour||p.colour===w.colour);
/** Hangi parçalar yanlış? Yargılanan şunlardır, başka hiçbir şey değil:
 *  - cümledeki parça: sayısı tam, söylenen rengi ve boyu doğru;
 *  - "hasn't got": o parçadan hiç yok;
 *  - oyuncunun açık tepsilerden taktığı, cümlede olmayan parçalar fazladır.
 *  Canavarla hazır gelen ama cümlede geçmeyen parçaya (ve hazır yüze) karışılmaz: dursa da çıkarılsa da olur. */
export interface Verdict{ok:boolean;/** Çıkarılacak parçaların sırası (monster.parts) */wrong:number[];/** Eksik kalan istekler */need:{want:Want;left:number}[];/** Gövde yanlış renge boyanmış */paint:boolean}
export function judge(t:Pick<Task,'order'|'start'>,m:Monster):Verdict{
  const wrong:number[]=[],need:Verdict['need']=[],spare=[...t.start.parts];let paint=false;
  for(const w of t.order.want){
    if(w.kind==='body'){if(m.body!==w.colour){need.push({want:w,left:1});paint=m.body!=='plain';}continue;}
    const mine=m.parts.map((p,i)=>({p,i})).filter(x=>x.p.kind===w.kind),good=mine.filter(x=>suits(x.p,w));
    wrong.push(...mine.filter(x=>!suits(x.p,w)).map(x=>x.i),...good.slice(w.count).map(x=>x.i));
    if(good.length<w.count)need.push({want:w,left:w.count-good.length});
  }
  m.parts.forEach((p,i)=>{
    if(t.order.want.some(w=>w.kind===p.kind))return;
    if(p.kind===t.order.none){wrong.push(i);return;}
    const k=spare.findIndex(s=>same(s,p));if(k>=0)spare.splice(k,1);else wrong.push(i);
  });
  if(!t.order.want.some(w=>w.kind==='body')&&m.body!==t.start.body)paint=true;
  return{ok:!wrong.length&&!need.length&&!paint,wrong:wrong.sort((a,b)=>a-b),need,paint};
}
/** Parçayı takar. Tek olan parça yenisiyle değişir, sayılan parça beşten çok olmaz. Takılamazsa null. */
export function add(m:Monster,p:Part):{monster:Monster;at:number;out?:Part}|null{
  if(p.kind==='body')return m.body===p.colour?null:{monster:{...m,body:p.colour},at:-1};
  const has=m.parts.filter(x=>x.kind===p.kind);
  if(isMany(p.kind)){if(has.length>=LIMIT)return null;return{monster:{...m,parts:[...m.parts,p]},at:m.parts.length};}
  if(has.length&&same(has[0],p))return null;
  const parts=[...m.parts.filter(x=>x.kind!==p.kind),p];return{monster:{...m,parts},at:parts.length-1,...has.length?{out:has[0]}:{}};
}
export const remove=(m:Monster,at:number):Monster=>({...m,parts:m.parts.filter((_,i)=>i!==at)});
/** Canavar yeni mi? Aynı canavarla kol ikinci kez çekilirse yanlış sayılmaz. */
export const keyOf=(m:Monster)=>m.body+'|'+m.parts.map(p=>[p.kind,p.size??'',p.colour].join()).sort().join(';');

/* ---- tepsiler ve başlangıç ---- */
const pick=<T>(l:readonly T[],r:()=>number)=>l[Math.min(l.length-1,Math.floor(r()*l.length))];
const mix=<T>(l:readonly T[],r:()=>number)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
/** Yanıltıcı sayılan parçalar. Göz ve ağız yalnız cümlede geçince tepsidedir: canavar gözsüz ve ağızsız kalmasın, sade yüzüyle karışmasın. */
const OTHER:readonly Kind[]=['arm','leg','ear','horn'];
const swap=(k:Kind,s:Size):Size=>SIZES[k]!.find(x=>x!==s)!;
export function taskOf(o:Order,random:()=>number=Math.random):Task{
  const r=random,w=o.want[0],named=o.want.flatMap(x=>x.colour?[x.colour]:[]),kinds=[...o.want.map(x=>x.kind),...o.none?[o.none]:[]];
  // Gövde ve süs rengi cümlede söylenen renklerden başka: istenen parça gövdenin üstünde seçilir, yanlış ipucu vermez.
  const free=mix(COLOURS.filter(c=>!named.includes(c)),r),accent=free[0],paint=free[1],others=(not:readonly Kind[],n:number)=>mix(OTHER.filter(k=>!kinds.includes(k)&&!not.includes(k)),r).slice(0,n);
  const plain=(k:Kind):Part=>({kind:k,colour:accent}),of=(x:Want):Part=>({kind:x.kind,colour:x.colour??accent,...x.size?{size:x.size}:{}});
  let trays:Part[]=[],arrive:Part[]=[];
  if(o.pattern==='p-monster-count')trays=[of(w),...others(w.kind==='nose'?['horn']:[],w.kind==='tooth'||w.kind==='nose'?1:2).map(plain),...w.kind==='tooth'?[plain('nose')]:w.kind==='nose'?[plain('horn')]:[]];
  else if(o.pattern==='p-monster-colour'){
    const wrong=mix(COLOURS.filter(c=>c!==w.colour),r).slice(0,2),kind=pick((['nose','tail','hair'] as const).filter(k=>k!==w.kind),r);
    const long=w.kind==='tail'||kind==='tail'?{size:'long' as Size}:{},a=(k:Kind,c:Colour):Part=>({kind:k,colour:c,...k==='tail'?long:{}});
    trays=[a(w.kind,w.colour!),...wrong.map(c=>a(w.kind,c)),a(kind,w.colour!)];
  }else if(o.pattern==='p-monster-and'){
    const b=o.want[1],c=pick(COLOURS.filter(c=>c!==b.colour&&c!==accent),r);
    trays=[of(w),plain(others([b.kind],1)[0]),of(b),b.size?{...of(b),size:swap(b.kind,b.size)}:{...of(b),colour:c}];
  }else if(o.pattern==='p-monster-many'){
    const c=pick(COLOURS.filter(c=>c!==w.colour),r),k=pick((['ear','horn'] as const).filter(k=>k!==w.kind),r);
    trays=[of(w),{...of(w),size:swap(w.kind,w.size!)},{...of(w),colour:c},{...of(w),kind:k}];
  }else{
    trays=[of(w),...others([],2).map(plain)];
    const n=o.none!,part=(k:Kind):Part[]=>{const q:Part={kind:k,colour:k==='hair'||k==='nose'?free[2]:accent,...k==='tail'?{size:'long' as Size}:k==='mouth'?{size:'big' as Size}:{}};return Array.from({length:k==='tooth'?3:isMany(k)?2:1},()=>({...q}));};
    // Yanında karışılmayan bir parça daha gelir: hangisinin çıkarılacağını cümle söyler.
    const decoy=pick((['nose','tail','hair'] as const).filter(k=>!kinds.includes(k)&&!(k==='hair'&&(w.kind==='horn'||n==='horn'))),r);arrive=mix([part(n),part(decoy)],r).flat();
  }
  const has=(k:Kind)=>kinds.includes(k)||trays.some(t=>t.kind===k),start:Monster={shape:pick(SHAPES,r),tuft:pick(w.kind==='eye'&&w.count>2?TUFTS.slice(0,2):TUFTS,r),body:has('body')?'plain':paint,accent,parts:arrive,face:{eye:!has('eye'),mouth:!has('mouth')}};
  const order=(k:Part)=>KINDS.indexOf(k.kind)*100+(k.colour==='plain'?0:COLOURS.indexOf(k.colour)*4)+(k.size?['big','long','small','short'].indexOf(k.size):0);
  let done=start;for(const x of start.parts)if(x.kind===o.none)done={...done,parts:done.parts.filter(p=>p.kind!==o.none)};
  for(const x of o.want)for(let i=0;i<x.count;i++)done=add(done,of(x))!.monster;
  // Büyük ile küçük, aynı parçanın renkleri yan yana durur; hangi türün önce geldiği karışıktır.
  const first=mix([...new Set(trays.map(t=>t.kind))],r);trays.sort((a,b)=>first.indexOf(a.kind)-first.indexOf(b.kind)||order(a)-order(b));
  return{order:o,trays,start,done};
}
/** Sıradaki sipariş: tur içinde yinelenmez; parça, sayı, renk ve kalıp sırayla değişir. 1. seviyede sayı ve renk, 3. seviyede üç kalıp dönüşür. */
export function nextOrder(c:Course,level:Level,done:readonly Order[],random:()=>number=Math.random):Order|undefined{
  const all=c[level].filter(o=>!done.some(d=>d.text===o.text));if(!all.length)return undefined;
  const marks=(o:Order)=>[o.pattern,...o.want.flatMap(w=>['k'+w.kind,'n'+w.count,...w.colour?['c'+w.colour]:[],...w.size?['s'+w.size]:[]]),...o.none?['no'+o.none]:[]],last=done[done.length-1];
  const count=new Map<string,number>();for(const d of done)for(const m of marks(d))count.set(m,(count.get(m)??0)+1);
  const cost=(o:Order)=>marks(o).reduce((n,m)=>n+(count.get(m)??0)*(m===o.pattern?2.2:m[0]==='k'?1.5:m[0]==='n'?.7:.8),0)+(last?marks(last).filter(m=>marks(o).includes(m)).length*1.1:0)+(done.length?0:o.want[0].count===1&&!o.want[0].colour?3:0)+random()*2;
  return all.map(o=>({o,k:cost(o)})).sort((a,b)=>a.k-b.k)[0].o;
}
export const points=(score:readonly Mark[],team:number)=>score.reduce((n,m)=>n+(m.team===team?(m.gold?2:1):0),0);

/* ---- serbest kip: canavar için doğru olan havuz cümlesi ---- */
/** Cümle bu canavar için doğru mu? (Serbest kipte hazır yüz yoktur; canavarda ne varsa parts'tadır.) */
export function isTrue(o:Order,m:Monster):boolean{
  return o.want.every(w=>w.kind==='body'?m.body===w.colour:(l=>l.length===w.count&&l.every(p=>suits(p,w)))(m.parts.filter(p=>p.kind===w.kind)))&&(!o.none||!m.parts.some(p=>p.kind===o.none));
}
/** En çok şey anlatan doğru cümle; aynı değerdekiler arasından rastgele, son söylenen hariç. */
export function sayAbout(c:Course,m:Monster,not:string,random:()=>number=Math.random):Order|undefined{
  const l=[...c[3],...c[2],...c[1]].filter(o=>isTrue(o,m)&&o.text!==not),worth=(o:Order)=>o.want.length*2+(o.want[0].size?1:0)+(o.want[0].colour?1:0)+(o.none?1:0);
  return l.map(o=>({o,k:worth(o)+random()*1.5})).sort((a,b)=>b.k-a.k)[0]?.o;
}
