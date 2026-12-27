import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {BANK,KINDS,LINES,SLOTS,TOUCH,angleOf,growOf,isRight,kindsOf,orderOf,points,totalOf,trayOf,turnOf,type Figure} from '../games/achoo/rules';
import voice from '../games/achoo/voice/voice.json';
import art from '../games/achoo/img/art.json';
const FIGURES:Figure[]=['face','body','all'];
describe('Body Detective',()=>{
  it('kelimeler 2. sınıf 3. ünitededir',()=>{
    const unit=JSON.parse(readFileSync('bank/seed/grade-2.json','utf8')).units.find((u:{unit:number})=>u.unit===3);
    for(const [en,[id,tr]] of Object.entries(BANK)){const w=unit.words.find((w:{id:string})=>w.id===id);expect(w?.en).toBe(en);expect(w.tr).toBe(tr);}
  });
  it('okunan her cümlenin iki sesle de kaydı vardır',()=>{for(const v of ['main','second'] as const)for(const l of LINES)expect((voice[v] as Record<string,number[]>)[l]?.[1],v+' '+l).toBeGreaterThan(.2);});
  it('her çocuğun bütün parçaları çizilidir',()=>{for(const k of ['max','lily','sam','zoe'] as const)for(const p of ['head','ear','nose','hand','foot','arm','leg','torso','bust','hair','closed'])expect((art.sheets[k] as Record<string,number[]>)[p],k+p).toHaveLength(7);});
  it('her parça bir kez istenir; el koldan, ayak bacaktan sonradır',()=>{
    for(const f of FIGURES)for(let i=0;i<200;i++){const o=orderOf(f);expect([...o].sort()).toEqual([...kindsOf(f)].sort());if(f!=='face'){expect(o.indexOf('hand')).toBeGreaterThan(o.indexOf('arm'));expect(o.indexOf('foot')).toBeGreaterThan(o.indexOf('leg'));}}
    expect(FIGURES.map(totalOf)).toEqual([10,10,9]);
  });
  it('minderlerde istenen parçalar hep vardır, parça yinelenmez',()=>{for(const f of FIGURES)for(const m of ['listen','read','free'] as const)for(let i=0;i<50;i++){const t=trayOf(f,m);expect(new Set(t).size).toBe(t.length);for(const k of kindsOf(f))expect(t).toContain(k);if(m==='read')expect(t).toHaveLength(kindsOf(f).length);}});
  it('doğru: istenen parça kendi yerinde',()=>{const s=SLOTS.face.find(s=>s.id==='nose')!,e=SLOTS.face.find(s=>s.id==='earL')!;expect(isRight('nose',s,'nose')).toBe(true);expect(isRight('ear',s,'nose')).toBe(false);expect(isRight('ear',e,'nose')).toBe(false);expect(isRight('ear',e)).toBe(true);});
  it('kendi yerindeki parça dönmez ve büyümez; her yanlış birleşimin de bir duruşu vardır',()=>{for(const a of KINDS)for(const b of KINDS){expect(Number.isFinite(turnOf(b,angleOf(a,b)))).toBe(true);expect(growOf(a,b)).toBeGreaterThan(.2);}for(const k of KINDS){expect(growOf(k,k)).toBe(1);if(k!=='arm'&&k!=='hand')expect(turnOf(k,angleOf(k,k))+0).toBe(0);}});
  it('puan ve dokunma soruları',()=>{expect(points([{team:0,gold:true},{team:1,gold:false},{team:0,gold:false}],0)).toBe(2);expect(new Set(Object.values(TOUCH).flat())).toEqual(new Set(['face','tooth','body','finger']));});
});
