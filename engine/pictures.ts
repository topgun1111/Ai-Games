import type {BankWord} from './bank';
import {POOL_PICTURE as POOL} from './world-bank';

/**
 * Shared 3D word pictures (bank/pictures/). Three sources, one interface:
 * index.json: Fluent Emoji (MIT), one sheet per unit, looked up by the word's emoji.
 * words.json: our own Blender renders for words without an emoji, looked up by record id or English spelling.
 * ../world/pictures.json: the word pool of the games for the whole world, looked up by the picture name of the record.
 */
export interface WordPictures {
  /** Draws a picture (see pictureOf) into an element sized by CSS. An emoji without a picture falls back to the device's own. */
  show(el:HTMLElement,picture:string):void;
}
/** The picture key of a word: set by loadPictures; the emoji until then. Undefined when the word has no picture. */
export const pictureOf=(w:BankWord):string|undefined=>w.picture??w.emoji;

interface Index {v:number;size:number;cols:number;units:Record<string,{file:string;rows:number;pictures:string[]}>}
interface Words {v:number;size:number;cols:number;sheets:Record<string,{file:string;rows:number;pictures:string[]}>;en:Record<string,string>;ids:Record<string,string|null>}
interface Place {url:string;x:number;y:number;cols:number;rows:number}
const OWN='w:';
/** Name of our own picture for a word, or undefined. A record id wins, so "square" can be a shape in one unit and a place in another. */
export function ownPicture(w:BankWord,words:Pick<Words,'en'|'ids'>):string|undefined{
  if(Object.hasOwn(words.ids,w.id))return words.ids[w.id]??undefined;
  if(w.emoji||w.type==='number')return undefined;
  const key=w.en.trim().toLowerCase();
  return Object.hasOwn(words.en,key)?words.en[key]:undefined;
}
/** Loads the pictures of the given units and sets `picture` on their words. */
export async function loadPictures(units:readonly {grade:number;unit:number;words?:BankWord[];pack?:string}[],o:{base?:string;fetch?:typeof fetch;image?:(url:string)=>Promise<boolean>}={}):Promise<WordPictures>{
  const base=(o.base??'../../bank/pictures/').replace(/\/?$/,'/'),places=new Map<string,Place>();
  const image=o.image??(url=>new Promise<boolean>(ok=>{const i=new Image();i.onload=()=>ok(true);i.onerror=()=>ok(false);i.src=url;}));
  if(units.length&&units.every(u=>u.pack))return poolPictures(units,base,o.fetch??fetch,image);
  const read=async<T extends {v:number}>(name:string):Promise<T|null>=>{
    try{const r=await (o.fetch??fetch)(base+name,{cache:'no-cache'}),x=await r.json() as T;return x.v===1?x:null;}catch{return null;}
  };
  const sheet=async(s:{file:string;rows:number;pictures:string[]},cols:number,prefix='')=>{
    const url=typeof document==='undefined'?base+s.file:new URL(base+s.file,document.baseURI).href;
    if(await image(url))s.pictures.forEach((p,i)=>places.has(prefix+p)||places.set(prefix+p,{url,x:i%cols,y:Math.floor(i/cols),cols,rows:s.rows}));
  };
  const [index,own]=await Promise.all([read<Index>('index.json'),read<Words>('words.json')]);
  const all=units.flatMap(u=>u.words??[]),names=new Map<BankWord,string>();
  if(own)for(const w of all){const n=ownPicture(w,own);if(n)names.set(w,n);}
  const wanted=new Set(names.values());
  await Promise.all([
    ...index?units.map(({grade,unit})=>index.units[`g${grade}u${unit}`]).filter(u=>!!u).map(u=>sheet(u,index.cols)):[],
    ...own?Object.values(own.sheets).filter(s=>s.pictures.some(p=>wanted.has(p))).map(s=>sheet(s,own.cols,OWN)):[],
  ]);
  for(const w of all){
    const n=names.get(w);
    if(n&&places.has(OWN+n))w.picture=OWN+n;else if(w.emoji)w.picture=w.emoji;else delete w.picture;
  }
  return painter(places);
}
/** Pictures of the world pool: only the sheets that hold a word of these topics. */
async function poolPictures(units:readonly {words?:BankWord[]}[],pictures:string,get:typeof fetch,image:(url:string)=>Promise<boolean>):Promise<WordPictures>{
  const base=pictures.replace(/[^/]+\/$/,'world/'),places=new Map<string,Place>(),all=units.flatMap(u=>u.words??[]),wanted=new Set(all.map(w=>w.picture));
  const list=await get(base+'pictures.json',{cache:'no-cache'}).then(r=>r.json() as Promise<{v:number;cols:number;sheets:Record<string,{file:string;rows:number;pictures:string[]}>}>).catch(()=>null);
  if(list?.v===1)await Promise.all(Object.values(list.sheets).filter(s=>s.pictures.some(p=>wanted.has(POOL+p))).map(async s=>{
    const url=typeof document==='undefined'?base+s.file:new URL(base+s.file,document.baseURI).href;
    if(await image(url))s.pictures.forEach((p,i)=>places.set(POOL+p,{url,x:i%list.cols,y:Math.floor(i/list.cols),cols:list.cols,rows:s.rows}));
  }));
  for(const w of all)if(!w.picture||!places.has(w.picture))delete w.picture;
  return painter(places);
}
function painter(places:Map<string,Place>):WordPictures{
  return {show(el,picture){
    const p=places.get(picture);
    el.textContent=p||picture.startsWith(OWN)||picture.startsWith(POOL)?'':picture;
    el.style.backgroundImage=p?`url("${p.url}")`:'';
    if(p){el.style.backgroundSize=`${p.cols*100}% ${p.rows*100}%`;el.style.backgroundPosition=`${p.x/(p.cols-1)*100}% ${p.rows>1?p.y/(p.rows-1)*100:0}%`;}
  }};
}
