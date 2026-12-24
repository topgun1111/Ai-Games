import type {BankUnit,BankWord,UnitInfo} from './bank';

/**
 * Word pool of the games for the whole world (bank/world/). It is separate from the bank by grade and unit: no Turkish,
 * sorted by topic and level. Every new game adds its words with pictures and sound; later games may use them.
 * See docs/WORLD_WORDS.md. A topic at one level is handed to the games as a BankUnit, so they need no second code path.
 */
export interface PoolWord {id:string;en:string;type:string;topic:string;level:number;pic:string;alt?:string[];/** Games that added it */games:string[]}
export interface PoolSentence {id:string;en:string;type:string;topic:string;level:number;reply?:string;games:string[]}
export interface Pool {topics:{id:string;name:string}[];words:PoolWord[];sentences:PoolSentence[]}
export interface PoolOptions {/** Path from the game page to the bank folder. */base?:string;fetch?:typeof fetch}
/** Prefix of a pool picture's key; see loadPictures (engine/pictures.ts). */
export const POOL_PICTURE='W:';

/** The whole pool without the records the teacher has hidden on the dashboard. */
export async function loadPool(o:PoolOptions={}):Promise<Pool>{
  const base=(o.base??'../../bank/').replace(/\/?$/,'/'),get=o.fetch??fetch;
  const read=async(path:string)=>{const r=await get(base+path,{cache:'no-cache'});if(!r.ok)throw Error('Word pool HTTP '+r.status);return await r.json() as unknown;};
  const [raw,changes]=await Promise.all([read('world/words.json'),read('api.php?world=1').catch(()=>null)]);// Without PHP nothing is hidden.
  const p=raw as Pool&{v?:number};if(p?.v!==1)throw Error('Unknown word pool version');
  const h=(changes as {hidden?:unknown}|null)?.hidden,hidden=new Set(Array.isArray(h)?h as string[]:[]),shown=<T extends {id:string}>(l:T[])=>l.filter(x=>!hidden.has(x.id));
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
