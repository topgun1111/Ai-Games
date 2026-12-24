import {readFileSync,existsSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import type {BankUnit,BankWord} from '../engine/bank';
import {listUnits} from '../engine/bank';
import {Chest,Match,OctoBrain,arrange,chestSentences,chooseWords,clash,deal,fits,shortTr,SPRITE,TRICK_EVERY,type Mode} from '../games/match/rules';

const seeded=(n:number)=>()=>{n=(n*1664525+1013904223)%4294967296;return n/4294967296;};
const units:BankUnit[]=[1,2,3,4,5].flatMap(g=>(JSON.parse(readFileSync(`bank/seed/grade-${g}.json`,'utf8')) as {units:BankUnit[]}).units.map(u=>({...u,grade:g})));
const word=(id:string,en:string,tr:string,emoji?:string):BankWord=>({id,en,tr,type:'noun',group:'x',approved:true,emoji});
const four=[word('a','cat','kedi','🐱'),word('b','dog','köpek','🐶'),word('c','bird','kuş'),word('d','fish','balık','🐟')];
const partner=(m:Match,id:number)=>m.cards.find(c=>c.pair===m.cards[id].pair&&c.id!==id)!.id;
const other=(m:Match,id:number)=>m.cards.find(c=>c.pair!==m.cards[id].pair&&c.owner===null)!.id;

describe('match: words',()=>{
  it('every bank unit gives an unambiguous board that fits the clams',()=>{
    for(const u of units)for(const mode of ['tr','pic','sound','mix'] as Mode[]){
      const words=chooseWords(u.words,12,mode,new Set(),seeded(u.grade*100+u.unit)),name=`g${u.grade}u${u.unit} ${mode}`;
      expect(words.length,name).toBeGreaterThanOrEqual(Math.min(7,u.words.length));
      words.forEach((a,i)=>words.slice(i+1).forEach(b=>expect(clash(a,b),`${name}: ${a.en} / ${b.en}`).toBe(false)));
      const cards=deal(words,mode,seeded(5));
      expect(cards.length).toBe(words.length*2);
      expect(cards.filter(c=>c.face==='en').length).toBe(words.length);
      expect(cards.every(c=>c.face!=='pic'||c.word.emoji)).toBe(true);
    }
  });
  it('shared meanings, spellings and pictures never meet on one board',()=>{
    expect(clash(word('1','uncle','amca, dayı'),word('2','brother','erkek kardeş'))).toBe(false);
    expect(clash(word('1','uncle','amca, dayı'),word('2','mum’s brother','dayı'))).toBe(true);
    expect(clash(word('1','orange','turuncu','🟠'),word('2','orange','portakal','🍊'))).toBe(true);
    expect(clash(word('1','mum','anneciğim','👩'),word('2','woman','kadın','👩'))).toBe(true);
  });
  it('shows a short Turkish form and leaves very long names for last',()=>{
    expect(shortTr('fare (bilgisayar)')).toBe('fare');
    expect(shortTr('erkek kardeş, ağabey')).toBe('erkek kardeş');
    expect(shortTr('amca, dayı')).toBe('amca, dayı');
    const u=units.find(u=>u.grade===2&&u.unit===1)!;
    expect(chooseWords(u.words,8,'tr',new Set(),seeded(3)).every(fits)).toBe(true);
  });
  it('brings new words first in the next round',()=>{
    const u=units.find(u=>u.grade===3&&u.unit===6)!,a=chooseWords(u.words,6,'tr',new Set(),seeded(1));
    const b=chooseWords(u.words,6,'tr',new Set(a.map(w=>w.id)),seeded(2));
    expect(b.some(w=>a.includes(w))).toBe(false);
  });
});

describe('match: play',()=>{
  const game=(players:'solo'|'teams'|'octo'='teams',tricks=true)=>new Match(deal(four,'tr',seeded(9)),players,tricks);
  it('a pair keeps the turn, a miss passes it and closes both clams',()=>{
    const m=game(),id=m.cards[0].id;
    expect(m.flip(id).kind).toBe('first');
    expect(m.flip(id).kind).toBe('no');
    const r=m.flip(partner(m,id));
    expect(r.kind).toBe('match');expect(m.turn).toBe(0);expect(m.found).toBe(1);
    const x=m.closed[0].id,y=other(m,x);
    m.flip(x);expect(m.flip(y).kind).toBe('miss');
    expect(m.flip(m.closed[0].id).kind).toBe('no');
    m.close();expect(m.turn).toBe(1);expect(m.cards[x].open).toBe(false);
  });
  it('streaks and the gold pearl pay more, the third pair in a row gives a sonar',()=>{
    const m=game('solo');let total=0,sonar=0;
    while(!m.done){const a=m.closed[0];m.flip(a.id);const r=m.flip(partner(m,a.id));if(r.kind!=='match')throw Error('pair');total+=r.pearls;if(r.sonar)sonar++;}
    expect(total).toBe(1+2+3+3+2);expect(m.scores[0]).toBe(total);expect(sonar).toBe(1);expect(m.sonars[0]).toBe(2);expect(m.stars).toBe(3);
  });
  it('sonar works once and only before a clam is open',()=>{
    const m=game();m.flip(0);expect(m.useSonar()).toBe(false);
    m.flip(partner(m,0));expect(m.useSonar()).toBe(true);expect(m.useSonar()).toBe(false);
  });
  it('Octo comes after every fourth miss, only when allowed, and swaps two closed clams',()=>{
    for(const [players,tricks,want] of [['teams',true,2],['teams',false,0],['octo',true,0]] as const){
      const m=game(players,tricks);let seen=0;
      for(let i=0;i<TRICK_EVERY*2;i++){const a=m.closed[0].id;m.flip(a);const r=m.flip(other(m,a));if(r.kind==='miss'&&r.trick)seen++;m.close();}
      expect(seen).toBe(want);
    }
    const m=game(),before=m.cards.map(c=>c.slot),two=m.swap(seeded(4))!;
    expect(m.cards.filter((c,i)=>c.slot!==before[i])).toHaveLength(2);
    expect(two[0].slot).toBe(before[two[1].id]);expect(new Set(m.cards.map(c=>c.slot)).size).toBe(8);
  });
  it('the octopus always makes a legal move and finishes the board, but not perfectly',()=>{
    let tries=0;
    for(let s=1;s<=30;s++){
      const m=new Match(deal(chooseWords(units[8].words,8,'tr',new Set(),seeded(s)),'tr',seeded(s)),'octo',false),o=new OctoBrain(seeded(s+50));
      for(let n=0;!m.done;n++){
        if(n>400)throw Error('stuck');
        const a=o.pick(m);expect(m.flip(a.id).kind).toBe('first');o.see(a);
        const b=o.pick(m);expect(b).not.toBe(a);if(m.flip(b.id).kind==='miss')m.close();o.see(b);o.rest();
      }
      tries+=m.tries;
    }
    expect(tries/30).toBeGreaterThan(11);expect(tries/30).toBeLessThan(40);
  });
});

describe('match: treasure chest',()=>{
  it('every unit has a sentence for the chest',()=>{for(const u of units)expect(chestSentences([u],2,new Set(),seeded(2)).length,`g${u.grade}u${u.unit}`).toBe(2);});
  it('accepts the words only in order, repeated words from either tile, and pays less for mistakes',()=>{
    const c=new Chest({id:'s',en:'The cat and the dog and me.',tr:'x',type:'statement',group:'g',approved:true},seeded(3));
    expect(c.tiles.map(t=>t.text)).not.toEqual(c.words);
    expect(c.put(c.tiles.find(t=>t.text==='dog')!.id)).toBe(false);
    for(const w of c.words)expect(c.put([...c.tiles].reverse().find(t=>t.text===w&&!t.used)!.id)).toBe(true);
    expect(c.open).toBe(true);expect(c.pearls).toBe(2);
    for(let i=0;i<9;i++)c.mistakes++;expect(c.pearls).toBe(1);
  });
});

describe('match: layout and files',()=>{
  it('places every clam inside the board on all screens',()=>{
    for(const [w,h] of [[380,560],[620,300],[1370,900],[2700,1900],[330,420]])for(const n of [4,8,10,12,14,16,20,24]){
      const s=arrange(n,w,h);expect(s).toHaveLength(n);
      for(const p of s){expect(p.x).toBeGreaterThanOrEqual(-.5);expect(p.y).toBeGreaterThanOrEqual(-.5);expect(p.x+p.w).toBeLessThanOrEqual(w+.5);expect(p.y+p.h).toBeLessThanOrEqual(h+.5);expect(p.w/p.h).toBeCloseTo(SPRITE);}
      s.forEach((a,i)=>s.slice(i+1).forEach(b=>expect(Math.abs(a.x-b.x)>a.w*.85||Math.abs(a.y-b.y)>a.h*.7,`${n} on ${w}x${h}`).toBe(true)));
    }
  });
  it('word pictures exist for the bank',()=>{
    const index=JSON.parse(readFileSync('bank/pictures/index.json','utf8')) as {units:Record<string,{file:string;pictures:string[]}>};
    let missing=0;
    for(const u of units){const p=index.units[`g${u.grade}u${u.unit}`];expect(existsSync('bank/pictures/'+p.file)).toBe(true);for(const w of u.words)if(w.emoji&&!p.pictures.includes(w.emoji))missing++;}
    expect(missing).toBeLessThanOrEqual(6); // England, Scotland, Wales bayrakları
  });
  it('the unit list can be previewed without PHP, but only when asked',async()=>{
    const fake=(async(u:string)=>{const m=/seed\/(grade-\d\.json)/.exec(u);return m?new Response(readFileSync('bank/seed/'+m[1],'utf8')):new Response('<?php',{status:200});}) as unknown as typeof fetch;
    await expect(listUnits({fetch:fake})).rejects.toThrow();
    const all=await listUnits({fetch:fake,drafts:true});
    expect(all).toHaveLength(units.length);expect(all.find(u=>u.grade===2&&u.unit===2)!.words).toBe(units.find(u=>u.grade===2&&u.unit===2)!.words.length);
  });
});
describe('world page',()=>{
  it('never deals a Turkish card',()=>{
    const words=units.flatMap(u=>u.words).slice(0,24);
    for(const mode of ['tr','pic','sound','mix'] as const)expect(deal(words,mode,seeded(4),true).some(c=>c.face==='tr'),mode).toBe(false);
  });
});
