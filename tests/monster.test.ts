import {existsSync,readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {COLOURS,KINDS,LEVELS,LIMIT,MOOD_PATTERN,MOODS,PATTERNS,SHAPES,SIZES,add,courseOf,isMany,isTrue,judge,keyOf,nextOrder,orderOf,points,remove,roundLength,same,sayAbout,suits,taskOf,type Kind,type Level,type Line,type Monster,type Order,type Part} from '../games/monster/rules'
import {boundsOf,cellsOf,lift,places,standsOf,widthAt,type Outline} from '../games/monster/layout'
const made=JSON.parse(readFileSync('bank/world/patterns.json','utf8')) as {patterns:{id:string;lines:Line[]}[]}
const words=JSON.parse(readFileSync('bank/world/words.json','utf8')) as {sentences:{en:string}[]}
const voices=JSON.parse(readFileSync('bank/voices/index.json','utf8')) as {packs:Record<string,{clips:Record<string,Record<string,unknown>>}>}
const lines=made.patterns.flatMap(p=>p.lines.map(l=>({...l,pattern:p.id}))).filter(l=>l.pattern.startsWith('p-monster-')),course=courseOf(lines),orders=[...course[1],...course[2],...course[3]]
const seeded=(n:number)=>()=>{n=(n*1664525+1013904223)>>>0;return n/2**32}
const by=(en:string)=>orders.find(o=>o.text===en)!
/** Doğru canavarı yalnız ekrandaki tepsilerle yapar. */
const build=(o:Order,r:()=>number)=>{const t=taskOf(o,r);let m=t.start;for(let i=0;i<30;i++){const v=judge(t,m);if(v.ok)return{t,m,steps:i};if(v.wrong.length){m=remove(m,v.wrong[0]);continue}const q=t.trays.find(p=>suits(p,v.need[0].want));expect(q,o.text).toBeTruthy();m=add(m,{...q!})!.monster}throw Error('stuck: '+o.text)}
describe('Monster Lab: sentences',()=>{
 it('every sentence of the pool is understood and belongs to one level',()=>{
  const play=lines.filter(l=>l.pattern!==MOOD_PATTERN);expect(play.length).toBeGreaterThan(200);expect(orders.length).toBe(play.length);for(const l of play)expect(orderOf(l),l.en).toBeTruthy()
  expect(LEVELS.map(l=>course[l.level].length).every(n=>n>=50)).toBe(true);expect(course.moods.map(m=>m.mood).sort()).toEqual([...MOODS].sort());for(const v of [1,2,3] as const)expect([...new Set(course[v].map(o=>o.pattern))].sort()).toEqual([...PATTERNS[v]].sort())
 })
 it('the order says the same as the English sentence',()=>{
  const number=['one','two','three','four','five'],plural=(k:string,n:number)=>n===1?k:k==='tooth'?'teeth':k+'s'
  for(const o of orders){for(const w of o.want){if(isMany(w.kind))expect(o.text).toMatch(new RegExp(`\\b${number[w.count-1]}\\b.*\\b${plural(w.kind,w.count)}\\b`));else expect(o.text).toContain(w.kind);if(w.colour)expect(o.text).toContain(w.colour);if(w.size)expect(o.text).toContain(w.size)}
   if(o.none)expect(o.text).toMatch(new RegExp(`hasn't got .*\\b${plural(o.none,isMany(o.none)?2:1)}\\b`));else expect(o.text).not.toContain("hasn't")}
 })
 it('a sentence that is not understood is left out',()=>{for(const [pattern,...fill] of [['p-monster-count','nine','eye'],['p-monster-count','two','nose'],['p-monster-count','two','wheel'],['p-monster-colour','happy','nose'],['p-monster-and','two','arm','long','nose'],['p-monster-not','two','leg','leg'],['p-other','two','leg']])expect(orderOf({id:'x',en:'x',pattern,fill}),fill.join()).toBeUndefined()})
 it('everything the game says is recorded',()=>{
  const have=new Set(Object.values(voices.packs).flatMap(p=>Object.values(p.clips).flatMap(c=>Object.keys(c)))),key=(s:string)=>s.toLowerCase().replace(/[.!]+$/,'')
  // main.ts içinde say('...') ile söylenen her söz de denenir.
  const code=readFileSync('games/monster/main.ts','utf8'),said=[...code.matchAll(/say\((?:"([^"]+)"|'([^']+)')/g)].map(m=>m[1]??m[2]);expect(said).toContain("Hello! I'm a monster!")
  const all=[...lines.map(l=>l.en),...said,'Well done!','Fantastic!','Red team, your turn!','Blue team, your turn!','Red team wins!','Blue team wins!',"It's a draw!"];expect(all.filter(s=>!have.has(key(s)))).toEqual([])
  for(const s of said)expect(words.sentences.some(w=>w.en===s),s).toBe(true)
 })
})
describe('Monster Lab: the machine',()=>{
 it('every monster can be built from its trays, with at most two or three other parts',()=>{for(const o of orders)for(let s=0;s<6;s++){
  const {t,m}=build(o,seeded(s*77+o.text.length));expect(judge(t,t.done).ok,o.text).toBe(true);expect(m.parts.length).toBe(t.done.parts.length);const right=t.trays.filter(p=>o.want.some(w=>suits(p,w))).length
  expect(right,o.text).toBe(o.want.length);expect(t.trays.length-right,o.text).toBeGreaterThanOrEqual(2);expect(t.trays.length,o.text).toBeLessThanOrEqual(4);expect(t.trays.every((p,i)=>t.trays.every((q,j)=>i===j||!same(p,q))),o.text).toBe(true)
  expect(judge(t,t.start).ok,o.text).toBe(false)}})
 it('counts, sizes and colours must be exact',()=>{
  const t=taskOf(by("It's got three eyes and a long tail."),seeded(3)),eye=t.trays.find(p=>p.kind==='eye')!,tail=(s:string)=>t.trays.find(p=>p.kind==='tail'&&p.size===s)!,put=(...l:Part[])=>l.reduce((m,p)=>add(m,{...p})!.monster,t.start)
  expect(judge(t,put(eye,eye,eye,tail('long'))).ok).toBe(true);expect(judge(t,put(eye,eye,tail('long'))).need).toEqual([{want:t.order.want[0],left:1}])
  const four=judge(t,put(eye,eye,eye,eye,tail('long')));expect(four.ok).toBe(false);expect(four.wrong.length).toBe(1);const short=judge(t,put(eye,eye,eye,tail('short')));expect(short.wrong).toEqual([3]);expect(short.need[0].want.kind).toBe('tail')
 })
 it('extra parts from the open trays are wrong, parts nobody spoke of are not',()=>{
  for(const o of orders){const {t,m}=build(o,seeded(o.text.length));
   for(const p of t.trays.filter(p=>!o.want.some(w=>w.kind===p.kind)&&!m.parts.some(x=>x.kind===p.kind))){const r=add(m,{...p})!,v=judge(t,r.monster);expect(v.ok,o.text+' + '+p.kind).toBe(false);expect(v.wrong).toEqual([r.at])}
   m.parts.forEach((p,i)=>{if(!o.want.some(w=>w.kind===p.kind))expect(judge(t,remove(m,i)).ok,o.text+' - '+p.kind).toBe(true)})}
 })
 it('the ready-made face is never judged and never stands beside a part of the same kind',()=>{for(const o of orders){const {t,m}=build(o,seeded(9));expect(judge(t,{...m,face:{eye:!m.face.eye,mouth:!m.face.mouth}}).ok).toBe(true);expect(t.start.face.eye).toBe(!t.trays.some(p=>p.kind==='eye')&&!t.start.parts.some(p=>p.kind==='eye')&&o.none!=='eye');expect(t.start.face.mouth&&(o.none==='mouth'||o.want.some(w=>w.kind==='mouth')),o.text).toBe(false)}})
 it('"hasn\'t got": the unwanted part is on the monster and must come off',()=>{for(const o of orders.filter(o=>o.none))for(let s=0;s<8;s++){const t=taskOf(o,seeded(s*13));expect(t.start.parts.filter(p=>p.kind===o.none).length,o.text).toBeGreaterThan(0);expect(t.start.parts.some(p=>p.kind!==o.none),o.text).toBe(true);expect(t.trays.some(p=>p.kind===o.none)).toBe(false);let m=t.start;for(const w of o.want)for(let i=0;i<w.count;i++)m=add(m,{...t.trays.find(p=>suits(p,w))!})!.monster;expect(judge(t,m).ok,o.text).toBe(false);m={...m,parts:m.parts.filter(p=>p.kind!==o.none)};expect(judge(t,m).ok,o.text).toBe(true)}})
 it('a painted body: only the colour in the sentence is right',()=>{const t=taskOf(by("It's got a red body."),seeded(4));expect(t.start.body).toBe('plain');for(const p of t.trays.filter(p=>p.kind==='body'))expect(judge(t,add(t.start,p)!.monster).ok).toBe(p.colour==='red');expect(judge(t,{...t.start,body:'blue'}).paint).toBe(true)})
 it('body and other parts never have the colour that the sentence names',()=>{for(const o of orders)for(let s=0;s<5;s++){const t=taskOf(o,seeded(s*31+7)),named=o.want.flatMap(w=>w.colour?[w.colour]:[]);expect(named).not.toContain(t.start.body);expect(named).not.toContain(t.start.accent);expect(t.start.body).not.toBe(t.start.accent)}})
 it('five of a kind is the most; a single part is replaced; the key knows the same monster again',()=>{
  const t=taskOf(by("It's got a red nose."),seeded(1)),nose=t.trays.filter(p=>p.kind==='nose');let m=add(t.start,{...nose[0]})!.monster;expect(add(m,{...nose[0]})).toBeNull();const r=add(m,{...nose[1]})!;expect(r.out).toEqual(nose[0]);expect(r.monster.parts.filter(p=>p.kind==='nose').length).toBe(1)
  m=t.start;for(let i=0;i<LIMIT;i++)m=add(m,{kind:'arm',colour:'red'})!.monster;expect(add(m,{kind:'arm',colour:'red'})).toBeNull();expect(keyOf(m)).toBe(keyOf({...m,parts:[...m.parts].reverse()}));expect(keyOf(remove(m,0))).not.toBe(keyOf(m))
 })
})
describe('Monster Lab: a round',()=>{
 const play=(level:Level,teams:boolean,r:()=>number)=>{const d:Order[]=[];for(let i=0;i<roundLength(teams);i++)d.push(nextOrder(course,level,d,r)!);return d}
 it('is always complete, without a repeated sentence, and mixes what its level has',()=>{for(const level of [1,2,3] as const)for(const teams of [false,true])for(let s=0;s<30;s++){const d=play(level,teams,seeded(s*7+level));expect(d.every(Boolean)).toBe(true);expect(new Set(d.map(o=>o.text)).size).toBe(roundLength(teams));expect(new Set(d.flatMap(o=>o.want.map(w=>w.kind))).size).toBeGreaterThanOrEqual(4);for(const p of PATTERNS[level])expect(d.some(o=>o.pattern===p),p).toBe(true)}})
 it('gives two points for gold and one for silver',()=>{const s=[{team:0,gold:true},{team:1,gold:false},{team:-1,gold:false},{team:0,gold:false}];expect([points(s,0),points(s,1)]).toEqual([3,1])})
 it('a true sentence can be found for a free monster',()=>{for(const o of orders){const m=taskOf(o,seeded(5)).done;expect(isTrue(o,m),o.text).toBe(true);expect(isTrue(sayAbout(course,m,'',seeded(2))!,m)).toBe(true)}})
})
/* ---- yerleşim: her parçanın her sayısı, her gövdede ---- */
const FILE='games/monster/img/parts.json'
describe.skipIf(!existsSync(FILE))('Monster Lab: places on the body',()=>{
 const meta=JSON.parse(readFileSync(FILE,'utf8')) as {parts:Record<string,unknown[]>},outline=(s:string):Outline=>({top:meta.parts['body_'+s][7] as number,half:meta.parts['body_'+s][8] as number[]})
 const with_=(shape:Monster['shape'],kind:Kind,n:number,size?:Part['size'],more:Part[]=[]):Monster=>({shape,tuft:'mop',body:'red',accent:'blue',face:{eye:kind!=='eye',mouth:true},parts:[...Array.from({length:n},()=>({kind,colour:'green',...size?{size}:{}}) as Part),...more]})
 it('one to five of every part in every size: apart from each other and on the body',()=>{
  for(const shape of SHAPES)for(const kind of KINDS.filter(isMany))for(const size of [undefined,...(SIZES[kind]??[])])for(let n=1;n<=5;n++){
   const o=outline(shape),m=with_(shape,kind,n,size),at=places(m,o),name=[shape,n,size,kind].join(' ');expect(at.length).toBe(n);if(kind==='tooth')continue
   for(let i=0;i<n;i++)for(let j=0;j<i;j++){const d=Math.hypot(at[i].x-at[j].x,at[i].z-at[j].z);expect(d,name).toBeGreaterThan(kind==='eye'?.33*(at[i].s+at[j].s)*.98:kind==='leg'?.24:.1)}
   for(const p of at){expect(Math.abs(p.x),name).toBeLessThanOrEqual(widthAt(o,Math.max(0,Math.min(o.top-.3,p.z)))+.45);expect(p.z,name).toBeGreaterThanOrEqual(0);expect(p.z,name).toBeLessThan(o.top+.6);expect(p.s).toBeGreaterThan(.3)}}
 })
 it('legs lift the body, big is clearly bigger than small',()=>{for(let n=1;n<=5;n++)expect(lift(with_('ball','leg',n))).toBeGreaterThan(.4);expect(lift(with_('ball','arm',2))).toBe(0);for(const shape of SHAPES)for(const kind of ['eye','ear','horn'] as const)for(let n=1;n<=5;n++){const s=(z:Part['size'])=>places(with_(shape,kind,n,z),outline(shape))[0].s;expect(s('big')/s('small'),shape+kind+n).toBeGreaterThan(1.5)}})
 it('trays: every part fits its tray, big and small stand at the same scale',()=>{for(const o of orders)for(const r of [{x:0,y:0,w:366,h:220},{x:0,y:0,w:336,h:150},{x:0,y:0,w:330,h:420},{x:0,y:0,w:180,h:230},{x:0,y:0,w:900,h:380}]){
  const t=taskOf(o,seeded(8)),c=cellsOf(t.trays,r,8,90);expect(c.length).toBe(t.trays.length);c.forEach((q,i)=>{const[w,h]=boundsOf(t.trays[i]);expect(w*q.u).toBeLessThanOrEqual(q.w);expect(h*q.u).toBeLessThanOrEqual(q.h);expect(q.x).toBeGreaterThanOrEqual(r.x-.01);expect(q.x+q.w).toBeLessThanOrEqual(r.x+r.w+.01);expect(q.y+q.h).toBeLessThanOrEqual(r.y+r.h+.01);expect(Math.min(q.w,q.h),o.text+r.w).toBeGreaterThan(58);t.trays.forEach((p,j)=>{if(p.kind===t.trays[i].kind)expect(c[j].u).toBe(q.u)})})}})
 it('the party has a place for everybody, and nobody stands on the scientist',()=>{for(const p of [true,false])for(let n=1;n<=10;n++){const {all,host}=standsOf(n,p);expect(all.length).toBe(n);expect(new Set(all.map(q=>q.x+' '+q.y)).size).toBe(n);const u=60;for(const q of all){expect(Math.hypot((q.x-host.x)/1.6,q.y-host.y),`${n} ${p} ${q.x} ${q.y}`).toBeGreaterThan(p?62:80);expect(q.x-1.2*u*q.k).toBeGreaterThan(-1);expect(q.x+1.2*u*q.k).toBeLessThan(p?461:901)}}})
 it('colours are all different',()=>{expect(new Set(COLOURS).size).toBe(7)})
})
