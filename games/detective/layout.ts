/* Kim nerede durur: ekran boyuna göre misafir sıraları, dans pisti, dedektif, pasta masası. Çizim yok; tests/detective.test.ts dener. */
export interface Spot{x:number;y:number;/** css pikseli / birim */s:number}
export interface Box{W:number;H:number;/** Kartın alt kenarı */top:number;/** Resmin boyu */wide:[number,number];tall:[number,number]}
export interface Plan{portrait:boolean;view:{name:'wide'|'tall';s:number;ox:number;oy:number};slots(n:number):Spot[];dance(i:number,n:number):Spot;kid:Spot;table:Spot;/** Olayın kendi ayrıntısı: solda, sağda, gökte */left:Spot;right:Spot;sky:Spot;crumbs:Spot[]}
/** Resimlerdeki dans pistinin yeri: ortası ve yarı genişliği (resme oran) */
export const FLOOR={wide:{u:.835,v:.437,rx:.112,ry:.034},tall:{u:.5,v:.300,rx:.36,ry:.026}} as const;
export const TALL=2.5;// şapkalı misafirin boyu (birim)
export function plan(b:Box):Plan{
  const {W,H,top}=b,portrait=W/H<1.02,name=portrait?'tall':'wide',[w,h]=b[name],s=Math.max(W/w,H/h),view={name,s,ox:portrait?(W-w*s)/2:(W-w*s)*.92,oy:(H-h*s)*(portrait?.12:.5)} as Plan['view'],f=FLOOR[name],px=(u:number)=>u*w*s+view.ox,py=(v:number)=>v*h*s+view.oy;
  const fx=Math.min(px(f.u),W-Math.min(f.rx*w*s,W*.13)),fy=py(f.v),fr=Math.min(f.rx*w*s,portrait?W*.42:W*.14);
  if(portrait){
    const front=H*(H<700?.80:.815),ds=Math.min(H*.047,W*.1),lane=Math.max(top+ds*1.5,Math.min(fy,top+ds*2.4));
    return{portrait,view,
      // Dar telefonda sırada en çok üç, tablette dört kişi; öndeki sıra arkadakinin yalnız bacaklarını örter.
      slots(n){const r=W/H>.62&&n>6?[n>>1,n-(n>>1)]:n===4?[2,2]:n===5?[2,3]:n===6?[3,3]:n===7?[2,3,2]:n===8?[3,2,3]:[3,3,3],k=r.length,M=Math.max(...r),u=Math.min(W*.985/(1.36*(M-1)+1.78),(front-lane+ds*.35)/(1.56*(k-1)+TALL),H*.115),dy=Math.min((front-lane+ds*.35-TALL*u)/(k-1),1.95*u),p=Math.min(W*.985/(M+.1),1.62*u),out:Spot[]=[];
        r.forEach((m,j)=>{for(let i=0;i<m;i++)out.push({x:W/2+(i-(m-1)/2)*p*(m===2?1.12:1),y:front-(k-1-j)*dy,s:u*(1-.03*(k-1-j))});});return out;},
      dance(i,n){const row=i%2,m=Math.ceil(n/2);return{x:W/2+((i>>1)-(m-1)/2+(row?.25:-.25))*Math.min(W*.92/m,ds*2.1),y:lane+(row?ds*.42:-ds*.12),s:ds*(row?1:.93)};},
      kid:{x:W*.145,y:H-Math.max(12,H*.018),s:Math.min(H*.063,W*.15)},table:{x:W*.845,y:H-Math.max(12,H*.02),s:Math.min(H*.037,W*.078)},
      left:{x:W*.07,y:lane+ds*1.3,s:ds*.72},right:{x:W*.93,y:lane+ds*1.3,s:ds*.72},sky:{x:W*.84,y:Math.max(top+ds*.9,py(.2)),s:ds*.42},crumbs:[.70,.60,.49].map((x,i)=>({x:W*x,y:H*(.905-i*.02),s:H*.03}))};
  }
  const cols=(n:number)=>Math.ceil(n/2),front=H-Math.max(10,H*.035),bs=Math.min(H*.075,W*.05);
  return{portrait,view,
    slots(n){const m=cols(n),span=(m-.5)*1.42+1.75,u=Math.min((front-top-4)/(TALL+1.5),W*(W/H<1.5?.66:.60)/span),p=Math.min(1.62*u,W*(W/H<1.5?.66:.60)/(m+.35)),back=Math.min(1.66*u,front-top-TALL*u),mid=W*.425,out:Spot[]=[];
      for(let j=0;j<2;j++){const c=j?n-Math.floor(n/2):Math.floor(n/2),sh=c===m&&n%2===0?(j?-.25:.25):0;for(let i=0;i<c;i++)out.push({x:mid+(i-(c-1)/2+sh)*p,y:front-(1-j)*back,s:u*(j?1:.95)});}return out;},
    dance(i,n){const row=i%2,m=Math.ceil(n/2),ds=Math.min(H*.078,fr*.42);return{x:fx+((i>>1)-(m-1)/2+(row?.25:-.25))*Math.min(fr*2/m,ds*1.5),y:fy+(row?ds*.42:-ds*.16),s:ds*(row?1:.93)};},
    kid:{x:Math.max(W*.068,H*.1),y:front+H*.012,s:Math.min(H*.165,W*.082)},table:{x:W*.868,y:H*.80,s:bs},
    left:{x:W*.055,y:H*.60,s:H*.075},right:{x:W*.965,y:H*.655,s:H*.072},sky:{x:W*.60,y:Math.max(top*.9,H*.2),s:H*.030},crumbs:[.785,.735,.69].map((x,i)=>({x:W*x,y:H*(.835+i*.028),s:H*.05}))};
}
/** Ok tuşuyla en yakın komşu */
export function neighbour(list:{id:number;x:number;y:number}[],from:number|null,dx:number,dy:number):number|null{
  const a=list.find(p=>p.id===from);if(!a)return list.length?list.reduce((b,p)=>p.x+p.y<b.x+b.y?p:b).id:null;let best:number|null=null,d=Infinity;
  for(const p of list){const x=p.x-a.x,y=p.y-a.y,along=x*dx+y*dy,side=Math.abs(x*dy)+Math.abs(y*dx);if(p===a||along<4)continue;const q=along+side*1.7;if(q<d){d=q;best=p.id;}}return best??from;
}
