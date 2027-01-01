import {expect,test} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
const read=(f:string)=>JSON.parse(readFileSync(f,'utf8'));
const story=read('games/paper-book/story.json') as Record<string,{right:string;say:string[][];end:Record<string,string>}>,voice=read('games/paper-book/voice/voice.json') as Record<string,Record<string,[number,number]>>;
test('The Paper Book: every page has three reading levels, three things to tap and one right answer',()=>{
  expect(Object.keys(story).length).toBe(16);
  for(const [id,p] of Object.entries(story)){
    expect(p.say.map(s=>s.length>0),id).toEqual([true,true,true]);expect(p.say[0].length,id).toBe(1);expect(p.say[1].join(' ').length,id).toBeGreaterThan(p.say[0].join(' ').length);expect(p.say[2].join(' ').length,id).toBeGreaterThan(p.say[1].join(' ').length);
    expect(Object.keys(p.end).length,id).toBe(3);expect(p.end[p.right],id).toBeTruthy();
    for(const s of [...p.say.flat(),...Object.values(p.end)])expect(s).toMatch(/^[A-Z][A-Za-z ,'!?.]+[.!?]$/);
    // Uzun metin cevabı ilk seviyedeki gibi açıkça söylemez: çocuk ipucundan bulur.
    expect(p.say[2],id).not.toContain(p.say[0][0]);
  }
});
test('The Paper Book: every text is recorded and no recording overlaps the next one',()=>{
  for(const [id,p] of Object.entries(story))for(const k of ['1','2','3',...Object.keys(p.end)])expect(voice[id]?.[k]?.[1],`${id} ${k}`).toBeGreaterThan(.5);
  for(const k of ['title','end1','end2'])expect(voice.book[k][1]).toBeGreaterThan(.4);
  for(const [id,v] of Object.entries(voice)){expect(existsSync(`games/paper-book/voice/${id}.mp3`),id).toBe(true);const L=Object.values(v).sort((a,b)=>a[0]-b[0]);for(let i=1;i<L.length;i++)expect(L[i][0],id).toBeGreaterThanOrEqual(L[i-1][0]+L[i-1][1]);}
});
test('The Paper Book: every sound that a scene asks for is there',()=>{
  const fx=read('games/paper-book/sound/fx.json'),code=['forest','sea','cast','pip','main','sound'].map(f=>readFileSync(`games/paper-book/${f}.js`,'utf8')).join('\n');
  const names=[...code.matchAll(/(?:sfx|this)\.play\('([a-z]+\d?)'[,)]/g)].map(m=>m[1]);expect(names.length).toBeGreaterThan(15);for(const n of names)expect(fx[n],n).toBeTruthy();
});
