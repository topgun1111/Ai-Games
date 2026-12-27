/* Oyunun kuralları: cümleden çanta tarifi, bandın dizilişi, sıradaki yolcu, hız, puan. Çizim ve ses yok; tests/luggage.test.ts dener. */
export type Level=1|2|3;
export type Thing='suitcase'|'backpack'|'bag'|'box';
export type Colour='red'|'blue'|'yellow'|'green'|'orange'|'purple'|'pink'|'black';
export type Size='big'|'small';
export type Shape='star'|'heart'|'flower';
export interface Mark{shape:Shape;colour:'yellow'|'white'|'pink'}
export interface Bag{thing:Thing;colour:Colour;size:Size;mark?:Mark}
/** Cümlenin söyledikleri; söylenmeyen alan boştur. not: "It isn't red." */
export interface Want{thing?:Thing;colour:Colour;size?:Size;mark?:Mark;not?:Colour}
/** Havuzdan gelen bir cümle (engine/world-bank.ts PoolLine'ın kullanılan kısmı) */
export interface Line{id:string;en:string;pattern?:string;fill:string[]}
export interface Task{id:string;text:string;want:Want}
export interface Score{/** 0 kırmızı ya da tek kişi, 1 mavi, -1 kimse */team:number;gold:boolean}
export const THINGS:readonly Thing[]=['suitcase','backpack','bag','box'];
export const COLOURS:readonly Colour[]=['red','blue','yellow','green','orange','purple','pink','black'];
export const SHAPES:readonly Shape[]=['star','heart','flower'];
export const MARKS=['yellow','white','pink'] as const;
/** Büyük ve küçük arasındaki oran; konuşmada big/small dendiği için gözle hemen ayrılır. */
export const RATIO=1.68;
export const PATTERNS:Record<Level,readonly string[]>={1:['p-luggage-colour'],2:['p-luggage-size'],3:['p-luggage-with','p-luggage-not']};
export const LEVELS:readonly {level:Level;name:string;note:string}[]=[{level:1,name:'Level 1',note:'colours'},{level:2,name:'Level 2',note:'big and small'},{level:3,name:'Level 3',note:'stars, hearts, flowers'}];
const has=<T extends string>(l:readonly T[],v:string):v is T=>(l as readonly string[]).includes(v);
/** Cümlenin boşluklarını çanta tarifine çevirir; oyunun resmi olmayan cümle undefined. */
export function taskOf(l:Line):Task|undefined{
  const f=l.fill,size=(v:string):v is Size=>v==='big'||v==='small',t=(want:Want):Task=>({id:l.id,text:l.en,want});
  if(l.pattern==='p-luggage-colour'){const [a,c]=f;return has(THINGS,a)&&has(COLOURS,c)?t({thing:a,colour:c}):undefined;}
  if(l.pattern==='p-luggage-size'){const [a,s,c]=f;return has(THINGS,a)&&size(s)&&has(COLOURS,c)?t({thing:a,size:s,colour:c}):undefined;}
  if(l.pattern==='p-luggage-with'){const [s,c,a,m,h]=f;return size(s)&&has(COLOURS,c)&&has(THINGS,a)&&a!=='box'&&has(MARKS,m)&&has(SHAPES,h)?t({thing:a,size:s,colour:c,mark:{shape:h,colour:m}}):undefined;}
  if(l.pattern==='p-luggage-not'){const [n,s,c]=f;return has(COLOURS,n)&&size(s)&&has(COLOURS,c)&&n!==c?t({not:n,size:s,colour:c}):undefined;}
  return undefined;
}
export type Course=Record<Level,Task[]>;
export const levelOf=(l:Line):Level|undefined=>([1,2,3] as const).find(v=>PATTERNS[v].includes(l.pattern??''));
export function courseOf(lines:readonly Line[]):Course{const c:Course={1:[],2:[],3:[]};for(const l of lines){const v=levelOf(l),t=v&&taskOf(l);if(t)c[v].push(t);}return c;}
/** Bavul ve sırt çantası da bir "bag" sayılır; kutu sayılmaz. Oyun "That's my bag!" cümlesini bu yüzden kutuya söyletmez. */
export const isBag=(t:Thing)=>t!=='box';
const sameThing=(want:Thing,t:Thing)=>want===t||want==='bag'&&isBag(t);
const sameMark=(a?:Mark,b?:Mark)=>a?.shape===b?.shape&&a?.colour===b?.colour;
/** Cümle bu çanta için doğru mu? Bantta her zaman tam bir tane doğru vardır. */
export const fits=(w:Want,b:Bag)=>w.colour===b.colour&&w.not!==b.colour&&(!w.size||w.size===b.size)&&(!w.thing||sameThing(w.thing,b.thing))&&(!w.mark||sameMark(w.mark,b.mark));
export const same=(a:Bag,b:Bag)=>a.thing===b.thing&&a.colour===b.colour&&a.size===b.size&&sameMark(a.mark,b.mark);
/** İki çanta kaç özellikte ayrılır (desenin rengi ve şekli ayrı sayılır) */
export const differ=(a:Bag,b:Bag)=>+(a.thing!==b.thing)+ +(a.colour!==b.colour)+ +(a.size!==b.size)+ +(a.mark?.shape!==b.mark?.shape)+ +(a.mark?.colour!==b.mark?.colour);
/** Banttaki eşya sayısı */
export const COUNT:Record<Level,number>={1:7,2:8,3:9};
export function shuffle<T>(l:readonly T[],random:()=>number):T[]{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
const pick=<T>(l:readonly T[],random:()=>number)=>l[Math.floor(random()*l.length)];
/**
 * Bir yolcu için bant: 0. sıradaki doğru çantadır, ötekiler ona çok benzer ama cümlenin bir sözüne uymaz.
 * Her söz için en az bir yakın yanlış vardır (yalnız o özelliği farklı), böylece cümledeki her kelime işe yarar.
 */
export function compose(t:Task,level:Level,random:()=>number=Math.random):Bag[]{
  const w=t.want,n=COUNT[level],marked=level===3,mark=(c:Colour):Mark=>({shape:pick(SHAPES,random),colour:pick(MARKS.filter(m=>m!==c),random)});
  const right:Bag={thing:w.thing??pick(THINGS.filter(isBag),random),colour:w.colour,size:w.size??'big'};if(marked)right.mark=w.mark??mark(w.colour);
  const out=[right],add=(b:Bag)=>{if(marked&&!isBag(b.thing))delete b.mark;if(out.length<n&&!fits(w,b)&&!out.some(o=>same(o,b)))out.push(b);};
  const otherColours=()=>shuffle(COLOURS.filter(c=>c!==w.colour),random),otherThings=()=>shuffle(THINGS.filter(x=>x!==right.thing&&!(w.thing==='bag'&&isBag(x))),random),flip:Size=right.size==='big'?'small':'big';
  // Yalnız bir özelliği farklı olanlar
  if(w.not){for(const x of shuffle(THINGS.filter(isBag),random).slice(0,2))add({...right,thing:x,colour:w.not});}
  if(w.mark){add({...right,mark:{shape:w.mark.shape,colour:pick(MARKS.filter(c=>c!==w.mark!.colour),random)}});add({...right,mark:{colour:w.mark.colour,shape:pick(SHAPES.filter(s=>s!==w.mark!.shape),random)}});}
  if(w.size)add({...right,size:flip});
  if(w.thing)for(const x of otherThings().slice(0,level===1?2:1))add({...right,thing:x});
  for(const c of otherColours().slice(0,level===1?2:1))add({...right,colour:c});
  if(!w.thing&&w.size)add({...right,size:flip,thing:pick(THINGS.filter(x=>x!==right.thing&&isBag(x)),random)});
  // Kalan yerler: renk renk, birbirinden farklı eşyalar
  for(let i=0;out.length<n&&i<400;i++){
    const used=out.map(o=>o.colour),cs=shuffle(COLOURS,random).sort((a,b)=>used.filter(u=>u===a).length-used.filter(u=>u===b).length),b:Bag={thing:pick(THINGS,random),colour:cs[i%4],size:level===1?'big':pick(['big','small'] as const,random)};if(marked&&isBag(b.thing))b.mark=mark(b.colour);add(b);
  }
  return out;
}
/** Cümledeki sözlerden bu çantaya uymayanlar, cümlede geçtiği biçimiyle (stars gibi); yanlıştan sonra vurgulanır. */
export function wrongWords(w:Want,b:Bag):string[]{
  const out:string[]=[];if(w.size&&w.size!==b.size)out.push(w.size);if(w.not===b.colour)out.push(w.not);if(w.colour!==b.colour)out.push(w.colour);if(w.thing&&!sameThing(w.thing,b.thing))out.push(w.thing);
  if(w.mark){if(w.mark.colour!==b.mark?.colour)out.push(w.mark.colour);if(w.mark.shape!==b.mark?.shape)out.push(w.mark.shape+'s');}return out;
}
/** Doğru cevaptan sonra renkli yazılan sözler */
export const keyWords=(w:Want):string[]=>[w.size,w.colour,w.thing,w.mark?.colour,w.mark&&w.mark.shape+'s'].filter((x):x is string=>!!x);
/** Cümle parçaları: vurgulanacak sözler ayrı parçadır. Aynı söz iki kez geçerse (a yellow bag with yellow stars) desenin rengi sonuncusudur. */
export function parts(text:string,words:readonly string[],lastOf:readonly string[]=[]):{t:string;on:boolean}[]{
  const all=text.split(/([A-Za-z']+)/),hit=new Set<number>();for(const w of words){const at=all.flatMap((t,i)=>t===w?[i]:[]);const i=lastOf.includes(w)?at.at(-1):at[0];if(i!==undefined)hit.add(i);}
  return all.map((t,i)=>({t,on:hit.has(i)})).filter(p=>p.t!=='');
}
/** Bandın üstündeki uzaklık: u=0 soldaki perde, len sağdaki perde; sonra gizli yoldan başa döner. */
export const HIDDEN=3.6;
export const loopOf=(len:number,n:number)=>Math.max(len+HIDDEN,n*3.3);
export const wrap=(u:number,len:number,loop:number)=>{const lo=-(loop-len)/2;return lo+(((u-lo)%loop)+loop)%loop;};
/** Tek kişi 8, iki takım 10 yolcuya yardım eder. */
export const roundLength=(teams:boolean)=>teams?10:8;
/** 3. seviyede her üçüncü cümle "It isn't red. It's small and blue." türündendir. */
export function nextTask(c:Course,level:Level,done:readonly Task[],random:()=>number=Math.random):Task|undefined{
  const used=new Set(done.map(t=>t.id)),free=c[level].filter(t=>!used.has(t.id)),not=done.length%3===2;let pool=level===3?free.filter(t=>!!t.want.not===not):free;if(!pool.length)pool=free;if(!pool.length)pool=c[level];
  const last=done.slice(-2),count=(f:(t:Task)=>boolean)=>done.filter(f).length;
  const cost=(t:Task)=>count(d=>d.want.colour===t.want.colour)*2+(t.want.thing?count(d=>d.want.thing===t.want.thing)*1.2:0)+(t.want.size?count(d=>d.want.size===t.want.size)*.4:0)+(last.some(d=>d.want.colour===t.want.colour)?3:0)+random()*1.5;
  return pool.map(t=>({t,k:cost(t)})).sort((a,b)=>a.k-b.k)[0]?.t;
}
export const points=(score:readonly Score[],team:number)=>score.reduce((n,m)=>n+(m.team===team?(m.gold?2:1):0),0);
/** Bandın hızı (1: sakin). Arka arkaya ilk denemede doğrularla biraz hızlanır, yanlıştan sonra yavaşlar. */
export const speedOf=(streak:number,tries:number)=>tries?.7:1+Math.min(6,streak)*.11;
/** Yolcunun söyledikleri; hepsi havuzda ya da ortak ses paketlerinde kayıtlıdır. */
export const greeting=(w:Want,turn:number)=>w.thing==='suitcase'&&turn%2===0?'Excuse me! Where is my suitcase?':w.thing==='box'?'Can you help me, please?':"I can't find my bag!";
export const thanks=(b:Bag)=>isBag(b.thing)?"That's my bag! Thank you!":'Thank you for your help!';
export const nope=(w:Want)=>w.thing==='box'?'Not quite. Try again!':"That isn't my bag.";
export const SAY=['Welcome to the airport!','Have a good trip!','Excuse me! Where is my suitcase?','Can you help me, please?',"I can't find my bag!","That's my bag! Thank you!",'Thank you for your help!','Not quite. Try again!',"That isn't my bag.",'Red team, your turn!','Blue team, your turn!','Red team wins!','Blue team wins!',"It's a draw!"] as const;
