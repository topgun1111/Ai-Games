/** Saat oyununun kuralları: ekran ve ses bilmez. Testi tests/clock.test.ts. Zamanlar gece yarısından dakika. */
import events from './events.json';
import pack from '../../scripts/world/packs/clock.json';
/** listen: cümleyi duy, saati kur · find: işi kasabada bul · read: kurulu saati oku, seç */
export type Kind='listen'|'find'|'read';
export type Level=1|2|3|4|5;
export interface Job{id:string;who:string;voice:string;say:string;ask:string;tr:string;verb:string;from:number;to:number;room:string}
export interface Task{job:Job;at:number;kind:Kind}
/** Cümleler dünya havuzundadır (kalıp clock-<iş>); burada yalnız işin kasabadaki yeri durur. */
const lines=new Map(pack.patterns.map(p=>[p.id,p as {en:string;ask?:string}]));
export const JOBS=events.map(e=>{const p=lines.get('clock-'+e.id)!;return {...e,say:p.en.replace(/ at \{en:1\}\.$/,''),ask:p.ask!};}) as Job[];
/** Öğretmenin havuzda gizlediği kalıbın işi oynanmaz. Çok az iş kalırsa bütün liste kullanılır. */
export const visible=(jobs:Job[],hidden:ReadonlySet<string>)=>{const left=jobs.filter(j=>!hidden.has('p-clock-'+j.id));return left.length<4?jobs:left;};
export const DAY=1440;
const H='twelve one two three four five six seven eight nine ten eleven twelve'.split(' ');
export const mod=(a:number,n:number)=>((a%n)+n)%n;
/** 440 -> "twenty past seven" */
export function phrase(t:number){
  t=mod(Math.round(t/5)*5,DAY);const h=H[Math.floor(t/60)%12],n=H[Math.floor(t/60)%12+1],m=t%60;
  const near=(k:number)=>({5:'five',10:'ten',15:'quarter',20:'twenty',25:'twenty-five'} as Record<number,string>)[k];
  return m===0?`${h} o'clock`:m===30?`half past ${h}`:m<30?`${near(m)} past ${h}`:`${near(60-m)} to ${n}`;
}
export const part=(t:number)=>{t=mod(t,DAY);return t<300?'at night':t<720?'in the morning':t<1080?'in the afternoon':t<1260?'in the evening':'at night';};
/** Seviyenin izin verdiği dakikalar */
export const MINUTES:Record<Level,number[]>={1:[0],2:[30],3:[15,45],4:[5,10,20,25,35,40,50,55],5:[0,5,10,15,20,25,30,35,40,45,50,55]};
export const LEVELS:{level:Level;name:string}[]=[{level:1,name:"o'clock"},{level:2,name:'half past'},{level:3,name:'quarter past / to'},{level:4,name:'past / to'},{level:5,name:'mix'}];
/** Akrep sürüklenirken ve bırakılınca oturduğu adım */
export const step=(l:Level)=>l===1?60:l===2?30:l===3?15:5;
export const times=(j:Job,l:Level)=>{const r:number[]=[];for(let t=j.from;t<=j.to;t+=5)if(MINUTES[l].includes(t%60))r.push(t);return r;};
export const SAME_ROOM=50,GAP=15;
/** Seçilen işlere artan saatler verir. Aynı odadaki iki iş arasında en az 50 dakika bırakır; olmazsa undefined. */
function plan(jobs:Job[],l:Level,r:()=>number):number[]|undefined{
  const at:number[]=[];
  for(let i=0;i<jobs.length;i++){
    const j=jobs[i];let t=times(j,l).filter(x=>jobs.slice(0,i).every((k,n)=>x-at[n]>=(k.room===j.room?SAME_ROOM:GAP)));
    if(!t.length)return undefined;
    // Karışık seviyede dakika türleri dengeli gelsin.
    if(l===5){const g=[[0],[30],[15,45],[5,10,20,25],[35,40,50,55]][(i+Math.floor(r()*2))%5],u=t.filter(x=>g.includes(x%60));if(u.length)t=u;}
    // Sonraki işlere yer kalsın diye erken saatler biraz daha sık seçilir.
    at.push(t[Math.floor(Math.pow(r(),1.4)*t.length)]);
  }
  return at;
}
/** Sabahtan geceye sıralı bir gün. İlk görev dinlemedir; sonra dinleme, bulma ve okuma karışık gelir. */
export function day(l:Level,count=8,pool:readonly Job[]=JOBS,r:()=>number=Math.random):Task[]{
  const all=pool.filter(j=>times(j,l).length),must=all.filter(j=>j.id==='wake'||j.id==='bed');
  for(let n=Math.min(count,all.length);n>0;n--)for(let k=0;k<120;k++){
    const rest=all.filter(j=>!must.includes(j)).map(j=>({j,k:r()})).sort((a,b)=>a.k-b.k).map(x=>x.j).slice(0,Math.max(0,n-must.length));
    const jobs=[...must.slice(0,n),...rest].sort((a,b)=>a.from+a.to-b.from-b.to),at=plan(jobs,l,r);if(!at)continue;
    const kinds:Kind[]=jobs.map((_,i)=>(['listen','find','read','listen','read','find'] as const)[i%6]);
    // Şıklar meydanı kapatır: meydandaki okuma görevi, evde ya da okuldaki en yakın görevle yer değiştirir.
    kinds.forEach((x,i)=>{if(x!=='read'||jobs[i].room!=='square')return;const o=jobs.map((_,n)=>n).filter(n=>n&&kinds[n]!=='read'&&jobs[n].room!=='square').sort((p,q)=>Math.abs(p-i)-Math.abs(q-i))[0];kinds[i]=o===undefined?'listen':kinds[o];if(o!==undefined)kinds[o]='read';});
    return jobs.map((job,i)=>({job,at:at[i],kind:kinds[i]}));
  }
  return [];
}
/** Saat okuma sorusunun üç seçeneği: doğru cevap ve en sık karıştırılanlar (past/to, yanlış saat, yanlış dakika). */
export function options(at:number,l:Level,r:()=>number=Math.random):number[]{
  const h=Math.floor(at/60)*60,m=at%60,near=[h+(60-m)%60,h-60+m,h+60+m,...MINUTES[l].map(x=>h+x),...MINUTES[l].map(x=>h+60+x),h+mod(m+30,60)];
  const seen=new Set([phrase(at)]),wrong:number[]=[],first=near.slice(0,3).map(t=>({t,k:r()})).sort((a,b)=>a.k-b.k).map(x=>x.t),later=near.slice(3).map(t=>({t,k:r()})).sort((a,b)=>a.k-b.k).map(x=>x.t);
  for(const t of [...first,...later]){const p=phrase(t);if(wrong.length<2&&!seen.has(p)){seen.add(p);wrong.push(t);}}
  return [at,...wrong].map(t=>({t,k:r()})).sort((a,b)=>a.k-b.k).map(x=>x.t);
}
/** Bir görevin sonucu. team: puanı alan (tek kişilikte 0), bilinemediyse -1. gold: ilk denemede. */
export interface Mark{team:number;gold:boolean}
export const points=(marks:readonly Mark[],team:number)=>marks.reduce((n,m)=>n+(m.team===team?(m.gold?2:1):0),0);
export type Check='right'|'other-half'|'wrong';
export function check(set:number,task:Task):Check{const a=mod(set,DAY),b=task.at;return a===b?'right':a%720===b%720?'other-half':'wrong';}
/** Akrep ve yelkovanın tepeden saat yönünde açısı (radyan) */
export const hourAngle=(t:number)=>mod(t,720)/720*2*Math.PI;
export const minuteAngle=(t:number)=>mod(t,60)/60*2*Math.PI;
/** İşin kasabada görünme oranı: tam saatinde 1, uzaklaştıkça 0. */
export function shown(t:number,at:number,wide:number){const d=Math.abs(mod(t-at+720,DAY)-720),k=Math.min(1,Math.max(0,(wide-d)/(wide*.45)));return k*k*(3-2*k);}
/** Komşu işler üst üste görünmesin (aynı kişi iki yerde olmasın): pencere en yakın işe uzaklığın yarısını geçmez. */
export const reach=(at:number,all:readonly number[],most:number)=>Math.min(most,...all.filter(x=>x!==at).map(x=>Math.abs(x-at)/2));
export const sentence=(t:Task)=>`${t.job.say} at ${phrase(t.at)}.`;
