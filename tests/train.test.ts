import {readFileSync} from 'node:fs'
import {describe,expect,it} from 'vitest'
import {LEVELS,PATTERNS,commas,courseOf,extraWord,goodStart,mixed,nextWord,pictures,plan,points,smallFirst,taskOf,tripLength,wayOf,wordsOf,type Level,type Line,type Task} from '../games/train/rules'
import {HEAD,REAR,ROW,VAN,arrange,best,wagonWidth} from '../games/train/yard'
import {voiceKey} from '../engine/sound'
import {nearLines,type LinePool,type PoolLine} from '../engine/world-bank'
const made=JSON.parse(readFileSync('bank/world/patterns.json','utf8')) as {patterns:{id:string;lines:Line[]}[]}
const bank=JSON.parse(readFileSync('bank/world/words.json','utf8')) as {words:{id:string;en:string}[];sentences:{en:string}[]}
const pictured=new Set(Object.values((JSON.parse(readFileSync('bank/world/pictures.json','utf8')) as {sheets:Record<string,{pictures:string[]}>}).sheets).flatMap(s=>s.pictures))
const extra=JSON.parse(readFileSync('scripts/voices/extra.json','utf8')) as Record<string,Record<string,string[]>>
const words=new Map(bank.words.map(w=>[w.id,w.en])),wanted=Object.values(PATTERNS).flat()
const lines=made.patterns.flatMap(p=>p.lines.map(l=>({...l,pattern:p.id}))).filter(l=>wanted.includes(l.pattern)),course=courseOf(lines,words),all=Object.values(course).flat()
const pool={lines} as unknown as LinePool
const seeded=(n:number)=>()=>{n=(n*1664525+1013904223)>>>0;return n/2**32}
const line=(en:string)=>{const l=lines.find(x=>x.en===en);expect(l,en).toBeTruthy();return taskOf(l!,words)!}
/** "I like tea, but I don't like milk" -> vagonlar; birden çok kelimeli vagon altçizgiyle */
const cars=(s:string)=>s.replace(/[.,?]/g,'').split(' ').map(w=>w.replaceAll('_',' '))
const right=(t:Task,s:string)=>expect(wayOf(t,cars(s)),s).toBeTruthy(),wrong=(t:Task,s:string)=>expect(wayOf(t,cars(s)),s).toBeUndefined()
describe('Sentence Train: wagons',()=>{
 it('every pattern is in the pool and every sentence becomes a train',()=>{for(const p of wanted)expect(lines.filter(l=>l.pattern===p).length,p).toBeGreaterThan(9);expect(all.length).toBe(lines.length);for(const v of [1,2,3] as const)expect(course[v].length).toBeGreaterThan(200)})
 it('the wagons with their commas and the end mark spell the sentence of the pool',()=>{for(const t of all){const w=t.ways[0];expect(w.words.map((x,i)=>x+(w.comma[i]?',':'')).join(' ')+t.end).toBe(t.text)}})
 it('every word on a wagon has a recording: a pool word or the voice pack "train"',()=>{
  const known=new Set([...bank.words.map(w=>w.en),...extra.train.main].map(w=>w.toLowerCase())),missing=new Set<string>()
  for(const t of all)for(const w of t.ways[0].words)if(!known.has(w.toLowerCase()))missing.add(w)
  for(const l of lines.filter(l=>PATTERNS[3].includes(l.pattern))){const x=extraWord(taskOf(l,words)!,nearLines({...l,words:[]} as unknown as PoolLine,pool,6,seeded(1)),words);if(x&&!known.has(x.toLowerCase()))missing.add(x)}
  expect([...missing]).toEqual([])
 })
 it('a pool word of several words is one wagon',()=>{
  expect(wordsOf(lines.find(l=>l.en==='Stop in front of the bus stop, please.')!,words)).toEqual(['Stop','in front of','the','bus stop','please'])
  expect(line("I like ice cream, but I don't like soup.").ways[0].words[2]).toBe('ice cream')
  for(const l of lines)for(const f of l.fill){const w=words.get(f);if(w?.includes(' '))expect(wordsOf(l,words).map(x=>x.toLowerCase()),l.en).toContain(w.toLowerCase())}
 })
 it('only the first word has a capital because of its place; names and I keep theirs',()=>{for(const t of all){const w=t.ways[0].words;expect(w[0][0]).toBe(w[0][0].toUpperCase());for(const x of w.slice(1))if(/^[A-Z]/.test(x))expect([...words.values(),'I'],x).toContain(x)}})
 it('everything the game says is recorded: wagons, extra wagons, sentences and the spoken texts of the game',()=>{
  const voices=JSON.parse(readFileSync('bank/voices/index.json','utf8')) as {packs:Record<string,{clips:Record<string,Record<string,unknown>>}>}
  const have=new Set(Object.values(voices.packs).flatMap(p=>Object.values(p.clips).flatMap(c=>Object.keys(c)))),missing=new Set<string>(),say=(s:string)=>{if(!have.has(voiceKey(s)))missing.add(s)}
  for(const t of all){say(t.text);t.ways[0].words.forEach(say)}
  for(const l of lines.filter(l=>PATTERNS[3].includes(l.pattern))){const x=extraWord(taskOf(l,words)!,nearLines({...l,words:[]} as unknown as PoolLine,pool,8,seeded(3)),words);if(x)say(x)}
  // Oyunun kendi sözleri: main.ts icindeki say('...') metinleri ve ekiplerin cümleleri
  const code=readFileSync('games/train/main.ts','utf8'),spoken=[...code.matchAll(/\bsay\(([^;]*?)\)[;.]/g)].flatMap(m=>[...m[1].matchAll(/'([A-Z][^']+)'/g)].map(x=>x[1]));expect(spoken.length).toBeGreaterThan(5)
  for(const s of [...spoken,'Red team, your turn!','Blue team, your turn!','Red team wins!','Blue team wins!',"It's a draw!"])say(s)
  expect([...missing]).toEqual([])
 })
})
describe('Sentence Train: right and wrong trains',()=>{
 it('every accepted order uses the same wagons, starts with the same capital word and is different from the others',()=>{
  for(const t of all){const key=(l:string[])=>[...l].sort().join('|');expect(new Set(t.ways.map(w=>w.words.join('|'))).size,t.text).toBe(t.ways.length)
   for(const w of t.ways){expect(key(w.words),t.text).toBe(key(t.ways[0].words));expect(w.words[0],t.text).toBe(t.ways[0].words[0]);expect(w.comma).toEqual(commas(w.words));expect(goodStart(t,w.words)).toBe(w.words.length);
    w.words.forEach((x,i)=>{const n=w.words[i+1];if(x==='a'||x==='an')expect(x,w.words.join(' ')).toBe(/^(?!uni)[aeiou]/i.test(n)?'an':'a');if(x==='the'||x==='The')expect(n,w.words.join(' ')).not.toMatch(/^(the|a|an|is|and|please|at)$/)})}}
 })
 it('swaps that keep the pattern are right',()=>{
  const like=line("I like pizza, but I don't like tea.");right(like,"I like pizza but I don't like tea");right(like,"I like tea but I don't like pizza");wrong(like,"I don't like tea but I like pizza");expect(like.ways[1].comma.indexOf(true)).toBe(2)
  const between=line('The cinema is between the museum and the theatre.');for(const s of ['The cinema is between the theatre and the museum','The museum is between the cinema and the theatre'])right(between,s);wrong(between,'The between cinema is the museum and the theatre')
  const box=line('My suitcase is big and green.');right(box,'My suitcase is green and big');wrong(box,'My suitcase big is and green')
  right(line("She's got long hair and brown eyes."),"She's got brown_eyes and long_hair")
  right(line('Put the box next to the bed, please.'),'Put the bed next_to the box please')
  const truck=line("I'd like a hamburger with cheese and tomatoes, please.");right(truck,"I'd like a hamburger with tomatoes and cheese please");right(truck,"I'd like cheese and tomatoes with a hamburger please");wrong(truck,"I'd like hamburger a with cheese and tomatoes please")
 })
 it('other correct sentences of the same wagons are right',()=>{
  right(line('Pick up the red ball.'),'Pick the red ball up');right(line("I'm going to the museum by train."),"I'm going by train to the museum")
  const route=line('Go straight, turn left at the corner and stop near the zoo.');right(route,'Go straight stop near the zoo and turn left at the corner');right(route,'Go straight turn left at the zoo and stop near the corner')
  right(line("He's got a moustache and he's wearing a green hat."),"He's wearing a green hat and he's got a moustache")
  const bag=line("It's a big green bag with pink flowers.");right(bag,"It's a big pink bag with green flowers");right(bag,"It's a green bag with big pink flowers");wrong(bag,"It's a green big bag with pink flowers")
  const two=line("I'd like a hamburger with three onions and one cucumber, please.");wrong(two,"I'd like a hamburger with one onions and three cucumber please");right(two,"I'd like a hamburger with one cucumber and three onions please")
  right(line("It's got two legs, but it hasn't got a nose."),"It's got a nose but it hasn't got two legs")
 })
 it('nonsense and a wrong capital are not right',()=>{
  wrong(line('Put the clock on the shelf, please.'),'Put the shelf on the clock please')
  const t=line('The cinema is between the museum and the theatre.');wrong(t,'the cinema is between The museum and the theatre');expect(smallFirst(t,cars('the cinema is'))).toBe(true);expect(smallFirst(t,cars('cinema is'))).toBe(false)
  for(const x of lines.filter(l=>l.pattern==='p-put-between'))for(const w of taskOf(x,words)!.ways)expect(['window','door']).not.toContain(w.words[2])
 })
 it('finds the first wrong wagon; the right beginning stays; equal words are interchangeable',()=>{
  const t=line('Put the box next to the bed, please.');expect(goodStart(t,cars('Put the box the next_to bed please'))).toBe(3);expect(goodStart(t,cars('box Put'))).toBe(0);expect(goodStart(t,[])).toBe(0);expect(nextWord(t,['Put','the','box'])).toBe('next to');expect(nextWord(t,[])).toBe('Put')
  for(const x of all){const done:string[]=[];for(let i=0;i<20;i++){const n=nextWord(x,done);if(!n)break;done.push(n)}expect(done).toEqual(x.ways[0].words)}
 })
})
describe('Sentence Train: a journey',()=>{
 it('has the full number of different sentences, mixes the patterns and grows longer',()=>{
  for(const level of [1,2,3] as Level[])for(const teams of [false,true])for(let i=0;i<30;i++){const n=tripLength(teams),p=plan(course,level,n,()=>true,seeded(i*31+level));expect(p.length).toBe(n);expect(new Set(p.map(t=>t.text)).size).toBe(n);expect(new Set(p.map(t=>t.pattern)).size).toBeGreaterThanOrEqual(Math.min(n,PATTERNS[level].length));const len=p.map(t=>t.ways[0].words.length);expect(len[0]).toBeLessThanOrEqual(len[n-1]+1)}
 })
 it('never gets stuck when only a few sentences fit the screen',()=>{expect(plan(course,3,10,()=>false,seeded(4)).length).toBe(10);expect(plan(course,3,8,t=>t.ways[0].words.length<9,seeded(4)).every(t=>t.ways[0].words.length<9)).toBe(true)})
 it('starts mixed',()=>{for(const t of all.filter((_,i)=>i%7===0)){const m=mixed(t.ways[0].words,t,seeded(t.text.length));expect([...m].sort()).toEqual([...t.ways[0].words].sort());expect(goodStart(t,m)).toBeLessThan(t.ways[0].words.length)}})
 it('level 3: the extra wagon is one word of the same kind of sentence and is not in the sentence',()=>{
  let n=0;const l3=lines.filter(l=>PATTERNS[3].includes(l.pattern));for(const l of l3){const t=taskOf(l,words)!,x=extraWord(t,nearLines({...l,words:[]} as unknown as PoolLine,pool,6,seeded(l.en.length)),words);if(x){n++;expect(t.ways[0].words.map(w=>w.toLowerCase())).not.toContain(x.toLowerCase())}}expect(n).toBe(l3.length)
 })
 it('the board can show every sentence: each picture exists',()=>{const pic=new Map((bank.words as {id:string;pic?:string}[]).map(w=>[w.id,w.pic]));for(const t of all){const p=pictures(t);expect(p.length).toBeGreaterThan(0);for(const x of p)if(!['left','right'].includes(x.word))expect(pictured.has(pic.get(x.word)??''),t.text+' '+x.word).toBe(true)}})
 it('gives two points for gold and one for silver',()=>{const s=[{team:0,gold:true},{team:1,gold:false},{team:-1,gold:false},{team:0,gold:false}];expect([points(s,0),points(s,1)]).toEqual([3,1])})
 it('has three levels',()=>expect(LEVELS.map(l=>l.level)).toEqual([1,2,3]))
})
describe('Sentence Train: the railway yard on every screen',()=>{
 // Yazı genişliği yaklaşık: harf başına .56 em (tarayıcıda gerçek yazı tipi ölçülür)
 const wide=(w:string)=>wagonWidth(w.length*.56),screens:[string,number,number,number][]=[['phone',390,844,170],['small phone',360,640,165],['phone lying down',844,390,66],['laptop',1366,768,110],['tablet',1024,768,110],['smartboard',1920,1080,146],['4K',3840,2160,292]]
 for(const [name,W,H,top] of screens)it(`${name}: train, waiting wagons and engine are inside the screen in every order`,()=>{
  let shown=0;for(const t of all.filter((_,i)=>i%5===0)){
   const ws=t.ways[0].words.map(wide);if(PATTERNS[3].includes(t.pattern))ws.push(wide('yellow'));if(best(ws,ws,W,H,top).font<18.5)continue;shown++
   const y=arrange(ws,ws,W,H,top,0),random=seeded(ws.length+t.text.length),left=y.left-.01,right=y.right+.01,floor=y.by+.6*y.unit
   expect(y.unit*.8,t.text).toBeGreaterThan(15);expect(y.by-3.8*y.unit,t.text).toBeGreaterThan(top-.35*y.unit);expect(y.engine-REAR).toBeGreaterThanOrEqual(left)
   for(const [i,h] of y.homes.entries()){expect(h.x,t.text).toBeGreaterThan(left);expect(h.x+ws[i]).toBeLessThan(right);expect(y.by-h.y*y.unit+.4*y.unit).toBeLessThanOrEqual(H)}
   for(let k=0;k<8;k++){
    const order=mixed(ws.map((_,i)=>String(i)),{...t,ways:[{words:ws.map((_,i)=>String(i)),comma:[]}]},random).map(i=>ws[+i]),p=y.place(order)
    const row=new Map<number,number>();p.cars.forEach((c,i)=>{expect(c.x,t.text).toBeGreaterThanOrEqual(c.y===0?y.engine+HEAD-.01:left);expect(c.x+order[i],t.text).toBeLessThan(right);expect(c.x).toBeGreaterThanOrEqual(row.get(c.y)??-1e9);row.set(c.y,c.x+order[i])})
    expect(p.van.x+VAN,t.text).toBeLessThan(right);expect(p.van.x).toBeGreaterThanOrEqual(row.get(p.van.y)??-1e9);expect(-p.van.y).toBeLessThanOrEqual((y.rows-1)*ROW+.01)
   }
   expect(floor).toBeLessThan(H)
  }
  expect(shown).toBeGreaterThan(30)
 })
})
