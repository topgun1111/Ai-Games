// Dünya kelime havuzu: Türkiye bankasından ayrı; her kelimenin resmi ve sesi var, Türkçe yok.
import {describe,expect,it} from 'vitest';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {LEVEL_UNITS,isReady} from '../engine/unit-picker';
import {loadPool,poolTopics,poolUnits,unitOf,type Pool} from '../engine/world-bank';
import {distractors} from '../engine/bank';
import {loadPictures,pictureOf} from '../engine/pictures';
import {voiceKey} from '../engine/sound';

const dir='bank/world/',pool=JSON.parse(readFileSync(dir+'words.json','utf8')) as Pool&{v:number},sheets=JSON.parse(readFileSync(dir+'pictures.json','utf8')) as {v:number;size:number;cols:number;sheets:Record<string,{file:string;rows:number;pictures:string[]}>};
const voices=JSON.parse(readFileSync('bank/voices/index.json','utf8')) as {packs:Record<string,{clips:Record<string,Record<string,unknown>>}>};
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
