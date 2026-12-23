// İlerleme yalnız bu cihazda durur: yıldız, ünite ünite madalya, kart, şapka. İsim ya da öğrenci verisi yazılmaz.
import {CHAPTERS,HATS,KARTS} from './rules'
const KEY='schoolyard-express',fresh=()=>({total:0,units:{},unit:'2-1',kart:'red',hat:'none',open:false})
const whole=(v,max)=>Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0
/** Bozuk ya da eski kayıt oyunu durdurmasın. */
function clean(o){
 const s=fresh();if(!o||typeof o!=='object')return s
 s.total=whole(o.total,1e6);
 const five=list=>CHAPTERS.map((_,i)=>whole(list?.[i],3)),name=/^\d{1,2}-(\d{1,2}|all)$/
 // Eski kayıtta tek ünite vardı (2. sınıf 1. ünite).
 const units=o.units&&typeof o.units==='object'?o.units:o.chapters?{'2-1':o.chapters}:{}
 for(const [k,list] of Object.entries(units))if(name.test(k))s.units[k]=five(list)
 if(name.test(o.unit))s.unit=o.unit
 s.open=o.open===true
 const has=(list,id)=>list.some(([k,,need])=>k===id&&need<=s.total)
 if(has(KARTS,o.kart))s.kart=o.kart
 if(has(HATS,o.hat))s.hat=o.hat
 return s
}
let data
try{data=clean(JSON.parse(localStorage.getItem(KEY)))}catch{data=fresh()}
export const saved=()=>data
/** Bir ünitenin bölüm yıldızları (dünya sırasıyla beş sayı). */
export const medals=key=>data.units[key]??CHAPTERS.map(()=>0)
export function save(change){
 data=clean({...data,...change})
 try{localStorage.setItem(KEY,JSON.stringify(data))}catch{/* kayıt kapalıysa oyun yine çalışır */}
}
export function reset(){data=fresh();try{localStorage.removeItem(KEY)}catch{/* yok say */}}
