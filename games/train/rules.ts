/* Oyunun kuralları: cümleyi vagonlara ayırma, kabul edilen dizilişler, fazla vagon, yolculuk planı, puan. Çizim ve ses yok; tests/train.test.ts dener. */
export type Level=1|2|3;
/** Havuzdan gelen bir cümle (engine/world-bank.ts PoolLine'ın kullanılan kısmı) */
export interface Line{id:string;en:string;pattern?:string;fill:string[];pack?:string}
/** Kelime kimliği -> yazılışı ("post-office" -> "post office") */
export type Words=ReadonlyMap<string,string>;
/** Bir doğru diziliş: vagon yazıları ve hangi vagondan sonra virgül geldiği */
export interface Way{words:string[];comma:boolean[]}
export interface Task{id:string;pattern:string;text:string;pack:string;/** Havuzdaki sıra ve öteki doğru sıralar; ilki cümlenin kendisidir */ways:Way[];/** Son vagonda (bekçi vagonu) duran işaret */end:'.'|'?';fill:string[]}
export interface Mark{/** 0 kırmızı ya da tek kişi, 1 mavi, -1 kimse */team:number;gold:boolean}
export const PATTERNS:Record<Level,readonly string[]>={
  1:['p-order','p-like-ask','p-find-colour','p-animal-can','p-taxi','p-monster-count','p-monster-colour','p-luggage-colour','p-detective-wears','p-crane-pick'],
  2:['p-like-but','p-put','p-turn','p-stop','p-wears','p-go-by','p-weather-day','p-detective-both','p-luggage-size','p-monster-and','p-crane-size','p-truck-and'],
  3:['p-order-without','p-between-place','p-route','p-put-between','p-detective-mix','p-truck-two','p-crane-load','p-luggage-with','p-monster-not']
};
export const LEVELS:readonly {level:Level;name:string;note:string}[]=[{level:1,name:'Level 1',note:'Listen, then build'},{level:2,name:'Level 2',note:'Longer sentences'},{level:3,name:'Level 3',note:'One wagon too many'}];
export const levelOf=(l:Pick<Line,'pattern'>):Level|undefined=>([1,2,3] as const).find(v=>PATTERNS[v].includes(l.pattern??''));

/* ---- cümle -> vagonlar ---- */
/** Virgül kuralı bütün kalıplarda aynıdır: "please" ve "but" önünde, "Go straight" ardında. */
export const commas=(w:readonly string[])=>w.map((x,i)=>w[i+1]==='please'||w[i+1]==='but'||x==='straight'&&i===1);
const same=(a:readonly string[],b:readonly string[])=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const bag=(l:readonly string[])=>[...l].sort().join('|');
/** Havuzda tek kelime olan "post office", "next to", "long hair" tek vagondur. Noktalama ayrılır. */
export function wordsOf(l:Line,words:Words):string[]{
  const many=l.fill.map(f=>words.get(f)).filter((w):w is string=>!!w&&w.includes(' ')).sort((a,b)=>b.length-a.length);let s=l.en;
  for(const m of many){const i=s.toLowerCase().indexOf(m.toLowerCase());if(i>=0)s=s.slice(0,i)+s.slice(i,i+m.length).replaceAll(' ','_')+s.slice(i+m.length);}
  return s.split(/\s+/).map(w=>w.replace(/[.,?!]+$/,'').replaceAll('_',' '));
}
/** Bir ad öbeği: sayı ya da a/an, sıfatlar, ad */
interface Thing{one:boolean;count?:string;adj:string[];noun:string}
const an=(next:string)=>/^(?!uni)[aeiou]/i.test(next)?'an':'a';
const say=(t:Thing)=>{const w=[...t.adj,t.noun];return [...t.count?[t.count]:t.one?[an(w[0])]:[],...w];};
const thing=(w:readonly string[],adj=0):Thing=>{const one=/^an?$/.test(w[0]),r=one?w.slice(1):w;return{one,adj:r.slice(0,adj),noun:r[r.length-1]};};
const FIXED=new Set(['window','door']),SIDE=new Set(['next to','near','behind','in front of']);
/** Üç ad öbeğiyle: "X with Y and Z" ve "X and Y with Z"; sıraların hepsi. */
const mixes=(p:readonly string[][])=>[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].flatMap(([a,b,c])=>[[...p[a],'with',...p[b],'and',...p[c]],[...p[a],'and',...p[b],'with',...p[c]]]);
/**
 * Aynı vagonlarla kurulabilen bütün doğru cümleler. Kalıbı koruyan yer değiştirmeler (sevilen ile sevilmeyen, iki yer, iki renk) ve
 * aynı kelimelerle başka doğru sıralar ("Pick the red ball up") kabul edilir. Anlamsız olanlar ("Put the shelf on the clock") edilmez.
 */
function others(p:string,w:readonly string[]):string[][]{
  const at=(x:string,from=0)=>w.indexOf(x,from),cut=(a:number,b?:number)=>w.slice(a,b);
  switch(p){
    case 'p-like-but':{const b=at('but');return [[...cut(0,2),...cut(b+4),...cut(b,b+4),...cut(2,b)]];}
    case 'p-put':return SIDE.has(w[3])&&!FIXED.has(w[2])&&!FIXED.has(w[5])?[[w[0],w[1],w[5],w[3],w[4],w[2],w[6]]]:[];
    case 'p-crane-pick':case 'p-crane-size':return [['Pick',...cut(2),'up']];
    case 'p-go-by':{const b=at('by');return [[...cut(0,2),...cut(b),...cut(2,b)]];}
    case 'p-detective-both':{const a=at('and');return [[...cut(0,2),...cut(a+1),'and',...cut(2,a)]];}
    case 'p-luggage-size':return [[...cut(0,3),w[5],'and',w[3]]];
    case 'p-monster-and':{
      const a=at('and'),x:Thing={one:false,count:w[2],adj:[],noun:w[3]},y=thing(cut(a+1),1),x2={...x,adj:y.adj},y2={...y,adj:[]};
      return [[x,y],[y,x],[x2,y2],[y2,x2]].map(([m,n])=>["It's",'got',...say(m),'and',...say(n)]);
    }
    case 'p-truck-and':{const i=at('with'),j=at('and');return mixes([cut(2,i),cut(i+1,j),cut(j+1,w.length-1)]).map(m=>["I'd",'like',...m,'please']);}
    case 'p-truck-two':{
      const i=at('with'),j=at('and'),x=cut(2,i),[n,y,m,z]=[w[i+1],w[i+2],w[j+1],w[j+2]],pairs=[[[n,y],[m,z]]];if((n==='one')===(m==='one'))pairs.push([[m,y],[n,z]]);
      return pairs.flatMap(([a,b])=>mixes([x,a,b])).map(q=>["I'd",'like',...q,'please']);
    }
    case 'p-order-without':{const i=at('with'),b=at('but'),x=cut(2,i),y=cut(i+1,b),z=cut(b+2);return [[x,y,z],[y,x,z],[x,z,y],[z,x,y]].map(([a,c,d])=>["I'd",'like',...a,'with',...c,'but','no',...d]);}
    case 'p-between-place':{const n=[w[1],w[5],w[8]];return [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].map(([a,b,c])=>['The',n[a],'is','between','the',n[b],'and','the',n[c]]);}
    case 'p-put-between':{const n=[w[2],w[5],w[8]];return [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]].filter(([a])=>!FIXED.has(n[a])).map(([a,b,c])=>['Put','the',n[a],'between','the',n[b],'and','the',n[c],'please']);}
    case 'p-route':{const [d,x,q,y]=[w[3],w[6],w[9],w[11]];return [[x,y],[y,x]].flatMap(([m,n])=>[['Go','straight','turn',d,'at','the',m,'and','stop',q,'the',n],['Go','straight','stop',q,'the',n,'and','turn',d,'at','the',m]]);}
    case 'p-detective-mix':{
      const a=at('and'),own=thing(cut(2,a)),wear=thing(cut(a+3),1),He=w[0],he=w[a+1],o2={...own,adj:wear.adj},w2={...wear,adj:[]};
      return [[own,wear],...own.noun.includes(' ')?[]:[[o2,w2]]].flatMap(([o,c])=>[[He,'got',...say(o),'and',he,'wearing',...say(c)],[He,'wearing',...say(c),'and',he,'got',...say(o)]]);
    }
    case 'p-crane-load':{const [s,c,x,y]=[w[2],w[3],w[4],w[7]];return [[[s,c,x],[y]],[[s,x],[c,y]],[[c,x],[s,y]],[[x],[s,c,y]]].map(([m,n])=>['Put','the',...m,'on','the',...n]);}
    case 'p-luggage-with':{
      const i=at('with'),x=thing(cut(1,i),2),y=thing(cut(i+1),1),[s,c]=x.adj,d=y.adj[0];
      return [[[s,c],[d]],[[s,d],[c]],[[c],[s,d]],[[d],[s,c]]].map(([a,b])=>["It's",...say({...x,adj:a}),'with',...say({...y,adj:b})]);
    }
    case 'p-monster-not':{const b=at('but');return [[...cut(0,2),...cut(b+4),...cut(b,b+4),...cut(2,b)]];}
    default:return [];
  }
}
export function taskOf(l:Line,words:Words):Task|undefined{
  if(!l.pattern||!levelOf(l))return undefined;const w=wordsOf(l,words),all=[w];
  // Vagonlar aynı kalmalıdır: "a" yerine "an" isteyen diziliş kendiliğinden düşer.
  for(const o of others(l.pattern,w))if(bag(o)===bag(w)&&!all.some(a=>same(a,o)))all.push(o);
  return{id:l.id,pattern:l.pattern,text:l.en,pack:l.pack??'',ways:all.map(x=>({words:x,comma:commas(x)})),end:l.en.endsWith('?')?'?':'.',fill:l.fill};
}
/* ---- trenin denetimi ---- */
/** Baştan kaç vagon doğru? Eşit yazılı vagonlar ("the", "the") birbirinin yerine geçer. */
export function goodStart(t:Task,train:readonly string[]):number{return Math.max(...t.ways.map(w=>{let i=0;while(i<train.length&&w.words[i]===train[i])i++;return i;}));}
/** Trendeki diziliş doğru bir cümleyse onun yolu */
export const wayOf=(t:Task,train:readonly string[]):Way|undefined=>t.ways.find(w=>same(w.words,train));
/** Doğru başlangıçtan sonra gelebilecek vagon (ipucu); cümlenin kendi sırası önceliklidir. */
export const nextWord=(t:Task,train:readonly string[]):string|undefined=>t.ways.find(w=>w.words.length>train.length&&train.every((x,i)=>w.words[i]===x))?.words[train.length];
/** Yanlışın nedeni: ilk kelime küçük harfle başlıyorsa bunu söylemek gerekir. */
export const smallFirst=(t:Task,train:readonly string[])=>train.length>0&&train[0]!==t.ways[0].words[0]&&train[0].toLowerCase()===t.ways[0].words[0].toLowerCase();
/** 3. seviye: aynı kalıbın yakın cümlelerinden, bu cümlede geçmeyen bir kelime. near: engine/world-bank.ts nearLines sonucu. */
export function extraWord(t:Task,near:readonly Line[],words:Words):string|undefined{
  const have=new Set(t.ways[0].words.map(w=>w.toLowerCase()));
  for(const l of near)for(const w of wordsOf(l,words).slice(1))if(!have.has(w.toLowerCase())&&!/^(an?|the)$/i.test(w))return w;
  return undefined;
}
/* ---- yolculuk ---- */
export type Course=Record<Level,Task[]>;
export function courseOf(lines:readonly Line[],words:Words):Course{const c:Course={1:[],2:[],3:[]};for(const l of lines){const v=levelOf(l),t=v&&taskOf(l,words);if(t)c[v].push(t);}return c;}
/** Bir yolculuğun tren sayısı: tek kişi 8, takımlar 10 (eşit sıra). */
export const tripLength=(teams:boolean)=>teams?10:8;
/**
 * Yolculuğun cümleleri: kalıplar elden geldiğince birer kez gelir, aynı kelimeler yinelenmez, kısa cümleden uzuna gidilir.
 * fits: bu ekrana sığan cümle.
 */
export function plan(c:Course,level:Level,n:number,fits:(t:Task)=>boolean=()=>true,random:()=>number=Math.random):Task[]{
  let pool=c[level].filter(fits);if(pool.length<n)pool=[...c[level]].sort((a,b)=>a.text.length-b.text.length).slice(0,Math.max(n,pool.length));
  const out:Task[]=[],times=(p:string)=>out.filter(t=>t.pattern===p).length,used=(t:Task)=>out.reduce((s,o)=>s+o.fill.filter(f=>t.fill.includes(f)).length,0);
  while(out.length<n&&pool.length){
    const least=Math.min(...pool.map(t=>times(t.pattern))),near=pool.filter(t=>times(t.pattern)===least),kinds=[...new Set(near.map(t=>t.pattern))],kind=kinds[Math.floor(random()*kinds.length)];
    const best=near.filter(t=>t.pattern===kind).map(t=>({t,k:used(t)*2+random()*2.5})).sort((a,b)=>a.k-b.k)[0].t;out.push(best);pool=pool.filter(t=>t.text!==best.text);
  }
  return out.map(t=>({t,k:t.ways[0].words.length+random()*2})).sort((a,b)=>a.k-b.k).map(x=>x.t);
}
/** Karışık vagonlar: hiçbir zaman doğru sırada başlamaz. */
export function mixed(l:readonly string[],t:Task,random:()=>number=Math.random):string[]{
  const a=[...l];for(let n=0;n<30;n++){for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}if(goodStart(t,a)<Math.min(2,a.length))break;}return a;
}
export const points=(score:readonly Mark[],team:number)=>score.reduce((n,m)=>n+(m.team===team?(m.gold?2:1):0),0);

/* ---- anlam: istasyon panosundaki resimler ---- */
export interface Pic{/** Havuzdaki kelime ya da ok */word:string;/** Panoda yeşil onay ya da kırmızı çarpı */mark?:'yes'|'no';/** Cümlenin öznesi: arada duran */main?:boolean}
/** Cümlenin resimle anlatılması. "between" cümlelerinde özne gerçekten ortada durur. he/she: erkek ve kadın resmi. */
export function pictures(t:Task):Pic[]{
  const f=t.fill,who=(x:string)=>({he:'man',she:'woman'} as Record<string,string>)[x]??x,l=(...x:string[]):Pic[]=>x.map(w=>({word:who(w)}));
  switch(t.pattern){
    case 'p-like-but':return [{word:f[0],mark:'yes'},{word:f[1],mark:'no'}];
    case 'p-order-without':return [{word:f[0]},{word:f[1],mark:'yes'},{word:f[2],mark:'no'}];
    case 'p-monster-not':return [{word:f[0]},{word:f[1],mark:'yes'},{word:f[2],mark:'no'}];
    case 'p-between-place':case 'p-put-between':return [{word:f[1]},{word:f[0],main:true},{word:f[2]}];
    default:return l(...f);
  }
}
