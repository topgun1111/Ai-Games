/* Freeze! kuralları: her gecede dört heykel. Çizim ve ses yoktur (testi tests/freeze.test.ts). */
export const WHO=['knight','queen','mummy','dinosaur','pirate','robot'] as const,ACTIONS=['dancing','reading','eating','sleeping','jumping','singing','painting','cooking'] as const;
export type Who=typeof WHO[number];export type Action=typeof ACTIONS[number];
/** Havuzdaki fiillerin kimlikleri: öğretmenin gizlediği kelime oyundan da düşer. */
export const VERB:Record<Action,string>={dancing:'dance',reading:'read',eating:'eat',sleeping:'sleep',jumping:'jump',singing:'sing',painting:'paint',cooking:'cook'};
export type Level=1|2|3;
export const LEVELS=[{level:1,name:'Easy',note:'is dancing'},{level:2,name:'Medium',note:"isn't dancing"},{level:3,name:'Hard',note:'was dancing'}] as const;
export interface Statue{who:Who;act:Action}
/** is: yapan, not: yapmayan eşi, was: heykeller donduktan sonra hatırlanan */
export type Form='is'|'not'|'was';
export interface Night{statues:Statue[];/** Yakalanacak heykelin sırası */target:number;form:Form;/** Cümlede geçen kişi ve iş; "isn't" cümlesinde iş, öteki eşin yaptığıdır */said:Statue}
/** Altın 2 puan: ilk denemede; gümüş 1: yanlıştan sonra; none: bekçi döndü ya da iki takım da bilemedi */
export type Star='gold'|'silver'|'none';
export interface Mark{star:Star;team:0|1}
type Rnd=()=>number;
export const shuffle=<T>(l:readonly T[],r:Rnd=Math.random)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export const roundLength=(teams:boolean)=>teams?10:8;
/** Kişiden iki tane vardır, söylenen işi yapan da iki kişidir: cümlenin iki yarısı da dinlenmelidir. */
export function nights(level:Level,count:number,r:Rnd=Math.random,who:readonly Who[]=WHO,acts:readonly Action[]=ACTIONS):Night[]{
  const pool=()=>shuffle(who.flatMap(w=>acts.map(act=>({who:w,act}))),r),forms=shuffle(Array.from({length:count},(_,i):Form=>level===3?'was':level===2&&i%2===0?'not':'is'),r),out:Night[]=[];let all=pool(),last=-1;
  while(out.length<count){
    if(!all.length)all=pool();const p=out[out.length-1]?.said,i=Math.max(0,all.findIndex(s=>!p||s.who!==p.who&&s.act!==p.act)),said=all.splice(i,1)[0],form=forms[out.length];
    const [other,third]=shuffle(who.filter(w=>w!==said.who),r),[a,b]=shuffle(acts.filter(x=>x!==said.act),r),twin={who:said.who,act:a},doer={...said},t=form==='not'?twin:doer;
    let s=shuffle<Statue>([doer,twin,{who:other,act:said.act},{who:third,act:b}],r);if(s.indexOf(t)===last)s=[...s.slice(1),s[0]];last=s.indexOf(t);out.push({statues:s,target:last,form,said});
  }
  return out;
}
export const key=(s:Statue,f:Form='is')=>`${s.who}-${s.act}${f==='is'?'':'-'+f}`;
export const sentence=(s:Statue,f:Form='is')=>`The ${s.who} ${f==='not'?"isn't":f} ${s.act}.`;
export const points=(m:readonly Mark[],team:number)=>m.reduce((n,x)=>n+(x.team===team?x.star==='gold'?2:x.star==='silver'?1:0:0),0);
