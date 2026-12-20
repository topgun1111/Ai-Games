import type { Renderer,World } from './renderer';
import type { Profile } from './quality';
export class CanvasRenderer implements Renderer {
  readonly kind='canvas' as const; private ctx:CanvasRenderingContext2D;private cached:HTMLCanvasElement;private profile?:Profile;
  constructor(private canvas:HTMLCanvasElement){const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas 2D unavailable');this.ctx=ctx;this.cached=document.createElement('canvas');}
  resize(width:number,height:number,profile:Profile){this.profile=profile;this.canvas.width=this.cached.width=width;this.canvas.height=this.cached.height=height;
    const g=this.cached.getContext('2d')!;g.scale(width/960,height/540);
    const sky=g.createLinearGradient(0,0,0,540);sky.addColorStop(0,'#183f55');sky.addColorStop(.55,'#89be9d');sky.addColorStop(1,'#263c31');g.fillStyle=sky;g.fillRect(0,0,960,540);
    g.fillStyle='#ffdf9b';g.beginPath();g.arc(740,110,72,0,Math.PI*2);g.fill();
    for(let l=0;l<3;l++){g.fillStyle=['#56877a','#33645d','#214838'][l];g.beginPath();g.moveTo(0,540);for(let i=0;i<=24;i++)g.lineTo(i*40,200+l*53+Math.sin(i*.62+l*1.4)*(35+l*10));g.lineTo(960,540);g.fill();}
    g.fillStyle='#d6b77b';g.beginPath();g.ellipse(480,480,480,104,0,0,Math.PI*2);g.fill();
    for(let i=0;i<25;i++){const x=(i*137)%960,y=365+(i%4)*15;g.fillStyle='#18382d';g.fillRect(x-4,y-67,8,67);g.beginPath();g.ellipse(x,y-61,20+(i%3)*6,40,0,0,Math.PI*2);g.fillStyle=i%2?'#376a42':'#2b573d';g.fill();}
  }
  draw(w:Readonly<World>){const g=this.ctx,W=this.canvas.width,H=this.canvas.height;g.setTransform(1,0,0,1,0,0);g.drawImage(this.cached,0,0);g.scale(W/960,H/540);
    const x=480+w.x*355,y=415+w.y*55,bob=Math.sin(w.time*6)*3;
    for(let i=0;i<w.choices;i++){const cx=480+(i-(w.choices-1)/2)*Math.min(150,800/w.choices);g.fillStyle=i===w.selected?'#f8df8d':'#c6d8bd';g.beginPath();g.arc(cx,330+Math.sin(w.time*2+i)*5,25,0,Math.PI*2);g.fill();g.fillStyle='#183b36';g.font='bold 22px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillText(String(i+1),cx,330);}
    g.fillStyle='#1b392750';g.beginPath();g.ellipse(x,y+18,29,9,0,0,Math.PI*2);g.fill();g.save();g.translate(x,y+bob);g.fillStyle='#654382';g.beginPath();g.moveTo(-22,13);g.lineTo(-12,-32);g.lineTo(12,-32);g.lineTo(22,13);g.closePath();g.fill();g.fillStyle='#eec59a';g.beginPath();g.arc(0,-38,15,0,Math.PI*2);g.fill();g.fillStyle='#463065';g.beginPath();g.moveTo(-24,-47);g.lineTo(0,-81);g.lineTo(24,-47);g.closePath();g.fill();g.fillRect(-28,-48,56,6);g.restore();
    for(let i=0;i<(this.profile?.particles??0);i++){g.fillStyle='#ffedac88';g.beginPath();g.arc((i*153+w.time*12)%960,80+(i*71)%250,2,0,Math.PI*2);g.fill();}
    if(w.celebration>0){g.strokeStyle='#f9d477';g.lineWidth=3;g.beginPath();g.arc(x,y-28,30+(1-w.celebration)*60,0,Math.PI*2);g.stroke();}
  }
  dispose(){this.cached.width=this.cached.height=1;}
}
