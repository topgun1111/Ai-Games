import {SPRITE,arrange,shortTr,type Card,type Spot} from './rules';
import {pictureOf,type WordPictures} from '../../engine/pictures';
import coral from './img/clam-coral.webp';import aqua from './img/clam-aqua.webp';import violet from './img/clam-violet.webp';
import coralS from './img/clam-coral-s.webp';import aquaS from './img/clam-aqua-s.webp';import violetS from './img/clam-violet-s.webp';

import conch from './img/conch.webp';import sonar from './img/sonar.webp';import chest from './img/chest.webp';import pearl from './img/pearl.webp';import gold from './img/pearl-gold.webp';
import octo from './img/octo.webp';import happy from './img/octo-happy.webp';import star from './img/star.webp';import starOff from './img/star-off.webp';

const kept=new Map<string,HTMLImageElement>();
/** Turdan önce resimleri indirir ve bellekte tutar; yoksa stil dosyasındaki resim ilk gösterildiğinde (ya da her gizlenip açılışında) boş kalabiliyor. */
export async function preload(low:boolean){
  const urls=[conch,sonar,pearl,gold,octo,happy,star,starOff,chest,...SKINS.map(s=>s[low?1:0])];
  const load=(url:string)=>{let i=kept.get(url);if(!i){i=new Image();i.src=url;kept.set(url,i);}return i.decode().catch(()=>{kept.delete(url);});};
  const font=document.fonts.load('700 20px Andika','abcçğıöşü').catch(()=>{}); // çizilen yazı, yazı tipi inmeden çizilmesin
  await Promise.race([Promise.all([font,...urls.map(load)]),wait(8000)]); // bir dosya gelmezse oyun takılmasın
}

export const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
export const wait=(ms:number)=>new Promise<void>(r=>setTimeout(r,ms));
export const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
export function make<K extends keyof HTMLElementTagNameMap>(tag:K,cls='',text=''):HTMLElementTagNameMap[K]{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
/** Süre boyunca 0..1 arası ilerler. Sekme gizlenirse de biter. */
export function tween(ms:number,step:(t:number)=>void):Promise<void>{
  return new Promise(done=>{
    const start=performance.now();let over=false;
    const end=()=>{if(!over){over=true;step(1);done();}};
    const tick=(now:number)=>{if(over)return;const t=Math.min(1,Math.max(0,(now-start)/ms));if(t>=1)end();else{step(t);requestAnimationFrame(tick);}};
    requestAnimationFrame(tick);setTimeout(end,ms+400);
  });
}
export const smooth=(t:number)=>t*t*(3-2*t);

const FRAMES=12,COLS=4,ROWS=3;
export function frame(node:HTMLElement,i:number,cols=COLS,rows=ROWS){node.style.backgroundPosition=`${i%cols/(cols-1)*100}% ${rows>1?Math.floor(i/cols)/(rows-1)*100:0}%`;}

const ruler=document.createElement('canvas').getContext('2d')!;
/** Metni kutuya en büyük puntoyla sığdırır. Kelime ortasından bölmez. */
export function fitText(text:string,w:number,h:number,max=64){
  const words=text.split(' ');let size=max,lines:string[]=[text];
  for(;size>8;size-=size>24?2:1){
    ruler.font=`700 ${size}px Andika, sans-serif`;lines=[];
    let ok=true;
    for(const word of words){
      const last=lines.length-1,joined=last<0?word:lines[last]+' '+word;
      if(ruler.measureText(word).width>w){ok=false;break;}
      if(last>=0&&ruler.measureText(joined).width<=w)lines[last]=joined;else lines.push(word);
    }
    if(ok&&lines.length*size*1.14<=h)return {size,lines};
  }
  return {size,lines:lines.length?lines:[text]};
}
/**
 * Kelimeyi resim olarak çizer. Bazı tarayıcıların zorunlu koyu modu (ör. Vivaldi) yazı rengini beyaza çeviriyor ve
 * sayfanın "only light" isteğini dinlemiyor; çizilen piksellere dokunmuyor. Ekran okuyucu düğmenin aria-label'ını okur.
 */
function drawWord(canvas:HTMLCanvasElement,text:string,w:number,h:number,max:number,color:string){
  const sharp=Math.min(4,(devicePixelRatio||1)*1.6),g=canvas.getContext('2d')!,{size,lines}=fitText(text,w,h,max); // 1.6: öne gelince büyür
  canvas.width=Math.ceil(w*sharp);canvas.height=Math.ceil(h*sharp);
  g.scale(sharp,sharp);g.font=`700 ${size}px Andika, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;
  lines.forEach((line,i)=>g.fillText(line,w/2,h/2+(i-(lines.length-1)/2)*size*1.14));
}

const SKINS=[[coral,coralS],[aqua,aquaS],[violet,violetS]];
/** Bir istiridyenin ekrandaki hâli. */
export class Clam{
  readonly node=make('button','clam');
  private shell=make('span','shell');private face=make('span','face');private pearl=make('span','pearl');private mark=make('span','mark');
  private at=0;spot:Spot={x:0,y:0,w:0,h:0};
  constructor(readonly card:Card,private skin:number,private pictures:WordPictures){
    this.node.type='button';this.node.dataset.id=String(card.id);
    this.pearl.classList.toggle('gold',card.gold);
    this.node.append(this.shell,this.pearl,this.face,this.mark);
    this.label();
  }
  /** Ekran okuyucu ve klavye için ad; kapalıyken içindekini söylemez. */
  label(peek=false){
    const c=this.card,where=`Clam ${c.slot+1}`;
    this.node.setAttribute('aria-label',c.open||peek?`${where}: ${c.face==='tr'?c.word.tr:c.face==='sound'?'listen':c.face==='pic'?'picture':c.word.en}`:where+', closed');
  }
  place(s:Spot,row=Math.round(s.y)){
    this.spot=s;const n=this.node.style;n.width=s.w+'px';n.height=s.h+'px';n.zIndex=String(10+row);
    this.move(s.x,s.y);
    const big=document.documentElement.dataset.quality!=='low';
    this.shell.style.backgroundImage=`url("${SKINS[this.skin][big?0:1]}")`;
    this.write();
  }
  move(x:number,y:number,k=1){this.node.style.transform=`translate(${x}px,${y}px) scale(${k})`;}
  write(){
    const c=this.card,{w,h}=this.spot;this.face.className='face '+c.face;
    if(c.face==='pic')this.pictures.show(this.face,pictureOf(c.word)!);
    else if(c.face==='en'||c.face==='tr'){
      const canvas=this.face.querySelector('canvas')??this.face.appendChild(document.createElement('canvas'));
      drawWord(canvas,c.face==='en'?c.word.en:shortTr(c.word.tr),w*.62,h*.32,w*.17,c.face==='en'?'#0a2437':'#a01d06');
    }
    if(c.face==='pic')this.face.style.fontSize=h*.26+'px';
  }
  show(i:number){this.at=i;frame(this.shell,Math.round(i));this.node.style.setProperty('--open',String(Math.min(1,Math.max(0,(i-3)/5))));}
  async swing(open:boolean){
    const from=this.at,to=open?FRAMES-1:0;
    if(calm()){this.show(to);return;}
    await tween(open?430:300,t=>this.show(from+(to-from)*(open?1-(1-t)**2:t*t)));
  }
  /** Açık istiridye öne gelir ve küçük ekranda okunacak kadar büyür; tahtanın dışına taşmaz, yanındaki açık istiridyeyi örtmez. */
  lift(on:boolean,board:{w:number;h:number},beside?:Clam){
    this.node.classList.toggle('up',on);
    if(!on){this.move(this.spot.x,this.spot.y);return;}
    const k=Math.min(1.6,Math.max(1.06,Math.min(190,board.w*.44)/this.spot.w)),b=beside;
    const mine=this.raised(k,board);
    if(b){
      const his=b.raised(k,board),gap=mine.w*.93-Math.abs(mine.x-his.x);
      if(gap>0&&Math.abs(mine.y-his.y)<mine.h*.6){
        const [l,r]=mine.x<his.x?[mine,his]:[his,mine],left=Math.min(gap/2+Math.max(0,gap/2-(board.w-r.w-r.x)),l.x+l.w*.05);
        l.x-=left;r.x+=gap-left;b.move(his.x,his.y,k);
      }
    }
    this.move(mine.x,mine.y,k);
  }
  private raised(k:number,board:{w:number;h:number}){
    const s=this.spot,w=s.w*k,h=s.h*k,clamp=(v:number,size:number,room:number)=>Math.max(-size*.05,Math.min(room-size,v));
    return {w,h,x:clamp(s.x-(w-s.w)/2,w,board.w),y:clamp(s.y-(h-s.h)*.7,h,board.h+h*.06)};
  }
  won(owner:number){this.node.classList.add('won','team'+owner);this.label();}
  hidePearl(){this.pearl.style.visibility='hidden';}
  pearlRect(){return this.pearl.getBoundingClientRect();}
}
export function layout(clams:readonly Clam[],w:number,h:number){
  const spots=arrange(clams.length,w,h);
  for(const c of clams)c.place(spots[c.card.slot]);
}
export {SPRITE};
