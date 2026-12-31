/* Crazy Weather: altı yer, sekiz hava. Kim neyle başlar, ne ister, ne sırayla giyer. Buradaki kelimeler 3. sınıf bankasındadır (3. ünite; hava ve mevsimler 2. ünite); 2. sınıfınki grade2.ts içindedir. */
export type Who='can'|'elif';
export type Slot='top'|'over'|'bottom'|'feet'|'socks'|'tie'|'scarf'|'beads'|'ears'|'eyes'|'head'|'hands'|'bag'|'belt'|'button'|'hold';
export type Outfit=Partial<Record<Slot,string>>;
export interface Item{en:string;tr:string;id:string;slot:Slot;/** Dokunma ve uçma yüksekliği (başın yarıçapı, ayaktan yukarı eksi) */y:number;/** Resimde duyulan biçim */say?:string}
const I=(en:string,tr:string,n:number,slot:Slot,y=-1.6,say?:string):Item=>({en,tr,id:`g3u3-w${n}`,slot,y,...say?{say}:{}});
export const ITEMS:readonly Item[]=[
  I('T-shirt','tişört',42,'top'),I('shirt','gömlek',43,'top'),I('sweatshirt','sweatshirt (svetşört)',34,'top'),I('jumper','kazak',35,'top'),I('uniform','üniforma, okul forması',41,'top'),I('dress','elbise',38,'top'),I('pyjamas','pijama',79,'top'),I('swimsuit','mayo',80,'top'),
  I('jacket','ceket',39,'over'),I('coat','palto, mont',40,'over'),I('raincoat','yağmurluk',78,'over'),I('jeans','kot pantolon',36,'bottom',-.8),I('skirt','etek',37,'bottom',-1),I('shorts','şort',77,'bottom',-1),
  I('shoes','ayakkabı',46,'feet',-.3),I('boots','bot, çizme',45,'feet',-.4),I('sandals','sandalet',82,'feet',-.3),I('slippers','terlik',81,'feet',-.3),I('socks','çorap',51,'socks',-.4),
  I('tie','kravat',75,'tie'),I('scarf','atkı',71,'scarf',-2.1),I('necklace','kolye',47,'beads',-1.8),I('earring','küpe',48,'ears',-2.9,'earrings'),I('sunglasses','güneş gözlüğü',50,'eyes',-3.2),I('hat','şapka',72,'head',-4.1),I('gloves','eldiven',73,'hands',-1.1),I('bag','çanta',49,'bag',-1.8),I('belt','kemer',74,'belt',-1.3),I('button','düğme',76,'button',-1.45)];
export const item=(en:string)=>ITEMS.find(i=>i.en===en)!;
/** Yalnız 2. sınıfta olan parçalar */
const MORE:Record<string,Slot>={trousers:'bottom',glasses:'eyes',umbrella:'hold',cap:'head'},slotOf=(en:string):Slot=>MORE[en]??item(en).slot;
const FULL=['uniform','dress','pyjamas','swimsuit'];
/** Bir parçayı giymek ötekileri değiştirir: elbise pantolonu, mayo paltoyu çıkarır. */
export function wear(o:Outfit,en:string):Outfit{
  const i={slot:slotOf(en)},n:Outfit={...o,[i.slot]:en};
  if(i.slot==='top'){delete n.over;if(FULL.includes(en)){delete n.bottom;delete n.belt;delete n.tie;}else if(!n.bottom)n.bottom='jeans';if(en==='pyjamas'||en==='swimsuit'){for(const s of ['scarf','beads','ears','bag','socks'] as const)delete n[s];if(en==='swimsuit'&&n.feet!=='sandals')delete n.feet;}if(en!=='shirt')delete n.tie;}
  if(i.slot==='bottom'){if(FULL.includes(n.top??''))n.top='T-shirt';delete n.belt;}
  if(i.slot==='feet'&&en!=='shoes')delete n.socks;if(i.slot==='socks')delete n.feet;return n;
}
/** Yanlış havada giyilen şey: buz, ter, ıslanma, uçma ya da kahkaha */
export type Slip='freeze'|'melt'|'wet'|'blow'|'silly';
export type Mood='happy'|'sad'|'tired'|'angry'|'excited'|'hot'|'cold';
export type Room='autumn'|'school'|'rain'|'windy'|'snow'|'beach'|'party'|'night';
export interface Ask{en:string;/** Sorulan cümle; yoksa "Put on your ...!" */say?:string;/** Kelimenin adı geçmez */clue?:string;/** Bu soruda askıda durmayacaklar */not?:string[]}
export interface Phase{
  id:string;scene:number;room:Room;/** Açılışta sırayla okunan cümleler ve renkli kelimeleri */intro:[string,string,Who?][];start?:Record<Who,Outfit>;asks:Record<Who,Ask[]>;/** Önce gelen, sonra gelen */before?:[string,string][];first:Who;
  /** Bu havada komik kaçan şeyler */odd:string[];slip:Slip;/** Baştaki soru */feel?:[Who,Mood,Mood];/** Giyinen çocuğa söylenen */praise?:Partial<Record<Who,string>>;/** "Whose jacket is this?" */whose?:string;/** Fotoğraf altı */wears?:Record<Who,string>;
  /** 2. sınıf: "How's the weather?" doğrusu ve yanlışı */sky?:[string,string];/** "What colour is his coat?" kimin, neyi, doğrusu ve yanlışı */colour?:[Who,string,string,string];
}
const p=(en:string):Ask=>({en}),f=(en:string):Ask=>({en,say:`Don't forget to wear your ${en}!`}),c=(en:string,clue:string):Ask=>({en,say:clue,clue}),HANDS='My hands are cold!',FEET='My feet are cold!';
export const PHASES:readonly Phase[]=[
  {id:'school',scene:0,room:'school',intro:[['Good morning!',''],["It's spring! It's sunny and warm!",'warm']],start:{can:{top:'vest',bottom:'trousers'},elif:{top:'pyjamas'}},first:'can',feel:['can','tired','happy'],
    asks:{can:[p('shirt'),p('tie'),p('belt'),p('shoes'),{en:'bag',say:'Have you got your bag?'}],elif:[p('uniform'),c('socks',FEET),f('shoes'),{en:'bag',say:'Have you got your bag?'}]},before:[['shirt','tie'],['shirt','belt'],['shirt','bag'],['uniform','socks'],['uniform','bag'],['uniform','shoes'],['socks','shoes']],odd:['swimsuit','sunglasses','scarf','gloves','hat','sandals'],slip:'silly',wears:{can:'He\'s wearing a shirt, a tie, a belt and shoes.',elif:"She's wearing a uniform, socks and shoes."}},
  {id:'rain',scene:1,room:'rain',intro:[["It's autumn! It's raining!",'raining'],["It's stormy!",'stormy']],start:{can:{top:'T-shirt',bottom:'jeans',feet:'shoes'},elif:{top:'T-shirt',bottom:'jeans',feet:'shoes'}},first:'can',feel:['elif','angry','excited'],
    asks:{can:[p('raincoat'),{en:'button',say:"I haven't got a button!"},f('boots')],elif:[f('raincoat'),p('boots')]},before:[['raincoat','button']],odd:['sunglasses','sandals','swimsuit','shorts','slippers'],slip:'wet',wears:{can:"He's wearing a raincoat and boots.",elif:"She's wearing a raincoat and boots."}},
  {id:'windy',scene:2,room:'windy',intro:[["It's cloudy! It's foggy!",'foggy'],["It's windy!",'windy']],start:{can:{top:'T-shirt',bottom:'shorts',feet:'shoes'},elif:{top:'T-shirt',bottom:'shorts',feet:'shoes'}},first:'elif',feel:['can','cold','hot'],
    asks:{can:[p('sweatshirt'),f('jacket'),p('jeans')],elif:[f('sweatshirt'),p('jacket'),p('jeans')]},before:[['sweatshirt','jacket']],odd:['sunglasses','swimsuit','sandals','slippers','skirt'],slip:'blow',whose:'jacket',wears:{can:"He's wearing a sweatshirt, a jacket and jeans.",elif:"She's wearing a sweatshirt, a jacket and jeans."}},
  {id:'snow',scene:3,room:'snow',intro:[["It's winter! It's snowing! It's cold!",'snowing']],start:{can:{top:'T-shirt',bottom:'jeans',feet:'shoes'},elif:{top:'T-shirt',bottom:'jeans',feet:'shoes'}},first:'can',feel:['can','sad','happy'],
    asks:{can:[p('jumper'),p('coat'),p('scarf'),p('hat'),c('gloves',HANDS)],elif:[f('jumper'),p('coat'),f('scarf'),p('hat'),f('gloves')]},before:[['jumper','coat']],odd:['swimsuit','shorts','sandals','sunglasses'],slip:'freeze',wears:{can:"He's wearing a jumper, a coat, a scarf, a hat and gloves.",elif:"She's wearing a jumper, a coat, a scarf, a hat and gloves."}},
  {id:'beach',scene:4,room:'beach',intro:[["It's summer! It's sunny and hot!",'hot']],start:{can:{top:'sweatshirt',bottom:'jeans',feet:'boots'},elif:{top:'sweatshirt',bottom:'jeans',feet:'boots'}},first:'elif',feel:['can','hot','cold'],
    asks:{can:[p('T-shirt'),p('shorts'),p('sandals'),f('sunglasses')],elif:[p('swimsuit'),f('sandals'),p('sunglasses')]},before:[['swimsuit','sandals'],['swimsuit','sunglasses']],odd:['coat','scarf','gloves','jumper','hat'],slip:'melt'},
  {id:'twist',scene:4,room:'beach',intro:[["It's snowing in summer!",'snowing']],asks:{can:[p('coat')],elif:[f('coat')]},first:'can',odd:['shorts','swimsuit','slippers','tie','skirt','necklace'],slip:'freeze',wears:{can:"He's wearing a coat, shorts and sandals!",elif:"She's wearing a coat, a swimsuit and sandals!"}},
  {id:'party',scene:5,room:'party',intro:[['Look! A rainbow!','rainbow']],start:{can:{top:'T-shirt',bottom:'trousers',feet:'shoes'},elif:{top:'T-shirt',bottom:'jeans',feet:'shoes'}},first:'elif',feel:['elif','excited','sad'],
    asks:{elif:[p('skirt'),{en:'earring',say:'Put on your earrings!'},p('dress'),{en:'necklace',say:"Don't forget to wear your necklace!"}],can:[p('shirt'),p('tie')]},before:[['skirt','dress'],['skirt','earring'],['dress','necklace'],['shirt','tie']],odd:['swimsuit','gloves','boots','raincoat','slippers'],slip:'silly',praise:{elif:"She's beautiful!",can:"He's handsome!"},wears:{can:"He's wearing a shirt and a tie.",elif:"She's wearing a dress, a necklace and earrings."}},
  {id:'night',scene:5,room:'night',intro:[['Good night!','']],asks:{can:[p('pyjamas'),c('slippers',FEET)],elif:[p('pyjamas'),p('slippers')]},first:'can',feel:['elif','tired','angry'],before:[['pyjamas','slippers']],odd:['uniform','raincoat','hat','sunglasses','swimsuit','jacket'],slip:'silly',wears:{can:"He's wearing pyjamas and slippers.",elif:"She's wearing pyjamas and slippers."}}];
export const SCENES=[['School morning','Okul sabahı'],['Rainy road','Yağmurlu yol'],['Windy playground','Rüzgârlı bahçe'],['Snowy hill','Karlı tepe'],['Beach','Deniz kıyısı'],['Rainbow party','Gökkuşağı şenliği']] as const;
/** Bir sınıfın içeriği. got: giyince söylenen cümle; varsa çocuklar kendileri konuşur. */
export interface Book{grade:2|3;items:readonly Item[];phases:readonly Phase[];scenes:readonly (readonly [string,string])[];slip:Record<Slip,(w:Who)=>string>;praise:string;got?:(en:string)=>string}
/** Yalnız birinin giydiği şeyler: ötekinin askısında durmaz */
export const ONLY:Record<string,Who>={shirt:'can',tie:'can',belt:'can',uniform:'elif',socks:'elif',skirt:'elif',dress:'elif',necklace:'elif',earring:'elif'};
export const fits=(en:string,w:Who)=>!ONLY[en]||ONLY[en]===w;
export interface Round{phase:Phase;who:Who;item:Item;say:string;hot:string;clue:boolean;shown:Item[];/** O anda üstünde olan */on:Outfit}
export const shuffle=<T>(l:readonly T[],rnd=Math.random)=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export function orderOf(l:readonly Ask[],before:readonly [string,string][]=[],rnd=Math.random):Ask[]{
  const left=shuffle(l,rnd),out:Ask[]=[];while(left.length){const i=left.findIndex(a=>!before.some(([x,y])=>y===a.en&&left.some(b=>b.en===x)));out.push(...left.splice(Math.max(0,i),1));}return out;
}
/** İpucuna başka neler de uyar: onlar o soruda askıda durmaz */
const ALSO:Record<string,string[]>={[FEET]:['socks','shoes','boots','slippers','sandals'],[HANDS]:['gloves']};
export function shownOf(a:Ask,left:readonly string[],ph:Phase,w:Who,on:Outfit,rnd=Math.random,items=ITEMS):Item[]{
  const bad=a.not??(a.clue?ALSO[a.clue]:[]),ok=(en:string)=>en!==a.en&&fits(en,w)&&!bad.includes(en)&&!Object.values(on).includes(en),near=shuffle(left.filter(ok),rnd).slice(0,2),odd=shuffle(ph.odd.filter(e=>ok(e)&&!near.includes(e)),rnd).slice(0,3-near.length);
  return shuffle([a.en,...near,...odd],rnd).map(en=>items.find(i=>i.en===en)!);
}
/** Bir yerin soruları; on: önceki bölümden kalan kıyafet */
export function plan(ph:Phase,on:Record<Who,Outfit>,rnd=Math.random,items=ITEMS):Round[]{
  const order:Who[]=ph.first==='can'?['can','elif']:['elif','can'],out:Round[]=[];
  for(const who of order){let o:Outfit={...(ph.start?.[who]??on[who])};const l=orderOf(ph.asks[who],ph.before,rnd);l.forEach((a,i)=>{const it=items.find(i=>i.en===a.en)!;out.push({phase:ph,who,item:it,say:a.say??`Put on your ${a.en}!`,hot:a.clue?/feet|hands|head/.exec(a.clue)![0]:it.say??a.en,clue:!!a.clue,shown:shownOf(a,l.slice(i+1).map(b=>b.en),ph,who,o,rnd,items),on:o});o=wear(o,a.en);});}
  return out;
}
/** Fırtına yarışı: her soruda başka hava. Giyilmesi gerekenler önceden giyilmiştir. */
export function race(n=14,rnd=Math.random,book:Pick<Book,'phases'|'items'>={phases:PHASES,items:ITEMS}):Round[]{
  const out:Round[]=[],used=new Set<string>();let last='',on:Record<Who,Outfit>={can:{},elif:{}};const all:Round[]=[];for(let k=0;k<4;k++)for(const ph of book.phases){if(ph.start)on={can:ph.start.can,elif:ph.start.elif};const l=plan(ph,on,rnd,book.items);all.push(...l);for(const w of ['can','elif'] as const)on[w]=l.filter(r=>r.who===w).reduce((o,r)=>wear(o,r.item.en),ph.start?.[w]??on[w]);}
  const pool=shuffle(all.filter(r=>!r.clue&&r.phase.id!=='twist'),rnd);
  for(let turn=0;out.length<n&&turn<9;turn++)for(const r of pool){if(out.length>=n)break;if(out.includes(r)||r.phase.room===last||(turn<6&&used.has(r.item.en)))continue;out.push(r);used.add(r.item.en);last=r.phase.room;}
  return out;
}
export const nameOf=(i:Item)=>i.en[0].toUpperCase()+i.en.slice(1)+'.';
export const pronoun=(w:Who)=>w==='can'?'he':'she';
const Cap=(w:Who)=>w==='can'?'He':'She';
export const feelLine=(w:Who,a:Mood,b:Mood)=>`Is ${pronoun(w)} ${[a,b].sort().join(' or ')}?`;
export const isLine=(w:Who,m:Mood)=>`${Cap(w)}'s ${m}.`;
export const SLIP:Record<Slip,(w:Who)=>string>={freeze:w=>`Oh no! ${Cap(w)} is cold!`,melt:w=>`Oh no! ${Cap(w)} is hot!`,wet:()=>"Oh no! It's raining!",blow:()=>"Oh no! It's windy!",silly:()=>'You look funny!'};
export const GRADE3:Book={grade:3,items:ITEMS,phases:PHASES,scenes:SCENES,slip:SLIP,praise:'You look great!'};
export const whoseLine=(en:string)=>`Whose ${en} is this?`,ownLine=(w:Who,en:string)=>`This is ${w==='can'?'Can':'Elif'}'s ${en}.`;
export const BOTH=['can','elif'] as const;
/** Sesle okunan her şey (scripts/voices/crazy_weather.py bunları kaydeder; test kayıtlarla karşılaştırır) */
export const LINES=[...new Set([
  ...PHASES.flatMap(ph=>[...ph.intro.map(i=>i[0]),...BOTH.flatMap(w=>ph.asks[w].map(a=>a.say??`Put on your ${a.en}!`)),...Object.values(ph.wears??{}),...Object.values(ph.praise??{}),...ph.feel?[feelLine(...ph.feel),isLine(ph.feel[0],ph.feel[1])]:[],...ph.whose?[whoseLine(ph.whose),...BOTH.map(w=>ownLine(w,ph.whose!))]:[],...BOTH.map(SLIP[ph.slip])]),
  ...ITEMS.map(nameOf),'You look great!','Well done!','Try again!','Red team, your turn!','Blue team, your turn!','Red team wins!','Blue team wins!',"It's a draw!",'Are you ready?','Come on!','What is he wearing?','What is she wearing?'])];
/* ---- puan ---- */
export interface Mark{team:0|1;gold:boolean}
export const points=(l:readonly Mark[],team:number)=>l.filter(m=>m.team===team).length;
