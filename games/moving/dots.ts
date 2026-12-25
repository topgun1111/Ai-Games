/* Ok tuşuyla yer seçme. Kendi başına durur ki tarayıcı testi de kullanabilsin (JSON yüklemez). */
export interface Dot{id:string;x:number;y:number}
/** Ok tuşu: o yöndeki en yakın yer. Henüz yer seçilmediyse odanın ortasına en yakın olan. */
export function nextDot<T extends Dot>(all:readonly T[],from:string|null,d:readonly number[]):T|undefined{
  const c=all.find(a=>a.id===from);if(!c)return all.reduce<T|undefined>((a,b)=>!a||Math.hypot(b.x-1080,b.y-800)<Math.hypot(a.x-1080,a.y-800)?b:a,undefined);
  return all.filter(a=>a.id!==c.id).map(a=>({a,on:(a.x-c.x)*d[0]+(a.y-c.y)*d[1],off:Math.abs((a.x-c.x)*d[1])+Math.abs((a.y-c.y)*d[0])})).filter(a=>a.on>8&&a.off<a.on*2.5).sort((p,q)=>p.on+p.off*1.8-q.on-q.off*1.8)[0]?.a;
}
export const ARROWS:Record<string,readonly [number,number]>={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
/** İlk basıştan başlayarak her yere giden en kısa tuş dizisi. */
export function routes(all:readonly Dot[]):Map<string,string[]>{
  const first=nextDot(all,null,[0,1]),out=new Map<string,string[]>();if(!first)return out;out.set(first.id,['ArrowDown']);
  for(const [id,keys] of out)for(const [k,d] of Object.entries(ARROWS)){const t=nextDot(all,id,d);if(t&&!out.has(t.id))out.set(t.id,[...keys,k]);}
  return out;
}
