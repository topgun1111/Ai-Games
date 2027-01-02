import {describe,expect,it} from 'vitest';
import voice from '../games/squish/voice/voice.json';
import boy from '../games/squish/clip/strong.json';import girl from '../games/squish/clip/curl.json';
import {IS,PAIR,other,plan} from '../games/squish/rules';
describe('Squish!',()=>{
  const games=Array.from({length:60},(_,i)=>{let s=i+1;return plan(()=>(s=s*16807%2147483647)/2147483647);});
  it('her turda doğru cevap bir kez vardır ve karakterin hâli turdan tura sürer',()=>{for(const g of games){const now={boy:'weak',girl:'straight'} as Record<string,string>;for(const r of g){expect(r.options.filter(o=>o===r.answer)).toHaveLength(1);expect(new Set(r.options).size).toBe(r.options.length);expect(r.from).toBe(now[r.who]);expect(PAIR[r.who]).toContain(r.to);expect(r.to).toBe(r.kind==='look'?r.from:other(r.from));now[r.who]=r.to;}}});
  it('duyulan her cümlenin kaydı vardır',()=>{const say=voice.main as Record<string,unknown>;for(const g of games)for(const r of g){expect(say).toHaveProperty([r.hear]);expect(say).toHaveProperty([IS[r.to]]);}for(const t of ['Try again!','Well done!'])expect(say).toHaveProperty([t]);});
  it('iki karakterin bütün kareleri vardır',()=>{expect(boy.map(x=>x[0]).at(-1)).toBeGreaterThanOrEqual(94);expect(boy).toHaveLength(68);expect(girl.map(x=>x[0]).at(-1)).toBe(56);expect(girl).toHaveLength(43);});
});
