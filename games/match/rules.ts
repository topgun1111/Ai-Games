/** Oyunun bütün kuralları. Ekran, ses ve zaman bilmez; testi tests/match.test.ts. */
import {meanings,shuffled,type BankSentence,type BankUnit,type BankWord} from '../../engine/bank';
import {pictureOf} from '../../engine/pictures';

export type Mode='tr'|'pic'|'sound'|'mix';
export type Face='en'|'tr'|'pic'|'sound';
export type Players='solo'|'teams'|'octo';
/** slot: tahtadaki yeri. Ahtapot iki istiridyeyi takas edince yalnız bu değişir. */
export interface Card {id:number;pair:number;face:Face;word:BankWord;gold:boolean;slot:number;open:boolean;owner:number|null}

const same=(a:string,b:string)=>a.trim().toLocaleLowerCase('en')===b.trim().toLocaleLowerCase('en');
/** Aynı turda birlikte bulunursa iki doğru eş doğuracak kelimeler: eş anlamlı, aynı yazılan ya da aynı resimli. */
export function clash(a:BankWord,b:BankWord):boolean{
  const names=(w:BankWord)=>[w.en,...w.alt??[]],m=meanings(a);
  return names(a).some(x=>names(b).some(y=>same(x,y)))||meanings(b).some(x=>m.includes(x))||(!!pictureOf(a)&&pictureOf(a)===pictureOf(b));
}
/** Kapağa sığan kısa Türkçe: açıklama parantezi atılır, uzunsa ilk anlam kalır. Tam hâli altta gösterilir. */
export function shortTr(tr:string):string{
  const plain=tr.replace(/\s*\([^)]*\)/g,'').trim()||tr;
  return plain.length>16?plain.split(',')[0].trim():plain;
}
export const fits=(w:BankWord)=>w.en.length<=24&&shortTr(w.tr).length<=24;

/** Bu turun kelimeleri. Önce daha önce çıkmamış olanlar gelir; böylece tekrar oynayınca ünite tamamlanır. */
export function chooseWords(pool:readonly BankWord[],pairs:number,mode:Mode,used:ReadonlySet<string>=new Set(),random:()=>number=Math.random):BankWord[]{
  const rank=(w:BankWord)=>(fits(w)?0:4)+(mode==='pic'&&!pictureOf(w)?2:0)+(used.has(w.id)?1:0);
  const picked:BankWord[]=[];
  for(const w of shuffled(pool,random).sort((a,b)=>rank(a)-rank(b))){
    if(picked.length>=pairs)break;
    if(!picked.some(p=>clash(p,w)))picked.push(w);
  }
  return picked;
}
/** english: Türkçe yüz hiç gelmez (dünya sayfası); resmi olmayan kelime sesiyle gelir. */
export function deal(words:readonly BankWord[],mode:Mode,random:()=>number=Math.random,english=false):Card[]{
  const gold=words.length>=4?Math.floor(random()*words.length):-1;
  const cards=words.flatMap((word,pair)=>{
    const kinds:Face[]=english?['sound']:['tr','sound'];if(pictureOf(word))kinds.push('pic');
    const other:Face=mode==='mix'?kinds[Math.floor(random()*kinds.length)]:mode==='tr'&&english||mode==='pic'&&!pictureOf(word)?(english?'sound':'tr'):mode;
    return (['en',other] as Face[]).map(face=>({pair,face,word,gold:pair===gold}));
  });
  return shuffled(cards,random).map((c,i)=>({...c,id:i,slot:i,open:false,owner:null}));
}

export type Flip={kind:'no'}|{kind:'first';card:Card}|{kind:'match';cards:[Card,Card];pearls:number;streak:number;sonar:boolean;done:boolean}|{kind:'miss';cards:[Card,Card];trick:boolean};
/** Kaç yanlışta bir ahtapot gelir. */
export const TRICK_EVERY=4;

export class Match{
  turn=0;tries=0;misses=0;streak=0;
  readonly scores:number[];
  /** Kalan sonar hakları. */
  readonly sonars:number[];
  /** Yanlış açılan kelimeler: kelime -> kaç kez. Sonuçta önce bunlar gösterilir. */
  readonly trouble=new Map<string,number>();
  private first:Card|null=null;
  private waiting:[Card,Card]|null=null;
  constructor(readonly cards:Card[],readonly players:Players,readonly tricks:boolean){
    const n=players==='solo'?1:2;this.scores=Array(n).fill(0);this.sonars=Array(n).fill(1);
  }
  get pairs(){return this.cards.length/2;}
  get found(){return this.cards.filter(c=>c.owner!==null).length/2;}
  get done(){return this.found===this.pairs;}
  /** Kapalı ve henüz bulunmamış istiridyeler. */
  get closed(){return this.cards.filter(c=>!c.open&&c.owner===null);}
  get opened(){return this.first;}
  flip(id:number):Flip{
    const card=this.cards[id];
    if(!card||card.open||card.owner!==null||this.waiting)return {kind:'no'};
    card.open=true;
    if(!this.first){this.first=card;return {kind:'first',card};}
    const cards:[Card,Card]=[this.first,card];
    this.first=null;this.tries++;
    if(cards[0].pair!==card.pair){
      this.streak=0;this.misses++;this.waiting=cards;
      for(const c of cards)this.trouble.set(c.word.id,(this.trouble.get(c.word.id)??0)+1);
      const trick=this.tricks&&this.players!=='octo'&&this.misses%TRICK_EVERY===0&&this.closed.length>=2;
      return {kind:'miss',cards,trick};
    }
    for(const c of cards)c.owner=this.turn;
    this.streak++;
    const pearls=Math.min(3,this.streak)+(card.gold?2:0),sonar=this.streak===3;
    this.scores[this.turn]+=pearls;
    if(sonar)this.sonars[this.turn]++;
    return {kind:'match',cards,pearls,streak:this.streak,sonar,done:this.done};
  }
  /** Yanlış iki istiridyeyi kapatır ve sırayı geçirir. */
  close():void{
    if(!this.waiting)return;
    for(const c of this.waiting)c.open=false;
    this.waiting=null;this.turn=(this.turn+1)%this.scores.length;
  }
  useSonar():boolean{
    if(this.first||this.waiting||this.done||!this.sonars[this.turn])return false;
    this.sonars[this.turn]--;return true;
  }
  /** Ahtapot iki kapalı istiridyenin yerini değiştirir. */
  swap(random:()=>number=Math.random):[Card,Card]|null{
    const [a,b]=shuffled(this.closed,random);
    if(!a||!b)return null;
    [a.slot,b.slot]=[b.slot,a.slot];return [a,b];
  }
  /** Tek kişilik oyunda denizyıldızı: çocuklar için geniş tutuldu, en az 1. */
  get stars():1|2|3{const r=this.tries/this.pairs;return r<=2?3:r<=3?2:1;}
}

/** Rakip ahtapot: gördüğünü çoğu zaman hatırlar, bazen unutur; öndeyse dikkati dağılır. */
export class OctoBrain{
  private memory=new Set<number>();
  constructor(private random:()=>number=Math.random){}
  see(card:Card){if(this.random()<.72)this.memory.add(card.id);}
  /** Her turda biraz unutur. */
  rest(){for(const id of [...this.memory])if(this.random()<.1)this.memory.delete(id);}
  pick(m:Match):Card{
    const closed=m.closed,known=closed.filter(c=>this.memory.has(c.id)),first=m.opened;
    const sharp=m.scores[1]-m.scores[0]>=3?.4:.9;
    if(first){
      const partner=known.find(c=>c.pair===first.pair);
      if(partner&&this.random()<sharp)return partner;
      const fresh=closed.filter(c=>!this.memory.has(c.id));
      return this.any(fresh.length?fresh:closed);
    }
    const ready=known.filter(c=>known.some(d=>d!==c&&d.pair===c.pair));
    if(ready.length&&this.random()<sharp)return this.any(ready);
    const fresh=closed.filter(c=>!this.memory.has(c.id));
    return this.any(fresh.length?fresh:closed);
  }
  private any(list:Card[]){return list[Math.floor(this.random()*list.length)];}
}

export type Lock=BankSentence;
/** Sandık cümleleri: 3-7 kelimelik, kısa. */
export function chestSentences(units:readonly BankUnit[],count:number,used:ReadonlySet<string>=new Set(),random:()=>number=Math.random):Lock[]{
  const ok=units.flatMap(u=>u.sentences).filter(s=>{const n=s.en.trim().split(/\s+/).length;return n>=3&&n<=7&&s.en.length<=48;});
  return shuffled(ok,random).sort((a,b)=>+used.has(a.id)-+used.has(b.id)).slice(0,count);
}
export class Chest{
  readonly words:string[];
  readonly tiles:{id:number;text:string;used:boolean}[];
  placed=0;mistakes=0;
  constructor(readonly sentence:Lock,random:()=>number=Math.random){
    this.words=sentence.en.trim().split(/\s+/);
    let order=shuffled(this.words,random);
    // Karışık gelsin: doğru sırayla dizilmiş kutu bulmaca olmaz.
    if(order.every((w,i)=>w===this.words[i]))order=[...order.slice(1),order[0]];
    this.tiles=order.map((text,id)=>({id,text,used:false}));
  }
  get open(){return this.placed===this.words.length;}
  /** Hata yapmadan 3 inci, her hatada bir eksik, en az 1. */
  get pearls(){return Math.max(1,3-this.mistakes);}
  put(id:number):boolean{
    const t=this.tiles[id];
    if(!t||t.used||this.open)return false;
    if(t.text!==this.words[this.placed]){this.mistakes++;return false;}
    t.used=true;this.placed++;return true;
  }
}

export interface Spot {x:number;y:number;w:number;h:number}
export const SPRITE=480/440;
/** n istiridyeyi alana en büyük sığacak sıralara dizer; sıralar kaydırmalı durur (ör. 5-6-5). */
export function arrange(n:number,width:number,height:number):Spot[]{
  let best={w:0,rows:[n]};
  for(let r=1;r<=Math.min(n,8);r++){
    const rows=Array<number>(r).fill(Math.floor(n/r)),order=[...rows.keys()].sort((a,b)=>Math.abs(a-(r-1)/2)-Math.abs(b-(r-1)/2)||b-a);
    for(let i=0;i<n%r;i++)rows[order[i]]++;
    const w=Math.min(width/(Math.max(...rows)*.93+.07),height/(r*.79+.21)*SPRITE);
    if(w>best.w*1.06)best={w,rows};
  }
  const {w,rows}=best,h=w/SPRITE,dy=Math.min(h*.96,rows.length>1?(height-h)/(rows.length-1):0),top=(height-h-dy*(rows.length-1))/2;
  return rows.flatMap((count,r)=>{
    const dx=Math.min(w*1.12,count>1?(width-w)/(count-1):0),left=(width-w-dx*(count-1))/2;
    return Array.from({length:count},(_,i)=>({x:left+i*dx,y:top+r*dy,w,h}));
  });
}
