import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {LEVELS,WORDS,again,flight,pairsOf,points,practice,word,type Mark} from '../games/echo/rules';
const pool=JSON.parse(readFileSync('bank/world/words.json','utf8')) as {words:{id:string;en:string;pic?:string}[]},voice=JSON.parse(readFileSync('games/echo/voice/voice.json','utf8')) as Record<string,[number,number]>;
test('Echo Cave: every word is in the pool with a picture and has a recording',()=>{
  for(const w of WORDS){const p=pool.words.find(p=>p.en===w);expect(p?.pic,w).toBeTruthy();expect(p?.id,w).toBe(w);expect(voice[w]?.[1],w).toBeGreaterThan(.25);}
  for(const k of ['intro','end','well1','well2','well3','turn0','turn1','win0','win1','draw'])expect(voice[k],k).toBeTruthy();
});
test('Echo Cave: a level has enough pairs and never the same word twice',()=>{for(const l of LEVELS){expect(l.pairs.length).toBeGreaterThanOrEqual(10);const w=l.pairs.flat();expect(new Set(w).size,l.name).toBe(w.length);}});
test('Echo Cave: a flight never repeats a pair and never keeps the same side three times',()=>{
  for(const l of LEVELS)for(let i=0;i<300;i++){const f=flight(l.pairs,10);expect(f.length).toBe(10);expect(new Set(f.map(x=>x.pair)).size).toBe(10);for(const x of f){expect([...x.signs].sort()).toEqual([...x.pair].sort());expect(x.signs).toContain(word(x));}for(let j=2;j<10;j++)expect(f[j].target===f[j-1].target&&f[j].target===f[j-2].target).toBe(false);}
});
test('Echo Cave: after a mistake either word can be asked, the signs stay',()=>{const f=flight(LEVELS[0].pairs,1)[0],s=new Set<number>();for(let i=0;i<100;i++){const a=again(f);expect(a.signs).toEqual(f.signs);s.add(a.target);}expect(s.size).toBe(2);});
test('Echo Cave: hidden words leave with their pair; points and practice',()=>{
  expect(pairsOf(1,w=>w==='cat').length).toBe(LEVELS[0].pairs.length-1);const [a,b]=LEVELS[2].pairs,m:Mark[]=[{pair:a,gold:true,team:0},{pair:b,gold:false,team:1},{pair:b,gold:false,team:-1}];
  expect([points(m,0),points(m,1)]).toEqual([2,1]);expect(practice(m)).toEqual([b,b]);
});
