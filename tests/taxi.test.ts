import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {loadLines} from '../engine/world-bank';
import {Drive} from '../games/taxi/drive';
import {PLACES,build,facing,inside,linesFrom,lotAt,plan,same,step,sides,stopsOn,turn,type Ride,type Town} from '../games/taxi/town';
const files=(async(url:string|URL|Request)=>{const p=String(url).split('?')[0];return p.endsWith('api.php')?new Response('',{status:404}):new Response(readFileSync(p));}) as typeof fetch;
const lines=linesFrom((await loadLines({base:'bank/',fetch:files})).lines);
const seeded=(n:number)=>()=>{n=(n*1664525+1013904223)>>>0;return n/2**32;};
/** Tarifi uygulayan taksi gerçekten cümledeki yere varır mı? */
function drive(t:Town,r:Ride){
  let node=step(r.from,r.heading),h=r.heading,left=r.from;expect(inside(r.from)&&inside(node)).toBe(true);
  for(const m of r.moves){
    if(m.kind==='go'){expect(same(m.node,node)).toBe(true);h=turn(h,m.go);left=node;node=step(node,h);expect(inside(node),'yol var').toBe(true);}
    else expect(stopsOn(t,left,h)).toContainEqual(m.stop);
  }
  expect(r.moves.at(-1)!.kind).toBe('stop');expect(r.moves.filter(m=>m.kind==='stop')).toHaveLength(1);
}
describe('taksi: şehir ve tarifler',()=>{
  it('her kavşakta tek yer vardır',()=>{const t=build(seeded(1));expect(new Set(t.lots.map(l=>l.place)).size).toBe(16);expect(new Set(t.lots.map(l=>l.node.x+','+l.node.y)).size).toBe(16);});
  it('sol, taksinin soludur',()=>{expect(turn(0,'left')).toBe(3);expect(turn(2,'left')).toBe(1);expect(turn(2,'right')).toBe(3);});
  for(const level of [1,2,3] as const)it(`seviye ${level}: her oyunda yeterli yolculuk çıkar ve hepsi doğru yere varır`,()=>{
    for(let s=1;s<=25;s++){
      const {town,rides}=plan(level,8,lines,seeded(s*977+level));expect(rides.length,'tohum '+s).toBe(8);
      for(const r of rides){
        drive(town,r);
        for(const o of r.orders){
          const l=o.line,rest=r.moves.slice(o.at),named=rest.find(m=>m.kind==='go'&&m.named);
          if(l.pattern==='p-turn'||l.pattern==='p-route'){expect(named).toMatchObject({go:l.fill[0]});expect(named!.kind==='go'&&lotAt(town,named!.node).place).toBe(l.fill[1]);}
          if(l.pattern==='p-stop')expect(r.place).toBe(l.fill[1]);if(l.pattern==='p-route')expect(r.place).toBe(l.fill[3]);
        }
      }
    }
  });
});

it('her yer kendi köşesindeki iki yoldan birine bakar',()=>{
  const r=seeded(3),p=plan(2,6,lines,r),f=facing(p.town,p.rides);
  p.town.lots.forEach((l,i)=>expect(sides(l.corner).map(h=>(h+2)%4)).toContain(f[i]));
});

it('her yerin iki dönüşü ve iki durma cümlesi havuzda',()=>{
  for(const p of PLACES){
    expect(lines.turn.filter(l=>l.fill[1]===p).map(l=>l.fill[0]).sort(),p).toEqual(['left','right']);
    expect(lines.stop.filter(l=>l.fill[1]===p).map(l=>l.fill[0]),p).toEqual(expect.arrayContaining(['next-to','in-front-of']));
  }
});

it('dönüş sürerken taksi bunu söyler: erken basılan STOP yola çıkınca sayılır',()=>{
  const d=new Drive(),run=(f:()=>boolean)=>{for(let i=0;i<4000&&!f();i++)d.update(.05);return f();};
  d.start({x:1,y:0},0);d.go();expect(run(()=>d.waiting)).toBe(true);expect(d.turning).toBe(false);
  d.choose('left');expect(d.turning).toBe(true);expect(run(()=>!d.turning)).toBe(true);expect(d.heading).toBe(3);expect(d.along).toBeLessThan(.1);
  expect(run(()=>d.waiting)).toBe(true);d.choose('right',true);expect(d.turning).toBe(false);expect(d.astray).toBe(true);expect(run(()=>!d.astray)).toBe(true);expect(d.waiting).toBe(true);
});
