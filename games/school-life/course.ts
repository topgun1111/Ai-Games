// Kelime bankasındaki bir üniteyi bölümlere ve soru kartlarına çevirir. Ekran bilmez; testi tests/school-life.test.ts.
import {distractors,meanings,type BankSentence,type BankUnit,type BankWord} from '../../engine/bank'
import {CHAPTERS,DAYS,mix,type Card,type Rng,type Theme} from './rules'

/** slot: dünyanın sırası (0-4). İlerleme bu sıraya göre saklanır. route = slot+1; 0 bütün bölümler. */
export interface Chapter{slot:number;theme:Theme;name:string;topic:string;route:number;size:number;of:number}
/** week: günlerin hepsi bu ünitede var; gün sıralama bulmacası sorulabilir. */
export interface Course{chapters:Chapter[];week:boolean;size(route:number):number;topic(route:number):string;cards(route:number,most?:number):Card[]}

export const ROUND=10 // Bir bölümde en çok bu kadar soru gelir; kalan kelimeler sonraki oyunlara kalır.
const TOUR=8,TALK=4 // TALK: cümlelerin gittiği orman bölümü
const least=3
const curly=(s:string)=>s.replace(/'/g,'’')
const flat=(s:string)=>s.toLocaleLowerCase('tr').replace(/[^\p{L}\p{N} ]/gu,'').replace(/\s+/g,' ').trim()
/** Kapıya sığmayan uzun karşılıkta parantez içi atılır: "Zafer Bayramı (30 Ağustos)" */
const short=(tr:string)=>tr.length>24?tr.replace(/\s*\([^)]*\)/g,''):tr

// ---- Kelimeler ----
interface Part{words:BankWord[]}
/** Grupları sırasını bozmadan en çok dört bölüme dağıtır: küçükler birleşir, büyükler bölünür. */
export function chunk(words:BankWord[]):{topic:string;words:BankWord[]}[]{
 const byGroup=new Map<string,BankWord[]>()
 for(const w of words)byGroup.set(w.group,[...byGroup.get(w.group)??[],w])
 let parts:Part[]=[...byGroup.values()].map(words=>({words}))
 const join=(i:number)=>parts.splice(i,2,{words:[...parts[i].words,...parts[i+1].words]})
 for(;;){
  const small=parts.length>1&&parts.some(p=>p.words.length<least)
  if(parts.length<=TALK&&!small)break
  // En az kelimeli komşu çift birleşir; üç kelimeden az grup varsa önce o.
  let best=0,size=Infinity
  for(let i=0;i<parts.length-1;i++){
   const a=parts[i].words.length,b=parts[i+1].words.length
   if(small&&a>=least&&b>=least)continue
   if(a+b<size){size=a+b;best=i}
  }
  join(best)
 }
 while(parts.length<TALK){
  const i=parts.reduce((m,p,k)=>p.words.length>parts[m].words.length?k:m,0),p=parts[i]
  if(!p||p.words.length<12)break
  const half=Math.ceil(p.words.length/2)
  parts.splice(i,1,{words:p.words.slice(0,half)},{words:p.words.slice(half)})
 }
 const label=(p:Part)=>{const g=[...new Set(p.words.map(w=>w.group))];return g.slice(0,2).join(' • ')+(g.length>2?' …':'')}
 return parts.map((p,i)=>{
  const same=parts.filter(q=>label(q)===label(p))
  return {topic:label(p)+(same.length>1?' '+(same.indexOf(parts[i])+1):''),words:p.words}
 })
}
/** "çocuk" ile "erkek çocuk" aynı soruda seçenek olmasın. */
const covers=(a:BankWord,b:BankWord)=>meanings(a).some(x=>meanings(b).some(y=>x!==y&&(x.endsWith(' '+y)||y.endsWith(' '+x))))
export function wordCard(w:BankWord,pool:BankWord[],topic:string,reverse:boolean,rng:Rng):Card|null{
 // Bütün üniteler seçilince yüzlerce kelime olur; eski tahta için aynı gruptakiler ve rastgele birkaç kelime yeter.
 const near=pool.length>60?[...pool.filter(x=>x.group===w.group),...Array.from({length:30},()=>pool[Math.floor(rng()*pool.length)])]:pool
 const wrong=distractors(w,near.filter(x=>!covers(x,w)),2,rng)
 if(wrong.length<2)return null
 const en=curly(w.en),back=reverse&&[w,...wrong].every(x=>x.en.length<=20)
 const show=(x:BankWord)=>curly(back?x.en:short(x.tr)),answer=show(w),others=wrong.map(show)
 if(new Set([answer,...others]).size<3)return null
 return {topic,kind:'word',q:back?curly(w.tr):en,voice:back?'':en,answer,wrong:others,say:en,choices:mix([answer,...others],rng)}
}

// ---- Cümleler ----
/**
 * Soru ile cevap ancak cevabın türü belliyse eşleştirilir (kim, nerede, kaç, hangi gün...). Yanlış seçenekler başka türden
 * gelir; böylece iki seçenek birden doğru olamaz. Diğer cümlelerde anlam sorulur.
 */
const kinds:[string,RegExp,RegExp][]=[
 ['name',/^what('s| is) your name\b/i,/^(My name is|I'm|I am) \p{Lu}\p{L}+\.?$/u],
 ['fine',/^how are you\b/i,/^i('m| am) (fine|good|great|very well|well|ok)\b/i],
 ['day',/^what day\b/i,/\b(mon|tues|wednes|thurs|fri|satur|sun)day\b/i],
 ['time',/^what time\b/i,/o'clock|\bhalf past\b|\bquarter\b/i],
 ['colour',/^what colou?r\b/i,/\b(red|blue|green|yellow|orange|purple|pink|black|white|brown|gr[ae]y)\b/i],
 ['age',/^how old\b/i,/^(I'm|He's|She's|I am|He is|She is) (\d+|\p{Ll}+(-\p{Ll}+)?)( years old)?\.?$/u],
 ['count',/^how many\b/i,/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\w+teen|\w+ty(-\w+)?|\d+)\b/i],
 ['who',/^who('s| is| are)\b/i,/^(he's|she's|he is|she is|they're|they are) (my|the|our|a|an)\b/i],
 ['where',/^where('s| is| are) (?!.*\bfrom\b)/i,/\b(in|on|at|under|behind|near|next to|in front of) (the|a|my|our|his|her)\b|^over there/i],
]
export function answerKind(s:BankSentence):string{
 if(!s.reply)return ''
 return kinds.find(([,ask,reply])=>ask.test(s.en)&&reply.test(s.reply!))?.[0]??''
}
const brief=(s:BankSentence)=>s.type==='social'||s.en.split(' ').length<=3&&!s.en.includes('?')
const thing=(s:BankSentence)=>/^what('s| is) (it|this|that)\?/i.test(s.en)
/** İki cümle aynı soruda seçenek olabilir mi? Yakın anlamlı kısa sözler (Sorry! / Excuse me!) yan yana gelmez. */
function apart(a:BankSentence,b:BankSentence){
 const [x,y]=[flat(a.tr),flat(b.tr)],[m,n]=[flat(a.en),flat(b.en)]
 return !(brief(a)&&brief(b))&&!(thing(a)&&thing(b))&&!x.includes(y)&&!y.includes(x)&&!m.includes(n)&&!n.includes(m)
}
export function sentenceCard(s:BankSentence,pool:BankSentence[],topic:string,reverse:boolean,rng:Rng):Card|null{
 const make=(q:string,voice:string,answer:string,wrong:string[],say:string,reply=false):Card=>
  ({topic,kind:'sentence',q:curly(q),voice:curly(voice),answer:curly(answer),wrong:wrong.map(curly),say:curly(say),reply,choices:mix([answer,...wrong].map(curly),rng)})
 const mine=answerKind(s)
 if(mine){
  const seen=new Set([mine]),replies:string[]=[]
  for(const x of mix(pool,rng)){const k=answerKind(x);if(k&&!seen.has(k)&&replies.length<2){seen.add(k);replies.push(x.reply!)}}
  if(replies.length===2)return make(s.en,s.en,s.reply!,replies,s.reply!,true)
 }
 const others:BankSentence[]=[]
 // Noktalama ipucu vermesin: sorunun yanına en az bir soru, düz cümlenin yanına düz cümle konur.
 const asks=(x:BankSentence)=>x.en.trim().endsWith('?'),bag=mix(pool,rng),twin=bag.find(x=>x.id!==s.id&&asks(x)===asks(s)&&apart(x,s))
 if(twin)others.push(twin)
 for(const x of bag)if(others.length<2&&x.id!==s.id&&apart(x,s)&&others.every(o=>apart(o,x)))others.push(x)
 if(others.length<2)return null
 return reverse&&[s,...others].every(x=>x.en.length<=26)?make(s.tr,'',s.en,others.map(x=>x.en),s.en):make(s.en,s.en,s.tr,others.map(x=>x.tr),s.en)
}

// ---- Ünite ----
function unique<T extends {en:string;tr:string}>(list:T[]):T[]{
 const seen=new Set<string>()
 return list.filter(x=>{const k=flat(x.en)+'|'+flat(x.tr);return !seen.has(k)&&!!seen.add(k)})
}
export function bankCourse(units:readonly BankUnit[],rng:Rng=Math.random):Course{
 const words=unique(units.flatMap(u=>u.words)),sentences=unique(units.flatMap(u=>u.sentences))
 const week=DAYS.every(d=>words.some(w=>w.en===d))
 const talk='Let’s talk'
 // Üç seçenek çıkmayan kayıt (çok küçük ünite) sorulmaz.
 const parts=chunk(words).map((p,i)=>({slot:i,topic:p.topic,make:p.words.filter(w=>words.length>60||wordCard(w,words,'',false,rng)).map(w=>({id:w.id,card:(back:boolean)=>wordCard(w,words,p.topic,back,rng)}))}))
 parts.push({slot:TALK,topic:talk,make:sentences.filter(s=>sentences.length>60||sentenceCard(s,sentences,'',false,rng)).map(s=>({id:s.id,card:(back:boolean)=>sentenceCard(s,sentences,talk,back,rng)}))})
 const ready=parts.filter(p=>p.make.length>=least),seen=new Set<string>()
 const chapters=ready.map(p=>({...CHAPTERS[p.slot],name:p.slot===2&&!week?'Sky Road':CHAPTERS[p.slot].name,slot:p.slot,topic:p.topic,size:Math.min(ROUND,p.make.length),of:p.make.length}))
 function deal(p:typeof ready[number],most:number){
  // Önce bu oturumda sorulmamış olanlar.
  const list=mix(p.make,rng).sort((a,b)=>Number(seen.has(a.id))-Number(seen.has(b.id))),cards:Card[]=[]
  for(const x of list){
   if(cards.length>=most)break
   seen.add(x.id)
   const c=x.card(cards.length%2===1)??x.card(false)
   if(c)cards.push({...c,theme:CHAPTERS[p.slot].theme})
  }
  if(p.make.every(x=>seen.has(x.id)))p.make.forEach(x=>seen.delete(x.id))
  return cards
 }
 return {
  chapters,week,
  size:route=>route?chapters.find(c=>c.route===route)?.size??0:ready.reduce((n,p)=>n+Math.min(TOUR,p.make.length),0),
  topic:route=>route?chapters.find(c=>c.route===route)?.topic??'':'Full tour',
  cards:(route,most=route?ROUND:TOUR)=>ready.filter(p=>!route||p.slot===route-1).flatMap(p=>deal(p,most)),
 }
}
