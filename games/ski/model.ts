import {Session,parseCurriculum} from '../../engine/content';
export const pack=parseCurriculum({id:'alpine-demo',title:'Alpine vocabulary',provenance:'Illustrative vocabulary only; not yet checked against MEB curriculum.',approval:'demo',questions:[
['Snow','Kar','Yağmur','Rüzgâr',0],['Mountain','Deniz','Dağ','Orman',1],['Cold','Sıcak','Yumuşak','Soğuk',2],['Gloves','Eldiven','Şapka','Ayakkabı',0],['Fast','Yavaş','Hızlı','Uzun',1],['Winter','Yaz','İlkbahar','Kış',2],['Jump','Zıplamak','Yüzmek','Uyumak',0],['Happy','Üzgün','Mutlu','Yorgun',1]
].map(([prompt,a,b,c,answer],i)=>({id:'ski-'+i,prompt,choices:[a,b,c],answer,kind:'word'}))},true);
export type Phase='ready'|'ski'|'feedback'|'complete';
export class SkiRun {
  session=new Session(pack); lane=1; x=1; progress=0; time=0; distance=0; phase:Phase='ready'; result:'correct'|'wrong'|null=null; feedback=0; paused=false; speed=6;
  start(){this.session.reset();this.phase='ski';this.progress=0;this.distance=0;this.time=0;this.lane=this.x=1;this.result=null;this.paused=false;}
  steer(lane:number){if(this.phase==='ski'&&!this.paused)this.lane=Math.max(0,Math.min(2,Math.round(lane)));}
  step(dt:number){if(this.paused||!Number.isFinite(dt)||dt<=0||this.phase==='complete'||this.phase==='ready')return;
    dt=Math.min(dt,.1);this.time+=dt;this.x+=(this.lane-this.x)*Math.min(1,dt*8);
    if(this.phase==='ski'){this.distance+=dt*12;this.progress=Math.min(1,this.progress+dt/this.speed);if(this.progress>=1){this.result=this.session.choose(Math.round(this.x))==='correct'?'correct':'wrong';this.phase='feedback';this.feedback=1.25;}}
    else {this.feedback-=dt;if(this.feedback<=0){if(this.result==='correct')this.session.advance();this.phase=this.session.state.finished?'complete':'ski';this.progress=0;this.result=null;}}
  }
}
