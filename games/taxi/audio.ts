const files=import.meta.glob('./sound/*.mp3',{eager:true,query:'?url',import:'default'}) as Record<string,string>;
export type Clip='horn'|'ding'|'coin'|'right'|'wrong'|'door'|'brake'|'tap'|'win';
/** Döngülerin yeri: scripts/art/taxi/sounds.py yazar. */ const LOOP:Record<string,[number,number]>={music:[.5,33.60345],engine:[.5,3.5],beep:[0,.9]};
/** Efektler, müzik ve motor. Cümleleri ortak ses motoru söyler. */
export class TaxiAudio{
  /** 2: hepsi, 1: müziksiz, 0: sessiz */ level:0|1|2=2;
  private ctx?:AudioContext;private fx!:GainNode;private beds:Record<string,GainNode>={};private motor?:AudioBufferSourceNode;private clips=new Map<string,AudioBuffer>();private talking=false;private driving=0;private back=false;
  unlock(){
    if(!this.ctx){
      const C=window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext;if(!C)return;const c=this.ctx=new C();this.fx=c.createGain();this.fx.gain.value=.7;this.fx.connect(c.destination);
      for(const n of Object.keys(LOOP)){const g=c.createGain();g.gain.value=0;g.connect(c.destination);this.beds[n]=g;}
      void this.load();document.addEventListener('visibilitychange',()=>this.mix());
    }
    if(this.ctx.state!=='running')void this.ctx.resume().catch(()=>{});
  }
  private async load(){
    const c=this.ctx!;await Promise.all(Object.entries(files).map(async([p,u])=>{const k=p.replace(/^.*\/|\.mp3$/g,'');try{
      const r=await fetch(u);if(!r.ok)return;const raw=await r.arrayBuffer(),a=await new Promise<AudioBuffer>((ok,no)=>{const q=c.decodeAudioData(raw,ok,no) as Promise<AudioBuffer>|undefined;q?.catch?.(no);});this.clips.set(k,a);
      if(LOOP[k]){const s=c.createBufferSource();s.buffer=a;s.loop=true;s.loopStart=LOOP[k][0];s.loopEnd=Math.min(LOOP[k][1],a.duration);if(k==='beep'){const b=c.createBuffer(1,Math.round(.9*c.sampleRate),c.sampleRate);b.getChannelData(0).set(a.getChannelData(0).subarray(0,Math.min(a.length,b.length)));s.buffer=b;s.loopStart=0;s.loopEnd=.9;}s.connect(this.beds[k]);s.start(0,s.loopStart);if(k==='engine')this.motor=s;this.mix();}
    }catch{/* ses olmadan da oynanır */}}));
  }
  play(k:Clip,gain=1){const c=this.ctx,b=this.clips.get(k);if(!c||!b||!this.level)return;const s=c.createBufferSource(),g=c.createGain();g.gain.value=gain;s.buffer=b;s.connect(g);g.connect(this.fx);s.start();}
  /** Konuşurken müzik ve motor kısılır. */ talk(on:boolean){this.talking=on;this.mix();}
  /** Taksinin hızı (birim/sn); geri giderken bip sesi. */
  drive(speed:number){const v=Math.abs(speed),b=speed<-.2;if(this.motor&&this.ctx)this.motor.playbackRate.setTargetAtTime(.8+v*.07,this.ctx.currentTime,.12);const d=v<.1?.5:1;if(d!==this.driving||b!==this.back){this.driving=d;this.back=b;this.mix();}}
  idle(){this.driving=0;this.back=false;this.mix();}
  private mix(){if(!this.ctx)return;const t=this.ctx.currentTime,on=!document.hidden,q=this.talking?.35:1,set=(n:string,v:number)=>this.beds[n].gain.setTargetAtTime(v,t,.15);
    set('music',on&&this.level===2?.17*q:0);set('engine',on&&this.level?.2*this.driving*(this.talking?.6:1):0);set('beep',on&&this.level&&this.back?.35:0);}
  setLevel(l:0|1|2){this.level=l;this.mix();}
}
