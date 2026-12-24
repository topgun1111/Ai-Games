// Dünya kelime havuzu: Türkiye bankasından ayrı; her kelimenin resmi ve sesi var, Türkçe yok.
import {describe,expect,it} from 'vitest';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {LEVEL_UNITS,isReady} from '../engine/unit-picker';
import {askLines,askWords,loadLines,loadPool,nearLines,poolTopics,poolUnits,unitOf,type Pool,type PoolPattern} from '../engine/world-bank';
import {distractors} from '../engine/bank';
import {loadPictures,pictureOf} from '../engine/pictures';
import {voiceKey} from '../engine/sound';

const dir='bank/world/',pool=JSON.parse(readFileSync(dir+'words.json','utf8')) as Pool&{v:number},sheets=JSON.parse(readFileSync(dir+'pictures.json','utf8')) as {v:number;size:number;cols:number;sheets:Record<string,{file:string;rows:number;pictures:string[]}>};
const voices=JSON.parse(readFileSync('bank/voices/index.json','utf8')) as {packs:Record<string,{clips:Record<string,Record<string,unknown>>}>};
const patterns=(JSON.parse(readFileSync(dir+'patterns.json','utf8')) as {patterns:PoolPattern[]}).patterns;
const files=(hidden?:string[])=>(async(u:string)=>u.includes('api.php')?hidden?new Response(JSON.stringify({schema:1,hidden})):new Response('',{status:404}):new Response(readFileSync(u,'utf8'))) as unknown as typeof fetch;
describe('world word pool',()=>{
  it('has unique ids, known topics and levels, and no Turkish',()=>{
    expect(pool.v).toBe(1);const all=[...pool.words,...pool.sentences],topics=new Set(pool.topics.map(t=>t.id));
    expect(new Set(all.map(x=>x.id)).size).toBe(all.length);expect(new Set(pool.words.map(w=>w.en.toLowerCase())).size).toBe(pool.words.length);
    for(const x of all){expect(topics.has(x.topic),x.id).toBe(true);expect([1,2,3]).toContain(x.level);expect(x.games.length).toBeGreaterThan(0);expect(x.en,x.id).not.toMatch(/[ğışĞİŞçÇöÖ]/);expect(x).not.toHaveProperty('tr');}
  });
  it('every word has a picture and every sheet is used',()=>{
    const packed=Object.values(sheets.sheets).flatMap(s=>s.pictures);expect(new Set(packed).size).toBe(packed.length);
    expect(pool.words.filter(w=>!packed.includes(w.pic)).map(w=>w.id)).toEqual([]);expect(packed.filter(p=>!pool.words.some(w=>w.pic===p))).toEqual([]);
    expect(readdirSync(dir+'pictures').sort()).toEqual(Object.values(sheets.sheets).map(s=>s.file.replace('pictures/','')).sort());
    for(const s of Object.values(sheets.sheets)){expect(existsSync(dir+s.file)).toBe(true);expect(s.pictures.length).toBeLessThanOrEqual(24);expect(statSync(dir+s.file).size).toBeLessThan(2e6);}
  });
  it('every word, sentence and reply is recorded in the pack of its topic',()=>{
    const missing:string[]=[];
    for(const x of [...pool.words,...pool.sentences]){const c=voices.packs['w-'+x.topic]?.clips;if(!c?.main?.[voiceKey(x.en)])missing.push(x.id);if('reply' in x&&x.reply&&!c?.second?.[voiceKey(x.reply)])missing.push(x.id+' reply');}
    expect(missing).toEqual([]);
  });
  it('has enough topics at every level for a game',()=>{for(const level of [1,2,3])expect(poolUnits(pool).filter(u=>u.grade===level&&isReady(u,{words:6})).length).toBeGreaterThan(LEVEL_UNITS);});
  it('the cowboy game added the numbers to one hundred and its own words',()=>{
    const mine=pool.words.filter(w=>w.games.includes('cowboy'));expect(mine.filter(w=>w.topic==='numbers')).toHaveLength(101);expect(mine.map(w=>w.en)).toEqual(expect.arrayContaining(['zero','forty-two','one hundred','cowboy','sheriff','cactus','horseshoe']));
  });
  it('loads without PHP, and leaves out what the teacher has hidden',async()=>{
    expect((await loadPool({base:'bank/',fetch:files()})).words).toHaveLength(pool.words.length);
    const p=await loadPool({base:'bank/',fetch:files(['apple'])});expect(p.words.some(w=>w.id==='apple')).toBe(false);expect(p.words).toHaveLength(pool.words.length-1);
  });
  it('gives the games ordinary units with pictures and wrong answers',async()=>{
    const [animals]=await poolTopics(['animals'],{level:1,base:'bank/',fetch:files()});expect(animals.pack).toBe('w-animals');
    const pictures=await loadPictures([animals],{base:'bank/pictures/',fetch:files(),image:async()=>true});expect(animals.words.every(w=>!!pictureOf(w))).toBe(true);
    const el={textContent:'x',style:{} as Record<string,string>};pictures.show(el as unknown as HTMLElement,pictureOf(animals.words[0])!);expect(el.style.backgroundImage).toContain('bank/world/pictures/');expect(el.textContent).toBe('');
    expect(distractors(animals.words[0],animals.words,3)).toHaveLength(3);
    const numbers=unitOf(pool,'numbers',3);expect(numbers.words).toHaveLength(50);
  });
});
describe('sentences for every game',()=>{
  const load=(hidden?:string[])=>loadLines({base:'bank/',fetch:files(hidden)}),byId=new Map(pool.words.map(w=>[w.id,w]));
  it('patterns are filled, use known words and never leave an empty slot',()=>{
    expect(new Set(patterns.map(p=>p.id)).size).toBe(patterns.length);expect(patterns.length).toBeGreaterThan(45);
    for(const p of patterns){expect(p.lines.length,p.id).toBeGreaterThan(2);for(const l of p.lines){
      expect(l.en+(l.reply??''),l.id).not.toMatch(/[{}*]|undefined|  /);expect(l.en).toMatch(/^[A-Z].*[.?!]$/);expect(l.level).toBeGreaterThanOrEqual(p.level);
      for(const f of l.fill)if(!/^(left|right|he|she|time:\d+)$/.test(f)){expect(byId.has(f),f).toBe(true);expect(byId.get(f)!.level,l.en).toBeLessThanOrEqual(l.level);}
    }}
  });
  it('says a or an, some, and the right plural',()=>{
    const all=patterns.flatMap(p=>p.lines.map(l=>l.en));
    for(const t of ["I'd like an apple, please.","I'd like some bread, please.","I'd like some chips, please.","She's wearing a uniform.",'Do you like cherries?','Do you like pizza?','Butterflies can fly.','Fish can swim.'])expect(all).toContain(t);
    for(const t of all){expect(t,t).not.toMatch(/\ba [aeio]/);expect(t).not.toMatch(/\ban [^aeiou]/i);}
  });
  it('every sentence made from a pattern is recorded',()=>{
    const missing:string[]=[];for(const p of patterns){const c=voices.packs['p-'+p.topic]?.clips;if(p.ask&&!c?.main?.[voiceKey(p.ask)])missing.push(p.ask);for(const l of p.lines){if(!c?.main?.[voiceKey(l.en)])missing.push(l.en);if(l.reply&&!c?.second?.[voiceKey(l.reply)])missing.push(l.reply);}}
    expect(missing).toEqual([]);
  });
  it('every topic has sentences, and most written ones know their words',async()=>{
    const p=await load();for(const t of pool.topics)expect(askLines(p,{topic:t.id}).length,t.id).toBeGreaterThan(4);
    expect(pool.sentences.filter(s=>s.words?.length).length/pool.sentences.length).toBeGreaterThan(.85);for(const s of pool.sentences)for(const w of s.words??[])expect(byId.has(w)).toBe(true);
    expect(pool.sentences.find(s=>s.en==='I like cheese and bread.')!.words).toEqual(['cheese','bread']);
  });
  it('finds a word by what it is for, whatever its topic',()=>{
    const town=askWords(pool,{tag:'town'}).map(w=>w.id);expect(town).toEqual(expect.arrayContaining(['restaurant','library','bank','museum']));
    expect(askWords(pool,{tag:'furniture',level:1,count:4})).toHaveLength(4);expect(askWords(pool,{tag:'food',level:1}).every(w=>w.level===1)).toBe(true);
    for(const w of pool.words)if(w.opposite)expect(byId.has(w.opposite),w.id).toBe(true);
  });
  it('gives a game the sentences it asks for',async()=>{
    const p=await load(),o=askLines(p,{use:'order',level:1,count:10});expect(o).toHaveLength(10);expect(new Set(o.map(l=>l.id)).size).toBe(10);expect(o.every(l=>l.level===1&&l.pack==='p-food'&&l.words.length===1)).toBe(true);
    expect(askLines(p,{words:['honey']}).length).toBeGreaterThan(3);expect(askLines(p,{use:'direction',topic:'town'}).some(l=>l.en==='Turn left.')).toBe(true);
    const mine=askLines(p,{pattern:'p-turn',only:['bank','school']});expect(mine.length).toBeGreaterThan(1);expect(mine.every(l=>['bank','school'].includes(l.fill[1]))).toBe(true);
    expect(new Set(p.lines.map(l=>l.id)).size).toBe(p.lines.length);
  });
  it('makes wrong answers that are close to the right one',async()=>{
    const p=await load();for(const l of askLines(p,{pattern:['p-route','p-put','p-order-with'],count:20})){const w=nearLines(l,p,2);expect(w).toHaveLength(2);expect(new Set([l,...w].map(x=>x.en)).size).toBe(3);expect(w[0].pattern).toBe(l.pattern);}
  });
  it('hides a pattern, and every made sentence with a hidden word',async()=>{
    const p=await load(['honey','p-turn']);expect(p.lines.some(l=>l.pattern&&l.fill.includes('honey'))).toBe(false);expect(p.lines.some(l=>l.pattern==='p-turn')).toBe(false);expect(p.lines.some(l=>l.pattern==='p-stop')).toBe(true);
  });
});
