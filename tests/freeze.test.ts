import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {ACTIONS,VERB,WHO,key,nights,points,sentence,type Level,type Mark} from '../games/freeze/rules';
const voice=JSON.parse(readFileSync('games/freeze/voice/voice.json','utf8')) as Record<string,[number,number]>,pool=JSON.parse(readFileSync('bank/world/words.json','utf8')) as {words:{id:string;pic?:string}[]};
test('Freeze!: every sentence and line has a recording, every word is in the pool',()=>{
  for(const who of WHO)for(const act of ACTIONS)for(const f of ['is','not','was'] as const)expect(voice[key({who,act},f)]?.[1],key({who,act},f)).toBeGreaterThan(.8);
  for(const k of ['intro','watch','freeze1','freeze2','freeze3','late','end','turn0','turn1','win0','win1','draw'])expect(voice[k],k).toBeTruthy();
  for(const id of [...WHO,...Object.values(VERB)])expect(pool.words.find(w=>w.id===id)?.pic,id).toBeTruthy();
});
test('Freeze!: only the whole sentence tells the statue',()=>{
  for(const level of [1,2,3] as Level[])for(let i=0;i<300;i++){const n=nights(level,10);expect(new Set(n.map(x=>key(x.said))).size).toBe(10);
    if(level===2)expect(n.filter(x=>x.form==='not').length).toBe(5);else expect(n.every(x=>x.form===(level===1?'is':'was'))).toBe(true);
    n.forEach((x,j)=>{const t=x.statues[x.target];expect(new Set(x.statues.map(s=>key(s))).size).toBe(4);const fit=x.statues.filter(s=>s.who===x.said.who&&(s.act===x.said.act)!==(x.form==='not'));expect(fit).toEqual([t]);expect(x.statues.filter(s=>s.who===x.said.who).length).toBe(2);expect(x.statues.filter(s=>s.act===x.said.act).length).toBe(2);if(j){expect(x.target).not.toBe(n[j-1].target);expect(x.said.who).not.toBe(n[j-1].said.who);}});}
});
test('Freeze!: hidden words stay out; sentences and points',()=>{
  const n=nights(1,10,Math.random,['knight','queen','robot'],['reading','eating','cooking']);expect(n.length).toBe(10);for(const x of n)for(const s of x.statues)expect(['mummy','pirate','dinosaur']).not.toContain(s.who);
  expect(sentence({who:'queen',act:'cooking'},'not')).toBe("The queen isn't cooking.");expect(sentence({who:'robot',act:'eating'},'was')).toBe('The robot was eating.');
  const m:Mark[]=[{star:'gold',team:0},{star:'silver',team:1},{star:'none',team:0}];expect([points(m,0),points(m,1)]).toEqual([2,1]);
});
