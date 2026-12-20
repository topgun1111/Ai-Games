import { CanvasRenderer } from './canvas-renderer';
import { detectCapabilities, chooseInitial, profiles, QualityManager, resolution, summarize, type Capabilities,type Quality,type RendererKind,type FrameStats } from './quality';
import type { Renderer, World } from './renderer';
import { Input } from './input';
import { Sound } from './audio';
import { Session, type Curriculum } from './content';
export interface RuntimeStatus { renderer: RendererKind; tier: string; frames:FrameStats; notice:string; capabilities:Capabilities }
export class GameRuntime {
  readonly session:Session;readonly capabilities=detectCapabilities();readonly sound=new Sound();
  readonly quality:QualityManager;readonly world:World={x:0,y:0,time:0,celebration:0,choices:0,selected:-1};
  private input:Input;private renderer?:Renderer;private canvas?:HTMLCanvasElement;private raf=0;
  private disposed=false;private token=0;private last=0;private drawn=0;private elapsed=0;private step=0;private samples:number[]=[];private stats:FrameStats={fps:0,p95:0,count:0};private notice='';private transition=0;
  private observer?:ResizeObserver;private events=new AbortController();
  constructor(private surface:HTMLElement,controls:HTMLElement,content:Curriculum,private update:()=>void,private report:(s:RuntimeStatus)=>void){
    this.session=new Session(content);this.quality=new QualityManager(chooseInitial(this.capabilities,'canvas'));this.input=new Input(controls,n=>this.choose(n));
    if(typeof ResizeObserver!=='undefined'){this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(surface);}else window.addEventListener('resize',()=>this.resize(),{signal:this.events.signal});
    document.addEventListener('visibilitychange',()=>{this.last=this.drawn=0;this.samples=[];this.elapsed=this.step=0;this.input.clear();},{signal:this.events.signal});
    this.refreshWorld();
  }
  async use(kind:RendererKind){
    const token=++this.token;this.notice='';const canvas=document.createElement('canvas');canvas.setAttribute('aria-label','Illustrated game world');canvas.style.cssText='width:100%;height:100%;display:block;touch-action:none';
    let r:Renderer|undefined;
    if(kind==='3d'&&this.capabilities.webgl&&!this.capabilities.software){
      try{const {BabylonRenderer}=await import('./babylon-renderer');if(token!==this.token||this.disposed)return;r=new BabylonRenderer(canvas);}catch{this.notice='3D unavailable; using Canvas mode.';}
    }else if(kind==='3d')this.notice='Hardware-accelerated 3D unavailable; using Canvas mode.';
    if(token!==this.token||this.disposed){r?.dispose();return;}
    let actual=canvas;
    if(!r){actual=document.createElement('canvas');actual.style.cssText=canvas.style.cssText;actual.setAttribute('aria-label','Illustrated game world');r=new CanvasRenderer(actual);}
    this.renderer?.dispose();this.renderer=r;this.canvas=actual;this.surface.replaceChildren(actual);
    if(this.quality.mode==='auto')this.quality.tier=chooseInitial(this.capabilities,r.kind);
    this.quality.reset(performance.now());this.samples=[];this.last=this.drawn=0;this.elapsed=this.step=0;this.stats={fps:0,p95:0,count:0};
    actual.addEventListener('webglcontextlost',e=>{e.preventDefault();if(this.canvas===actual){void this.use('canvas').then(()=>{this.notice='3D graphics context lost; continued in Canvas mode.';this.emit();});}},{signal:this.events.signal});
    this.resize();this.emit();if(!this.raf)this.raf=requestAnimationFrame(this.loop);
  }
  setQuality(q:Quality){this.quality.manual(q,performance.now());this.samples=[];this.drawn=0;this.resize();this.emit();}
  choose(i:number){const result=this.session.choose(i);if(result==='ignored')return;this.world.selected=i;this.sound.play(result==='correct');if(result==='correct'){this.world.celebration=this.capabilities.reducedMotion?0:1;this.transition=1.05;}this.update();}
  reset(){this.session.reset();this.transition=0;Object.assign(this.world,{x:0,y:0,celebration:0,selected:-1});this.refreshWorld();this.update();}
  private refreshWorld(){this.world.choices=this.session.current?.choices.length??0;this.world.selected=-1;}
  private resize(){if(!this.renderer)return;const rect=this.surface.getBoundingClientRect(),p=profiles[this.quality.tier],r=resolution(rect.width,rect.height,window.devicePixelRatio||1,p);this.renderer.resize(r.width,r.height,this.capabilities.reducedMotion?{...p,particles:0}:p);}
  private emit(){if(this.renderer)this.report({renderer:this.renderer.kind,tier:this.quality.tier,frames:this.stats,notice:this.notice,capabilities:this.capabilities});}
  private simulate(dt:number){const m=this.input.movement;this.world.x=Math.max(-1,Math.min(1,this.world.x+m.x*dt*.8));this.world.y=Math.max(-1,Math.min(1,this.world.y+m.y*dt*.8));if(!this.capabilities.reducedMotion)this.world.time+=dt;this.world.celebration=Math.max(0,this.world.celebration-dt);if(this.transition>0){this.transition-=dt;if(this.transition<=0){this.session.advance();this.refreshWorld();this.update();}}}
  private loop=(now:number)=>{if(this.disposed)return;this.raf=requestAnimationFrame(this.loop);if(document.hidden||!this.renderer){this.last=0;return;}const delta=this.last?Math.min(.25,(now-this.last)/1000):0;this.last=now;this.step+=delta;for(let i=0;i<15&&this.step>=1/60;i++){this.simulate(1/60);this.step-=1/60;}
    const interval=1000/profiles[this.quality.tier].fps;
    // Carry cadence error forward so a 60 Hz browser can deliver a true 30 FPS cap.
    this.elapsed+=delta*1000;if(this.drawn&&this.elapsed<interval-1)return;this.elapsed=Math.max(0,this.elapsed-interval);
    const before=performance.now();try{this.renderer.draw(this.world);}catch{if(this.renderer.kind==='3d'){void this.use('canvas');return;}this.notice='Canvas rendering failed. Reload to retry.';this.emit();cancelAnimationFrame(this.raf);this.raf=0;return;}
    // Only completed draw calls enter the sample, not unused animation callbacks.
    if(this.drawn)this.samples.push(Math.max(now-this.drawn,performance.now()-before));this.drawn=now;
    if(this.samples.reduce((a,b)=>a+b,0)>=2000){this.stats=summarize(this.samples);this.samples=[];if(this.quality.observe(this.stats,now,this.session.state.answered||this.session.state.finished)){this.resize();this.drawn=0;}this.emit();}
  };
  dispose(){this.disposed=true;this.token++;cancelAnimationFrame(this.raf);this.input.dispose();this.sound.dispose();this.events.abort();this.observer?.disconnect();this.renderer?.dispose();this.surface.replaceChildren();}
}
