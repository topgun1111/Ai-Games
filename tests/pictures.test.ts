// Kelime resimleri: her eşleme gerçek bir resme gitmeli, aynı yazılıp farklı anlama gelenler karışmamalı.
import {describe,expect,it} from 'vitest';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {loadPictures,ownPicture,pictureOf} from '../engine/pictures';
import type {BankUnit,BankWord} from '../engine/bank';

const dir='bank/pictures/',words=JSON.parse(readFileSync(dir+'words.json','utf8')) as {v:number;size:number;cols:number;sheets:Record<string,{file:string;rows:number;pictures:string[]}>;en:Record<string,string>;ids:Record<string,string|null>};
const units=[1,2,3,4,5].flatMap(g=>(JSON.parse(readFileSync(`bank/seed/grade-${g}.json`,'utf8')).units as BankUnit[]).map(u=>({...u,grade:g})));
const every=units.flatMap(u=>u.words),byId=(id:string)=>every.find(w=>w.id===id)!;
const get=(async(u:string)=>new Response(readFileSync(u,'utf8'))) as unknown as typeof fetch;
const load=(u:typeof units,image=async()=>true)=>loadPictures(u,{base:dir,fetch:get,image});
/** WebP başlığından genişlik ve yükseklik (kayıpsız, VP8L). */
const size=(file:string)=>{const b=readFileSync(file);expect(b.toString('latin1',12,16)).toBe('VP8L');const n=b.readUInt32LE(21);return [(n&0x3fff)+1,(n>>14&0x3fff)+1];};

describe('word pictures',()=>{
  it('every mapped word has a picture and every file is used',()=>{
    const packed=Object.values(words.sheets).flatMap(s=>s.pictures);
    expect(new Set(packed).size).toBe(packed.length);
    for(const p of [...Object.values(words.en),...Object.values(words.ids)])if(p)expect(packed,p).toContain(p);
    expect(readdirSync(dir+'words').sort()).toEqual(Object.values(words.sheets).map(s=>s.file.replace('words/','')).sort());
    for(const s of Object.values(words.sheets)){
      expect(existsSync(dir+s.file)).toBe(true);expect(s.pictures.length).toBeLessThanOrEqual(12);
      expect(size(dir+s.file)).toEqual([words.cols*words.size,s.rows*words.size]);expect(s.rows).toBe(Math.ceil(s.pictures.length/words.cols));
    }
  });
  it('the ids in the exceptions exist',()=>{for(const id of Object.keys(words.ids))expect(byId(id),id).toBeTruthy();});
  it('a unit does not download many pictures it does not use',()=>{
    for(const u of units){
      const mine=new Set(u.words.map(w=>ownPicture(w,words)).filter(n=>!!n)),sheets=Object.values(words.sheets).filter(s=>s.pictures.some(p=>mine.has(p)));
      expect(sheets.reduce((n,s)=>n+readFileSync(dir+s.file).length,0),`g${u.grade}u${u.unit}`).toBeLessThan(10e6);expect(sheets.length).toBeLessThanOrEqual(16);
    }
  });
  it('one spelling, two meanings: two pictures',()=>{
    const p=(id:string)=>ownPicture(byId(id),words);
    expect(p('g5u3-w21')).toBe('square_face');expect(p('g5u5-w02')).toBe('square');   // kare yüz / meydan
    expect(p('g4u1-w15')).toBe('close');expect(p('g5u5-w28')).toBe('near');            // kapatmak / yakın
    expect(p('g5u5-w76')).toBe('light');expect(p('g5u6-w46')).toBe('light_weight');    // aydınlık / hafif
    expect(p('g4u2-w10')).toBe('e:🇹🇷');expect(p('g5u2-w22')).toBe('turkish_lesson'); // Türk / Türkçe dersi
    expect(p('g3u1-w33')).toBe('prepare');expect(p('g5u6-w38')).toBe('prepare_food');  // hazırlanmak / yemek hazırlamak
  });
  it('sets the picture of each word; synonyms share one',async()=>{
    const u=structuredClone(units.filter(x=>x.grade===2)),pictures=await load(u),all=u.flatMap(x=>x.words),w=(en:string)=>all.find(x=>x.en===en)!;
    expect(pictureOf(w('library'))).toBe('w:library');expect(pictureOf(w('mum'))).toBe(pictureOf(w('mother')));
    expect(pictureOf(w('teacher'))).toBe(w('teacher').emoji);expect(pictureOf(w('Monday'))).toBe('w:monday');
    const el={textContent:'',style:{} as Record<string,string>};
    pictures.show(el as unknown as HTMLElement,'w:library');
    expect(el.textContent).toBe('');expect(el.style.backgroundImage).toContain(Object.values(words.sheets).find(s=>s.pictures.includes('library'))!.file);
  });
  it('a word the teacher added gets the picture of its spelling',()=>{
    const own=(en:string,o:Partial<BankWord>={})=>ownPicture({id:'own-0123456789ab',en,tr:'x',type:'noun',group:'x',approved:true,...o},words);
    expect(own(' Kitchen ')).toBe('kitchen');expect(own('toString')).toBeUndefined();expect(own('kitchen',{emoji:'🍳'})).toBeUndefined();
  });
  it('without the files the words keep their emoji',async()=>{
    const u=structuredClone(units.filter(x=>x.grade===2&&x.unit===1));await load(u,async()=>false);
    expect(pictureOf(u[0].words.find(w=>w.en==='library')!)).toBeUndefined();expect(pictureOf(u[0].words.find(w=>w.en==='teacher')!)).toBe('👩‍🏫');
  });
  it('every word of the seed has a picture (numbers show their digits)',()=>{
    expect(every.filter(w=>w.type!=='number'&&!w.emoji&&!ownPicture(w,words)).map(w=>`${w.id} ${w.en}`)).toEqual([]);
  });
});
