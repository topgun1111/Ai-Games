// Kovboy oyunu: sorular doğru, şıklar tek anlamlı ve her cümlenin kaydı var mı?
import {describe,expect,it} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import {LEVELS,STOPS,Score,THINGS,ask,lookalikes,perStop,round,spots,word,type Kind,type Level} from '../games/cowboy/rules';
const seeded=(s:number)=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const KINDS:Kind[]=['hear','read','write','after','before','between','plus','minus','big','small','count','missing','even','odd'];
const every=(f:(a:ReturnType<typeof ask>,level:Level)=>void)=>{for(const level of [1,2,3] as Level[])for(const k of KINDS)for(let i=0;i<300;i++)f(ask(k,level,seeded(i*31+level)),level);};
describe('cowboy numbers',()=>{
  it('spells every number to one hundred',()=>{
    expect([0,7,13,20,21,40,99,100].map(word)).toEqual(['zero','seven','thirteen','twenty','twenty-one','forty','ninety-nine','one hundred']);
    expect(new Set(Array.from({length:101},(_,i)=>word(i))).size).toBe(101);
  });
  it('has three different targets from 0 to 100 and one right answer',()=>{
    every((a,level)=>{
      expect(new Set(a.values).size,JSON.stringify(a)).toBe(3);for(const v of a.values){expect(Number.isInteger(v)&&v>=0&&v<=100,JSON.stringify(a)).toBe(true);}
      const n=a.values[a.answer];expect(n).toBeGreaterThan(0);expect(n,JSON.stringify(a)).toBeLessThanOrEqual(LEVELS[level].to);
      expect(a.labels).toEqual(a.values.map(v=>a.words?word(v):String(v)));
    });
  });
  it('the answer is right for every kind of question',()=>{
    const num=(s:string)=>Array.from({length:101},(_,i)=>i).find(i=>word(i)===s)!;
    every(a=>{
      const n=a.values[a.answer],w=a.say;let m:RegExpMatchArray|null;
      if((m=w.match(/^Hit (.+)!$/)))expect(n).toBe(num(m[1]));
      if((m=w.match(/after (.+)\?$/)))expect(n).toBe(num(m[1])+1);
      if((m=w.match(/before (.+)\?$/)))expect(n).toBe(num(m[1])-1);
      if((m=w.match(/between (.+) and (.+)\?$/)))expect([num(m[1])+1,num(m[2])-1]).toEqual([n,n]);
      if((m=w.match(/is (.+) plus (.+)\?$/)))expect(n).toBe(num(m[1])+num(m[2]));
      if((m=w.match(/is (.+) minus (.+)\?$/)))expect(n).toBe(num(m[1])-num(m[2]));
      if(a.kind==='big')expect(n).toBe(Math.max(...a.values));if(a.kind==='small')expect(n).toBe(Math.min(...a.values));
      if(a.kind==='even'||a.kind==='odd')expect(a.values.filter(v=>v%2===(a.kind==='even'?0:1))).toEqual([n]);
      if(a.count)expect(a.count.n).toBe(n);
      if(a.row){const at=a.row.indexOf(null),k=at>1?a.row[1]!-a.row[0]!:a.row[3]!-a.row[2]!;expect(a.row[at-1]!+k).toBe(n);expect(a.values.filter(v=>a.row!.includes(v))).toEqual([]);}
      if(a.kind==='read')expect(num(a.big!)).toBe(n);if(a.kind==='write'){expect(a.big).toBe(String(n));expect(a.words).toBe(true);}
    });
  });
  it('wrong answers look or sound alike',()=>{expect(lookalikes(13,1,100)).toContain(30);expect(lookalikes(50,1,100)).toContain(15);expect(lookalikes(42,1,100)).toContain(24);expect(lookalikes(19,1,20).every(x=>x<=20)).toBe(true);});
  it('builds a whole game without the same number twice in a row of kinds',()=>{
    for(const level of [1,2,3] as Level[])for(const teams of [false,true])for(let i=0;i<60;i++){
      const l=round(level,teams,seeded(i));expect(l).toHaveLength(STOPS.length*perStop(teams));expect(l[0].kind).toBe('hear');
      for(let k=1;k<l.length;k++)expect(l[k].kind).not.toBe(l[k-1].kind);
      expect(new Set(l.map(a=>a.values[a.answer])).size).toBeGreaterThanOrEqual(l.length-2);
    }
  });
  it('scores the first shot highest and gives a badge',()=>{
    const s=new Score();expect(s.hit(0,0,0)).toBe(150);expect(s.hit(0,0,20)).toBe(110);expect(s.hit(0,1,1)).toBe(50);expect(s.hit(1,2,1)).toBe(10);
    expect(s.points).toEqual([310,10]);expect([s.gold,s.best,s.rank]).toEqual([2,2,1]);s.miss(7);s.miss(7);expect(s.missed).toEqual([7]);
  });
  it('places three targets that do not touch',()=>{for(const tall of [true,false])for(let i=0;i<40;i++){const {list}=spots(tall,'',seeded(i));expect(list).toHaveLength(3);for(let k=1;k<3;k++){const a=list[k-1],b=list[k];if(a.how===b.how)expect(b.x-a.x).toBeGreaterThan(2);}}});
});
describe.runIf(existsSync('games/cowboy/voice/voice.json'))('cowboy voices',()=>{
  it('every sentence is recorded',()=>{
    const v=JSON.parse(readFileSync('games/cowboy/voice/voice.json','utf8')) as Record<string,unknown>;
    every(a=>expect(v[a.say],a.say).toBeTruthy());for(let i=0;i<=100;i++)expect(v[`That's ${word(i)}.`]).toBeTruthy();
    for(const t of THINGS)expect(v[`How many ${t.many} can you see?`]).toBeTruthy();
  });
});
