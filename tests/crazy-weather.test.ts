import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {ITEMS,LINES,SUMMER,WARM,nameOf,orderOf,plan,wearing} from '../games/crazy-weather/rules';
import voice from '../games/crazy-weather/voice/voice.json';
import art from '../games/crazy-weather/img/art.json';
describe('Crazy Weather',()=>{
  it('kelimeler 3. sınıf 3. ünitededir ve onaylıdır; yazılış ve Türkçe aynıdır',()=>{
    const unit=JSON.parse(readFileSync('bank/seed/grade-3.json','utf8')).units.find((u:{unit:number})=>u.unit===3),ok=JSON.parse(readFileSync('bank/approved.json','utf8')).items;
    for(const i of ITEMS){const w=unit.words.find((w:{id:string})=>w.id===i.id);expect([w?.en,w?.tr]).toEqual([i.en,i.tr]);expect(ok[i.id]).toBeTruthy();}
  });
  it('iki çocuk da beş kışlığı birer kez giyer; kazak paltodan öncedir',()=>{
    for(let n=0;n<200;n++){
      const p=plan();expect(p).toHaveLength(10);for(const w of ['can','elif']){const l=p.filter(r=>r.who===w).map(r=>r.item.en);expect([...l].sort()).toEqual(WARM.map(i=>i.en).sort());expect(l.indexOf('jumper')).toBeLessThan(l.indexOf('coat'));}
      for(const r of p){expect(new Set(r.shown).size).toBe(4);expect(r.shown).toContain(r.item);expect(r.shown.some(i=>SUMMER.includes(i))).toBe(true);expect(r.clue?r.item.en==='gloves':r.say.includes(r.item.en)).toBe(true);}
      // Giyilmiş parça askıda durmaz.
      p.forEach((r,i)=>{const worn=p.slice(0,i).filter(q=>q.who===r.who).map(q=>q.item);expect(r.shown.some(x=>worn.includes(x))).toBe(false);});
    }
    expect(orderOf()).toHaveLength(5);
  });
  it('okunan her cümlenin kaydı vardır',()=>{for(const l of [...LINES,...plan().map(r=>r.say),...ITEMS.map(nameOf),wearing('can')])expect(voice,l).toHaveProperty([l]);});
  it('her ürünün resmi vardır',()=>{for(const i of ITEMS)for(const n of i.warm?[`${i.en}_can`,`${i.en}_elif`]:[i.en])expect(art.items,n).toHaveProperty([n]);});
});
