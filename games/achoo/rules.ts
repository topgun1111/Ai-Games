/* Oyunun kuralları: hangi parçalar, yerleri, sıradaki istek, doğru mu, puan. Çizim ve ses yok; tests/achoo.test.ts dener.
   Kelimeler: 2. sınıf 3. ünite (Personal Life), Parts of the body. Kimlikler kelime bankasındakilerdir (bank/seed/grade-2.json). */
export const KINDS=['head','hair','eye','ear','nose','mouth','arm','hand','leg','foot'] as const;
export type Kind=typeof KINDS[number];
export type Word=Kind|'face'|'body'|'finger'|'tooth';
export const BANK:Record<Word,[id:string,tr:string]>={body:['g2u3-w01','vücut'],leg:['g2u3-w02','bacak'],hand:['g2u3-w03','el'],arm:['g2u3-w04','kol'],head:['g2u3-w05','baş'],face:['g2u3-w06','yüz'],ear:['g2u3-w07','kulak'],eye:['g2u3-w08','göz'],nose:['g2u3-w09','burun'],mouth:['g2u3-w10','ağız'],hair:['g2u3-w11','saç'],foot:['g2u3-w37','ayak'],tooth:['g2u3-w38','diş'],finger:['g2u3-w39','parmak']};
export type Figure='face'|'body'|'all';
export type Mode='listen'|'read'|'free';
/** Yanı: -1 ekranda sol, 1 sağ, 0 tek */
export interface Slot{id:string;kind:Kind;side:-1|0|1}
const pair=(kind:Kind):Slot[]=>[{id:kind+'L',kind,side:-1},{id:kind+'R',kind,side:1}],one=(kind:Kind):Slot[]=>[{id:kind,kind,side:0}];
const FACE=[...pair('ear'),...one('hair'),...pair('eye'),...one('nose'),...one('mouth')],LIMBS=[...pair('leg'),...pair('foot'),...pair('arm'),...pair('hand')];
export const SLOTS:Record<Figure,readonly Slot[]>={face:FACE,body:[...one('head'),...LIMBS],all:[...FACE,...LIMBS]};
export const PAIRS:readonly Kind[]=['eye','ear','arm','hand','leg','foot'];
export const kindsOf=(f:Figure):Kind[]=>KINDS.filter(k=>SLOTS[f].some(s=>s.kind===k));
/** Bir turda kaç oyuncak onarılır */
export const toysOf=(f:Figure)=>f==='all'?1:2;
export const totalOf=(f:Figure)=>toysOf(f)*kindsOf(f).length;
/** Oyuncak onarılınca sorulanlar: "Touch my ..." */
export const TOUCH:Record<Figure,readonly Word[]>={face:['face','tooth'],body:['body','finger'],all:['face','finger']};
export const MANY:Partial<Record<Kind,string>>={eye:'eyes',ear:'ears',arm:'arms',hand:'hands',leg:'legs',foot:'feet'};
export const ask=(k:Kind)=>`Where is my ${k}?`;
export const got=(k:Kind)=>MANY[k]?`I've got two ${MANY[k]}!`:k==='hair'?"I've got hair!":`I've got a ${k}!`;
export const oops=(k:Kind)=>`Oops! That's my ${k}!`;
export const touch=(w:Word)=>`Touch my ${w}!`;
export const yes=(w:Word)=>`Yes! That's my ${w}!`;
/** Sesle okunan bütün cümleler (testte kayıtlarla karşılaştırılır) */
export const LINES:readonly string[]=[...Object.keys(BANK),...KINDS.flatMap(k=>[ask(k),got(k),oops(k)]),...(['face','body','finger','tooth'] as const).flatMap(w=>[touch(w),yes(w)]),'Hello!','Oh no! Help me, please!','Thank you very much!','Look at me!','Try again!','Red team, your turn!','Blue team, your turn!','Red team wins!','Blue team wins!',"It's a draw!",'Well done!'];
const mix=<T>(l:readonly T[],r:()=>number)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
/** İsteklerin sırası: karışık, ama el koldan ve ayak bacaktan sonra istenir (boşta el durmasın). */
export function orderOf(f:Figure,random:()=>number=Math.random):Kind[]{
  const l=mix(kindsOf(f),random);
  for(const [a,b] of [['arm','hand'],['leg','foot']] as const){const i=l.indexOf(a),j=l.indexOf(b);if(i>j&&j>=0)[l[i],l[j]]=[l[j],l[i]];}
  return l;
}
/** Minderlerdeki parçalar. Dinleme kipinde üç yanıltıcı da vardır; okuma kipinde yalnız oyuncağın parçaları; serbestte hepsi. */
export function trayOf(f:Figure,mode:Mode,random:()=>number=Math.random):Kind[]{
  if(mode==='free')return [...KINDS];const mine=kindsOf(f),rest=KINDS.filter(k=>!mine.includes(k));
  return mix(mode==='read'?mine:[...mine,...mix(rest,random).slice(0,3)],random);
}
/** Doğru: parça kendi yerinde ve (dinlerken) istenen parça */
export const isRight=(k:Kind,s:Slot,asked?:Kind)=>s.kind===k&&(!asked||asked===k);
export interface Mark{team:0|1;gold:boolean}
export const points=(l:readonly Mark[],team:number)=>l.filter(m=>m.team===team).length;
/* ---- parçanın yanlış yerdeki duruşu ---- */
/** Yerin dışarı baktığı yön, derece: 0 aşağı, 90 yana, 180 yukarı (sol taraf aynalanır) */
export function angleOf(slot:Kind,part:Kind,arm=38):number{
  if(slot==='head'||slot==='hair')return 180;if(slot==='ear')return part==='leg'||part==='arm'?62:90;if(slot==='arm'||slot==='hand')return arm;if(slot==='leg'||slot==='foot')return 0;
  if(part==='ear')return 90;if(part==='hair'||part==='head')return slot==='mouth'&&part==='hair'?0:180;return 0;
}
/** Çizimin kendi yönü; yönü olmayanlar (göz, burun, ağız) dönmez. */
const OWN:Partial<Record<Kind,number>>={arm:0,hand:0,leg:0,foot:0,ear:90,hair:180,head:180};
export const turnOf=(part:Kind,a:number)=>OWN[part]===undefined?0:OWN[part]!-a;
/** Parça yabancı yerde kaç kat büyür: küçük parça büyük yerde kocaman, baş ile saç küçük yerde minik olur. */
export function growOf(slot:Kind,part:Kind):number{
  if(slot===part)return 1;const small=part==='eye'||part==='nose'||part==='mouth'||part==='ear';
  if(slot==='head')return small?2.7:part==='hair'?1.1:part==='hand'||part==='foot'?1.9:1.25;
  if(slot==='hair')return small?1.7:part==='head'?.5:1.1;
  if(slot==='arm'||slot==='hand'||slot==='leg'||slot==='foot')return part==='head'?.42:part==='hair'?.5:small?1.35:1;
  if(part==='head')return slot==='ear'?.42:.3;if(part==='hair')return slot==='mouth'?.74:slot==='ear'?.55:.4;
  return part==='arm'||part==='leg'?.82:part==='hand'||part==='foot'?.9:slot==='mouth'||slot==='ear'?1.15:1;
}
