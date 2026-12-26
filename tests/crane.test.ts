import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {LAYOUTS,LOAD,SLOTS,arrange,boxOf,cover,layoutFor,project,windowOf} from '../games/crane/layout'
import {ALL,COLOURS,LEVELS,PATTERNED,PUT,ROOM,SIZE,alike,courseOf,enough,fits,orderOf,placeOf,points,present,roundLength,roundOf,sameToy,yardOf,yardSize,type Level,type Line,type Toy} from '../games/crane/rules'
const made=JSON.parse(readFileSync('bank/world/patterns.json','utf8')) as {patterns:{id:string;lines:Line[]}[]}
const voices=JSON.parse(readFileSync('bank/voices/index.json','utf8')) as {packs:Record<string,{clips:Record<string,Record<string,unknown>>}>}
const lines=made.patterns.flatMap(p=>p.lines.map(l=>({...l,pattern:p.id}))).filter(l=>l.pattern.startsWith('p-crane-')),course=courseOf(lines),orders=lines.filter(l=>l.pattern!==PUT)
const seeded=(n:number)=>()=>{n=(n*1664525+1013904223)>>>0;return n/2**32}
const diff=(a:Toy,b:Toy)=>(Object.keys(a) as (keyof Toy)[]).filter(k=>a[k]!==b[k])
const levelOf=(l:Line):Level=>l.pattern==='p-crane-pick'?1:l.pattern==='p-crane-size'?2:3
describe('Crane Master: sentences',()=>{
 it('knows every crane pattern of the pool',()=>{expect([...new Set(lines.map(l=>l.pattern))].sort()).toEqual([...ALL].sort());expect(lines.length).toBeGreaterThan(150)})
 it('reads every line: the words of the sentence are the things that are asked for',()=>{
  for(const l of orders){
   const o=orderOf(l)!;expect(o,l.en).toBeTruthy();const w=o.want,how=[w.size,w.look].filter(Boolean).join(' '),name=`${how?how+' ':''}${w.colour} ${w.thing}`
   expect(l.en).toBe(o.to?`Put the ${name} on the ${o.to}.`:`Pick up the ${name}.`)
  }
  for(const l of lines.filter(l=>l.pattern===PUT)){const p=placeOf(l)!;expect(l.en).toBe(`Put it on the ${p.colour} ${p.kind}.`)}
 })
 it('does not take lines it cannot show',()=>{
  expect(orderOf({id:'',en:'',pattern:'p-crane-pick',fill:['red','elephant']})).toBeUndefined();expect(orderOf({id:'',en:'',pattern:'p-crane-look',fill:['striped','red','robot']})).toBeUndefined()
  expect(orderOf({id:'',en:'',pattern:'p-crane-size',fill:['heavy','red','ball']})).toBeUndefined();expect(orderOf({id:'',en:'',pattern:'p-crane-load',fill:['big','red','ball','plane']})).toBeUndefined()
 })
 it('has enough sentences for every level',()=>{for(const l of LEVELS)expect(enough(course,l.level)).toBe(true);expect(enough(courseOf([]),1)).toBe(false)})
 it('everything the game says is recorded',()=>{
  const have=new Set(Object.values(voices.packs).flatMap(p=>Object.values(p.clips).flatMap(c=>Object.keys(c)))),key=(s:string)=>s.toLowerCase().replace(/[.!]+$/,'')
  const main=readFileSync('games/crane/main.ts','utf8'),fixed=[...main.matchAll(/say\((?:id,)?(["'])((?:(?!\1).)+)\1/g)].map(m=>m[2]).filter(s=>s.length>1)
  const say=[...lines.map(l=>l.en),...fixed,"Let's load the ship!",'Careful!','Lift it up!',"That's not the right one.",'The ship is ready to go!','Good job, crane driver!','Red team, your turn!','Blue team, your turn!','Red team wins!','Blue team wins!',"It's a draw!"]
  expect(say.filter(s=>!have.has(key(s)))).toEqual([])
 })
})
describe('Crane Master: the yard',()=>{
 it('big is at least 1.7 times small',()=>{expect(SIZE.big/SIZE.small).toBeGreaterThanOrEqual(1.7)})
 it('for every sentence exactly one thing fits, and every word counts',()=>{
  for(const l of orders)for(let i=0;i<12;i++){
   const o=orderOf(l)!,n=yardSize(levelOf(l)),y=yardOf(o,n,seeded(i*31+l.en.length));expect(y.length,l.en).toBe(n)
   const right=y.filter(t=>fits(o.want,t));expect(right.length,l.en).toBe(1);for(const a of y)expect(y.filter(b=>sameToy(a,b)).length,l.en).toBe(1)
   // Her söz için yalnız o sözde ayrılan bir eşya vardır.
   for(const k of Object.keys(o.want))expect(y.some(t=>{const d=diff(t,right[0]);return d.length===1&&d[0]===k}),`${l.en} ${k}`).toBe(true)
   for(const t of y){if(t.look!=='plain')expect(PATTERNED).toContain(t.thing);expect(alike(t.colour,right[0].colour),`${l.en} ${t.colour}`).toBe(false);if(t!==right[0])expect(diff(t,right[0]).length).toBeLessThanOrEqual(2)}
   // Söylenmeyen özellik sahada değişmez: "red ball" için iki kırmızı top olmaz, boylar da eşittir.
   if(!o.want.size)expect(new Set(y.map(t=>t.size)).size).toBe(1);if(!o.want.look)expect(y.every(t=>t.look==='plain')).toBe(true)
  }
 })
 it('puts the right one in every place of the yard',()=>{const o=orderOf(orders[0])!,at=new Set<number>();for(let i=0;i<80;i++)at.add(yardOf(o,5,seeded(i)).findIndex(t=>fits(o.want,t)));expect(at.size).toBe(5)})
})
describe('Crane Master: a round',()=>{
 const each=(f:(level:Level,teams:boolean,i:number)=>void)=>{for(const level of [1,2,3] as const)for(const teams of [false,true])for(let i=0;i<150;i++)f(level,teams,i)}
 it('is always complete, with room on the vehicles and new sentences',()=>each((level,teams,i)=>{
  const r=roundOf(course,level,teams,seeded(i*7+level));expect(r.jobs.length).toBe(roundLength(teams));expect(r.fleet.length).toBe(5);expect(r.fleet[0].kind).toBe('ship');expect(new Set(r.jobs.map(j=>j.order.id)).size).toBe(r.jobs.length)
  r.fleet.forEach((v,k)=>expect(r.jobs.filter(j=>j.to===k).length,v.kind).toBeLessThanOrEqual(ROOM[v.kind]));expect(r.jobs.filter(j=>j.to===0).length).toBeGreaterThan(1)
  r.jobs.forEach((j,k)=>{expect(j.half).toBe(k<roundLength(teams)/2?0:1);expect(present(j.half)).toContain(j.to)})
 }))
 it('says a place that is one vehicle only, and the others differ in the colour or the kind',()=>each((level,teams,i)=>{
  const r=roundOf(course,level,teams,seeded(i*13+level));for(const j of r.jobs){
   const here=present(j.half).map(k=>r.fleet[k]),v=r.fleet[j.to];expect(new Set(here.map(h=>h.kind+h.colour)).size).toBe(3)
   if(j.order.to){expect(level).toBe(3);expect(here.filter(h=>h.kind===j.order.to)).toEqual([v]);expect(j.put).toBeUndefined()}else{expect(j.put).toMatchObject(v);if(level<3)expect(here.filter(h=>h.colour===here[0].colour).length).toBe(2)}
  }
 }))
 it('level 3 mixes "Pick up" with "Put the ... on the ..."',()=>{for(let i=0;i<30;i++){const n=roundOf(course,3,false,seeded(i)).jobs.filter(j=>j.order.to).length;expect(n).toBe(4)}})
 it('uses many colours and things in a round',()=>{for(let i=0;i<60;i++){const r=roundOf(course,1,false,seeded(i));expect(new Set(r.jobs.map(j=>j.order.want.colour)).size).toBeGreaterThanOrEqual(4);expect(new Set(r.jobs.map(j=>j.order.want.thing)).size).toBeGreaterThanOrEqual(4)}})
 it('still works when the teacher has hidden words or a whole pattern',()=>{
  const none=courseOf(orders),some=courseOf(lines.filter(l=>!l.fill.includes('train')&&!l.fill.includes('robot'))),few=courseOf(lines.filter(l=>l.pattern!==PUT||l.fill.includes('red')))
  for(const c of [none,some,few])for(const level of [1,2,3] as const)for(let i=0;i<60;i++){const r=roundOf(c,level,i%2===1,seeded(i));expect(r.jobs.length).toBe(roundLength(i%2===1));r.fleet.forEach((v,k)=>expect(r.jobs.filter(j=>j.to===k).length).toBeLessThanOrEqual(ROOM[v.kind]));for(const j of r.jobs)if(j.put)expect(j.put).toMatchObject(r.fleet[j.to])}
 })
 it('gives two points for gold and one for silver',()=>{expect(COLOURS.length).toBe(6);const s=[{team:0,gold:true},{team:1,gold:false},{team:0,gold:false}];expect([points(s,0),points(s,1)]).toEqual([3,1])})
})

describe('Crane Master: the picture',()=>{
 const screens=[[390,844],[360,640],[412,915],[768,1024],[1024,1024],[1024,768],[844,390],[667,375],[1366,768],[1920,1080],[3840,2160],[2560,1080]] as const
 it('things never hide each other in the yard',()=>{
  for(const name of ['wide','tall'] as const)for(const l of orders)for(let i=0;i<3;i++){
   const L=LAYOUTS[name],o=orderOf(l)!,y=yardOf(o,yardSize(levelOf(l)),seeded(i*17+l.en.length)),at=arrange(L,y,seeded(i+5)),b=y.map((t,k)=>boxOf(L,t,at[k][0],at[k][1]));expect(new Set(at.map(String)).size).toBe(y.length)
   for(let j=0;j<b.length;j++)for(let k=0;k<j;k++)expect(cover(b[j],b[k]),`${name} ${l.en}`).toBeLessThan(.09)
  }
 })
 it('every screen shows the whole yard, the vehicles and the ship, with room for the button',()=>{
  for(const [W,H] of screens){
   const name=layoutFor(W,H),L=LAYOUTS[name],w=windowOf(name,W,H,'play'),k=W/(w.u1-w.u0),at=(x:number,y:number,z:number)=>{const q=project(L,x,y,z);return{x:(q.u-w.u0)*k,y:(w.v1-q.v)*k}},big=L.yard.map(([x,y])=>boxOf(L,{thing:'truck',size:'big'},x,y)),s=`${W}x${H}`
   for(const z of ['title','play','end'] as const){const v=windowOf(name,W,H,z);expect(v.v0,s).toBeGreaterThanOrEqual(L.tan[1]-1e-6);expect(v.v1,s).toBeLessThanOrEqual(L.tan[2]+1e-6);expect(v.u1,s).toBeLessThanOrEqual(L.tan[0]);expect((v.u1-v.u0)/(v.v1-v.v0)).toBeCloseTo(W/H,3)}
   const left=(Math.min(...big.map(b=>b.u0))-w.u0)*k,right=(Math.max(...big.map(b=>b.u1))-w.u0)*k,low=(w.v1-Math.min(...big.map(b=>b.v0)))*k
   expect(left,s).toBeGreaterThan(4);expect(right,s).toBeLessThan(W-4);expect(low,s).toBeLessThan(H-(name==='tall'?78:4));if(name==='wide')expect(W-right,s).toBeGreaterThan(84)
   for(const e of [-1,1]){const c=at(e*(L.bay[1]+2.65*L.car),5.9,0);expect(c.x,s).toBeGreaterThan(0);expect(c.x,s).toBeLessThan(W)}
   expect(at(0,11.9,3.4).y,s).toBeGreaterThan(H*.13);expect(L.toy*SIZE.small*k/project(L,0,L.yard[1][1],0).d,s).toBeGreaterThan(30)
  }
 })
 it('the load fits side by side on every vehicle, and big stays big',()=>{
  expect(LOAD.big/LOAD.small).toBeGreaterThanOrEqual(1.7);for(const k of ['truck','train','ship'] as const){expect(SLOTS[k].length).toBe(ROOM[k]);for(let i=1;i<SLOTS[k].length;i++)expect(SLOTS[k][i][0]-SLOTS[k][i-1][0]).toBeGreaterThan(1.2)}
 })
})

describe('Crane Master: reach',()=>{it('the crane reaches every toy on both layouts',()=>{for(const L of [LAYOUTS.wide,LAYOUTS.tall])for(const [x,y] of [...L.yard,...L.five])expect(Math.hypot(x-L.crane[0],y-L.crane[1]),`${x},${y}`).toBeLessThan(L.reach-.05)})})
