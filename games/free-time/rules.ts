/* Oyunun kuralları: etkinlikler, çiftler, kelime sırası, puan. Çizim ve ses yok; tests/free-time.test.ts dener.
   Etkinlikler: 4. sınıf 4. ünite (Free Time). Yüzme, bisiklet, piyano ve gitar 3. ünitenin kelimeleridir. Kimlikler ve resimler kelime bankasınındır.
   Satır: [İngilizce, Türkçe, banka kimliği, takım (1: programdakiler, 2: ötekiler), bankadaki yazılışı, emojisi] */
import rows from './activities.json';
import {shuffled} from '../../engine/bank';
export interface Act{en:string;tr:string;id:string;set:1|2;word:string;emoji:string}
export const ACTS:readonly Act[]=(rows as [string,string,string,1|2,string,string][]).map(([en,tr,id,set,word,emoji])=>({en,tr,id,set,word,emoji}));
export type Mode='words'|'listen'|'build';
export type Which='1'|'2'|'all';
export type Level='easy'|'hard';
type Random=()=>number;
export const listOf=(w:Which)=>ACTS.filter(a=>w==='all'||String(a.set)===w);
export interface Pair{like:Act;not:Act}
/** Her etkinlik tam bir kez geçer: ya sevilen ya sevilmeyen olur. */
export function pairsOf(w:Which,random:Random=Math.random):Pair[]{const l=shuffled(listOf(w),random);return Array.from({length:l.length/2},(_,i)=>({like:l[i*2],not:l[i*2+1]}));}
export const totalOf=(m:Mode,w:Which)=>listOf(w).length/(m==='words'?1:2);
/** Dinle ve ayır: iki doğru resim, iki yanıltıcı */
export function cardsOf(p:Pair,w:Which,random:Random=Math.random):Act[]{return shuffled([p.like,p.not,...shuffled(listOf(w).filter(a=>a!==p.like&&a!==p.not),random).slice(0,2)],random);}
/* ---- cümle ---- */
/** Parçalar: [ekranda ve seste kullanılan metin]. back: "I don't like ..., but I like ..." */
export const partsOf=(p:Pair,back=false):[string,string]=>back?[`I don't like ${p.not.en},`,`but I like ${p.like.en}.`]:[`I like ${p.like.en},`,`but I don't like ${p.not.en}.`];
export const sentenceOf=(p:Pair,back=false)=>partsOf(p,back).join(' ');
const words=(a:Act,l:Level)=>l==='hard'?a.en.split(' '):[a.en];
/** Doğru sıralar: iki cümlenin yeri değişebilir, ikisi de doğru İngilizcedir. */
export const ordersOf=(p:Pair,l:Level):[string[],string[]]=>[['I','like',...words(p.like,l),'but','I',"don't",'like',...words(p.not,l)],['I',"don't",'like',...words(p.not,l),'but','I','like',...words(p.like,l)]];
export function trayOf(p:Pair,l:Level,random:Random=Math.random):string[]{const o=ordersOf(p,l);for(;;){const t=shuffled(o[0],random);if(!o.some(x=>x.join()===t.join()))return t;}}
/** good: baştan kaç kelime doğru; back: ters sıra; next: sıradaki doğru kelime */
export function check(line:readonly string[],p:Pair,l:Level):{ok:boolean;good:number;back:boolean;next?:string}{
  const o=ordersOf(p,l),run=o.map(x=>{let n=0;while(n<line.length&&line[n]===x[n])n++;return n;}),k=run[1]>run[0]?1:0;
  return{ok:run[k]===o[k].length&&line.length===o[k].length,good:run[k],back:k===1,next:o[k][run[k]]};
}
/* ---- kelime balonları ---- */
export const BUBBLES=6;
/** Balonlardaki etkinlikler ve sıradaki istek. Her etkinlik bir kez istenir; istenecek kalmayınca yerine sorulmuş olanlar gelir. */
export class Bubbles{
  shown:Act[];private left:Act[];private readonly all:readonly Act[];
  constructor(w:Which,private random:Random=Math.random){this.all=listOf(w);this.left=shuffled(this.all,random);this.shown=this.left.slice(0,BUBBLES);}
  get done(){return !this.left.length;}
  ask():Act{const l=this.left.filter(a=>this.shown.includes(a));return l[Math.floor(this.random()*l.length)];}
  /** Patlayan balonun yerine gelen etkinlik */
  pop(a:Act):Act{this.left=this.left.filter(x=>x!==a);const i=this.shown.indexOf(a),fresh=this.left.filter(x=>!this.shown.includes(x)),n=shuffled(fresh.length?fresh:this.all.filter(x=>x!==a&&!this.shown.includes(x)),this.random)[0];this.shown[i]=n;return n;}
}
export interface Mark{team:0|1;gold:boolean}
export const points=(l:readonly Mark[],team:number)=>l.filter(m=>m.team===team).length;
/** Sesle okunan her şey (testte kayıtlarla karşılaştırılır) */
export const LINES={
  both:ACTS.flatMap(a=>[`I like ${a.en}.`,`I like ${a.en},`,`but I don't like ${a.en}.`,`I don't like ${a.en},`,`but I like ${a.en}.`]),
  main:[...new Set([...ACTS.flatMap(a=>[a.en,...a.en.split(' ')]),'I','like',"don't",'but','Put the words in order.','Try again!','Well done!','Red team, your turn!','Blue team, your turn!','Red team wins!','Blue team wins!',"It's a draw!"])],
};
