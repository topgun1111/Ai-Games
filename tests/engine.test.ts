import {describe,it,expect} from 'vitest';
import {profiles,resolution} from '../engine/quality';
import {parseCurriculum,Session} from '../engine/content';
const demo={id:'x',title:'Demo',approval:'demo',provenance:'sample',questions:[{id:'1',prompt:'Test',kind:'word',choices:['a','b'],answer:1}]};
describe('curriculum and session',()=>{
 it('requires explicit demo permission',()=>{expect(()=>parseCurriculum(demo)).toThrow();expect(parseCurriculum(demo,true).questions.length).toBe(1);});
 it('rejects invalid index, duplicate choices and unapproved contents',()=>{for(const patch of [{answer:8},{choices:['a',' A ']}])expect(()=>parseCurriculum({...demo,questions:[{...demo.questions[0],...patch}]},true)).toThrow();expect(()=>parseCurriculum({...demo,approval:'pending'},true)).toThrow();});
 it('rejects repeated IDs',()=>{expect(()=>parseCurriculum({...demo,questions:[demo.questions[0],demo.questions[0]]},true)).toThrow();});
 it('handles retry, correct, duplicate submission, completion and reset',()=>{const s=new Session(parseCurriculum(demo,true));expect(s.choose(5)).toBe('ignored');expect(s.choose(0)).toBe('wrong');expect(s.choose(1)).toBe('correct');expect(s.choose(1)).toBe('ignored');expect(s.state.points).toBe(100);s.advance();expect(s.state.finished).toBe(true);s.reset();expect(s.state.points).toBe(0);expect(s.state.finished).toBe(false);});
});
describe('quality',()=>{
 it('caps resolution and preserves aspect',()=>{expect(resolution(1920,1080,2,profiles.legacy)).toEqual({width:640,height:360});expect(resolution(400,800,1,profiles.low)).toEqual({width:270,height:540});});
});
