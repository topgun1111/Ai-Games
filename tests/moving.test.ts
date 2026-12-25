import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {ITEMS,LEVELS,SPOTS,courseOf,dayLength,fits,itemsOf,nextTask,places,points,praise,rightPlaces,spotOf,taskOf,where,type Level,type Line,type Prep,type Task} from '../games/moving/rules'
import {routes} from '../games/moving/dots'
const made=JSON.parse(readFileSync('bank/world/patterns.json','utf8')) as {patterns:{id:string;lines:Line[]}[]}
const words=JSON.parse(readFileSync('bank/world/words.json','utf8')) as {words:{id:string}[];sentences:{en:string}[]}
const voices=JSON.parse(readFileSync('bank/voices/index.json','utf8')) as {packs:Record<string,{clips:Record<string,Record<string,unknown>>}>}
const lines=made.patterns.flatMap(p=>p.lines.map(l=>({...l,pattern:p.id}))).filter(l=>l.pattern.startsWith('p-moving-')),course=courseOf(lines)
const seeded=(n:number)=>()=>{n=(n*1664525+1013904223)>>>0;return n/2**32}
const t=(prep:string,...refs:string[])=>({prep:prep as Prep,refs})
describe('Moving Day: places',()=>{
 it('every place has a sentence, known items and furniture words from the pool',()=>{
  const known=new Set(words.words.map(w=>w.id)),said=new Set(lines.map(l=>l.en))
  expect(new Set(SPOTS.map(s=>s.id)).size).toBe(SPOTS.length)
  for(const s of SPOTS){expect(said.has(where(s)),where(s)).toBe(true);expect(itemsOf(s).every(i=>ITEMS.includes(i)),s.id).toBe(true);for(const f of s.facts){const [p,...r]=f.split(' ');expect(r.length).toBe(p==='between'?2:1);for(const x of [p,...r])expect(known.has(x),x).toBe(true)}}
  for(const i of ITEMS)expect(known.has(i),i).toBe(true)
 })
 it('the sentence said about a place is true there',()=>{for(const s of SPOTS){const m=/^(in front of|next to|between|under|behind|in|on) the ([a-z ]+?)(?: and the ([a-z]+))?$/.exec(s.is)!;expect(fits(t(m[1].replaceAll(' ','-'),...[m[2],m[3]].filter(Boolean)),s),s.is).toBe(true)}})
 it('"next to" is always also "near": the two never compete',()=>{
  for(const s of SPOTS)for(const f of s.facts){const [p,...r]=f.split(' ');if(p==='next-to')expect(s.facts,s.id).toContain('near '+r[0]);if(p==='between')for(const x of r)expect(s.facts,s.id).toContain('next-to '+x)}
 })
 it('between works in both orders',()=>{const s=spotOf('sa');expect(fits(t('between','sofa','armchair'),s)).toBe(true);expect(fits(t('between','armchair','sofa'),s)).toBe(true);expect(fits(t('between','sofa','table'),s)).toBe(false)})
 it('on, in and under the same furniture are different places',()=>{for(const f of ['table','sofa','armchair','cupboard','basket']){const by=['on','in','under','behind','in-front-of'].map(p=>SPOTS.filter(s=>fits(t(p,f),s)).map(s=>s.id));expect(new Set(by.flat()).size,f).toBe(by.flat().length)}})
})
describe('Moving Day: sentences',()=>{
 it('every sentence of the game can be played and has wrong places too',()=>{
  const put=lines.filter(l=>l.en.startsWith('Put'));expect(put.length).toBeGreaterThan(160)
  for(const l of put){const k=taskOf(l);expect(k,l.en).toBeTruthy();expect(rightPlaces(k!).length,l.en).toBeGreaterThan(0);expect(places(k!.item).length-rightPlaces(k!).length,l.en).toBeGreaterThan(4)}
  expect(LEVELS.map(l=>course[l.level].length).every(n=>n>=30)).toBe(true)
 })
 it('level 1 only has in, on, under; level 3 only between',()=>{expect(new Set(course[1].map(k=>k.prep))).toEqual(new Set(['in','on','under']));expect(new Set(course[2].map(k=>k.prep))).toEqual(new Set(['behind','next-to','in-front-of','near']));expect(new Set(course[3].map(k=>k.prep))).toEqual(new Set(['between']))})
 it('everything the game says is recorded',()=>{
  const have=new Set(Object.values(voices.packs).flatMap(p=>Object.values(p.clips).flatMap(c=>Object.keys(c)))),key=(s:string)=>s.toLowerCase().replace(/[.!]+$/,'')
  const say=[...lines.map(l=>l.en),"Welcome to my new house!","It's moving day!","Can you help me, please?","What a lovely room!","Thank you for your help!","I love my new house!","Red team, your turn!","Blue team, your turn!","Red team wins!","Blue team wins!","It's a draw!"]
  expect(say.filter(s=>!have.has(key(s)))).toEqual([])
 })
})
describe('Moving Day: a day',()=>{
 /** Oyuncu doğru yerlerden rastgele birini seçer; en kötü seçimde bile gün bitmeli. */
 const play=(level:Level,teams:boolean,random:()=>number)=>{const done:Task[]=[],taken=new Set<string>(),n=dayLength(teams);for(let i=0;i<n;i++){const k=nextTask(course,level,done,taken,n-i-1,random);if(!k)break;const free=rightPlaces(k,taken);expect(free.length).toBeGreaterThan(0);taken.add(free[Math.floor(random()*free.length)].id);done.push(k)}return done}
 it('is always complete, with every thing once',()=>{for(const level of [1,2,3] as const)for(const teams of [false,true])for(let i=0;i<40;i++){const d=play(level,teams,seeded(i*7+level));expect(d.length,`level ${level}`).toBe(dayLength(teams));expect(new Set(d.map(k=>k.item)).size).toBe(d.length)}})
 it('mixes the prepositions of its level',()=>{for(let i=0;i<25;i++){expect(new Set(play(1,false,seeded(i)).map(k=>k.prep)).size).toBe(3);expect(new Set(play(2,false,seeded(i)).map(k=>k.prep)).size).toBeGreaterThanOrEqual(3);expect(play(3,false,seeded(i)).filter(k=>k.prep==='between').length).toBeGreaterThanOrEqual(3)}})
 it('says where it is only when that names the same furniture',()=>{const near={id:'',text:'',item:'book',prep:'near' as Prep,refs:['sofa']};expect(praise(near,spotOf('us'))).toBe("It's under the sofa.");expect(praise(near,spotOf('wl'))).toBe("That's right!")})
 it('gives two points for gold and one for silver',()=>{const s=[{team:0,gold:true},{team:1,gold:false},{team:-1,gold:false},{team:0,gold:false}];expect([points(s,0),points(s,1)]).toEqual([3,1])})
})
it('arrow keys reach every place in at most 6 presses, for every thing',()=>{
 const room=JSON.parse(readFileSync('games/moving/img/room.json','utf8')) as {items:Record<string,Record<string,number[]>>}
 for(const i of ITEMS){const all=places(i).map(s=>({id:s.id,x:room.items[i][s.id][6],y:room.items[i][s.id][7]})),r=routes(all);expect([...r.keys()].sort(),i).toEqual(all.map(a=>a.id).sort());expect(Math.max(...[...r.values()].map(k=>k.length)),i).toBeLessThanOrEqual(6)}
})
