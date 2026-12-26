import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {PAIRS,WORDS,again,flight,practice,word} from '../games/echo/rules';
const pool=JSON.parse(readFileSync('bank/world/words.json','utf8')) as {words:{en:string;pic?:string}[]},voice=JSON.parse(readFileSync('games/echo/voice/voice.json','utf8')) as Record<string,[number,number]>;
test('every word has a picture in the pool and a recording',()=>{expect(new Set(WORDS).size).toBe(WORDS.length);for(const w of WORDS){expect(pool.words.find(p=>p.en===w)?.pic,w).toBeTruthy();expect(voice[w]?.[1],w).toBeGreaterThan(.25);}for(const k of ['intro','end','well1','well2','well3'])expect(voice[k],k).toBeTruthy();});
test('a flight never repeats a pair and never keeps the same side three times',()=>{for(let i=0;i<500;i++){const f=flight(8);expect(f.length).toBe(8);expect(new Set(f.map(x=>x.pair)).size).toBe(8);for(const x of f){expect([...x.signs].sort()).toEqual([...PAIRS[x.pair]].sort());expect(x.signs).toContain(word(x));}for(let j=2;j<8;j++)expect(f[j].target===f[j-1].target&&f[j].target===f[j-2].target).toBe(false);}});
test('after a mistake either word can be asked, signs stay',()=>{const f=flight(1)[0],s=new Set<number>();for(let i=0;i<100;i++){const a=again(f);expect(a.signs).toEqual(f.signs);s.add(a.target);}expect(s.size).toBe(2);});
test('practice lists only the pairs missed at first',()=>{expect(practice([{pair:0,gold:true},{pair:2,gold:false}])).toEqual([PAIRS[2]]);});
