import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {ACTIONS,WHO,key,nights} from '../games/freeze/rules';
const voice=JSON.parse(readFileSync('games/freeze/voice/voice.json','utf8')) as Record<string,[number,number]>;
test('Freeze!: every sentence and line has a recording',()=>{for(const who of WHO)for(const act of ACTIONS)expect(voice[key({who,act})]?.[1],who+act).toBeGreaterThan(.8);for(const k of ['intro','freeze1','freeze2','freeze3','late','again','end'])expect(voice[k],k).toBeTruthy();});
test('Freeze!: only the whole sentence tells the statue',()=>{for(let i=0;i<500;i++){const n=nights(8);expect(new Set(n.map(x=>key(x.statues[x.target]))).size).toBe(8);n.forEach((x,j)=>{const t=x.statues[x.target];expect(x.statues.length).toBe(4);expect(new Set(x.statues.map(key)).size).toBe(4);expect(x.statues.filter(s=>s.who===t.who).length).toBe(2);expect(x.statues.filter(s=>s.act===t.act).length).toBe(2);if(j){const p=n[j-1];expect(x.target).not.toBe(p.target);expect(key(t)).not.toBe(key(p.statues[p.target]));}});}});
