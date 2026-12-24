// Word Wheel kuralları: çark, puan, sıra ve İngilizce sorular. Bütün ünitelerde gerçek bankayla denenir.
import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {ARC,Deck,Game,SLICES,SOLO,angleOf,gapQuiz,pickSlice,replyQuiz,sliceAt,wordQuiz,type Mode,type Quiz} from '../games/wheel/rules';
import {alike,sameSound} from '../games/wheel/alike';
import {loadPictures,pictureOf} from '../engine/pictures';
import type {BankUnit} from '../engine/bank';

const units=[1,2,3,4,5].flatMap(g=>(JSON.parse(readFileSync(`bank/seed/grade-${g}.json`,'utf8')).units as BankUnit[]).map(u=>({...u,grade:g})));
await loadPictures(units,{base:'bank/pictures/',fetch:(async(u:string)=>new Response(readFileSync(u,'utf8'))) as unknown as typeof fetch,image:async()=>true});
const rng=(seed:number)=>()=>{seed=(seed*1664525+1013904223)%4294967296;return seed/4294967296;};
const kind=(k:string)=>SLICES.findIndex(s=>s.kind===k);

describe('wheel',()=>{
  it('the pointer shows the slice that was picked, anywhere inside it',()=>{
    for(let i=0;i<SLICES.length;i++)for(const off of [-.4,0,.4])expect(sliceAt(angleOf(i,off)+6*Math.PI)).toBe(i);
    expect(ARC*20).toBeCloseTo(2*Math.PI);
  });
  it('every slice can come; without points BONUS and BANKRUPT never do',()=>{
    const r=rng(1),some=new Set<number>(),zero=new Set<string>();
    for(let i=0;i<4000;i++){some.add(pickSlice(500,r));zero.add(SLICES[pickSlice(0,r)].kind);}
    expect(some.size).toBe(20);expect([...zero].sort()).toEqual(['lose','points']);
  });
  it('points, bonus, bankrupt, lose a turn; teams get equal turns',()=>{
    const g=new Game(3,2);
    expect(g.land(3)).toEqual({kind:'question',points:1000});g.answer(true);g.next();
    expect([g.scores,g.turn]).toEqual([[1000,0,0],1]);g.land(0);g.answer(false);g.next();
    expect(g.land(kind('lose'))).toEqual({kind:'lose'});g.next();expect([g.turn,g.round]).toEqual([0,2]);
    expect(g.land(kind('bonus'))).toEqual({kind:'bonus',before:1000});expect([g.scores[0],g.left[0]]).toEqual([2000,1]);
    expect(g.land(kind('bankrupt'))).toEqual({kind:'bankrupt',before:2000});g.next();
    g.land(0);g.answer(true);g.next();expect(g.done).toBe(false);g.land(4);g.answer(true);expect(g.done).toBe(true);
    expect(g.scores).toEqual([0,700,500]);expect(g.ranking.map(x=>[x.team,x.place])).toEqual([[1,1],[2,2],[0,3]]);
  });
  it('single player: wrong answers and LOSE A TURN take hearts, BANKRUPT keeps the best score',()=>{
    const g=new Game(1,SOLO.turns,SOLO.hearts);
    g.land(3);g.answer(true);g.next();g.land(kind('bonus'));expect([g.scores[0],g.top,g.left[0],g.hearts]).toEqual([2000,2000,19,3]);
    g.land(kind('bankrupt'));g.next();expect([g.scores[0],g.top,g.hearts,g.round]).toEqual([0,2000,3,3]);
    g.land(kind('lose'));g.next();g.land(0);g.answer(false);g.next();expect([g.hearts,g.done]).toEqual([1,false]);
    g.land(0);g.answer(false);expect([g.hearts,g.done]).toEqual([0,true]);
    const all=new Game(1,SOLO.turns,SOLO.hearts);for(let i=0;i<SOLO.turns;i++){expect(all.done).toBe(false);all.land(0);all.answer(true);all.next();}
    expect([all.done,all.hearts,all.top]).toEqual([true,3,14000]);
    const team=new Game(2,1);team.land(0);team.answer(false);team.next();expect([team.solo,team.done]).toEqual([false,false]);
  });
});
describe('questions',()=>{
  const words=(u:BankUnit)=>new Map(u.words.map(w=>[w.en.replace(/'/g,'’').toLowerCase(),w]));
  const check=(q:Quiz,u:BankUnit)=>{
    const at=`${q.id} ${q.kind} ${q.options.map(o=>o.text??o.picture).join(' / ')}`;
    expect(q.options.length,at).toBeGreaterThanOrEqual(3);expect(new Set(q.options.map(o=>o.text??o.picture)).size,at).toBe(q.options.length);
    for(const t of [q.ask,q.text,...q.options.map(o=>o.text)])if(t)expect(u.words.some(w=>w.tr===t&&w.en.toLowerCase()!==t.toLowerCase())||u.sentences.some(x=>x.tr===t||x.replyTr===t),at).toBe(false); // yalnız İngilizce
    if(q.kind==='picture'||q.kind==='gap'){expect(q.picture,at).toBe(pictureOf(q.word!));
      for(const [i,o] of q.options.entries())if(i!==q.answer){const w=words(u).get(o.text!.toLowerCase());expect(w,at).toBeTruthy();expect(alike(w!.en,q.word!.en),at).toBe(false);expect(pictureOf(w!),at).not.toBe(q.picture);}}
    if(q.kind==='find'){expect(q.options[q.answer].picture,at).toBe(pictureOf(q.word!));}
    if(q.kind==='listen'){expect(q.voice).toBe(q.word!.en);for(const [i,o] of q.options.entries())if(i!==q.answer&&o.text)expect(sameSound(o.text,q.voice!),at).toBe(false);}
    if(q.kind==='gap'){expect(q.text,at).toContain('_____');expect(q.text!.replace('_____',q.options[q.answer].text!).toLowerCase(),at).toBe(q.say.replace(/'/g,'’').toLowerCase());}
  };
  it('every unit gives a whole game in every mode, without repeating while something is new',()=>{
    for(const u of units)for(const mode of ['mix','pictures','listening','sentences'] as Mode[])for(const sound of [true,false]){
      const deck=new Deck([u],mode,sound,rng(u.grade*100+u.unit)),seen:string[]=[];
      for(let i=0;i<16;i++){const q=deck.next();expect(q,`g${u.grade}u${u.unit} ${mode} ${sound}`).not.toBeNull();check(q!,u);if(!sound)expect(q!.kind).not.toBe('listen');seen.push(q!.id);}
      if(u.words.filter(w=>pictureOf(w)).length>=30&&mode==='mix')expect(new Set(seen).size,`g${u.grade}u${u.unit}`).toBe(16);
    }
  });
  it('a whole grade works too',()=>{const g=units.filter(u=>u.grade===5),deck=new Deck(g,'mix',true,rng(3)),all={...g[0],words:g.flatMap(u=>u.words)};for(let i=0;i<120;i++)check(deck.next()!,all);});
  it('look-alikes are kept apart',()=>{
    for(const [a,b] of [['kid','boy'],['canteen','lunch hall'],['hair','long hair'],['teacher','teach'],['big','elephant'],['breakfast','have breakfast'],['parent','mother'],['today','now'],['often','sometimes'],['handsome','man'],['December','winter']])expect(alike(a,b),a+' '+b).toBe(true);
    for(const [a,b] of [['kitchen','bedroom'],['red','blue'],['Monday','Tuesday'],['library','garden'],['January','July'],['always','never']])expect(alike(a,b),a+' '+b).toBe(false);
    expect(sameSound('week','weak')).toBe(true);
  });
  it('the gap takes the longest word and keeps the capital at the start',()=>{
    const u=structuredClone(units.find(x=>x.grade===2&&x.unit===2)!),s=(en:string)=>({...u.sentences[0],id:'x',en});
    const q=gapQuiz(s('This is my pencil case.'),u.words,rng(1))!;expect([q.text,q.options[q.answer].text]).toEqual(['This is my _____.','pencil case']);
    const c=gapQuiz(s('Scissors, please.'),u.words,rng(1))!;expect([c.text,c.options[c.answer].text]).toEqual(['_____, please.','Scissors']);
    expect(gapQuiz(s('A desk and a desk.'),u.words,rng(1))).toBeNull();
  });
  it('answers to questions come from different kinds',()=>{
    const all=units.flatMap(u=>u.sentences);let n=0;for(const s of all){const q=replyQuiz(s,all,rng(9));if(q){n++;expect(q.options[q.answer].text).toBe(s.reply!.replace(/'/g,'’'));}}
    expect(n).toBeGreaterThan(50);
  });
  it('a word without a picture is asked by listening only',()=>{
    const u=units.find(x=>x.grade===2&&x.unit===1)!,w={...u.words.find(x=>x.en==='Monday')!};delete w.picture; // bankanın hepsi resimli; öğretmenin eklediği kelime resimsiz olabilir
    expect(wordQuiz(w,'picture',u.words)).toBeNull();expect(wordQuiz(w,'listen',u.words)!.options.every(o=>o.text)).toBe(true);
  });
});
