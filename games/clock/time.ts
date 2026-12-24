/** Saat oyununun kuralları: ekran ve ses bilmez. Testi tests/clock.test.ts. Zamanlar gece yarısından dakika. */
import events from './events.json';
export type Kind='listen'|'find';
export type Level=1|2|3|4|5;
export interface Job{id:string;who:string;voice:string;say:string;ask:string;tr:string;verb:string;from:number;to:number;room:string;bank:string[]}
export interface Task{job:Job;at:number;kind:Kind}
export const JOBS=events as Job[];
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
export const LEVELS:{level:Level;name:string;grade:string}[]=[
  {level:1,name:"o'clock",grade:'3-4'},{level:2,name:'half past',grade:'4-5'},{level:3,name:'quarter past / to',grade:'5'},{level:4,name:'past / to',grade:'5'},{level:5,name:'mix',grade:'5'}];
/** Akrep sürüklenirken ve bırakılınca oturduğu adım */
export const step=(l:Level)=>l===1?60:l===2?30:l===3?15:5;
export const times=(j:Job,l:Level)=>{const r:number[]=[];for(let t=j.from;t<=j.to;t+=5)if(MINUTES[l].includes(t%60))r.push(t);return r;};
const pick=<T,>(a:T[],r:()=>number)=>a[Math.floor(r()*a.length)];
/** Sabahtan geceye sıralı bir gün. İlk iş dinlemedir; her üç işten biri "Look and find". */
export function day(l:Level,count=8,r:()=>number=Math.random):Task[]{
  const pool=JOBS.filter(j=>times(j,l).length),must=['wake','bed'];
  const rest=pool.filter(j=>!must.includes(j.id)).map(j=>({j,k:r()})).sort((a,b)=>a.k-b.k).map(x=>x.j).slice(0,Math.max(0,count-2));
  const jobs=pool.filter(j=>must.includes(j.id)||rest.includes(j));
  return jobs.map((job,i)=>{
    let t=times(job,l);
    // Karışık seviyede dakika türleri dengeli gelsin.
    if(l===5){const g=[[0],[30],[15,45],[5,10,20,25],[35,40,50,55]][(i+Math.floor(r()*2))%5],u=t.filter(x=>g.includes(x%60));if(u.length)t=u;}
    return{job,at:pick(t,r),kind:i>0&&i%3===2?'find':'listen'};
  });
}
export type Check='right'|'other-half'|'wrong';
export function check(set:number,task:Task):Check{const a=mod(set,DAY),b=task.at;return a===b?'right':a%720===b%720?'other-half':'wrong';}
/** Akrep ve yelkovanın tepeden saat yönünde açısı (radyan) */
export const hourAngle=(t:number)=>mod(t,720)/720*2*Math.PI;
export const minuteAngle=(t:number)=>mod(t,60)/60*2*Math.PI;
/** İşin kasabada görünme oranı: tam saatinde 1, uzaklaştıkça 0. */
export function shown(t:number,at:number,wide:number){const d=Math.abs(mod(t-at+720,DAY)-720),k=Math.min(1,Math.max(0,(wide-d)/(wide*.45)));return k*k*(3-2*k);}
export const sentence=(t:Task)=>`${t.job.say} at ${phrase(t.at)}.`;
