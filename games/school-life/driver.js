// Kartlar, sürücüler, şapkalar ve yolcular. Tilki ve kırmızı kart özgün tasarımdır; ötekiler aynı gövdenin renkleridir.
import {ink,white,red,gold,turq,wood,orange,half} from './kit'
const base={kart:red,trim:gold,light:'ff5639',shirt:turq,fur:orange,ear:wood,goggle:turq}
const karts={red:{},blue:{kart:'2470f0',trim:'d9f3ff',light:'7fe0ff'},green:{kart:'2fb344',trim:'eaff57',light:'c8ff4d'},pink:{kart:'ff6fae',trim:'fff0a6',light:'ffd0e6'},black:{kart:'2b2d4a',trim:'35e0ff',light:'35e0ff'},gold:{kart:'ffb400',trim:'fff6cf',light:'fff0a0'}}
export const looks=k=>({...base,...karts[k]})
export const rival={kart:'7a35d6',trim:'9dff57',light:'c4ff7d',shirt:'363b5e',fur:'9096ab',ear:'3b3f5c',goggle:'9dff57',mask:true}
export const teams=[{...base},{...base,...karts.blue,shirt:'ffb013',goggle:'ffb013',fur:'f7a23b'}]
const hats={
 none(){},
 cap({ball,box}){ball('2458c9',0,3.02,-.02,1.02,.62,1.02);box('1b459f',0,2.96,.55,.82,.08,.6);ball(gold,0,3.33,0,.16,.12,.16)},
 party({pine,ball}){for(const [c,y,w] of [['ff5b93',3.3,.86],['ffdc39',3.52,.58],['37d5ff',3.74,.32]])pine(c,0,y,0,w,.62,w);ball('ffffff',0,4.08,0,.27,.27,.27)},
 propeller({ball,box,tube}){ball(red,0,3,0,.98,.6,.98);ball(gold,0,3.02,.02,.4,.62,1);tube(ink,0,3.42,0,.07,.32,.07);box('37d5ff',.33,3.58,0,.66,.05,.2,.12);box('ffdc39',-.33,3.58,0,.66,.05,.2,.12)},
 grad({box,tube,ball}){tube(ink,0,3.03,0,.88,.36,.88);box('2c3260',0,3.25,0,1.42,.09,1.42,0,.5);ball(gold,0,3.33,0,.15,.1,.15);box(gold,.52,3.08,-.42,.07,.42,.07)},
 wizard({pine,tube,ball}){tube('4a2bb0',0,2.98,0,1.6,.08,1.6);pine('5b35d0',0,3.6,0,.98,1.25,.98);tube(gold,0,3.1,0,.96,.13,.96);for(const [x,y,z] of [[.2,3.45,-.28],[-.17,3.72,-.17],[-.25,3.35,.25]])ball('fff09a',x,y,z,.15,.15,.12)},
 crown({tube,pine,ball}){tube('ffc21a',0,3.1,0,.92,.32,.92);for(let i=0;i<6;i++){const a=i*Math.PI/3,x=.38*Math.sin(a),z=.38*Math.cos(a);pine('ffc21a',x,3.4,z,.26,.4,.26);ball(i%2?red:'37d5ff',x,3.63,z,.13,.13,.13)}},
}
export function buildDriver(kit,c,hat='none'){
 const {box,ball,tube,cone,bake}=kit
 kit.fine=true
 for(const s of [-1,1]){
  for(const z of [-.76,.76]){
   tube('191c36',s*.87,.43,z,.83,.46,.83,half)
   tube('414161',s*1.09,.43,z,.62,.08,.62,half)
   tube(c.trim,s*1.14,.43,z,.38,.1,.38,half)
   for(let j=-1;j<=1;j++)tube('2e314b',s*.87+j*.115,.43,z,.84,.046,.84,half)
  }
  ball(c.kart,s*.79,.81,0,.58,.6,2.48)
  ball(c.trim,s*.65,.84,1.12,.42,.43,.26)
  ball(white,s*.65,.86,1.21,.31,.32,.15)
  box(ink,s*.61,.69,-1.15,.52,.32,.18)
  box(c.light,s*.61,.7,-1.26,.38,.17,.1)
  tube(ink,s*.66,1.03,-.99,.08,.56,.08)
 }
 ball(c.kart,0,.68,0,2.03,.95,2.77)
 box(ink,0,.41,0,1.84,.3,2.51)
 for(const s of [-1,1])box('414968',0,.4,s*1.36,1.96,.22,.18)
 box(c.trim,0,.68,-1.39,.61,.25,.06)
 box(c.kart,0,1.28,-.99,2.14,.14,.41)
 box(white,0,1.36,-.99,.29,.025,.43)
 ball(c.trim,0,.83,1.1,.87,.35,.72)
 ball(c.shirt,0,1.29,0,1.02,1.15,.9)
 ball(white,0,1.65,0,1.12,.29,.98)
 for(const s of [-1,1]){
  ball(c.shirt,s*.47,1.34,.22,.38,.43,.87)
  ball(ink,s*.48,1.33,.59,.31,.35,.34)
  cone(c.ear,s*.56,2.88,.04,.85,.96,.71,-s*.21)
  cone(c.fur,s*.56,2.79,.04,.94,.93,.76,-s*.21)
  cone('ffb698',s*.56,2.79,.24,.58,.69,.43,-s*.21)
 }
 ball(c.fur,0,2.24,0,1.82,1.55,1.52)
 for(const s of [-1,1]){
  ball(white,s*.31,2.04,.51,.95,.65,.52,s*.24)
  ball(ink,s*.34,2.34,.696,.17,.29,.11)
  ball('ffffff',s*.36,2.39,.75,.06,.075,.04)
  ball('ff806a',s*.55,2.13,.727,.21,.1,.047)
  tube(ink,s*.88,2.28,0,.61,.18,.61,half)
  tube(gold,s*.98,2.28,0,.48,.13,.48,half)
  ball(c.goggle,s*.35,2.77,.5,.68,.44,.28)
  ball('70ecfa',s*.35,2.79,.56,.5,.31,.26)
 }
 ball(ink,0,2.11,.814,.26,.18,.19)
 ball('ffbc16',0,1.49,-.48,.86,.79,.36)
 box(white,0,1.51,-.667,.58,.36,.04)
 for(const s of [-1,1])box(red,s*.133,1.56,-.698,.34,.03,.02,s*.56)
 if(c.mask)for(const s of [-1,1]){ball('3b3f5c',s*.36,2.36,.6,.52,.44,.34,s*.35);ball('ffffff',s*.35,2.37,.74,.2,.22,.1);ball(ink,s*.33,2.36,.79,.11,.14,.06)}
 hats[hat]?.(kit);kit.fine=false
 return bake('driver')
}
export function buildShadow({ball,bake}){
 ball('373e60',0,.031,0,2.96,.03,2.86);ball('222846',0,.051,0,2.36,.025,2.36)
 return bake('contact')
}
// Orman gezisinin yolcuları: tavşan, ayı, baykuş
export const guests=[
 ({ball,bake})=>{ball('f4efe6',0,.6,0,.95,1.15,.85);ball('f4efe6',0,1.5,0,.95,.9,.85);for(const s of [-1,1]){ball('f4efe6',s*.23,2.25,0,.27,1,.2,-s*.12);ball('ffb1c4',s*.23,2.25,-.08,.15,.75,.1,-s*.12);ball(ink,s*.2,1.58,-.4,.13,.17,.08);ball('ff9ab4',s*.32,1.38,-.35,.18,.1,.08)}ball('ff7f9e',0,1.42,-.44,.13,.1,.08);ball('5aa9ff',0,.68,-.12,.9,.7,.8);return bake('rabbit')},
 ({ball,bake})=>{ball('9a5b34',0,.65,0,1.15,1.25,1);ball('9a5b34',0,1.6,0,1.1,.98,.95);for(const s of [-1,1]){ball('9a5b34',s*.42,2.02,0,.4,.4,.25);ball('e9b98a',s*.42,2.02,-.08,.22,.22,.14);ball(ink,s*.22,1.7,-.44,.13,.16,.08)}ball('e9b98a',0,1.45,-.42,.48,.36,.25);ball(ink,0,1.52,-.54,.17,.12,.09);ball('ffcf3d',0,.7,-.14,1.1,.7,.9);return bake('bear')},
 ({ball,pine,bake})=>{ball('7d5cc4',0,.95,0,1.15,1.65,1);ball('efe3ff',0,.8,-.2,.8,1.1,.72);for(const s of [-1,1]){ball('ffffff',s*.25,1.42,-.4,.48,.48,.22);ball(ink,s*.23,1.42,-.51,.2,.22,.1);pine('6846ad',s*.38,1.92,0,.3,.42,.3);ball('6846ad',s*.58,.9,0,.25,.95,.6,s*.15)}pine('ffb013',0,1.2,-.55,.2,.24,.2,0,0,-half);return bake('owl')},
]
