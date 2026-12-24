import {describe,expect,it} from 'vitest';
import {GAP,JOBS,MINUTES,SAME_ROOM,check,day,hourAngle,minuteAngle,options,part,phrase,points,reach,sentence,shown,times,visible,type Level} from '../games/clock/time';
import {ENOUGH,PLACES,choose,firstPlace,loadCourse} from '../games/clock/course';
import {readFileSync} from 'node:fs';
import type {BankUnit} from '../engine/bank';
import voice from '../games/clock/voice/voice.json';
const LEVELS=[1,2,3,4,5] as Level[];
const rng=(s:number)=>()=>{s=(s*16807)%2147483647;return s/2147483647;};
describe('Clock Town',()=>{
  it('reads the clock in words',()=>{
    for(const [t,w] of [[420,"seven o'clock"],[450,'half past seven'],[435,'quarter past seven'],[405,'quarter to seven'],[430,'ten past seven'],[400,'twenty to seven'],[455,'twenty-five to eight'],[715,'five to twelve'],[725,'five past twelve'],[765,'quarter to one'],[1430,'ten to twelve'],[0,"twelve o'clock"]] as const)expect(phrase(t)).toBe(w);
  });
  it('makes a full ordered day at every level for one player and for teams',()=>{
    for(const l of LEVELS)for(const n of [8,10])for(let s=1;s<150;s++){
      const d=day(l,n,JOBS,rng(s*7919));expect(d.length,`${l} ${n}`).toBe(n);expect(d[0].kind).toBe('listen');for(const k of ['find','read'])expect(d.some(t=>t.kind===k)).toBe(true);
      d.forEach((t,i)=>{expect(MINUTES[l]).toContain(t.at%60);expect(t.at).toBeGreaterThanOrEqual(t.job.from);expect(t.at).toBeLessThanOrEqual(t.job.to);if(t.kind==='read')expect(t.job.room).not.toBe('square');
        for(const p of d.slice(0,i))expect(t.at-p.at).toBeGreaterThanOrEqual(p.job.room===t.job.room?SAME_ROOM:GAP);});
    }
  });
  it('uses every job sooner or later',()=>{for(const l of LEVELS){const seen=new Set<string>();for(let s=1;s<120;s++)day(l,8,JOBS,rng(s*31+7)).forEach(t=>seen.add(t.job.id));expect(seen.size,`level ${l}`).toBe(JOBS.length);}});
  it('gives three different answers, one of them right',()=>{for(const l of LEVELS)for(const j of JOBS)for(const at of times(j,l))for(let s=1;s<6;s++){const o=options(at,l,rng(s*97+at));expect(new Set(o.map(phrase)).size).toBe(3);expect(o.filter(x=>x===at).length).toBe(1);}});
  it('confuses past with to in the reading questions',()=>{let n=0;for(let s=1;s<60;s++)if(options(435,3,rng(s*53)).map(phrase).includes('quarter to eight'))n++;expect(n).toBeGreaterThan(20);});
  it('counts team points: gold 2, silver 1, nobody 0',()=>{const m=[{team:0,gold:true},{team:1,gold:false},{team:-1,gold:false},{team:1,gold:true}];expect([points(m,0),points(m,1)]).toEqual([2,3]);});
  it('has every job at every level',()=>{for(const j of JOBS)for(const l of LEVELS)expect(times(j,l).length,`${j.id} ${l}`).toBeGreaterThan(0);});
  it('has a recording for everything that can be said',()=>{
    const v=voice as Record<string,unknown>;for(const j of JOBS){expect(v[j.ask]).toBeTruthy();for(let at=j.from;at<=j.to;at+=5)expect(v[sentence({job:j,at,kind:'listen'})],`${j.id} ${at}`).toBeTruthy();}
    for(let t=0;t<720;t+=5)expect(v[`It's ${phrase(t)}.`]).toBeTruthy();
  });
  it('takes its sentences from the world pool and leaves out what is hidden there',()=>{
    const made=(JSON.parse(readFileSync('bank/world/patterns.json','utf8')) as {patterns:{id:string;ask?:string;lines:{en:string;fill:string[]}[]}[]}).patterns;
    for(const j of JOBS){const p=made.find(p=>p.id==='p-clock-'+j.id)!;expect(p.ask).toBe(j.ask);for(const l of p.lines)expect(l.en).toBe(sentence({job:j,at:Number(l.fill[0].slice(5)),kind:'listen'}));}
    expect(visible(JOBS,new Set(['p-clock-tv'])).map(j=>j.id)).toEqual(JOBS.map(j=>j.id).filter(i=>i!=='tv'));expect(visible(JOBS,new Set(JOBS.map(j=>'p-clock-'+j.id)))).toBe(JOBS);
  });
  it('checks the set time and knows morning from evening',()=>{const k={job:JOBS[0],at:420,kind:'listen'} as const;expect(check(420,k)).toBe('right');expect(check(420+1440*3,k)).toBe('right');expect(check(1140,k)).toBe('other-half');expect(check(425,k)).toBe('wrong');});
  it('moves both hands like a real clock',()=>{expect(hourAngle(210)).toBeCloseTo(Math.PI*2*3.5/12);expect(minuteAngle(210)).toBeCloseTo(Math.PI);expect(hourAngle(930)).toBeCloseTo(hourAngle(210));});
  it('never shows two neighbouring jobs at once',()=>{for(let s=1;s<80;s++){const d=day(5,10,JOBS,rng(s*17)).map(t=>t.at);for(let t=360;t<1380;t+=1)expect(d.filter(a=>shown(t,a,reach(a,d,34))>0).length).toBeLessThanOrEqual(1);}});
  it('shows a job only around its time',()=>{expect(shown(420,420,20)).toBe(1);expect(shown(445,420,20)).toBe(0);expect(shown(5,1435,30)).toBeGreaterThan(.5);expect(part(420)).toBe('in the morning');expect(part(1140)).toBe('in the evening');});
});
describe('Clock Town and the word bank',()=>{
  const seed=(g:number)=>(JSON.parse(readFileSync(`bank/seed/grade-${g}.json`,'utf8')) as {units:BankUnit[]}).units.map(u=>({...u,grade:g,words:u.words.map(w=>({...w,approved:true}))}));
  const all=[3,4,5].flatMap(seed);
  it('finds every daily job in the bank, with its Turkish',()=>{const c=choose(all,{grade:5});expect(c.approved).toBe(true);expect(c.jobs.map(j=>j.id)).toEqual(JOBS.map(j=>j.id));expect(c.jobs.find(j=>j.id==='bed')!.tr).toBe('yatmak');});
  it('leaves out what the teacher did not approve',()=>{const u=all.map(x=>({...x,words:x.words.map(w=>({...w,approved:w.en!=='watch TV'}))}));expect(choose(u,{grade:4}).jobs.some(j=>j.id==='tv')).toBe(false);});
  it('uses the ready list when there is too little',()=>{const u=all.map(x=>({...x,words:x.words.filter(w=>w.en==='wake up')}));expect(choose(u,{grade:5})).toEqual({jobs:JOBS,approved:false});expect(choose([],{grade:3}).approved).toBe(false);});
  it('never takes words of a higher grade',()=>{const only5=all.filter(u=>u.grade===5);expect(choose(only5,{grade:3}).approved).toBe(false);});
  it('makes a day from one approved unit at every level',()=>{const c=choose(all.filter(u=>u.grade===4&&u.unit===5),{grade:4});expect(c.jobs.length).toBeGreaterThanOrEqual(ENOUGH);for(const l of LEVELS)for(let s=1;s<60;s++)expect(day(l,8,c.jobs,rng(s*11)).length,`level ${l}`).toBeGreaterThanOrEqual(7);});
  it('opens the unit in the link',()=>{expect(firstPlace(PLACES,'?grade=4&unit=5').place.level).toBe(2);expect(firstPlace(PLACES,'?grade=5&unit=9').place.unit).toBe(2);expect(firstPlace(PLACES,'','5-4').place.unit).toBe(4);expect(firstPlace(PLACES,'?grade=1&unit=1')).toEqual({place:PLACES[0],linked:false});});
  it('still opens without the bank',async()=>{const c=await loadCourse(PLACES[1],{fetch:async()=>{throw Error('offline');}});expect(c.jobs.length).toBe(JOBS.length);});
});
