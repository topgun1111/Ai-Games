// Yedek liste: kelime bankası açılmazsa ya da onaylı ünite yoksa oyun bu kelimelerle açılır. Asıl kaynak: course.ts.
// Grade 2, Theme 1. Adapted practice. See SOURCES.md for provenance.
import {CHAPTERS} from './rules'
const people=['headmaster|erkek okul müdürü','pupil|öğrenci','teacher|öğretmen','friend|arkadaş','girl|kız çocuk','boy|erkek çocuk','headmistress|kadın okul müdürü','kid|çocuk']
const places=['classroom|sınıf','canteen|kantin','library|kütüphane','lunch hall|yemekhane','sports hall|spor salonu','garden|bahçe','playground|oyun alanı','teacher’s room|öğretmenler odası']
const days=['Monday|Pazartesi','Tuesday|Salı','Wednesday|Çarşamba','Thursday|Perşembe','Friday|Cuma','Saturday|Cumartesi','Sunday|Pazar']
const events=['Republic Day|Cumhuriyet Bayramı','Victory Day|Zafer Bayramı','Eid al-Fitr|Ramazan Bayramı','Festival of Sacrifice|Kurban Bayramı','National Sovereignty and Children’s Day|Ulusal Egemenlik ve Çocuk Bayramı','Youth and Sports Day|Gençlik ve Spor Bayramı','Democracy and National Unity Day|Demokrasi ve Millî Birlik Günü']
const talk=[
 ['What’s your name?','I’m Efe.','It’s Monday.','Goodbye!'],
 ['How are you?','I’m fine, thanks!','It’s Tuesday.','He’s a teacher.'],
 ['Who is he?','He’s the headmaster.','It’s Friday.','She’s a pupil.'],
 ['Where is she?','She’s in the garden.','She’s a pupil.','He’s a teacher.'],
 ['What day is it today?','It’s Monday.','I’m Efe.','In the library.'],
 ['Nice to meet you!','Nice to meet you, too!','It’s Sunday.','In the canteen.'],
 ['Who is she?','She’s my teacher.','He’s my friend.','It’s Saturday.'],
 ['Where is Mr Bilir?','In the library.','On Monday.','I’m fine.'],
 ['Goodbye, Clara!','See you tomorrow!','I’m a pupil.','It’s Friday.'],
 ['Good morning, kids!','Good morning!','In the garden.','She’s a girl.'],
 ['Can I sit here?','Sure!','It’s Wednesday.','My name is Efe.'],
 ['She is a new pupil.','O yeni bir öğrenci.','O bir öğretmen.','O bahçede.'],
 ['Go to the lunch hall.','Yemekhaneye git.','Kütüphaneye git.','Bahçeye git.'],
 ['This is my friend.','Bu benim arkadaşım.','Bugün cuma.','O bir müdür.'],
 ['He’s my English teacher.','O İngilizce öğretmenim.','O bir öğrenci.','O sınıfta.'],
 ['Welcome back to school!','Okula tekrar hoş geldiniz!','Yarın görüşürüz!','İyi sabahlar!']
]
const routes=['Full tour','People','Places','Days','Celebrations','Let’s talk']
function shuffle(a){
 const b=a.slice()
 for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1)); [b[i],b[j]]=[b[j],b[i]]}
 return b
}
function lesson(route){
 const blocks=[people,places,days,events].map((list,k)=>{
   const pairs=list.map(v=>v.split('|'))
   return shuffle(pairs).map(([en,tr],i)=>{
     const rev=k!==3 && i%2===1
     const other=shuffle(pairs.filter(p=>p[0]!==en)).slice(0,2)
     return {topic:routes[k+1],kind:'word',theme:CHAPTERS[k].theme,q:rev?tr:en,voice:rev?'':en,answer:rev?en:tr,wrong:other.map(p=>p[rev?0:1]),say:en}
   })
 })
 blocks.push(shuffle(talk).map(([q,answer,...wrong])=>{
   const tr=/[çğıöşüİ]|git\.|öğretmen/i.test(answer)
   return {topic:routes[5],kind:'sentence',theme:'forest',reply:!tr,q,voice:q,answer,wrong,say:tr?q:answer}
 }))
 return (route?blocks[route-1]:blocks.flat()).map(o=>({...o,choices:shuffle([o.answer,...o.wrong])}))
}
/** course.ts ile aynı biçim. */
export function starterCourse(){
 const count=r=>lesson(r).length
 return {
  week:true,
  chapters:CHAPTERS.map((c,slot)=>({...c,slot,topic:routes[c.route],size:count(c.route),of:count(c.route)})),
  size:count,topic:r=>routes[r],cards:r=>lesson(r),
 }
}
