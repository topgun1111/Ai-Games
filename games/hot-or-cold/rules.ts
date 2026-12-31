/* Hot or Cold?: hangi kıyafet hangi havada giyilir, sorular ve seçenekler. Kelimeler 3. sınıf bankasındandır (hava 2. ünite, kıyafet 3. ünite). */
import type {Who} from '../crazy-weather/rules';
export type {Who};
export type Sky='sunny'|'hot'|'warm'|'cold'|'raining'|'snowing'|'windy'|'cloudy'|'foggy'|'stormy';
export interface Weather{en:Sky;tr:string;id:string;/** Birbirine benzeyen havalar aynı soruda yan yana gelmez */kin:'sun'|'ice'|'wet'|'wind'|'cloud'|'fog'}
export const WEATHER:readonly Weather[]=[
  {en:'sunny',tr:'güneşli',id:'g3u2-w50',kin:'sun'},{en:'hot',tr:'sıcak',id:'g3u2-w136',kin:'sun'},{en:'warm',tr:'ılık',id:'g3u2-w53',kin:'sun'},{en:'cold',tr:'soğuk',id:'g3u2-w135',kin:'ice'},{en:'snowing',tr:'karlı, kar yağıyor',id:'g3u2-w52',kin:'ice'},
  {en:'raining',tr:'yağmurlu, yağmur yağıyor',id:'g3u2-w51',kin:'wet'},{en:'stormy',tr:'fırtınalı',id:'g3u2-w134',kin:'wet'},{en:'windy',tr:'rüzgârlı',id:'g3u2-w54',kin:'wind'},{en:'cloudy',tr:'bulutlu',id:'g3u2-w132',kin:'cloud'},{en:'foggy',tr:'sisli',id:'g3u2-w133',kin:'fog'}];
export const skyOf=(s:Sky)=>WEATHER.find(w=>w.en===s)!;
export interface Cloth{en:string;tr:string;id:string;/** Tam bu havanın kıyafeti: hava söylenmeden de bilinir */fit:Sky[];/** Olabilir: yalnız hava söylenince sorulur, ipucu sorusunda seçeneklere girmez */also:Sky[];/** Crazy Weather resimlerindeki katmanın adı (kıyafetin adından farklıysa) */layer?:string;/** Çocuğun zaten üstünde duran parça */base?:boolean;only?:Who}
export const CLOTHES:readonly Cloth[]=[
  {en:'gloves',tr:'eldiven',id:'g3u3-w73',fit:['cold','snowing'],also:[]},{en:'coat',tr:'palto, mont',id:'g3u3-w40',fit:['snowing','cold'],also:['windy']},{en:'scarf',tr:'atkı',id:'g3u3-w71',fit:['cold','snowing'],also:['windy']},
  {en:'hat',tr:'şapka',id:'g3u3-w72',fit:['snowing','cold'],also:['windy']},{en:'jumper',tr:'kazak',id:'g3u3-w35',fit:['cold','snowing'],also:['cloudy','windy']},
  {en:'swimsuit',tr:'mayo',id:'g3u3-w80',fit:['hot','sunny'],also:[]},{en:'shorts',tr:'şort',id:'g3u3-w77',fit:['hot','sunny'],also:['warm']},{en:'sandals',tr:'sandalet',id:'g3u3-w82',fit:['hot','sunny'],also:['warm']},{en:'sunglasses',tr:'güneş gözlüğü',id:'g3u3-w50',fit:['sunny','hot'],also:[]},
  {en:'T-shirt',tr:'tişört',id:'g3u3-w42',fit:[],also:['warm','sunny'],layer:'tee',base:true},{en:'jeans',tr:'kot pantolon',id:'g3u3-w36',fit:[],also:['foggy','cloudy','windy'],base:true},
  {en:'raincoat',tr:'yağmurluk',id:'g3u3-w78',fit:['raining','stormy'],also:[]},{en:'boots',tr:'bot, çizme',id:'g3u3-w45',fit:['raining','snowing'],also:['stormy','cold']},{en:'jacket',tr:'ceket',id:'g3u3-w39',fit:[],also:['windy','cloudy','foggy']},{en:'sweatshirt',tr:'sweatshirt (svetşört)',id:'g3u3-w34',fit:[],also:['cloudy','windy','foggy']},
  {en:'skirt',tr:'etek',id:'g3u3-w37',fit:[],also:['warm','sunny'],only:'elif'},{en:'dress',tr:'elbise',id:'g3u3-w38',fit:[],also:['sunny','warm'],only:'elif'}];
/** Resmi hazır kıyafetler. Crazy Weather'a yeni kıyafet çizildikçe liste kendiliğinden uzar. */
export const ready=(sheets:Record<string,Record<string,unknown>>)=>CLOTHES.filter(c=>{const n=c.layer??c.en;return (['can','elif'] as const).every(w=>c.only&&c.only!==w||n in (sheets[w]??{})||n in (sheets.all??{}));});
export interface Round{who:Who;cloth:Cloth;/** Doğru hava */sky:Sky;/** Hava söylenmez, kıyafetten bulunur */clue:boolean;/** Okunan cümleler */say:[string,string];shown:Sky[]}
export const shuffle=<T>(l:readonly T[],rnd=Math.random)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export const its=(s:Sky)=>`It's ${s}!`;
export const ASK='How is the weather today?';
export const wearing=(c:Cloth,w:Who)=>w==='can'?`He's wearing his ${c.en}.`:`She's wearing her ${c.en}.`;
export const puton=(c:Cloth)=>`Put on your ${c.en}!`;
/** Dört seçenek: doğrusu ve başka türden üç hava. İpucu sorusunda o kıyafete uyabilecek hiçbir hava yanıltıcı olarak çıkmaz. Rüzgâr ile fırtına da birlikte çıkmaz. */
export function shownOf(c:Cloth,sky:Sky,clue:boolean,rnd=Math.random){
  const out=[skyOf(sky)],bad=clue?new Set([...c.fit,...c.also].map(s=>skyOf(s).kin)):new Set<string>();
  // Kıyafete hiç uymayan hava önce gelir: yanlışın komik sonucu olur.
  const far=(w:Weather)=>c.fit.concat(c.also).some(s=>skyOf(s).kin===w.kin)?1:0;
  for(const w of shuffle(WEATHER,rnd).sort((a,b)=>far(a)-far(b))){if(out.length===4)break;if(bad.has(w.kin)||out.some(o=>o.kin===w.kin||o.en==='windy'&&w.en==='stormy'||o.en==='stormy'&&w.en==='windy'))continue;out.push(w);}
  return shuffle(out.map(w=>w.en),rnd);
}
export const MAX=30;
/** Birinci bölüm (Can): her kıyafet, havası söylenerek. İkinci bölüm (Elif): havası söylenmeyen ipuçları, aralarında söylenenler. Arka arkaya aynı tür hava gelmez. */
export function plan(clothes:readonly Cloth[],rnd=Math.random):Round[]{
  for(let n=0;;n++){
    const used=new Map<Sky,number>(),out:Round[]=[],take=(l:readonly Sky[])=>{const s=shuffle(l,rnd).sort((a,b)=>(used.get(a)??0)-(used.get(b)??0))[0];used.set(s,(used.get(s)??0)+1);return s;};
    const add=(who:Who,cloth:Cloth,clue:boolean,i:number)=>{const last=out.at(-1),l=(clue?cloth.fit:[...cloth.fit,...cloth.also]),free=l.filter(s=>!last||skyOf(s).kin!==skyOf(last.sky).kin);if(!free.length)return false;const sky=take(free);out.push({who,cloth,sky,clue,say:[!clue&&i%2===0&&!cloth.base?puton(cloth):wearing(cloth,who),clue?ASK:its(sky)],shown:shownOf(cloth,sky,clue,rnd)});return true;};
    const fill=(who:Who,l:{c:Cloth;clue:boolean}[])=>{const rest=shuffle(l,rnd);let i=0;while(rest.length){const at=rest.findIndex(x=>add(who,x.c,x.clue,i));if(at<0)return false;rest.splice(at,1);i++;}return true;};
    const own=(w:Who)=>clothes.filter(c=>!c.only||c.only===w),half=MAX/2,first=shuffle(own('can'),rnd).slice(0,half),clues=shuffle(own('elif').filter(c=>c.fit.length),rnd).slice(0,half-3),told=shuffle(own('elif').filter(c=>c.also.length),rnd).sort((a,b)=>a.fit.length-b.fit.length).slice(0,Math.max(3,half-clues.length));
    if(fill('can',first.map(c=>({c,clue:false})))&&fill('elif',[...clues.map(c=>({c,clue:true})),...told.map(c=>({c,clue:false}))]))return out;
    if(n>400)throw Error('plan');
  }
}
/** Yanlış havada ne olur */
export type Fate='ice'|'cold'|'sweat'|'wet'|'blow'|'lost'|'shrug';
export function fateOf(c:Cloth,s:Sky):Fate{const k=skyOf(s).kin,light=c.fit.includes('hot')||c.also.includes('warm');return k==='ice'?(light?'ice':'cold'):k==='sun'?'sweat':k==='wet'?'wet':k==='wind'?'blow':k==='fog'?'lost':'shrug';}
/** Sesle okunan her şey (testte kayıtlarla karşılaştırılır) */
export const LINES=[...WEATHER.map(w=>its(w.en)),...CLOTHES.flatMap(c=>[puton(c),...(c.only?[]:[wearing(c,'can')]),wearing(c,'elif')]),ASK,'Oh no!','Try again!','Well done!','You look great!','Choose the weather!'];
