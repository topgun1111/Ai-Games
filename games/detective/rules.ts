/* Oyunun kuralları: misafirler, ipuçları, vaka kurmak, puan. Çizim ve ses yok; tests/detective.test.ts dener. */
export type Level=1|2|3;
export type Colour='red'|'blue'|'yellow'|'green'|'orange'|'purple';
export type Hair='black'|'brown'|'red'|'grey';
export type Style='long'|'bob'|'curly'|'ponytail'|'plaits'|'short'|'quiff';
export type Eyes='brown'|'blue'|'green';
export interface Guest{she:boolean;style:Style;hair:Hair;eyes:Eyes;freckles:boolean;face:''|'beard'|'moustache';hat:''|Colour;scarf:''|Colour;top:'t-shirt'|'jumper';colour:Colour;glasses:boolean;/** Ten rengi 0..3 */skin:number;/** Boy, .94..1.06 */size:number;/** Etek ya da pantolon rengi 0..2 */legs:number}
export type What='hair'|'style'|'eyes'|'freckles'|'beard'|'moustache'|'glasses'|'hat'|'scarf'|'t-shirt'|'jumper';
export interface Need{what:What;/** Yoksa "bir şapka": rengi önemsiz */value?:string}
/** Havuzdan gelen bir cümle (engine/world-bank.ts PoolLine'ın kullanılan kısmı) */
export interface Line{id:string;en:string;pattern?:string;fill:string[]}
export interface Clue{id:string;text:string;pattern:string;she:boolean;not:boolean;needs:Need[]}
export interface Case{guests:Guest[];/** Pastayı yiyen: guests içindeki sırası */who:number;clues:Clue[]}
export interface Mark{/** 0 kırmızı ya da tek kişi, 1 mavi, -1 kimse */team:number;gold:boolean}
export const COLOURS:readonly Colour[]=['red','blue','yellow','green','orange','purple'];
export const HAIRS:readonly Hair[]=['black','brown','red','grey'];
export const EYES:readonly Eyes[]=['brown','blue','green'];
export const HERS:readonly Style[]=['long','bob','curly','ponytail','plaits'],HIS:readonly Style[]=['short','quiff','curly'];
export const PATTERNS:Record<Level,readonly string[]>={1:['p-detective-hair','p-detective-wears'],2:['p-looks','p-wears','p-detective-both'],3:['p-detective-mix','p-detective-not','p-wears-not']};
export const LEVELS:readonly {level:Level;name:string;note:string}[]=[{level:1,name:'Level 1',note:'hair and clothes'},{level:2,name:'Level 2',note:'hair, eyes, freckles'},{level:3,name:'Level 3',note:'two things, and not'}];
const NOT=['p-detective-not','p-wears-not'],WEAR:readonly string[]=['hat','scarf','glasses','t-shirt','jumper'];
/** Havuzdaki kelime -> misafirde görünen özellik; oyunda görünmeyen kelime (wavy hair, coat...) undefined. */
function needOf(id:string):Need|undefined{
  if(['long-hair','curly-hair'].includes(id))return{what:'style',value:id.slice(0,-5)};if(id==='ponytail'||id==='plaits')return{what:'style',value:id};
  if(/^(brown|blue|green)-eyes$/.test(id))return{what:'eyes',value:id.slice(0,-5)};if(id==='freckles'||id==='beard'||id==='moustache'||WEAR.includes(id))return{what:id as What};return undefined;
}
/** "She's got plaits and she's wearing a green scarf." -> ipucu; misafirlerde karşılığı olmayan cümle undefined. */
export function clueOf(l:Line):Clue|undefined{
  const [who,...f]=l.fill,p=l.pattern??'';if(who!=='he'&&who!=='she')return undefined;
  const worn=(c:string,x:string):Need|undefined=>COLOURS.includes(c as Colour)&&WEAR.includes(x)&&x!=='glasses'?{what:x as What,value:c}:undefined;
  let n:(Need|undefined)[];
  if(p==='p-detective-hair')n=[HAIRS.includes(f[0] as Hair)&&f[1]==='hair'?{what:'hair',value:f[0]}:undefined];
  else if(p==='p-detective-wears'||p==='p-detective-not')n=[worn(f[0],f[1])];
  else if(p==='p-detective-mix')n=[needOf(f[0]),worn(f[1],f[2])];
  else if(p==='p-looks'||p==='p-wears'||p==='p-wears-not')n=[needOf(f[0])];
  else if(p==='p-detective-both')n=f.map(needOf);else return undefined;
  if(!n.length||n.some(x=>!x))return undefined;return{id:l.id,text:l.en,pattern:p,she:who==='she',not:NOT.includes(p),needs:n as Need[]};
}
export type Course=Record<Level,Clue[]>;
export function courseOf(lines:readonly Line[]):Course{const c:Course={1:[],2:[],3:[]};for(const l of lines){const v=([1,2,3] as const).find(x=>PATTERNS[x].includes(l.pattern??'')),k=v&&clueOf(l);if(k)c[v].push(k);}return c;}
/** Bu özellik bu misafirde var mı? undefined: tartışılır (atkuyruğu ya da örgü de uzun saçtır); böyle bir vaka hiç kurulmaz. */
export function has(g:Guest,n:Need):boolean|undefined{
  switch(n.what){
    case'hair':return g.hair===n.value;case'eyes':return g.eyes===n.value;case'freckles':return g.freckles;case'glasses':return g.glasses;case'beard':case'moustache':return g.face===n.what;
    case'style':return n.value==='long'&&(g.style==='ponytail'||g.style==='plaits')?undefined:g.style===n.value;
    case'hat':case'scarf':return n.value?g[n.what]===n.value:g[n.what]!=='';default:return g.top===n.what&&(!n.value||g.colour===n.value);
  }
}
/** İpucu bu misafire uyuyor mu? He/she tutmazsa uymaz. "isn't wearing" tersidir. */
export function fits(g:Guest,c:Clue):boolean|undefined{
  if(g.she!==c.she)return false;const h=c.needs.map(n=>has(g,n)),all=h.includes(false)?false:h.includes(undefined)?undefined:true;return c.not&&all!==undefined?!all:all;
}
/* ---- vaka kurmak ---- */
type Random=()=>number;
const pick=<T>(l:readonly T[],r:Random)=>l[Math.floor(r()*l.length)],mix=<T>(l:readonly T[],r:Random)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export function randomGuest(she:boolean,r:Random):Guest{
  const f=r(),skin=Math.floor(r()*4);
  return{she,style:pick(she?HERS:HIS,r),hair:skin===3?pick(['black','black','brown','grey','red'] as const,r):pick(HAIRS,r),eyes:pick(EYES,r),freckles:r()<.32,face:she?'':f<.27?'beard':f<.54?'moustache':'',hat:r()<.4?pick(COLOURS,r):'',scarf:r()<.34?pick(COLOURS,r):'',top:r()<.5?'t-shirt':'jumper',colour:pick(COLOURS,r),glasses:r()<.2,skin,size:.95+r()*.1,legs:Math.floor(r()*3)};
}
/** Misafire bu özelliği verir (on=false: bozar; yakın bir yanlış yapar, örneğin başka renk şapka). */
function give(g:Guest,n:Need,on:boolean,r:Random){
  const other=<T>(l:readonly T[],x:unknown)=>pick(l.filter(y=>y!==x),r);
  switch(n.what){
    case'hair':g.hair=on?n.value as Hair:other(HAIRS,n.value);break;case'eyes':g.eyes=on?n.value as Eyes:other(EYES,n.value);break;
    case'freckles':g.freckles=on;break;case'glasses':g.glasses=on;break;
    case'beard':case'moustache':if(on)g.face=n.what;else if(g.face===n.what)g.face=other(['','beard','moustache'] as const,n.what);break;
    case'style':if(on)g.style=n.value as Style;else g.style=other((g.she?HERS:HIS).filter(s=>n.value!=='long'||(s!=='ponytail'&&s!=='plaits')),n.value);break;
    case'hat':case'scarf':if(on)g[n.what]=n.value as Colour??(g[n.what]||pick(COLOURS,r));else g[n.what]=n.value&&r()<.7?other(COLOURS,n.value):'';break;
    default:if(on){g.top=n.what;if(n.value)g.colour=n.value as Colour;}else if(!n.value||r()<.4)g.top=n.what==='jumper'?'t-shirt':'jumper';else{g.top=n.what;g.colour=other(COLOURS,n.value);}
  }
}
const obey=(g:Guest,c:Clue,on:boolean,r:Random)=>{const want=c.not?!on:on;if(want)for(const n of c.needs)give(g,n,true,r);else give(g,pick(c.needs,r),false,r);};
/** Bakınca görülen farkların sayısı: iki misafir birbirine benzemesin. */
export const unlike=(a:Guest,b:Guest)=>(['she','style','hair','eyes','freckles','face','hat','scarf','glasses'] as const).filter(k=>a[k]!==b[k]).length+(a.top!==b.top||a.colour!==b.colour?1:0)+(a.skin!==b.skin?1:0);
/** İlk i ipucundan sonra kalanlar */
export const left=(k:Case,i:number)=>k.guests.map((_,x)=>x).filter(x=>k.clues.slice(0,i).every(c=>fits(k.guests[x],c)===true));
/** Bir vakanın sağlam olması için gereken her şey. */
export function sound(k:Case):boolean{
  if(k.guests.some((g,i)=>k.clues.some(c=>fits(g,c)===undefined)||k.guests.some((h,j)=>j<i&&unlike(g,h)<3)))return false;
  const n=k.clues.map((_,i)=>left(k,i+1).length);return n[0]>=2&&n.every((v,i)=>v<(i?n[i-1]:k.guests.length))&&left(k,k.clues.length).join()===String(k.who)&&new Set(k.clues.map(c=>c.she)).size===1&&new Set(k.guests.map(g=>g.she)).size===2;
}
export interface Wish{guests:number;clues:number;she?:boolean;/** Bu oyunda söylenmiş ipuçları; mümkünse bir daha gelmez */used?:ReadonlySet<string>}
/**
 * Vaka: önce ipuçları seçilir ve pastayı yiyen onlara göre çizilir; sonra her ipucunun eleyeceği misafirler hazırlanır.
 * Her ipucu en az birini eler, hepsi birden yalnız birini bırakır, ilk ipucu cevabı vermez.
 */
export function makeCase(c:Course,level:Level,w:Wish,r:Random=Math.random):Case|undefined{
  // Panelde çok şey gizlenmişse alttaki seviyelerin cümleleri yardıma gelir.
  let all=c[level];if(all.length<10)all=([1,2,3] as const).filter(l=>l<=level).flatMap(l=>c[l]);if(all.length<4)all=[...c[1],...c[2],...c[3]];
  for(let t=0;t<900;t++){
    const she=t<500&&w.she!==undefined?w.she:r()<.5,mine=all.filter(x=>x.she===she&&(t>300||!w.used?.has(x.id)));if(mine.length<w.clues)continue;
    // Kalıplar dengeli gelsin: önce kalıp, sonra cümle seçilir.
    const kinds=mix([...new Set(mine.map(x=>x.pattern))],r),clues:Clue[]=[];
    for(let i=0;i<w.clues;i++){const l=mine.filter(x=>x.pattern===kinds[i%kinds.length]&&!clues.includes(x));if(l.length)clues.push(pick(l,r));}
    if(clues.length<w.clues)continue;if(clues.some((x,i)=>clues.some((y,j)=>j<i&&x.needs.some(a=>y.needs.some(b=>a.what===b.what&&(a.value===b.value||a.value!==undefined&&b.value!==undefined&&!x.not&&!y.not))))))continue;
    const hero=randomGuest(she,r);for(const x of mix(clues,r))obey(hero,x,true,r);if(!clues.every(x=>fits(hero,x)===true))continue;
    // Her ipucundan sonra kaç kişi kalacak: örneğin 6 -> 3 -> 2 -> 1
    const stay=[w.guests];for(let i=1;i<=w.clues;i++)stay.push(i===w.clues?1:Math.max(w.clues-i+1,Math.min(stay[i-1]-1,Math.round(w.guests**(1-i/w.clues)+r()*.9-.3))));if(stay[1]>w.guests-2&&w.guests>5)stay[1]=w.guests-2;
    if(stay.some((v,i)=>i>0&&v>=stay[i-1]))continue;
    const list=[hero];let ok=true;
    for(let i=0;i<w.clues&&ok;i++)for(let j=0;j<stay[i]-stay[i+1]&&ok;j++){
      // İlk ipucu hem karşı cinsi hem de aynı cinsten en az birini eler.
      const across=i===0&&j>0&&(j%2===1||r()<.35);ok=false;
      for(let q=0;q<40&&!ok;q++){const g=randomGuest(across?!she:she,r);
        if(across){if(r()<.6)for(const n of clues[0].needs)if(n.what!=='style'&&n.what!=='beard'&&n.what!=='moustache')give(g,n,true,r);}
        else{for(const x of clues.slice(0,i))obey(g,x,true,r);obey(g,clues[i],false,r);if(!clues.slice(0,i).every(x=>fits(g,x)===true)||fits(g,clues[i])!==false)continue;}
        if(clues.some(x=>fits(g,x)===undefined)||list.some(h=>unlike(h,g)<3))continue;list.push(g);ok=true;}
    }
    if(!ok)continue;const guests=mix(list,r),k:Case={guests,who:guests.indexOf(hero),clues};if(sound(k))return k;
  }
  return undefined;
}
/** Bir oyundaki vakaların ipucu sayıları: tek kişi 5, iki takım 6 vaka. Takımlarda toplam ipucu çifttir; iki takım eşit sıra alır. */
export function planOf(level:Level,teams:boolean):Wish[]{
  const n=teams?(level===3?[3,3,3,3,3,3]:[2,2,3,3,3,3]):level===3?[3,3,3,4,4]:level===2?[2,3,3,3,3]:[2,2,3,3,3];
  return n.map((clues,i)=>({clues,guests:level===1?6:level===2?(i<2?6:7):i<2?7:8}));
}
/* ---- bir vakanın oynanışı ---- */
export type Verdict='bye'|'stays'|'gone';
export class Solve{
  /** Hâlâ ortada duranlar */here:Set<number>;/** Şu anki ipucu */step=0;/** Bu ipucundaki yanlışlar */tries=0;/** Vakadaki bütün yanlışlar */wrong=0;closed=false;
  constructor(readonly k:Case){this.here=new Set(k.guests.map((_,i)=>i));}
  get clue(){return this.k.clues[this.step];}get last(){return this.step===this.k.clues.length-1;}
  /** Ortada olup şu ipucuna uymayanlar */get out(){return [...this.here].filter(i=>fits(this.k.guests[i],this.clue)===false);}
  get right(){return [...this.here].filter(i=>fits(this.k.guests[i],this.clue)===true);}
  /** İki yanlıştan sonra uyanlar parlar ve cümle yazılır. */get hint(){return this.tries>=2;}
  private miss(){this.tries++;this.wrong++;}
  /** Misafire "güle güle": uymuyorsa gider; uyuyorsa başını sallar, kalır ve yanlış sayılır. */
  send(i:number):Verdict{if(!this.here.has(i)||this.closed)return'gone';if(fits(this.k.guests[i],this.clue)===false){this.here.delete(i);return'bye';}this.miss();return'stays';}
  /** Sıradaki ipucu. Uymayan biri unutulduysa yanlış sayılır ve unutulanlar döner; boş liste: ilerledi. */
  next():number[]{if(this.last)return[];const o=this.out;if(o.length){this.miss();return o;}this.step++;this.tries=0;return[];}
  /** Büyüteç bu misafiri gösterdi: pastayı o mu yedi? */
  accuse(i:number):boolean{if(i===this.k.who){this.closed=true;return true;}this.miss();return false;}
}
/** Altın 2, gümüş 1 puan */
export const points=(score:readonly Mark[],team:number)=>score.reduce((n,m)=>n+(m.team===team?(m.gold?2:1):0),0);
/** Sondaki partide bir misafir için söylenebilecek doğru cümleler; en çok şey anlatan önce gelir. */
export const about=(c:Course,g:Guest)=>[...c[3],...c[2],...c[1]].filter(x=>!x.not&&fits(g,x)===true);
export const SAY={who:'Who ate the cake?',look:'Look at the clues.',next:'Here is a new clue.',me:'It was me! Sorry!',notMe:"It wasn't me!",closed:'Case closed!',great:'You are a great detective!',thanks:'Thank you, detective!'} as const;
