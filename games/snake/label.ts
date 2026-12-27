import {pictureOf,type WordPictures} from '../../engine/pictures';
import {showsPicture,stickerText,type Mode} from './rules';
import type {BankWord} from '../../engine/bank';
import {world} from '../../engine/world';

export const LABEL_W=640,LABEL_H=326,BADGE=512;
const FONT='"Sansita",Andika,sans-serif';

/** Metni en çok iki satıra böler ve sığan en büyük boyu bulur. */
export function fit(g:CanvasRenderingContext2D,text:string,w:number,h:number,max:number){
  const words=text.split(/\s+/);let best={size:0,lines:[text]};
  const options=[[text]];for(let i=1;i<words.length;i++)options.push([words.slice(0,i).join(' '),words.slice(i).join(' ')]);
  for(const lines of options){
    g.font=`800 100px ${FONT}`;
    const wide=Math.max(...lines.map(l=>g.measureText(l).width));
    // Oval etiket: iki satırda satırlar ortadan uzak, genişlik biraz daralır.
    const size=Math.min(max,w*(lines.length>1?.80:1)/wide*100,h/(lines.length*1.06));
    if(size>best.size*(lines.length>1?1.12:1))best={size,lines};
  }
  return best;
}
const sheets=new Map<string,Promise<HTMLImageElement>>();
const image=(url:string)=>{let p=sheets.get(url);if(!p){p=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=e=>{sheets.delete(url);no(e);};i.src=url;});sheets.set(url,p);}return p;};
/** Ortak resim motorunun (engine/pictures.ts) gösterdiği resmi canvas'a çizer. */
export async function drawPicture(g:CanvasRenderingContext2D,pictures:WordPictures,key:string,x:number,y:number,size:number){
  const el=document.createElement('i');pictures.show(el,key);
  const url=/url\("?(.*?)"?\)/.exec(el.style.backgroundImage)?.[1];
  if(!url){g.font=`${size*.8}px sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(el.textContent??'',x+size/2,y+size/2);return;}
  const i=await image(url),[cw,ch]=el.style.backgroundSize.split(' ').map(parseFloat).map(v=>Math.max(1,Math.round(v/100))),[bx,by]=el.style.backgroundPosition.split(' ').map(parseFloat);
  const cell=i.naturalWidth/cw,row=i.naturalHeight/ch,cx=Math.round(bx/100*(cw-1)),cy=Math.round((by||0)/100*(ch-1));
  g.imageSmoothingQuality='high';g.drawImage(i,cx*cell,cy*row,cell,row,x,y,size,size);
}
const oval=(g:CanvasRenderingContext2D,pad:number,W=LABEL_W,H=LABEL_H,n=2.6)=>{
  const a=W/2-pad,b=H/2-pad,e=2/n;g.beginPath();
  for(let i=0;i<=96;i++){const t=i/96*Math.PI*2,c=Math.cos(t),s=Math.sin(t);g.lineTo(W/2+a*Math.sign(c)*Math.abs(c)**e,H/2+b*Math.sign(s)*Math.abs(s)**e);}
  g.closePath();
};
/** Resim inmediğinde yuvarlak etikete konan yedek: emoji, o da yoksa yazı. */
export function drawSpare(g:CanvasRenderingContext2D,w:BankWord){
  const text=w.emoji??stickerText(w,world?'en':'tr'),{size,lines}=fit(g,text,BADGE-130,BADGE-190,260);
  g.fillStyle='#fff6de';g.beginPath();g.arc(BADGE/2,BADGE/2,BADGE/2-46,0,Math.PI*2);g.fill();
  g.font=`800 ${size}px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#2a1406';
  lines.forEach((l,i)=>g.fillText(l,BADGE/2,BADGE/2+(i-(lines.length-1)/2)*size));
}
/** Meyve etiketi: krem kâğıt, meyvenin renginde kenar, koyu yazı. */
export async function drawLabel(g:CanvasRenderingContext2D,w:BankWord,mode:Mode,color:string,pictures:WordPictures|null){
  if(pictures&&showsPicture(w,mode)){
    const o=(p:number)=>oval(g,p,BADGE,BADGE,2.3);
    g.fillStyle='#fffaf0';g.fillRect(0,0,BADGE,BADGE);g.fillStyle=color;o(9);g.fill();g.fillStyle='#fff6de';o(30);g.fill();g.lineWidth=4;g.strokeStyle=color;o(40);g.stroke();
    const s=BADGE-116;await drawPicture(g,pictures,pictureOf(w)!,(BADGE-s)/2,(BADGE-s)/2,s);return;
  }
  g.clearRect(0,0,LABEL_W,LABEL_H);g.fillStyle='#fff';g.fillRect(0,0,LABEL_W,LABEL_H);
  g.fillStyle='#fffaf0';oval(g,0);g.fill();
  g.fillStyle=color;oval(g,9);g.fill();g.fillStyle='#fff6de';oval(g,25);g.fill();
  g.lineWidth=3;g.strokeStyle=color;oval(g,33);g.stroke();
  const text=stickerText(w,mode),{size,lines}=fit(g,text,LABEL_W-146,LABEL_H-92,158);
  g.font=`800 ${size}px ${FONT}`;g.textAlign='center';g.textBaseline='alphabetic';g.fillStyle='#2a1406';g.lineJoin='round';
  lines.forEach((l,i)=>{const y=LABEL_H/2+size*.33+(i-(lines.length-1)/2)*size*1.0;g.fillText(l,LABEL_W/2,y);});
}
