/** Oyunun bütün kuralları. Ekran, ses ve zaman bilmez; testi tests/wheel.test.ts. */
import {distractors,shuffled,type BankSentence,type BankUnit,type BankWord} from '../../engine/bank';
import {pictureOf} from '../../engine/pictures';
import {alike,sameSound} from './alike';

type Rng=()=>number;
// ---- Çark: sıra, img/disc.webp üzerindeki dilimlerin saat yönündeki sırasıdır; değişirse resim de değişmelidir. ----
export type Slice={kind:'points';points:number;weight:number}|{kind:'bonus'|'bankrupt'|'lose';weight:number};
const pts=(points:number,weight=1):Slice=>({kind:'points',points,weight});
export const SLICES:Slice[]=[pts(700),pts(750),pts(400),pts(1000,1.3),pts(500),{kind:'lose',weight:.7},pts(600),pts(650),pts(550),{kind:'bonus',weight:1},
  pts(800),pts(2000,1.3),pts(250),pts(1500,1.3),{kind:'bankrupt',weight:.7},pts(10000,1.3),pts(900,1.3),{kind:'bonus',weight:1},pts(200),pts(300)];
export const ARC=2*Math.PI/SLICES.length;
/** Puanı olmayan takıma BONUS ve BANKRUPT gelmez: ikisinin de anlamı olmazdı. */
export function pickSlice(score:number,random:Rng=Math.random):number{
  const w=SLICES.map(s=>score===0&&(s.kind==='bonus'||s.kind==='bankrupt')?0:s.weight);
  let r=random()*w.reduce((a,b)=>a+b,0);
  for(let i=0;i<w.length;i++){r-=w[i];if(w[i]&&r<=0)return i;}
  return 0;
}
const norm=(a:number)=>((a%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
/** İbre alttadır. i dilimi alta gelecek açı; off dilimin içindeki yer (-.5 ile .5 arası). */
export const angleOf=(i:number,off=0)=>norm(Math.PI-(i+.5+off)*ARC);
export const sliceAt=(angle:number)=>Math.floor(norm(Math.PI-angle)/ARC)%SLICES.length;

// ---- Oyun ----
export type Outcome={kind:'question';points:number}|{kind:'bonus';before:number}|{kind:'bankrupt';before:number}|{kind:'lose'};
/** Tek kişilik oyun: 3 can, en çok 20 çevirme. */
export const SOLO={hearts:3,turns:20};
export class Game{
  turn=0;readonly scores:number[];readonly right:number[];readonly left:number[];pending=0;
  /** Oyun boyunca ulaşılan en yüksek puan: BANKRUPT rekoru silmez. */ top=0;
  /** hearts: yalnız tek kişilik oyunda; 0 verilirse can yoktur (takım oyunu). */
  readonly solo:boolean;
  constructor(readonly teams:number,readonly rounds:number,public hearts=0){this.solo=hearts>0;this.scores=Array(teams).fill(0);this.right=Array(teams).fill(0);this.left=Array(teams).fill(rounds);}
  get done(){return this.solo&&this.hearts===0||this.left.every(n=>n===0);}
  get round(){return Math.min(this.rounds,this.rounds-this.left[this.turn]+1);}
  /** Çark durdu. BONUS puanı ikiye katlar ve aynı takım yeniden çevirir; BANKRUPT ve LOSE A TURN hakkı bitirir. */
  land(i:number):Outcome{
    const s=SLICES[i],t=this.turn,before=this.scores[t];
    if(s.kind==='points'){this.pending=s.points;return {kind:'question',points:s.points};}
    if(s.kind==='bonus'){this.scores[t]*=2;this.top=Math.max(this.top,this.scores[t]);return {kind:'bonus',before};}
    this.left[t]--;if(s.kind==='bankrupt'){this.scores[t]=0;return {kind:'bankrupt',before};}
    if(this.solo)this.hearts--;
    return {kind:'lose'};
  }
  answer(ok:boolean){
    const t=this.turn;if(ok){this.scores[t]+=this.pending;this.right[t]++;this.top=Math.max(this.top,this.scores[t]);}else if(this.solo)this.hearts--;
    this.pending=0;this.left[t]--;
  }
  /** Sırayı hakkı kalan sonraki takıma verir. */
  next(){for(let i=1;i<=this.teams;i++){const t=(this.turn+i)%this.teams;if(this.left[t]>0){this.turn=t;return;}}}
  /** Birinciden sonuncuya takımlar; eşit puan aynı sırayı alır. */
  get ranking(){return this.scores.map((score,team)=>({team,score,place:1+this.scores.filter(x=>x>score).length})).sort((a,b)=>b.score-a.score);}
}

// ---- Sorular: hepsi İngilizce ----
export type Mode='mix'|'pictures'|'listening'|'sentences';
/** picture: resim -> kelime. listen: ses -> resim ya da kelime. find: kelime -> resim. gap: cümledeki boşluk (resim ipucu). reply: soruya cevap. */
export type Kind='picture'|'listen'|'find'|'gap'|'reply';
export interface Option {text?:string;picture?:string}
export interface Quiz {id:string;kind:Kind;ask:string;text?:string;picture?:string;
  /** Soru açılınca okunur. */ voice?:string;voiceWho?:'main'|'second';
  /** Cevaptan sonra okunur. */ say:string;sayWho?:'main'|'second';options:Option[];answer:number;word?:BankWord;sentence?:BankSentence}

const OPTIONS=4,LEAST=3,curly=(s:string)=>s.replace(/'/g,'’');
const short=(w:BankWord)=>w.en.length<=28;
/** Yanlış seçenekler: aynı gruptan başlar; benzer resimli, eş anlamlı, iç içe geçen kelimeler elenir. */
/** Kişiye göre değişen ya da resme "uymuyor" denemeyecek kelimeler; resimli soruda yanlış seçenek olamaz. */
const VAGUE=new Set('handsome|beautiful|pretty|ugly|nice|good|bad|well|average|ordinary|usual|special|specific|general|fancy|trendy|different|fun|amazing|magical|delicious|tasty|cool|perfect|great job|have|want|need|like|today|now|hobby|member|everyday|daily|place|site|peaceful|calm|traditional|local|best|brand-new|quality|outfit|word|job|country|nationality|including|view|social|experience|usual|climate|wild|mammal|my|your|his|her|mine|yours|hers|own|wear|some|any|every|take|stay|easily|careful|carefully|role|task|fresh|contain|involve|at present|maybe|prepare|attend|visit|site|everyday|bright|opportunity|attention|rule|usually|together|kind|clever|brave|shy|funny|cute|cheap|expensive|noisy|clean|dirty|our|their|ours|theirs|salty|sour|spicy|early|late|on time|pass|share|celebrate|love|idea|customer|play|wait|striped|spotted|loose|tight|heavy|light|capital|siblings|documentary'.split('|'));
function wrong(w:BankWord,pool:readonly BankWord[],o:{pictures?:boolean;sound?:boolean;shown?:boolean},random:Rng):BankWord[]{
  // Bütün üniteler seçilince yüzlerce kelime olur; eski tahta için aynı grup ve rastgele birkaç kelime yeter.
  const near=pool.length>90?[...new Set([...pool.filter(x=>x.group===w.group),...Array.from({length:45},()=>pool[Math.floor(random()*pool.length)])])]:pool;
  const ok=near.filter(x=>x.id!==w.id&&short(x)&&!alike(x.en,w.en)&&!(o.shown&&VAGUE.has(x.en.toLowerCase()))&&!(w.alt??[]).some(a=>alike(x.en,a))&&!(pictureOf(x)&&pictureOf(x)===pictureOf(w))&&(!o.pictures||pictureOf(x))&&(!o.sound||!sameSound(x.en,w.en)));
  const out:BankWord[]=[];
  // distractors eş anlamlıları Türkçe karşılıktan da eler; seçenekler birbirine de benzemesin.
  for(const x of distractors(w,ok,ok.length,random)){if(out.length>=OPTIONS-1)break;if(!out.some(y=>alike(x.en,y.en)||sameSound(x.en,y.en)||(pictureOf(x)&&pictureOf(x)===pictureOf(y))))out.push(x);}
  return out;
}
const mix=<T,>(right:T,others:T[],random:Rng)=>{const all=shuffled([right,...others],random);return {all,answer:all.indexOf(right)};};
export function wordQuiz(w:BankWord,kind:'picture'|'listen'|'find',pool:readonly BankWord[],random:Rng=Math.random):Quiz|null{
  const pic=pictureOf(w);if(kind!=='listen'&&!pic||!short(w))return null;
  let pictures=kind==='find'||kind==='listen'&&!!pic&&random()<.55,others=wrong(w,pool,{pictures,sound:kind==='listen',shown:kind!=='listen'},random);
  if(others.length<LEAST-1&&kind==='listen'&&pictures){pictures=false;others=wrong(w,pool,{sound:true},random);}
  if(others.length<LEAST-1)return null;
  const {all,answer}=mix(w,others,random),options=all.map(x=>pictures?{picture:pictureOf(x)!}:{text:curly(x.en)});
  const base={id:w.id,kind,say:w.en,options,answer,word:w};
  if(kind==='picture')return {...base,ask:'Which word is it?',picture:pic};
  if(kind==='find')return {...base,ask:'Find the picture.',text:curly(w.en)};
  return {...base,ask:pictures?'Listen and find the picture.':'Listen and choose the word.',voice:w.en};
}
const escape=(s:string)=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
/** Cümlede geçen kelimeler, uzundan kısaya: "pencil case" varken "pencil" boşluk olmaz. */
export function gapsIn(s:BankSentence,pool:readonly BankWord[]):BankWord[]{
  return pool.filter(w=>pictureOf(w)&&w.type!=='number'&&w.en.length>2&&new RegExp(`(^|[^\\p{L}'’-])${escape(w.en)}(?![\\p{L}'’-])`,'iu').test(s.en)).sort((a,b)=>b.en.length-a.en.length)
    .filter((w,i,all)=>!all.slice(0,i).some(x=>x.en.toLowerCase().includes(w.en.toLowerCase())));
}
/** Resim ipucu olmadan "She is in the ___" gibi cümlelerin çok doğru cevabı olur; bu yüzden boşluk hep resimli sorulur. */
export function gapQuiz(s:BankSentence,pool:readonly BankWord[],random:Rng=Math.random):Quiz|null{
  for(const w of shuffled(gapsIn(s,pool),random)){
    const others=wrong(w,pool.filter(x=>x.type===w.type),{shown:true},random);if(others.length<LEAST-1)continue;
    const at=new RegExp(`(^|[^\\p{L}'’-])(${escape(w.en)})(?![\\p{L}'’-])`,'iu').exec(s.en)!,from=at.index+at[1].length,first=from===0;
    const show=(x:string)=>curly(first?x[0].toUpperCase()+x.slice(1):x),{all,answer}=mix(w,others,random);
    const text=s.en.slice(0,from)+'_____'+s.en.slice(from+w.en.length);
    if(new RegExp(`(^|[^\\p{L}])${escape(w.en)}(?![\\p{L}])`,'iu').test(text))continue; // kelime cümlede iki kez geçiyorsa cevabı verir
    return {id:s.id,kind:'gap',ask:'Complete the sentence.',text:curly(text),picture:pictureOf(w),say:s.en,options:all.map(x=>({text:show(x.en)})),answer,sentence:s,word:w};
  }
  return null;
}
/**
 * Soru ile cevap ancak cevabın türü belliyse eşleşir; yanlış seçenekler başka türden gelir, iki doğru çıkmaz.
 * (Aynı yaklaşım: games/school-life/course.ts)
 */
const KINDS:[string,RegExp,RegExp][]=[
  ['name',/^what('s| is) your name\b/i,/^(My name is|I'm|I am) \p{Lu}\p{L}+\.?$/u],
  ['fine',/^how are you\b/i,/^i('m| am) (fine|good|great|very well|well|ok)\b/i],
  ['day',/^what day\b/i,/\b(mon|tues|wednes|thurs|fri|satur|sun)day\b/i],
  ['time',/^what time\b/i,/o'clock|\bhalf past\b|\bquarter\b/i],
  ['colour',/^what colou?r\b/i,/\b(red|blue|green|yellow|orange|purple|pink|black|white|brown|gr[ae]y)\b/i],
  ['age',/^how old\b/i,/^(I'm|He's|She's|I am|He is|She is) (\d+|\p{Ll}+(-\p{Ll}+)?)( years old)?\.?$/u],
  ['count',/^how many\b/i,/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|\w+ty(-\w+)?|\d+)\b/i],
  ['who',/^who('s| is| are)\b/i,/^(he's|she's|he is|she is|they're|they are) (my|the|our|a|an)\b/i],
  ['where',/^where('s| is| are) (?!.*\bfrom\b)/i,/\b(in|on|at|under|behind|near|next to|in front of) (the|a|my|our|his|her)\b|^over there/i],
];
export const replyKind=(s:BankSentence)=>s.reply?KINDS.find(([,ask,reply])=>ask.test(s.en)&&reply.test(s.reply!))?.[0]??'':'';
export function replyQuiz(s:BankSentence,pool:readonly BankSentence[],random:Rng=Math.random):Quiz|null{
  const mine=replyKind(s);if(!mine)return null;
  const seen=new Set([mine]),others:string[]=[];
  for(const x of shuffled(pool,random)){const k=replyKind(x);if(k&&!seen.has(k)&&others.length<OPTIONS-1){seen.add(k);others.push(x.reply!);}}
  if(others.length<LEAST-1)return null;
  const {all,answer}=mix(s.reply!,others,random);
  return {id:s.id,kind:'reply',ask:'Choose the answer.',text:curly(s.en),voice:s.en,say:s.reply!,sayWho:'second',options:all.map(t=>({text:curly(t)})),answer,sentence:s};
}

/** Soru destesi: önce sorulmamış kelime ve cümleler, türler sırayla değişir. */
export class Deck{
  private used=new Set<string>();private turn=0;private words:BankWord[];private sentences:BankSentence[];
  constructor(units:readonly BankUnit[],readonly mode:Mode,private sound=true,private random:Rng=Math.random){
    const once=<T extends {en:string;tr:string}>(l:T[])=>{const s=new Set<string>();return l.filter(x=>{const k=(x.en+'|'+x.tr).toLowerCase();return !s.has(k)&&!!s.add(k);});};
    this.words=once(units.flatMap(u=>u.words));this.sentences=once(units.flatMap(u=>u.sentences));
  }
  private plan():Kind[]{
    const base:Record<Mode,Kind[]>={mix:['picture','listen','gap','find','listen','picture','reply'],pictures:['picture','find'],listening:['listen'],sentences:['gap','gap','reply']};
    return base[this.mode].filter(k=>this.sound||k!=='listen');
  }
  private make(kind:Kind,fresh:boolean):Quiz|null{
    const list:readonly (BankWord|BankSentence)[]=kind==='gap'||kind==='reply'?this.sentences:this.words;
    let tries=0;
    for(const x of shuffled(list,this.random)){
      if(this.used.has(x.id)===fresh)continue;
      if(++tries>60)break;
      const q=kind==='gap'?gapQuiz(x as BankSentence,this.words,this.random):kind==='reply'?replyQuiz(x as BankSentence,this.sentences,this.random):wordQuiz(x as BankWord,kind,this.words,this.random);
      if(q)return q;
    }
    return null;
  }
  /** Hiç soru çıkmazsa null: ünitede yeterli kelime yoktur. */
  next():Quiz|null{
    const plan=this.plan(),order=[...plan.map((_,i)=>plan[(this.turn+i)%plan.length]),'picture','find',...this.sound?['listen']:[]] as Kind[];this.turn++;
    for(const fresh of [true,false])for(const k of order){const q=this.make(k,fresh);if(q){this.used.add(q.id);return q;}}
    return null;
  }
}
