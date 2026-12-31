import {describe,expect,it} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import {LINES,MIX,MIXED,NEAR,ROUNDS,SPOTS,WHO,WORDS,clash,mixOf,spotOf,wordOf,type Grade} from '../games/body-words/rules';
import {FRAME} from '../games/body-words/stage';
import voice from '../games/body-words/voice/voice.json';
import parts from '../games/body-words/img/parts.json';
import art from '../games/crazy-weather/img/art.json';
const G:Grade[]=[2,3],bank=(g:Grade)=>(JSON.parse(readFileSync(`bank/seed/grade-${g}.json`,'utf8')).units as {unit:number;words:{id:string;en:string;tr:string;group:string}[]}[]).find(u=>u.unit===3)!.words.filter(w=>['Body parts','Parts of the body'].includes(w.group));
describe('Body Words',()=>{
  it('iki sınıfın da ünitesindeki bütün vücut kelimeleri vardır, bankadaki gibi yazılır ve onaylıdır',()=>{
    const ok=JSON.parse(readFileSync('bank/approved.json','utf8')).items;expect([WHO[2],WHO[3]]).toEqual(['elif','can']);expect(WORDS[3].length).toBeGreaterThan(WORDS[2].length);
    for(const g of G){expect(WORDS[g].map(w=>w.id).sort()).toEqual(bank(g).map(w=>w.id).sort());for(const w of WORDS[g]){expect([w.en,w.tr]).toEqual((({en,tr})=>[en,tr])(bank(g).find(b=>b.id===w.id)!));expect(ok[w.id],w.id).toBeTruthy();}}
  });
  it('her kelime en az bir bölümde vardır, her bölümde bir kez geçer ve yeri çizilidir',()=>{
    for(const g of G){const seen=new Set<string>();for(const r of ROUNDS[g]){expect(new Set(r.words).size).toBe(r.words.length);for(const e of r.words){seen.add(e);expect(wordOf(g,e),e).toBeTruthy();expect(spotOf(r.view,e),r.view+e).toBeTruthy();}const n=r.words.filter(e=>spotOf(r.view,e).side==='L').length;expect(Math.abs(n*2-r.words.length),r.id).toBeLessThanOrEqual(1);}expect([...seen].sort()).toEqual(WORDS[g].map(w=>w.en).sort());}
  });
  it('çizgilerin ucu kameranın gördüğü yerdedir ve birbirine yapışmaz',()=>{
    for(const [v,l] of Object.entries(SPOTS)){const [x0,x1,y0,y1]=FRAME[v as keyof typeof FRAME];for(const s of l)for(const [x,y] of s.to){expect(x>=x0&&x<=x1&&y>=y0&&y<=y1,v+s.en).toBe(true);for(const o of l)if(o!==s)for(const [a,b] of o.to)expect(Math.hypot(a-x,b-y)*(v==='mouth'?3:1),v+s.en+o.en).toBeGreaterThan(.1);}}
    for(const [v,e] of [['mouth','teeth'],['back','feet']] as const)expect(spotOf(v,e).to.length,e).toBeGreaterThan(1);
  });
  it('cümlede kelimenin kendisi geçer, hepsinin kaydı vardır, ses yönerge vermez',()=>{
    for(const g of G)for(const w of WORDS[g]){expect(w.say).toMatch(new RegExp(`\\b${w.hot}\\b`));expect(voice,w.en).toHaveProperty([w.en]);expect(voice,w.say).toHaveProperty([w.say]);}
    for(const l of LINES){expect(voice,l).toHaveProperty([l]);expect(l).not.toMatch(/^(Where|Touch|Put|Find|Show)/);}
  });
  it('karışık soru: dört ayrı kelime, karışacak ikili birlikte gelmez, yanlış yapılan mutlaka sorulur',()=>{
    for(const p of NEAR)expect(clash(p[1],p[0])).toBe(true);
    for(let n=0;n<150;n++)for(const g of G){const miss=[WORDS[g][n%WORDS[g].length].en],l=mixOf(g,miss);expect(l).toHaveLength(MIXED[g]);expect(l.map(q=>q.en)).toContain(miss[0]);expect(new Set(l.map(q=>q.en)).size).toBe(l.length);
      for(const q of l){expect(new Set(q.shown).size,q.en).toBe(4);expect(q.shown).toContain(q.en);expect(q.shown.some(x=>x!==q.en&&clash(x,q.en)),q.en+q.shown).toBe(false);expect(q.shown.every(x=>wordOf(g,x))).toBe(true);expect(spotOf(q.view,q.en)).toBeTruthy();}}
  });
  it('kullanılan çizimler ve arka planlar vardır',()=>{
    const S=art.sheets as Record<string,Record<string,unknown>>;for(const n of ['headback_can','feetback_can','armwave_can','armwave_elif','mouthbig','lash','plaster'])expect(parts).toHaveProperty(n);
    for(const w of ['can','elif'])for(const n of ['legs','feet','body','tee','teea','arm','head','hair','iris','brow'])expect(S[w],w).toHaveProperty(n);for(const n of ['shorts','white','closed','joy','mouth_smile','mouth_laugh','mouth_oh','mouth_talk'])expect(S.all).toHaveProperty(n);
    for(const r of [...ROUNDS[2],...ROUNDS[3],MIX].map(r=>r.room))for(const v of ['wide','tall'])expect(existsSync(`games/crazy-weather/img/${r}-${v}.webp`),r+v).toBe(true);
  });
});
