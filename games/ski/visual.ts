import type {Profile} from '../../engine/quality';
import type {SkiRun} from './model';
export interface SkiVisual { kind:'canvas'|'3d';resize(w:number,h:number,p:Profile):void;draw(r:SkiRun):{x:number,y:number}[];dispose():void }
export class SnowCanvas implements SkiVisual {
 kind='canvas' as const; private c:CanvasRenderingContext2D;private w=1;private h=1;private p!:Profile;private back=document.createElement('canvas');
 constructor(private canvas:HTMLCanvasElement){const c=canvas.getContext('2d');if(!c)throw Error('Canvas unavailable');this.c=c;}
 resize(w:number,h:number,p:Profile){this.canvas.width=this.w=w;this.canvas.height=this.h=h;this.p=p;this.back.width=w;this.back.height=h;const c=this.back.getContext('2d')!;c.scale(w,h);const sky=c.createLinearGradient(0,0,0,.7);sky.addColorStop(0,'#3287bf');sky.addColorStop(.6,'#c0e8f5');sky.addColorStop(1,'#f4fcff');c.fillStyle=sky;c.fillRect(0,0,1,1);
 const sun=c.createRadialGradient(.78,.14,0,.78,.14,.20);sun.addColorStop(0,'#fffaf0');sun.addColorStop(.15,'#fff4cda0');sun.addColorStop(1,'#fff4cd00');c.fillStyle=sun;c.fillRect(0,0,1,.6);
 for(let i=0;i<11;i++){const x=i*.116-.08,y=.38-((i*7)%5)*.043,ww=.22+((i*3)%4)*.023;c.fillStyle=i%2?'#6c9cbb':'#81b2d0';c.beginPath();c.moveTo(x-ww,.53);c.lineTo(x+.02,y);c.lineTo(x+ww,.53);c.fill();c.fillStyle='#f6fdff';c.beginPath();c.moveTo(x+.02,y);c.lineTo(x+ww*.50,.43);c.lineTo(x+.04,.39);c.lineTo(x-ww*.30,.45);c.closePath();c.fill();c.fillStyle='#c0dce8';c.beginPath();c.moveTo(x+.02,y);c.lineTo(x+ww,.53);c.lineTo(x+.02,.53);c.closePath();c.fill();}
 const snow=c.createLinearGradient(0,.4,0,1);snow.addColorStop(0,'#d9edf6');snow.addColorStop(.5,'#fdfefe');snow.addColorStop(1,'#c9e1ef');c.fillStyle=snow;c.beginPath();c.moveTo(0,.46);c.quadraticCurveTo(.25,.37,.49,.48);c.quadraticCurveTo(.77,.37,1,.44);c.lineTo(1,1);c.lineTo(0,1);c.fill();
 }
 draw(r:SkiRun){const {c,w,h}=this;c.drawImage(this.back,0,0);c.save();c.scale(w,h);const horizon=.43;const proj=(d:number)=>.43+.53*d*d;const span=(d:number)=>.055+.43*d;
 // moving trail grooves and pine forest
 for(let i=0;i<20;i++){const d=((i/20+r.distance*.025)%1);const y=proj(d);c.strokeStyle='#8cbbdc45';c.lineWidth=.002+d*.004;c.beginPath();c.moveTo(.5-span(d),y);c.quadraticCurveTo(.5,y+.012*d,.5+span(d),y);c.stroke();}
 for(let i=0;i<(this.p.detail===0?12:32);i++){const d=(i/32+r.distance*.014)%1,side=i%2?1:-1,x=.5+side*(span(d)+.045+(i%3)*.055),y=proj(d),hh=.04+d*.22,ww=.018+d*.048;c.fillStyle='#9bb7c74d';c.beginPath();c.ellipse(x+ww*.21,y,ww*1.25,hh*.09,0,0,Math.PI*2);c.fill();c.fillStyle='#4a6c75';c.fillRect(x-ww*.08,y-hh*.3,ww*.16,hh*.3);for(let j=0;j<3;j++){const yy=y-hh*.13-j*hh*.21;c.fillStyle=['#205d69','#2f7d84','#478f96'][j];c.beginPath();c.moveTo(x,yy-hh*.56);c.lineTo(x-ww*(1-j*.19),yy);c.lineTo(x+ww*(1-j*.19),yy);c.fill();c.fillStyle='#e8f8fc';c.beginPath();c.moveTo(x,yy-hh*.56);c.lineTo(x-ww*.62,yy-hh*.18);c.lineTo(x+ww*.26,yy-hh*.24);c.lineTo(x+ww*.58,yy-hh*.13);c.closePath();c.fill();}}
 const d=.45+r.progress*.50,y=proj(d),s=span(d),labels=[];for(let i=0;i<3;i++){const x=.5+(i-1)*s*.75,gw=s*.32,gh=.065+d*.045;const color='#277fbd';c.strokeStyle='#32678b';c.lineWidth=.005;for(const edge of [-1,1]){c.beginPath();c.moveTo(x+edge*gw,y);c.lineTo(x+edge*gw,y-gh);c.stroke();}c.fillStyle=color;c.fillRect(x-gw,y-gh,gw*2,gh*.34);c.fillStyle='#fff';c.fillRect(x-gw,y-gh,gw*2,.004);labels.push({x:x*w,y:(y-gh-.016)*h});}
 // skier crouches, shifts weight, scarf streams behind
 const x=.5+(r.x-1)*.32,skierY=.91,lean=(r.lane-r.x)*.13;c.translate(x,skierY);c.rotate(lean);c.fillStyle='#6484a45a';c.beginPath();c.ellipse(.015,.017,.058,.012,0,0,7);c.fill();
 c.strokeStyle='#154764';c.lineCap='round';c.lineWidth=.012;for(const side of [-1,1]){c.beginPath();c.moveTo(side*.023,.022);c.lineTo(side*.016,-.034);c.stroke();}c.strokeStyle='#ffab43';c.lineWidth=.006;for(const side of [-1,1]){c.beginPath();c.moveTo(side*.023,.027);c.lineTo(side*.016,-.038);c.stroke();}
 c.strokeStyle='#183c60';c.lineWidth=.019;for(const side of [-1,1]){c.beginPath();c.moveTo(side*.01,-.07);c.lineTo(side*.021,-.021);c.stroke();}
 c.fillStyle='#ef694c';c.beginPath();c.ellipse(0,-.085,.034,.043,0,0,7);c.fill();c.fillStyle='#ffbd57';c.fillRect(-.029,-.089,.058,.012);c.strokeStyle='#183c60';c.lineWidth=.014;for(const side of [-1,1]){c.beginPath();c.moveTo(side*.025,-.106);c.lineTo(side*.048,-.06);c.stroke();c.strokeStyle='#517b96';c.lineWidth=.004;c.beginPath();c.moveTo(side*.048,-.06);c.lineTo(side*.073,.022);c.stroke();c.strokeStyle='#183c60';c.lineWidth=.014;}
 c.fillStyle='#f7fbff';c.beginPath();c.ellipse(0,-.137,.027,.026,0,0,7);c.fill();c.fillStyle='#174969';c.fillRect(-.024,-.142,.048,.012);c.fillStyle='#ffd175';c.beginPath();c.moveTo(-.022,-.111);c.lineTo(-.069,-.09+Math.sin(r.time*11)*.008);c.lineTo(-.053,-.118);c.closePath();c.fill();
 c.restore();if(this.p.particles){c.fillStyle='#ffffffba';for(let i=0;i<this.p.particles/2;i++){const f=(i*.173+r.time*.85)%1;const px=x*w+(i%2?1:-1)*f*w*.08,py=(skierY+f*.07)*h;c.beginPath();c.arc(px,py,1+f*2,0,7);c.fill();}}return labels;
 }
 dispose(){}
}
