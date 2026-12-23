// Sorular nereden geliyor: kelime bankasında seçilen ünite, yoksa oyunun kendi yedek listesi (lesson.js).
import {listUnits} from '../../engine/bank'
import {createUnitPicker} from '../../engine/unit-picker'
import {bankCourse} from './course'
import {starterCourse} from './lesson'
import {save,saved} from './save'
const $=id=>document.getElementById(id)
const empty={chapters:[],week:false,size:()=>0,topic:()=>'',cards:()=>[]}
const query=new URLSearchParams(location.search)
/** Yanıt vermeyen sunucuda oyun beklemede kalmasın. */
const get=(url,o)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);return fetch(url,{...o,signal:c.signal}).finally(()=>clearTimeout(t))}

export function createSource(onchange){
 let picker,turn=0,drafts=query.get('drafts')==='1'
 const now={course:empty,key:'2-1',grade:2,unit:1,name:'School Life',units:[],loading:true}
 function note(text,button='',act){
  $('note').hidden=!text;$('note-text').textContent=text
  $('note-act').hidden=!button;$('note-act').textContent=button;$('note-act').onclick=act
  $('note-bank').hidden=!text
 }
 const tryDrafts=()=>{drafts=true;void open()}
 function starter(reached){
  Object.assign(now,{course:starterCourse(),key:'2-1',grade:2,unit:1,name:'School Life',units:['g2u1','school-life'],loading:false})
  note(reached?'Kelime bankasında onaylı ünite yok. Oyun şimdilik kendi 2. sınıf 1. ünite kelimeleriyle açıldı.':'Kelime bankasına ulaşılamadı. Oyun kendi 2. sınıf 1. ünite kelimeleriyle açıldı.','Onaysız kelimelerle dene',tryDrafts)
  onchange()
 }
 async function load(){
  const me=++turn,c=picker.choice
  Object.assign(now,{course:empty,loading:true,key:c.grade+'-'+(c.unit??'all'),grade:c.grade,unit:c.unit,name:picker.title.replace(/^.*? · /,'')})
  onchange()
  try{
   const units=await picker.load()
   if(me!==turn)return
   Object.assign(now,{course:bankCourse(units),units,loading:false})
   save({unit:now.key})
   if(!now.course.chapters.length)note('Bu ünitede oyun için yeterli onaylı kelime yok. Başka ünite seçin.')
  }catch{
   if(me!==turn)return
   now.loading=false;note('Kelimeler alınamadı. Bağlantıyı denetleyin.','Tekrar dene',()=>{note('');void load()})
  }
  onchange()
 }
 async function open(){
  const me=++turn
  now.loading=true;now.course=empty;note('');onchange()
  // Bağlantıdaki ünite önce gelir, sonra bu cihazda en son oynanan.
  const [g,u]=saved().unit.split('-'),asked=query.get('grade')
  const next=await createUnitPicker($('units'),{need:{words:4},drafts,fetch:get,search:asked?location.search:'?grade='+g+'&unit='+u,onchange:()=>{note(drafts?preview:'');void load()}})
  if(me!==turn)return
  picker=next
  if(!picker.ready){
   let reached=true;try{await listUnits({fetch:get})}catch{reached=false}
   if(me===turn)starter(reached)
   return
  }
  const c=picker.choice
  if(drafts)note(preview)
  else if(asked&&(c.grade!==+asked||query.get('unit')&&c.unit!==+query.get('unit')))note(asked.replace(/\D/g,'')+'. sınıf'+(query.get('unit')?' '+query.get('unit').replace(/\D/g,'')+'. ünitede':'ta')+' onaylı kelime yok. Başka ünite seçin.')
  await load()
 }
 const preview='Önizleme: bu kelimelerin hepsi henüz onaylanmadı.'
 void open()
 return now
}
