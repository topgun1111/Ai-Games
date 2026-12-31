import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {ACTS,AGAIN,LINES,Mumbles,NEAR,SIZE,SLOWLY,answerOf,ask,bestAsk,fits,isShe,looksOf,planOf,puzzleOf,starsOf,toClose,type Answer,type Level} from '../games/secret-friend/rules';
import voice from '../games/secret-friend/voice/voice.json';
import house from '../games/secret-friend/img/house.json';
import atlas from '../games/detective/img/parts.json';
const L:Level[]=['six','twelve','read'];
describe('Secret Friend',()=>{
  it('ünitenin soru kalıbını ve anlamadığını söyleme cümlelerini kullanır',()=>{
    const u=(JSON.parse(readFileSync('bank/seed/grade-4.json','utf8')).units as {unit:number;sentences:{en:string}[]}[]).find(x=>x.unit===4)!,s=u.sentences.map(x=>x.en);for(const x of [SLOWLY,AGAIN,'Do you like playing chess?','Do you like dancing?'])expect(s).toContain(x);
    expect(ACTS.map(ask)).toEqual(expect.arrayContaining(['Do you like playing chess?','Do you like dancing?']));
  });
  it('okunan her sözün kaydı vardır',()=>{const v=voice as unknown as Record<string,Record<string,number[]>>;for(const k of ['main','second'] as const)for(const l of LINES[k])expect(v[k][l]?.[1],k+l).toBeGreaterThan(.2);});
  it('uzun oyunda 32 etkinliğin en az 32 yeri vardır ve hepsi gelir; benzer resimler aynı turda gelmez',()=>{
    for(let n=0;n<60;n++)for(const l of L){const p=planOf(l,SIZE[l].rounds);expect(p).toHaveLength(SIZE[l].rounds);expect(new Set(p.flat()).size,l).toBe(ACTS.length);for(const t of p){expect(new Set(t).size).toBe(SIZE[l].acts);for(const g of NEAR)expect(t.filter(a=>g.includes(a.en)).length).toBeLessThan(2);}}
  });
  it('her çocuk üç ayrı şey sever, ikisi aynı değildir, her etkinliğin seveni dengelidir',()=>{
    for(let n=0;n<150;n++)for(const l of L){const p=puzzleOf(l,planOf(l,1)[0]);expect(p.kids).toHaveLength(SIZE[l].kids);const sets=p.kids.map(k=>[...k.likes].map(a=>a.en).sort().join());expect(new Set(sets).size).toBe(p.kids.length);for(const k of p.kids)expect(new Set(k.likes).size).toBe(3);const c=p.acts.map(a=>p.kids.filter(k=>k.likes.includes(a)).length);expect(Math.max(...c)-Math.min(...c)).toBeLessThanOrEqual(1);expect(Math.min(...c)).toBeGreaterThan(0);}
  });
  it('hangi sırayla sorulursa sorulsun tek kişi kalır, o da kapının arkasındakidir; iyi sorular üç yıldıza yeter',()=>{
    for(let n=0;n<200;n++)for(const l of L)for(const smart of [true,false]){const p=puzzleOf(l,planOf(l,1)[0]),open=p.kids.map(()=>true),asked:Answer[]=[];while(open.filter(Boolean).length>1){const left=p.acts.filter(a=>!asked.some(x=>x.act===a));expect(left.length).toBeGreaterThan(0);asked.push(answerOf(p,smart?bestAsk(p,open,asked):left[Math.floor(Math.random()*left.length)]));const c=toClose(p,open,asked);expect(c).not.toContain(p.secret);for(const i of c)open[i]=false;}
      expect(open.indexOf(true)).toBe(p.secret);expect(fits(p.kids[p.secret],asked)).toBe(true);if(smart)expect(starsOf(l,asked.length,0)).toBeGreaterThanOrEqual(2);}
    expect([starsOf('six',2,0),starsOf('six',4,0),starsOf('six',9,5),starsOf('twelve',4,2)]).toEqual([3,2,1,2]);
  });
  it('çocuklar birbirinden ayrı görünür: yarısı kız, Elif ile Can içlerinde, çizimi olmayan parça yok',()=>{
    for(let n=0;n<200;n++)for(const k of [6,12]){const l=looksOf(k);expect(l).toHaveLength(k);expect(l.filter(isShe)).toHaveLength(k/2);expect(l).toContain('can');expect(l).toContain('elif');const g=l.filter(x=>typeof x!=='string');expect(new Set(g.map(x=>[x.she,x.style,x.hair].join())).size).toBe(k-2);expect(g.filter(x=>x.hair==='red').length).toBeLessThan(3);for(const x of g){expect(['black','brown','red']).toContain(x.hair);expect(atlas.parts).toHaveProperty([x.style==='curly'&&x.she?'curlyshe':x.style]);expect(atlas.parts).toHaveProperty(['head.'+x.skin]);}}
  });
  it('ilk cevap nettir, iki anlaşılmaz cevap arka arkaya gelmez, ikisi de sırayla gelir',()=>{for(let n=0;n<100;n++){const m=new Mumbles(),l=Array.from({length:30},()=>m.take());expect(l[0]).toBe('clear');l.forEach((x,i)=>{if(i&&x!=='clear')expect(l[i-1]).toBe('clear');});const odd=l.filter(x=>x!=='clear');expect(odd.length).toBeGreaterThan(3);odd.forEach((x,i)=>{if(i)expect(x).not.toBe(odd[i-1]);});}});
  it('ev parçalarının hepsi çizilidir',()=>{for(const n of ['window','curtain','rail','leaf','frame','sign','bricks'])expect(house).toHaveProperty(n);});
});
