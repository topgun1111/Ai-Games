/* Freeze! kuralları: her gecede dört heykel. Çizim ve ses yoktur (testi tests/freeze.test.ts). */
export const WHO=['knight','queen','mummy','dinosaur'] as const,ACTIONS=['dancing','reading','eating','sleeping','jumping','singing'] as const;
export type Who=typeof WHO[number];export type Action=typeof ACTIONS[number];
export interface Statue{who:Who;act:Action}
export interface Night{statues:Statue[];/** Yakalanacak heykelin sırası */target:number}
/** Altın: ilk denemede; gümüş: yanlıştan sonra; none: bekçi döndü */
export type Star='gold'|'silver'|'none';
type Rnd=()=>number;
export const shuffle=<T>(l:readonly T[],r:Rnd=Math.random)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
/** Hedefin bir eşi başka iş yapar, bir başkası da aynı işi: cümlenin iki yarısı da dinlenmelidir. */
export function nights(count:number,r:Rnd=Math.random):Night[]{
  const all=shuffle(WHO.flatMap(who=>ACTIONS.map(act=>({who,act}))),r),out:Night[]=[];let last=-1;
  // Arka arkaya aynı kişi ya da aynı iş sorulmaz
  while(out.length<count){const p=out.length?out[out.length-1].statues[out[out.length-1].target]:undefined,i=Math.max(0,all.findIndex(s=>!p||s.who!==p.who&&s.act!==p.act)),t=all.splice(i,1)[0];
    const [other,third]=shuffle(WHO.filter(w=>w!==t.who),r),[a,b]=shuffle(ACTIONS.filter(x=>x!==t.act),r);
    let s=shuffle([t,{who:t.who,act:a},{who:other,act:t.act},{who:third,act:b}],r);if(s.indexOf(t)===last)s=[...s.slice(1),s[0]];last=s.indexOf(t);out.push({statues:s,target:last});}
  return out;
}
export const key=(s:Statue)=>`${s.who}-${s.act}`;
export const sentence=(s:Statue)=>`The ${s.who} is ${s.act}.`;
export const starFor=(tries:number,late:boolean):Star=>late?'none':tries?'silver':'gold';
