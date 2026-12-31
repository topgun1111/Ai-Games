/* Oyunun kuralları: çocuklar, sevdikleri, soru ve cevap, perdeler, yıldız. Çizim ve ses yok; tests/secret-friend.test.ts dener.
   Etkinlikler Free Time Club'ınkilerdir (games/free-time/activities.json): 4. sınıf 4. ünite, birkaçı 3. ünite. */
import {ACTS as ALL,type Act} from '../free-time/rules';
import type {Guest} from '../detective/rules';
export type {Act};
export const ACTS:readonly Act[]=ALL;
type Random=()=>number;
export const shuffle=<T>(l:readonly T[],r:Random=Math.random):T[]=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
/** six: 6 çocuk, 6 etkinlik; twelve: 12 çocuk, 8 etkinlik; read: twelve gibi, kartlarda resim yerine yazı */
export type Level='six'|'twelve'|'read';
export const SIZE:Record<Level,{kids:number;acts:number;rounds:number;/** Üç yıldız için en çok soru */par:number}>={six:{kids:6,acts:6,rounds:6,par:3},twelve:{kids:12,acts:8,rounds:4,par:4},read:{kids:12,acts:8,rounds:4,par:4}};
export const SHORT=2;
/* ---- cümleler ---- */
export const ask=(a:Act)=>`Do you like ${a.en}?`;
export const likes=(a:Act)=>`I like ${a.en}.`;
export const YES='Yes, I do.',NO="No, I don't.",SLOWLY='Slowly, please.',AGAIN='Can you say that again, please?',ME="It's me!",WHO='Who is it?';
/* ---- cevap bazen anlaşılmaz ---- */
/** fast: çok hızlı, "Slowly, please." ister; low: kısık, "Can you say that again, please?" ister */
export type Sound='clear'|'fast'|'low';
export const HELP:Record<'fast'|'low',string>={fast:SLOWLY,low:AGAIN};
/** Bir turun cevapları: ilk soru hep nettir, anlaşılmayan iki cevap arka arkaya gelmez, ikisi sırayla gelir. */
export class Mumbles{
  private n=0;private last=false;private next:'fast'|'low';
  constructor(private r:Random=Math.random){this.next=r()<.5?'fast':'low';}
  take():Sound{const odd=this.n++>0&&!this.last&&this.r()<.62;this.last=odd;if(!odd)return'clear';const s=this.next;this.next=s==='fast'?'low':'fast';return s;}
}
/* ---- çocuklar ---- */
export type Look=Guest|'can'|'elif';
export const isShe=(l:Look)=>l==='elif'||(l!=='can'&&l.she);
export interface Child{look:Look;likes:readonly Act[]}
const HAIR=['black','brown','red'] as const,CLOTH=['red','blue','yellow','green','orange','purple'] as const,HERS=['long','bob','curly','ponytail','plaits'] as const,HIS=['short','quiff','curly'] as const;
/** Birbirinden ayrı görünen çocuklar: Elif, Can ve kuklalar; yarısı kız. Gri saç ve sakal yoktur. */
export function looksOf(n:number,r:Random=Math.random):Look[]{
  const half=n/2-1,skins:Record<string,readonly number[]>={black:[1,2,3],brown:[0,1,2],red:[0]},cloth=shuffle([...CLOTH,...CLOTH],r);let c=0,tone=Math.floor(r()*4);
  /** Yarının saçı ve biçimi: ikisi birden aynı olmaz, kızıl en çok bir. */
  const heads=(she:boolean)=>{const out:{style:typeof HERS[number]|typeof HIS[number];hair:typeof HAIR[number]}[]=[],styles=shuffle(she?HERS:HIS,r);for(const x of shuffle(HAIR.flatMap(hair=>styles.map(style=>({style,hair}))),r))if(out.length<half&&!(x.hair==='red'&&out.some(y=>y.hair==='red'))&&out.filter(y=>y.style===x.style).length<Math.ceil(half/styles.length))out.push(x);return out;};
  const make=(she:boolean)=>heads(she).map(({style,hair},i):Guest=>{
    const s=skins[hair],skin=s[tone++%s.length],eyes=hair==='red'?'green':skin>1?'brown':(['brown','blue','green'] as const)[Math.floor(r()*3)];
    return{she,style,hair,eyes,skin,freckles:hair==='red'||(skin===0&&r()<.3),face:'',hat:i===1&&r()<.6&&style!=='plaits'?cloth[c+1]:'',scarf:'',top:r()<.35?'jumper':'t-shirt',colour:cloth[c++],glasses:i===(she?0:1),size:1,legs:i%3};});
  return shuffle<Look>([...make(true),...make(false),'elif','can'],r);
}
/** Resmi birbirine benzeyen etkinlikler aynı turda gelmez. */
export const NEAR:readonly (readonly string[])[]=[['drawing','painting','colouring books'],['listening to music','singing'],['playing board games','doing puzzles'],['playing the piano','playing the guitar'],['playing volleyball','playing football'],['watching cartoons','watching puppet shows'],['reading comics','learning English']];
const clash=(l:readonly Act[])=>NEAR.some(g=>l.filter(a=>g.includes(a.en)).length>1);
/** Turların etkinlikleri: bir oyunda her etkinlik en az bir kez gelsin diye önce gelmeyenler dağıtılır. */
export function planOf(level:Level,rounds:number,r:Random=Math.random):Act[][]{
  const k=SIZE[level].acts;for(let t=0;t<4000;t++){const pool=shuffle(ACTS,r),out:Act[][]=[];while(out.length<rounds){const l=pool.splice(0,k);if(l.length<k)l.push(...shuffle(ACTS.filter(a=>!l.includes(a)),r).slice(0,k-l.length));out.push(l);}if(!out.some(clash))return out;}
  throw Error('etkinlikler dağıtılamadı');
}
export interface Puzzle{acts:readonly Act[];kids:readonly Child[];/** Kapının arkasındaki */secret:number}
/** Her çocuk üç şey sever, ikisi aynı üçlüyü sevmez; her etkinliği seven sayısı dengelidir, böylece her soru işe yarar. */
export function puzzleOf(level:Level,acts:readonly Act[],r:Random=Math.random):Puzzle{
  const n=SIZE[level].kids,k=acts.length,all:number[][]=[];for(let a=0;a<k;a++)for(let b=a+1;b<k;b++)for(let c=b+1;c<k;c++)all.push([a,b,c]);
  for(let t=0;t<2000;t++){const count=Array<number>(k).fill(0),left=shuffle(all,r),got:number[][]=[];while(got.length<n){let best=0,low=1e9;for(let i=0;i<left.length;i++){const v=left[i].reduce((s,x)=>s+count[x]*count[x],0);if(v<low){low=v;best=i;}}const [x]=left.splice(best,1);x.forEach(i=>count[i]++);got.push(x);}
    if(Math.max(...count)-Math.min(...count)<=1){const looks=looksOf(n,r);return{acts,kids:shuffle(got,r).map((l,i)=>({look:looks[i],likes:shuffle(l,r).map(j=>acts[j])})),secret:Math.floor(r()*n)};}}
  throw Error('çocuklar dağıtılamadı');
}
/* ---- soru ve perdeler ---- */
export interface Answer{act:Act;yes:boolean}
export const answerOf=(p:Puzzle,act:Act):Answer=>({act,yes:p.kids[p.secret].likes.includes(act)});
export const fits=(c:Child,l:readonly Answer[])=>l.every(a=>c.likes.includes(a.act)===a.yes);
/** Perdesi kapanması gerekenler */
export const toClose=(p:Puzzle,open:readonly boolean[],l:readonly Answer[])=>p.kids.map((_,i)=>i).filter(i=>open[i]&&!fits(p.kids[i],l));
/** En çok bilgi veren soru: kalanları ikiye en yakın böler */
export function bestAsk(p:Puzzle,open:readonly boolean[],asked:readonly Answer[]):Act{const left=p.kids.filter((_,i)=>open[i]);return [...p.acts].filter(a=>!asked.some(x=>x.act===a)).sort((a,b)=>{const d=(x:Act)=>Math.abs(left.filter(c=>c.likes.includes(x)).length*2-left.length);return d(a)-d(b);})[0];}
/** Az soru ve az yanlış perde çok yıldız */
export const starsOf=(level:Level,questions:number,wrong:number)=>Math.max(1,3-Math.max(0,questions-SIZE[level].par)-(wrong>1?1:0));
export interface Found{child:Child;stars:number;team:0|1;questions:number}
export const points=(l:readonly Found[],team:number)=>l.filter(f=>f.team===team).length;
/** Sesle okunanlar. main: anlatıcı, öğrencinin sorusu, kapının arkası ve erkek çocuklar; second: kapı açılınca kızlar */
export const LINES:Record<'main'|'second',readonly string[]>={main:[...ACTS.map(ask),...ACTS.map(likes),YES,NO,SLOWLY,AGAIN,ME,WHO,'Well done!','Red team, your turn!','Blue team, your turn!','Red team wins!','Blue team wins!',"It's a draw!"],second:[...ACTS.map(likes),ME]};
