import {test,expect} from '@playwright/test';
test('touch-friendly reference scene, session and graphics change',async({page})=>{
 await page.goto('/engine-lab.html');await expect(page.locator('#status')).toContainText('Canvas 2.5D');await expect(page.locator('#prompt')).toContainText('elma');
 await page.getByRole('button',{name:'Book',exact:true}).click();await expect(page.locator('#feedback')).toHaveText('Try again!');
 await page.getByRole('button',{name:'Apple',exact:true}).click();await expect(page.locator('#score')).toHaveText('100 points');
 await expect(page.locator('#prompt')).toContainText('Complete');await page.locator('#quality').selectOption('legacy');await expect(page.locator('#status')).toContainText('legacy');
 await page.getByRole('button',{name:'have',exact:true}).click();await expect(page.locator('#prompt')).toContainText('correct sentence');
 await page.getByRole('button',{name:'She is happy.',exact:true}).click();await expect(page.locator('#prompt')).toHaveText('Great work!');await expect(page.locator('#score')).toHaveText('300 points');
 await page.reload();await expect(page.locator('#score')).toHaveText('0 points');await expect(page.locator('#quality')).toHaveValue('legacy');
});
test('no WebGL gracefully falls back without losing score',async({page})=>{
 await page.addInitScript(()=>{const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){if(type.startsWith('webgl'))return null;return Reflect.apply(get,this,[type,...args]);} as typeof get;});
 await page.goto('/engine-lab.html');await page.getByRole('button',{name:'Apple',exact:true}).click();await expect(page.locator('#prompt')).toContainText('Complete');await page.locator('#renderer').selectOption('3d');await expect(page.locator('#status')).toContainText('Hardware-accelerated 3D unavailable');await expect(page.locator('#score')).toHaveText('100 points');
});

test('diagnostics page displays local benchmark results',async({page})=>{
 await page.goto('/diagnostics/');await page.getByRole('button',{name:'Test Canvas'}).click();
 await expect(page.locator('#results')).toContainText('"stats"',{timeout:15000});
 await page.getByRole('button',{name:'Stop'}).click();await expect(page.locator('#status')).toHaveText('Stopped');
});
test('Babylon adapter renders with test-only software WebGL',async({page})=>{
 // Deliberately allow software graphics in this isolated test only so CI can
 // exercise the real adapter. Production still rejects software acceleration.
 await page.addInitScript(()=>{
   const get=HTMLCanvasElement.prototype.getContext;
   HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){
     if(type.startsWith('webgl'))args[0]={...(args[0] as object|undefined),failIfMajorPerformanceCaveat:false};
     return Reflect.apply(get,this,[type,...args]);
   } as typeof get;
   for(const proto of [WebGLRenderingContext.prototype,WebGL2RenderingContext.prototype]){
     const original=proto.getExtension;proto.getExtension=function(this:WebGLRenderingContext,name:string){if(name==='WEBGL_debug_renderer_info')return null;return Reflect.apply(original,this,[name]);} as typeof original;
   }
 });
 await page.goto('/engine-lab.html');const supported=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')||!!document.createElement('canvas').getContext('webgl'));
 test.skip(!supported,'Browser has no usable test WebGL context');
 await page.locator('#renderer').selectOption('3d');await expect(page.locator('#status')).toContainText('Babylon 3D',{timeout:20000});
 await expect(page.locator('#metrics')).toContainText('FPS',{timeout:20000});
 await page.locator('#renderer').selectOption('canvas');await expect(page.locator('#status')).toContainText('Canvas 2.5D');
});
test('mobile touch answer and responsive viewport',async({browser})=>{
 const context=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844},deviceScaleFactor:2});
 try{const page=await context.newPage();await page.goto('/engine-lab.html');await expect(page.locator('#status')).toContainText('Canvas 2.5D');await page.getByRole('button',{name:'Apple',exact:true}).tap();await expect(page.locator('#score')).toHaveText('100 points');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);}finally{await context.close();}
});
