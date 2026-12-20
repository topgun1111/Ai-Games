export class Sound {
  private ctx?:AudioContext; enabled=true;
  play(correct:boolean){
    if(!this.enabled)return;
    try{
      const C=window.AudioContext||(window as unknown as {webkitAudioContext:typeof AudioContext}).webkitAudioContext;
      if(!C)return;const a=this.ctx??=new C();void a.resume().catch(()=>{});
      (correct?[440,587,784]:[330,250]).forEach((hz,i)=>{const o=a.createOscillator(),g=a.createGain(),t=a.currentTime+i*.09;o.frequency.value=hz;g.gain.setValueAtTime(.035,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+.2);});
    }catch{/* audio is optional */}
  }
  dispose(){void this.ctx?.close().catch(()=>{});}
}
