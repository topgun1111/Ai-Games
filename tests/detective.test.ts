import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {COLOURS,EYES,HAIRS,HERS,HIS,LEVELS,PATTERNS,SAY,Solve,about,clueOf,courseOf,fits,has,left,makeCase,planOf,points,randomGuest,sound,unlike,type Case,type Guest,type Level,type Line} from '../games/detective/rules'
import {neighbour,plan} from '../games/detective/layout'
const made=JSON.parse(readFileSync('bank/world/patterns.json','utf8')) as {patterns:{id:string;topic:string;lines:Line[]}[]}
const words=JSON.parse(readFileSync('bank/world/words.json','utf8')) as {sentences:{en:string}[]}
const voices=JSON.parse(readFileSync('bank/voices/index.json','utf8')) as {packs:Record<string,{clips:Record<string,Record<string,unknown>>}>}
const used=Object.values(PATTERNS).flat(),lines=made.patterns.filter(p=>used.includes(p.id)).flatMap(p=>p.lines.map(l=>({...l,pattern:p.id}))),course=courseOf(lines)
const seeded=(n:number)=>()=>{n=(n*1664525+1013904223)>>>0;return n/2**32}
const plain:Guest={she:true,style:'bob',hair:'brown',eyes:'brown',freckles:false,face:'',hat:'',scarf:'',top:'t-shirt',colour:'red',glasses:false,skin:0,size:1,legs:0}
const line=(en:string)=>clueOf(lines.find(l=>l.en===en)!)!
/** Cümleyi oyunun kodundan ayrı, yalnız İngilizcesinden okuyan ikinci bir yorum: ikisi her misafirde aynı sonucu vermeli. */
function reads(g:Guest,en:string):boolean|undefined{
 const m=/^(He|She)('s got| isn't wearing|'s wearing) (.+)\.$/.exec(en)!;if((m[1]==='She')!==g.she)return false
 const parts=m[2]==="'s got"?m[3].split(/ and (?:he's wearing |she's wearing )?/):[m[3]]
 const one=(s:string):boolean|undefined=>{
  s=s.replace(/^an? /,'');let q:RegExpExecArray|null
  if(q=/^(\w+) eyes$/.exec(s))return g.eyes===q[1];if(s==='long hair')return g.style==='long'||(['ponytail','plaits'].includes(g.style)?undefined:false);if(s==='curly hair')return g.style==='curly'
  if(q=/^(\w+) hair$/.exec(s))return g.hair===q[1];if(s==='ponytail'||s==='plaits')return g.style===s;if(s==='freckles')return g.freckles;if(s==='glasses')return g.glasses;if(s==='beard'||s==='moustache')return g.face===s
  if(q=/^(?:(\w+) )?(hat|scarf)$/.exec(s)){const v=g[q[2] as 'hat'|'scarf'];return q[1]?v===q[1]:v!==''}
  if(q=/^(?:(\w+) )?(T-shirt|jumper)$/.exec(s))return g.top===q[2].toLowerCase()&&(!q[1]||g.colour===q[1]);throw Error(s)}
 const r=parts.map(one),all=r.includes(false)?false:r.includes(undefined)?undefined:true;return m[2].includes("isn't")&&all!==undefined?!all:all
}
describe('Little Detective: clues',()=>{
 it('every sentence of the patterns is understood, except things that no guest wears',()=>{
  const odd=lines.filter(l=>!clueOf(l)).map(l=>l.en.replace(/^\w+('s| isn't) (got|wearing) (an? )?|\.$/g,''))
  expect(new Set(odd)).toEqual(new Set(['wavy hair','trousers','shirt','coat','jacket','boots','jeans','tie','belt','raincoat','shorts','dress','skirt','cap','sunglasses','necklace','sandals','gloves','uniform']))
  expect(LEVELS.map(l=>course[l.level].length)).toEqual([56,15+8+27,56+32+8])
 })
 it('the game and the plain English agree for every sentence and 400 guests',()=>{
  const r=seeded(5),clues=lines.filter(l=>clueOf(l)).map(l=>({l,c:clueOf(l)!}));for(let i=0;i<400;i++){const g=randomGuest(i%2===0,r);for(const {l,c} of clues)if(fits(g,c)!==reads(g,l.en))throw Error(l.en+JSON.stringify(g))}
 })
 it('he and she, not, and two things at once',()=>{
  expect(fits(plain,line("She's wearing a red T-shirt."))).toBe(true);expect(fits(plain,line("He's wearing a red T-shirt."))).toBe(false);expect(fits(plain,line("She isn't wearing a red T-shirt."))).toBe(false)
  expect(fits({...plain,colour:'blue'},line("She isn't wearing a red T-shirt."))).toBe(true);expect(fits({...plain,she:false},line("She isn't wearing a hat."))).toBe(false)
  expect(fits({...plain,style:'plaits',eyes:'green'},line("She's got plaits and green eyes."))).toBe(true);expect(fits({...plain,style:'plaits'},line("She's got plaits and green eyes."))).toBe(false)
 })
 it('a ponytail or plaits may also be long hair, so neither yes nor no',()=>{for(const style of ['ponytail','plaits'] as const)expect(has({...plain,style},{what:'style',value:'long'})).toBeUndefined();expect(has({...plain,style:'curly'},{what:'style',value:'long'})).toBe(false)})
 it('everything the game says is recorded in the packs it loads',()=>{
  const key=(s:string)=>s.toLowerCase().replace(/[.!]+$/,''),have=new Set(['p-body','p-clothes','w-food','w-jobs','teams','feedback'].flatMap(p=>Object.keys(voices.packs[p].clips.main)))
  const say=[...lines.filter(l=>clueOf(l)).map(l=>l.en),...Object.values(SAY),"Red team, your turn!","Blue team, your turn!","Red team wins!","Blue team wins!","It's a draw!"]
  expect(say.filter(s=>!have.has(key(s)))).toEqual([]);const pool=new Set(words.sentences.map(s=>s.en));expect(Object.values(SAY).filter(s=>!pool.has(s))).toEqual([])
 })
})
describe('Little Detective: cases',()=>{
 const all:{k:Case;level:Level}[]=[];for(const level of [1,2,3] as const)for(const teams of [false,true])for(let i=0;i<350;i++){const w=planOf(level,teams),k=makeCase(course,level,w[i%w.length],seeded(i*31+level*7+(teams?3:0)));if(!k)throw Error(`no case ${level} ${i}`);all.push({k,level})}
 it('2100 random cases: every clue sends somebody away, the first leaves two or more, all together leave one',()=>{
  for(const {k,level} of all){expect(sound(k)).toBe(true);let n=k.guests.length;k.clues.forEach((c,i)=>{const l=left(k,i+1).length;expect(l).toBeLessThan(n);n=l;if(!i)expect(l).toBeGreaterThan(1);expect(PATTERNS[level]).toContain(c.pattern);expect(c.she).toBe(k.guests[k.who].she)});expect(left(k,k.clues.length)).toEqual([k.who])
   // Aynı sonuç İngilizceden bağımsız okununca da çıkar.
   expect(k.guests.map((g,i)=>k.clues.every(c=>reads(g,c.text)===true)?i:-1).filter(i=>i>=0)).toEqual([k.who])}
 })
 it('nobody is unclear, all guests look different, he and she are both there',()=>{for(const {k} of all){for(const g of k.guests){for(const c of k.clues)expect(fits(g,c)).not.toBeUndefined();expect((g.she?HERS:HIS).includes(g.style)).toBe(true);if(g.she)expect(g.face).toBe('')}
  k.guests.forEach((g,i)=>k.guests.slice(0,i).forEach(h=>expect(unlike(g,h)).toBeGreaterThan(2)));expect(new Set(k.guests.map(g=>g.she)).size).toBe(2)}})
 it('the first clue also removes a guest of the same he or she, so listening to one word is not enough',()=>{for(const {k} of all)expect(k.guests.some(g=>g.she===k.clues[0].she&&fits(g,k.clues[0])===false)).toBe(true)})
 it('cases are varied: place of the cake eater, he and she, clues, looks',()=>{
  expect(new Set(all.map(x=>JSON.stringify(x.k.guests))).size).toBe(all.length);const she=all.filter(x=>x.k.clues[0].she).length/all.length;expect(she).toBeGreaterThan(.35);expect(she).toBeLessThan(.65)
  for(const level of [1,2,3] as const){const c=all.filter(x=>x.level===level);expect(new Set(c.map(x=>x.k.who)).size).toBeGreaterThan(5);expect(new Set(c.flatMap(x=>x.k.clues.map(y=>y.id))).size,`clues of level ${level}`).toBeGreaterThan(course[level].length*.85);expect(new Set(c.flatMap(x=>x.k.clues.map(y=>y.pattern))).size).toBe(PATTERNS[level].length)}
  const g=all.flatMap(x=>x.k.guests);for(const v of COLOURS)expect(g.some(x=>x.hat===v&&x.scarf)).toBe(true);for(const v of HAIRS)expect(g.some(x=>x.hair===v)).toBe(true);for(const v of EYES)expect(g.some(x=>x.eyes===v)).toBe(true)
 })
 it('a whole game does not repeat a clue',()=>{for(const level of [1,2,3] as const)for(let i=0;i<25;i++){const r=seeded(i*5+level),used=new Set<string>();for(const w of planOf(level,i%2===0)){const k=makeCase(course,level,{...w,used},r)!;for(const c of k.clues){expect(used.has(c.id)).toBe(false);used.add(c.id)}}}})
 it('still works when the teacher has hidden most sentences',()=>{for(let i=0;i<40;i++){const few=courseOf(lines.filter(l=>['p-detective-hair','p-detective-wears'].includes(l.pattern)&&!l.fill.includes('hat')));for(const level of [1,2,3] as const)expect(makeCase(few,level,{guests:6,clues:3},seeded(i))).toBeTruthy()}})
 it('five cases alone, six for teams with an even number of turns',()=>{for(const l of [1,2,3] as const){expect(planOf(l,false).length).toBe(5);const t=planOf(l,true);expect(t.length).toBe(6);expect(t.reduce((n,w)=>n+w.clues,0)%2).toBe(0)}})
})
describe('Little Detective: playing a case',()=>{
 const k=makeCase(course,1,{guests:6,clues:3},seeded(9))!
 it('a perfect detective: everybody who does not fit goes, one is left',()=>{for(const x of [k,makeCase(course,3,{guests:8,clues:4},seeded(4))!]){const s=new Solve(x);for(;;){for(const i of s.out)expect(s.send(i)).toBe('bye');if(s.last)break;expect(s.next()).toEqual([])}expect([...s.here]).toEqual([x.who]);expect(s.accuse(x.who)).toBe(true);expect(s.wrong).toBe(0)}})
 it('a guest who fits stays and it counts as a mistake; two mistakes give the hint',()=>{const s=new Solve(k),i=s.right[0];expect(s.send(i)).toBe('stays');expect(s.here.has(i)).toBe(true);expect(s.hint).toBe(false);s.send(i);expect(s.hint).toBe(true);expect(s.wrong).toBe(2);for(const o of s.out)s.send(o);s.next();expect(s.step).toBe(1);expect(s.hint).toBe(false)})
 it('forgotten guests are found when the next clue is asked',()=>{const s=new Solve(k),o=s.out;s.send(o[0]);expect(s.next()).toEqual(o.slice(1));expect(s.step).toBe(0);expect(s.tries).toBe(1)})
 it('the wrong guest says no; the right one closes the case even if others still stand there',()=>{const s=new Solve(k);while(!s.last){for(const i of s.out)s.send(i);s.next()}const o=s.out[0];expect(s.accuse(o)).toBe(false);expect(s.closed).toBe(false);expect(s.accuse(k.who)).toBe(true);expect(s.closed).toBe(true)})
 it('points: gold 2, silver 1',()=>{const m=[{team:0,gold:true},{team:1,gold:false},{team:-1,gold:false}];expect([points(m,0),points(m,1)]).toEqual([2,1])})
 it('there is always a true sentence about every guest of the last party',()=>{const r=seeded(2);for(let i=0;i<500;i++){const g=randomGuest(i%2===0,r),a=about(course,g);expect(a.length).toBeGreaterThan(0);expect(a.every(c=>reads(g,c.text)===true)).toBe(true)}})
})
describe('Little Detective: where everybody stands',()=>{
 const sizes:[number,number,number][]=[[390,844,168],[360,640,160],[412,915,170],[768,1024,210],[844,390,64],[740,360,62],[1024,768,110],[1366,768,110],[1920,1080,140],[3840,2160,270]],wide:[number,number]=[2400,1350],tall:[number,number]=[1170,2300]
 it('every face is free to see and to touch, on every screen, with 6 to 9 guests',()=>{for(const [W,H,top] of sizes){const p=plan({W,H,top,wide,tall});for(const n of [6,7,8,9]){const l=p.slots(n);expect(l.length).toBe(n)
  for(const [i,a] of l.entries()){const at=`${W}x${H} ${n} guests, number ${i}`;expect(a.x-.6*a.s,at).toBeGreaterThan(0);expect(a.x+.6*a.s,at).toBeLessThan(W);expect(a.y,at).toBeLessThan(H);expect(a.y-2.05*a.s,at).toBeGreaterThan(top-2);expect(a.s*1.1,at+' face').toBeGreaterThan((W>H?Math.min(W/1.6,H):W)*.135)
   for(const b of l.slice(0,i))expect(Math.hypot(a.x-b.x,a.y-b.y),at).toBeGreaterThan(1.12*a.s)}
  for(let i=0;i<n-1;i++){const d=p.dance(i,n-1);expect(d.x).toBeGreaterThan(0);expect(d.x).toBeLessThan(W);expect(d.y).toBeGreaterThan(0)}}}})
 it('arrow keys reach every guest from every other one',()=>{for(const [W,H,top] of sizes)for(const n of [6,7,8,9]){const l=plan({W,H,top,wide,tall}).slots(n).map((s,id)=>({id,...s}));for(const a of l){const seen=new Set([a.id]);for(const id of seen)for(const [x,y] of [[-1,0],[1,0],[0,-1],[0,1]])seen.add(neighbour(l,id,x,y)!);expect(seen.size).toBe(n)}}})
})
