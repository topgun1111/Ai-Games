import {describe,expect,it} from 'vitest';
import {existsSync,readFileSync} from 'node:fs';
import {ASK,CLOTHES,LINES,MAX,WEATHER,fateOf,plan,ready,skyOf,shownOf} from '../games/weather-switch/rules';
import voice from '../games/weather-switch/voice/voice.json';
import art from '../games/crazy-weather/img/art.json';
const now=ready(art.sheets);
describe('Weather Switch',()=>{
  it('kelimeler 3. sınıf bankasındadır ve onaylıdır; yazılış ve Türkçe aynıdır',()=>{
    const units=JSON.parse(readFileSync('bank/seed/grade-3.json','utf8')).units as {unit:number;words:{id:string;en:string;tr:string}[];sentences:{en:string}[]}[],words=units.flatMap(u=>u.words),ok=JSON.parse(readFileSync('bank/approved.json','utf8')).items;
    for(const i of [...WEATHER,...CLOTHES]){const w=words.find(w=>w.id===i.id);expect([w?.en,w?.tr],i.en).toEqual([i.en,i.tr]);expect(ok[i.id],i.en).toBeTruthy();}
    expect(units.flatMap(u=>u.sentences).some(s=>s.en===ASK)).toBe(true);
  });
  // Bu test Crazy Weather'ın çizimi değişince uyarır: oyun çocuğu onun koduyla çizer.
  it('Crazy Weather çiziminin kullanılan parçaları yerindedir',()=>{
    const s=readFileSync('games/crazy-weather/stage.ts','utf8');for(const x of ['private kid(g:G,k:Kid,t:number)','private spr(g:G,sheet:string,n:string)','export const newKid','trial:string'])expect(s,x).toContain(x);
    expect(now.length).toBeGreaterThanOrEqual(11);for(const n of ['bankrupt'])expect(existsSync(`games/wheel/sound/${n}.mp3`)).toBe(true);for(const n of ['music','wind','teeth','freeze','crack'])expect(existsSync(`games/crazy-weather/sound/${n}.mp3`),n).toBe(true);
    for(const n of ['autumn','snow'])for(const v of ['wide','tall'])expect(existsSync(`games/crazy-weather/img/${n}-${v}.webp`)).toBe(true);
  });
  for(const [name,list] of [['bugünkü',now],['bütün',CLOTHES]] as const)it(`${name} kıyafetlerle tur: tek doğru cevap, art arda aynı tür hava yok`,()=>{
    for(let n=0;n<300;n++){
      const p=plan(list);expect(p.length).toBeGreaterThan(15);expect(p.length).toBeLessThanOrEqual(MAX);expect(p[0].who).toBe('can');expect(p.at(-1)!.who).toBe('elif');
      p.forEach((r,i)=>{
        const fits=[...r.cloth.fit,...r.cloth.also];expect(r.shown).toHaveLength(4);expect(new Set(r.shown.map(s=>skyOf(s).kin)).size).toBe(4);expect(r.shown).toContain(r.sky);expect(fits).toContain(r.sky);expect(r.shown.includes('windy')&&r.shown.includes('stormy')).toBe(false);
        if(r.clue){expect(r.shown.filter(s=>fits.some(f=>skyOf(f).kin===skyOf(s).kin))).toEqual([r.sky]);expect(r.say[1]).toBe(ASK);}else expect(r.say[1]).toContain(r.sky);
        if(i)expect(skyOf(r.sky).kin).not.toBe(skyOf(p[i-1].sky).kin);if(r.cloth.only)expect(r.who).toBe(r.cloth.only);for(const s of r.say)expect(voice,s).toHaveProperty([s]);
      });
    }
  });
  it('okunan her cümlenin kaydı vardır',()=>{for(const l of LINES)expect(voice,l).toHaveProperty([l]);});
  it('yanlış havanın sonucu kıyafete göredir',()=>{const c=(n:string)=>CLOTHES.find(x=>x.en===n)!;expect(fateOf(c('swimsuit'),'snowing')).toBe('ice');expect(fateOf(c('coat'),'hot')).toBe('sweat');expect(fateOf(c('jeans'),'cold')).toBe('cold');expect(fateOf(c('hat'),'raining')).toBe('wet');expect(shownOf(c('gloves'),'cold',true)).toContain('cold');});
});
