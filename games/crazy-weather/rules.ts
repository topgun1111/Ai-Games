/* Crazy Weather, 4. sahne (Karlı tepe): kim neyi ne sırayla giyer. Kelimeler 3. sınıf 3. ünitenindir. */
export type Who='can'|'elif';
export interface Item{en:string;tr:string;id:string;/** Havaya uygun mu */warm:boolean}
export const ITEMS:readonly Item[]=[
  {en:'jumper',tr:'kazak',id:'g3u3-w35',warm:true},{en:'coat',tr:'palto, mont',id:'g3u3-w40',warm:true},{en:'scarf',tr:'atkı',id:'g3u3-w71',warm:true},{en:'hat',tr:'şapka',id:'g3u3-w72',warm:true},{en:'gloves',tr:'eldiven',id:'g3u3-w73',warm:true},
  {en:'swimsuit',tr:'mayo',id:'g3u3-w80',warm:false},{en:'shorts',tr:'şort',id:'g3u3-w77',warm:false},{en:'sandals',tr:'sandalet',id:'g3u3-w82',warm:false},{en:'sunglasses',tr:'güneş gözlüğü',id:'g3u3-w50',warm:false}];
export const WARM=ITEMS.filter(i=>i.warm),SUMMER=ITEMS.filter(i=>!i.warm);
export interface Round{who:Who;item:Item;/** Okunan cümle */say:string;/** İpucu cümlesinde kelimenin adı geçmez */clue:boolean;shown:Item[]}
export const shuffle=<T>(l:readonly T[],rnd=Math.random)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
/** Kazak paltodan önce giyilir, yoksa görünmez. */
export function orderOf(rnd=Math.random){const l=shuffle(WARM,rnd),j=l.findIndex(i=>i.en==='jumper'),c=l.findIndex(i=>i.en==='coat');if(c<j)[l[c],l[j]]=[l[j],l[c]];return l;}
/** Askıdaki dört ürün: doğrusu, en çok iki giyilmemiş kışlık, gerisi yazlık. */
export function shownOf(item:Item,left:readonly Item[],rnd=Math.random){const w=shuffle(left.filter(i=>i!==item),rnd).slice(0,2);return shuffle([item,...w,...shuffle(SUMMER,rnd).slice(0,3-w.length)],rnd);}
export function plan(rnd=Math.random):Round[]{
  return (['can','elif'] as const).flatMap(who=>{const l=orderOf(rnd);return l.map((item,i)=>{const clue=who==='can'&&item.en==='gloves';return{who,item,clue,say:clue?'My hands are cold!':who==='can'||i%2?`Put on your ${item.en}!`:`Don't forget to wear your ${item.en}!`,shown:shownOf(item,l.slice(i),rnd)};});});
}
export const nameOf=(i:Item)=>i.en[0].toUpperCase()+i.en.slice(1)+'.';
export const pronoun=(w:Who)=>w==='can'?'he':'she';
export const wearing=(w:Who)=>`${w==='can'?'He':'She'}'s wearing a jumper, a coat, a scarf, a hat and gloves.`;
/** Sesle okunan her şey (testte kayıtlarla karşılaştırılır) */
export const LINES=[...WARM.flatMap(i=>[`Put on your ${i.en}!`,`Don't forget to wear your ${i.en}!`]),...ITEMS.map(nameOf),'My hands are cold!',"It's windy!","It's snowing! It's cold!",'You look great!','Well done!','Try again!',
  ...(['can','elif'] as const).flatMap(w=>{const p=pronoun(w),P=p[0].toUpperCase()+p.slice(1);return[`Oh no! ${P} is cold!`,`What is ${p} wearing?`,wearing(w),`Is ${p} happy or sad?`,`${P}'s happy.`,`${P}'s sad.`];})];
