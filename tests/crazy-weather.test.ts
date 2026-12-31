import {describe,expect,it} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import {BOTH,ITEMS,LINES,PHASES,ONLY,fits,item,plan,race,wear,type Outfit,type Who} from '../games/crazy-weather/rules';
import voice from '../games/crazy-weather/voice/voice.json';
import art from '../games/crazy-weather/img/art.json';
const day=()=>{const on:Record<Who,Outfit>={can:{},elif:{}};return PHASES.map(p=>{const l=plan(p,on);for(const w of BOTH)on[w]=l.filter(r=>r.who===w).reduce((o,r)=>wear(o,r.item.en),p.start?.[w]??on[w]);return{p,l,on:{...on}};});};
describe('Crazy Weather',()=>{
  const units=JSON.parse(readFileSync('bank/seed/grade-3.json','utf8')).units as {unit:number;words:{id:string;en:string;tr:string;group:string}[]}[],words=units.find(u=>u.unit===3)!.words,ok=JSON.parse(readFileSync('bank/approved.json','utf8')).items;
  it('ünitenin bütün kıyafetleri vardır, bankadaki gibi yazılır ve onaylıdır',()=>{
    const all=words.filter(w=>['Clothes','Footwear','Accessories'].includes(w.group)&&w.en!=='wear');expect(ITEMS.map(i=>i.id).sort()).toEqual(all.map(w=>w.id).sort());
    for(const i of ITEMS){const w=words.find(w=>w.id===i.id)!;expect([i.en,i.tr]).toEqual([w.en,w.tr]);expect(ok[i.id]).toBeTruthy();}
  });
  it('bir günde her kıyafet en az bir kez sorulur',()=>{const asked=new Set(day().flatMap(d=>d.l.map(r=>r.item.en)));expect(ITEMS.filter(i=>!asked.has(i.en))).toEqual([]);});
  it('askıda dört ayrı şey durur; ikisi birden doğru olmaz, giyilmiş ya da ötekine ait parça gelmez',()=>{
    for(let n=0;n<120;n++)for(const {p,l} of day())for(const r of l){
      expect(new Set(r.shown).size,p.id+' '+r.item.en).toBe(4);expect(r.shown).toContain(r.item);const names=r.shown.map(i=>i.en);expect(names.every(e=>fits(e,r.who))).toBe(true);expect(names.some(e=>Object.values(r.on).includes(e)),p.id+names).toBe(false);
      if(r.clue){expect(r.say.toLowerCase()).not.toContain(r.item.en);if(/feet/.test(r.say))expect(names.filter(e=>['socks','shoes','boots','slippers','sandals'].includes(e))).toEqual([r.item.en]);}else expect(r.say).toContain(r.item.say??r.item.en);
      expect(r.say).toContain(r.hot);
    }
  });
  it('sıra doğrudur: kravat gömlekten, ceket kazaktan sonra; her çocuk her şeyi bir kez giyer',()=>{
    for(let n=0;n<120;n++)for(const {p,l,on} of day())for(const w of BOTH){const mine=l.filter(r=>r.who===w).map(r=>r.item.en);expect([...mine].sort()).toEqual(p.asks[w].map(a=>a.en).sort());for(const [a,b] of p.before??[])if(mine.includes(a)&&mine.includes(b))expect(mine.indexOf(a)).toBeLessThan(mine.indexOf(b));
      // Fotoğraf cümlesindeki her şey gerçekten üstündedir
      for(const i of ITEMS)if(p.wears&&new RegExp(`\\b${i.say??i.en}\\b`,'i').test(p.wears[w]))expect(Object.values(on[w]),p.id+w+i.en).toContain(i.en);}
  });
  it('yanlış havanın şeyleri o yerde hiç istenmez',()=>{for(const p of PHASES)for(const w of BOTH)for(const a of p.asks[w])expect(p.odd,p.id).not.toContain(a.en);});
  it('giysi kuralları: elbise altı, mayo üstü çıkarır',()=>{
    expect(wear({top:'T-shirt',bottom:'skirt',feet:'shoes'},'dress')).toEqual({top:'dress',feet:'shoes'});expect(wear({top:'jumper',bottom:'jeans',over:'coat',scarf:'scarf',feet:'boots'},'swimsuit')).toEqual({top:'swimsuit'});
    expect(wear({top:'pyjamas'},'uniform')).toEqual({top:'uniform'});expect(wear({top:'uniform'},'jeans')).toEqual({top:'T-shirt',bottom:'jeans'});
  });
  it('fırtına yarışı: her soruda başka hava, aynı kelime az tekrar eder',()=>{for(let n=0;n<60;n++)for(const k of [14,16]){const l=race(k);expect(l).toHaveLength(k);l.forEach((r,i)=>{if(i)expect(r.phase.room).not.toBe(l[i-1].phase.room);expect(r.shown).toHaveLength(4);});expect(new Set(l.map(r=>r.item.en)).size).toBeGreaterThan(k-3);}});
  it('okunan her cümlenin kaydı vardır',()=>{for(const l of [...LINES,...race().map(r=>r.say)])expect(voice,l).toHaveProperty([l]);});
  it('her kıyafetin askı resmi ve üstte duran çizimi vardır; her yerin iki resmi vardır',()=>{
    const layer:Record<string,string>={'T-shirt':'tee'},S=art.sheets as Record<string,Record<string,unknown>>;
    for(const i of ITEMS)for(const w of BOTH)if(!ONLY[i.en]||ONLY[i.en]===w){expect(`${i.en}_${w}` in art.items||i.en in art.items,i.en+w).toBe(true);const n=layer[i.en]??i.en;expect(n in S[w]||n in S.all,n+w).toBe(true);}
    for(const p of PHASES)for(const v of ['wide','tall'])expect(existsSync(`games/crazy-weather/img/${p.room}-${v}.webp`),p.room+v).toBe(true);
  });
  it('item() bilinmeyen ad almaz',()=>{for(const p of PHASES)for(const e of p.odd)expect(item(e),e).toBeTruthy();});
});
