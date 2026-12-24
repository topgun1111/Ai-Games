import type {Curriculum,Question} from './content';

/** Shared word and sentence bank (bank/). Games read it here; the teacher edits it at bank/. See docs/WORD_BANK.md. */
export interface BankWord {id:string;en:string;tr:string;type:string;group:string;emoji?:string;alt?:string[];approved:boolean;
  /** Picture key, set by loadPictures (engine/pictures.ts). Read it with pictureOf(). */
  picture?:string}
export interface BankSentence {id:string;en:string;tr:string;type:string;group:string;reply?:string;replyTr?:string;approved:boolean}
export interface BankUnit {grade:number;unit:number;name:string;nameTr:string;topics:string[];grammar:string[];words:BankWord[];sentences:BankSentence[];
  /** Voice pack of a topic of the world pool (engine/world-bank.ts); units of the bank use g<grade>u<unit>. */
  pack?:string}
/** One entry of the unit list; counts are teacher-approved records only. */
export interface UnitInfo {grade:number;unit:number;name:string;nameTr:string;words:number;sentences:number}
export interface BankOptions {
  grade:number; unit?:number;
  /** Also return content the teacher has not approved yet. For development and previews only. */
  drafts?:boolean;
  /** Path from the game page to the bank folder. */
  base?:string;
  fetch?:typeof fetch;
}
const list=<T>(x:unknown):T[]=>Array.isArray(x)?x as T[]:[];
function units(raw:unknown,o:BankOptions,approved:boolean):BankUnit[]{
  return list<BankUnit&{grade?:number}>((raw as {units?:unknown}|null)?.units).map(u=>({
    grade:u.grade??o.grade,unit:u.unit,name:u.name,nameTr:u.nameTr,topics:list<string>(u.topics),grammar:list<string>(u.grammar),
    words:list<BankWord>(u.words).map(x=>({...x,approved:x.approved??approved})),sentences:list<BankSentence>(u.sentences).map(x=>({...x,approved:x.approved??approved})),
  })).filter(u=>u.grade===o.grade&&(o.unit===undefined||u.unit===o.unit));
}
/**
 * Loads approved words and sentences. On a host without PHP the shipped starter files are readable only with
 * `drafts`, because approval is stored on the teacher's server.
 */
export async function loadBank(o:BankOptions):Promise<BankUnit[]>{
  const base=(o.base??'../../bank/').replace(/\/?$/,'/'),get=o.fetch??fetch;
  const read=async(path:string)=>{const r=await get(base+path,{cache:'no-cache'});if(!r.ok)throw Error('Word bank HTTP '+r.status);return await r.json() as unknown;};
  try{
    const raw=await read(`api.php?grade=${o.grade}${o.unit===undefined?'':'&unit='+o.unit}${o.drafts?'&drafts=1':''}`);
    if((raw as {schema?:unknown}|null)?.schema!==1)throw Error('Unknown word bank version');
    return units(raw,o,!o.drafts);
  }catch(error){
    if(!o.drafts)throw error;
    return units(await read(`seed/grade-${o.grade}.json`),o,false);
  }
}

/**
 * Every unit with the number of approved words and sentences, for a unit picker. With `drafts` unapproved records are
 * counted too, and the shipped starter files are used when there is no PHP. For previews only.
 */
export async function listUnits(o:{base?:string;fetch?:typeof fetch;drafts?:boolean}={}):Promise<UnitInfo[]>{
  try{
    const r=await (o.fetch??fetch)((o.base??'../../bank/').replace(/\/?$/,'/')+'api.php?list=1'+(o.drafts?'&drafts=1':''),{cache:'no-cache'});
    if(!r.ok)throw Error('Word bank HTTP '+r.status);
    const raw=await r.json() as {schema?:unknown;units?:unknown}|null;
    if(raw?.schema!==1)throw Error('Unknown word bank version');
    return list<UnitInfo>(raw.units);
  }catch(error){
    if(!o.drafts)throw error;
    const grades=await Promise.all([1,2,3,4,5].map(grade=>loadBank({grade,drafts:true,base:o.base,fetch:o.fetch}).catch(()=>[] as BankUnit[])));
    return grades.flat().map(u=>({grade:u.grade,unit:u.unit,name:u.name,nameTr:u.nameTr,words:u.words.length,sentences:u.sentences.length}));
  }
}

export function shuffled<T>(items:readonly T[],random:()=>number=Math.random):T[]{
  const a=[...items];
  for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
  return a;
}
const same=(a:string,b:string)=>a.trim().toLocaleLowerCase('en')===b.trim().toLocaleLowerCase('en');
/** Turkish glosses may list several meanings ("amca, dayı"); any shared meaning makes a distractor ambiguous. */
export const meanings=(w:BankWord)=>w.tr.toLocaleLowerCase('tr').replace(/\([^)]*\)/g,'').split(',').map(x=>x.trim()).filter(Boolean);
/** Wrong options for a word: same group first, then same type, then the rest. Never a synonym or a spelling variant. */
export function distractors(word:BankWord,pool:readonly BankWord[],count:number,random:()=>number=Math.random):BankWord[]{
  const names=[word.en,...word.alt??[]],mine=meanings(word),picked:BankWord[]=[];
  const rank=(w:BankWord)=>w.group===word.group?0:w.type===word.type?1:2;
  for(const w of shuffled(pool,random).sort((a,b)=>rank(a)-rank(b))){
    if(picked.length>=count)break;
    if(w.id===word.id||[w.en,...w.alt??[]].some(n=>names.some(m=>same(n,m)))||meanings(w).some(m=>mine.includes(m)))continue;
    if(picked.some(p=>same(p.en,w.en)||same(p.tr,w.tr)))continue;
    picked.push(w);
  }
  return picked;
}
export interface QuestionOptions {choices?:number;limit?:number;
  /** Leave out words that do not suit the game, for example long ones. */
  filter?:(word:BankWord)=>boolean;
  direction?:'en-tr'|'tr-en'|'emoji-en';random?:()=>number}
/** Builds a multiple-choice pack for the engine's Session from bank words. */
export function wordQuestions(from:readonly BankUnit[],o:QuestionOptions={}):Curriculum{
  const random=o.random??Math.random,direction=o.direction??'en-tr',pool=from.flatMap(u=>u.words).filter(o.filter??(()=>true));
  const questions:Question[]=[];
  for(const w of shuffled(pool,random)){
    if(questions.length>=(o.limit??500))break;
    if(direction==='emoji-en'&&!w.emoji)continue;
    const show=(x:BankWord)=>direction==='en-tr'?x.tr:x.en;
    const wrong=distractors(w,pool,(o.choices??3)-1,random);
    if(!wrong.length)continue;
    const choices=shuffled([w,...wrong],random);
    questions.push({id:w.id,kind:'word',prompt:direction==='en-tr'?w.en:direction==='tr-en'?w.tr:w.emoji!,choices:choices.map(show),answer:choices.indexOf(w)});
  }
  const u=from[0];
  return {id:from.map(x=>`g${x.grade}u${x.unit}`).join('+'),title:from.length===1?u.name:`Grade ${u?.grade??''}`,
    provenance:'AI Games word bank',approval:pool.length>0&&pool.every(w=>w.approved===true)?'teacher-approved':'demo',questions};
}
/** Word tiles for sentence-building games: "I like apples." -> ["I","like","apples."] */
export const sentenceWords=(s:BankSentence)=>s.en.split(/\s+/);
