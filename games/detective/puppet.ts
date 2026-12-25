/* Kuklalar: Blender'da ayrı ayrı çekilmiş parçalardan (img/parts.json) misafir ve dedektif kurar.
   Her kukla ekrandaki boyunda bir kez birleştirilir (gövde, kol, yüz ifadeleri); oyun karede yalnız birkaç hazır resmi döndürüp çizer. */
import type {Guest} from './rules';
/** [sayfa, x, y, g, y, kare içindeki x, y] */
export type Part=[string,number,number,number,number,number,number];
/** [sayfa, x, y, g, y, dayanak x, y, piksel/birim] */
export type Thing=[string,number,number,number,number,number,number,number];
export interface Atlas{P:number;foot:[number,number];parts:Record<string,Part>;things:Record<string,Thing>;wide:[number,number];tall:[number,number]}
export type Mouth='smile'|'open'|'laugh'|'oh';
export interface Look{mouth:Mouth;/** -1 sola, 0 önüne, 1 sağa bakar; shut: göz kırpma */eyes:-1|0|1|'shut';cream?:boolean}
type Pics=(name:string)=>CanvasImageSource|undefined;
export const KID='kid' as const;
/** Kare ölçüsü (birim): ayaklar (0,0); yukarı eksi. Baş boynun çevresinde döner, kol omzun. */
export const NECK=-.98,SHOULDER:[number,number]=[.285,-.89],HAND:[number,number]=[.44,-.40],FACE=-1.36,TOP=-2.0;
const L=-1.34,T=-2.62,W=2.68,H=2.72;// kuklanın çerçevesi: sol, üst, en, boy
const canvas=(w:number,h:number)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c;};
interface Lay{part:string;sheet?:string;/** Altına düşen gölge: koyuluk, aşağı kayma (birim) */shade?:number;down?:number;dx?:number;/** Bu yükseklikten yukarısı çizilmez */cut?:number}
export class Puppet{
  private body?:HTMLCanvasElement;private back?:HTMLCanvasElement|null;private arm?:HTMLCanvasElement;private heads=new Map<string,HTMLCanvasElement>();
  constructor(readonly who:Guest|typeof KID,/** ekran pikseli / birim */readonly px:number,private atlas:Atlas,private pics:Pics){}
  private paint(layers:Lay[],into?:HTMLCanvasElement){
    const s=this.px,c=into??canvas(W*s,H*s),g=c.getContext('2d')!,a=this.atlas,k=s/a.P;g.imageSmoothingQuality='high';
    for(const l of layers){
      const p=a.parts[l.part],i=p&&this.pics(l.sheet??p[0]);if(!p||!i)continue;const x=((p[5]-a.foot[0])/a.P-L+(l.dx??0))*s,y=((p[6]-a.foot[1])/a.P-T)*s,w=p[3]*k,h=p[4]*k;
      g.save();if(l.cut!==undefined){g.beginPath();g.rect(0,(l.cut-T)*s,W*s,H*s);g.clip();}
      if(l.shade){// Üstteki parçanın yumuşak gölgesi yalnız alttakilerin üstüne düşer: resim çerçevenin dışında, gölgesi yerinde.
        g.save();g.globalCompositeOperation='source-atop';g.shadowColor=`rgba(52,18,38,${l.shade})`;g.shadowBlur=.075*s;g.shadowOffsetX=9999;g.shadowOffsetY=(l.down??.045)*s;g.drawImage(i,p[1],p[2],p[3],p[4],x-9999,y,w,h);g.restore();
      }
      g.drawImage(i,p[1],p[2],p[3],p[4],x,y,w,h);g.restore();
    }
    return c;
  }
  private get torso():Lay[]{
    const w=this.who;if(w===KID)return[{part:'legs.0'},{part:'dcoat',shade:.35}];
    const s=w.she?'she':'he',cloth='cloth-'+w.colour,l:Lay[]=w.she?[{part:'legs.'+w.skin},{part:'skirt.'+w.legs,shade:.35}]:[{part:'trousers.'+w.legs}];
    l.push({part:(w.top==='jumper'?'jumper_':'tee_')+s,sheet:cloth,shade:.4});return l;
  }
  private get sleeve():Lay[]{const w=this.who;return w===KID?[{part:'arm.0'},{part:'dsleeve',shade:.3}]:[{part:'arm.'+w.skin},{part:w.top==='jumper'?'sleeve_j':'sleeve_t',sheet:'cloth-'+w.colour,shade:.3}];}
  private head(o:Look){
    const w=this.who,key=o.mouth+o.eyes+(o.cream?'c':'');let c=this.heads.get(key);if(c)return c;const l:Lay[]=[],kid=w===KID,skin=kid?0:w.skin,hair=kid?'':'hair-'+w.hair,iris=kid?'brown':w.eyes;
    l.push({part:'head.'+skin},{part:'blush.'+skin});if(kid||w.freckles)l.push({part:'freckles.'+skin});l.push({part:o.mouth});
    if(o.eyes==='shut')l.push({part:'shut'});else{l.push({part:'white'},{part:iris,dx:o.eyes*.022});if(!kid&&w.she)l.push({part:'lashes'});}
    l.push(kid?{part:'kidbrows'}:{part:'brows',sheet:hair});if(o.cream)l.push({part:'cream'});
    if(kid)l.push({part:'kid',shade:.4,down:.05},{part:'dhat',shade:.5,down:.07});
    else{
      if(w.face)l.push({part:w.face,sheet:hair,shade:.35});if(w.glasses)l.push({part:'temples'});
      // Şapkanın altında kalan saç: kabarık tepe şapkadan taşmasın.
      const style=w.style==='curly'?w.she?'curlyshe':'curly':w.hat&&w.style==='quiff'?'short':w.style;l.push({part:style,sheet:hair,shade:.42,down:.055,...w.hat?{cut:-1.66}:{}});
      if(w.glasses)l.push({part:'glasses',shade:.3,down:.025});if(w.hat)l.push({part:w.she?'hat_she':'hat_he',sheet:'cloth-'+w.hat,shade:.5,down:.07});
    }
    c=this.paint(l);this.heads.set(key,c);if(this.heads.size>7)this.heads.delete(this.heads.keys().next().value!);return c;
  }
  /** g: ayaklar (0,0), birim = this.px piksel. tilt: başın eğimi; arms: kolların açısı (0 aşağıda, yukarı artı). */
  draw(g:CanvasRenderingContext2D,look:Look,tilt=0,left=0,right=0,hold?:(g:CanvasRenderingContext2D)=>void){
    const s=this.px,w=this.who;this.body??=(()=>{const b=this.paint(this.torso);if(w!==KID&&w.scarf)this.paint([{part:'scarf',sheet:'cloth-'+w.scarf,shade:.4}],b);return b;})();
    this.arm??=this.paint(this.sleeve);this.back===undefined&&(this.back=w!==KID&&w.style==='long'?this.paint([{part:'longback',sheet:'hair-'+w.hair}]):null);
    const at=(c:HTMLCanvasElement)=>g.drawImage(c,L*s,T*s),head=(c:HTMLCanvasElement)=>{g.save();g.translate(0,NECK*s);g.rotate(tilt);g.translate(0,-NECK*s);at(c);g.restore();};
    const arm=(side:-1|1,a:number)=>{g.save();g.scale(side,1);g.translate(SHOULDER[0]*s,SHOULDER[1]*s);g.rotate(-a);g.translate(-SHOULDER[0]*s,-SHOULDER[1]*s);at(this.arm!);if(side===(-1)&&hold){g.translate(HAND[0]*s,HAND[1]*s);hold(g);}g.restore();};
    if(this.back)head(this.back);at(this.body);if(left<1.4)arm(-1,left);if(right<1.4)arm(1,right);head(this.head(look));if(left>=1.4)arm(-1,left);if(right>=1.4)arm(1,right);
  }
}
