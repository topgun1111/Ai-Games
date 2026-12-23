/** Shared 3D word pictures (bank/pictures/, Fluent Emoji, MIT): one file per unit, looked up by the word's emoji. */
export interface WordPictures {
  /** Draws the picture into an element sized by CSS. Falls back to the device's own emoji. */
  show(el:HTMLElement,emoji:string):void;
}
interface Index {v:number;size:number;cols:number;units:Record<string,{file:string;rows:number;pictures:string[]}>}
export async function loadPictures(units:readonly {grade:number;unit:number}[],o:{base?:string;fetch?:typeof fetch}={}):Promise<WordPictures>{
  const base=(o.base??'../../bank/pictures/').replace(/\/?$/,'/'),places=new Map<string,{url:string;x:number;y:number;cols:number;rows:number}>();
  try{
    const r=await (o.fetch??fetch)(base+'index.json',{cache:'no-cache'}),index=await r.json() as Index;
    if(index.v===1)for(const {grade,unit} of units){
      const u=index.units[`g${grade}u${unit}`];if(!u)continue;
      const url=new URL(base+u.file,document.baseURI).href;
      if(!await new Promise<boolean>(ok=>{const i=new Image();i.onload=()=>ok(true);i.onerror=()=>ok(false);i.src=url;}))continue;
      u.pictures.forEach((e,i)=>places.has(e)||places.set(e,{url,x:i%index.cols,y:Math.floor(i/index.cols),cols:index.cols,rows:u.rows}));
    }
  }catch{/* No pictures: emoji text is used. */}
  return {show(el,emoji){
    const p=places.get(emoji);
    el.textContent=p?'':emoji;
    el.style.backgroundImage=p?`url("${p.url}")`:'';
    if(p){el.style.backgroundSize=`${p.cols*100}% ${p.rows*100}%`;el.style.backgroundPosition=`${p.x/(p.cols-1)*100}% ${p.rows>1?p.y/(p.rows-1)*100:0}%`;}
  }};
}
