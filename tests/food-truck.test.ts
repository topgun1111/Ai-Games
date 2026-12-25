import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {BASES,DRINKS,FULL,LEVELS,PATTERNS,SAVOURY,SWEET,answer,check,courseOf,dayLength,nameOf,nextCustomer,orderOf,playable,points,startOf,thirsty,toppingsOf,type Customer,type Level,type Line,type Topping} from '../games/food-truck/rules'
const made=JSON.parse(readFileSync('bank/world/patterns.json','utf8')) as {patterns:{id:string;lines:Line[]}[]}
const words=JSON.parse(readFileSync('bank/world/words.json','utf8')) as {words:{id:string;en:string;plural?:string}[];sentences:{en:string}[]}
const lines=made.patterns.flatMap(p=>p.lines.map(l=>({...l,pattern:p.id}))).filter(l=>l.pattern.startsWith('p-truck-')),course=courseOf(lines)
const seeded=(n:number)=>()=>{n=(n*1664525+1013904223)>>>0;return n/2**32}
const orders=([1,2,3] as const).flatMap(l=>course.orders[l])
const by=(s:string)=>orders.find(o=>o.text===s)!
/** Cümleyi oyundan bağımsız, yazısından okur. */
function read(text:string){
 const m=/^I'd like an? (\w+) with (.+), please\.$/.exec(text)!,singular=(w:string)=>[...SAVOURY,...SWEET].find(t=>[t,t+'s',t+'es',t.replace(/y$/,'ies')].includes(w))!
 const [yes,no]=m[2].split(', but no ');return {base:m[1],need:yes.split(' and ').map(p=>{const q=p.split(' ');return q.length>1?{item:singular(q[1]),count:['one','two','three'].indexOf(q[0])+1}:{item:singular(q[0])}}),no:no&&singular(no)}
}
describe('Food Truck: orders',()=>{
 it('reads every sentence of the pool as its text says',()=>{
  expect(orders.length+course.drinks.length).toBe(lines.length);expect(lines.length).toBeGreaterThan(150)
  for(const o of orders){const r=read(o.text);expect(o.base,o.text).toBe(r.base);expect(o.need,o.text).toEqual(r.need);expect(o.no,o.text).toBe(r.no)}
  expect(course.drinks.map(d=>d.drink).sort()).toEqual([...DRINKS].sort())
 })
 it('takes only the patterns of its level',()=>{for(const l of [1,2,3] as const){expect(course.orders[l].length).toBeGreaterThan(15);expect(new Set(course.orders[l].map(o=>o.pattern))).toEqual(new Set(PATTERNS[l]))}expect(LEVELS.length).toBe(3);expect(playable(course)).toBe(true)})
 it('knows every thing it shows as a pool word',()=>{const k=new Set(words.words.map(w=>w.id));for(const i of [...BASES,...SAVOURY,...SWEET,...DRINKS])expect(k.has(i),i).toBe(true)})
 it('refuses a sentence that the truck cannot make',()=>{const l=(pattern:string,...fill:string[]):Line=>({id:'x',en:'',pattern,fill});expect(orderOf(l('p-truck-one','hamburger','honey'))).toBeUndefined();expect(orderOf(l('p-truck-one','soup','cheese'))).toBeUndefined();expect(orderOf(l('p-truck-count','pancake','four','cherry'))).toBeUndefined();expect(orderOf(l('p-crane-pick','red','ball'))).toBeUndefined()})
})
describe('Food Truck: is the food right?',()=>{
 it('every order has its right food, and it fits on the board',()=>{for(const o of orders){const a=answer(o);expect(check(o,a).ok,o.text).toBe(true);expect(a.items.length).toBeLessThan(FULL)}})
 it('one thing more, less or another food is always wrong',()=>{
  for(const o of orders){const a=answer(o)
   for(const b of BASES)if(b!==o.base)expect(check(o,{...a,base:b}).ok).toBe(false)
   for(let i=0;i<a.items.length;i++){const c=check(o,{...a,items:a.items.filter((_,k)=>k!==i)});expect(c.ok,o.text).toBe(false);expect(c.missing.length).toBe(1)}
   for(const t of toppingsOf(o.base)){const n=o.need.find(x=>x.item===t),c=check(o,{...a,items:[t,...a.items]});if(n&&n.count===undefined)expect(c.ok,o.text+t).toBe(true);else{expect(c.ok,o.text+t).toBe(false);expect(c.extra.length).toBe(1)}}}
 })
 it('without a number any count is right; with a number it must be exact',()=>{
  const one=by("I'd like a hamburger with tomatoes, please."),two=by("I'd like a hamburger with two tomatoes, please."),t=(n:number)=>({base:'hamburger' as const,items:Array<Topping>(n).fill('tomato')})
  expect([1,2,3].map(n=>check(one,t(n)).ok)).toEqual([true,true,true]);expect([0,1,2,3].map(n=>check(two,t(n)).ok)).toEqual([false,false,true,false]);expect(check(two,t(3)).extra).toEqual([2]);expect(check(two,t(0)).missing).toEqual([{item:'tomato',count:2}])
 })
 it('"but no": the unwanted thing is on the food, and taking it off (and adding what is missing) makes it right',()=>{
  const some=course.orders[3].filter(o=>o.no);expect(some.length).toBeGreaterThan(30)
  for(const o of some)for(let s=0;s<12;s++){const f=startOf(o,seeded(s*31+7));expect(f.base).toBe(o.base);expect(f.items).toContain(o.no);const c=check(o,f);expect(c.ok).toBe(false);expect(c.extra.map(i=>f.items[i])).toEqual([o.no]);expect(check(o,{base:f.base,items:[...f.items.filter(i=>i!==o.no),...c.missing.map(m=>m.item)]}).ok).toBe(true)}
  for(const o of course.orders[1])expect(startOf(o)).toEqual({items:[]})
 })
})
describe('Food Truck: a day',()=>{
 const day=(level:Level,teams:boolean,n:number)=>{const done:Customer[]=[],r=seeded(n);for(let i=0;i<dayLength(teams);i++)done.push(nextCustomer(course,level,teams,done,r));return done}
 it('is varied: no sentence twice, all three foods, both patterns of the level, drinks',()=>{
  for(const level of [1,2,3] as const)for(const teams of [false,true])for(let i=0;i<30;i++){const d=day(level,teams,i*13+level);expect(new Set(d.map(c=>c.order.id)).size).toBe(d.length);expect(new Set(d.map(c=>c.order.base)).size).toBe(3);for(const p of PATTERNS[level])expect(d.filter(c=>c.order.pattern===p).length).toBeGreaterThanOrEqual(level===1?8:3);expect(d.flatMap((c,k)=>c.drink?[k]:[])).toEqual(thirsty(level,teams));const q=d.flatMap(c=>c.drink?[c.drink.id]:[]);expect(new Set(q).size).toBe(q.length)}
 })
 it('gives both teams the same number of drinks',()=>{for(const l of [1,2,3] as const)expect(thirsty(l,true).filter(i=>i%2).length).toBe(thirsty(l,true).length/2)})
 it('never gets stuck when the teacher hides most sentences',()=>{const few=courseOf(lines.filter((l,i)=>i%9===0&&l.pattern!=='p-truck-drink')),d:Customer[]=[];expect(few.drinks).toEqual([]);for(let i=0;i<10;i++)d.push(nextCustomer(few,1,true,d,seeded(i)));expect(d.every(c=>c.order)).toBe(true)})
 it('counts two points for gold, one for silver and one for a drink',()=>{expect([0,1].map(t=>points([{team:0,gold:true,tip:true},{team:1,gold:false},{team:0,gold:false}],t))).toEqual([4,1])})
 it('says only sentences of the pool',()=>{const has=new Set(words.sentences.map(s=>s.en)),src=readFileSync('games/food-truck/main.ts','utf8'),used=[...src.matchAll(/SAY\.\w+/g)];expect(used.length).toBeGreaterThan(5);for(const m of src.match(/const SAY=\{([\s\S]*?)\} as const/)![1].matchAll(/:(?:'((?:[^'\\]|\\.)*)'|"([^"]*)")/g))expect(has.has((m[1]??m[2]).replace("\\'","'")),m[1]??m[2]).toBe(true)})
 it('has a recording of every line it speaks: orders, drinks, names, talk and teams',()=>{
  const packs=(JSON.parse(readFileSync('bank/voices/index.json','utf8')) as {packs:Record<string,{clips:Record<string,Record<string,unknown>>}>}).packs,have=new Set(['p-food','w-food','teams'].flatMap(p=>Object.keys(packs[p].clips.main))),key=(t:string)=>t.toLowerCase().replace(/[.!]+$/,'')
  const src=readFileSync('games/food-truck/main.ts','utf8'),say=[...src.match(/const SAY=\{([\s\S]*?)\} as const/)![1].matchAll(/:(?:'((?:[^'\\]|\\.)*)'|"([^"]*)")/g)].map(m=>m[1]??m[2])
  expect(say.length).toBe(8);const all=[...orders.map(o=>o.text),...course.drinks.map(d=>d.text),...[...BASES,...SAVOURY,...SWEET,...DRINKS].map(nameOf),...say,...['Red team','Blue team'].flatMap(t=>[t+', your turn!',t+' wins!']),"It's a draw!"]
  expect(all.filter(t=>!have.has(key(t)))).toEqual([])
 })
})
