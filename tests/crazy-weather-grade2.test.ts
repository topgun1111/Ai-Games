import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {BOTH,ONLY,fits,plan,race,wear,type Outfit,type Who} from '../games/crazy-weather/rules';
import {GRADE2,LINES2,WEATHER,WHAT} from '../games/crazy-weather/grade2';
import voice from '../games/crazy-weather/voice/grade2.json';
import art from '../games/crazy-weather/img/art.json';
import two from '../games/crazy-weather/img/grade2.json';
const {items,phases}=GRADE2,day=()=>{const on:Record<Who,Outfit>={can:{},elif:{}};return phases.map(p=>{const l=plan(p,on,Math.random,items);for(const w of BOTH)on[w]=l.filter(r=>r.who===w).reduce((o,r)=>wear(o,r.item.en),p.start?.[w]??on[w]);return{p,l,on:{...on}};});};
describe('Crazy Weather, 2. sınıf',()=>{
  const units=JSON.parse(readFileSync('bank/seed/grade-2.json','utf8')).units as {unit:number;words:{id:string;en:string;tr:string;group:string}[];sentences:{en:string;reply?:string}[]}[],words=units.find(u=>u.unit===3)!.words,ok=JSON.parse(readFileSync('bank/approved.json','utf8')).items;
  it('ünitenin 17 kıyafetinin hepsi vardır, bankadaki gibi yazılır, onaylıdır ve sorulur',()=>{
    expect(items.map(i=>i.id).sort()).toEqual(words.filter(w=>['Clothes','Accessories'].includes(w.group)).map(w=>w.id).sort());for(const i of items){const w=words.find(w=>w.id===i.id)!;expect([i.en,i.tr]).toEqual([w.en,w.tr]);expect(ok[i.id]).toBeTruthy();}
    const asked=new Set(day().flatMap(d=>d.l.map(r=>r.item.en)));expect(items.filter(i=>!asked.has(i.en))).toEqual([]);
  });
  it('okunan her sözcük 2. sınıf bankasındadır',()=>{
    const bank=new Set(units.flatMap(u=>[...u.words.map(w=>w.en),...u.sentences.flatMap(s=>[s.en,s.reply??''])]).join(' ').toLowerCase().match(/[a-z'-]+/g)),game=['team','wins','draw','try','again','oh'];// oyunun kendi sözleri, 3. sınıftakilerle aynı
    const other=[...new Set(LINES2.join(' ').toLowerCase().match(/[a-z'-]+/g))].filter(w=>!bank.has(w)&&!game.includes(w));expect(other).toEqual([]);
    for(const s of [WEATHER,WHAT])expect(units.flatMap(u=>u.sentences).some(b=>b.en===s),s).toBe(true);
  });
  it('askıda dört ayrı şey durur; benzeri, giyilmişi ya da ötekininki gelmez',()=>{
    for(let n=0;n<150;n++)for(const {p,l} of day())for(const r of l){
      const names=r.shown.map(i=>i?.en);expect(new Set(names).size,p.id+' '+r.item.en).toBe(4);expect(names).toContain(r.item.en);expect(names.every(e=>items.some(i=>i.en===e)&&fits(e,r.who))).toBe(true);expect(names.some(e=>Object.values(r.on).includes(e)),p.id+names).toBe(false);
      expect(names.includes('hat')&&names.includes('cap')&&['hat','cap'].includes(r.item.en)).toBe(false);if(r.clue)expect(r.say).not.toContain(r.item.en);else expect(r.say).toContain(r.item.en);expect(r.say).toContain(r.hot);if(/feet/.test(r.say))expect(names.filter(e=>['socks','shoes','boots'].includes(e))).toEqual([r.item.en]);
    }
  });
  it('sıra doğrudur; sonunda söyledikleri ve rengi sorulan şey üstlerindedir',()=>{
    for(let n=0;n<100;n++)for(const {p,l,on} of day()){
      for(const w of BOTH){const mine=l.filter(r=>r.who===w).map(r=>r.item.en);for(const [a,b] of p.before??[])if(mine.includes(a)&&mine.includes(b))expect(mine.indexOf(a)).toBeLessThan(mine.indexOf(b));for(const i of items)if(p.wears&&new RegExp(`(?<!-)\\b${i.en}\\b`).test(p.wears[w]))expect(Object.values(on[w]),p.id+w+i.en).toContain(i.en);}
      if(p.colour)expect(Object.values(on[p.colour[0]]),p.id).toContain(p.colour[1]);
    }
  });
  it('yanlış havanın şeyleri o yerde hiç istenmez',()=>{for(const p of phases)for(const w of BOTH)for(const a of p.asks[w])expect(p.odd,p.id).not.toContain(a.en);});
  it('fırtına yarışı 2. sınıf kelimeleriyle kurulur',()=>{for(let n=0;n<60;n++)for(const k of [14,16]){const l=race(k,Math.random,GRADE2);expect(l).toHaveLength(k);l.forEach((r,i)=>{if(i)expect(r.phase.room).not.toBe(l[i-1].phase.room);expect(items).toContain(r.item);expect(r.shown).toHaveLength(4);});}});
  it('okunan her cümlenin kaydı vardır',()=>{for(const l of LINES2)expect(voice,l).toHaveProperty([l]);});
  it('her kıyafetin askı resmi ve üstte duran çizimi vardır',()=>{
    const S=art.sheets as Record<string,Record<string,unknown>>,N=two.sheet as Record<string,unknown>,I={...art.items,...two.items} as Record<string,number>;
    for(const i of items)for(const w of BOTH)if(!ONLY[i.en]||ONLY[i.en]===w){const n=i.en==='T-shirt'?'tee':i.en;expect(`${i.en}_${w}` in I||i.en in I,i.en+w).toBe(true);expect(n in S[w]||n in S.all||n in N||`${n}_${w}` in N,n+w).toBe(true);}
  });
});
