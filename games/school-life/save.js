// İlerleme yalnız bu cihazda durur: yıldız, madalya, kart, şapka. İsim ya da öğrenci verisi yazılmaz.
import {CHAPTERS,HATS,KARTS} from './rules'
const KEY='schoolyard-express',fresh=()=>({total:0,chapters:CHAPTERS.map(()=>0),kart:'red',hat:'none',open:false})
const whole=(v,max)=>Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0
/** Bozuk ya da eski kayıt oyunu durdurmasın. */
function clean(o){
 const s=fresh();if(!o||typeof o!=='object')return s
 s.total=whole(o.total,1e6);s.chapters=s.chapters.map((_,i)=>whole(o.chapters?.[i],3));s.open=o.open===true
 const has=(list,id)=>list.some(([k,,need])=>k===id&&need<=s.total)
 if(has(KARTS,o.kart))s.kart=o.kart
 if(has(HATS,o.hat))s.hat=o.hat
 return s
}
let data
try{data=clean(JSON.parse(localStorage.getItem(KEY)))}catch{data=fresh()}
export const saved=()=>data
export function save(change){
 data=clean({...data,...change})
 try{localStorage.setItem(KEY,JSON.stringify(data))}catch{/* kayıt kapalıysa oyun yine çalışır */}
}
export function reset(){data=fresh();try{localStorage.removeItem(KEY)}catch{/* yok say */}}
