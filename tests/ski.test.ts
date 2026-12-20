import {describe,it,expect} from 'vitest';
import {SkiRun,pack} from '../games/ski/model';
const step=(r:SkiRun,seconds:number)=>{for(let i=0;i<seconds*20;i++)r.step(.05);};
describe('alpine run',()=>{
 it('does not advance or score before starting',()=>{const r=new SkiRun();step(r,20);expect(r.phase).toBe('ready');expect(r.session.state.points).toBe(0);});
 it('requires crossing a gate and retries wrong choices',()=>{const r=new SkiRun();r.start();r.steer(1);step(r,6.2);expect(r.result).toBe('wrong');expect(r.session.state.points).toBe(0);step(r,1.4);expect(r.session.state.round).toBe(1);r.steer(0);step(r,6.2);expect(r.result).toBe('correct');expect(r.session.state.points).toBe(100);step(r,1.4);expect(r.session.state.round).toBe(2);});
 it('completes all words with one score per gate',()=>{const r=new SkiRun();r.start();for(const q of pack.questions){r.steer(q.answer);step(r,7.4);}expect(r.phase).toBe('complete');expect(r.session.state.points).toBe(800);step(r,20);expect(r.session.state.points).toBe(800);r.start();expect(r.session.state.points).toBe(0);});
 it('pauses time and bounds lane changes',()=>{const r=new SkiRun();r.start();r.steer(22);expect(r.lane).toBe(2);r.paused=true;step(r,9);expect(r.progress).toBe(0);r.steer(0);expect(r.lane).toBe(2);});
});
