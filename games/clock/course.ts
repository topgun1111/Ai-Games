/** Kelime bankası bağlantısı: hangi günlük işler oynanır, Türkçesi ne yazar. Test: tests/clock.test.ts */
import {listUnits,loadBank,type BankUnit} from '../../engine/bank';
import {JOBS,type Job,type Level} from './time';
export interface Place{grade:number;unit:number;name:string;level:Level}
/** Oyunun ait olduğu üniteler ve önerilen seviye. Adlar bankadan yenilenir. */
export const PLACES:Place[]=[{grade:3,unit:4,name:'Family Life',level:1},{grade:4,unit:5,name:'My Day',level:2},{grade:5,unit:2,name:'Classroom Life',level:3},{grade:5,unit:4,name:'Family Life',level:5}];
/** İşlerin fiillerinin geçtiği üniteler. */
const SOURCES=[[3,2],[3,4],[4,4],[4,5],[5,2],[5,4]] as const;
/** Bir gün için gereken en az onaylı iş. */
export const ENOUGH=8;
const key=(s:string)=>s.trim().toLocaleLowerCase('en');
export interface Course{jobs:Job[];/** Öğretmenin onayladığı kelimelerden mi, hazır listeden mi */approved:boolean;/** Banka cevap verdi mi (PHP yoksa false) */reached?:boolean}
/** Seçilen sınıfa kadar onaylanmış fiiller işleri belirler; 8 işten azsa hazır listenin tamamı kullanılır. Türkçe karşılık bankadandır. */
export function choose(units:readonly BankUnit[],place:{grade:number}):Course{
  const words=units.filter(u=>u.grade<=place.grade).sort((a,b)=>b.grade-a.grade).flatMap(u=>u.words).filter(w=>w.approved),jobs:Job[]=[];
  for(const j of JOBS){const w=words.find(w=>[w.en,...w.alt??[]].some(n=>key(n)===key(j.verb)));if(w)jobs.push({...j,tr:w.tr.split(',')[0].trim()||j.tr});}
  return jobs.length>=ENOUGH?{jobs,approved:true}:{jobs:JOBS,approved:false};
}
export async function loadCourse(place:Place,o:{base?:string;fetch?:typeof fetch}={}):Promise<Course>{
  const got=await Promise.all(SOURCES.filter(([g])=>g<=place.grade).map(([grade,unit])=>loadBank({grade,unit,...o}).catch(()=>[] as BankUnit[])));return {...choose(got.flat(),place),reached:got.some(u=>u.length>0)};
}
export async function loadNames(o:{base?:string;fetch?:typeof fetch}={}):Promise<Place[]>{
  try{const u=await listUnits(o);return PLACES.map(p=>({...p,name:u.find(x=>x.grade===p.grade&&x.unit===p.unit)?.name||p.name}));}catch{return PLACES;}
}
/** Bağlantıdaki ?grade=4&unit=5; yoksa kayıtlı seçim, o da yoksa ilk ünite. */
export function firstPlace(places:readonly Place[],search:string,saved?:string):{place:Place;linked:boolean}{
  const q=new URLSearchParams(search),g=Number(q.get('grade')),u=Number(q.get('unit')),hit=places.find(p=>p.grade===g&&p.unit===u)??(g?places.find(p=>p.grade===g):undefined);
  return hit?{place:hit,linked:true}:{place:places.find(p=>`${p.grade}-${p.unit}`===saved)??places[0],linked:false};
}
