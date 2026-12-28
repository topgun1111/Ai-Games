import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {FACTS,WHO,aKey,answer,everyRound,program,qKey,question} from '../games/champions/rules';
const voice=JSON.parse(readFileSync('games/champions/voice/voice.json','utf8')) as Record<string,[number,number]>;
test('Animal Champions: every question and answer has a recording',()=>{for(const r of everyRound())for(const k of [qKey(r),aKey(r)])expect(voice[k]?.[1],k).toBeGreaterThan(.7);for(const k of ['intro','go','well1','well2','well3','oops','end','turn0','turn1','win0','win1','draw'])expect(voice[k],k).toBeTruthy();});
test('Animal Champions: the facts agree with every contest, with a clear gap',()=>{for(const r of everyRound()){if(r.dim==='strong')continue;for(let i=1;i<r.rank.length;i++)expect(FACTS[r.rank[i-1]][r.dim]!/FACTS[r.rank[i]][r.dim]!,question(r)).toBeGreaterThan(1.5);}});
test('Animal Champions: questions and answers read well',()=>{const t=everyRound().flatMap(r=>[question(r),answer(r)]);expect(t).toContain('The lion is faster than the rabbit.');expect(t).toContain('The rabbit is slower than the lion.');expect(t).toContain('Who is the fastest?');for(const x of t)expect(x).not.toMatch(/undefined/);});
test('Animal Champions: riddles have one answer, the middle animal',()=>{
  for(const r of everyRound().filter(r=>r.kind==='clue')){expect(r.answer).toBe(r.rank[1]);expect(r.rank.filter(w=>question(r).includes(w))).toEqual([r.rank[r.less?0:2]]);}
  expect(everyRound().map(question)).toContain("It's slower than the lion, but it isn't the slowest. Who is it?");expect(everyRound().map(answer)).toContain('The rabbit is faster than the turtle, but slower than the lion.');
});
test('Animal Champions: each level asks its own kinds and never repeats',()=>{
  for(const level of [1,2,3] as const)for(const n of [8,10])for(let i=0;i<200;i++){
    const p=program(level,n),k=p.map(r=>r.kind);expect(p.length).toBe(n);expect(new Set(p.map(r=>r.dim+r.rank)).size).toBe(n);for(const r of p){expect(r.order).toContain(r.answer);expect(r.order.length).toBe(r.kind==='pair'?2:3);}
    if(level===1){expect(k.every(x=>x==='pair')).toBe(true);expect(p.some(r=>r.less)).toBe(false);expect(new Set(p.slice(0,4).map(r=>r.dim)).size).toBe(4);}
    if(level===2){expect(k.filter(x=>x==='most').length).toBe(Math.round(n*.375));expect(k.includes('clue')).toBe(false);}
    if(level===3){expect(k[0]).toBe('most');expect(k.filter(x=>x==='clue').length).toBe(n-Math.round(n*.375));}
  }
});
test('Animal Champions: a hidden animal never takes part',()=>{for(let i=0;i<100;i++)for(const level of [1,2,3] as const){const p=program(level,8,Math.random,w=>w==='lion');expect(p.length).toBeGreaterThan(4);for(const r of p)expect(r.rank).not.toContain('lion');}});
test('Animal Champions: every animal and quality is in the pool with a picture',()=>{const pool=JSON.parse(readFileSync('bank/world/words.json','utf8')) as {words:{id:string;pic?:string}[]};for(const id of [...WHO,'fast','slow','heavy','tall','short','strong'])expect(pool.words.find(w=>w.id===id)?.pic,id).toBeTruthy();});
