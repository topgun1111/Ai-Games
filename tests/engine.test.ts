import {describe,it,expect} from 'vitest';
import {chooseInitial,profiles,QualityManager,resolution,summarize} from '../engine/quality';
import {parseCurriculum,Session} from '../engine/content';
const demo={id:'x',title:'Demo',approval:'demo',provenance:'sample',questions:[{id:'1',prompt:'Test',kind:'word',choices:['a','b'],answer:1}]};
describe('curriculum and session',()=>{
 it('requires explicit demo permission',()=>{expect(()=>parseCurriculum(demo)).toThrow();expect(parseCurriculum(demo,true).questions.length).toBe(1);});
 it('rejects invalid index, duplicate choices and unapproved contents',()=>{for(const patch of [{answer:8},{choices:['a',' A ']}])expect(()=>parseCurriculum({...demo,questions:[{...demo.questions[0],...patch}]},true)).toThrow();expect(()=>parseCurriculum({...demo,approval:'pending'},true)).toThrow();});
 it('rejects repeated IDs',()=>{expect(()=>parseCurriculum({...demo,questions:[demo.questions[0],demo.questions[0]]},true)).toThrow();});
 it('handles retry, correct, duplicate submission, completion and reset',()=>{const s=new Session(parseCurriculum(demo,true));expect(s.choose(5)).toBe('ignored');expect(s.choose(0)).toBe('wrong');expect(s.choose(1)).toBe('correct');expect(s.choose(1)).toBe('ignored');expect(s.state.points).toBe(100);s.advance();expect(s.state.finished).toBe(true);s.reset();expect(s.state.points).toBe(0);expect(s.state.finished).toBe(false);});
});
describe('quality',()=>{
 it('does not assume high from 8GB / four threads',()=>expect(chooseInitial({webgl:2,software:false,ram:8,cores:4,touch:true,reducedMotion:false},'3d')).toBe('low'));
 it('starts legacy for low RAM or software graphics',()=>expect(chooseInitial({webgl:0,software:true,ram:2,touch:true,reducedMotion:false},'3d')).toBe('legacy'));
 it('caps resolution and preserves aspect',()=>{expect(resolution(1920,1080,2,profiles.legacy)).toEqual({width:640,height:360});expect(resolution(400,800,1,profiles.low)).toEqual({width:270,height:540});});
 it('uses completed frame intervals for FPS and percentiles',()=>{expect(summarize([10,20,30,40,0,NaN])).toEqual({fps:40,p95:40,count:4});});
 it('requires sustained slowdown, respects cooldown and manual choices',()=>{const q=new QualityManager('high'),bad={fps:10,p95:100,count:30};expect(q.observe(bad,4000,false)).toBe(false);expect(q.observe(bad,6000,false)).toBe(true);expect(q.tier).toBe('medium');expect(q.observe(bad,7000,false)).toBe(false);q.manual('ultra',8000);expect(q.observe(bad,15000,false)).toBe(false);expect(q.tier).toBe('ultra');});
 it('downgrades severely slow frames even with fewer than fifteen samples',()=>{const q=new QualityManager('low');const slow={fps:3.7,p95:330,count:7};expect(q.observe(slow,4000,false)).toBe(false);expect(q.observe(slow,6000,false)).toBe(true);expect(q.tier).toBe('legacy');});
 it('only tries upgrades at allowed safe boundaries',()=>{const q=new QualityManager('low'),good={fps:30,p95:33,count:60};for(let i=1;i<=5;i++)expect(q.observe(good,i*4000,false)).toBe(false);expect(q.observe(good,24000,true)).toBe(true);expect(q.tier).toBe('medium');});
});
