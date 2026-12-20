import './style.css';
import { GameRuntime, type RuntimeStatus } from '../engine/runtime';
import { parseCurriculum } from '../engine/content';
import type { Quality,RendererKind } from '../engine/quality';
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const pack=parseCurriculum({id:'engine-demo',title:'Illustrative examples',provenance:'Original placeholder examples; not MEB-verified',approval:'demo',questions:[
  {id:'q1',kind:'word',prompt:'Which word means “elma”?',choices:['Book','Apple','Leaf'],answer:1},
  {id:'q2',kind:'sentence',prompt:'Complete: I ___ a book.',choices:['have','is','am'],answer:0},
  {id:'q3',kind:'grammar',prompt:'Choose the correct sentence.',choices:['She are happy.','She is happy.','She am happy.'],answer:1},
]},true);
let latest:RuntimeStatus|undefined;let shown='';let runtime:GameRuntime;
function update(){const state=runtime.session.state,q=runtime.session.current;$('score').textContent=state.points+' points';$('round').textContent=state.finished?'Practice complete':'Round '+state.round+' / '+state.total;$('prompt').textContent=q?.prompt??'Great work!';const id=q?.id??'done';
  if(shown!==id){shown=id;$('feedback').textContent='';$('choices').replaceChildren();q?.choices.forEach((word,i)=>{const button=document.createElement('button');button.textContent=word;button.addEventListener('click',()=>runtime.choose(i));$('choices').append(button);});}
  if(q&&runtime.world.selected>=0){const selected=$('choices').children[runtime.world.selected] as HTMLButtonElement|undefined;if(selected){selected.classList.add(state.answered?'correct':'wrong');$('feedback').textContent=state.answered?'Well done! +100':'Try again!';}}
  for(const el of $('choices').children)(el as HTMLButtonElement).disabled=state.answered;
}
function report(s:RuntimeStatus){latest=s;$('status').textContent=s.notice||((s.renderer==='3d'?'Babylon 3D':'Canvas 2.5D')+' · '+s.tier);$('metrics').textContent=s.frames.count?Math.round(s.frames.fps)+' FPS · p95 '+s.frames.p95.toFixed(1)+' ms':'Measuring…';$('renderer').setAttribute('data-active',s.renderer);}
runtime=new GameRuntime($('world'),$('controls'),pack,update,report);
const quality=$<HTMLSelectElement>('quality'),renderer=$<HTMLSelectElement>('renderer');
const allowed=['auto','legacy','low','medium','high','ultra'];try{const saved=localStorage.getItem('ai-games-quality');if(saved&&allowed.includes(saved))quality.value=saved;}catch{}
runtime.setQuality(quality.value as Quality);update();
quality.addEventListener('change',()=>{runtime.setQuality(quality.value as Quality);try{localStorage.setItem('ai-games-quality',quality.value);}catch{}});
renderer.addEventListener('change',()=>{void runtime.use(renderer.value as RendererKind).catch(e=>{$('status').textContent=String(e);});});
$('sound').addEventListener('click',()=>{runtime.sound.enabled=!runtime.sound.enabled;$('sound').textContent=runtime.sound.enabled?'Sound on':'Sound off';$('sound').setAttribute('aria-pressed',String(runtime.sound.enabled));});
$('full').addEventListener('click',()=>{if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});else void document.documentElement.requestFullscreen?.().catch(()=>{});});
$('restart').addEventListener('click',()=>{shown='';runtime.reset();});
$('copy').addEventListener('click',async()=>{if(!latest)return;const clean={renderer:latest.renderer,tier:latest.tier,frames:latest.frames,capabilities:latest.capabilities};try{await navigator.clipboard.writeText(JSON.stringify(clean,null,2));$('copy').textContent='Copied';}catch{$('copy').textContent='Copy unavailable';}});
void runtime.use('canvas').catch(e=>{$('status').textContent=String(e);});
window.addEventListener('pagehide',e=>{if(!e.persisted)runtime.dispose();});
