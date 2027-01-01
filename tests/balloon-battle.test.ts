import {describe,expect,it} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import {KINDS,NORMAL,PLACES,STREAK,Side,Stream,TIME,ask,deckOf,leader,lines,longest,numberOf} from '../games/balloon-battle/rules';
import {ownPicture} from '../engine/pictures';
import {alike} from '../games/wheel/alike';
import type {BankWord} from '../engine/bank';
import sprites from '../games/balloon-battle/img/sprites.json';
const own=JSON.parse(readFileSync('bank/pictures/words.json','utf8'));
const units=(JSON.parse(readFileSync('bank/seed/grade-2.json','utf8')).units as {unit:number;words:BankWord[]}[]).map(u=>({unit:u.unit,words:u.words.map(w=>{const n=ownPicture(w,own);return {...w,picture:n?'w:'+n:w.emoji};})}));
const rng=(n:number)=>()=>{n=(n*16807)%2147483647;return n/2147483647;};
describe('Balloon Battle',()=>{
  it('altı ünitenin her birinde yeterince kelime vardır; bir balona sığmayan ya da resmi olmayan sorulmaz',()=>{
    expect(units).toHaveLength(6);for(const u of units){const d=deckOf(u.words);expect(d.length,'ünite '+u.unit).toBeGreaterThanOrEqual(24);for(const w of d){expect(longest(w.en),w.en).toBeLessThanOrEqual(12);expect(lines(w.en).join(' ')).toBe(w.en);}}
    expect(lines('coloured pencil')).toEqual(['coloured','pencil']);expect(lines('T-shirt')).toEqual(['T-shirt']);
  });
  it('soruda tek doğru vardır: doğru resim kelimenindir, ötekiler benzemez; seçenek sayısı balona göredir',()=>{
    for(const u of units){const d=deckOf(u.words);for(const w of d)for(const k of NORMAL){const a=ask(w,KINDS[k].choices,d,rng(w.en.length*97+k.length))!;expect(a,w.en).toBeTruthy();expect(a.options.length,w.en+k).toBeGreaterThanOrEqual(Math.min(3,KINDS[k].choices));expect(a.options.length).toBeLessThanOrEqual(KINDS[k].choices);
      const n=numberOf(w);if(n)expect(a.options[a.answer].text).toBe(String(n));else{expect(a.options[a.answer].picture).toBe(w.picture);for(const o of a.options)if(o!==a.options[a.answer])for(const x of d.filter(x=>x.picture===o.picture))expect(alike(x.en,w.en)||alike(w.en,x.en),JSON.stringify([w.en,a.options,d.filter(y=>y.picture===o.picture).map(y=>y.en)])).toBe(false);}
      expect(new Set(a.options.map(o=>o.text??o.picture)).size).toBe(a.options.length);}}
  });
  it('küçük ve hızlı balon daha çok puan, daha çok seçenek getirir; altın yıldız en çoğudur',()=>{
    for(let i=1;i<NORMAL.length;i++){const a=KINDS[NORMAL[i-1]],b=KINDS[NORMAL[i]];expect(b.points).toBeGreaterThan(a.points);expect(b.size).toBeLessThan(a.size);expect(b.speed).toBeGreaterThan(a.speed);expect(b.choices).toBeGreaterThanOrEqual(a.choices);}
    expect(KINDS.gold.points).toBe(100);expect(TIME.gold.every(t=>t+TIME.goldStay<=TIME.round)).toBe(true);
  });
  it('iki taraf aynı sırayla aynı tür balonları alır, kelimeler havada tekrar etmez',()=>{
    const d=deckOf(units[5].words),s=new Stream(rng(5)),a=new Side(d,s,rng(7)),b=new Side(d,s,rng(9)),A:string[]=[],B:string[]=[];let up:string[]=[];
    for(let i=0;i<120;i++){const x=a.balloon(up),y=b.balloon([]);A.push(x.kind);B.push(y.kind);expect(up).not.toContain(x.word.en);expect(longest(x.word.en)).toBeLessThanOrEqual(KINDS[x.kind].letters);up=[...up.slice(-5),x.word.en];}
    expect(A).toEqual(B);for(let i=0;i<120;i+=6)expect(new Set(A.slice(i,i+6)).size).toBe(5);
  });
  it('puan, üst üste üç, iki kat puan ve yanlış yapılan kelimenin geri gelmesi',()=>{
    const d=deckOf(units[1].words),p=new Side(d,new Stream(rng(3)),rng(4)),q=new Side(d,new Stream(rng(3)),rng(6));expect(leader(p,q)).toBeNull();
    expect(p.answer(true,'rubber',d[0],false)).toEqual({points:10,wind:false});expect(p.answer(true,'pixel',d[1],true)).toEqual({points:100,wind:false});expect(p.answer(true,'clay',d[2],false)).toEqual({points:30,wind:true});expect(p.streak).toBe(0);expect(STREAK).toBe(3);expect(p.score).toBe(140);expect(leader(p,q)).toBe(0);
    const miss=d.find(w=>w.en==='pen')!;expect(p.answer(false,'paper',miss,true)).toEqual({points:0,wind:false});expect(p.score).toBe(140);expect([...p.missed]).toEqual(['pen']);
    const next=Array.from({length:6},()=>p.balloon([]).word.en);expect(next.indexOf('pen')).toBeGreaterThanOrEqual(2);
  });
  it('çizimler vardır',()=>{
    for(const n of ['rubber','wind','cloud',...[0,1,2,3,4,5].map(i=>'paper'+i),...[0,1,2,3].map(i=>'clay'+i),...[0,1,2,3,4].map(i=>'star'+i),...['idle','shoot','win','sad'].flatMap(p=>['hedgehog_'+p,'cactus_'+p])])expect(sprites).toHaveProperty(n);
    for(const p of PLACES)for(const k of ['meadow','desert'])expect(existsSync(`games/balloon-battle/img/${k}-${p}.webp`),k+p).toBe(true);
    for(const f of ['music','cheer'])expect(existsSync(`games/champions/sound/${f}.mp3`)).toBe(true);
  });
});
