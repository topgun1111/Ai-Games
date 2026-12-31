/* Crazy Weather, 2. sınıf 3. ünite (Personal Life): 17 kıyafetin hepsi. Cümleler 2. sınıfın kalıplarıdır; "wear" ve "put on" 3. sınıfındır, burada geçmez.
   Ses aracı bu dosyayı doğrudan çalıştırır: rules.ts'ten yalnız tür alınır. */
import type {Ask,Book,Item,Phase,Slot} from './rules';
const I=(en:string,tr:string,n:number,slot:Slot,y=-1.6):Item=>({en,tr,id:`g2u3-w${n}`,slot,y});
const ITEMS:readonly Item[]=[
  I('shirt','gömlek',19,'top'),I('T-shirt','tişört',20,'top'),I('trousers','pantolon',21,'bottom',-.8),I('dress','elbise',22,'top'),I('coat','palto, mont',23,'over'),I('shoes','ayakkabı',24,'feet',-.3),I('hat','şapka',25,'head',-4.1),I('scarf','atkı',26,'scarf',-2.1),I('glasses','gözlük',27,'eyes',-3.2),
  I('gloves','eldiven',28,'hands',-1.1),I('umbrella','şemsiye',29,'hold',-3.4),I('socks','çorap',40,'socks',-.4),I('jacket','ceket',41,'over'),I('jumper','kazak',42,'top'),I('skirt','etek',43,'bottom',-1),I('boots','bot, çizme',44,'feet',-.4),I('cap','kasket, şapka',45,'head',-4)];
const MANY=['trousers','shoes','glasses','gloves','socks','boots'],one=(en:string)=>MANY.includes(en)?en:`${en==='umbrella'?'an':'a'} ${en}`,got=(en:string)=>`I've got ${one(en)}.`;
/** Birbirine benzeyenler aynı askıda durmaz: kasket de şapkadır. */
const TWIN:Record<string,string[]>={hat:['cap'],cap:['hat'],coat:['jacket'],jacket:['coat'],boots:['shoes'],shoes:['boots']};
const p=(en:string):Ask=>({en,say:`Can you pass my ${en}, please?`,not:TWIN[en]}),w=(en:string):Ask=>({en,say:`Where is my ${en}?`,not:TWIN[en]}),c=(en:string,clue:string,not:string[]):Ask=>({en,say:clue,clue,not});
const HANDS=c('gloves','My hands are cold!',[]),FEET=(en:string)=>c(en,'My feet are cold!',['socks','shoes','boots'].filter(e=>e!==en)),DAILY={top:'T-shirt',bottom:'trousers',feet:'shoes'};
const PHASES:readonly Phase[]=[
  {id:'school',scene:0,room:'school',intro:[['Good morning!','']],sky:['sunny','raining'],start:{can:{top:'pyjamas',bottom:'shorts'},elif:{top:'pyjamas',bottom:'shorts'}},first:'can',
    asks:{can:[w('shirt'),p('trousers'),p('shoes'),p('glasses')],elif:[p('T-shirt'),w('skirt'),FEET('socks'),p('shoes')]},before:[['shirt','trousers'],['T-shirt','skirt'],['skirt','socks'],['socks','shoes']],odd:['coat','scarf','gloves','hat','jumper'],slip:'melt',colour:['elif','skirt','pink','green'],
    wears:{can:"I've got a shirt, trousers, shoes and glasses.",elif:"I've got a T-shirt, a skirt, socks and shoes."}},
  {id:'rain',scene:1,room:'rain',intro:[['Look!','']],sky:['raining','snowing'],start:{can:DAILY,elif:DAILY},first:'can',
    asks:{can:[w('jacket'),p('boots'),p('umbrella')],elif:[p('coat'),p('boots'),w('umbrella')]},before:[['jacket','umbrella'],['coat','umbrella'],['boots','umbrella']],odd:['cap','glasses','shirt','skirt','dress'],slip:'wet',colour:['can','umbrella','yellow','blue'],
    wears:{can:"I've got a jacket, boots and an umbrella.",elif:"I've got a coat, boots and an umbrella."}},
  {id:'windy',scene:2,room:'windy',intro:[["It's cloudy today.",'cloudy']],sky:['windy','raining'],start:{can:{top:'T-shirt',bottom:'shorts',feet:'shoes'},elif:{top:'T-shirt',bottom:'shorts',feet:'shoes'}},first:'elif',
    asks:{can:[w('jumper'),p('trousers'),p('jacket')],elif:[p('trousers'),w('jacket'),p('scarf')]},before:[['jumper','jacket']],odd:['cap','umbrella','glasses','skirt','dress'],slip:'blow',colour:['can','jacket','green','red'],
    wears:{can:"I've got a jumper, trousers and a jacket.",elif:"I've got trousers, a jacket and a scarf."}},
  {id:'snow',scene:3,room:'snow',intro:[['Wow!','']],sky:['snowing','sunny'],start:{can:DAILY,elif:DAILY},first:'can',
    asks:{can:[p('jumper'),w('coat'),w('hat'),HANDS,p('boots')],elif:[w('jumper'),p('coat'),w('scarf'),c('hat','My head is cold!',['cap']),p('gloves')]},before:[['jumper','coat']],odd:['cap','glasses','shirt','umbrella','skirt','dress'],slip:'freeze',colour:['can','coat','red','blue'],
    wears:{can:"I've got a jumper, a coat, a hat, gloves and boots.",elif:"I've got a jumper, a coat, a scarf, a hat and gloves."}},
  {id:'beach',scene:4,room:'beach',intro:[["It's sunny today.",'sunny']],sky:['hot','cold'],start:{can:{top:'jumper',bottom:'trousers',feet:'boots'},elif:{top:'jumper',bottom:'trousers',feet:'boots'}},first:'elif',
    asks:{can:[w('T-shirt'),c('cap','My head is hot!',['hat']),p('shoes')],elif:[p('T-shirt'),p('skirt'),w('cap')]},before:[['T-shirt','skirt']],odd:['coat','scarf','gloves','hat','jumper'],slip:'melt',colour:['can','cap','blue','yellow']},
  {id:'twist',scene:4,room:'beach',intro:[['Look!','']],sky:['cold','hot'],first:'can',asks:{can:[p('coat'),HANDS],elif:[w('coat'),p('gloves')]},odd:['shirt','glasses','umbrella','dress','socks'],slip:'freeze',
    wears:{can:"I've got a coat, gloves and a cap.",elif:"I've got a coat, gloves and a cap."}},
  {id:'party',scene:5,room:'party',intro:[['Is it your birthday today?','birthday','can'],['Yes, it is.','','elif'],['How old are you?','','can'],["I'm seven.",'seven','elif'],['Happy birthday!','']],start:{can:{top:'T-shirt',bottom:'shorts',feet:'boots'},elif:{top:'T-shirt',bottom:'trousers',feet:'boots'}},first:'elif',
    asks:{elif:[w('dress'),p('shoes')],can:[p('shirt'),p('trousers'),p('shoes')]},odd:['gloves','scarf','hat','umbrella','coat'],slip:'silly',praise:{elif:'Happy birthday!'},colour:['elif','dress','purple','white'],
    wears:{can:"I've got a shirt, trousers and shoes.",elif:"I've got a dress and shoes."}}];
const SCENES=[['School','Okul'],['Raining','Yağmur yağıyor'],['Windy','Rüzgârlı'],['Snowing','Kar yağıyor'],['Hot','Sıcak'],['Birthday','Doğum günü']] as const;
const SLIP=Object.fromEntries(Object.entries({freeze:"Oh no! It's cold!",melt:"Oh no! It's hot!",wet:"Oh no! It's raining!",blow:"Oh no! It's windy!",silly:'Oh no!'}).map(([k,v])=>[k,()=>v])) as unknown as Book['slip'];
export const WEATHER="How's the weather?",WHAT='What have you got?',its=(s:string)=>`It's ${s}.`,colourLine=(who:'can'|'elif',en:string)=>`What colour is ${who==='can'?'his':'her'} ${en}?`;
export const GRADE2:Book={grade:2,items:ITEMS,phases:PHASES,scenes:SCENES,slip:SLIP,praise:'That looks great!',got};
/** Sesle okunan her şey (scripts/voices/crazy_weather.py bunları kaydeder; test kayıtlarla karşılaştırır) */
export const LINES2=[...new Set([
  ...PHASES.flatMap(q=>[...q.intro.map(i=>i[0]),...[...q.asks.can,...q.asks.elif].map(a=>a.say!),...Object.values(q.wears??{}),...Object.values(q.praise??{}),...q.sky?[its(q.sky[0])]:[],...q.colour?[colourLine(q.colour[0],q.colour[1]),its(q.colour[2])]:[]]),
  ...Object.values(SLIP).map(f=>f('can')),...ITEMS.flatMap(i=>[got(i.en),i.en[0].toUpperCase()+i.en.slice(1)+'.']),WEATHER,WHAT,GRADE2.praise,'Well done!','Try again!','Red team, your turn!','Blue team, your turn!','Red team wins!','Blue team wins!',"It's a draw!",'Are you ready?'])];
