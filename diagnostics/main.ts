import '../demos/style.css';
import {CanvasRenderer} from '../engine/canvas-renderer';
import {detectCapabilities,profiles,resolution,summarize,tiers,type RendererKind,type Tier,type FrameStats} from '../engine/quality';
import type {Renderer} from '../engine/renderer';
const $=(id:string)=>document.getElementById(id)!;
const capabilities=detectCapabilities();let generation=0;let active:Renderer|undefined;let results:{renderer:RendererKind;tier:Tier;stats:FrameStats}[]=[];
function publish(){ $('results').textContent=JSON.stringify({capabilities,results},null,2); }
publish();
function nextFrame(){return new Promise<number>(resolve=>requestAnimationFrame(resolve));}
async function run(kind:RendererKind){
  const id=++generation;active?.dispose();active=undefined;results=[];publish();
  if(kind==='3d'&&(!capabilities.webgl||capabilities.software)){$('status').textContent='No suitable hardware WebGL; use Canvas.';return;}
  const canvas=document.createElement('canvas');canvas.style.cssText='width:100%;height:100%;display:block';$('world').replaceChildren(canvas);
  try{
    const r=kind==='canvas'?new CanvasRenderer(canvas):new (await import('../engine/babylon-renderer')).BabylonRenderer(canvas);
    if(id!==generation){r.dispose();return;}active=r;const rect=$('world').getBoundingClientRect();
    for(const tier of tiers){const p=profiles[tier],size=resolution(rect.width,rect.height,devicePixelRatio,p);r.resize(size.width,size.height,p);$('status').textContent='Testing '+kind+' · '+tier;
      const samples:number[]=[];const start=await nextFrame();let last=start;
      while(id===generation&&!document.hidden){const t=await nextFrame();if(id!==generation)break;const before=performance.now();r.draw({x:Math.sin(t/1500),y:.1,time:t/1000,celebration:0,choices:3,selected:1});if(t-start>300)samples.push(Math.max(t-last,performance.now()-before));last=t;if(t-start>=1800)break;}
      if(id!==generation)return;if(document.hidden){$('status').textContent='Interrupted: keep the tab visible and restart.';return;}
      const stats=summarize(samples);results.push({renderer:kind,tier,stats});publish();if(stats.fps<p.fps*.8||stats.p95>1000/p.fps*1.7){$('status').textContent='Limit reached; choose a lower tier.';return;}
    }
    $('status').textContent='Test complete. Validate the selected tier in the real game.';
  }catch(e){if(id===generation)$('status').textContent='Test failed: '+String(e);}
  finally{if(id===generation){active?.dispose();active=undefined;}}
}
$('canvas-test').addEventListener('click',()=>void run('canvas'));$('3d-test').addEventListener('click',()=>void run('3d'));
$('stop').addEventListener('click',()=>{generation++;active?.dispose();active=undefined;$('status').textContent='Stopped';});
$('copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('results').textContent??'');$('copy').textContent='Copied';}catch{$('copy').textContent='Copy unavailable';}});
