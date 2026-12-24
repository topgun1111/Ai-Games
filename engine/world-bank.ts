import type {BankUnit,BankWord,UnitInfo} from './bank';

/**
 * Word pool of the games for the whole world (bank/world/). It is separate from the bank by grade and unit: no Turkish,
 * sorted by topic and level. Every new game adds its words with pictures and sound; later games may use them.
 * See docs/WORLD_WORDS.md. A topic at one level is handed to the games as a BankUnit, so they need no second code path.
 */
export interface PoolWord {id:string;en:string;type:string;topic:string;level:number;pic:string;alt?:string[];/** Games that added it */games:string[];
  /** What the word can be used for, in any topic: place, food, furniture, clothes... (scripts/world/tags.json) */
  tags?:string[];
  /** Only for nouns that do not take a/an: mass (some honey), plural (some chips), name (Monday) */
  form?:'mass'|'plural'|'name';/** Only when irregular: children */plural?:string;/** Id of the word with the opposite meaning */opposite?:string}
export interface PoolSentence {id:string;en:string;type:string;topic:string;level:number;reply?:string;games:string[];/** Ids of the pool words in the sentence and its reply */words?:string[];/** What the sentence does; see PoolLine */use?:string}
export interface Pool {topics:{id:string;name:string}[];words:PoolWord[];sentences:PoolSentence[]}
export interface PoolOptions {/** Path from the game page to the bank folder. */base?:string;fetch?:typeof fetch}
/** Prefix of a pool picture's key; see loadPictures (engine/pictures.ts). */
export const POOL_PICTURE='W:';

/** The whole pool without the records the teacher has hidden on the dashboard. */
export async function loadPool(o:PoolOptions={}):Promise<Pool>{
  const base=(o.base??'../../bank/').replace(/\/?$/,'/'),get=o.fetch??fetch;
  const read=async(path:string)=>{const r=await get(base+path,{cache:'no-cache'});if(!r.ok)throw Error('Word pool HTTP '+r.status);return await r.json() as unknown;};
  const [raw,hidden]=await Promise.all([read('world/words.json'),loadHidden(o)]);// Without PHP nothing is hidden.
  const p=raw as Pool&{v?:number};if(p?.v!==1)throw Error('Unknown word pool version');
  const shown=<T extends {id:string}>(l:T[])=>l.filter(x=>!hidden.has(x.id));
  return {topics:p.topics,words:shown(p.words),sentences:shown(p.sentences)};
}
/** English also stands in the place of the translation: rules that compare meanings keep working, and nothing foreign can appear. */
const asWord=(w:PoolWord,group:string):BankWord=>({id:w.id,en:w.en,tr:w.en,type:w.type,group,...w.alt?{alt:w.alt}:{},approved:true,picture:POOL_PICTURE+w.pic});
export const unitOf=(pool:Pool,topic:string,level:number):BankUnit=>{
  const at=pool.topics.findIndex(t=>t.id===topic),name=pool.topics[at]?.name??topic,here=<T extends {topic:string;level:number}>(l:T[])=>l.filter(x=>x.topic===topic&&x.level===level);
  return {grade:level,unit:at+1,name,nameTr:'',topics:[],grammar:[],pack:'w-'+topic,words:here(pool.words).map(w=>asWord(w,name)),
    sentences:here(pool.sentences).map(s=>({id:s.id,en:s.en,tr:s.en,type:s.type,group:name,...s.reply?{reply:s.reply,replyTr:s.reply}:{},approved:true}))};
};
/** Every topic at every level with its number of records; `grade` is the level. */
export const poolUnits=(pool:Pool):UnitInfo[]=>[1,2,3].flatMap(level=>pool.topics.map((t,i)=>({grade:level,unit:i+1,name:t.name,nameTr:'',words:pool.words.filter(w=>w.topic===t.id&&w.level===level).length,sentences:pool.sentences.filter(s=>s.topic===t.id&&s.level===level).length})));
/** For a game that wants chosen topics: `await poolTopics(['numbers','cowboys'],{level:1})`. Without a level: all levels. */
export async function poolTopics(topics:readonly string[],o:PoolOptions&{level?:number}={}):Promise<BankUnit[]>{
  const pool=await loadPool(o);return topics.flatMap(t=>(o.level?[o.level]:[1,2,3]).map(l=>unitOf(pool,t,l))).filter(u=>u.words.length||u.sentences.length);
}

/* ---- Sentences for any game: written ones and those made from patterns (bank/world/patterns.json) ---- */
export interface PoolPattern {id:string;use:string;topic:string;level:number;type:string;/** With slots: "I'd like {one:1}, please." */en:string;reply?:string;ask?:string;games:string[];lines:{id:string;en:string;reply?:string;level:number;fill:string[]}[]}
export interface PoolLine {id:string;en:string;reply?:string;/** The question that this sentence answers, when the pattern has one */ask?:string;type:string;topic:string;level:number;
  /** What the sentence does: order, like, where, place, direction, person, find, count, opposite, weather, day, can, now, story, travel, time */
  use?:string;pattern?:string;
  /** What stands in the slots, in order: word ids, or left, right, he, she, time:450 (minutes after midnight) */
  fill:string[];
  /** Ids of all pool words in it */words:string[];/** Voice pack for sound.prepare() */pack:string}
export interface LinePool extends Pool {lines:PoolLine[]}
/** The pool with every sentence. Hiding a word or a pattern on the dashboard also takes away the sentences made with it. */
export async function loadLines(o:PoolOptions={}):Promise<LinePool>{
  const base=(o.base??'../../bank/').replace(/\/?$/,'/'),get=o.fetch??fetch;
  const [pool,made,hidden]=await Promise.all([loadPool(o),get(base+'world/patterns.json',{cache:'no-cache'}).then(async r=>{if(!r.ok)throw Error('Word pool HTTP '+r.status);return await r.json() as {v:number;patterns:PoolPattern[]};}),loadHidden(o)]);
  if(made.v!==1)throw Error('Unknown word pool version');
  const known=new Set(pool.words.map(w=>w.id)),lines=new Map<string,PoolLine>();
  for(const s of pool.sentences)lines.set(s.id,{id:s.id,en:s.en,...s.reply?{reply:s.reply}:{},type:s.type,topic:s.topic,level:s.level,...s.use?{use:s.use}:{},fill:[],words:s.words??[],pack:'w-'+s.topic});
  for(const p of made.patterns)if(!hidden.has(p.id))for(const l of p.lines){
    // A written sentence with the same text keeps its id; it only gains the pattern.
    if(hidden.has(l.id)||l.fill.some(f=>hidden.has(f)))continue;
    lines.set(l.id,{id:l.id,en:l.en,...l.reply?{reply:l.reply}:{},...p.ask?{ask:p.ask}:{},type:p.type,topic:p.topic,level:l.level,use:p.use,pattern:p.id,fill:l.fill,words:l.fill.filter(f=>known.has(f)),pack:'p-'+p.topic});
  }
  return {...pool,lines:[...lines.values()]};
}
/** Ids that the teacher has hidden: words, sentences and patterns. Empty without PHP. */
export async function loadHidden(o:PoolOptions={}):Promise<Set<string>>{
  try{const r=await (o.fetch??fetch)((o.base??'../../bank/').replace(/\/?$/,'/')+'api.php?world=1',{cache:'no-cache'}),h=(r.ok?await r.json() as {hidden?:unknown}:null)?.hidden;return new Set(Array.isArray(h)?h as string[]:[]);}catch{return new Set();}
}
type Some=string|readonly string[];
const among=(v:string|undefined,want?:Some)=>want===undefined||(v!==undefined&&(typeof want==='string'?v===want:want.includes(v)));
const mixed=<T>(l:readonly T[],random:()=>number)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export interface Ask {topic?:Some;/** This level and the ones below it */level?:number;/** Mixed, at most this many; without it all, in the order of the pool */count?:number;random?:()=>number}
const cut=<T>(l:T[],o:Ask)=>o.count===undefined?l:mixed(l,o.random??Math.random).slice(0,o.count);
/** `askWords(pool,{tag:'place',level:2,count:8})` */
export const askWords=(pool:Pool,o:Ask&{tag?:Some;type?:Some}={}):PoolWord[]=>cut(pool.words.filter(w=>among(w.topic,o.topic)&&among(w.type,o.type)&&w.level<=(o.level??3)&&(o.tag===undefined||(w.tags??[]).some(t=>among(t,o.tag)))),o);
/**
 * `askLines(pool,{use:'order',level:1,count:10})`. words: only sentences with at least one of these words;
 * only: every word in the slots is one of these, for a game that has pictures of its own things only.
 */
export const askLines=(pool:LinePool,o:Ask&{use?:Some;pattern?:Some;words?:readonly string[];only?:readonly string[]}={}):PoolLine[]=>{
  const known=o.only&&new Set(pool.words.map(w=>w.id));
  return cut(pool.lines.filter(l=>among(l.topic,o.topic)&&among(l.use,o.use)&&among(l.pattern,o.pattern)&&l.level<=(o.level??3)&&(!o.words||l.words.some(w=>o.words!.includes(w)))&&(!o.only||(l.pattern!==undefined&&l.fill.every(f=>o.only!.includes(f)||!known!.has(f))))),o);
};
/** Wrong answers: other sentences of the same pattern. Those that differ in one slot only, the hardest to tell apart, come first. */
export function nearLines(line:PoolLine,pool:LinePool,count=2,random:()=>number=Math.random):PoolLine[]{
  const far=(l:PoolLine)=>l.fill.filter((f,i)=>f!==line.fill[i]).length,seen=new Set([line.en+'|'+(line.reply??'')]);
  return mixed(pool.lines.filter(l=>l.pattern!==undefined&&l.pattern===line.pattern&&l.id!==line.id),random).sort((a,b)=>far(a)-far(b)).filter(l=>{const k=l.en+'|'+(l.reply??'');return !seen.has(k)&&!!seen.add(k);}).slice(0,count);
}
