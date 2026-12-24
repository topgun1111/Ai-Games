import data from './light.json';
import {mod,DAY} from './time';
export type V3=[number,number,number];
interface Key{h:number;sky:number[];s1:number[];s2:number[];s3:number[];s4:number[];house:number;other:number;street:number}
const K=data.keys as Key[];
const smooth=(f:number)=>f*f*(3-2*f),mix=(a:number,b:number,f:number)=>a+(b-a)*f;
export interface Mix{sky:number[];s1:number[];s2:number[];s3:number[];s4:number[];house:number;other:number;street:number}
/** render.py içindeki mix_at ile aynı hesap */
export function lightAt(t:number):Mix{
  const h=mod(t,DAY)/60;let i=0;while(K[i+1].h<h)i++;const a=K[i],b=K[i+1],f=smooth((h-a.h)/(b.h-a.h)),v=(x:number[],y:number[])=>x.map((p,j)=>mix(p,y[j],f));
  return{sky:v(a.sky,b.sky),s1:v(a.s1,b.s1),s2:v(a.s2,b.s2),s3:v(a.s3,b.s3),s4:v(a.s4,b.s4),house:mix(a.house,b.house,f),other:mix(a.other,b.other,f),street:mix(a.street,b.street,f)};
}
const S:[number,string,string,number][]=[ // saat, tepe, ufuk, yıldız
  [0,'#0a1230','#26346c',1],[5,'#13224f','#575293',.8],[6.2,'#3a5fa6','#f5a97f',.1],[7,'#4f97dc','#ffd9a6',0],[8.5,'#419fe6','#c9e9f7',0],[13,'#2f97e4','#b8e4f8',0],[16.5,'#4199df','#e8ecd0',0],
  [17.6,'#4c86cf','#ffd08d',0],[18.5,'#5461b0','#ff9a5c',0],[19.4,'#2c2f76','#cf6a7c',.25],[20.3,'#141f52','#50498c',.8],[22.6,'#0a1230','#26346c',1],[24,'#0a1230','#26346c',1]];
const rgb=(h:string):V3=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2) as V3;
export function skyAt(t:number){
  const h=mod(t,DAY)/60;let i=0;while(S[i+1][0]<h)i++;const a=S[i],b=S[i+1],f=smooth((h-a[0])/(b[0]-a[0])),m=(x:string,y:string)=>{const p=rgb(x),q=rgb(y);return p.map((v,j)=>mix(v,q[j],f)) as V3;};
  return{top:m(a[1],b[1]),low:m(a[2],b[2]),stars:mix(a[3],b[3],f)};
}
/** Güneş ya da ay yayı: 0 doğuş, 1 batış; dışarıdaysa undefined */
export function arc(t:number,moon=false){const h=mod(t,DAY)/60,from=moon?18.4:5.7,len=moon?11.6:13.1,f=mod(h-from,24)/len;return f<=1?f:undefined;}
