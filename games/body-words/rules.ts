/* Oyunun içeriği: kelimeler, vücuttaki yerleri, bölümler, cümleler. Çizim ve ses yok; tests/body-words.test.ts dener.
   Kelimeler bankadandır (2. ve 3. sınıf, 3. ünite). Node bu dosyayı doğrudan çalıştırır: yalnız silinebilir TypeScript yazılır (enum yok).
   Ölçü birimi çocuğun başının yarıçapıdır; ayak tabanı y=0, yukarısı eksi, x sağa. */
export type Grade=2|3;
export type Who='elif'|'can';
/** Kamera: yüz, ağız, bütün vücut, arkadan */
export type View='face'|'mouth'|'body'|'back';
export type Pt=readonly [x:number,y:number];
/** Bölgeyi gösteren çizgi: ortası, yarı eni, yarı boyu, eğimi (derece) */
export type Ring=readonly [x:number,y:number,rx:number,ry:number,a?:number];
export interface Word{en:string;id:string;tr:string;/** Yerine konunca okunan cümle ve içindeki renkli kelime */say:string;hot:string}
export interface Spot{en:string;side:'L'|'R';/** Çizginin ucu; çoğulda birden çok */to:readonly Pt[];ring?:Ring}
export interface Round{id:string;title:string;view:View;room:string;words:readonly string[]}
export const WHO:Record<Grade,Who>={2:'elif',3:'can'};
const w=(en:string,id:string,tr:string,say:string,hot=en):Word=>({en,id,tr,say,hot});
export const WORDS:Record<Grade,readonly Word[]>={
  2:[w('head','g2u3-w05','baş','This is my head.'),w('face','g2u3-w06','yüz','This is my face.'),w('hair','g2u3-w11','saç',"I've got long hair."),w('eye','g2u3-w08','göz',"I've got two eyes.",'eyes'),w('ear','g2u3-w07','kulak',"I've got two ears.",'ears'),w('nose','g2u3-w09','burun',"I've got a small nose."),w('mouth','g2u3-w10','ağız',"I've got a big mouth."),w('tooth','g2u3-w38','diş','This is my tooth.'),
    w('body','g2u3-w01','vücut','This is my body.'),w('arm','g2u3-w04','kol',"I've got two arms.",'arms'),w('hand','g2u3-w03','el',"I've got two hands.",'hands'),w('finger','g2u3-w39','parmak',"I've got ten fingers.",'fingers'),w('leg','g2u3-w02','bacak',"I've got two legs.",'legs'),w('foot','g2u3-w37','ayak',"I've got two feet.",'feet')],
  3:[w('hair','g3u3-w09','saç',"He's got dark hair."),w('eyebrow','g3u3-w08','kaş',"He's got dark eyebrows.",'eyebrows'),w('eyelash','g3u3-w07','kirpik',"He's got long eyelashes.",'eyelashes'),w('eye','g3u3-w52','göz',"He's got big eyes.",'eyes'),w('ear','g3u3-w53','kulak',"He's got two ears.",'ears'),w('nose','g3u3-w10','burun',"He's got a small nose."),w('chin','g3u3-w06','çene','This is his chin.'),
    w('lips','g3u3-w61','dudaklar','These are his lips.'),w('tooth','g3u3-w04','diş','This is his tooth.'),w('teeth','g3u3-w05','dişler',"He's got white teeth."),w('tongue','g3u3-w62','dil','This is his tongue.'),
    w('shoulder','g3u3-w59','omuz',"He's got two shoulders.",'shoulders'),w('arm','g3u3-w55','kol',"He's got two arms.",'arms'),w('elbow','g3u3-w60','dirsek',"He's got two elbows.",'elbows'),w('hand','g3u3-w54','el',"He's got two hands.",'hands'),w('finger','g3u3-w57','parmak',"He's got ten fingers.",'fingers'),w('leg','g3u3-w56','bacak',"He's got two legs.",'legs'),w('knee','g3u3-w58','diz',"He's got two knees.",'knees'),w('foot','g3u3-w01','ayak','This is his foot.'),w('feet','g3u3-w02','ayaklar',"He's got two feet."),w('back','g3u3-w03','sırt','This is his back.')]
};
export const wordOf=(g:Grade,en:string)=>WORDS[g].find(x=>x.en===en)!;
const s=(en:string,side:'L'|'R',to:Pt|readonly Pt[],ring?:Ring):Spot=>({en,side,to:(typeof to[0]==='number'?[to]:to) as readonly Pt[],ring});
/** Kelimelerin yerleri. Kollar: solda aşağı iner, sağda dirsekten bükülüp el sallar. */
const FACE=[s('hair','L',[-.42,-4.02]),s('eyebrow','R',[.5,-3.62]),s('eyelash','L',[-.6,-3.42]),s('eye','R',[.42,-3.16]),s('ear','L',[-1.08,-3.13]),s('nose','R',[0,-3.0]),s('mouth','R',[.22,-2.6],[0,-2.7,.42,.26]),s('tooth','L',[-.116,-2.8]),s('chin','L',[-.12,-2.33]),s('face','L',[-.66,-2.78],[0,-3.02,.86,.8])];
const MOUTH=[s('nose','R',[0,-3.0]),s('teeth','R',[[.04,-2.8],[.116,-2.8],[.188,-2.81]]),s('tooth','L',[-.116,-2.8]),s('lips','L',[-.236,-2.67]),s('tongue','R',[.05,-2.63]),s('chin','L',[-.12,-2.31])];
const BODY=[s('hair','L',[-.42,-4.02]),s('head','R',[1.05,-3.72],[0,-3.3,1.2,1.12]),s('shoulder','L',[-.62,-2.1]),s('body','R',[.5,-1.4],[0,-1.55,.72,.68]),s('arm','L',[-.86,-1.52]),s('elbow','R',[1.0,-1.6]),s('hand','L',[-1.13,-1.0]),s('finger','R',[1.42,-2.32]),s('leg','L',[-.44,-.6],[-.32,-.62,.27,.52]),s('knee','R',[.36,-.52]),s('foot','R',[.42,-.12])];
const BACK=[s('hair','L',[-.5,-3.75]),s('ear','R',[1.06,-3.13]),s('shoulder','L',[-.62,-2.1]),s('back','R',[.3,-1.6],[0,-1.6,.55,.55]),s('elbow','L',[-.8,-1.65]),s('hand','R',[1.04,-1.08]),s('feet','R',[[-.32,-.12],[.36,-.12]]),s('leg','L',[-.32,-.5])];
export const SPOTS:Record<View,readonly Spot[]>={face:FACE,mouth:MOUTH,body:BODY,back:BACK};
export const spotOf=(v:View,en:string)=>SPOTS[v].find(x=>x.en===en)!;
export const ROUNDS:Record<Grade,readonly Round[]>={
  2:[{id:'face',title:'Face',view:'face',room:'beach',words:['hair','eye','ear','nose','mouth','tooth','face']},{id:'body',title:'Body',view:'body',room:'school',words:['head','body','arm','hand','finger','leg','foot']}],
  3:[{id:'face',title:'Face',view:'face',room:'beach',words:['hair','eyebrow','eyelash','eye','ear','nose','chin']},{id:'mouth',title:'Mouth',view:'mouth',room:'autumn',words:['lips','tooth','teeth','tongue','nose','chin']},{id:'body',title:'Body',view:'body',room:'school',words:['shoulder','arm','elbow','hand','finger','leg','knee','foot']},{id:'back',title:'Back',view:'back',room:'windy',words:['back','hair','ear','shoulder','elbow','hand','feet']}]
};
/** Son bölüm: her soruda bir yer gösterilir, dört kelimeden doğrusu konur */
export const MIX={id:'mix',title:'Mix',room:'party'} as const;
export const MIXED:Record<Grade,number>={2:10,3:14};
/** Yan yana durunca karışacak ikililer: karışık soruda birlikte gelmez */
export const NEAR:readonly (readonly string[])[]=[['head','face'],['head','hair'],['mouth','tooth'],['mouth','lips'],['lips','teeth'],['tooth','teeth'],['foot','feet'],['foot','leg'],['feet','leg'],['hand','finger'],['hand','arm'],['arm','elbow'],['leg','knee'],['eye','eyelash'],['body','back'],['mouth','face'],['nose','face'],['body','shoulder'],['back','shoulder'],['mouth','tongue'],['shoulder','arm']];
export const clash=(a:string,b:string)=>NEAR.some(p=>p.includes(a)&&p.includes(b));
export const shuffle=<T>(l:readonly T[],r:()=>number=Math.random):T[]=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export interface Ask{en:string;view:View;shown:string[]}
/** Karışık sorular: önce yanlış yapılanlar seçilir, sonra ötekiler; arka arkaya aynı görünüm az gelir. */
export function mixOf(g:Grade,missed:readonly string[]=[],n=MIXED[g],r:()=>number=Math.random):Ask[]{
  const all=WORDS[g].map(x=>x.en),first=shuffle([...new Set(missed)].filter(x=>all.includes(x)),r),rest=shuffle(all.filter(x=>!first.includes(x)),r),pick=shuffle([...first,...rest].slice(0,n),r);
  return pick.map(en=>{const views=ROUNDS[g].filter(q=>q.words.includes(en)).map(q=>q.view),view=views[Math.floor(r()*views.length)],wrong:string[]=[];for(const x of shuffle(all.filter(x=>x!==en&&!clash(x,en)),r))if(wrong.length<3)wrong.push(x);return{en,view,shown:shuffle([en,...wrong],r)};});
}
export interface Mark{team:0|1;/** Yanlışsız */gold:boolean}
export const points=(l:readonly Mark[],team:number)=>l.filter(m=>m.team===team).length;
/** Sesle okunan her şey: yalnız bilgi ve tekrar, yönerge yok */
export const LINES:readonly string[]=[...new Set([...WORDS[2],...WORDS[3]].flatMap(x=>[x.en,x.say])),'Well done!','Red team, your turn!','Blue team, your turn!','Red team wins!','Blue team wins!',"It's a draw!"];
