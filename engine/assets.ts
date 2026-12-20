/** Locally hosted assets only. Fail deterministically instead of leaving a loading screen forever. */
export async function loadImage(url:string,timeoutMs=12000):Promise<HTMLImageElement>{
  const parsed=new URL(url,location.href);if(parsed.origin!==location.origin)throw Error('Use a same-origin asset');
  return new Promise((resolve,reject)=>{const img=new Image();let settled=false;const finish=(error?:Error)=>{if(settled)return;settled=true;clearTimeout(timer);img.onload=img.onerror=null;if(error){img.removeAttribute('src');reject(error);}else resolve(img);};const timer=setTimeout(()=>finish(Error('Image load timed out: '+parsed.pathname)),timeoutMs);img.onload=()=>finish();img.onerror=()=>finish(Error('Image failed: '+parsed.pathname));img.src=parsed.href;});
}

/** Blender GLB is a single self-contained model. The caller owns/disposes imported meshes. */
export async function loadGlb(url:string,scene:import('@babylonjs/core/scene').Scene,timeoutMs=15000){
  const parsed=new URL(url,location.href);if(parsed.origin!==location.origin||!parsed.pathname.toLowerCase().endsWith('.glb'))throw Error('Expected same-origin .glb');
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
  try{
    const response=await fetch(parsed.href,{signal:controller.signal});if(!response.ok)throw Error('GLB request failed: '+response.status);
    const bytes=new Uint8Array(await response.arrayBuffer());
    if(bytes.length<12||String.fromCharCode(...bytes.subarray(0,4))!=='glTF')throw Error('Invalid GLB header');
    const {ImportMeshAsync}=await import('@babylonjs/core/Loading/sceneLoader');
    await import('@babylonjs/loaders/glTF');
    return await ImportMeshAsync(bytes,scene,{pluginExtension:'.glb'});
  }finally{clearTimeout(timer);}
}
