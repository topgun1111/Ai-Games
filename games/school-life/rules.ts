// Oyun kuralları: çizim, ses ve sayfadan bağımsızdır; bu yüzden tek başına test edilebilir.
export type Rng=()=>number
export const LANE=3
export const LANES=[-LANE,0,LANE]

// speed: birim/sn, gap: engel sıraları arasındaki süre (sn), row: harf/kelime sıraları arasındaki süre
export const PACES={
 easy:{name:'Easy',speed:14,gap:1,row:2.1},
 fast:{name:'Fast',speed:20,gap:.8,row:1.7},
 turbo:{name:'Turbo',speed:27,gap:.66,row:1.4},
 quiz:{name:'Quiz only',speed:20,gap:.8,row:1.7},
} as const
export type Pace=keyof typeof PACES

export type Kind='star'|'gem'|'cone'|'puddle'|'wall'|'ball'|'gap'|'ramp'|'pad'|'box'|'tile'
export interface Item{kind:Kind;x:number;y:number;z:number;hit:boolean;row?:number;text?:string;ok?:boolean;lane?:number;pull?:boolean}
export interface Puzzle{mode:'letters'|'words'|'order';parts:string[];gaps:number[];options:string[][];filled:number;wrong:number;say:string}
export type RideType='mix'|'rush'|'jump'|'puzzle'
export interface Ride{type:RideType;items:Item[];length:number;travelled:number;base:number;stars:number;got:number;hits:number;puzzle?:Puzzle}
export type Power='magnet'|'shield'|'double'
export interface Player{x:number;target:number;y:number;v:number;jump:{u:number;len:number;h:number}|null;boost:number;stun:number;grace:number;turbo:boolean;magnet:number;double:number;shield:boolean}
export type GameEvent={type:'star'|'gem'|'smash'|'bump'|'saved'|'splash'|'fall'|'ramp'|'pad'|'land'|'jackpot';item?:Item}|{type:'power';power:Power;item:Item}|{type:'tile';ok:boolean;item:Item}

const HOP={time:.62,h:2},FLY={time:1.05,h:3.4}
const low=(k:Kind)=>k==='cone'||k==='puddle'||k==='ball'||k==='gap'
export const hazard=(k:Kind)=>low(k)||k==='wall'
const pickup=(k:Kind)=>k==='star'||k==='gem'||k==='box'
const pick=<T>(a:readonly T[],rng:Rng)=>a[Math.floor(rng()*a.length)]
export function mix<T>(list:readonly T[],rng:Rng=Math.random):T[]{
 const b=list.slice()
 for(let i=b.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[b[i],b[j]]=[b[j],b[i]]}
 return b
}

export const newPlayer=():Player=>({x:0,target:0,y:0,v:0,jump:null,boost:0,stun:0,grace:0,turbo:false,magnet:0,double:0,shield:false})

// ---- Puanlama ----
export const multiplier=(streak:number)=>streak>=10?4:streak>=6?3:streak>=3?2:1
/** Hızlı cevap ek yıldızdır, yavaş cevap ceza değildir. Uzun cümleye daha çok okuma süresi verilir. */
export function quickStars(seconds:number,chars:number){
 const fast=3+chars*.05
 return seconds<fast?3:seconds<fast*2?2:1
}
export const answerStars=(quick:number,tries:number,streak:number)=>tries?1:quick*multiplier(streak)
export function medal(first:number,total:number){const p=first/total;return p>=.9?'gold':p>=.7?'silver':'bronze'}

// ---- Yanlış yapılan kelimeyi biraz sonra tekrar sor ----
/** kind: kelime ya da cümle kartı. reply: cevap, sorunun karşılığı olan cümledir (çeviri değil). */
export interface Card{topic:string;kind?:'word'|'sentence';theme?:Theme;reply?:boolean;q:string;voice:string;answer:string;wrong:string[];say:string;choices:string[];again?:boolean;boss?:boolean}
export function requeue(deck:Card[],index:number,rng:Rng=Math.random){
 const c=deck[index]
 if(c.again||c.boss)return
 deck.splice(Math.min(deck.length,index+4),0,{...c,again:true,choices:mix(c.choices,rng)})
}

// ---- Harf ve cümle bulmacaları ----
/** Gökyüzü bölümü: günleri sıraya dizme. Yalnız günlerin sorulduğu ünitede kullanılır. */
export const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
export function dayOrder(rng:Rng=Math.random):Puzzle{
 const from=Math.floor(rng()*4),parts=DAYS.slice(from,from+4)
 const options=[1,2,3].map(i=>[parts[i],...mix(DAYS.filter(d=>!parts.slice(0,i+1).includes(d)),rng).slice(0,2)])
 // Haftanın sonunda yeterli çeldirici kalmazsa geçmiş günler kullanılır.
 for(const o of options)for(const d of DAYS)if(o.length<3&&!o.includes(d))o.push(d)
 return {mode:'order',parts,gaps:[1,2,3],options,filled:0,wrong:0,say:parts.join(', ')}
}
const vowels='aeiou',consonants='bcdfghklmnprstwy'
export function makePuzzle(card:Card,pool:string[],rng:Rng=Math.random):Puzzle|null{
 const say=card.say
 if(card.kind==='sentence'){
  const parts=say.split(' ')
  if(parts.length<3||say.length>42)return null
  const gaps=mix(parts.map((_,i)=>i).slice(1),rng).slice(0,3).sort((a,b)=>a-b)
  const bare=(s:string)=>s.toLowerCase().replace(/[^a-z’]/g,'')
  const options=gaps.map(g=>{
   // Noktalama ipucu vermesin diye seçeneklerden kaldırılır.
   const right=parts[g].replace(/[.,!?]/g,'')
   const seen=new Set([bare(right)]),others:string[]=[]
   for(const w of [...mix(parts.slice(1),rng),...mix(pool,rng)]){
    const clean=w.replace(/[.,!?]/g,'')
    if(others.length<2&&bare(clean)&&!seen.has(bare(clean))){seen.add(bare(clean));others.push(clean)}
   }
   return [right,...others]
  })
  if(options.some(o=>o.length<3))return null
  return {mode:'words',parts,gaps,options,filled:0,wrong:0,say}
 }
 // Bayram ve ülke gibi çok kelimeli özel adlar harf harf yazdırılmaz.
 if(say.length>16||/^\p{Lu}.*\s/u.test(say))return null
 const parts=[...say]
 const free=parts.map((c,i)=>/[a-z]/.test(c)?i:-1).filter(i=>i>0)
 if(free.length<2)return null
 const gaps=mix(free,rng).slice(0,say.length<5?2:3).sort((a,b)=>a-b)
 const options=gaps.map(g=>{
  const c=parts[g],set=vowels.includes(c)?vowels:consonants
  return [c,...mix([...set].filter(x=>x!==c),rng).slice(0,2)]
 })
 return {mode:'letters',parts,gaps,options,filled:0,wrong:0,say}
}
/** Boşluklar henüz doldurulmadıysa null döner. */
export const puzzleView=(p:Puzzle)=>p.parts.map((s,i)=>p.gaps.indexOf(i)>=p.filled?null:s)

// ---- Bölümler ----
export type Theme='street'|'school'|'sky'|'festival'|'forest'
export const CHAPTERS:{theme:Theme;name:string;route:number}[]=[
 {theme:'street',name:'School Street',route:1},
 {theme:'school',name:'Inside the School',route:2},
 {theme:'sky',name:'Sky Week',route:3},
 {theme:'festival',name:'Festival Night',route:4},
 {theme:'forest',name:'Forest Trip',route:5},
]
/** Her bölümün kendi engel karışımı vardır. */
const bags:Record<Theme,string[]>={
 street:['one','two','line','hop','ramp','pad','one','ball'],
 school:['one','two','line','two','hop','ball','pad','one'],
 sky:['gap','line','gap','ramp','one','pad','two'],
 festival:['ramp','line','two','ramp','one','pad','hop'],
 forest:['hop','one','line','ball','hop','two','ramp'],
}
/** 1: bitirdi, 2: ilk denemede %70, 3: %90 */
export const chapterStars=(first:number,total:number)=>({gold:3,silver:2,bronze:1})[medal(first,total)]
/** stars: haritadaki bölümlerin sırasıyla yıldızları */
export const isOpen=(i:number,stars:number[],all:boolean)=>all||i===0||(stars[i-1]||0)>0

// ---- Son yarış: önce yanlış yapılan kelimeler sorulur ----
export const BOSS_LEAD=4,BOSS_MAX=8
export function bossDeck(cards:Card[],missed:Card[],rng:Rng=Math.random):Card[]{
 const base=cards.filter(c=>!c.again&&!c.boss),key=(c:Card)=>c.q+c.answer,seen=new Set<string>()
 return [...mix(missed,rng),...mix(base,rng),...mix(base,rng)].filter((c,i)=>i>=missed.length+base.length||!seen.has(key(c))&&!!seen.add(key(c)))
  .slice(0,BOSS_MAX).map(c=>({...c,again:false,boss:true,choices:mix(c.choices,rng)}))
}

// ---- İki takım yarışı ----
export interface Team{pos:number;streak:number;lock:number;right:number;wrong:number}
export interface Race{goal:number;teams:[Team,Team];winner:number}
const team=():Team=>({pos:0,streak:0,lock:0,right:0,wrong:0})
export const newRace=(goal=10):Race=>({goal,teams:[team(),team()],winner:-1})
/** Yanlış cevap 2 sn bekletir (rastgele basmayı önler); her üçüncü seri doğru iki adım ilerletir. */
export function raceAnswer(r:Race,side:0|1,ok:boolean,now:number):number{
 const t=r.teams[side]
 if(r.winner>=0||now<t.lock)return 0
 if(!ok){t.streak=0;t.wrong++;t.lock=now+2;return 0}
 t.right++;t.streak++
 const step=Math.min(r.goal-t.pos,t.streak%3===0?2:1)
 t.pos+=step
 if(t.pos>=r.goal)r.winner=side
 return step
}

// ---- Garaj: toplam yıldızla açılır, yıldız harcanmaz ----
export const KARTS=[['red','Red Rocket',0],['blue','Blue Bolt',80],['green','Green Frog',200],['pink','Candy Car',400],['black','Night Rider',700],['gold','Gold Comet',1200]] as const
export const HATS=[['none','No hat',0],['cap','School cap',50],['party','Party hat',140],['propeller','Propeller',300],['grad','Graduate',550],['wizard','Wizard',900],['crown','Crown',1500]] as const

// ---- Sürüş parkuru ----
export function buildRide(type:RideType,o:{speed:number;pace:Pace;lane:number;rng?:Rng;puzzle?:Puzzle|null;boxes?:boolean;theme?:Theme;rows?:number}):Ride{
 const rng=o.rng??Math.random,{gap,row}=PACES[o.pace],v=o.speed,items:Item[]=[]
 let lane=LANES.indexOf(o.lane);if(lane<0)lane=1
 let t=1
 const put=(kind:Kind,l:number,at:number,y=0,more:Partial<Item>={})=>items.push({kind,x:LANES[l],y,z:at*v,hit:false,lane:l,...more})
 const near=()=>pick([0,1,2].filter(l=>Math.abs(l-lane)===1),rng)
 const line=(l:number,at:number,n=4)=>{for(let i=0;i<n;i++)put('star',l,at+(i-(n-1)/2)*.11)}
 // Yıldız yayı, zıplamanın izlediği eğrinin aynısıdır.
 const arc=(l:number,from:number,j:typeof HOP,n:number)=>{for(let i=1;i<=n;i++){const u=i/(n+1);put('star',l,from+u*j.time,4*j.h*u*(1-u))}}
 if(type==='puzzle'&&o.puzzle){
  t=2.1
  o.puzzle.options.forEach((opts,k)=>{
   mix(opts,rng).forEach((text,l)=>put('tile',l,t,0,{row:k,text,ok:text===opts[0]}))
   if(k<o.puzzle!.options.length-1)line(1,t+row/2,3)
   t+=row
  })
  t-=row-.35
 }else if(type==='rush'){
  // Engelsiz yıldız yağmuru
  for(let k=0;k<Math.round(4.4/gap);k++){
   if(k)lane=near()
   line(lane,t,3);put(k%2?'gem':'star',lane,t+.24);t+=gap*.86
  }
 }else{
  let last=''
  const rows=o.rows??Math.round(4/gap)
  const bag=type==='jump'?(o.theme==='sky'?['gap','ramp','gap','line']:['hop','ramp','hop','line']):bags[o.theme??'street']
  for(let k=0;k<rows;k++){
   let p=pick(bag.filter(b=>b!==last),rng)
   if(k===rows-1&&p==='ramp')p='two'
   last=p
   if(p==='line'){lane=rng()<.4?lane:near();line(lane,t)}
   if(p==='one'){put(pick(['cone','puddle','wall'] as const,rng),lane,t);lane=near();line(lane,t)}
   if(p==='ball'){put('ball',lane,t);lane=near();line(lane,t,3)}
   if(p==='two'){if(rng()<.7)lane=near();for(let l=0;l<3;l++)if(l!==lane)put(pick(['wall','cone'] as const,rng),l,t);line(lane,t)}
   if(p==='hop'){for(let l=0;l<3;l++)put('cone',l,t);arc(lane,t-HOP.time/2,HOP,4)}
   if(p==='gap'){for(let l=0;l<3;l++)put('gap',l,t);arc(lane,t-HOP.time/2,HOP,4)}
   if(p==='pad'){put('pad',lane,t-.2);line(lane,t+.12,5)}
   if(p==='ramp'){for(let l=0;l<3;l++)if(l!==lane)put('wall',l,t);put('ramp',lane,t);arc(lane,t,FLY,6);t+=FLY.time}
   t+=gap
  }
  if(o.boxes){put('box',near(),t);t+=.1}
  else t-=gap*.6
 }
 return {type,items,length:(t+.35)*v,travelled:0,base:v,stars:items.filter(i=>i.kind==='star').length,got:0,hits:0,puzzle:o.puzzle??undefined}
}

export function hop(p:Player,base:number){
 if(p.jump)return false
 p.jump={u:0,len:HOP.time*base,h:HOP.h};return true
}
/** Kart hareketi. Zıplama süreye değil yola bağlıdır; yıldız yaylarıyla her hızda örtüşür. */
export function move(p:Player,want:number,dt:number){
 p.v+=(want-p.v)*(1-Math.exp(-dt*7))
 p.x+=(p.target-p.x)*(1-Math.exp(-dt*15))
 let landed=false
 if(p.jump){
  p.jump.u+=Math.max(p.v,8)*dt/p.jump.len
  if(p.jump.u>=1){p.jump=null;p.y=0;landed=true}
  else p.y=4*p.jump.h*p.jump.u*(1-p.jump.u)
 }
 return landed
}
export function stepRide(r:Ride,p:Player,dt:number,emit:(e:GameEvent)=>void,rng:Rng=Math.random):boolean{
 for(const k of ['boost','stun','grace','magnet','double'] as const)p[k]=Math.max(0,p[k]-dt)
 if(move(p,r.base*(p.stun?.45:p.boost?1.35:1),dt))emit({type:'land'})
 const d=p.v*dt
 r.travelled+=d
 for(const i of r.items){
  if(i.hit)continue
  const before=i.z
  i.z-=d
  if(i.kind==='ball')i.x=Math.max(-LANE,Math.min(LANE,LANES[i.lane!]+Math.sin(Math.max(0,i.z)*.14)*4))
  if(i.pull||p.magnet&&(i.kind==='star'||i.kind==='gem')&&i.z<13){
   i.pull=true
   const f=1-Math.exp(-dt*13);i.x+=(p.x-i.x)*f;i.y+=(p.y-i.y)*f
  }
  if(i.kind==='tile'){
   // Üç kutu da şeridi kapladığından, sıraya ulaşınca en yakın şerit seçilir.
   if(before>0&&i.z<=0&&i.lane===nearest(p.x)){
    for(const o of r.items)if(o.row===i.row&&o.kind==='tile')o.hit=true
    if(r.puzzle){r.puzzle.filled=i.row!+1;if(!i.ok)r.puzzle.wrong++}
    emit({type:'tile',ok:!!i.ok,item:i})
   }
   continue
  }
  const soft=pickup(i.kind)
  // Süpürme testi: düşük FPS'te nesnelerin içinden geçilmesin.
  if(!(i.z<(soft?1.4:.8)&&before>(soft?-1.3:-.5))||Math.abs(i.x-p.x)>(soft?1.55:1.05))continue
  if(soft){
   if(i.kind!=='box'&&!i.pull&&Math.abs(i.y-p.y)>1.5)continue
   i.hit=true
   if(i.kind==='box'){
    const got=pick(['magnet','shield','double','jackpot'] as const,rng)
    if(got==='jackpot')emit({type:'jackpot',item:i})
    else{if(got==='shield')p.shield=true;else p[got]=got==='magnet'?7:9;emit({type:'power',power:got,item:i})}
   }else{if(i.kind==='star')r.got++;emit({type:i.kind as 'star'|'gem',item:i})}
  }else if(i.kind==='ramp'){
   if(p.y<.6&&i.z<=.4){i.hit=true;p.jump={u:0,len:FLY.time*r.base,h:FLY.h};emit({type:'ramp',item:i})}
  }else if(i.kind==='pad'){
   if(p.y<.6){i.hit=true;p.boost=.9;emit({type:'pad',item:i})}
  }else{
   if(p.y>(low(i.kind)?.5:1.7))continue
   if(p.turbo&&i.kind==='gap')continue // turboda boşluğun üstünden uçulur
   if(p.turbo){i.hit=true;emit({type:'smash',item:i});continue}
   if(p.grace)continue
   i.hit=true
   if(p.shield){p.shield=false;p.grace=.6;emit({type:'saved',item:i});continue}
   r.hits++;p.stun=.45;p.grace=1.1;p.boost=0
   // Üç şeritlik engel sırası tek çarpışma sayılır.
   for(const o of r.items)if(o!==i&&Math.abs(o.z-i.z)<.01&&hazard(o.kind))o.hit=o.hit||i.kind==='gap'
   emit({type:i.kind==='puddle'?'splash':i.kind==='gap'?'fall':'bump',item:i})
  }
 }
 return r.travelled>=r.length
}
export const nearest=(x:number)=>Math.max(0,Math.min(2,Math.round(x/LANE)+1))

// ---- Görevler: her turda üç tanesi seçilir ----
export type Stat='streak'|'perfect'|'jumps'|'boxes'|'puzzles'|'quick'|'gems'|'smash'|'saved'
export interface Mission{stat:Stat;text:string;goal:number;done:boolean}
const missions:[Stat,string,number][]=[['streak','5 correct in a row',5],['perfect','2 perfect drives',2],['jumps','Jump 8 times',8],['boxes','Open 2 mystery boxes',2],['puzzles','Finish 1 word puzzle',1],['quick','5 quick answers',5],['gems','Catch 4 diamonds',4],['smash','Smash 3 cones in turbo',3]]
export function pickMissions(cards:number,rng:Rng=Math.random,puzzles=true):Mission[]{
 // Kısa rotada bitmeyecek görev verme.
 const ok=missions.filter(([s])=>cards>9||!['smash','perfect','gems'].includes(s)).filter(([s])=>puzzles||s!=='puzzles')
 return mix(ok,rng).slice(0,3).map(([stat,text,goal])=>({stat,text,goal,done:false}))
}
/** Sürüş sırası: ilk sürüş tanıtım, sonra çeşitler dönüşümlü gelir. */
export function rideType(n:number):RideType{return (['mix','puzzle','mix','rush','puzzle','jump'] as const)[n%6]}
