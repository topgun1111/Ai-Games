import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {COLOURS,COUNT,LEVELS,MARKS,PATTERNS,RATIO,SAY,THINGS,compose,courseOf,differ,fits,greeting,keyWords,loopOf,nextTask,nope,parts,points,roundLength,same,speedOf,taskOf,thanks,wrap,wrongWords,type Bag,type Level,type Line,type Task} from '../games/luggage/rules'
const made=JSON.parse(readFileSync('bank/world/patterns.json','utf8')) as {patterns:{id:string;lines:Line[]}[]}
const voices=JSON.parse(readFileSync('bank/voices/index.json','utf8')) as {packs:Record<string,{clips:Record<string,Record<string,unknown>>}>}
const lines=made.patterns.flatMap(p=>p.lines.map(l=>({...l,pattern:p.id}))).filter(l=>l.pattern.startsWith('p-luggage-')),course=courseOf(lines)
const seeded=(n:number)=>()=>{n=(n*1664525+1013904223)>>>0;return n/2**32}
const all=([1,2,3] as Level[]).flatMap(level=>course[level].map(t=>({level,t})))
describe('Lost Luggage: sentences',()=>{
 it('every sentence of the pool becomes a task and is in exactly one level',()=>{
  expect(lines.length).toBeGreaterThan(150);for(const l of lines)expect(taskOf(l),l.en).toBeTruthy()
  expect(all.length).toBe(lines.length);for(const l of LEVELS)expect(course[l.level].length,l.name).toBeGreaterThanOrEqual(30)
  expect(new Set(lines.map(l=>l.pattern))).toEqual(new Set(Object.values(PATTERNS).flat()))
 })
 it('the task says exactly what the sentence says',()=>{
  for(const l of lines){const w=taskOf(l)!.want,said=l.en.toLowerCase().match(/[a-z']+/g)!
   for(const k of [...keyWords(w),...w.not?[w.not]:[]])expect(said,l.en).toContain(k)
   const known:string[]=[...THINGS,...COLOURS,'big','small','white','stars','hearts','flowers'],told=[...keyWords(w),...w.not?[w.not]:[]];expect(said.filter(s=>known.includes(s)).sort(),l.en).toEqual([...told].sort())}
 })
 it('a sentence for something else, or with an unknown word, is left out',()=>{
  expect(taskOf({id:'x',en:'',pattern:'p-moving-put',fill:['lamp','on','table']})).toBeUndefined();expect(taskOf({id:'x',en:'',pattern:'p-luggage-colour',fill:['guitar','red']})).toBeUndefined()
 })
 it('everything the game says is recorded',()=>{
  const have=new Set(Object.values(voices.packs).flatMap(p=>Object.values(p.clips).flatMap(c=>Object.keys(c)))),key=(s:string)=>s.toLowerCase().replace(/[.!]+$/,'')
  expect([...lines.map(l=>l.en),...SAY].filter(s=>!have.has(key(s)))).toEqual([])
  for(const {t} of all)for(let i=0;i<3;i++)expect(SAY as readonly string[]).toContain(greeting(t.want,i))
  for(const thing of THINGS){expect(SAY as readonly string[]).toContain(thanks({thing,colour:'red',size:'big'}));expect(SAY as readonly string[]).toContain(nope({thing,colour:'red'}))}
 })
 it('the traveller never calls a box a bag, and only asks for a suitcase that is one',()=>{
  expect(thanks({thing:'box',colour:'red',size:'big'})).not.toMatch(/bag/);expect(nope({thing:'box',colour:'red'})).not.toMatch(/bag/);expect(greeting({thing:'box',colour:'red'},0)).not.toMatch(/bag|suitcase/)
  for(let i=0;i<4;i++)for(const thing of ['backpack','bag',undefined] as const)expect(greeting({thing,colour:'red'},i)).not.toMatch(/suitcase/)
 })
})
describe('Lost Luggage: the belt',()=>{
 it('exactly one bag fits, all bags are different, for every sentence',()=>{
  for(const {level,t} of all)for(let i=0;i<12;i++){const b=compose(t,level,seeded(i*31+t.id.length)),good=b.filter(x=>fits(t.want,x));expect(b.length,t.text).toBe(COUNT[level]);expect(good,t.text).toEqual([b[0]]);b.forEach((x,k)=>b.slice(k+1).forEach(y=>expect(same(x,y),t.text).toBe(false)))}
 })
 it('every word counts: without any one word another bag would fit too',()=>{
  for(const {level,t} of all){const b=compose(t,level,seeded(7)),w=t.want
   // "bag" ile desen birlikteyse: bavul ve sırt çantası da "bag" sayılır, kutunun deseni yoktur; bu söz tek başına ayıramaz.
   const without=[...w.thing&&!(w.thing==='bag'&&w.mark)?[{...w,thing:undefined}]:[],...w.size?[{...w,size:undefined}]:[],...w.mark?[{...w,mark:undefined}]:[]]
   for(const x of without)expect(b.filter(y=>fits(x,y)).length,t.text+JSON.stringify(x)).toBeGreaterThan(1)
   expect(b.some(y=>y.colour!==w.colour&&differ(y,b[0])===1),t.text+' colour').toBe(true)
   if(w.mark){expect(b.some(y=>y.mark?.shape===w.mark!.shape&&y.mark.colour!==w.mark!.colour&&differ(y,b[0])===1),t.text).toBe(true);expect(b.some(y=>y.mark&&y.mark.shape!==w.mark!.shape&&y.mark.colour===w.mark!.colour&&differ(y,b[0])===1),t.text).toBe(true)}
   if(w.not)expect(b.some(y=>y.colour===w.not),t.text).toBe(true)}
 })
 it('"It isn\'t red. It\'s small and blue.": only one small blue thing of any kind',()=>{for(const t of course[3].filter(t=>t.want.not))for(let i=0;i<20;i++){const b=compose(t,3,seeded(i));expect(b.filter(x=>x.size===t.want.size&&x.colour===t.want.colour).length,t.text).toBe(1)}})
 it('a wrong bag always has a word that shows why',()=>{for(const {level,t} of all)for(const b of compose(t,level,seeded(3)).slice(1)){const w=wrongWords(t.want,b);expect(w.length,t.text+JSON.stringify(b)).toBeGreaterThan(0);expect(parts(t.text,w,t.want.mark?[t.want.mark.colour]:[]).filter(p=>p.on).length).toBe(w.length)}
  for(const {level,t} of all)expect(wrongWords(t.want,compose(t,level,seeded(3))[0])).toEqual([])})
 it('level 1 has one size, patterns only in level 3, never on a box or in the colour of the bag by chance',()=>{
  for(const {level,t} of all){const b:Bag[]=compose(t,level,seeded(11));if(level===1)expect(new Set(b.map(x=>x.size)).size).toBe(1);for(const x of b){expect(!!x.mark,t.text).toBe(level===3&&x.thing!=='box');if(x.mark)expect(MARKS).toContain(x.mark.colour)}}
 })
 it('big and small are easy to tell apart',()=>expect(RATIO).toBeGreaterThanOrEqual(1.6))
 it('parts keep the whole sentence',()=>{const t="It's a small yellow bag with pink stars.",p=parts(t,['small','stars']);expect(p.map(x=>x.t).join('')).toBe(t);expect(p.filter(x=>x.on).map(x=>x.t)).toEqual(['small','stars'])})
 it('bags ride round for ever: hidden for a short way only',()=>{const L=33,loop=loopOf(L,9);expect(loop-L).toBeLessThan(6);for(let u=-90;u<200;u+=.7){const x=wrap(u,L,loop);expect(x).toBeGreaterThanOrEqual(-(loop-L)/2-1e-9);expect(x).toBeLessThan(L+(loop-L)/2+1e-9);expect(Math.abs(((x-u)/loop)-Math.round((x-u)/loop))).toBeLessThan(1e-6)}})
})
describe('Lost Luggage: a round',()=>{
 const play=(level:Level,n:number,random:()=>number)=>{const d:Task[]=[];while(d.length<n)d.push(nextTask(course,level,d,random)!);return d}
 it('has 8 travellers, for teams 10, and no sentence twice',()=>{expect([roundLength(false),roundLength(true)]).toEqual([8,10]);for(const l of [1,2,3] as Level[])for(let i=0;i<30;i++){const d=play(l,10,seeded(i));expect(new Set(d.map(t=>t.id)).size).toBe(10)}})
 it('mixes colours, things and sizes; never the same colour twice in a row',()=>{for(const l of [1,2,3] as Level[])for(let i=0;i<30;i++){const d=play(l,8,seeded(i*5+l));expect(new Set(d.map(t=>t.want.colour)).size).toBeGreaterThanOrEqual(5);d.slice(1).forEach((t,k)=>expect(t.want.colour).not.toBe(d[k].want.colour));if(l<3)expect(new Set(d.map(t=>t.want.thing)).size).toBeGreaterThanOrEqual(3);if(l===2)expect(new Set(d.map(t=>t.want.size)).size).toBe(2);if(l===3)expect(d.filter(t=>t.want.not).length).toBeGreaterThanOrEqual(2)}})
 it('goes on when the teacher has hidden most sentences',()=>{const few={1:course[1].slice(0,3),2:[],3:[]};const d:Task[]=[];for(let i=0;i<8;i++)d.push(nextTask(few,1,d,seeded(i))!);expect(d.every(Boolean)).toBe(true);expect(nextTask({1:[],2:[],3:[]},1,[])).toBeUndefined()})
 it('gold is two points, silver one; the belt is faster after a chain and slower after a mistake',()=>{expect(points([{team:0,gold:true},{team:1,gold:false},{team:-1,gold:false}],0)).toBe(2);expect(points([{team:0,gold:true},{team:1,gold:false}],1)).toBe(1);expect(speedOf(4,0)).toBeGreaterThan(speedOf(0,0));expect(speedOf(9,0)).toBeLessThan(1.8);expect(speedOf(4,1)).toBeLessThan(speedOf(0,0))})
})
