/* Oyunun kuralları: hangi cümle hangi yerlere uyar, günün işleri, puan. Çizim ve ses yok; tests/moving.test.ts dener. */
import data from './spots.json';
export type Level=1|2|3;
export type Prep='in'|'on'|'under'|'next-to'|'behind'|'in-front-of'|'near'|'between';
export interface Spot{id:string;at:number[];/** Buraya konabilen eşya grupları ya da eşyalar */for:string;/** Bu yer için doğru olan bilgiler: "next-to sofa", "between table sofa" */facts:string[];/** Buradaki eşya için söylenen tek cümle parçası */is:string}
/** Havuzdan gelen bir cümle (engine/world-bank.ts PoolLine'ın kullanılan kısmı) */
export interface Line{id:string;en:string;pattern?:string;fill:string[]}
export interface Task{id:string;text:string;item:string;prep:Prep;refs:string[]}
export interface Mark{/** 0 kırmızı ya da tek kişi, 1 mavi, -1 kimse */team:number;gold:boolean}
export const SPOTS=data.spots as Spot[];
export const ITEMS:readonly string[]=data.items.all;
const groups=data.items as Record<string,string[]>;
export const itemsOf=(s:Spot):string[]=>[...new Set(s.for.split('+').flatMap(g=>groups[g]??[g]))];
export const spotOf=(id:string)=>SPOTS.find(s=>s.id===id)!;
/** Bu eşyanın konabildiği yerler; dolu yerler sayılmaz. */
export const places=(item:string,taken:ReadonlySet<string>=new Set())=>SPOTS.filter(s=>!taken.has(s.id)&&itemsOf(s).includes(item));
/** Cümlenin söylediği yer burası mı? "near" yanındaki her yeri kabul eder; hepsi facts'te yazılıdır. */
export function fits(t:Pick<Task,'prep'|'refs'>,s:Spot):boolean{
  return s.facts.some(f=>{const [p,...r]=f.split(' ');return p===t.prep&&r.length===t.refs.length&&(p==='between'?t.refs.every(x=>r.includes(x)):r[0]===t.refs[0]);});
}
export const rightPlaces=(t:Task,taken?:ReadonlySet<string>)=>places(t.item,taken).filter(s=>fits(t,s));
export const PATTERNS:Record<Level,readonly string[]>={1:['p-moving-put'],2:['p-moving-behind','p-moving-next','p-moving-front','p-moving-near'],3:['p-moving-between']};
export const LEVELS:readonly {level:Level;name:string;note:string}[]=[{level:1,name:'Level 1',note:'in, on, under'},{level:2,name:'Level 2',note:'behind, next to, in front of, near'},{level:3,name:'Level 3',note:'between'}];
/** "Put the lamp between the sofa and the window, please." -> iş; oyunda yeri olmayan cümle undefined. */
export function taskOf(l:Line):Task|undefined{
  const between=l.pattern==='p-moving-between',[item,...r]=l.fill,prep=(between?'between':r.shift()) as Prep,t:Task={id:l.id,text:l.en,item,prep,refs:r};
  return ITEMS.includes(item)&&rightPlaces(t).length&&rightPlaces(t).length<places(item).length?t:undefined;
}
export const levelOf=(l:Line):Level|undefined=>([1,2,3] as const).find(v=>PATTERNS[v].includes(l.pattern??''));
export type Course=Record<Level,Task[]>;
export function courseOf(lines:readonly Line[]):Course{const c:Course={1:[],2:[],3:[]};for(const l of lines){const v=levelOf(l),t=v&&taskOf(l);if(t)c[v].push(t);}return c;}
/** Bir günün eşya sayısı: tek kişi 8, takımlar 10 (eşit sıra). */
export const dayLength=(teams:boolean)=>teams?10:8;
/** Her eşya bir kez ve her yer bir kez kullanılırsa bu işlerden en çok kaçı yapılabilir? (iki yanlı eşleştirme) */
function room(l:readonly Task[],taken:ReadonlySet<string>):number{
  const to=new Map<string,Set<string>>(),at=new Map<string,string>();for(const t of l){const s=to.get(t.item)??new Set<string>();rightPlaces(t,taken).forEach(p=>s.add(p.id));to.set(t.item,s);}
  const put=(i:string,seen:Set<string>):boolean=>{for(const p of to.get(i)!)if(!seen.has(p)){seen.add(p);const o=at.get(p);if(o===undefined||put(o,seen)){at.set(p,i);return true;}}return false;};
  return [...to.keys()].filter(i=>put(i,new Set())).length;
}
/**
 * Sıradaki iş. Eşyalar gün içinde bir kez gelir; doğru yeri dolmuş cümle seçilmez, böylece her işin en az bir boş doğru yeri vardır.
 * Aynı edat ve aynı mobilya arka arkaya gelmesin diye az kullanılan öne alınır. 3. seviyede işlerin yarısı "between", yarısı 2. seviyedendir.
 */
export function nextTask(c:Course,level:Level,done:readonly Task[],taken:ReadonlySet<string>,left:number,random:()=>number=Math.random):Task|undefined{
  const used=new Set(done.map(t=>t.item)),free=(l:readonly Task[],spare=0)=>l.filter(t=>!used.has(t.item)&&rightPlaces(t,taken).length>spare);
  let pool=level===3&&done.length%2===1?free(c[2]):free(c[level]);
  if(!pool.length)pool=[...free(c[level]),...level===3?free(c[2]):[]];
  if(!pool.length)return undefined;
  const count=(f:(t:Task)=>boolean)=>done.filter(f).length,last=done[done.length-1];
  const cost=(t:Task)=>count(d=>d.prep===t.prep)*2+count(d=>d.refs.some(r=>t.refs.includes(r)))*1.4+(last&&last.prep===t.prep?1.5:0)+(last&&last.refs.some(r=>t.refs.includes(r))?1.5:0)+(left>0&&t.prep==='near'?.6:0)+random()*2.2;
  // Bu işten sonra kalan işlere de eşya ve boş yer yetmeli (oyuncu doğru yerlerin hangisini seçerse seçsin).
  const all=level===3?[...c[3],...c[2]]:c[level],rest=all.filter(t=>!used.has(t.item)),sorted=pool.map(t=>({t,k:cost(t)})).sort((a,b)=>a.k-b.k).map(x=>x.t);
  return sorted.find(t=>rightPlaces(t,taken).every(s=>room(rest.filter(r=>r.item!==t.item),new Set([...taken,s.id]))>=left))??sorted[0];
}
export const points=(score:readonly Mark[],team:number)=>score.reduce((n,m)=>n+(m.team===team?(m.gold?2:1):0),0);
/** "It's under the table." — yalnız sesi kayıtlı cümleler söylenir (scripts/world/packs/moving.json). */
export const where=(s:Spot)=>`It's ${s.is}.`;
/** Doğru cevaptan sonra söylenen: yer cümlesi, istenen mobilyadan söz ediyorsa; "near" başka bir mobilyanın yanını da kabul eder. */
export const praise=(t:Task,s:Spot)=>t.refs.every(r=>s.is.includes('the '+nameOf(r)))?where(s):"That's right!";
export const nameOf=(item:string)=>item.replace('-',' ');
