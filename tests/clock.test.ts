import {describe,expect,it} from 'vitest';
import {JOBS,MINUTES,check,day,hourAngle,minuteAngle,part,phrase,sentence,shown,times,type Level} from '../games/clock/time';
import voice from '../games/clock/voice/voice.json';
const rng=(s:number)=>()=>{s=(s*16807)%2147483647;return s/2147483647;};
describe('Clock Town',()=>{
  it('reads the clock in words',()=>{
    for(const [t,w] of [[420,"seven o'clock"],[450,'half past seven'],[435,'quarter past seven'],[405,'quarter to seven'],[430,'ten past seven'],[400,'twenty to seven'],[455,'twenty-five to eight'],[715,'five to twelve'],[725,'five past twelve'],[765,'quarter to one'],[1430,'ten to twelve'],[0,"twelve o'clock"]] as const)expect(phrase(t)).toBe(w);
  });
  it('makes an ordered day at every level, only with allowed minutes',()=>{
    for(const l of [1,2,3,4,5] as Level[])for(let s=1;s<200;s++){
      const d=day(l,8,rng(s*7919));expect(d.length).toBe(8);expect(d[0].kind).toBe('listen');expect(d.some(t=>t.kind==='find')).toBe(true);
      d.forEach((t,i)=>{expect(MINUTES[l]).toContain(t.at%60);expect(t.at).toBeGreaterThanOrEqual(t.job.from);expect(t.at).toBeLessThanOrEqual(t.job.to);if(i)expect(t.at).toBeGreaterThan(d[i-1].at);});
    }
  });
  it('has every job at every level',()=>{for(const j of JOBS)for(const l of [1,2,3,4,5] as Level[])expect(times(j,l).length,`${j.id} ${l}`).toBeGreaterThan(0);});
  it('has a recording for everything that can be said',()=>{
    const v=voice as Record<string,unknown>;for(const j of JOBS){expect(v[j.ask]).toBeTruthy();for(let at=j.from;at<=j.to;at+=5)expect(v[sentence({job:j,at,kind:'listen'})],`${j.id} ${at}`).toBeTruthy();}
    for(let t=0;t<720;t+=5)expect(v[`It's ${phrase(t)}.`]).toBeTruthy();
  });
  it('checks the set time and knows morning from evening',()=>{const k={job:JOBS[0],at:420,kind:'listen'} as const;expect(check(420,k)).toBe('right');expect(check(420+1440*3,k)).toBe('right');expect(check(1140,k)).toBe('other-half');expect(check(425,k)).toBe('wrong');});
  it('moves both hands like a real clock',()=>{expect(hourAngle(210)).toBeCloseTo(Math.PI*2*3.5/12);expect(minuteAngle(210)).toBeCloseTo(Math.PI);expect(hourAngle(930)).toBeCloseTo(hourAngle(210));});
  it('shows a job only around its time',()=>{expect(shown(420,420,20)).toBe(1);expect(shown(445,420,20)).toBe(0);expect(shown(5,1435,30)).toBeGreaterThan(.5);expect(part(420)).toBe('in the morning');expect(part(1140)).toBe('in the evening');});
});
