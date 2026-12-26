import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {ACTS,BUBBLES,Bubbles,LINES,cardsOf,check,listOf,ordersOf,pairsOf,partsOf,points,sentenceOf,totalOf,trayOf,type Which} from '../games/free-time/rules';
import voice from '../games/free-time/voice/voice.json';
const SETS:Which[]=['1','2','all'],act=(en:string)=>ACTS.find(a=>a.en===en)!,pair={like:act('fishing'),not:act('playing the piano')};
describe('Free Time Club',()=>{
  it('etkinlikler 4. sınıf bankasındadır; yazılış ve emoji aynıdır',()=>{
    const words=JSON.parse(readFileSync('bank/seed/grade-4.json','utf8')).units.flatMap((u:{words:unknown[]})=>u.words);
    for(const a of ACTS){const w=words.find((w:{id:string})=>w.id===a.id);expect(w?.en).toBe(a.word);expect(w.emoji??'').toBe(a.emoji);}
    expect(ACTS).toHaveLength(32);expect(SETS.map(s=>listOf(s).length)).toEqual([16,16,32]);
  });
  it('4. ünitenin bütün etkinlikleri vardır',()=>{
    const unit=JSON.parse(readFileSync('bank/seed/grade-4.json','utf8')).units.find((u:{unit:number})=>u.unit===4),ids=new Set(ACTS.map(a=>a.id));
    // Etkinlik olmayanlar: marbles (play with marbles vardır), like, slowly, free time, love
    expect(unit.words.filter((w:{id:string})=>!ids.has(w.id)).map((w:{en:string})=>w.en)).toEqual(['marbles','like','slowly','free time','love']);
  });
  it('okunan her şeyin kaydı vardır',()=>{const has=(v:'main'|'second',l:string)=>expect((voice[v] as unknown as Record<string,number[]>)[l]?.[1],v+' '+l).toBeGreaterThan(.15);for(const l of LINES.both){has('main',l);has('second',l);}for(const l of LINES.main)has('main',l);});
  it('çiftlerde her etkinlik tam bir kez geçer',()=>{for(const s of SETS)for(let i=0;i<30;i++){const p=pairsOf(s);expect(p).toHaveLength(totalOf('build',s));expect(new Set(p.flatMap(x=>[x.like,x.not])).size).toBe(listOf(s).length);}});
  it('balonlarda her etkinlik tam bir kez istenir, balonlar hep farklıdır',()=>{for(const s of SETS)for(let i=0;i<30;i++){const b=new Bubbles(s),seen:string[]=[];while(!b.done){expect(new Set(b.shown).size).toBe(BUBBLES);const a=b.ask();expect(b.shown).toContain(a);seen.push(a.en);b.pop(a);}expect(seen.sort()).toEqual(listOf(s).map(a=>a.en).sort());}});
  it('ayırma kartlarında iki doğru, iki yanıltıcı vardır',()=>{for(let i=0;i<50;i++){const c=cardsOf(pair,'2');expect(new Set(c).size).toBe(4);expect(c).toContain(pair.like);expect(c).toContain(pair.not);}});
  it('cümleler',()=>{expect(sentenceOf(pair)).toBe("I like fishing, but I don't like playing the piano.");expect(partsOf(pair,true)).toEqual(["I don't like playing the piano,",'but I like fishing.']);});
  it('iki sıra da doğrudur; yanlışta doğru baş kalır',()=>{
    for(const l of ['easy','hard'] as const){const [a,b]=ordersOf(pair,l);expect(check(a,pair,l)).toMatchObject({ok:true,back:false});expect(check(b,pair,l)).toMatchObject({ok:true,back:true});for(let i=0;i<50;i++){const t=trayOf(pair,l);expect([...t].sort()).toEqual([...a].sort());expect(check(t,pair,l).ok).toBe(false);}}
    expect(check(['I','like','playing the piano','but','I',"don't",'like','fishing'],pair,'easy')).toMatchObject({ok:false,good:2,next:'fishing'});expect(check(['I',"don't"],pair,'easy')).toMatchObject({good:2,back:true,next:'like'});expect(check([],pair,'hard').next).toBe('I');
  });
  it('puan',()=>expect(points([{team:0,gold:true},{team:1,gold:false},{team:0,gold:false}],0)).toBe(2));
});
