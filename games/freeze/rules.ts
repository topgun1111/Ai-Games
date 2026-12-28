/* Freeze! kuralları: her gecede dört heykel, dört salon. Çizim ve ses yoktur (testi tests/freeze.test.ts). */
export const WHO=['knight','queen','mummy','dinosaur','pirate','robot'] as const,ACTIONS=['dancing','reading','eating','sleeping','jumping','singing','painting','cooking'] as const;
/** Salon 2-4: 4. sınıf Free Time ünitesinin etkinlikleri. Sıra resim sayfasındaki satırdır (scripts/art/freeze/free_time.py). */
const TOYS=['drawing','colouring','comics','cartoons','english','chess','marbles','puzzles'] as const,SPORTS=['football','tabletennis','volleyball','swimming','cycling','skateboarding','karate','skipping'] as const,GARDEN=['kite','fishing','camping','origami','hiding','music','piano','guitar'] as const;
export type Who=typeof WHO[number];export type Action=typeof ACTIONS[number]|typeof TOYS[number]|typeof SPORTS[number]|typeof GARDEN[number];
export interface Hall{id:number;name:string;acts:readonly Action[]}
export const HALLS:readonly Hall[]=[{id:1,name:'Main Hall',acts:ACTIONS},{id:2,name:'Toy Room',acts:TOYS},{id:3,name:'Sports Hall',acts:SPORTS},{id:4,name:'Garden Hall',acts:GARDEN}];
/** Havuzdaki fiillerin kimlikleri: öğretmenin gizlediği kelime oyundan da düşer. */
export const VERB:Record<Action,string>={dancing:'dance',reading:'read',eating:'eat',sleeping:'sleep',jumping:'jump',singing:'sing',painting:'paint',cooking:'cook',
  drawing:'draw',colouring:'colouring-book',comics:'read-comics',cartoons:'watch-cartoons',english:'learn-english',chess:'play-chess',marbles:'play-with-marbles',puzzles:'puzzle',
  football:'play-football',tabletennis:'play-table-tennis',volleyball:'play-volleyball',swimming:'swim',cycling:'ride-a-bike',skateboarding:'skateboard',karate:'karate',skipping:'skip-rope',
  kite:'fly-a-kite',fishing:'go-fishing',camping:'go-camping',origami:'origami',hiding:'play-hide-and-seek',music:'listen-to-music',piano:'play-the-piano',guitar:'play-the-guitar'};
/** Cümledeki söylenişi; yazılmayanlar kendi adıdır. */
const SAY:Partial<Record<Action,string>>={colouring:'colouring books',comics:'reading comics',cartoons:'watching cartoons',english:'learning English',chess:'playing chess',marbles:'playing with marbles',puzzles:'doing puzzles',football:'playing football',tabletennis:'playing table tennis',volleyball:'playing volleyball',cycling:'riding a bike',karate:'doing karate',skipping:'skipping rope',kite:'flying a kite',origami:'doing origami',hiding:'playing hide and seek',music:'listening to music',piano:'playing the piano',guitar:'playing the guitar'};
export const phrase=(a:Action)=>SAY[a]??a;
/** Birbirine benzeyenler aynı gecede yan yana gelmez. */
const ALIKE:readonly (readonly Action[])[]=[['drawing','colouring','comics']];
const alike=(a:Action,b:Action)=>ALIKE.some(g=>g.includes(a)&&g.includes(b));
export type Level=1|2|3;
export const LEVELS=[{level:1,name:'Easy',note:'is dancing'},{level:2,name:'Medium',note:"isn't dancing"},{level:3,name:'Hard',note:'was dancing'}] as const;
export interface Statue{who:Who;act:Action}
/** is: yapan, not: yapmayan eşi, was: heykeller donduktan sonra hatırlanan; are ve were: salonun son gecesinde aynı işi yapan iki heykel */
export type Form='is'|'not'|'was'|'are'|'were';
export const past=(f:Form)=>f==='was'||f==='were';
export interface Night{statues:Statue[];/** Yakalanacak heykellerin sırası; "are" ve "were" gecesinde iki tane */targets:number[];form:Form;/** Cümlede geçen kişi ve iş; "isn't" cümlesinde iş, öteki eşin yaptığıdır */said:Statue}
/** Altın 2 puan: ilk denemede; gümüş 1: yanlıştan sonra; none: bekçi döndü ya da iki takım da bilemedi */
export type Star='gold'|'silver'|'none';
export interface Mark{star:Star;team:0|1}
type Rnd=()=>number;
export const shuffle=<T>(l:readonly T[],r:Rnd=Math.random)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
/** Bir salondaki gece sayısı; bütün oyun dört salondur. */
export const roundLength=(teams:boolean)=>teams?10:8;
/** Kişiden iki tane vardır, söylenen işi yapan da iki kişidir: cümlenin iki yarısı da dinlenmelidir. pair: son gece iki heykel birden aranır. */
export function nights(level:Level,count:number,r:Rnd=Math.random,who:readonly Who[]=WHO,acts:readonly Action[]=ACTIONS,pair=false):Night[]{
  const pool=()=>shuffle(who.flatMap(w=>acts.map(act=>({who:w,act}))),r),single=pair?count-1:count,forms=shuffle(Array.from({length:single},(_,i):Form=>level===3?'was':level===2&&i%2===0?'not':'is'),r),out:Night[]=[];let all=pool(),last=-1;if(pair)forms.push(level===3?'were':'are');
  while(out.length<count){
    if(!all.length)all=pool();const p=out[out.length-1]?.said,i=Math.max(0,all.findIndex(s=>!p||s.who!==p.who&&s.act!==p.act)),said=all.splice(i,1)[0],form=forms[out.length];
    const rest=acts.filter(x=>x!==said.act),clear=rest.filter(x=>!alike(x,said.act)),[other,third]=shuffle(who.filter(w=>w!==said.who),r),[a,b]=shuffle(clear.length>1?clear:rest,r),twin={who:said.who,act:a},doer={...said},mate={who:other,act:said.act},t=form==='not'?twin:doer;
    let s=shuffle<Statue>([doer,twin,mate,{who:third,act:b}],r);if(s.indexOf(t)===last)s=[...s.slice(1),s[0]];last=s.indexOf(t);out.push({statues:s,targets:form==='are'||form==='were'?[last,s.indexOf(mate)]:[last],form,said});
  }
  return out;
}
export const key=(s:Statue,f:Form='is')=>f==='are'||f==='were'?`two-${s.act}-${f}`:`${s.who}-${s.act}${f==='is'?'':'-'+f}`;
export const sentence=(s:Statue,f:Form='is')=>f==='are'||f==='were'?`Two statues ${f} ${phrase(s.act)}.`:`The ${s.who} ${f==='not'?"isn't":f} ${phrase(s.act)}.`;
export const points=(m:readonly Mark[],team:number)=>m.reduce((n,x)=>n+(x.team===team?x.star==='gold'?2:x.star==='silver'?1:0:0),0);
