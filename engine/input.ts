export class Input {
  private keys=new Set<string>();private pointers=new Map<number,string>();private abort=new AbortController();
  constructor(private root:HTMLElement,private onChoose:(n:number)=>void){
    const signal=this.abort.signal;
    const map=(k:string)=>({ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',a:'left',d:'right',w:'up',s:'down'} as Record<string,string>)[k];
    window.addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement)return;const k=map(e.key);if(k){this.keys.add(k);e.preventDefault();}else if(/^[1-6]$/.test(e.key)&&!e.repeat){this.onChoose(Number(e.key)-1);}}, {signal});
    window.addEventListener('keyup',e=>{const k=map(e.key);if(k)this.keys.delete(k);},{signal});
    root.addEventListener('pointerdown',e=>{const btn=(e.target as HTMLElement).closest<HTMLElement>('[data-move]');if(!btn)return;e.preventDefault();this.pointers.set(e.pointerId,btn.dataset.move!);try{btn.setPointerCapture(e.pointerId);}catch{}},{signal});
    const release=(e:PointerEvent)=>this.pointers.delete(e.pointerId);
    for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)root.addEventListener(type,release,{signal});
    window.addEventListener('blur',()=>this.clear(),{signal});document.addEventListener('visibilitychange',()=>this.clear(),{signal});
  }
  get movement(){const active=(k:string)=>this.keys.has(k)||[...this.pointers.values()].includes(k);const x=Number(active('right'))-Number(active('left')),y=Number(active('down'))-Number(active('up'));const n=Math.max(1,Math.hypot(x,y));return {x:x/n,y:y/n};}
  clear(){this.keys.clear();this.pointers.clear();}
  dispose(){this.clear();this.abort.abort();}
}
