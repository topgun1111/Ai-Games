/** Oyunun kuralları: karakterler, kelimeler ve turlar. Ekrandan bağımsızdır. */
export type Who='boy'|'girl';export type Word='weak'|'strong'|'straight'|'curly';
export const PAIR:Record<Who,[Word,Word]>={boy:['weak','strong'],girl:['straight','curly']};
export const MAKE:Record<Word,string>={strong:'Make him strong!',weak:'Make him weak!',curly:'Make her hair curly!',straight:'Make her hair straight!'};
export const IS:Record<Word,string>={strong:'He is strong.',weak:'He is weak.',curly:'She has curly hair.',straight:'She has straight hair.'};
export const LOOK:Record<Who,string>={boy:'Look! What does he look like?',girl:'Look! What does she look like?'};
/** make: duy ve oku. gap: zıttını bul. look: bak ve cümleyi seç (tabela kapalı). listen: yalnız duy. */
export type Kind='make'|'gap'|'look'|'listen';
export type Round={who:Who;kind:Kind;from:Word;to:Word;options:string[];answer:string;hear:string};
const ORDER:[Who,Kind][]=[['boy','make'],['girl','make'],['boy','look'],['girl','gap'],['boy','gap'],['girl','look'],['boy','listen'],['girl','listen']];
const shuffle=<T>(l:T[],rnd:()=>number)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export const other=(w:Word)=>{const p=w==='weak'||w==='strong'?PAIR.boy:PAIR.girl;return p[0]===w?p[1]:p[0];};
/** Karakterlerin hâli turdan tura sürer: güçlenen çocuk, biri değiştirene kadar güçlü kalır. */
export function plan(rnd:()=>number=Math.random):Round[]{
  const now:Record<Who,Word>={boy:'weak',girl:'straight'};
  return ORDER.map(([who,kind])=>{
    const from=now[who],to=kind==='look'?from:other(from);now[who]=to;const rest=PAIR[who==='boy'?'girl':'boy'];
    const words=[to,other(to),rest[Math.floor(rnd()*2)]],say=(w:Word)=>kind==='look'?IS[w]:w;
    return{who,kind,from,to,options:shuffle(words.slice(0,kind==='look'?2:3).map(say),rnd),answer:say(to),hear:kind==='look'?LOOK[who]:kind==='gap'?IS[from]:MAKE[to]};
  });
}
