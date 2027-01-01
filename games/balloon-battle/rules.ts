/** Oyunun kuralları: balon türleri, puanlar, kelime destesi, sorular. Ekran, ses ve zaman bilmez; testi tests/balloon-battle.test.ts. */
import {shuffled,type BankWord} from '../../engine/bank';
import {pictureOf} from '../../engine/pictures';
import {wordQuiz} from '../wheel/rules';
import {alike} from '../wheel/alike';
export type Rng=()=>number;
/** Her türün rengi, boyu ve canlandırma tarzı ayrıdır (stage.ts). size: en büyüğe göre boy; speed: saniyede yarı ekranın kaçta kaçı; letters: sığan en uzun kelime. */
export type Kind='rubber'|'paper'|'clay'|'ink'|'pixel'|'gold';
export interface KindRule{points:number;choices:2|3|4;size:number;speed:number;weight:number;letters:number}
export const KINDS:Record<Kind,KindRule>={
  rubber:{points:10,choices:2,size:1,speed:.066,weight:28,letters:99},
  paper:{points:20,choices:3,size:.88,speed:.078,weight:25,letters:99},
  clay:{points:30,choices:3,size:.78,speed:.09,weight:20,letters:10},
  ink:{points:40,choices:4,size:.7,speed:.112,weight:15,letters:8},
  pixel:{points:50,choices:4,size:.6,speed:.14,weight:12,letters:6},
  gold:{points:100,choices:4,size:1,speed:0,weight:0,letters:99},
};
export const NORMAL:Kind[]=['rubber','paper','clay','ink','pixel'];
/** Bir bölüm 60 saniye; son 15 saniye iki kat puan. Altın yıldız bölümün bu saniyelerinde gelir. Üst üste 3 doğru rakibe rüzgâr yollar. */
export const TIME={round:60,double:15,gold:[18,40] as readonly number[],goldStay:13,hold:9,wind:3.6},STREAK=3,FIELD=6;
export const PLACES=['day','sunset','night'] as const;

/** Resmi başka kelimeye de uyan ya da küçük resimde seçilemeyen kelimeler sorulmaz. */
const SKIP=new Set(['some','like','nice','beautiful','handsome','delicious',"i'm seven",'pet']);
const NUM='one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ');
export const numberOf=(w:BankWord)=>NUM.indexOf(w.en.toLowerCase())+1;
/** Boşluklu kelime iki satıra yazılır; bir satır en çok 12 harftir. */
export const lines=(en:string):string[]=>{const t=en.split(' ');if(t.length<2||en.length<=8)return [en];let k=1,best=99;for(let i=1;i<t.length;i++){const n=Math.max(t.slice(0,i).join(' ').length,t.slice(i).join(' ').length);if(n<best){best=n;k=i;}}return [t.slice(0,k).join(' '),t.slice(k).join(' ')];};
export const longest=(en:string)=>Math.max(...lines(en).map(l=>l.length));
export const playable=(w:BankWord)=>!SKIP.has(w.en.toLowerCase())&&longest(w.en)<=12&&(numberOf(w)>0||!!pictureOf(w));

export interface Option{picture?:string;text?:string;en:string}
export interface Ask{word:BankWord;options:Option[];answer:number}
/** Kelimenin resmi, yanında benzemeyen resimler. Sayılarda rakamlar. */
export function ask(w:BankWord,choices:number,pool:readonly BankWord[],random:Rng=Math.random):Ask|null{
  const n=numberOf(w);
  if(n){
    const near=shuffled([n-2,n-1,n+1,n+2,n+10,n-10,n%10+10].filter((x,i,a)=>x>0&&x<=20&&x!==n&&a.indexOf(x)===i),random).slice(0,choices-1),all=shuffled([n,...near],random);
    return {word:w,options:all.map(x=>({text:String(x),en:NUM[x-1]})),answer:all.indexOf(n)};
  }
  // Benzeyen bir kelimeyle aynı resmi kullananlar da elenir (father ile dad gibi).
  const near=new Set(pool.filter(x=>x!==w&&alike(x.en,w.en)).map(pictureOf)),q=wordQuiz(w,'find',pool.filter(x=>!numberOf(x)&&(x===w||!near.has(pictureOf(x)))),random);if(!q)return null;
  const right=q.options[q.answer],all=shuffled([right,...q.options.filter(o=>o!==right).slice(0,choices-1)],random);
  return {word:w,options:all.map(o=>({picture:o.picture!,en:o===right?w.en:''})),answer:all.indexOf(right)};
}
/** Yalnız sorusu kurulabilen kelimeler. */
export const deckOf=(words:readonly BankWord[]):BankWord[]=>{const seen=new Set<string>(),l=words.filter(w=>playable(w)&&!seen.has(w.en.toLowerCase())&&!!seen.add(w.en.toLowerCase()));return l.filter(w=>ask(w,2,l));};

/** İki taraf aynı sırayla aynı tür balonları alır: şans değil, seçim ve bilgi kazandırır. */
export class Stream{
  private list:Kind[]=[];
  constructor(private random:Rng=Math.random){}
  at(i:number):Kind{
    while(this.list.length<=i){
      // Her altılıda her türden en az bir balon bulunur, büyükler daha sıktır.
      const extra=()=>{let r=this.random()*NORMAL.reduce((a,k)=>a+KINDS[k].weight,0);for(const k of NORMAL){r-=KINDS[k].weight;if(r<=0)return k;}return NORMAL[0];};
      this.list.push(...shuffled([...NORMAL,extra()],this.random));
    }
    return this.list[i];
  }
}
export class Side{
  score=0;streak=0;best=0;right=0;wrong=0;wins=0;/** Doğru bilinen ve yanlış yapılan kelimeler */ known=new Set<string>();missed=new Set<string>();
  private next=0;private queue:BankWord[]=[];private again:{word:BankWord;in:number}[]=[];
  constructor(private deck:readonly BankWord[],private stream:Stream,private random:Rng=Math.random){}
  /** Sıradaki balon; yanlış yapılan kelime üç balon sonra geri gelir. used: o anda havada olan kelimeler. */
  balloon(used:readonly string[]):{kind:Kind;word:BankWord}{
    const kind=this.stream.at(this.next++),fits=(w:BankWord)=>longest(w.en)<=KINDS[kind].letters&&!used.includes(w.en);
    this.again.forEach(a=>a.in--);
    const i=this.again.findIndex(a=>a.in<=0&&!used.includes(a.word.en));
    if(i>=0&&fits(this.again[i].word))return {kind,word:this.again.splice(i,1)[0].word};
    return {kind,word:this.draw(fits)??this.draw(w=>!used.includes(w.en))??this.deck[0]};
  }
  /** Altın yıldızın kelimesi iki tarafta da havada olmamalı. */
  draw(ok:(w:BankWord)=>boolean):BankWord|undefined{
    let i=this.queue.findIndex(ok);
    if(i<0){this.queue.push(...shuffled(this.deck.filter(w=>!this.queue.includes(w)),this.random));i=this.queue.findIndex(ok);}
    return i<0?undefined:this.queue.splice(i,1)[0];
  }
  /** Dönen: kazanılan puan ve rakibe rüzgâr gidip gitmediği */
  answer(ok:boolean,kind:Kind,word:BankWord,double:boolean):{points:number;wind:boolean}{
    if(!ok){this.wrong++;this.streak=0;this.missed.add(word.en);this.again.push({word,in:3});return {points:0,wind:false};}
    const points=KINDS[kind].points*(double?2:1);this.score+=points;this.right++;this.known.add(word.en);this.streak++;this.best=Math.max(this.best,this.streak);
    const wind=this.streak>=STREAK;if(wind)this.streak=0;return {points,wind};
  }
}
/** 0 ya da 1: önde olan; berabere ise null */
export const leader=(a:Side,b:Side):0|1|null=>a.score===b.score?null:a.score>b.score?0:1;
