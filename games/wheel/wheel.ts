/** Çark: öğretmenin Blender'da hazırlanmış katmanları (disk, çerçeve, ibre) 2B tuvale çizilir. Kural bilmez. */
import discUrl from './img/disc.webp';import frameUrl from './img/frame.webp';import pointerUrl from './img/pointer.webp';
import {ARC,angleOf,sliceAt} from './rules';

/** Çerçeve resmi tuvalin tamamıdır; halka bunun 1/K'sıdır. DISC: diskin tuvale oranı. PIVOT: ibrenin döndüğü nokta (1000 piksellik resimde). */
export const K=1.32;const DISC=.7201,PIVOT=103.48;
export class Wheel{
  angle=angleOf(0);spinning=false;
  private g:CanvasRenderingContext2D;private im:HTMLImageElement[]=[];private frame?:HTMLCanvasElement;private flap=0;private flapV=0;
  constructor(private canvas:HTMLCanvasElement,private tick:(speed:number)=>void){this.g=canvas.getContext('2d')!;}
  async load(){this.im=await Promise.all([discUrl,frameUrl,pointerUrl].map(src=>new Promise<HTMLImageElement>((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=src;})));this.frame=undefined;this.draw();}
  /** box: halkanın ekrandaki çapı (CSS pikseli) */
  resize(box:number,low:boolean){
    const css=box*K,px=Math.min(Math.round(css*Math.min(devicePixelRatio||1,2)),low?900:1700),c=this.canvas;
    if(c.width!==px){c.width=c.height=px;this.frame=undefined;}
    c.style.width=c.style.height=css+'px';c.style.margin=-(css-box)/2+'px';this.draw();
  }
  draw(){
    const [disc,frame,pointer]=this.im,g=this.g,W=this.canvas.width,h=W/2,D=W*DISC;if(!pointer||!W)return;
    if(!this.frame){const c=this.frame=document.createElement('canvas');c.width=c.height=W;const x=c.getContext('2d')!;x.imageSmoothingQuality='high';x.drawImage(frame,0,0,W,W);
      // Çerçevenin gölgesi resmin kenarında kesiliyor; dışa doğru eritilir.
      const f=x.createRadialGradient(h,h,h*.79,h,h,h*.99);f.addColorStop(0,'#000');f.addColorStop(1,'#0000');x.globalCompositeOperation='destination-in';x.fillStyle=f;x.fillRect(0,0,W,W);}
    g.setTransform(1,0,0,1,0,0);g.imageSmoothingQuality='high';g.clearRect(0,0,W,W);
    g.save();g.translate(h,h);g.rotate(this.angle);g.drawImage(disc,-D/2,-D/2,D,D);g.restore();
    g.drawImage(this.frame,0,0);
    // İbre altta: resim ters çevrilir, pimlere çarptıkça titrer.
    const py=(1000-PIVOT)*W/1000;g.save();g.translate(h,py);g.rotate(-this.flap);g.translate(-h,-py);g.translate(h,h);g.rotate(Math.PI);g.translate(-h,-h);g.drawImage(pointer,0,0,W,W);g.restore();
  }
  private pointerStep(dt:number,speed:number){
    // Pim ibreye son %28'lik yolda dayanır, sonra yay geri çeker.
    const phase=((Math.PI-this.angle)/ARC%1+1)%1,push=speed>.02&&phase<.28?(1-phase/.28)*.42*Math.min(1,.35+speed/4):0;
    this.flapV+=(-this.flap*900-this.flapV*26)*dt;this.flap+=this.flapV*dt;if(push>this.flap){this.flap=push;this.flapV=0;}
    this.flap=Math.max(-.12,Math.min(.5,this.flap));
  }
  /** i diliminde durur. frames: ortalama kare süresi (ms), yavaş cihazı anlamak için. */
  spin(i:number,seconds:number,off=(Math.random()-.5)*.64):Promise<{frame:number}>{
    this.spinning=true;const from=this.angle,to=angleOf(i,off),turns=Math.max(1,Math.round(seconds*1.25)),two=2*Math.PI;
    const way=((to-from)%two+two)%two+turns*two,t0=performance.now();let last=t0,slice=sliceAt(from),n=0,prev=from;
    return new Promise(done=>{
      const step=(now:number)=>{
        const dt=Math.min(.05,Math.max(.001,(now-last)/1000)),p=Math.min(1,Math.max(0,(now-t0)/(seconds*1000)));last=now;n++;
        this.angle=from+way*(1-Math.pow(1-p,3.1));const speed=(this.angle-prev)/dt;prev=this.angle;
        const s=sliceAt(this.angle);if(s!==slice){slice=s;this.tick(speed);}
        for(let k=0;k<3;k++)this.pointerStep(dt/3,speed);this.draw();
        if(p<1||Math.abs(this.flap)>.004&&now-t0<seconds*1000+900){requestAnimationFrame(step);return;}
        this.angle=to;this.flap=this.flapV=0;this.draw();this.spinning=false;done({frame:(now-t0)/n});
      };
      requestAnimationFrame(step);
    });
  }
}
