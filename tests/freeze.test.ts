import {expect,test} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import {ACTIONS,HALLS,VERB,WHO,key,nights,points,sentence,type Level,type Mark} from '../games/freeze/rules';
const voice=JSON.parse(readFileSync('games/freeze/voice/voice.json','utf8')) as Record<string,[number,number]>,halls=JSON.parse(readFileSync('games/freeze/voice/halls.json','utf8')) as Record<string,Record<string,[number,number]>>,pool=JSON.parse(readFileSync('bank/world/words.json','utf8')) as {words:{id:string;pic?:string}[]};
test('Freeze!: every sentence and line has a recording, every word is in the pool',()=>{
  for(const who of WHO)for(const act of ACTIONS)for(const f of ['is','not','was'] as const)expect(voice[key({who,act},f)]?.[1],key({who,act},f)).toBeGreaterThan(.8);
  for(const k of ['intro','watch','freeze1','freeze2','freeze3','late','end','turn0','turn1','win0','win1','draw'])expect(voice[k],k).toBeTruthy();
  for(const h of HALLS){const at=h.id===1?voice:halls['hall'+h.id],two=h.id===1?halls.more:at;for(const act of h.acts){for(const f of ['are','were'] as const)expect(two[key({who:'knight',act},f)]?.[1],act+f).toBeGreaterThan(.8);for(const who of WHO)for(const f of ['is','not','was'] as const)expect(at[key({who,act},f)]?.[1],key({who,act},f)).toBeGreaterThan(.8);}}
  for(const k of ['both','one','done','champion','hall1','hall2','hall3','hall4'])expect(halls.more[k],k).toBeTruthy();
  for(const h of HALLS)for(const n of [...WHO,'wide-day','wide-night','tall-day','tall-night'])for(const q of ['','-low'])expect(existsSync(`games/freeze/img/${n}${h.id>1?'-'+h.id:''}${q}.webp`),n+h.id).toBe(true);
  for(const id of [...WHO,...Object.values(VERB)])expect(pool.words.find(w=>w.id===id)?.pic,id).toBeTruthy();
});
test('Freeze!: only the whole sentence tells the statue',()=>{
  for(const level of [1,2,3] as Level[])for(let i=0;i<300;i++){const n=nights(level,10);expect(new Set(n.map(x=>key(x.said))).size).toBe(10);
    if(level===2)expect(n.filter(x=>x.form==='not').length).toBe(5);else expect(n.every(x=>x.form===(level===1?'is':'was'))).toBe(true);
    n.forEach((x,j)=>{const t=x.statues[x.targets[0]];expect(new Set(x.statues.map(s=>key(s))).size).toBe(4);const fit=x.statues.filter(s=>s.who===x.said.who&&(s.act===x.said.act)!==(x.form==='not'));expect(fit).toEqual([t]);expect(x.statues.filter(s=>s.who===x.said.who).length).toBe(2);expect(x.statues.filter(s=>s.act===x.said.act).length).toBe(2);if(j){expect(x.targets[0]).not.toBe(n[j-1].targets[0]);expect(x.said.who).not.toBe(n[j-1].said.who);}});}
});
test('Freeze!: hidden words stay out; sentences and points',()=>{
  const n=nights(1,10,Math.random,['knight','queen','robot'],['reading','eating','cooking']);expect(n.length).toBe(10);for(const x of n)for(const s of x.statues)expect(['mummy','pirate','dinosaur']).not.toContain(s.who);
  expect(sentence({who:'queen',act:'cooking'},'not')).toBe("The queen isn't cooking.");expect(sentence({who:'robot',act:'eating'},'was')).toBe('The robot was eating.');
  const m:Mark[]=[{star:'gold',team:0},{star:'silver',team:1},{star:'none',team:0}];expect([points(m,0),points(m,1)]).toEqual([2,1]);
});
test('Freeze!: four halls, 32 activities; the last night of a hall has two statues to find',()=>{
  const acts=HALLS.flatMap(h=>h.acts);expect(HALLS.length).toBe(4);expect(new Set(acts).size).toBe(32);expect(sentence({who:'knight',act:'kite'},'not')).toBe("The knight isn't flying a kite.");expect(sentence({who:'queen',act:'hiding'},'are')).toBe('Two statues are playing hide and seek.');
  for(const h of HALLS)for(const level of [1,2,3] as Level[])for(let i=0;i<100;i++){const n=nights(level,8,Math.random,WHO,h.acts,true),end=n[7];expect(end.form).toBe(level===3?'were':'are');expect(new Set(end.targets).size).toBe(2);expect(end.statues.flatMap((s,j)=>s.act===end.said.act?[j]:[]).sort()).toEqual([...end.targets].sort());
    expect(n.slice(0,7).every(x=>x.targets.length===1)).toBe(true);if(level===2)expect(n.filter(x=>x.form==='not').length).toBe(4);for(const x of n){const look=x.statues.map(s=>s.act).filter(a=>a!==x.said.act);if(['drawing','colouring','comics'].includes(x.said.act))for(const a of look)expect(['drawing','colouring','comics']).not.toContain(a);}}
});
