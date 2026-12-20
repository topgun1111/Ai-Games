export const tiers = ['legacy', 'low', 'medium', 'high', 'ultra'] as const;
export type Tier = typeof tiers[number];
export type Quality = Tier | 'auto';
export type RendererKind = 'canvas' | '3d';
export interface Profile { maxWidth: number; maxHeight: number; fps: 30 | 60; shadows: boolean; particles: number; detail: number }
export const profiles: Record<Tier, Profile> = {
  legacy: {maxWidth:640,maxHeight:360,fps:30,shadows:false,particles:0,detail:0},
  low: {maxWidth:960,maxHeight:540,fps:30,shadows:false,particles:12,detail:1},
  medium: {maxWidth:1280,maxHeight:720,fps:60,shadows:false,particles:24,detail:2},
  high: {maxWidth:1920,maxHeight:1080,fps:60,shadows:true,particles:48,detail:3},
  ultra: {maxWidth:2560,maxHeight:1440,fps:60,shadows:true,particles:96,detail:4},
};
export function resolution(width: number, height: number, dpr: number, profile: Profile) {
  width = Math.max(1,width); height=Math.max(1,height);
  const scale=Math.min(Math.max(1,dpr),profile.maxWidth/width,profile.maxHeight/height);
  return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))};
}
export interface Capabilities { webgl: 0|1|2; software: boolean; ram?: number; cores?: number; touch: boolean; reducedMotion: boolean }
export function chooseInitial(c: Capabilities, kind: RendererKind): Tier {
  // RAM and CPU hints can only lower the conservative start, not justify High.
  if ((c.ram!==undefined && c.ram<=2)||(c.cores!==undefined && c.cores<=2)) return 'legacy';
  if (kind==='3d' && (!c.webgl || c.software)) return 'legacy';
  return 'low';
}
export function detectCapabilities(): Capabilities {
  const canvas=document.createElement('canvas');
  let gl: WebGLRenderingContext|WebGL2RenderingContext|null=null; let webgl:0|1|2=0; let software=false;
  try {
    const options:WebGLContextAttributes={failIfMajorPerformanceCaveat:true,antialias:false};
    gl=canvas.getContext('webgl2',options) as WebGL2RenderingContext|null; if(gl)webgl=2;
    else {gl=canvas.getContext('webgl',options) as WebGLRenderingContext|null; if(gl)webgl=1;}
    if(gl){const ext=gl.getExtension('WEBGL_debug_renderer_info');const name=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)):'';
      software=/swiftshader|llvmpipe|software|softpipe|basic render/i.test(name);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {webgl=0;}
  const n=navigator as Navigator & {deviceMemory?:number};
  return {webgl,software,ram:n.deviceMemory,cores:n.hardwareConcurrency,touch:n.maxTouchPoints>0,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)').matches};
}
export interface FrameStats { fps:number; p95:number; count:number }
export function summarize(ms: readonly number[]): FrameStats {
  const valid=ms.filter(x=>Number.isFinite(x)&&x>0).sort((a,b)=>a-b);
  if(!valid.length)return {fps:0,p95:0,count:0};
  return {fps:1000*valid.length/valid.reduce((a,b)=>a+b,0),p95:valid[Math.ceil(valid.length*.95)-1],count:valid.length};
}
export class QualityManager {
  private slow=0; private fast=0; private lastChange=-Infinity;
  constructor(public tier:Tier,public mode:Quality='auto') {}
  manual(mode:Quality,now=0) {this.mode=mode;if(mode!=='auto')this.tier=mode;this.reset(now);}
  reset(now=0){this.slow=0;this.fast=0;this.lastChange=now;}
  observe(s:FrameStats,now:number,allowUpgrade:boolean): boolean {
    if(this.mode!=='auto'||s.count<5||now-this.lastChange<3000)return false;
    const target=profiles[this.tier].fps;
    const bad=s.fps<target*.82||s.p95>1000/target*1.65;
    const good=s.fps>=target*.96&&s.p95<1000/target*1.15;
    this.slow=bad?this.slow+1:0;this.fast=good?this.fast+1:0;
    const i=tiers.indexOf(this.tier);
    if(this.slow>=2&&i>0){this.tier=tiers[i-1];this.reset(now);return true;}
    // Capped 30 FPS cannot prove 60 FPS headroom; promotion is a trial only,
    // after several good windows and outside active answers.
    if(allowUpgrade&&this.fast>=4&&i<tiers.length-1){this.tier=tiers[i+1];this.reset(now);return true;}
    return false;
  }
}
